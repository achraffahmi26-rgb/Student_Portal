const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const {
  createAttestation,
  listAttestations,
  updateAttestation
} = require('../controllers/attestationController');

// Student creates a request; student lists own, admin lists all.
router.post('/', authMiddleware, roleCheck(['student']), createAttestation);
router.get('/', authMiddleware, roleCheck(['student', 'admin']), listAttestations);
// Admin views / reviews.
router.get('/admin', authMiddleware, roleCheck(['admin']), listAttestations);
router.patch('/admin/:id', authMiddleware, roleCheck(['admin']), updateAttestation);
router.patch('/:id', authMiddleware, roleCheck(['admin']), updateAttestation);

module.exports = router;
