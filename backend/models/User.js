const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$/;

// Single place that hashes passwords. Controllers must pass the plain
// password; pre-hashing there used to double-hash it and make the
// created account unable to log in.
async function hashPasswordIfNeeded(user) {
  if (user.password && !BCRYPT_HASH_PATTERN.test(user.password)) {
    user.password = await bcrypt.hash(user.password, 10);
  }
}

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  full_name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 100]
    }
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    set(value) {
      this.setDataValue('email', typeof value === 'string' ? value.trim().toLowerCase() : value);
    },
    validate: {
      isEmail: true
    }
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [6, 100]
    }
  },
  role: {
    type: DataTypes.ENUM('student', 'professor', 'admin'),
    allowNull: false,
    defaultValue: 'student',
    validate: {
      isIn: [['student', 'professor', 'admin']]
    }
  }
}, {
  timestamps: true,
  hooks: {
    beforeCreate: hashPasswordIfNeeded,
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        await hashPasswordIfNeeded(user);
      }
    }
  }
});

// Instance method to check password
User.prototype.validatePassword = async function (password) {
  if (typeof password !== 'string' || !this.password) return false;
  return bcrypt.compare(password, this.password);
};

// Never serialize the password hash, even if a controller returns the
// whole model instance.
User.prototype.toJSON = function () {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

module.exports = User;
