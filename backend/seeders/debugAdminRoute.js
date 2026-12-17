const http = require('http');

const testAdminRoute = async () => {
  console.log('🔍 Testing admin route with detailed debugging...');
  
  try {
    // First login to get token
    const loginData = JSON.stringify({ email: 'admin@emsi.ma', password: 'admin123' });
    
    const loginResponse = await new Promise((resolve, reject) => {
      const options = {
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/login',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(loginData)
        }
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: data
          });
        });
      });

      req.on('error', reject);
      req.write(loginData);
      req.end();
    });
    
    console.log(`Login Status: ${loginResponse.status}`);
    
    if (loginResponse.status === 200) {
      const loginResult = JSON.parse(loginResponse.data);
      const token = loginResult.token;
      console.log('✅ Got token');
      
      // Test admin route with token
      console.log('\n🛠️ Testing /api/admin/users...');
      
      const adminResponse = await new Promise((resolve, reject) => {
        const options = {
          hostname: 'localhost',
          port: 3000,
          path: '/api/admin/users',
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        };

        const req = http.request(options, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            resolve({
              status: res.statusCode,
              headers: res.headers,
              data: data
            });
          });
        });

        req.on('error', reject);
        req.end();
      });
      
      console.log(`Admin Route Status: ${adminResponse.status}`);
      console.log(`Response: ${adminResponse.data}`);
      
      if (adminResponse.status === 404) {
        console.log('❌ Route not found - checking if route exists...');
        
        // Test if base admin route exists
        const baseResponse = await new Promise((resolve) => {
          const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/admin',
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
          };

          const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
              resolve({ status: res.statusCode, data: data });
            });
          });

          req.on('error', () => resolve({ status: 500, data: 'Connection error' }));
          req.end();
        });
        
        console.log(`Base Admin Route Status: ${baseResponse.status}`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
};

testAdminRoute();
