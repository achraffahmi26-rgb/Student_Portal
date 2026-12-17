const http = require('http');

const testRoute = (path, method = 'GET') => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          data: data
        });
      });
    });

    req.on('error', reject);
    req.end();
  });
};

const testAllRoutes = async () => {
  console.log('🔍 Testing admin routes...');
  
  try {
    // Test login route
    console.log('\n1. 📧 Testing login route...');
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
            data: data
          });
        });
      });

      req.on('error', reject);
      req.write(loginData);
      req.end();
    });
    
    console.log(`Status: ${loginResponse.status}`);
    console.log(`Response: ${loginResponse.data.substring(0, 100)}...`);
    
    if (loginResponse.status === 200) {
      const loginResult = JSON.parse(loginResponse.data);
      if (loginResult.success) {
        const token = loginResult.token;
        console.log('✅ Login successful, token received');
        
        // Test admin users route
        console.log('\n2. 🛠️ Testing admin users route...');
        const usersResponse = await new Promise((resolve, reject) => {
          const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/admin/users',
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          };

          const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
              resolve({
                status: res.statusCode,
                data: data
              });
            });
          });

          req.on('error', reject);
          req.end();
        });
        
        console.log(`Status: ${usersResponse.status}`);
        console.log(`Response: ${usersResponse.data.substring(0, 100)}...`);
        
        if (usersResponse.status === 200) {
          console.log('✅ Admin users route working!');
        } else {
          console.log('❌ Admin users route failed');
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Error testing routes:', error.message);
  }
};

testAllRoutes();
