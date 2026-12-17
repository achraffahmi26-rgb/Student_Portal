const { User } = require('../models');

const createAdminFixed = async () => {
  try {
    // Delete existing admin user if exists
    const existingAdmin = await User.findOne({ where: { email: 'admin@emsi.ma' } });
    
    if (existingAdmin) {
      await existingAdmin.destroy();
      console.log('🗑️ Deleted existing admin user');
    }

    // Create new admin user with PLAIN password (model will hash it)
    const admin = await User.create({
      full_name: 'Administrateur EMSI',
      email: 'admin@emsi.ma',
      password: 'admin123', // Plain password - model will hash it
      role: 'admin'
    });

    console.log('✅ Admin user created successfully:', admin.email);
    console.log('📋 Role:', admin.role);
    console.log('🆔 ID:', admin.id);

    // Test the password
    const testPassword = await admin.validatePassword('admin123');
    console.log('🔐 Password validation test:', testPassword ? '✅ SUCCESS' : '❌ FAILED');

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  }
};

// Run the function
createAdminFixed();
