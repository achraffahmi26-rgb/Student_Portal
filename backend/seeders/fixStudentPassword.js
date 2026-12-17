const { User } = require('../models');
const bcrypt = require('bcrypt');

const fixStudentPassword = async () => {
  try {
    console.log('🔧 Fixing student password...');
    
    // Find student user
    const student = await User.findOne({ where: { email: 'achraf-fahmi@emsi.ma' } });
    
    if (!student) {
      console.log('❌ Student user not found');
      return;
    }
    
    console.log('✅ Found student user:', student.full_name);
    
    // Update password to "achraf123"
    const hashedPassword = await bcrypt.hash('achraf123', 10);
    
    await student.update({ password: hashedPassword });
    
    console.log('✅ Password updated successfully');
    
    // Test the new password
    const isValidPassword = await bcrypt.compare('achraf123', student.password);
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

fixStudentPassword();
