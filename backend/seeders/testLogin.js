const { User } = require('../models');

const testLogin = async () => {
  try {
    console.log('🔍 Testing admin login...');
    
    // Find admin user
    const admin = await User.findOne({ where: { email: 'admin@emsi.ma' } });
    
    if (!admin) {
      console.log('❌ Admin user not found');
      return;
    }

    console.log('✅ Admin user found:', admin.email);
    console.log('🔑 Role:', admin.role);
    
    // Test password validation using the model's method
    const isValidPassword = await admin.validatePassword('admin123');
    console.log('🔐 Password validation:', isValidPassword ? '✅ SUCCESS' : '❌ FAILED');
    
    if (isValidPassword) {
      console.log('\n🎉 Admin login should work now!');
      console.log('📧 Email: admin@emsi.ma');
      console.log('🔑 Password: admin123');
      console.log('🌐 Try logging in at: http://localhost:5174');
    } else {
      console.log('\n❌ Password validation still failing');
    }

  } catch (error) {
    console.error('❌ Error testing login:', error);
  }
};

testLogin();
