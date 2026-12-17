const bcrypt = require('bcrypt');
const { User } = require('../models');

const createAdmin = async () => {
  try {
    // Check if admin already exists
    const existingAdmin = await User.findOne({ where: { email: 'admin@emsi.ma' } });
    
    if (existingAdmin) {
      console.log('✅ Admin user already exists');
      return;
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Create admin user
    const admin = await User.create({
      full_name: 'Administrateur EMSI',
      email: 'admin@emsi.ma',
      password: hashedPassword,
      role: 'admin'
    });

    console.log('✅ Admin user created successfully:', admin.email);
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  }
};

// Run the function
createAdmin();
