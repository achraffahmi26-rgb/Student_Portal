const express = require('express');
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const testMiddlewareChain = async () => {
  console.log('🔍 Testing middleware chain...');
  
  // Create test app with step-by-step middleware
  const testApp = express();
  testApp.use(express.json());
  
  // Add logging middleware
  testApp.use((req, res, next) => {
    console.log('📝 Request received:', req.method, req.path);
    next();
  });
  
  // Test with just auth middleware
  testApp.use('/test-auth', authMiddleware, (req, res) => {
    console.log('✅ Auth middleware passed');
    console.log('👤 User:', req.user);
    res.json({ success: true, user: req.user });
  });
  
  // Test with auth + role check
  testApp.use('/test-admin', authMiddleware, roleCheck(['admin']), (req, res) => {
    console.log('✅ Both auth and role check passed');
    res.json({ success: true, user: req.user });
  });
  
  // Add admin routes with middleware
  testApp.use('/api/admin', authMiddleware, roleCheck(['admin']), require('../routes/admin'));
  
  const testServer = testApp.listen(3002, () => {
    console.log('🧪 Test server on port 3002');
    
    const http = require('http');
    const testRoute = async (path, token) => {
      try {
        const response = await new Promise((resolve, reject) => {
          const req = http.request({
            hostname: 'localhost',
            port: 3002,
            path: path,
            method: 'GET',
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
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
        
        console.log(`${path} - Status: ${response.status}`);
        if (response.status !== 200) {
          console.log(`${path} - Response: ${response.data}`);
        }
      } catch (error) {
        console.error(`${path} - Error:`, error.message);
      }
    };
    
    // Get token first
    const getLoginToken = async () => {
      const loginData = JSON.stringify({ email: 'admin@emsi.ma', password: 'admin123' });
      
      const loginResponse = await new Promise((resolve, reject) => {
        const req = http.request({
          hostname: 'localhost',
          port: 3000, // Main server for login
          path: '/api/auth/login',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(loginData)
          }
        }, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            resolve(JSON.parse(data));
          });
        });

        req.on('error', reject);
        req.write(loginData);
        req.end();
      });
      
      return loginResponse.token;
    };
    
    // Run tests
    getLoginToken().then(token => {
      console.log('\n🔑 Got token, testing routes...');
      
      setTimeout(() => {
        testRoute('/test-auth', token);
        testRoute('/test-admin', token);
        testRoute('/api/admin/users', token);
        
        testServer.close();
      }, 1000);
    });
  });
};

testMiddlewareChain();
