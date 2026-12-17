const express = require('express');
const adminController = require('../controllers/adminController');

const testDirectRoute = () => {
  console.log('🔍 Testing direct admin route registration...');
  
  const app = express();
  app.use(express.json());
  
  // Add admin routes directly to main app
  app.get('/api/admin/users', adminController.getAllUsers);
  
  const server = app.listen(3003, () => {
    console.log('🧪 Direct test server on port 3003');
    
    const http = require('http');
    
    const testCall = async () => {
      try {
        const response = await new Promise((resolve, reject) => {
          const req = http.request({
            hostname: 'localhost',
            port: 3003,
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
        
        console.log('Direct Route Status:', response.status);
        console.log('Direct Route Response:', response.data.substring(0, 100));
        
        server.close();
      } catch (error) {
        console.error('Direct Route Error:', error.message);
        server.close();
      }
    };
    
    setTimeout(testCall, 1000);
  });
};

testDirectRoute();
