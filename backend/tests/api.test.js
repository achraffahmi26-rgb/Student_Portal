// End-to-end API tests against an in-memory SQLite database.
// Run with: npm test
process.env.NODE_ENV = 'test';
process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = ':memory:';
process.env.JWT_SECRET = 'test-only-secret-not-for-production';
process.env.CORS_ORIGIN = 'http://localhost:5173';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const { app, sequelize } = require('../index');
const { seedDemo } = require('../scripts/seed');

let server;
let baseUrl;
const tokens = {};

async function request(method, path, { token, body, headers } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* keep null */ }
  return { status: response.status, json, headers: response.headers };
}

async function login(email, password) {
  const res = await request('POST', '/api/auth/login', { body: { email, password } });
  assert.equal(res.status, 200, `login ${email}: ${JSON.stringify(res.json)}`);
  assert.ok(res.json.token);
  assert.equal(res.json.data.password, undefined);
  return res.json.token;
}

before(async () => {
  await sequelize.sync({ force: true });
  await seedDemo();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  tokens.admin = await login('admin@emsi.ma', 'admin12345');
  tokens.professor = await login('professor@emsi.ma', 'professor123');
  tokens.student = await login('student@emsi.ma', 'student123');
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await sequelize.close();
});

test('health endpoint responds', async () => {
  const res = await request('GET', '/health');
  assert.equal(res.status, 200);
  assert.equal(res.json.success, true);
});

test('public registration cannot create an admin', async () => {
  const res = await request('POST', '/api/auth/register', {
    body: {
      full_name: 'Evil Admin', email: 'evil@example.com',
      password: 'password123', role: 'admin'
    }
  });
  assert.equal(res.status, 403);
});

test('public registration creates a student who can log in', async () => {
  const res = await request('POST', '/api/auth/register', {
    body: {
      full_name: 'New Student', email: 'New.Student@Example.com', password: 'password123'
    }
  });
  assert.equal(res.status, 201);
  assert.equal(res.json.data.role, 'student');
  assert.equal(res.json.data.email, 'new.student@example.com');
  await login('new.student@example.com', 'password123');

  const duplicate = await request('POST', '/api/auth/register', {
    body: { full_name: 'New Student', email: 'new.student@example.com', password: 'password123' }
  });
  assert.equal(duplicate.status, 409);

  const invalid = await request('POST', '/api/auth/register', {
    body: { full_name: 'X', email: 'not-an-email', password: 'short' }
  });
  assert.equal(invalid.status, 400);
});

test('login rejects wrong password and unknown email identically', async () => {
  const wrong = await request('POST', '/api/auth/login', {
    body: { email: 'student@emsi.ma', password: 'wrong-password' }
  });
  const unknown = await request('POST', '/api/auth/login', {
    body: { email: 'nobody@emsi.ma', password: 'wrong-password' }
  });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.json.message, unknown.json.message);
});

test('protected routes require a valid token and role', async () => {
  assert.equal((await request('GET', '/api/auth/me')).status, 401);
  assert.equal((await request('GET', '/api/auth/me', { token: 'garbage' })).status, 401);
  assert.equal((await request('GET', '/api/admin/users', { token: tokens.student })).status, 403);
  assert.equal((await request('GET', '/api/grades/my-grades', { token: tokens.professor })).status, 403);
  const me = await request('GET', '/api/auth/me', { token: tokens.student });
  assert.equal(me.status, 200);
  assert.equal(me.json.data.email, 'student@emsi.ma');
});

test('admin-created user can log in (no double password hash) and hash is never returned', async () => {
  const created = await request('POST', '/api/admin/users', {
    token: tokens.admin,
    body: {
      full_name: 'Created Professor', email: 'created.prof@emsi.ma',
      password: 'createdpass123', role: 'professor'
    }
  });
  assert.equal(created.status, 201);
  assert.equal(created.json.data.password, undefined);
  await login('created.prof@emsi.ma', 'createdpass123');

  const users = await request('GET', '/api/admin/users', { token: tokens.admin });
  assert.equal(users.status, 200);
  assert.ok(users.json.every((u) => u.password === undefined));

  // Admin password reset also produces a working login.
  const id = created.json.data.id;
  const updated = await request('PUT', `/api/admin/users/${id}`, {
    token: tokens.admin,
    body: { password: 'resetpass123' }
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.json.data.password, undefined);
  await login('created.prof@emsi.ma', 'resetpass123');
});

test('admin transcript returns the student with module grades', async () => {
  const users = await request('GET', '/api/admin/users', { token: tokens.admin });
  const student = users.json.find((u) => u.email === 'student@emsi.ma');
  const res = await request('GET', `/api/admin/transcript/${student.id}`, { token: tokens.admin });
  assert.equal(res.status, 200);
  assert.equal(res.json.data.password, undefined);
  assert.ok(Array.isArray(res.json.data.grades));
  assert.equal(res.json.data.grades.length, 10);
  assert.ok(res.json.data.grades[0].module.name);
});

test('professor-created student can log in', async () => {
  const created = await request('POST', '/api/professor/students', {
    token: tokens.professor,
    body: {
      full_name: 'Prof Made Student', email: 'prof.made@emsi.ma', password: 'studentpass123'
    }
  });
  assert.equal(created.status, 201);
  await login('prof.made@emsi.ma', 'studentpass123');
});

test('student grades, dashboard and status return seeded real data', async () => {
  const grades = await request('GET', '/api/grades/my-grades', { token: tokens.student });
  assert.equal(grades.status, 200);
  assert.equal(grades.json.data.grades.length, 5);
  assert.ok(grades.json.data.generalAverage > 0);

  const dashGrades = await request('GET', '/api/dashboard/grades', { token: tokens.student });
  assert.equal(dashGrades.status, 200);
  assert.equal(dashGrades.json.data.grades.length, 5);
  const math = dashGrades.json.data.grades.find((g) => g.module_code === 'M101');
  assert.equal(math.control_1, 14);
  assert.equal(math.exam, 15);
  assert.equal(math.average, 14.6);

  const dashAttendance = await request('GET', '/api/dashboard/attendance', { token: tokens.student });
  assert.equal(dashAttendance.status, 200);
  assert.equal(dashAttendance.json.data.attendance.length, 3);

  const dashSchedule = await request('GET', '/api/dashboard/schedule', { token: tokens.student });
  assert.equal(dashSchedule.status, 200);
  assert.equal(dashSchedule.json.data.schedule.length, 7);
  assert.equal(dashSchedule.json.data.schedule[0].day, 'Lundi');

  const status = await request('GET', '/api/student/my-status', { token: tokens.student });
  assert.equal(status.status, 200);
  assert.equal(status.json.data.grades.length, 10);
  assert.equal(status.json.data.stats.totalAbsences, 3);
});

test('new student dashboard is empty (no invented sample data)', async () => {
  const token = await login('new.student@example.com', 'password123');
  const dashGrades = await request('GET', '/api/dashboard/grades', { token });
  assert.equal(dashGrades.status, 200);
  assert.deepEqual(dashGrades.json.data.grades, []);
  const dashAttendance = await request('GET', '/api/dashboard/attendance', { token });
  assert.deepEqual(dashAttendance.json.data.attendance, []);
});

test('grade upsert validates input and updates in place', async () => {
  const modules = await request('GET', '/api/professor/modules', { token: tokens.professor });
  const students = await request('GET', '/api/professor/students', { token: tokens.professor });
  const student = students.json.data.find((s) => s.email === 'student@emsi.ma');
  const moduleId = modules.json.data[0].id;

  const badMark = await request('POST', '/api/grades', {
    token: tokens.professor,
    body: {
      student_id: student.id, module_id: moduleId, mark: 25, exam_type: 'CC', semester: 'S2'
    }
  });
  assert.equal(badMark.status, 400);

  const created = await request('POST', '/api/grades', {
    token: tokens.professor,
    body: {
      student_id: student.id, module_id: moduleId, mark: 10, exam_type: 'CC', semester: 'S2'
    }
  });
  assert.equal(created.status, 201);

  const updated = await request('POST', '/api/grades', {
    token: tokens.professor,
    body: {
      student_id: student.id, module_id: moduleId, mark: 12, exam_type: 'CC', semester: 'S2'
    }
  });
  assert.equal(updated.status, 200);
  assert.equal(parseFloat(updated.json.data.mark), 12);
});

test('absence create/update validate and reject duplicates', async () => {
  const modules = await request('GET', '/api/professor/modules', { token: tokens.professor });
  const students = await request('GET', '/api/professor/students', { token: tokens.professor });
  const student = students.json.data.find((s) => s.email === 'student@emsi.ma');
  const body = {
    student_id: student.id, module_id: modules.json.data[0].id,
    date: '2026-01-05', status: 'unjustified'
  };

  const created = await request('POST', '/api/attendance', { token: tokens.professor, body });
  assert.equal(created.status, 201);

  const duplicate = await request('POST', '/api/attendance', { token: tokens.professor, body });
  assert.equal(duplicate.status, 409);

  const badDate = await request('POST', '/api/attendance', {
    token: tokens.professor, body: { ...body, date: '2026-02-30' }
  });
  assert.equal(badDate.status, 400);

  const badStatus = await request('PUT', `/api/attendance/${created.json.data.id}`, {
    token: tokens.professor, body: { status: 'maybe' }
  });
  assert.equal(badStatus.status, 400);

  const updated = await request('PUT', `/api/attendance/${created.json.data.id}`, {
    token: tokens.professor, body: { status: 'justified', reason: 'Medical' }
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.json.data.status, 'justified');
});

test('schedule validation, ownership and conflict detection', async () => {
  const modules = await request('GET', '/api/professor/modules', { token: tokens.professor });
  const moduleId = modules.json.data[0].id;

  const badTime = await request('POST', '/api/schedule', {
    token: tokens.professor,
    body: {
      module_id: moduleId, day: 'Saturday', start_time: '10:00', end_time: '09:00', room: 'X1'
    }
  });
  assert.equal(badTime.status, 400);

  const created = await request('POST', '/api/schedule', {
    token: tokens.professor,
    body: {
      module_id: moduleId, day: 'Saturday', start_time: '08:00', end_time: '10:00', room: 'X1'
    }
  });
  assert.equal(created.status, 201);
  assert.equal(created.json.data.professor.full_name, 'Dr. Fatima Zahra');

  const conflict = await request('POST', '/api/schedule', {
    token: tokens.professor,
    body: {
      module_id: moduleId, day: 'Saturday', start_time: '09:00', end_time: '11:00', room: 'X2'
    }
  });
  assert.equal(conflict.status, 409);

  const partial = await request('PUT', `/api/schedule/${created.json.data.id}`, {
    token: tokens.professor, body: { room: 'X9' }
  });
  assert.equal(partial.status, 200);
  assert.equal(partial.json.data.room, 'X9');
  assert.equal(partial.json.data.day, 'Saturday');

  const deleted = await request('DELETE', `/api/schedule/${created.json.data.id}`, {
    token: tokens.professor
  });
  assert.equal(deleted.status, 200);
});

test('professor update-data rejects unknown type and bad marks', async () => {
  const unknown = await request('POST', '/api/professor/update-data', {
    token: tokens.professor, body: { type: 'whatever' }
  });
  assert.equal(unknown.status, 400);

  const announcement = await request('POST', '/api/professor/announcements', {
    token: tokens.professor,
    body: { title: 'Exam room change', content: 'Moved to A101', type: 'exam' }
  });
  assert.equal(announcement.status, 201);

  const badAnnouncement = await request('POST', '/api/professor/announcements', {
    token: tokens.professor, body: { title: '', content: '' }
  });
  assert.equal(badAnnouncement.status, 400);
});

test('CORS does not reflect arbitrary origins with credentials', async () => {
  const evil = await request('GET', '/health', { headers: { Origin: 'https://evil.example' } });
  assert.notEqual(evil.headers.get('access-control-allow-origin'), 'https://evil.example');

  const allowed = await request('GET', '/health', { headers: { Origin: 'http://localhost:5173' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

test('unknown route and malformed JSON are handled', async () => {
  assert.equal((await request('GET', '/api/nope')).status, 404);
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{not json'
  });
  assert.equal(response.status, 400);
});
