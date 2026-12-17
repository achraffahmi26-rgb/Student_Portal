const crypto = require('crypto');
const { Presence, Module, Schedule, User } = require('../models');
const { getCurrentCourse, casablancaParts } = require('../utils/currentCourse');
const { TOKEN_TTL_SECONDS, signPresenceToken, verifyPresenceToken } = require('../utils/presenceToken');
const { toPositiveInt, sendSequelizeClientError } = require('../utils/validation');

const PRESENCE_INCLUDE = [
  { model: User, as: 'student', attributes: ['id', 'full_name', 'email'] },
  { model: Module, as: 'module', attributes: ['id', 'code', 'name'] },
  {
    model: Schedule,
    as: 'schedule',
    attributes: ['id', 'day', 'start_time', 'end_time', 'room', 'professor_id']
  },
  { model: User, as: 'validator', attributes: ['id', 'full_name', 'role'] }
];

const isTruthy = (value) => value === true || value === 'true' || value === 1 || value === '1';

// POST /api/presence/generate  (student)
// Generates a signed QR token valid 2 minutes, but only while a course
// is actually running (Africa/Casablanca). Explicit demo mode
// ({ demo: true } or ?demo=1) falls back to the next scheduled course
// and flags the row is_demo=true so it is never counted as real
// attendance. Regenerating expires the student's previous pending token
// for the same course/day.
const generatePresence = async (req, res) => {
  try {
    const demo = isTruthy(req.body && req.body.demo) || isTruthy(req.query && req.query.demo);
    const { parts, current, next } = await getCurrentCourse(req);

    let schedule = current;
    let isDemo = false;
    if (!schedule) {
      if (!demo) {
        return res.status(409).json({
          success: false,
          code: 'NO_CURRENT_COURSE',
          message: 'Aucun cours en cours actuellement : la présence ne peut être générée que pendant un cours.',
          data: { timezone: parts.timezone, now: parts, current: null, next }
        });
      }
      schedule = next;
      isDemo = true;
      if (!schedule) {
        return res.status(404).json({
          success: false,
          code: 'NO_SCHEDULE',
          message: 'Aucun cours planifié : impossible de générer une présence, même en mode démo.'
        });
      }
    }

    const requestedScheduleId = toPositiveInt(req.body && req.body.schedule_id);
    if (requestedScheduleId && requestedScheduleId !== schedule.id && !isDemo) {
      return res.status(409).json({
        success: false,
        code: 'SCHEDULE_NOT_CURRENT',
        message: 'Ce cours n\'est pas le cours en cours.',
        data: { timezone: parts.timezone, now: parts, current: schedule }
      });
    }
    if (requestedScheduleId && isDemo && requestedScheduleId !== schedule.id) {
      const requested = await Schedule.findByPk(requestedScheduleId, {
        include: [
          { model: Module, as: 'module', attributes: ['id', 'code', 'name', 'coefficient'] },
          { model: User, as: 'professor', attributes: ['id', 'full_name'] }
        ]
      });
      if (!requested) {
        return res.status(404).json({ success: false, message: 'Schedule not found.' });
      }
      schedule = requested;
    }

    // Already validated for this course today: do not mint another token.
    const alreadyValidated = await Presence.findOne({
      where: {
        student_id: req.user.id,
        schedule_id: schedule.id,
        date: parts.date,
        status: 'validated',
        is_demo: isDemo
      }
    });
    if (alreadyValidated) {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_VALIDATED',
        message: 'Présence déjà validée pour ce cours aujourd\'hui.',
        data: { presence: alreadyValidated }
      });
    }

    // Invalidate any still-pending token for the same course/day.
    await Presence.update(
      { status: 'expired' },
      {
        where: {
          student_id: req.user.id,
          schedule_id: schedule.id,
          date: parts.date,
          status: 'pending'
        }
      }
    );

    const nonce = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + TOKEN_TTL_SECONDS * 1000);
    const presence = await Presence.create({
      student_id: req.user.id,
      schedule_id: schedule.id,
      module_id: schedule.module_id,
      status: 'pending',
      is_demo: isDemo,
      date: parts.date,
      nonce,
      expires_at: expiresAt
    });

    const token = signPresenceToken({
      pid: presence.id,
      sid: req.user.id,
      sch: schedule.id,
      nonce,
      exp: Math.floor(expiresAt.getTime() / 1000)
    });

    const created = await Presence.findByPk(presence.id, { include: PRESENCE_INCLUDE });
    return res.status(201).json({
      success: true,
      message: isDemo
        ? 'Présence de démonstration générée (aucun cours en cours).'
        : 'Présence générée pour le cours en cours.',
      data: {
        token,
        qrPayload: token,
        expiresAt: expiresAt.toISOString(),
        expiresInSeconds: TOKEN_TTL_SECONDS,
        isDemo,
        timezone: parts.timezone,
        now: parts,
        schedule,
        presence: created
      }
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Generate presence error:', error);
    return res.status(500).json({ success: false, message: 'Server error generating presence.' });
  }
};

// POST /api/presence/validate  (professor/admin scanning the QR code, or
// the student confirming their own token)
// Body: { token } (qrPayload / presenceToken also accepted).
const validatePresence = async (req, res) => {
  try {
    const body = req.body || {};
    const token = body.token || body.qrPayload || body.presenceToken;
    if (!token) {
      return res.status(400).json({ success: false, message: 'token is required.' });
    }

    const { payload, error } = verifyPresenceToken(token);
    if (error === 'invalid') {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TOKEN',
        message: 'Jeton de présence invalide ou falsifié.'
      });
    }
    if (error === 'expired') {
      if (payload && payload.pid) {
        await Presence.update(
          { status: 'expired' },
          { where: { id: payload.pid, status: 'pending' } }
        );
      }
      return res.status(410).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'Jeton de présence expiré (validité : 2 minutes). Générez-en un nouveau.'
      });
    }

    const presence = await Presence.findByPk(payload.pid, { include: PRESENCE_INCLUDE });
    if (!presence || presence.nonce !== payload.nonce
      || presence.student_id !== payload.sid) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_TOKEN',
        message: 'Jeton de présence invalide ou falsifié.'
      });
    }

    if (req.user.role === 'student' && presence.student_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Un étudiant ne peut confirmer que sa propre présence.'
      });
    }

    if (presence.status === 'validated') {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_VALIDATED',
        message: 'Cette présence a déjà été validée.',
        data: { presence }
      });
    }
    if (presence.status !== 'pending') {
      return res.status(409).json({
        success: false,
        code: 'PRESENCE_NOT_PENDING',
        message: `Cette présence n'est plus en attente (statut : ${presence.status}).`,
        data: { presence }
      });
    }
    if (new Date(presence.expires_at).getTime() <= Date.now()) {
      await presence.update({ status: 'expired' });
      return res.status(410).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'Jeton de présence expiré (validité : 2 minutes). Générez-en un nouveau.'
      });
    }

    await presence.update({
      status: 'validated',
      validated_at: new Date(),
      validated_by_id: req.user.id
    });
    const validated = await Presence.findByPk(presence.id, { include: PRESENCE_INCLUDE });

    return res.json({
      success: true,
      message: validated.is_demo
        ? 'Présence de démonstration validée.'
        : 'Présence validée.',
      data: { presence: validated }
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Validate presence error:', error);
    return res.status(500).json({ success: false, message: 'Server error validating presence.' });
  }
};

// GET /api/presence/history
// Student: own rows only. Professor/admin: all rows, optional
// ?student_id=, ?status=, ?date=YYYY-MM-DD, ?limit= (max 200).
const getPresenceHistory = async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'student') {
      where.student_id = req.user.id;
    } else if (req.query.student_id !== undefined) {
      const studentId = toPositiveInt(req.query.student_id);
      if (!studentId) {
        return res.status(400).json({ success: false, message: 'Invalid student_id.' });
      }
      where.student_id = studentId;
    }
    if (req.query.status !== undefined) {
      const statuses = ['pending', 'validated', 'rejected', 'expired'];
      if (!statuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: `status must be one of: ${statuses.join(', ')}.`
        });
      }
      where.status = req.query.status;
    }
    if (req.query.date !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(req.query.date)) {
        return res.status(400).json({ success: false, message: 'date must be YYYY-MM-DD.' });
      }
      where.date = req.query.date;
    }
    const limit = Math.min(toPositiveInt(req.query.limit) || 100, 200);

    const presences = await Presence.findAll({
      where,
      include: PRESENCE_INCLUDE,
      order: [['createdAt', 'DESC']],
      limit
    });

    return res.json({
      success: true,
      data: {
        presences,
        total: presences.length,
        validated: presences.filter((p) => p.status === 'validated' && !p.is_demo).length,
        timezone: casablancaParts().timezone
      }
    });
  } catch (error) {
    console.error('Presence history error:', error);
    return res.status(500).json({ success: false, message: 'Server error fetching presence history.' });
  }
};

module.exports = { generatePresence, validatePresence, getPresenceHistory, PRESENCE_INCLUDE };
