const axios = require('axios');

const testAdminRoutes = async () => {
  try {
    console.log('🔍 Testing admin routes...');
    
    // First, login as admin to get token
    console.log('\n1. 📧 Testing admin login...');
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'admin@emsi.ma',
      password: 'admin123'
    });
    
    if (loginResponse.data.success) {
      console.log('✅ Admin login successful');
      const token = loginResponse.data.token;
      console.log('🔑 Token received:', token ? 'Yes' : 'No');
      
      // Test admin routes with token
      console.log('\n2. 🛠️ Testing admin routes...');
      
      try {
        const usersResponse = await axios.get('http://localhost:3000/api/admin/users', {
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ GET /api/admin/users - SUCCESS');
        console.log('📊 Users found:', usersResponse.data.length);
      } catch (error) {
        console.log('❌ GET /api/admin/users - FAILED');
        console.log('Error:', error.response?.status, error.response?.data);
      }
      
    } else {
      console.log('❌ Admin login failed');
      console.log('Response:', loginResponse.data);
    }
    
  } catch (error) {
    console.log('❌ Error testing routes:', error.response?.status, error.response?.data || error.message);
  }
};

testAdminRoutes();
