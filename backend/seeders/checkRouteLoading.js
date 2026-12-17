const adminRoutes = require('../routes/admin');
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

console.log('🔍 Checking admin route loading...');

try {
  console.log('✅ Admin routes loaded:', typeof adminRoutes);
  console.log('✅ Auth middleware loaded:', typeof authMiddleware);
  console.log('✅ Role check middleware loaded:', typeof roleCheck);
  
  // Check if admin routes has the expected methods
  console.log('🛠️ Admin routes methods:', Object.getOwnPropertyNames(adminRoutes));
  
  // Try to access the admin controller functions
  const adminController = require('../controllers/adminController');
  console.log('📋 Admin controller functions:', Object.getOwnPropertyNames(adminController));
  
} catch (error) {
  console.error('❌ Error loading admin routes:', error.message);
}
