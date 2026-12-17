const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const testSimpleServer = () => {
  console.log('🔍 Testing simple server setup...');
  
  const app = express();
  
  // Basic middleware
  app.use(cors());
  app.use(cookieParser());
  app.use(express.json());
  
  // Test route
  app.get('/test', (req, res) => {
    res.json({ message: 'Test route working!' });
  });
  
  // Auth test route
  app.post('/api/auth/login', (req, res) => {
    res.json({ success: true, message: 'Auth test working!' });
  });
  
  // Admin test route
  app.get('/api/admin/users', (req, res) => {
    res.json({ success: true, message: 'Admin test working!' });
  });
  
  const server = app.listen(3005, () => {
    console.log('🧪 Simple test server on port 3005');
    
    const http = require('http');
    
    const testRoutes = async () => {
      const routes = [
        { path: '/test', method: 'GET' },
        { path: '/api/auth/login', method: 'POST' },
        { path: '/api/admin/users', method: 'GET' }
      ];
      
      for (const route of routes) {
        try {
          const response = await new Promise((resolve, reject) => {
            const req = http.request({
              hostname: 'localhost',
              port: 3005,
              path: route.path,
              method: route.method,
              headers: route.method === 'POST' ? {
                'Content-Type': 'application/json',
                'Content-Length': JSON.stringify({}).length
              } : {}
            }, (res) => {
              let data = '';
              res.on('data', chunk => data += chunk);
              res.on('end', () => {
                resolve({ status: res.statusCode, data: data });
              });
            });
            
            req.on('error', reject);
            
            if (route.method === 'POST') {
              req.write('{}');
            }
            req.end();
          });
          
          console.log(`${route.method} ${route.path} - Status: ${response.status}`);
          console.log(`${route.method} ${route.path} - Response: ${response.data}`);
          
        } catch (error) {
          console.log(`${route.method} ${route.path} - Error: ${error.message}`);
        }
      }
      
      server.close();
    };
    
    setTimeout(testRoutes, 1000);
  });
};

testSimpleServer();
