const { User } = require('../models');
const bcrypt = require('bcrypt');

const checkStudent = async () => {
  try {
    console.log('🔍 Checking student user...');
    
    // Find student user by email
    const student = await User.findOne({ where: { email: 'achraf-fahmi@emsi.ma' } });
    
    if (!student) {
      console.log('❌ Student user not found with email: achraf-fahmi@emsi.ma');
      
      // Check if student@emsi.ma exists instead
      const altStudent = await User.findOne({ where: { email: 'student@emsi.ma' } });
      if (altStudent) {
        console.log('✅ Found student with email: student@emsi.ma');
        console.log('📧 Email:', altStudent.email);
        console.log('👤 Name:', altStudent.full_name);
        console.log('🔑 Role:', altStudent.role);
        
        // Test password validation
        const isValidPassword = await bcrypt.compare('achraf123', altStudent.password);
        console.log('🔐 Password test (achraf123):', isValidPassword ? '✅ Valid' : '❌ Invalid');
        
        // Test with student123
        const isStudentPassword = await bcrypt.compare('student123', altStudent.password);
        console.log('🔐 Password test (student123):', isStudentPassword ? '✅ Valid' : '❌ Invalid');
      }
      return;
    }
    
    console.log('✅ Student user found:');
    console.log('📧 Email:', student.email);
    console.log('👤 Name:', student.full_name);
    console.log('🔑 Role:', student.role);
    console.log('🆔 ID:', student.id);
    
    // Test password validation
    const isValidPassword = await bcrypt.compare('achraf123', student.password);
    console.log('🔐 Password test (achraf123):', isValidPassword ? '✅ Valid' : '❌ Invalid');
    
    // Test with student123
    const isStudentPassword = await bcrypt.compare('student123', student.password);
    console.log('🔐 Password test (student123):', isStudentPassword ? '✅ Valid' : '❌ Invalid');
    
    // List all student users
    const allStudents = await User.findAll({ where: { role: 'student' } });
    console.log('\n📋 All student users:');
    allStudents.forEach(s => {
      console.log(`- ${s.full_name} (${s.email})`);
    });
    
  } catch (error) {
    console.error('❌ Error checking student:', error);
  }
};

checkStudent();
