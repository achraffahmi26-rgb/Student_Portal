const { User } = require('../models');
const bcrypt = require('bcrypt');

const checkAdmin = async () => {
  try {
    // Find admin user
    const admin = await User.findOne({ where: { email: 'admin@emsi.ma' } });
    
    if (!admin) {
      console.log('❌ Admin user not found');
      return;
    }

    console.log('✅ Admin user found:');
    console.log('📧 Email:', admin.email);
    console.log('👤 Name:', admin.full_name);
    console.log('🔑 Role:', admin.role);
    console.log('🆔 ID:', admin.id);
    console.log('📅 Created:', admin.createdAt);

    // Test password validation
    const isValidPassword = await bcrypt.compare('admin123', admin.password);
    console.log('🔐 Password test (admin123):', isValidPassword ? '✅ Valid' : '❌ Invalid');

    // Test with wrong password
    const isWrongPassword = await bcrypt.compare('wrongpassword', admin.password);
    console.log('🔐 Password test (wrongpassword):', isWrongPassword ? '❌ Unexpectedly Valid' : '✅ Invalid (as expected)');

  } catch (error) {
    console.error('❌ Error checking admin:', error);
  }
};

checkAdmin();
