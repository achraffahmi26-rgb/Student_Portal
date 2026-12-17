const bcrypt = require('bcrypt');
const { User } = require('../models');

const debugPassword = async () => {
  try {
    // Test bcrypt hashing directly
    const testPassword = 'admin123';
    console.log('🔍 Testing bcrypt hashing...');
    
    // Hash with same parameters as our seeder
    const hash1 = await bcrypt.hash(testPassword, 10);
    console.log('📝 Hash 1:', hash1);
    
    const hash2 = await bcrypt.hash(testPassword, 10);
    console.log('📝 Hash 2:', hash2);
    
    // Test validation
    const isValid1 = await bcrypt.compare(testPassword, hash1);
    console.log('✅ Hash 1 validation:', isValid1);
    
    const isValid2 = await bcrypt.compare(testPassword, hash2);
    console.log('✅ Hash 2 validation:', isValid2);
    
    // Now create admin user manually
    console.log('\n👤 Creating admin user manually...');
    
    // Delete existing admin
    const existingAdmin = await User.findOne({ where: { email: 'admin@emsi.ma' } });
    if (existingAdmin) {
      await existingAdmin.destroy();
      console.log('🗑️ Deleted existing admin');
    }
    
    // Create new admin with explicit hash
    const correctHash = await bcrypt.hash('admin123', 10);
    console.log('🔐 Generated hash for admin:', correctHash);
    
    const admin = await User.create({
      full_name: 'Administrateur EMSI',
      email: 'admin@emsi.ma',
      password: correctHash,
      role: 'admin'
    });
    
    console.log('✅ Admin created with ID:', admin.id);
    
    // Test the created user's password
    const testUser = await User.findOne({ where: { email: 'admin@emsi.ma' } });
    const passwordValid = await bcrypt.compare('admin123', testUser.password);
    console.log('🔐 Final password test:', passwordValid ? '✅ SUCCESS' : '❌ FAILED');
    
    if (!passwordValid) {
      console.log('❌ Something is wrong with password storage');
      console.log('Stored hash:', testUser.password);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
};

debugPassword();
