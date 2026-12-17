const { User } = require('../models');

const fixStudentPasswordCorrect = async () => {
  try {
    console.log('🔧 Fixing student password the correct way...');
    
    // Find student user
    const student = await User.findOne({ where: { email: 'achraf-fahmi@emsi.ma' } });
    
    if (!student) {
      console.log('❌ Student user not found');
      return;
    }
    
    console.log('✅ Found student user:', student.full_name);
    
    // Update password using plain password (model will hash it)
    await student.update({ password: 'achraf123' });
    
    console.log('✅ Password updated successfully');
    
    // Test the new password
    const isValidPassword = await student.validatePassword('achraf123');
    console.log('🔐 Password validation test:', isValidPassword ? '✅ SUCCESS' : '❌ FAILED');
    
    if (isValidPassword) {
      console.log('\n🎉 Student login credentials are now:');
      console.log('📧 Email: achraf-fahmi@emsi.ma');
      console.log('🔑 Password: achraf123');
      console.log('🎓 Role: student');
    }
    
  } catch (error) {
    console.error('❌ Error fixing student password:', error);
  }
};

fixStudentPasswordCorrect();
