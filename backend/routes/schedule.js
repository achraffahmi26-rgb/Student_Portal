const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const { 
  getStudentSchedule, 
  getProfessorSchedule, 
  addSchedule, 
  updateSchedule, 
  deleteSchedule,
  getCurrentSchedule
} = require('../controllers/scheduleController');

// Course running right now (Africa/Casablanca) + next course.
router.get('/current', authMiddleware, getCurrentSchedule);

// Student routes
router.get('/student', authMiddleware, roleCheck(['student']), getStudentSchedule);

// Professor routes
router.get('/professor', authMiddleware, roleCheck(['professor', 'admin']), getProfessorSchedule);
router.post('/', authMiddleware, roleCheck(['professor', 'admin']), addSchedule);
router.put('/:id', authMiddleware, roleCheck(['professor', 'admin']), updateSchedule);
router.delete('/:id', authMiddleware, roleCheck(['professor', 'admin']), deleteSchedule);

// General schedule (for both roles)
router.get('/', authMiddleware, getStudentSchedule);

module.exports = router;
