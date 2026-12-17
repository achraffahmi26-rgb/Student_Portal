const sequelize = require('../config/database');

async function createTables() {
  try {
    await sequelize.authenticate();
    console.log('📡 Database connected.');

    // Create grades table
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS grades (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        module_name VARCHAR(255) NOT NULL,
        module_code VARCHAR(50) NOT NULL,
        control_1 DECIMAL(4,2),
        control_2 DECIMAL(4,2),
        exam DECIMAL(4,2),
        average DECIMAL(4,2),
        coefficient DECIMAL(3,1) NOT NULL DEFAULT 1,
        semester ENUM('S1', 'S2') NOT NULL,
        academic_year VARCHAR(20) NOT NULL DEFAULT '2025/2026',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES Users(id) ON DELETE CASCADE
      )
    `);

    // Create attendance table
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        date DATE NOT NULL,
        subject VARCHAR(255) NOT NULL,
        status ENUM('Present', 'Absent', 'Late') NOT NULL,
        type ENUM('Course', 'Exam', 'TD', 'TP') NOT NULL,
        semester ENUM('S1', 'S2') NOT NULL,
        academic_year VARCHAR(20) NOT NULL DEFAULT '2025/2026',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES Users(id) ON DELETE CASCADE
      )
    `);

    // Create schedule table
    await sequelize.query(`
      CREATE TABLE IF NOT EXISTS schedule (
        id INT AUTO_INCREMENT PRIMARY KEY,
        day ENUM('Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi') NOT NULL,
        time_slot VARCHAR(20) NOT NULL,
        subject VARCHAR(255) NOT NULL,
        subject_code VARCHAR(50) NOT NULL,
        professor VARCHAR(255) NOT NULL,
        room VARCHAR(50) NOT NULL,
        semester ENUM('S1', 'S2') NOT NULL,
        academic_year VARCHAR(20) NOT NULL DEFAULT '2025/2026',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('✅ Tables created successfully!');
    console.log('📊 Tables: grades, attendance, schedule');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await sequelize.close();
  }
}

createTables();
