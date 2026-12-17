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

// @desc    Get all students
// @route   GET /api/professor/students
router.get('/students', authMiddleware, roleCheck(['professor']), listStudents);

// @desc    Create student
// @route   POST /api/professor/students
router.post('/students', authMiddleware, roleCheck(['professor']), createStudent);

// @desc    Update student
// @route   PUT /api/professor/students/:id
router.put('/students/:id', authMiddleware, roleCheck(['professor']), updateStudent);

// @desc    Delete student
// @route   DELETE /api/professor/students/:id
router.delete('/students/:id', authMiddleware, roleCheck(['professor']), deleteStudent);

// @desc    Get all modules
// @route   GET /api/professor/modules
router.get('/modules', authMiddleware, roleCheck(['professor']), async (req, res) => {
  try {
    const modules = await Module.findAll();
    res.json({ success: true, data: modules });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @desc    Update student grades or absences
// @route   POST /api/professor/update-data
router.post('/update-data', authMiddleware, roleCheck(['professor']), async (req, res) => {
  try {
    const { type, student_id, module_id, mark, exam_type, semester, date, status, reason } = req.body;

    if (type === 'grade') {
      const [grade, created] = await Grade.findOrCreate({
        where: { student_id, module_id, exam_type, semester },
        defaults: { mark, professor_id: req.user.id }
      });

      if (!created) {
        await grade.update({ mark, professor_id: req.user.id });
      }
    } else if (type === 'absence') {
      await Absence.create({
        student_id,
        module_id,
        date,
        status,
        reason,
        professor_id: req.user.id
      });
    }

    res.json({ success: true, message: 'Data updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Update or create calendar schedule
// @route   POST /api/professor/calendar
router.post('/calendar', authMiddleware, roleCheck(['professor']), async (req, res) => {
  try {
    const { module_id, day, start_time, end_time, room } = req.body;
    const schedule = await Schedule.create({
      module_id,
      day,
      start_time,
      end_time,
      room,
      professor_id: req.user.id
    });
    res.json({ success: true, data: schedule });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @desc    Add discipline record
// @route   POST /api/professor/discipline
router.post('/discipline', authMiddleware, roleCheck(['professor']), async (req, res) => {
  try {
    const { student_id, type, reason } = req.body;
    const discipline = await Discipline.create({
      student_id,
      type,
      reason
    });
    res.json({ success: true, data: discipline });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @desc    Add announcement
// @route   POST /api/professor/announcements
router.post('/announcements', authMiddleware, roleCheck(['professor']), async (req, res) => {
  try {
    const { title, content, type } = req.body;
    const announcement = await Announcement.create({
      title,
      content,
      type,
      professor_id: req.user.id
    });
    res.json({ success: true, data: announcement });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
