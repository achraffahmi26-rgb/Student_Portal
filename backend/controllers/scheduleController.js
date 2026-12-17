const { Schedule, Module, User } = require('../models');

// Get student schedule
const getStudentSchedule = async (req, res) => {
  try {
    const { day } = req.query;

    const whereCondition = {};
    if (day) {
      whereCondition.day = day;
    }

    const schedules = await Schedule.findAll({
      where: whereCondition,
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name', 'coefficient']
        },
        {
          model: User,
          as: 'professor',
          attributes: ['id', 'full_name']
        }
      ],
      order: [
        ['day', 'ASC'],
        ['start_time', 'ASC']
      ]
    });

    // Group by day for better frontend display
    const groupedSchedules = {};
    schedules.forEach(schedule => {
      if (!groupedSchedules[schedule.day]) {
        groupedSchedules[schedule.day] = [];
      }
      groupedSchedules[schedule.day].push(schedule);
    });

    res.json({
      success: true,
      data: day ? schedules : groupedSchedules
    });
  } catch (error) {
    console.error('Get student schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching schedule.'
    });
  }
};

// Get professor schedule
const getProfessorSchedule = async (req, res) => {
  try {
    const professorId = req.user.id;
    const { day } = req.query;

    const whereCondition = { professor_id: professorId };
    if (day) {
      whereCondition.day = day;
    }

    const schedules = await Schedule.findAll({
      where: whereCondition,
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name', 'coefficient']
        }
      ],
      order: [
        ['day', 'ASC'],
        ['start_time', 'ASC']
      ]
    });

    // Group by day for better frontend display
    const groupedSchedules = {};
    schedules.forEach(schedule => {
      if (!groupedSchedules[schedule.day]) {
        groupedSchedules[schedule.day] = [];
      }
      groupedSchedules[schedule.day].push(schedule);
    });

    res.json({
      success: true,
      data: day ? schedules : groupedSchedules
    });
  } catch (error) {
    console.error('Get professor schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching schedule.'
    });
  }
};

// Add schedule (for professors/admins)
const addSchedule = async (req, res) => {
  try {
    const { module_id, day, start_time, end_time, room, professor_id } = req.body;

    const schedule = await Schedule.create({
      module_id,
      day,
      start_time,
      end_time,
      room,
      professor_id
    });

    const createdSchedule = await Schedule.findByPk(schedule.id, {
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name', 'coefficient']
        },
        {
          model: User,
          as: 'professor',
          attributes: ['id', 'full_name']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Schedule added successfully.',
      data: createdSchedule
    });
  } catch (error) {
    console.error('Add schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error adding schedule.'
    });
  }
};

// Update schedule
const updateSchedule = async (req, res) => {
  try {
    const { id } = req.params;
    const { module_id, day, start_time, end_time, room, professor_id } = req.body;

    const schedule = await Schedule.findByPk(id);
    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Schedule not found.'
      });
    }

    await schedule.update({
      module_id,
      day,
      start_time,
      end_time,
      room,
      professor_id
    });

    const updatedSchedule = await Schedule.findByPk(id, {
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name', 'coefficient']
        },
        {
          model: User,
          as: 'professor',
          attributes: ['id', 'full_name']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Schedule updated successfully.',
      data: updatedSchedule
    });
  } catch (error) {
    console.error('Update schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating schedule.'
    });
  }
};

// Delete schedule
const deleteSchedule = async (req, res) => {
  try {
    const { id } = req.params;

    const schedule = await Schedule.findByPk(id);
    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Schedule not found.'
      });
    }

    await schedule.destroy();

    res.json({
      success: true,
      message: 'Schedule deleted successfully.'
    });
  } catch (error) {
    console.error('Delete schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting schedule.'
    });
  }
};

module.exports = {
  getStudentSchedule,
  getProfessorSchedule,
  addSchedule,
  updateSchedule,
  deleteSchedule
};
