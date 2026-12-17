const { User } = require('../models');
const {
  isNonEmptyString,
  normalizeEmail,
  isValidEmail,
  isValidPassword,
  toPositiveInt,
  sendSequelizeClientError,
  publicUser
} = require('../utils/validation');

const listStudents = async (req, res) => {
  try {
    const students = await User.findAll({
      where: { role: 'student' },
      attributes: ['id', 'full_name', 'email', 'role', 'createdAt', 'updatedAt'],
      order: [['full_name', 'ASC']]
    });

    return res.status(200).json({ success: true, data: students });
  } catch (error) {
    console.error('listStudents error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while listing students.'
    });
  }
};

// Plain passwords are passed to the model, whose hook hashes them once.
// (Pre-hashing here used to double-hash and break student logins.)
const createStudent = async (req, res) => {
  try {
    const { full_name, email, password } = req.body || {};

    if (!isNonEmptyString(full_name) || full_name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'full_name is required (min 2 chars).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Valid email is required.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ success: false, message: 'password is required (8-100 chars).' });
    }

    const normalizedEmail = normalizeEmail(email);
    const existing = await User.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User with this email already exists.' });
    }

    const student = await User.create({
      full_name: full_name.trim(),
      email: normalizedEmail,
      password,
      role: 'student'
    });

    return res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: publicUser(student)
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('createStudent error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while creating student.'
    });
  }
};

const updateStudent = async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid student id.' });
    }
    const { full_name, email, password } = req.body || {};

    const student = await User.findByPk(id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const updatePayload = {};

    if (full_name !== undefined) {
      if (!isNonEmptyString(full_name) || full_name.trim().length < 2) {
        return res.status(400).json({ success: false, message: 'full_name must be at least 2 chars.' });
      }
      updatePayload.full_name = full_name.trim();
    }

    if (email !== undefined) {
      if (!isValidEmail(email)) {
        return res.status(400).json({ success: false, message: 'Valid email is required.' });
      }
      const normalizedEmail = normalizeEmail(email);
      const existing = await User.findOne({ where: { email: normalizedEmail } });
      if (existing && existing.id !== student.id) {
        return res.status(409).json({ success: false, message: 'User with this email already exists.' });
      }
      updatePayload.email = normalizedEmail;
    }

    if (password !== undefined) {
      if (!isValidPassword(password)) {
        return res.status(400).json({ success: false, message: 'password must be 8-100 chars.' });
      }
      updatePayload.password = password;
    }

    if (Object.keys(updatePayload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });
    }

    await student.update(updatePayload);

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: publicUser(student)
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('updateStudent error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating student.'
    });
  }
};

const deleteStudent = async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid student id.' });
    }

    const student = await User.findByPk(id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    await student.destroy();

    return res.status(200).json({
      success: true,
      message: 'Student deleted successfully.'
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('deleteStudent error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while deleting student.'
    });
  }
};

module.exports = {
  listStudents,
  createStudent,
  updateStudent,
  deleteStudent
};
