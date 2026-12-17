const express = require('express');
const adminController = require('../controllers/adminController');

// Create a test app without middleware
const testApp = express();
testApp.use(express.json());

// Add admin routes without middleware
testApp.get('/api/admin/users', adminController.getAllUsers);

// Start test server
const testServer = testApp.listen(3001, () => {
  console.log('🧪 Test server running on port 3001');
  
  const http = require('http');
  
  // Test the route
  const testRoute = async () => {
    try {
      const response = await new Promise((resolve, reject) => {
        const req = http.request({
          hostname: 'localhost',
          port: 3001,
          path: '/api/admin/users',
          method: 'GET'
        }, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            resolve({ status: res.statusCode, data: data });
          });
        });
        
        req.on('error', reject);
        req.end();
      });
      
      console.log('Test Route Status:', response.status);
      console.log('Test Route Response:', response.data.substring(0, 100));
      
      testServer.close();
    } catch (error) {
      console.error('Test Error:', error.message);
      testServer.close();
    }
  };
  
  // Wait a bit then test
  setTimeout(testRoute, 1000);
});
