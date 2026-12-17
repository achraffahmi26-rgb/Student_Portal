const fs = require('fs');
const path = require('path');

const checkServerStartup = () => {
  console.log('🔍 Checking server startup issues...');
  
  // Check if there are any syntax errors in the main server file
  const serverPath = path.join(__dirname, '../index.js');
  
  try {
    const serverContent = fs.readFileSync(serverPath, 'utf8');
    console.log('✅ Server file read successfully');
    
    // Check for common issues
    const issues = [];
    
    if (serverContent.includes('require(') && !serverContent.includes("require('dotenv'")) {
      console.log('⚠️  dotenv might not be loaded');
    }
    
    if (!serverContent.includes('app.listen')) {
      console.log('⚠️  app.listen might be missing');
    }
    
    if (serverContent.includes('sequelize.sync()') && !serverContent.includes('sequelize.authenticate()')) {
      console.log('⚠️  Database sync without authenticate');
    }
    
    // Try to load the server module to check for runtime errors
    try {
      console.log('🧪 Testing server module loading...');
      
      // Remove the server startup part to just test the module loading
      const moduleTest = serverContent.replace(/app\.listen.*$/, '');
      
      // Create a temporary test file
      const testPath = path.join(__dirname, '../test-server.js');
      fs.writeFileSync(testPath, moduleTest);
      
      // Try to load it
      delete require.cache[require.resolve('../test-server')];
      const testServer = require('../test-server');
      
      console.log('✅ Server module loads without errors');
      
      // Clean up
      fs.unlinkSync(testPath);
      
    } catch (moduleError) {
      console.error('❌ Server module loading error:', moduleError.message);
      console.error('📍 Stack:', moduleError.stack);
    }
    
  } catch (error) {
    console.error('❌ Error reading server file:', error.message);
  }
};

checkServerStartup();
