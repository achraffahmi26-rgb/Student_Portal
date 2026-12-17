const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// One presence (attendance check-in) attempt for a student in a course.
// Lifecycle: pending -> validated | rejected | expired.
// The QR code shown to the student carries a signed, short-lived token
// (see utils/presenceToken.js); only its nonce is stored here, so a
// leaked database row cannot be replayed as a valid QR token.
// is_demo marks check-ins generated outside a real current course via
// the explicit demo mode, so demo rows never masquerade as real
// attendance in history/reporting.
const Presence = sequelize.define('Presence', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  student_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  },
  schedule_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'Schedules', key: 'id' }
  },
  module_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'Modules', key: 'id' }
  },
  validated_by_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'Users', key: 'id' }
  },
  status: {
    type: DataTypes.ENUM('pending', 'validated', 'rejected', 'expired'),
    allowNull: false,
    defaultValue: 'pending'
  },
  is_demo: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  // Calendar date (Africa/Casablanca) the check-in belongs to.
  date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  nonce: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  expires_at: {
    type: DataTypes.DATE,
    allowNull: false
  },
  validated_at: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  timestamps: true,
  indexes: [
    { fields: ['student_id', 'date'] },
    { fields: ['schedule_id', 'date'] }
  ]
});

module.exports = Presence;
