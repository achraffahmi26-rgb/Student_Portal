# Student Portal — Backend

Express + Sequelize API for the student portal (auth, grades, attendance,
schedule, professor tools, admin user management, student dashboard).

## Quick start (no MySQL needed)

```bash
cd backend
npm install
cp .env.example .env   # defaults: SQLite + demo seed
npm start
```

With the default `.env.example` values the API uses a local SQLite file
(`data/dev.sqlite`, git-ignored) and seeds demo data on first start when
the database is empty (`SEED_DEMO=true`). The server listens on
`PORT` (default 3000). Check `GET /health`.

### Demo accounts (local only — change/disable before any real deployment)

| Role      | Email               | Password       |
|-----------|---------------------|----------------|
| Admin     | admin@emsi.ma       | admin12345     |
| Professor | professor@emsi.ma   | professor123   |
| Student   | student@emsi.ma     | student123     |

Override them with `DEMO_ADMIN_PASSWORD`, `DEMO_PROFESSOR_PASSWORD`,
`DEMO_STUDENT_PASSWORD` before seeding. `npm run seed` re-runs the
idempotent demo seed (existing rows are kept; it never drops tables
unless `SEED_FORCE=true` outside production). Demo seeding is refused
in production unless `ALLOW_DEMO_SEED=true`.

## Using MySQL

Set in `.env`:

```ini
DB_DIALECT=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=student_portal
DB_USER=student_portal
DB_PASSWORD=your-password
JWT_SECRET=a-long-random-string
CORS_ORIGIN=https://your-frontend.example
NODE_ENV=production
```

If `DB_DIALECT` is unset, MySQL is used when `DB_NAME`+`DB_USER` are
set, otherwise SQLite. Tables are created with `sequelize.sync()`;
set `DB_SYNC=alter` only when you intentionally want Sequelize to alter
existing tables, or `DB_SYNC=none` to skip sync. `JWT_SECRET` is
required in production; in development an ephemeral random secret is
generated when it is missing (sessions reset on restart).

Never commit `.env` (it is git-ignored; `.env.example` holds placeholders).

## Tests

```bash
npm test
```

Runs end-to-end API tests (`tests/api.test.js`) against an in-memory
SQLite database with the demo seed: auth/registration rules, admin and
professor account creation, grades, attendance, schedule conflicts,
dashboard data, CORS and error handling.

## Main endpoints

- `POST /api/auth/register` — public, students only
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/grades/my-grades` (student); `GET|POST /api/grades` (professor/admin)
- `GET /api/attendance/my-absences` (student); `GET|POST /api/attendance`, `PUT /api/attendance/:id` (professor/admin)
- `GET /api/schedule`, `GET /api/schedule/student`, `GET /api/schedule/professor`, `POST|PUT|DELETE /api/schedule[/:id]`
- `GET /api/dashboard/grades|attendance|schedule` (student, real data only)
- `GET /api/student/my-status` (student)
- `/api/professor/students|modules|update-data|calendar|discipline|announcements` (professor)
- `/api/admin/users[/:id]`, `GET /api/admin/transcript/:studentId` (admin)
- `GET /api/schedule/current` (any role) — course running now in Africa/Casablanca + next course
- `POST /api/presence/generate` (student; current course only, or `{demo:true}` flagged `is_demo`; signed HMAC QR token, 2 min), `POST /api/presence/validate` (professor/admin scan, or student confirming own token), `GET /api/presence/history` (student: own; professor/admin: all, `?student_id=&status=&date=`)
- `POST|GET /api/attestations` (student: create/list own; admin GET lists all), `GET /api/attestations/admin`, `PATCH /api/attestations/:id` (admin review: `status`, `admin_note`)
- `POST /api/ai/virtual-assistant` (student) — contextual answer from grades/absences/weak modules/attestations; uses OpenAI `gpt-4o-mini` when `OPENAI_API_KEY` is set (`mode:"openai"`), otherwise an honest local rule-based French answer (`mode:"local"`)
- `GET /api/student/my-status` stats now include `weightedAverage` (module coefficient-weighted, /20), `gpa` (/4), `gpaScale`, `totalCoefficient`, `weakModules`

Auth accepts the `token` httpOnly cookie set at login or an
`Authorization: Bearer <token>` header.
