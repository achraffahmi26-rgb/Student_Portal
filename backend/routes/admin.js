const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

// Shared auth middleware (cookie or Bearer token) + admin role check.
// This replaces the duplicated inline JWT verification that lived in
// both this file and index.js.
router.use(authMiddleware, roleCheck(['admin']));

router.get('/users', adminController.getAllUsers);
router.post('/users', adminController.createUser);
router.get('/users/:id', adminController.getUserById);
router.put('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);
router.get('/transcript/:studentId', adminController.generateTranscript);

module.exports = router;
