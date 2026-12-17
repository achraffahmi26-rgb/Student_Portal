const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Grade = sequelize.define('Grade', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  professor_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  student_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  module_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Modules',
      key: 'id'
    }
  },
  mark: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    validate: {
      min: 0,
      max: 20
    }
  },
  exam_type: {
    type: DataTypes.ENUM('CC', 'Exam'),
    allowNull: false,
    defaultValue: 'CC'
  },
  semester: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'S1'
  }
}, {
  timestamps: true,
  indexes: [
    { unique: true, fields: ['student_id', 'module_id', 'exam_type', 'semester'] }
  ]
});

module.exports = Grade;
