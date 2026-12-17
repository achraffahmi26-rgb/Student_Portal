const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const { getStudentAbsences, getAllAbsences, addAbsence, updateAbsence } = require('../controllers/attendanceController');

// Student routes
router.get('/my-absences', authMiddleware, roleCheck(['student']), getStudentAbsences);

// Professor routes
router.get('/', authMiddleware, roleCheck(['professor']), getAllAbsences);
router.post('/', authMiddleware, roleCheck(['professor']), addAbsence);
router.put('/:id', authMiddleware, roleCheck(['professor']), updateAbsence);

module.exports = router;
