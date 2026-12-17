const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const {
  generatePresence,
  validatePresence,
  getPresenceHistory
} = require('../controllers/presenceController');

// Student generates a signed QR token (current course only, or demo).
router.post('/generate', authMiddleware, roleCheck(['student']), generatePresence);
// Professor/admin scans it, or the student confirms their own token.
router.post('/validate', authMiddleware, roleCheck(['student', 'professor', 'admin']), validatePresence);
// Student: own history. Professor/admin: everyone's.
router.get('/history', authMiddleware, roleCheck(['student', 'professor', 'admin']), getPresenceHistory);

module.exports = router;
