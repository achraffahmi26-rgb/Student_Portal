// Shared input validation + error mapping so controllers return
// 400/409 for bad input instead of leaking a raw 500.

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));

const isValidPassword = (password) => typeof password === 'string' && password.length >= 8 && password.length <= 100;

const toPositiveInt = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const isValidDateOnly = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const isValidTime = (value) => typeof value === 'string'
  && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value);

const normalizeTime = (value) => (value.length === 5 ? `${value}:00` : value);

// Returns true when the error was a known client error and a response
// has been sent; false when the caller should send its own 500.
const sendSequelizeClientError = (res, error) => {
  if (error.name === 'SequelizeUniqueConstraintError') {
    res.status(409).json({ success: false, message: 'A record with these unique values already exists.' });
    return true;
  }
  if (error.name === 'SequelizeValidationError') {
    res.status(400).json({
      success: false,
      message: error.errors.map((e) => e.message).join('; ') || 'Validation failed.'
    });
    return true;
  }
  if (error.name === 'SequelizeForeignKeyConstraintError') {
    res.status(409).json({
      success: false,
      message: 'This record is referenced by other data or references missing data.'
    });
    return true;
  }
  return false;
};

const publicUser = (user) => ({
  id: user.id,
  full_name: user.full_name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

module.exports = {
  isNonEmptyString,
  normalizeEmail,
  isValidEmail,
  isValidPassword,
  toPositiveInt,
  isValidDateOnly,
  isValidTime,
  normalizeTime,
  sendSequelizeClientError,
  publicUser
};
