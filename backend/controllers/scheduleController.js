const { Op } = require('sequelize');
const { Schedule, Module, User } = require('../models');
const {
  isNonEmptyString,
  toPositiveInt,
  isValidTime,
  normalizeTime,
  sendSequelizeClientError
} = require('../utils/validation');
const { getCurrentCourse } = require('../utils/currentCourse');

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const SCHEDULE_INCLUDE = [
  { model: Module, as: 'module', attributes: ['id', 'code', 'name', 'coefficient'] },
  { model: User, as: 'professor', attributes: ['id', 'full_name'] }
];

const sortByDayAndTime = (schedules) => [...schedules].sort((a, b) => {
  const dayDiff = DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
  if (dayDiff !== 0) return dayDiff;
  return String(a.start_time).localeCompare(String(b.start_time));
});

const groupByDay = (schedules) => {
  const grouped = {};
  sortByDayAndTime(schedules).forEach((schedule) => {
    if (!grouped[schedule.day]) grouped[schedule.day] = [];
    grouped[schedule.day].push(schedule);
  });
  return grouped;
};

const validateDayQuery = (req, res) => {
  const { day } = req.query;
  if (day && !DAYS.includes(day)) {
    res.status(400).json({ success: false, message: `day must be one of: ${DAYS.join(', ')}.` });
    return false;
  }
  return true;
};

// Validate a complete schedule payload. Returns an error message or null.
const validateScheduleData = async (data) => {
  if (!data.module_id) return 'module_id is required.';
  if (!DAYS.includes(data.day)) return `day must be one of: ${DAYS.join(', ')}.`;
  if (!isValidTime(data.start_time) || !isValidTime(data.end_time)) {
    return 'start_time and end_time must be HH:MM times.';
  }
  if (normalizeTime(data.end_time) <= normalizeTime(data.start_time)) {
    return 'end_time must be after start_time.';
  }
  if (!isNonEmptyString(data.room) || data.room.trim().length > 20) {
    return 'room is required (max 20 chars).';
  }
  if (!data.professor_id) return 'professor_id is required.';

  const module = await Module.findByPk(data.module_id);
  if (!module) return 'Module not found.';

  const professor = await User.findByPk(data.professor_id);
  if (!professor || professor.role !== 'professor') return 'Professor not found.';

  return null;
};

// Same professor or same room, same day, overlapping time.
const findConflict = async (data, excludeId) => {
  const where = {
    day: data.day,
    start_time: { [Op.lt]: normalizeTime(data.end_time) },
    end_time: { [Op.gt]: normalizeTime(data.start_time) },
    [Op.or]: [{ professor_id: data.professor_id }, { room: data.room.trim() }]
  };
  if (excludeId) where.id = { [Op.ne]: excludeId };
  return Schedule.findOne({ where });
};

const normalizePayload = (body, fallbackProfessorId) => ({
  module_id: toPositiveInt(body.module_id),
  day: body.day,
  start_time: typeof body.start_time === 'string' ? normalizeTime(body.start_time) : body.start_time,
  end_time: typeof body.end_time === 'string' ? normalizeTime(body.end_time) : body.end_time,
  room: typeof body.room === 'string' ? body.room.trim() : body.room,
  professor_id: toPositiveInt(body.professor_id) || fallbackProfessorId || null
});

// Get student schedule (all schedules; students are not grouped by class yet)
const getStudentSchedule = async (req, res) => {
  try {
    if (!validateDayQuery(req, res)) return undefined;
    const { day } = req.query;
    const schedules = await Schedule.findAll({
      where: day ? { day } : {},
      include: SCHEDULE_INCLUDE
    });
    return res.json({
      success: true,
      data: day ? sortByDayAndTime(schedules) : groupByDay(schedules)
    });
  } catch (error) {
    console.error('Get student schedule error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching schedule.' });
  }
};

// Get professor schedule
const getProfessorSchedule = async (req, res) => {
  try {
    if (!validateDayQuery(req, res)) return undefined;
    const { day } = req.query;
    const whereCondition = { professor_id: req.user.id };
    if (day) whereCondition.day = day;

    const schedules = await Schedule.findAll({
      where: whereCondition,
      include: [{ model: Module, as: 'module', attributes: ['id', 'code', 'name', 'coefficient'] }]
    });
    return res.json({
      success: true,
      data: day ? sortByDayAndTime(schedules) : groupByDay(schedules)
    });
  } catch (error) {
    console.error('Get professor schedule error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching schedule.' });
  }
};

// Add schedule (professors create their own; admins may assign any professor)
const addSchedule = async (req, res) => {
  try {
    const body = req.body || {};
    const data = normalizePayload(
      body,
      req.user.role === 'professor' ? req.user.id : null
    );

    if (req.user.role === 'professor' && data.professor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Professors can only create schedules for themselves.'
      });
    }

    const validationError = await validateScheduleData(data);
    if (validationError) {
      const status = validationError.endsWith('not found.') ? 404 : 400;
      return res.status(status).json({ success: false, message: validationError });
    }

    const conflict = await findConflict(data);
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: 'Schedule conflict: the professor or the room is already booked at that time.'
      });
    }

    const schedule = await Schedule.create(data);
    const createdSchedule = await Schedule.findByPk(schedule.id, { include: SCHEDULE_INCLUDE });

    return res.status(201).json({
      success: true,
      message: 'Schedule added successfully.',
      data: createdSchedule
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Add schedule error:', error);
    return res.status(500).json({ success: false, message: 'Server error adding schedule.' });
  }
};

// Update schedule (partial updates are merged with the existing row)
const updateSchedule = async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid schedule id.' });
    }

    const schedule = await Schedule.findByPk(id);
    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Schedule not found.' });
    }
    if (req.user.role === 'professor' && schedule.professor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Professors can only update their own schedules.'
      });
    }

    const body = req.body || {};
    const merged = normalizePayload({
      module_id: body.module_id !== undefined ? body.module_id : schedule.module_id,
      day: body.day !== undefined ? body.day : schedule.day,
      start_time: body.start_time !== undefined ? body.start_time : schedule.start_time,
      end_time: body.end_time !== undefined ? body.end_time : schedule.end_time,
      room: body.room !== undefined ? body.room : schedule.room,
      professor_id: body.professor_id !== undefined ? body.professor_id : schedule.professor_id
    });

    if (req.user.role === 'professor' && merged.professor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Professors can only create schedules for themselves.'
      });
    }

    const validationError = await validateScheduleData(merged);
    if (validationError) {
      const status = validationError.endsWith('not found.') ? 404 : 400;
      return res.status(status).json({ success: false, message: validationError });
    }

    const conflict = await findConflict(merged, id);
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: 'Schedule conflict: the professor or the room is already booked at that time.'
      });
    }

    await schedule.update(merged);
    const updatedSchedule = await Schedule.findByPk(id, { include: SCHEDULE_INCLUDE });

    return res.json({
      success: true,
      message: 'Schedule updated successfully.',
      data: updatedSchedule
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Update schedule error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating schedule.' });
  }
};

// Delete schedule
const deleteSchedule = async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid schedule id.' });
    }

    const schedule = await Schedule.findByPk(id);
    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Schedule not found.' });
    }
    if (req.user.role === 'professor' && schedule.professor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Professors can only delete their own schedules.'
      });
    }

    await schedule.destroy();

    return res.json({ success: true, message: 'Schedule deleted successfully.' });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Delete schedule error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting schedule.' });
  }
};

// GET /api/schedule/current — course running right now in
// Africa/Casablanca (start_time <= now < end_time), plus the next one.
// Any authenticated role. `current` is null outside course hours.
const getCurrentSchedule = async (req, res) => {
  try {
    const { parts, current, next } = await getCurrentCourse(req);
    return res.json({
      success: true,
      data: {
        timezone: parts.timezone,
        now: parts,
        isInCourse: Boolean(current),
        current,
        next
      }
    });
  } catch (error) {
    console.error('Get current schedule error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching current schedule.' });
  }
};

module.exports = {
  getStudentSchedule,
  getProfessorSchedule,
  addSchedule,
  updateSchedule,
  deleteSchedule,
  getCurrentSchedule
};
