const { AttestationRequest, User } = require('../models');
const { isNonEmptyString, toPositiveInt, sendSequelizeClientError } = require('../utils/validation');

const TYPES = ['scolarite', 'reussite', 'inscription', 'autre'];
const STATUSES = ['pending', 'approved', 'rejected', 'ready', 'delivered'];

// Accept the spellings a frontend/report might use and store one
// canonical value.
const TYPE_ALIASES = {
  scolarite: 'scolarite',
  'attestation_scolarite': 'scolarite',
  'certificat_scolarite': 'scolarite',
  'attestation-de-scolarite': 'scolarite',
  enrollment: 'scolarite',
  reussite: 'reussite',
  'attestation_reussite': 'reussite',
  success: 'reussite',
  inscription: 'inscription',
  'attestation_inscription': 'inscription',
  registration: 'inscription',
  autre: 'autre',
  other: 'autre'
};

const normalizeType = (value) => {
  if (value === undefined || value === null || value === '') return 'scolarite';
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return TYPE_ALIASES[key] || null;
};

const INCLUDE = [
  { model: User, as: 'student', attributes: ['id', 'full_name', 'email'] },
  { model: User, as: 'reviewer', attributes: ['id', 'full_name', 'role'] }
];

// POST /api/attestations  (student)
const createAttestation = async (req, res) => {
  try {
    const body = req.body || {};
    const type = normalizeType(body.type);
    if (!type) {
      return res.status(400).json({
        success: false,
        message: `type must be one of: ${TYPES.join(', ')}.`
      });
    }
    const reason = body.reason !== undefined ? body.reason : body.motif;
    if (reason !== undefined && reason !== null
      && (!isNonEmptyString(reason) || reason.trim().length > 1000)) {
      return res.status(400).json({
        success: false,
        message: 'reason must be a non-empty string (max 1000 chars).'
      });
    }

    const pendingDuplicate = await AttestationRequest.findOne({
      where: { student_id: req.user.id, type, status: 'pending' }
    });
    if (pendingDuplicate) {
      return res.status(409).json({
        success: false,
        code: 'ATTESTATION_ALREADY_PENDING',
        message: 'Une demande d\'attestation de ce type est déjà en attente de traitement.',
        data: { attestation: pendingDuplicate }
      });
    }

    const attestation = await AttestationRequest.create({
      student_id: req.user.id,
      type,
      reason: reason ? reason.trim() : null,
      status: 'pending'
    });
    const created = await AttestationRequest.findByPk(attestation.id, { include: INCLUDE });
    return res.status(201).json({
      success: true,
      message: 'Demande d\'attestation enregistrée.',
      data: { attestation: created }
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Create attestation error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating attestation request.' });
  }
};

// GET /api/attestations  (student: own; admin: all)
// GET /api/attestations/admin  (admin: all)
// Optional ?status= filter.
const listAttestations = async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'student') where.student_id = req.user.id;
    else if (req.query.student_id !== undefined) {
      const studentId = toPositiveInt(req.query.student_id);
      if (!studentId) {
        return res.status(400).json({ success: false, message: 'Invalid student_id.' });
      }
      where.student_id = studentId;
    }
    if (req.query.status !== undefined) {
      if (!STATUSES.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: `status must be one of: ${STATUSES.join(', ')}.`
        });
      }
      where.status = req.query.status;
    }

    const attestations = await AttestationRequest.findAll({
      where,
      include: INCLUDE,
      order: [['createdAt', 'DESC']],
      limit: Math.min(toPositiveInt(req.query.limit) || 100, 200)
    });
    return res.json({
      success: true,
      data: { attestations, total: attestations.length }
    });
  } catch (error) {
    console.error('List attestations error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching attestation requests.' });
  }
};

// PATCH /api/attestations/:id  (admin)  { status, admin_note? }
const updateAttestation = async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid attestation id.' });

    const attestation = await AttestationRequest.findByPk(id);
    if (!attestation) {
      return res.status(404).json({ success: false, message: 'Attestation request not found.' });
    }

    const body = req.body || {};
    const updates = {};
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) {
        return res.status(400).json({
          success: false,
          message: `status must be one of: ${STATUSES.join(', ')}.`
        });
      }
      updates.status = body.status;
    }
    const note = body.admin_note !== undefined ? body.admin_note : body.note;
    if (note !== undefined) {
      if (note !== null && (!isNonEmptyString(note) || note.trim().length > 1000)) {
        return res.status(400).json({
          success: false,
          message: 'admin_note must be a non-empty string (max 1000 chars) or null.'
        });
      }
      updates.admin_note = note ? note.trim() : null;
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide status and/or admin_note to update.'
      });
    }

    updates.reviewed_by_id = req.user.id;
    updates.reviewed_at = new Date();
    await attestation.update(updates);

    const updated = await AttestationRequest.findByPk(id, { include: INCLUDE });
    return res.json({
      success: true,
      message: 'Demande d\'attestation mise à jour.',
      data: { attestation: updated }
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Update attestation error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating attestation request.' });
  }
};

module.exports = {
  createAttestation,
  listAttestations,
  updateAttestation,
  TYPES,
  STATUSES
};
