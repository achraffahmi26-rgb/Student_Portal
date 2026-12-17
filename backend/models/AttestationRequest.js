const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// A student's request for an official attestation (scolarité, réussite,
// inscription, autre), reviewed by an admin:
// pending -> approved | rejected | ready | delivered.
const AttestationRequest = sequelize.define('AttestationRequest', {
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
  type: {
    type: DataTypes.ENUM('scolarite', 'reussite', 'inscription', 'autre'),
    allowNull: false,
    defaultValue: 'scolarite'
  },
  reason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'ready', 'delivered'),
    allowNull: false,
    defaultValue: 'pending'
  },
  admin_note: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  reviewed_by_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'Users', key: 'id' }
  },
  reviewed_at: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  timestamps: true,
  indexes: [
    { fields: ['student_id', 'status'] }
  ]
});

module.exports = AttestationRequest;
