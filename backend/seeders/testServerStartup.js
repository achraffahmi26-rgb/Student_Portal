const http = require('http');

const testServerStartup = async () => {
  console.log('🔍 Testing server startup and route registration...');
  
  try {
    // Test if server responds to basic requests
    const testBasicRoutes = async () => {
      const routes = [
        '/api/auth/login',
        '/api/admin/users',
        '/api/professor/students',
        '/api/student/grades'
      ];
      
      for (const route of routes) {
        try {
          const response = await new Promise((resolve, reject) => {
            const req = http.request({
              hostname: 'localhost',
              port: 3000,
              path: route,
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
          
          console.log(`${route} - Status: ${response.status}`);
          
          if (response.status === 404 && route.includes('/api/admin')) {
            console.log(`❌ Admin route not found: ${route}`);
          }
          
        } catch (error) {
          console.log(`${route} - Error: ${error.message}`);
        }
      }
    };
    
    // Test login to get token
    const testLogin = async () => {
      const loginData = JSON.stringify({ email: 'admin@emsi.ma', password: 'admin123' });
      
      const response = await new Promise((resolve, reject) => {
        const req = http.request({
          hostname: 'localhost',
          port: 3000,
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
            resolve({ status: res.statusCode, data: data });
          });
        });

        req.on('error', reject);
        req.write(loginData);
        req.end();
      });
      
      if (response.status === 200) {
        const loginResult = JSON.parse(response.data);
        const token = loginResult.token;
        console.log('✅ Login successful, testing admin routes with token...');
        
        // Test admin routes with authentication
        const adminResponse = await new Promise((resolve, reject) => {
          const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: '/api/admin/users',
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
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
        
        console.log(`/api/admin/users with auth - Status: ${adminResponse.status}`);
        console.log(`/api/admin/users with auth - Response: ${adminResponse.data.substring(0, 100)}...`);
        
        if (adminResponse.status === 404) {
          console.log('❌ Admin routes still not working even with direct registration');
        } else if (adminResponse.status === 200) {
          console.log('✅ Admin routes working!');
        }
      }
    };
    
    await testBasicRoutes();
    await testLogin();
    
  } catch (error) {
    console.error('❌ Error testing server:', error.message);
  }
};

testServerStartup();
