require('dotenv').config();
const {
  sequelize, User, Module, Grade, Absence, Schedule, Announcement
} = require('../models');

// Idempotent demo seed: safe to run repeatedly, never drops tables.
// Demo passwords can be overridden with DEMO_ADMIN_PASSWORD /
// DEMO_PROFESSOR_PASSWORD / DEMO_STUDENT_PASSWORD. Refuses to run in
// production unless ALLOW_DEMO_SEED=true is set explicitly.
// SEED_FORCE=true (non-production only) drops and recreates all tables.
const DEMO_USERS = [
  {
    full_name: 'Demo Admin',
    email: 'admin@emsi.ma',
    password: process.env.DEMO_ADMIN_PASSWORD || 'admin12345',
    role: 'admin'
  },
  {
    full_name: 'Dr. Fatima Zahra',
    email: 'professor@emsi.ma',
    password: process.env.DEMO_PROFESSOR_PASSWORD || 'professor123',
    role: 'professor'
  },
  {
    full_name: 'Ahmed Mohammed',
    email: 'student@emsi.ma',
    password: process.env.DEMO_STUDENT_PASSWORD || 'student123',
    role: 'student'
  }
];

const DEMO_MODULES = [
  { code: 'M101', name: 'Mathematics', coefficient: 3.0 },
  { code: 'P101', name: 'Physics', coefficient: 2.5 },
  { code: 'C101', name: 'Computer Science', coefficient: 3.5 },
  { code: 'E101', name: 'Electronics', coefficient: 2.0 },
  { code: 'L101', name: 'French Language', coefficient: 1.5 }
];

// Deterministic marks so demo averages are stable between runs.
const DEMO_MARKS = [
  { cc: 14, exam: 15 },
  { cc: 12, exam: 13 },
  { cc: 16, exam: 17 },
  { cc: 11, exam: 12 },
  { cc: 15, exam: 14 }
];

async function seedDemo({ force = false } = {}) {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to seed demo data in production (set ALLOW_DEMO_SEED=true to override).');
  }

  await sequelize.sync({ force });

  const users = {};
  for (const demoUser of DEMO_USERS) {
    const [user] = await User.findOrCreate({
      where: { email: demoUser.email },
      defaults: demoUser
    });
    users[demoUser.role] = user;
  }
  const { student, professor } = users;

  const modules = [];
  for (const demoModule of DEMO_MODULES) {
    const [module] = await Module.findOrCreate({
      where: { code: demoModule.code },
      defaults: demoModule
    });
    modules.push(module);
  }

  for (let i = 0; i < modules.length; i += 1) {
    await Grade.findOrCreate({
      where: {
        student_id: student.id, module_id: modules[i].id, exam_type: 'CC', semester: 'S1'
      },
      defaults: { mark: DEMO_MARKS[i].cc, professor_id: professor.id }
    });
    await Grade.findOrCreate({
      where: {
        student_id: student.id, module_id: modules[i].id, exam_type: 'Exam', semester: 'S1'
      },
      defaults: { mark: DEMO_MARKS[i].exam, professor_id: professor.id }
    });
  }

  const absenceData = [
    { daysAgo: 7, status: 'justified', reason: 'Medical appointment' },
    { daysAgo: 14, status: 'unjustified', reason: null },
    { daysAgo: 21, status: 'unjustified', reason: null }
  ];
  for (let i = 0; i < absenceData.length; i += 1) {
    const date = new Date();
    date.setDate(date.getDate() - absenceData[i].daysAgo);
    await Absence.findOrCreate({
      where: {
        student_id: student.id,
        module_id: modules[i % modules.length].id,
        date: date.toISOString().slice(0, 10)
      },
      defaults: {
        status: absenceData[i].status,
        reason: absenceData[i].reason,
        professor_id: professor.id
      }
    });
  }

  const scheduleData = [
    { module: 0, day: 'Monday', start_time: '08:00:00', end_time: '10:00:00', room: 'A101' },
    { module: 1, day: 'Monday', start_time: '10:15:00', end_time: '12:15:00', room: 'B201' },
    { module: 2, day: 'Tuesday', start_time: '08:00:00', end_time: '11:00:00', room: 'Lab301' },
    { module: 3, day: 'Tuesday', start_time: '13:00:00', end_time: '15:00:00', room: 'A102' },
    { module: 4, day: 'Wednesday', start_time: '10:00:00', end_time: '11:30:00', room: 'C101' },
    { module: 0, day: 'Thursday', start_time: '14:00:00', end_time: '16:00:00', room: 'A101' },
    { module: 2, day: 'Friday', start_time: '08:00:00', end_time: '11:00:00', room: 'Lab301' }
  ];
  for (const entry of scheduleData) {
    await Schedule.findOrCreate({
      where: {
        module_id: modules[entry.module].id,
        day: entry.day,
        start_time: entry.start_time,
        professor_id: professor.id
      },
      defaults: {
        end_time: entry.end_time,
        room: entry.room
      }
    });
  }

  await Announcement.findOrCreate({
    where: { title: 'Welcome to the Student Portal', professor_id: professor.id },
    defaults: {
      content: 'Demo announcement created by the seed script.',
      type: 'general'
    }
  });

  return users;
}

if (require.main === module) {
  const force = process.env.SEED_FORCE === 'true';
  if (force && process.env.NODE_ENV === 'production') {
    console.error('SEED_FORCE is not allowed in production.');
    process.exit(1);
  }
  seedDemo({ force })
    .then(() => {
      console.log('Demo data seeded (existing rows were kept).');
      console.log('Demo accounts: admin@emsi.ma, professor@emsi.ma, student@emsi.ma');
      console.log('Passwords: see README.md (override with DEMO_*_PASSWORD env vars).');
    })
    .catch((error) => {
      console.error('Error seeding database:', error.message);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}

module.exports = { seedDemo, DEMO_USERS };
