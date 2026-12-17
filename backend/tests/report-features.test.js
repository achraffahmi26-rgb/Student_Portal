// Report features: current course (Africa/Casablanca), QR presence,
// attestation requests, virtual assistant (local + OpenAI modes) and
// coefficient-weighted GPA in student my-status.
// In-memory SQLite, deterministic clock via the non-production `at`
// override (2026-12-14 is a Monday; seeded course Mon 08:00-10:00
// Mathematics, room A101).
process.env.NODE_ENV = 'test';
process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = ':memory:';
process.env.JWT_SECRET = 'test-secret-for-report-features';
delete process.env.OPENAI_API_KEY;

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const { app, sequelize } = require('../index');
const { seedDemo } = require('../scripts/seed');
const { Module, Grade, User } = require('../models');
const { signPresenceToken } = require('../utils/presenceToken');

const MONDAY_IN_COURSE = '2026-12-14T09:00:00Z'; // 09:00 Casablanca
const MONDAY_EVENING = '2026-12-14T20:00:00Z'; // no course running

let server;
let baseUrl;
const tokens = {};
let studentId;

async function request(method, path, { token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* keep null */ }
  return { status: response.status, json };
}

async function login(email, password) {
  const res = await request('POST', '/api/auth/login', { body: { email, password } });
  assert.equal(res.status, 200, `login ${email}`);
  return res.json.token;
}

before(async () => {
  await sequelize.sync({ force: true });
  await seedDemo();
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  tokens.admin = await login('admin@emsi.ma', 'admin12345');
  tokens.professor = await login('professor@emsi.ma', 'professor123');
  tokens.student = await login('student@emsi.ma', 'student123');
  studentId = (await User.findOne({ where: { email: 'student@emsi.ma' } })).id;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await sequelize.close();
});

test('GET /api/schedule/current returns the running course in Africa/Casablanca', async () => {
  assert.equal((await request('GET', '/api/schedule/current')).status, 401);

  const inCourse = await request('GET', `/api/schedule/current?at=${MONDAY_IN_COURSE}`, { token: tokens.student });
  assert.equal(inCourse.status, 200);
  assert.equal(inCourse.json.data.timezone, 'Africa/Casablanca');
  assert.equal(inCourse.json.data.now.day, 'Monday');
  assert.equal(inCourse.json.data.now.time, '09:00:00');
  assert.equal(inCourse.json.data.isInCourse, true);
  assert.equal(inCourse.json.data.current.module.name, 'Mathematics');
  assert.equal(inCourse.json.data.current.room, 'A101');

  const evening = await request('GET', `/api/schedule/current?at=${MONDAY_EVENING}`, { token: tokens.professor });
  assert.equal(evening.status, 200);
  assert.equal(evening.json.data.isInCourse, false);
  assert.equal(evening.json.data.current, null);
  assert.equal(evening.json.data.next.day, 'Tuesday');
});

test('my-status stats include coefficient-weighted average and GPA /4', async () => {
  const res = await request('GET', '/api/student/my-status', { token: tokens.student });
  assert.equal(res.status, 200);
  // Module averages (0.4*CC+0.6*Exam): Math 14.6*3, Physics 12.6*2.5,
  // CS 16.6*3.5, Electronics 11.6*2, French 14.4*1.5 = 178.2 / 12.5.
  assert.equal(res.json.data.stats.weightedAverage, 14.26);
  assert.equal(res.json.data.stats.gpa, 2.85);
  assert.equal(res.json.data.stats.gpaScale, 4);
  assert.equal(res.json.data.stats.totalCoefficient, 12.5);
  assert.deepEqual(res.json.data.stats.weakModules, []);
  assert.ok(res.json.data.grades[0].module.coefficient !== undefined);
});

test('presence generate refuses outside a course, demo mode is flagged, professor validates once', async () => {
  const refused = await request('POST', '/api/presence/generate', {
    token: tokens.student,
    body: { at: MONDAY_EVENING }
  });
  assert.equal(refused.status, 409);
  assert.equal(refused.json.code, 'NO_CURRENT_COURSE');

  // Professors cannot generate a student presence.
  assert.equal((await request('POST', '/api/presence/generate', {
    token: tokens.professor, body: { at: MONDAY_IN_COURSE }
  })).status, 403);

  const demo = await request('POST', '/api/presence/generate', {
    token: tokens.student,
    body: { at: MONDAY_EVENING, demo: true }
  });
  assert.equal(demo.status, 201);
  assert.equal(demo.json.data.isDemo, true);
  assert.equal(demo.json.data.presence.is_demo, true);
  assert.equal(demo.json.data.expiresInSeconds, 120);
  assert.ok(demo.json.data.token.includes('.'));

  const tampered = await request('POST', '/api/presence/validate', {
    token: tokens.professor,
    body: { token: `${demo.json.data.token}x` }
  });
  assert.equal(tampered.status, 400);
  assert.equal(tampered.json.code, 'INVALID_TOKEN');

  const validated = await request('POST', '/api/presence/validate', {
    token: tokens.professor,
    body: { token: demo.json.data.token }
  });
  assert.equal(validated.status, 200);
  assert.equal(validated.json.data.presence.status, 'validated');
  assert.equal(validated.json.data.presence.is_demo, true);
  assert.ok(validated.json.data.presence.validated_at);
  assert.equal(validated.json.data.presence.validator.role, 'professor');

  const replay = await request('POST', '/api/presence/validate', {
    token: tokens.admin,
    body: { token: demo.json.data.token }
  });
  assert.equal(replay.status, 409);
  assert.equal(replay.json.code, 'ALREADY_VALIDATED');
});

test('presence during a real course: student self-confirm, no duplicate, expired token rejected', async () => {
  const generated = await request('POST', '/api/presence/generate', {
    token: tokens.student,
    body: { at: MONDAY_IN_COURSE }
  });
  assert.equal(generated.status, 201);
  assert.equal(generated.json.data.isDemo, false);
  assert.equal(generated.json.data.schedule.module.name, 'Mathematics');

  const confirmed = await request('POST', '/api/presence/validate', {
    token: tokens.student,
    body: { token: generated.json.data.token }
  });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.json.data.presence.status, 'validated');
  assert.equal(confirmed.json.data.presence.is_demo, false);

  const duplicate = await request('POST', '/api/presence/generate', {
    token: tokens.student,
    body: { at: MONDAY_IN_COURSE }
  });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.json.code, 'ALREADY_VALIDATED');

  // Expired (but correctly signed) token -> 410.
  const expiredToken = signPresenceToken({
    pid: generated.json.data.presence.id,
    sid: studentId,
    sch: generated.json.data.schedule.id,
    nonce: generated.json.data.presence.nonce,
    exp: Math.floor(Date.now() / 1000) - 10
  });
  const expired = await request('POST', '/api/presence/validate', {
    token: tokens.professor,
    body: { token: expiredToken }
  });
  assert.equal(expired.status, 410);
  assert.equal(expired.json.code, 'TOKEN_EXPIRED');
});

test('presence history: student sees own only, professor/admin see all', async () => {
  const registered = await request('POST', '/api/auth/register', {
    body: { full_name: 'Other Student', email: 'other@example.com', password: 'password123' }
  });
  assert.equal(registered.status, 201);
  const otherToken = await login('other@example.com', 'password123');

  // Another student cannot confirm someone else's token.
  const otherDemo = await request('POST', '/api/presence/generate', {
    token: otherToken,
    body: { at: MONDAY_EVENING, demo: true }
  });
  assert.equal(otherDemo.status, 201);
  const foreign = await request('POST', '/api/presence/validate', {
    token: tokens.student,
    body: { token: otherDemo.json.data.token }
  });
  assert.equal(foreign.status, 403);

  const own = await request('GET', '/api/presence/history', { token: tokens.student });
  assert.equal(own.status, 200);
  assert.ok(own.json.data.presences.length >= 2);
  assert.ok(own.json.data.presences.every((p) => p.student_id === studentId));
  assert.equal(own.json.data.validated, 1); // demo row not counted

  const otherHistory = await request('GET', '/api/presence/history', { token: otherToken });
  assert.equal(otherHistory.json.data.presences.length, 1);

  const all = await request('GET', '/api/presence/history', { token: tokens.professor });
  assert.ok(all.json.data.presences.length > own.json.data.presences.length);

  const filtered = await request('GET', `/api/presence/history?student_id=${studentId}&status=validated`, { token: tokens.admin });
  assert.equal(filtered.status, 200);
  assert.ok(filtered.json.data.presences.every(
    (p) => p.student_id === studentId && p.status === 'validated'
  ));
  assert.equal((await request('GET', '/api/presence/history?status=nope', { token: tokens.admin })).status, 400);
});

test('attestations: student creates/lists, admin lists and reviews', async () => {
  const created = await request('POST', '/api/attestations', {
    token: tokens.student,
    body: { type: 'scolarite', reason: 'Dossier de bourse' }
  });
  assert.equal(created.status, 201);
  assert.equal(created.json.data.attestation.status, 'pending');
  assert.equal(created.json.data.attestation.student_id, studentId);
  const id = created.json.data.attestation.id;

  const duplicate = await request('POST', '/api/attestations', {
    token: tokens.student, body: { type: 'attestation_scolarite' }
  });
  assert.equal(duplicate.status, 409);

  assert.equal((await request('POST', '/api/attestations', {
    token: tokens.student, body: { type: 'passeport' }
  })).status, 400);
  assert.equal((await request('POST', '/api/attestations', {
    token: tokens.professor, body: { type: 'scolarite' }
  })).status, 403);

  const own = await request('GET', '/api/attestations', { token: tokens.student });
  assert.equal(own.status, 200);
  assert.equal(own.json.data.attestations.length, 1);
  assert.equal((await request('GET', '/api/attestations', { token: tokens.professor })).status, 403);

  const adminList = await request('GET', '/api/attestations/admin?status=pending', { token: tokens.admin });
  assert.equal(adminList.status, 200);
  assert.ok(adminList.json.data.attestations.some((a) => a.id === id));

  assert.equal((await request('PATCH', `/api/attestations/${id}`, {
    token: tokens.student, body: { status: 'approved' }
  })).status, 403);
  assert.equal((await request('PATCH', `/api/attestations/${id}`, {
    token: tokens.admin, body: { status: 'whatever' }
  })).status, 400);
  assert.equal((await request('PATCH', '/api/attestations/99999', {
    token: tokens.admin, body: { status: 'approved' }
  })).status, 404);

  const reviewed = await request('PATCH', `/api/attestations/${id}`, {
    token: tokens.admin,
    body: { status: 'approved', admin_note: 'Prête au secrétariat' }
  });
  assert.equal(reviewed.status, 200);
  assert.equal(reviewed.json.data.attestation.status, 'approved');
  assert.equal(reviewed.json.data.attestation.admin_note, 'Prête au secrétariat');
  assert.ok(reviewed.json.data.attestation.reviewed_at);
  assert.equal(reviewed.json.data.attestation.reviewer.role, 'admin');
});

test('virtual assistant local mode answers from real grades/absences/attestations', async () => {
  delete process.env.OPENAI_API_KEY;

  assert.equal((await request('POST', '/api/ai/virtual-assistant', {
    token: tokens.professor, body: { message: 'Bonjour' }
  })).status, 403);
  assert.equal((await request('POST', '/api/ai/virtual-assistant', {
    token: tokens.student, body: { message: '   ' }
  })).status, 400);

  const grades = await request('POST', '/api/ai/virtual-assistant', {
    token: tokens.student,
    body: { message: 'Quelle est ma moyenne et mon GPA ?' }
  });
  assert.equal(grades.status, 200);
  assert.equal(grades.json.data.mode, 'local');
  assert.equal(grades.json.data.model, null);
  assert.match(grades.json.data.answer, /14,26\/20/);
  assert.match(grades.json.data.answer, /GPA de 2,85\/4/);
  assert.equal(grades.json.data.context.gpa, 2.85);

  const absences = await request('POST', '/api/ai/virtual-assistant', {
    token: tokens.student,
    body: { message: 'Combien ai-je d\'absences ?' }
  });
  assert.equal(absences.json.data.mode, 'local');
  assert.match(absences.json.data.answer, /3 absence\(s\), dont 2 non justifiée/);

  const attestation = await request('POST', '/api/ai/virtual-assistant', {
    token: tokens.student,
    body: { message: 'Où en est mon attestation de scolarité ?' }
  });
  assert.match(attestation.json.data.answer, /scolarite.*approved/);
});

test('virtual assistant flags weak modules after a low grade', async () => {
  const weakModule = await Module.create({ code: 'W101', name: 'Algorithms', coefficient: 2 });
  await Grade.create({
    student_id: studentId, module_id: weakModule.id, mark: 6, exam_type: 'CC', semester: 'S1'
  });

  const res = await request('POST', '/api/ai/virtual-assistant', {
    token: tokens.student,
    body: { message: 'Quels sont mes modules faibles et tes conseils ?' }
  });
  assert.equal(res.status, 200);
  assert.match(res.json.data.answer, /Algorithms/);
  assert.ok(res.json.data.context.weakModules.some((m) => m.code === 'W101' && m.average === 6));

  const status = await request('GET', '/api/student/my-status', { token: tokens.student });
  assert.ok(status.json.data.stats.weakModules.some((m) => m.code === 'W101'));
  assert.ok(status.json.data.stats.gpa < 2.85);
});

test('virtual assistant uses OpenAI gpt-4o-mini when OPENAI_API_KEY is set, honest local fallback otherwise', async () => {
  const originalFetch = global.fetch;
  process.env.OPENAI_API_KEY = 'sk-test-not-a-real-key';
  let seenModel = null;
  let seenAuth = null;
  global.fetch = async (url, options) => {
    if (String(url).includes('api.openai.com')) {
      seenModel = JSON.parse(options.body).model;
      seenAuth = options.headers.Authorization;
      return {
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'Réponse OpenAI de test.' } }] })
      };
    }
    return originalFetch(url, options);
  };
  try {
    const res = await request('POST', '/api/ai/virtual-assistant', {
      token: tokens.student,
      body: { message: 'Bonjour, un conseil ?' }
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.data.mode, 'openai');
    assert.equal(res.json.data.model, 'gpt-4o-mini');
    assert.equal(res.json.data.answer, 'Réponse OpenAI de test.');
    assert.equal(seenModel, 'gpt-4o-mini');
    assert.equal(seenAuth, 'Bearer sk-test-not-a-real-key');
  } finally {
    global.fetch = originalFetch;
  }

  // Provider failure -> local answer, labelled as such (never as OpenAI).
  global.fetch = async (url, options) => {
    if (String(url).includes('api.openai.com')) return { ok: false, status: 500, json: async () => ({}) };
    return originalFetch(url, options);
  };
  try {
    const res = await request('POST', '/api/ai/virtual-assistant', {
      token: tokens.student,
      body: { message: 'Quelle est ma moyenne ?' }
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.data.mode, 'local');
    assert.equal(res.json.data.fallbackReason, 'openai_unavailable');
    assert.match(res.json.data.answer, /moyenne générale pondérée/);
  } finally {
    global.fetch = originalFetch;
    delete process.env.OPENAI_API_KEY;
  }
});
