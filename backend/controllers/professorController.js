const { User } = require('../models');
const bcrypt = require('bcryptjs');

const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const validateEmail = (email) => {
  if (!isNonEmptyString(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const listStudents = async (req, res) => {
  try {
    const students = await User.findAll({
      where: { role: 'student' },
      attributes: ['id', 'full_name', 'email', 'role', 'createdAt', 'updatedAt'],
      order: [['full_name', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      data: students
    });
  } catch (error) {
    console.error('listStudents error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while listing students.'
    });
  }
};

const createStudent = async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    if (!isNonEmptyString(full_name) || full_name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'full_name is required (min 2 chars).' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ success: false, message: 'Valid email is required.' });
    }

    if (!isNonEmptyString(password) || password.length < 6) {
      return res.status(400).json({ success: false, message: 'password is required (min 6 chars).' });
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User with this email already exists.' });
    }

    // Hash password explicitly
    const hashedPassword = await bcrypt.hash(password, 10);

    const student = await User.create({
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: 'student'
    });

    return res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: {
        id: student.id,
        full_name: student.full_name,
        email: student.email,
        role: student.role
      }
    });
  } catch (error) {
    console.error('createStudent error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while creating student.'
    });
  }
};

const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, password } = req.body;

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
      if (!validateEmail(email)) {
        return res.status(400).json({ success: false, message: 'Valid email is required.' });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existing = await User.findOne({ where: { email: normalizedEmail } });
      if (existing && existing.id !== student.id) {
        return res.status(409).json({ success: false, message: 'User with this email already exists.' });
      }
      updatePayload.email = normalizedEmail;
    }

    if (password !== undefined) {
      if (!isNonEmptyString(password) || password.length < 6) {
        return res.status(400).json({ success: false, message: 'password must be at least 6 chars.' });
      }
      // Hash password explicitly before updating
      updatePayload.password = await bcrypt.hash(password, 10);
    }

    if (Object.keys(updatePayload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });
    }

    await student.update(updatePayload);

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: {
        id: student.id,
        full_name: student.full_name,
        email: student.email,
        role: student.role
      }
    });
  } catch (error) {
    console.error('updateStudent error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating student.'
    });
  }
};

const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;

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
