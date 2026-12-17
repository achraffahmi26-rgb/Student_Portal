const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { register, login, logout, getCurrentUser } = require('../controllers/authController');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.post('/logout', authMiddleware, logout);
router.get('/me', authMiddleware, getCurrentUser);

module.exports = router;
