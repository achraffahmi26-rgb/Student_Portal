const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const { Grade, Absence, User, Module, Schedule, Announcement, Discipline } = require('../models');
const {
  listStudents,
  createStudent,
  updateStudent,
  deleteStudent
} = require('../controllers/professorController');
const {
  isNonEmptyString,
  toPositiveInt,
  isValidDateOnly,
  isValidTime,
  normalizeTime,
  sendSequelizeClientError
} = require('../utils/validation');

router.use(authMiddleware, roleCheck(['professor']));

// Student management
router.get('/students', listStudents);
router.post('/students', createStudent);
router.put('/students/:id', updateStudent);
router.delete('/students/:id', deleteStudent);

// @desc    Get all modules
// @route   GET /api/professor/modules
router.get('/modules', async (req, res) => {
  try {
    const modules = await Module.findAll({ order: [['code', 'ASC']] });
    return res.json({ success: true, data: modules });
  } catch (error) {
    console.error('Professor modules error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching modules.' });
  }
});

const findStudentAndModule = async (res, studentId, moduleId) => {
  const student = await User.findByPk(studentId);
  if (!student || student.role !== 'student') {
    res.status(404).json({ success: false, message: 'Student not found.' });
    return null;
  }
  const module = await Module.findByPk(moduleId);
  if (!module) {
    res.status(404).json({ success: false, message: 'Module not found.' });
    return null;
  }
  return { student, module };
};

// @desc    Update student grades or absences
// @route   POST /api/professor/update-data
router.post('/update-data', async (req, res) => {
  try {
    const { type, mark, exam_type, semester, date, status, reason } = req.body || {};
    const student_id = toPositiveInt(req.body && req.body.student_id);
    const module_id = toPositiveInt(req.body && req.body.module_id);

    if (!['grade', 'absence'].includes(type)) {
      return res.status(400).json({ success: false, message: 'type must be "grade" or "absence".' });
    }
    if (!student_id || !module_id) {
      return res.status(400).json({ success: false, message: 'student_id and module_id are required.' });
    }
    if (!(await findStudentAndModule(res, student_id, module_id))) return undefined;

    if (type === 'grade') {
      const parsedMark = typeof mark === 'string' && mark.trim() !== '' ? Number(mark) : mark;
      if (typeof parsedMark !== 'number' || !Number.isFinite(parsedMark)
        || parsedMark < 0 || parsedMark > 20) {
        return res.status(400).json({ success: false, message: 'mark must be a number between 0 and 20.' });
      }
      if (!['CC', 'Exam'].includes(exam_type)) {
        return res.status(400).json({ success: false, message: 'exam_type must be CC or Exam.' });
      }
      if (!['S1', 'S2'].includes(semester)) {
        return res.status(400).json({ success: false, message: 'semester must be S1 or S2.' });
      }

      const [grade, created] = await Grade.findOrCreate({
        where: { student_id, module_id, exam_type, semester },
        defaults: { mark: parsedMark, professor_id: req.user.id }
      });
      if (!created) {
        await grade.update({ mark: parsedMark, professor_id: req.user.id });
      }
      return res.status(created ? 201 : 200).json({
        success: true,
        message: 'Data updated successfully',
        data: grade
      });
    }

    // type === 'absence'
    if (!isValidDateOnly(date)) {
      return res.status(400).json({ success: false, message: 'date must be a valid YYYY-MM-DD date.' });
    }
    if (status !== undefined && !['justified', 'unjustified'].includes(status)) {
      return res.status(400).json({ success: false, message: 'status must be justified or unjustified.' });
    }
    if (reason !== undefined && reason !== null && typeof reason !== 'string') {
      return res.status(400).json({ success: false, message: 'reason must be a string.' });
    }
    const duplicate = await Absence.findOne({ where: { student_id, module_id, date } });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'An absence already exists for this student, module and date.'
      });
    }
    const absence = await Absence.create({
      student_id,
      module_id,
      date,
      status: status || 'unjustified',
      reason: reason || null,
      professor_id: req.user.id
    });
    return res.status(201).json({
      success: true,
      message: 'Data updated successfully',
      data: absence
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Professor update-data error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating data.' });
  }
});

// @desc    Create a calendar schedule entry for the logged-in professor
// @route   POST /api/professor/calendar
router.post('/calendar', async (req, res) => {
  try {
    const { day, start_time, end_time, room } = req.body || {};
    const module_id = toPositiveInt(req.body && req.body.module_id);
    const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    if (!module_id) {
      return res.status(400).json({ success: false, message: 'module_id is required.' });
    }
    if (!DAYS.includes(day)) {
      return res.status(400).json({ success: false, message: `day must be one of: ${DAYS.join(', ')}.` });
    }
    if (!isValidTime(start_time) || !isValidTime(end_time)
      || normalizeTime(end_time) <= normalizeTime(start_time)) {
      return res.status(400).json({
        success: false,
        message: 'start_time/end_time must be HH:MM times with end_time after start_time.'
      });
    }
    if (!isNonEmptyString(room) || room.trim().length > 20) {
      return res.status(400).json({ success: false, message: 'room is required (max 20 chars).' });
    }
    const module = await Module.findByPk(module_id);
    if (!module) {
      return res.status(404).json({ success: false, message: 'Module not found.' });
    }

    const schedule = await Schedule.create({
      module_id,
      day,
      start_time: normalizeTime(start_time),
      end_time: normalizeTime(end_time),
      room: room.trim(),
      professor_id: req.user.id
    });
    return res.status(201).json({ success: true, data: schedule });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Professor calendar error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating schedule.' });
  }
});

// @desc    Add discipline record
// @route   POST /api/professor/discipline
router.post('/discipline', async (req, res) => {
  try {
    const { type, reason } = req.body || {};
    const student_id = toPositiveInt(req.body && req.body.student_id);

    if (!student_id) {
      return res.status(400).json({ success: false, message: 'student_id is required.' });
    }
    if (!['warning', 'remark', 'suspension'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'type must be warning, remark or suspension.'
      });
    }
    if (!isNonEmptyString(reason)) {
      return res.status(400).json({ success: false, message: 'reason is required.' });
    }
    const student = await User.findByPk(student_id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const discipline = await Discipline.create({
      student_id,
      type,
      reason: reason.trim()
    });
    return res.status(201).json({ success: true, data: discipline });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Professor discipline error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating discipline record.' });
  }
});

// @desc    Add announcement
// @route   POST /api/professor/announcements
router.post('/announcements', async (req, res) => {
  try {
    const { title, content, type } = req.body || {};

    if (!isNonEmptyString(title) || title.trim().length > 255) {
      return res.status(400).json({ success: false, message: 'title is required (max 255 chars).' });
    }
    if (!isNonEmptyString(content)) {
      return res.status(400).json({ success: false, message: 'content is required.' });
    }
    if (type !== undefined && !['general', 'exam', 'event'].includes(type)) {
      return res.status(400).json({ success: false, message: 'type must be general, exam or event.' });
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      content: content.trim(),
      type: type || 'general',
      professor_id: req.user.id
    });
    return res.status(201).json({ success: true, data: announcement });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Professor announcements error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating announcement.' });
  }
});

module.exports = router;
