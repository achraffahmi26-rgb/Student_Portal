const { Schedule, Module, User } = require('../models');

// "Current course" is always evaluated in Africa/Casablanca local time,
// regardless of where the server runs.
const TIMEZONE = 'Africa/Casablanca';
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const SCHEDULE_INCLUDE = [
  { model: Module, as: 'module', attributes: ['id', 'code', 'name', 'coefficient'] },
  { model: User, as: 'professor', attributes: ['id', 'full_name'] }
];

// Break an instant down into Casablanca wall-clock parts.
function casablancaParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date).reduce((acc, part) => {
    acc[part.type] = part.value;
    return acc;
  }, {});
  return {
    timezone: TIMEZONE,
    day: parts.weekday, // e.g. "Monday" (Sunday has no schedules)
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}:${parts.second}`
  };
}

// Optional deterministic clock for tests/demos: ?at=<ISO date> or body.at.
// Honoured only outside production (or with ALLOW_TIME_OVERRIDE=true) so
// it can never be used to fake a presence during a real course window.
function resolveNow(req) {
  const raw = (req && req.query && req.query.at)
    || (req && req.body && req.body.at)
    || null;
  const overrideAllowed = process.env.NODE_ENV !== 'production'
    || process.env.ALLOW_TIME_OVERRIDE === 'true';
  if (raw && overrideAllowed) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

const normalizeTime = (value) => {
  const text = String(value);
  return text.length === 5 ? `${text}:00` : text;
};

const byStartTime = (a, b) => normalizeTime(a.start_time).localeCompare(normalizeTime(b.start_time));

// The course running right now (start_time <= now < end_time), or null.
// If several overlap, the one that started most recently wins.
async function findCurrentSchedule(parts) {
  if (!DAYS.includes(parts.day)) return null;
  const rows = await Schedule.findAll({ where: { day: parts.day }, include: SCHEDULE_INCLUDE });
  const running = rows
    .filter((row) => normalizeTime(row.start_time) <= parts.time
      && parts.time < normalizeTime(row.end_time))
    .sort(byStartTime);
  return running.length ? running[running.length - 1] : null;
}

// Next course after "now": later today first, then the following
// scheduled days of the week (Mon-Sat), wrapping around.
async function findNextSchedule(parts) {
  const rows = await Schedule.findAll({ include: SCHEDULE_INCLUDE });
  if (!rows.length) return null;
  const todayIndex = DAYS.indexOf(parts.day); // -1 on Sunday
  const scored = rows.map((row) => {
    const dayIndex = DAYS.indexOf(row.day);
    let offset = (dayIndex - todayIndex + 7) % 7;
    if (offset === 0 && normalizeTime(row.start_time) <= parts.time) offset = 7;
    return { row, offset };
  }).sort((a, b) => a.offset - b.offset || byStartTime(a.row, b.row));
  return scored[0].row;
}

async function getCurrentCourse(req) {
  const now = resolveNow(req);
  const parts = casablancaParts(now);
  const [current, next] = await Promise.all([
    findCurrentSchedule(parts),
    findNextSchedule(parts)
  ]);
  return { now, parts, current, next };
}

module.exports = {
  TIMEZONE,
  DAYS,
  SCHEDULE_INCLUDE,
  casablancaParts,
  resolveNow,
  findCurrentSchedule,
  findNextSchedule,
  getCurrentCourse
};
