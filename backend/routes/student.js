const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const { Grade, Absence, Module, Discipline, Announcement, Schedule, User } = require('../models');
const { computeAcademicSummary } = require('../utils/academic');

// @desc    Get student's own grades and absences
// @route   GET /api/student/my-status
// @access  Private (Student)
router.get('/my-status', authMiddleware, roleCheck(['student']), async (req, res) => {
  try {
    const student_id = req.user.id;

    const grades = await Grade.findAll({
      where: { student_id },
      include: [{ model: Module, as: 'module', attributes: ['id', 'name', 'code', 'coefficient'] }],
      order: [['semester', 'ASC'], ['createdAt', 'ASC']]
    });

    const absences = await Absence.findAll({
      where: { student_id },
      include: [{ model: Module, as: 'module', attributes: ['name', 'code'] }],
      order: [['date', 'DESC']]
    });

    const disciplines = await Discipline.findAll({
      where: { student_id }
    });

    const announcements = await Announcement.findAll({
      order: [['createdAt', 'DESC']],
      limit: 5
    });

    const schedules = await Schedule.findAll({
      include: [
        { model: Module, as: 'module', attributes: ['name', 'code'] },
        { model: User, as: 'professor', attributes: ['id', 'full_name'] }
      ]
    });

    // Calculate average (plain mean, kept for compatibility) plus the
    // coefficient-weighted average and GPA /4: each module average
    // (0.4*CC + 0.6*Exam) is weighted by the module coefficient, then
    // GPA = weightedAverage / 20 * 4. Null when there are no grades.
    const totalGrades = grades.length;
    const average = totalGrades > 0
      ? grades.reduce((acc, curr) => acc + parseFloat(curr.mark), 0) / totalGrades
      : 0;
    const academic = computeAcademicSummary(grades);

    res.json({
      success: true,
      data: {
        grades,
        absences,
        disciplines,
        announcements,
        schedules,
        stats: {
          average: average.toFixed(2),
          weightedAverage: academic.weightedAverage,
          gpa: academic.gpa,
          gpaScale: academic.gpaScale,
          totalCoefficient: academic.totalCoefficient,
          weakModules: academic.weakModules,
          totalAbsences: absences.length,
          unjustifiedAbsences: absences.filter(a => a.status === 'unjustified').length
        }
      }
    });
  } catch (error) {
    console.error('Student status error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
