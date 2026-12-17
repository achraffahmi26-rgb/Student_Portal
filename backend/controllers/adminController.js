const { User, Grade, Module } = require('../models');
const {
  isNonEmptyString,
  normalizeEmail,
  isValidEmail,
  isValidPassword,
  toPositiveInt,
  sendSequelizeClientError,
  publicUser
} = require('../utils/validation');

const ROLES = ['student', 'professor', 'admin'];
const USER_ATTRIBUTES = ['id', 'full_name', 'email', 'role', 'createdAt', 'updatedAt'];

// 1. جلب كافة المستخدمين
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: USER_ATTRIBUTES,
      order: [['full_name', 'ASC']]
    });
    return res.status(200).json(users);
  } catch (error) {
    console.error('getAllUsers error:', error);
    return res.status(500).json({ success: false, message: 'Server error while listing users.' });
  }
};

// 2. إنشاء مستخدم جديد بواسطة الإدارة
// The plain password is passed to the model, whose hook hashes it once.
// (This controller used to pre-hash it, so the hook hashed the hash and
// admin-created users could never log in.)
exports.createUser = async (req, res) => {
  try {
    const { full_name, email, password, role } = req.body || {};

    if (!isNonEmptyString(full_name) || full_name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'full_name is required (min 2 chars).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'A valid email is required.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ success: false, message: 'password is required (8-100 chars).' });
    }
    if (!ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: 'Rôle non valide' });
    }

    const normalizedEmail = normalizeEmail(email);
    const existingUser = await User.findOne({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Cet email existe déjà.' });
    }

    const newUser = await User.create({
      full_name: full_name.trim(),
      email: normalizedEmail,
      password,
      role
    });

    return res.status(201).json({
      success: true,
      message: 'Utilisateur créé avec succès.',
      data: publicUser(newUser)
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('createUser error:', error);
    return res.status(500).json({ success: false, message: 'Server error while creating user.' });
  }
};

// 3. حذف مستخدم
exports.deleteUser = async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid user id.' });
    }
    if (req.user && req.user.id === id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    }

    await user.destroy();
    return res.status(200).json({ success: true, message: 'Utilisateur supprimé avec succès.' });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('deleteUser error:', error);
    return res.status(500).json({ success: false, message: 'Server error while deleting user.' });
  }
};

// 4. استخراج كشف النقاط (Relevé de notes)
exports.generateTranscript = async (req, res) => {
  try {
    const studentId = toPositiveInt(req.params.studentId);
    if (!studentId) {
      return res.status(400).json({ success: false, message: 'Invalid student id.' });
    }

    const student = await User.findOne({
      where: { id: studentId, role: 'student' },
      attributes: USER_ATTRIBUTES,
      include: [{
        model: Grade,
        as: 'grades',
        include: [{ model: Module, as: 'module', attributes: ['id', 'code', 'name', 'coefficient'] }]
      }],
      order: [[{ model: Grade, as: 'grades' }, 'semester', 'ASC']]
    });

    if (!student) {
      return res.status(404).json({ success: false, message: 'Étudiant non trouvé.' });
    }

    return res.status(200).json({ success: true, data: student });
  } catch (error) {
    console.error('generateTranscript error:', error);
    return res.status(500).json({ success: false, message: 'Server error while generating transcript.' });
  }
};

// 5. تحديث مستخدم
exports.updateUser = async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid user id.' });
    }
    const { full_name, email, password, role } = req.body || {};

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    }

    const updateData = {};

    if (full_name !== undefined) {
      if (!isNonEmptyString(full_name) || full_name.trim().length < 2) {
        return res.status(400).json({ success: false, message: 'full_name must be at least 2 chars.' });
      }
      updateData.full_name = full_name.trim();
    }

    if (email !== undefined) {
      if (!isValidEmail(email)) {
        return res.status(400).json({ success: false, message: 'A valid email is required.' });
      }
      const normalizedEmail = normalizeEmail(email);
      const existingUser = await User.findOne({ where: { email: normalizedEmail } });
      if (existingUser && existingUser.id !== id) {
        return res.status(409).json({ success: false, message: 'Cet email existe déjà.' });
      }
      updateData.email = normalizedEmail;
    }

    if (password !== undefined) {
      if (!isValidPassword(password)) {
        return res.status(400).json({ success: false, message: 'password must be 8-100 chars.' });
      }
      // Plain password: the model hook hashes it exactly once.
      updateData.password = password;
    }

    if (role !== undefined) {
      if (!ROLES.includes(role)) {
        return res.status(400).json({ success: false, message: 'Rôle non valide' });
      }
      if (req.user && req.user.id === id && role !== 'admin') {
        return res.status(400).json({ success: false, message: 'You cannot remove your own admin role.' });
      }
      updateData.role = role;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });
    }

    await user.update(updateData);
    return res.status(200).json({
      success: true,
      message: 'Utilisateur mis à jour avec succès.',
      data: publicUser(user)
    });
  } catch (error) {
    if (sendSequelizeClientError(res, error)) return undefined;
    console.error('updateUser error:', error);
    return res.status(500).json({ success: false, message: 'Server error while updating user.' });
  }
};

// 6. جلب المستخدم بواسطة المعرف
exports.getUserById = async (req, res) => {
  try {
    const id = toPositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid user id.' });
    }
    const user = await User.findByPk(id, { attributes: USER_ATTRIBUTES });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    }

    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('getUserById error:', error);
    return res.status(500).json({ success: false, message: 'Server error while fetching user.' });
  }
};
