const express = require('express');
const router = express.Router();
const { sequelize } = require('../config/database');
const jwt = require('jsonwebtoken');

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Get student's grades
router.get('/grades', authenticateToken, async (req, res) => {
  try {
    const [grades] = await sequelize.query(`
      SELECT 
        module_name,
        module_code,
        control_1,
        control_2,
        exam,
        average,
        coefficient,
        semester,
        academic_year
      FROM grades 
      WHERE student_id = :studentId AND academic_year = '2025/2026'
      ORDER BY semester, module_name
    `, {
      replacements: { studentId: req.user.userId }
    });

    // If no grades found, insert sample data for IIR 3rd year student
    if (grades.length === 0) {
      await insertSampleGrades(req.user.userId);

      // Fetch again after inserting
      const [newGrades] = await sequelize.query(`
        SELECT 
          module_name,
          module_code,
          control_1,
          control_2,
          exam,
          average,
          coefficient,
          semester,
          academic_year
        FROM grades 
        WHERE student_id = :studentId AND academic_year = '2025/2026'
        ORDER BY semester, module_name
      `, {
        replacements: { studentId: req.user.userId }
      });

      res.json({
        success: true,
        data: { grades: newGrades }
      });
    } else {
      res.json({
        success: true,
        data: { grades }
      });
    }
  } catch (error) {
    console.error('Error fetching grades:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get student's attendance
router.get('/attendance', authenticateToken, async (req, res) => {
  try {
    const [attendance] = await sequelize.query(`
      SELECT 
        date,
        subject,
        status,
        type,
        semester
      FROM attendance 
      WHERE student_id = :studentId AND academic_year = '2025/2026'
      ORDER BY date DESC
    `, {
      replacements: { studentId: req.user.userId }
    });

    // If no attendance found, insert sample data
    if (attendance.length === 0) {
      await insertSampleAttendance(req.user.userId);

      // Fetch again after inserting
      const [newAttendance] = await sequelize.query(`
        SELECT 
          date,
          subject,
          status,
          type,
          semester
        FROM attendance 
        WHERE student_id = :studentId AND academic_year = '2025/2026'
        ORDER BY date DESC
      `, {
        replacements: { studentId: req.user.userId }
      });

      res.json({
        success: true,
        data: { attendance: newAttendance }
      });
    } else {
      res.json({
        success: true,
        data: { attendance }
      });
    }
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Get student's schedule
router.get('/schedule', authenticateToken, async (req, res) => {
  try {
    const [schedule] = await sequelize.query(`
      SELECT 
        day,
        time_slot,
        subject,
        subject_code,
        professor,
        room,
        semester
      FROM schedule 
      WHERE academic_year = '2025/2026'
      ORDER BY 
        FIELD(day, 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'),
        time_slot
    `);

    // If no schedule found, insert sample data
    if (schedule.length === 0) {
      await insertSampleSchedule();

      // Fetch again after inserting
      const [newSchedule] = await sequelize.query(`
        SELECT 
          day,
          time_slot,
          subject,
          subject_code,
          professor,
          room,
          semester
        FROM schedule 
        WHERE academic_year = '2025/2026'
        ORDER BY 
          FIELD(day, 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'),
          time_slot
      `);

      res.json({
        success: true,
        data: { schedule: newSchedule }
      });
    } else {
      res.json({
        success: true,
        data: { schedule }
      });
    }
  } catch (error) {
    console.error('Error fetching schedule:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// Helper function to insert sample grades for IIR student
async function insertSampleGrades(studentId) {
  const sampleGrades = [
    // S1 - IIR 3rd Year Real Modules
    { module_name: 'Java Entreprise Edition', module_code: 'JEE301', control_1: 15, control_2: 16, exam: 17, coefficient: 3, semester: 'S1' },
    { module_name: 'Python pour l\'IA', module_code: 'PYA301', control_1: 14, control_2: 15, exam: 16, coefficient: 3, semester: 'S1' },
    { module_name: 'Réseaux et Sécurité', module_code: 'RSE301', control_1: 13, control_2: 14, exam: 15, coefficient: 3, semester: 'S1' },
    { module_name: 'Gestion de Projet', module_code: 'GPR301', control_1: 16, control_2: 15, exam: 16, coefficient: 2, semester: 'S1' },
    { module_name: 'Anglais Technique', module_code: 'ANG301', control_1: 15, control_2: 16, exam: 17, coefficient: 1, semester: 'S1' },
    // S2 - IIR 3rd Year Real Modules
    { module_name: 'Machine Learning', module_code: 'MLN302', control_1: 16, control_2: 15, exam: 17, coefficient: 3, semester: 'S2' },
    { module_name: 'Cloud et DevOps', module_code: 'CLO302', control_1: 14, control_2: 15, exam: 16, coefficient: 3, semester: 'S2' },
    { module_name: 'Big Data Analytics', module_code: 'BDA302', control_1: 15, control_2: 14, exam: 15, coefficient: 3, semester: 'S2' },
    { module_name: 'Sécurité Avancée', module_code: 'SEC302', control_1: 13, control_2: 14, exam: 15, coefficient: 2, semester: 'S2' },
    { module_name: 'Entrepreneuriat', module_code: 'ENT302', control_1: 16, control_2: 17, exam: 18, coefficient: 1, semester: 'S2' }
  ];

  for (const grade of sampleGrades) {
    const average = ((grade.control_1 + grade.control_2 + (grade.exam * 2)) / 4).toFixed(2);
    await sequelize.query(`
      INSERT INTO grades (student_id, module_name, module_code, control_1, control_2, exam, average, coefficient, semester, academic_year)
      VALUES (:studentId, :module_name, :module_code, :control_1, :control_2, :exam, :average, :coefficient, :semester, '2025/2026')
    `, {
      replacements: {
        studentId,
        module_name: grade.module_name,
        module_code: grade.module_code,
        control_1: grade.control_1,
        control_2: grade.control_2,
        exam: grade.exam,
        average,
        coefficient: grade.coefficient,
        semester: grade.semester
      }
    });
  }
}

// Helper function to insert sample attendance
async function insertSampleAttendance(studentId) {
  const sampleAttendance = [
    { date: '2025-01-15', subject: 'Algorithmique Avancée', status: 'Present', type: 'Course', semester: 'S1' },
    { date: '2025-01-18', subject: 'Base de Données', status: 'Late', type: 'Course', semester: 'S1' },
    { date: '2025-01-22', subject: 'Réseaux Informatiques', status: 'Absent', type: 'Course', semester: 'S1' },
    { date: '2025-01-25', subject: 'Développement Web', status: 'Present', type: 'TD', semester: 'S1' },
    { date: '2025-02-01', subject: 'Mathématiques Appliquées', status: 'Present', type: 'Exam', semester: 'S1' },
    { date: '2025-02-15', subject: 'Intelligence Artificielle', status: 'Present', type: 'Course', semester: 'S2' },
    { date: '2025-02-18', subject: 'Sécurité Informatique', status: 'Late', type: 'Course', semester: 'S2' },
    { date: '2025-02-22', subject: 'Cloud Computing', status: 'Present', type: 'TP', semester: 'S2' },
    { date: '2025-02-25', subject: 'Machine Learning', status: 'Present', type: 'Course', semester: 'S2' },
    { date: '2025-03-01', subject: 'Gestion de Projet', status: 'Present', type: 'TD', semester: 'S2' }
  ];

  for (const attendance of sampleAttendance) {
    await sequelize.query(`
      INSERT INTO attendance (student_id, date, subject, status, type, semester, academic_year)
      VALUES (:studentId, :date, :subject, :status, :type, :semester, '2025/2026')
    `, {
      replacements: {
        studentId,
        date: attendance.date,
        subject: attendance.subject,
        status: attendance.status,
        type: attendance.type,
        semester: attendance.semester
      }
    });
  }
}

// Helper function to insert sample schedule
async function insertSampleSchedule() {
  const sampleSchedule = [
    // Lundi - IIR Schedule
    { day: 'Lundi', time_slot: '08:30-10:00', subject: 'Java Entreprise Edition', subject_code: 'JEE301', professor: 'Prof. Alami', room: 'A101', semester: 'S1' },
    { day: 'Lundi', time_slot: '10:15-11:45', subject: 'Python pour l\'IA', subject_code: 'PYA301', professor: 'Prof. Karim', room: 'B205', semester: 'S1' },
    { day: 'Lundi', time_slot: '14:00-15:30', subject: 'Machine Learning', subject_code: 'MLN302', professor: 'Prof. Ahmed', room: 'C301', semester: 'S2' },
    // Mardi
    { day: 'Mardi', time_slot: '08:30-10:00', subject: 'Réseaux Informatiques', subject_code: 'RES301', professor: 'Prof. Youssef', room: 'A102', semester: 'S1' },
    { day: 'Mardi', time_slot: '10:15-11:45', subject: 'Sécurité Informatique', subject_code: 'SEC302', professor: 'Prof. Sara', room: 'B206', semester: 'S2' },
    { day: 'Mardi', time_slot: '14:00-15:30', subject: 'Développement Web', subject_code: 'WEB301', professor: 'Prof. Omar', room: 'C302', semester: 'S1' },
    // Mercredi
    { day: 'Mercredi', time_slot: '08:30-10:00', subject: 'Cloud Computing', subject_code: 'CLD302', professor: 'Prof. Fatima', room: 'A103', semester: 'S2' },
    { day: 'Mercredi', time_slot: '10:15-11:45', subject: 'Mathématiques Appliquées', subject_code: 'MAT301', professor: 'Prof. Hassan', room: 'B207', semester: 'S1' },
    { day: 'Mercredi', time_slot: '14:00-15:30', subject: 'Machine Learning', subject_code: 'MLN302', professor: 'Prof. Nadia', room: 'C303', semester: 'S2' },
    // Jeudi
    { day: 'Jeudi', time_slot: '08:30-10:00', subject: 'Algorithmique Avancée', subject_code: 'AAV301', professor: 'Prof. Alami', room: 'A104', semester: 'S1' },
    { day: 'Jeudi', time_slot: '10:15-11:45', subject: 'Cloud Computing', subject_code: 'CLD302', professor: 'Prof. Fatima', room: 'B208', semester: 'S2' },
    { day: 'Jeudi', time_slot: '14:00-15:30', subject: 'Base de Données', subject_code: 'BDD301', professor: 'Prof. Karim', room: 'C304', semester: 'S1' },
    // Vendredi
    { day: 'Vendredi', time_slot: '08:30-10:00', subject: 'Sécurité Informatique', subject_code: 'SEC302', professor: 'Prof. Sara', room: 'A105', semester: 'S2' },
    { day: 'Vendredi', time_slot: '10:15-11:45', subject: 'Machine Learning', subject_code: 'MLN302', professor: 'Prof. Nadia', room: 'B209', semester: 'S2' },
    { day: 'Vendredi', time_slot: '14:00-15:30', subject: 'Gestion de Projet', subject_code: 'GPR302', professor: 'Prof. Khalid', room: 'C305', semester: 'S2' }
  ];

  for (const schedule of sampleSchedule) {
    await sequelize.query(`
      INSERT INTO schedule (day, time_slot, subject, subject_code, professor, room, semester, academic_year)
      VALUES (:day, :time_slot, :subject, :subject_code, :professor, :room, :semester, '2025/2026')
    `, {
      replacements: {
        day: schedule.day,
        time_slot: schedule.time_slot,
        subject: schedule.subject,
        subject_code: schedule.subject_code,
        professor: schedule.professor,
        room: schedule.room,
        semester: schedule.semester
      }
    });
  }
}

module.exports = router;
