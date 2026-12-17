const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const { getStudentGrades, getAllGrades, upsertGrade } = require('../controllers/gradeController');

// Student routes
router.get('/my-grades', authMiddleware, roleCheck(['student']), getStudentGrades);

// Professor routes
router.get('/', authMiddleware, roleCheck(['professor']), getAllGrades);
router.post('/', authMiddleware, roleCheck(['professor']), upsertGrade);

module.exports = router;
