const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const { Grade, Absence, Schedule, Module, User } = require('../models');

// Student dashboard backed by the real Sequelize models.
//
// The previous version queried separate raw-SQL tables
// (grades/attendance/schedule) that the rest of the app never writes to,
// read req.user.userId while login tokens carry { id }, destructured
// { sequelize } from a module that exports the instance directly, and
// inserted invented sample grades/attendance/schedule rows on GET when
// a student had no data. This version returns the student's real data
// (empty arrays when there is none) in the same response shape.
router.use(authMiddleware, roleCheck(['student']));

const ACADEMIC_YEAR = process.env.ACADEMIC_YEAR || '2025/2026';
const DAY_FR = {
  Monday: 'Lundi',
  Tuesday: 'Mardi',
  Wednesday: 'Mercredi',
  Thursday: 'Jeudi',
  Friday: 'Vendredi',
  Saturday: 'Samedi'
};
const DAY_ORDER = Object.keys(DAY_FR);

// GET /api/dashboard/grades
router.get('/grades', async (req, res) => {
  try {
    const rows = await Grade.findAll({
      where: { student_id: req.user.id },
      include: [{ model: Module, as: 'module', attributes: ['id', 'code', 'name', 'coefficient'] }],
      order: [['semester', 'ASC'], ['createdAt', 'ASC']]
    });

    const byModuleSemester = new Map();
    rows.forEach((grade) => {
      if (!grade.module) return;
      const key = `${grade.module_id}-${grade.semester}`;
      if (!byModuleSemester.has(key)) {
        byModuleSemester.set(key, {
          module_name: grade.module.name,
          module_code: grade.module.code,
          control_1: null,
          control_2: null,
          exam: null,
          average: null,
          coefficient: parseFloat(grade.module.coefficient),
          semester: grade.semester,
          academic_year: ACADEMIC_YEAR,
          _cc: []
        });
      }
      const entry = byModuleSemester.get(key);
      if (grade.exam_type === 'CC') entry._cc.push(parseFloat(grade.mark));
      if (grade.exam_type === 'Exam') entry.exam = parseFloat(grade.mark);
    });

    const grades = [...byModuleSemester.values()].map((entry) => {
      const cc = entry._cc;
      entry.control_1 = cc.length > 0 ? cc[0] : null;
      entry.control_2 = cc.length > 1 ? cc[1] : null;
      const ccAverage = cc.length > 0 ? cc.reduce((sum, m) => sum + m, 0) / cc.length : null;
      if (ccAverage !== null && entry.exam !== null) {
        entry.average = Number((ccAverage * 0.4 + entry.exam * 0.6).toFixed(2));
      } else if (entry.exam !== null) {
        entry.average = entry.exam;
      } else if (ccAverage !== null) {
        entry.average = Number(ccAverage.toFixed(2));
      }
      delete entry._cc;
      return entry;
    }).sort((a, b) => a.semester.localeCompare(b.semester)
      || a.module_name.localeCompare(b.module_name));

    return res.json({ success: true, data: { grades } });
  } catch (error) {
    console.error('Dashboard grades error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching grades.' });
  }
});

// GET /api/dashboard/attendance
router.get('/attendance', async (req, res) => {
  try {
    const rows = await Absence.findAll({
      where: { student_id: req.user.id },
      include: [{ model: Module, as: 'module', attributes: ['id', 'code', 'name'] }],
      order: [['date', 'DESC']]
    });

    const attendance = rows.map((absence) => ({
      id: absence.id,
      date: absence.date,
      subject: absence.module ? absence.module.name : null,
      subject_code: absence.module ? absence.module.code : null,
      status: 'Absent',
      absence_status: absence.status,
      reason: absence.reason,
      type: 'Course',
      semester: null,
      academic_year: ACADEMIC_YEAR
    }));

    return res.json({ success: true, data: { attendance } });
  } catch (error) {
    console.error('Dashboard attendance error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching attendance.' });
  }
});

// GET /api/dashboard/schedule
router.get('/schedule', async (req, res) => {
  try {
    const rows = await Schedule.findAll({
      include: [
        { model: Module, as: 'module', attributes: ['id', 'code', 'name'] },
        { model: User, as: 'professor', attributes: ['id', 'full_name'] }
      ]
    });

    const schedule = rows
      .sort((a, b) => (DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day))
        || String(a.start_time).localeCompare(String(b.start_time)))
      .map((entry) => ({
        id: entry.id,
        day: DAY_FR[entry.day] || entry.day,
        day_en: entry.day,
        time_slot: `${String(entry.start_time).slice(0, 5)}-${String(entry.end_time).slice(0, 5)}`,
        start_time: entry.start_time,
        end_time: entry.end_time,
        subject: entry.module ? entry.module.name : null,
        subject_code: entry.module ? entry.module.code : null,
        professor: entry.professor ? entry.professor.full_name : null,
        room: entry.room,
        semester: null,
        academic_year: ACADEMIC_YEAR
      }));

    return res.json({ success: true, data: { schedule } });
  } catch (error) {
    console.error('Dashboard schedule error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching schedule.' });
  }
});

module.exports = router;
