const bcrypt = require('bcrypt');
const { User, Module, Group, Grade, Absence, Schedule } = require('../models');

// 1. جلب كافة المستخدمين
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'full_name', 'email', 'role', 'createdAt']
    });
    return res.status(200).json(users);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 2. إنشاء مستخدم جديد بواسطة الإدارة
exports.createUser = async (req, res) => {
  try {
    const { full_name, email, password, role } = req.body;

    if (!['student', 'professor', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Rôle non valide' });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Cet email existe déjà.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      full_name,
      email,
      password: hashedPassword,
      role
    });

    return res.status(201).json({ success: true, message: 'Utilisateur créé avec succès.', data: newUser });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 3. حذف مستخدم
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    }

    await user.destroy();
    return res.status(200).json({ success: true, message: 'Utilisateur supprimé avec succès.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 4. استخراج كشف النقاط (Relevé de notes)
exports.generateTranscript = async (req, res) => {
  try {
    const { studentId } = req.params;
    const student = await User.findOne({
      where: { id: studentId, role: 'student' },
      include: [{ model: Grade }]
    });

    if (!student) {
      return res.status(404).json({ message: 'Étudiant non trouvé.' });
    }

    return res.status(200).json({ success: true, data: student });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 5. تحديث مستخدم
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, password, role } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    }

    const updateData = {};
    if (full_name) updateData.full_name = full_name;
    if (email) {
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser && existingUser.id !== parseInt(id)) {
        return res.status(409).json({ success: false, message: 'Cet email existe déjà.' });
      }
      updateData.email = email;
    }
    if (password) updateData.password = await bcrypt.hash(password, 10);
    if (role && ['student', 'professor', 'admin'].includes(role)) updateData.role = role;

    await user.update(updateData);
    return res.status(200).json({ success: true, message: 'Utilisateur mis à jour avec succès.', data: user });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 6. جلب المستخدم بواسطة المعرف
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id, {
      attributes: ['id', 'full_name', 'email', 'role', 'createdAt', 'updatedAt']
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    }

    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
