const jwt = require('jsonwebtoken');
const { User } = require('../models');

const testAuth = async () => {
  console.log('🔍 Testing authentication middleware...');
  
  try {
    // First login to get a real token
    const loginResponse = await new Promise((resolve, reject) => {
      const http = require('http');
      const loginData = JSON.stringify({ email: 'admin@emsi.ma', password: 'admin123' });
      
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
          resolve(JSON.parse(data));
        });
      });

      req.on('error', reject);
      req.write(loginData);
      req.end();
    });
    
    if (loginResponse.success) {
      const token = loginResponse.token;
      console.log('✅ Got token:', token.substring(0, 50) + '...');
      
      // Test JWT verification
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('✅ JWT verification successful');
        console.log('👤 User ID:', decoded.id);
        
        // Test user lookup
        const user = await User.findByPk(decoded.id);
        if (user) {
          console.log('✅ User found in database');
          console.log('📧 Email:', user.email);
          console.log('🔑 Role:', user.role);
          
          if (user.role === 'admin') {
            console.log('✅ User has admin role');
          } else {
            console.log('❌ User does not have admin role');
          }
        } else {
          console.log('❌ User not found in database');
        }
        
      } catch (jwtError) {
        console.log('❌ JWT verification failed:', jwtError.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Error testing auth:', error.message);
  }
};

testAuth();
