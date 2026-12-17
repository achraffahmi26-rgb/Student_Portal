const bcrypt = require('bcrypt');
const { User } = require('../models');

const recreateAdmin = async () => {
  try {
    // Delete existing admin user if exists
    const existingAdmin = await User.findOne({ where: { email: 'admin@emsi.ma' } });
    
    if (existingAdmin) {
      await existingAdmin.destroy();
      console.log('🗑️ Deleted existing admin user');
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Create new admin user
    const admin = await User.create({
      full_name: 'Administrateur EMSI',
      email: 'admin@emsi.ma',
      password: hashedPassword,
      role: 'admin'
    });

    console.log('✅ Admin user created successfully:', admin.email);
    console.log('📋 Role:', admin.role);
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  }
};

// Run the function
recreateAdmin();
