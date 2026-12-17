const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(cookieParser());
app.use(express.json());

// Basic test route
app.get('/test', (req, res) => {
  res.json({ message: 'Minimal server working!' });
});

// Auth route
app.post('/api/auth/login', (req, res) => {
  res.json({ success: true, message: 'Auth route working!' });
});

// Admin route
app.get('/api/admin/users', (req, res) => {
  res.json({ success: true, message: 'Admin route working!' });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Minimal server running on port ${PORT}`);
});
