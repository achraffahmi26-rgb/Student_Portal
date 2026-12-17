const { Absence, Module, User } = require('../models');
const { Op } = require('sequelize');
const { toPositiveInt, isValidDateOnly, sendSequelizeClientError } = require('../utils/validation');

// Build a validated date-range condition; returns null on bad input.
const dateRangeCondition = (start_date, end_date) => {
  if (start_date && !isValidDateOnly(start_date)) return null;
  if (end_date && !isValidDateOnly(end_date)) return null;
  if (start_date && end_date) {
    if (start_date > end_date) return null;
    return { [Op.between]: [start_date, end_date] };
  }
  if (start_date) return { [Op.gte]: start_date };
  if (end_date) return { [Op.lte]: end_date };
  return undefined;
};

// Get student absences
const getStudentAbsences = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { start_date, end_date } = req.query;

    const whereCondition = { student_id: studentId };

    const dateCondition = dateRangeCondition(start_date, end_date);
    if (dateCondition === null) {
      return res.status(400).json({ success: false, message: 'start_date/end_date must be valid YYYY-MM-DD dates with start_date <= end_date.' });
    }
    if (dateCondition) whereCondition.date = dateCondition;

    const absences = await Absence.findAll({
      where: whereCondition,
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name']
        }
      ],
      order: [['date', 'DESC']]
    });

    // Calculate statistics
    const totalAbsences = absences.length;
    const justifiedAbsences = absences.filter(a => a.status === 'justified').length;
    const unjustifiedAbsences = absences.filter(a => a.status === 'unjustified').length;

    res.json({
      success: true,
      data: {
        absences,
        statistics: {
          total: totalAbsences,
          justified: justifiedAbsences,
          unjustified: unjustifiedAbsences
        }
      }
    });
  } catch (error) {
    console.error('Get student absences error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching absences.'
    });
  }
};

// Get all absences (for professors)
const getAllAbsences = async (req, res) => {
  try {
    const { module_id, start_date, end_date } = req.query;

    const whereCondition = {};
    if (module_id) {
      const parsedModuleId = toPositiveInt(module_id);
      if (!parsedModuleId) {
        return res.status(400).json({ success: false, message: 'module_id must be a positive integer.' });
      }
      whereCondition.module_id = parsedModuleId;
    }
    const dateCondition = dateRangeCondition(start_date, end_date);
    if (dateCondition === null) {
      return res.status(400).json({ success: false, message: 'start_date/end_date must be valid YYYY-MM-DD dates with start_date <= end_date.' });
    }
    if (dateCondition) whereCondition.date = dateCondition;

    const absences = await Absence.findAll({
      where: whereCondition,
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name']
        },
        {
          model: User,
          as: 'student',
          attributes: ['id', 'full_name', 'email']
        }
      ],
      order: [['date', 'DESC'], ['student', 'full_name', 'ASC']]
    });

    res.json({
      success: true,
      data: absences
    });
  } catch (error) {
    console.error('Get all absences error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching absences.'
    });
  }
};

// Add absence
const addAbsence = async (req, res) => {
  try {
    const { date, status, reason } = req.body || {};
    const student_id = toPositiveInt(req.body && req.body.student_id);
    const module_id = toPositiveInt(req.body && req.body.module_id);

    if (!student_id || !module_id || !date) {
      return res.status(400).json({
        success: false,
        message: 'student_id, module_id and date are required.'
      });
    }
    if (!isValidDateOnly(date)) {
      return res.status(400).json({ success: false, message: 'date must be a valid YYYY-MM-DD date.' });
    }
    if (reason !== undefined && reason !== null && typeof reason !== 'string') {
      return res.status(400).json({ success: false, message: 'reason must be a string.' });
    }

    if (status && !['justified', 'unjustified'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'status must be justified or unjustified.'
      });
    }

    const student = await User.findByPk(student_id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({
        success: false,
        message: 'Student not found.'
      });
    }

    const module = await Module.findByPk(module_id);
    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Module not found.'
      });
    }

    const duplicate = await Absence.findOne({ where: { student_id, module_id, date } });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'An absence already exists for this student, module and date.'
      });
    }

    const absence = await Absence.create({
      student_id,
      module_id,
      date,
      status: status || 'unjustified',
      reason,
      professor_id: req.user?.id
    });

    const createdAbsence = await Absence.findByPk(absence.id, {
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name']
        },
        {
          model: User,
          as: 'student',
          attributes: ['id', 'full_name', 'email']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Absence recorded successfully.',
      data: createdAbsence
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Add absence error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error recording absence.'
    });
  }
};

// Update absence status
const updateAbsence = async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid absence id.' });
    }
    const { status, reason } = req.body || {};
    if (status !== undefined && !['justified', 'unjustified'].includes(status)) {
      return res.status(400).json({ success: false, message: 'status must be justified or unjustified.' });
    }
    if (reason !== undefined && reason !== null && typeof reason !== 'string') {
      return res.status(400).json({ success: false, message: 'reason must be a string.' });
    }
    if (status === undefined && reason === undefined) {
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });
    }

    const absence = await Absence.findByPk(id);
    if (!absence) {
      return res.status(404).json({
        success: false,
        message: 'Absence not found.'
      });
    }

    const updateData = {};
    if (status !== undefined) updateData.status = status;
    if (reason !== undefined) updateData.reason = reason;
    await absence.update(updateData);

    const updatedAbsence = await Absence.findByPk(id, {
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name']
        },
        {
          model: User,
          as: 'student',
          attributes: ['id', 'full_name', 'email']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Absence updated successfully.',
      data: updatedAbsence
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Update absence error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating absence.'
    });
  }
};

module.exports = {
  getStudentAbsences,
  getAllAbsences,
  addAbsence,
  updateAbsence
};
