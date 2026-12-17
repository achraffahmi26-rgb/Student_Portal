const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const {
  isNonEmptyString,
  normalizeEmail,
  isValidEmail,
  isValidPassword,
  sendSequelizeClientError,
  publicUser
} = require('../utils/validation');

// Compared against when the email does not exist, so login timing does
// not reveal whether an account exists.
const DUMMY_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

const generateToken = (userId) => jwt.sign(
  { id: userId },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
);

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
});

const sendAuthSuccess = (res, status, message, user) => {
  const token = generateToken(user.id);
  res.cookie('token', token, cookieOptions());
  return res.status(status).json({
    success: true,
    message,
    token,
    data: publicUser(user)
  });
};

// Public registration only ever creates student accounts. Professor and
// admin accounts must be created by an admin (or a professor creating a
// student) — accepting a client-supplied role here allowed anyone to
// register themselves as admin.
const register = async (req, res) => {
  try {
    const { full_name, email, password, role } = req.body || {};

    if (role !== undefined && role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Public registration is for students only. Professor/admin accounts are created by an administrator.'
      });
    }
    if (!isNonEmptyString(full_name) || full_name.trim().length < 2 || full_name.trim().length > 100) {
      return res.status(400).json({ success: false, message: 'full_name is required (2-100 chars).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'A valid email is required.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ success: false, message: 'password is required (8-100 chars).' });
    }

    const normalizedEmail = normalizeEmail(email);
    const existingUser = await User.findOne({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email already exists.'
      });
    }

    const user = await User.create({
      full_name: full_name.trim(),
      email: normalizedEmail,
      password,
      role: 'student'
    });

    return sendAuthSuccess(res, 201, 'User registered successfully.', user);
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Registration error:', error);
    return res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!isValidEmail(email) || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ where: { email: normalizeEmail(email) } });
    const isValidPassword = user
      ? await user.validatePassword(password)
      : await bcrypt.compare(password, DUMMY_HASH);

    if (!user || !isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    return sendAuthSuccess(res, 200, 'Login successful.', user);
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

const logout = (req, res) => {
  const { maxAge, ...clearOptions } = cookieOptions();
  res.clearCookie('token', clearOptions);
  return res.json({ success: true, message: 'Logout successful.' });
};

const getCurrentUser = async (req, res) => res.json({
  success: true,
  data: publicUser(req.user)
});

module.exports = {
  register,
  login,
  logout,
  getCurrentUser
};
