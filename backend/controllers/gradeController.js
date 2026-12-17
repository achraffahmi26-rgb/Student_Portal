const { Grade, Module, User } = require('../models');
const { toPositiveInt, sendSequelizeClientError } = require('../utils/validation');

const isValidNumber = (value) => typeof value === 'number' && Number.isFinite(value);

const normalizeMark = (mark) => {
  if (typeof mark === 'string' && mark.trim() !== '') {
    const n = Number(mark);
    return Number.isFinite(n) ? n : null;
  }
  if (isValidNumber(mark)) return mark;
  return null;
};

// Get student grades
const getStudentGrades = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { semester } = req.query;

    if (semester && !['S1', 'S2'].includes(semester)) {
      return res.status(400).json({ success: false, message: 'semester must be S1 or S2.' });
    }
    const whereCondition = { student_id: studentId };
    if (semester) {
      whereCondition.semester = semester;
    }

    const grades = await Grade.findAll({
      where: whereCondition,
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name', 'coefficient']
        }
      ],
      order: [['semester', 'ASC'], ['module', 'name', 'ASC'], ['exam_type', 'ASC']]
    });

    // Calculate averages
    const moduleAverages = {};
    grades.forEach(grade => {
      if (!grade.module) return;
      // Group per module AND semester so S1/S2 marks are not averaged together.
      const moduleId = `${grade.module.id}-${grade.semester}`;
      if (!moduleAverages[moduleId]) {
        moduleAverages[moduleId] = {
          module: grade.module,
          semester: grade.semester,
          grades: [],
          average: 0,
          coefficient: parseFloat(grade.module.coefficient) || 0
        };
      }
      moduleAverages[moduleId].grades.push(grade);
    });

    // Calculate average for each module
    Object.keys(moduleAverages).forEach(moduleId => {
      const moduleData = moduleAverages[moduleId];
      const ccGrades = moduleData.grades.filter(g => g.exam_type === 'CC');
      const examGrades = moduleData.grades.filter(g => g.exam_type === 'Exam');

      let average = 0;
      if (ccGrades.length > 0 && examGrades.length > 0) {
        const ccAvg = ccGrades.reduce((sum, g) => sum + parseFloat(g.mark), 0) / ccGrades.length;
        const examAvg = examGrades.reduce((sum, g) => sum + parseFloat(g.mark), 0) / examGrades.length;
        average = (ccAvg * 0.4) + (examAvg * 0.6);
      } else if (examGrades.length > 0) {
        average = examGrades.reduce((sum, g) => sum + parseFloat(g.mark), 0) / examGrades.length;
      } else if (ccGrades.length > 0) {
        average = ccGrades.reduce((sum, g) => sum + parseFloat(g.mark), 0) / ccGrades.length;
      }

      moduleAverages[moduleId].average = average;
    });

    // Calculate general average
    let totalWeightedSum = 0;
    let totalCoefficients = 0;
    Object.values(moduleAverages).forEach(moduleData => {
      totalWeightedSum += moduleData.average * moduleData.coefficient;
      totalCoefficients += moduleData.coefficient;
    });
    const generalAverage = totalCoefficients > 0 ? totalWeightedSum / totalCoefficients : 0;

    res.json({
      success: true,
      data: {
        grades: Object.values(moduleAverages),
        generalAverage: parseFloat(generalAverage.toFixed(2)),
        semester: semester || 'all'
      }
    });
  } catch (error) {
    console.error('Get student grades error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching grades.'
    });
  }
};

// Get all grades (for professors)
const getAllGrades = async (req, res) => {
  try {
    const { module_id, semester } = req.query;

    if (semester && !['S1', 'S2'].includes(semester)) {
      return res.status(400).json({ success: false, message: 'semester must be S1 or S2.' });
    }
    const whereCondition = {};
    if (module_id) {
      const parsedModuleId = toPositiveInt(module_id);
      if (!parsedModuleId) {
        return res.status(400).json({ success: false, message: 'module_id must be a positive integer.' });
      }
      whereCondition.module_id = parsedModuleId;
    }
    if (semester) whereCondition.semester = semester;

    const grades = await Grade.findAll({
      where: whereCondition,
      include: [
        {
          model: Module,
          as: 'module',
          attributes: ['id', 'code', 'name', 'coefficient']
        },
        {
          model: User,
          as: 'student',
          attributes: ['id', 'full_name', 'email']
        }
      ],
      order: [['semester', 'ASC'], ['student', 'full_name', 'ASC'], ['exam_type', 'ASC']]
    });

    res.json({
      success: true,
      data: grades
    });
  } catch (error) {
    console.error('Get all grades error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching grades.'
    });
  }
};

// Add or update grade
const upsertGrade = async (req, res) => {
  try {
    const { mark, exam_type, semester } = req.body || {};
    const student_id = toPositiveInt(req.body && req.body.student_id);
    const module_id = toPositiveInt(req.body && req.body.module_id);

    if (!student_id || !module_id) {
      return res.status(400).json({
        success: false,
        message: 'student_id and module_id are required.'
      });
    }

    const parsedMark = normalizeMark(mark);
    if (parsedMark === null || parsedMark < 0 || parsedMark > 20) {
      return res.status(400).json({
        success: false,
        message: 'mark must be a number between 0 and 20.'
      });
    }

    const allowedExamTypes = ['CC', 'Exam'];
    if (!allowedExamTypes.includes(exam_type)) {
      return res.status(400).json({
        success: false,
        message: 'exam_type must be CC or Exam.'
      });
    }

    if (!semester || !['S1', 'S2'].includes(semester)) {
      return res.status(400).json({
        success: false,
        message: 'semester must be S1 or S2.'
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

    const [grade, created] = await Grade.findOrCreate({
      where: {
        student_id,
        module_id,
        exam_type,
        semester
      },
      defaults: {
        mark: parsedMark,
        semester,
        professor_id: req.user?.id
      }
    });

    if (!created) {
      await grade.update({ mark: parsedMark, professor_id: req.user?.id });
    }

    return res.status(created ? 201 : 200).json({
      success: true,
      message: created ? 'Grade added successfully.' : 'Grade updated successfully.',
      data: grade
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('Upsert grade error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error saving grade.'
    });
  }
};

module.exports = {
  getStudentGrades,
  getAllGrades,
  upsertGrade
};
