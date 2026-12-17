require('dotenv').config();
const { sequelize, User, Module, Grade, Absence, Schedule } = require('../models');

const seedDatabase = async () => {
  try {
    // Connect to database
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
    await sequelize.sync({ force: true });
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('Database synchronized successfully.');

    // Create users
    const student = await User.create({
      full_name: 'Ahmed Mohammed',
      email: 'student@emsi.ma',
      password: 'student123',
      role: 'student'
    });

    const professor = await User.create({
      full_name: 'Dr. Fatima Zahra',
      email: 'professor@emsi.ma',
      password: 'professor123',
      role: 'professor'
    });

    console.log('Users created successfully.');

    // Create modules
    const modules = await Module.bulkCreate([
      { code: 'M101', name: 'Mathematics', coefficient: 3.0 },
      { code: 'P101', name: 'Physics', coefficient: 2.5 },
      { code: 'C101', name: 'Computer Science', coefficient: 3.5 },
      { code: 'E101', name: 'Electronics', coefficient: 2.0 },
      { code: 'L101', name: 'French Language', coefficient: 1.5 }
    ]);

    console.log('Modules created successfully.');

    // Create grades for student
    const grades = [];
    modules.forEach(module => {
      // CC grades
      grades.push({
        student_id: student.id,
        module_id: module.id,
        mark: (Math.random() * 5 + 12).toFixed(2), // Random between 12-17
        exam_type: 'CC',
        semester: 'S1'
      });

      // Exam grades
      grades.push({
        student_id: student.id,
        module_id: module.id,
        mark: (Math.random() * 6 + 11).toFixed(2), // Random between 11-17
        exam_type: 'Exam',
        semester: 'S1'
      });
    });

    await Grade.bulkCreate(grades);
    console.log('Grades created successfully.');

    // Create absences
    const absences = [];
    const today = new Date();
    for (let i = 0; i < 5; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - (i * 7)); // One week apart

      absences.push({
        student_id: student.id,
        module_id: modules[i % modules.length].id,
        date: date.toISOString().split('T')[0],
        status: Math.random() > 0.7 ? 'justified' : 'unjustified',
        reason: Math.random() > 0.7 ? 'Medical appointment' : null
      });
    }

    await Absence.bulkCreate(absences);
    console.log('Absences created successfully.');

    // Create schedule
    const scheduleData = [
      {
        module_id: modules[0].id, // Mathematics
        day: 'Monday',
        start_time: '08:00',
        end_time: '10:00',
        room: 'A101',
        professor_id: professor.id
      },
      {
        module_id: modules[1].id, // Physics
        day: 'Monday',
        start_time: '10:15',
        end_time: '12:15',
        room: 'B201',
        professor_id: professor.id
      },
      {
        module_id: modules[2].id, // Computer Science
        day: 'Tuesday',
        start_time: '08:00',
        end_time: '11:00',
        room: 'Lab301',
        professor_id: professor.id
      },
      {
        module_id: modules[3].id, // Electronics
        day: 'Tuesday',
        start_time: '13:00',
        end_time: '15:00',
        room: 'A102',
        professor_id: professor.id
      },
      {
        module_id: modules[4].id, // French
        day: 'Wednesday',
        start_time: '10:00',
        end_time: '11:30',
        room: 'C101',
        professor_id: professor.id
      },
      {
        module_id: modules[0].id, // Mathematics
        day: 'Thursday',
        start_time: '14:00',
        end_time: '16:00',
        room: 'A101',
        professor_id: professor.id
      },
      {
        module_id: modules[2].id, // Computer Science
        day: 'Friday',
        start_time: '08:00',
        end_time: '11:00',
        room: 'Lab301',
        professor_id: professor.id
      }
    ];

    await Schedule.bulkCreate(scheduleData);
    console.log('Schedule created successfully.');

    console.log('\n=== Database Seeded Successfully ===');
    console.log('\nLogin Credentials:');
    console.log('Student: student@emsi.ma / student123');
    console.log('Professor: professor@emsi.ma / professor123');
    console.log('\nDatabase is ready for testing!');

  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await sequelize.close();
  }
};

// Run the seed function
seedDatabase();
