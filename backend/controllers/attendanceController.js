const { Absence, Module, User } = require('../models');
const { Op } = require('sequelize');

// Get student absences
const getStudentAbsences = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { start_date, end_date } = req.query;

    const whereCondition = { student_id: studentId };

    if (start_date && end_date) {
      whereCondition.date = {
        [Op.between]: [start_date, end_date]
      };
    }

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
    if (module_id) whereCondition.module_id = module_id;

    if (start_date && end_date) {
      whereCondition.date = {
        [Op.between]: [start_date, end_date]
      };
    }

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
    const { student_id, module_id, date, status, reason } = req.body;

    if (!student_id || !module_id || !date) {
      return res.status(400).json({
        success: false,
        message: 'student_id, module_id and date are required.'
      });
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
    const { id } = req.params;
    const { status, reason } = req.body;

    const absence = await Absence.findByPk(id);
    if (!absence) {
      return res.status(404).json({
        success: false,
        message: 'Absence not found.'
      });
    }

    await absence.update({ status, reason });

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
