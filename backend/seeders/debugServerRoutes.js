const fs = require('fs');
const path = require('path');

const debugServerRoutes = () => {
  console.log('🔍 Debugging server route registration...');
  
  // Check if admin routes file exists
  const adminRoutesPath = path.join(__dirname, '../routes/admin.js');
  console.log('📁 Admin routes path:', adminRoutesPath);
  console.log('📄 Admin routes exists:', fs.existsSync(adminRoutesPath));
  
  // Try to load admin routes and check for errors
  try {
    const adminRoutes = require('../routes/admin');
    console.log('✅ Admin routes loaded successfully');
    console.log('🛠️ Admin routes type:', typeof adminRoutes);
    
    // Check if it's a function (Express router)
    if (typeof adminRoutes === 'function') {
      console.log('✅ Admin routes is a valid Express router');
    } else {
      console.log('❌ Admin routes is not a function');
      console.log('📋 Admin routes content:', adminRoutes);
    }
    
  } catch (error) {
    console.error('❌ Error loading admin routes:', error.message);
    console.error('📍 Stack:', error.stack);
  }
  
  // Check main server file
  const serverPath = path.join(__dirname, '../index.js');
  console.log('📁 Server path:', serverPath);
  console.log('📄 Server exists:', fs.existsSync(serverPath));
  
  try {
    const serverContent = fs.readFileSync(serverPath, 'utf8');
    
    // Check if admin routes are imported
    if (serverContent.includes("require('./routes/admin')")) {
      console.log('✅ Admin routes are imported in server');
    } else {
      console.log('❌ Admin routes are NOT imported in server');
    }
    
    // Check if admin routes are mounted
    if (serverContent.includes("app.use('/api/admin'")) {
      console.log('✅ Admin routes are mounted in server');
    } else {
      console.log('❌ Admin routes are NOT mounted in server');
    }
    
  } catch (error) {
    console.error('❌ Error reading server file:', error.message);
  }
};

debugServerRoutes();
