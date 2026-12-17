const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const { virtualAssistant } = require('../controllers/aiController');

// Contextual virtual assistant for the authenticated student.
router.post('/virtual-assistant', authMiddleware, roleCheck(['student']), virtualAssistant);

module.exports = router;
