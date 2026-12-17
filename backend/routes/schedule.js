const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const { 
  getStudentSchedule, 
  getProfessorSchedule, 
  addSchedule, 
  updateSchedule, 
  deleteSchedule 
} = require('../controllers/scheduleController');

// Student routes
router.get('/student', authMiddleware, roleCheck(['student']), getStudentSchedule);

// Professor routes
router.get('/professor', authMiddleware, roleCheck(['professor']), getProfessorSchedule);
router.post('/', authMiddleware, roleCheck(['professor']), addSchedule);
router.put('/:id', authMiddleware, roleCheck(['professor']), updateSchedule);
router.delete('/:id', authMiddleware, roleCheck(['professor']), deleteSchedule);

// General schedule (for both roles)
router.get('/', authMiddleware, getStudentSchedule);

module.exports = router;
