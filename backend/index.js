const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const sequelize = require('./config/database');
const { User } = require('./models');

// JWT secret: required in production. In development an ephemeral random
// secret is generated so the backend runs out of the box; tokens simply
// stop working after a restart until JWT_SECRET is set in .env.
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production.');
  }
  process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
  console.warn('WARNING: JWT_SECRET is not set; using an ephemeral development secret. Set JWT_SECRET in .env for stable sessions.');
}

const app = express();
const PORT = process.env.PORT || 3000;

// CORS: explicit allow-list from CORS_ORIGIN (comma-separated). In
// development, localhost/127.0.0.1 on any port is also allowed so the
// Vite dev server works. (Previously every origin was reflected with
// credentials enabled.)
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true); // non-browser clients
    if (allowedOrigins.includes(origin)) return callback(null, true);
    if (process.env.NODE_ENV !== 'production'
      && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true
}));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});

// Health / smoke-test routes
app.get('/health', (req, res) => {
  res.json({ success: true, message: 'Server is working!' });
});
app.get('/test', (req, res) => {
  res.json({ message: 'Server is working!' });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/grades', require('./routes/grades'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/schedule', require('./routes/schedule'));
app.use('/api/professor', require('./routes/professor'));
app.use('/api/student', require('./routes/student'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/presence', require('./routes/presence'));
app.use('/api/attestations', require('./routes/attestations'));
app.use('/api/ai', require('./routes/ai'));

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ success: false, message: 'Invalid JSON body.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body too large.' });
  }
  console.error(err.stack);
  return res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const startServer = async () => {
  await sequelize.authenticate();
  console.log(`Database connection established (${sequelize.getDialect()}).`);

  // Plain sync() only creates missing tables. Altering existing tables
  // is opt-in via DB_SYNC=alter; DB_SYNC=none skips sync entirely.
  if (process.env.DB_SYNC !== 'none') {
    await sequelize.sync({ alter: process.env.DB_SYNC === 'alter' });
    console.log('Database synchronized.');
  }

  if (process.env.SEED_DEMO === 'true') {
    const userCount = await User.count();
    if (userCount === 0) {
      const { seedDemo } = require('./scripts/seed');
      await seedDemo();
      console.log('Demo data seeded (SEED_DEMO=true, database was empty).');
    }
  }

  return app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Unable to start the server:', error.message);
    process.exit(1);
  });
}

module.exports = { app, startServer, sequelize };
