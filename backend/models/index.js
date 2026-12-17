const sequelize = require('../config/database');
const User = require('./User');
const Module = require('./Module');
const Grade = require('./Grade');
const Absence = require('./Absence');
const Announcement = require('./Announcement');
const Discipline = require('./Discipline');
const Schedule = require('./Schedule');
const Presence = require('./Presence');
const AttestationRequest = require('./AttestationRequest');

// Define associations
User.hasMany(Grade, { foreignKey: 'professor_id', as: 'givenGrades' });
Grade.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });

User.hasMany(Grade, { foreignKey: 'student_id', as: 'grades' });
Grade.belongsTo(User, { foreignKey: 'student_id', as: 'student' });

Module.hasMany(Grade, { foreignKey: 'module_id', as: 'grades' });
Grade.belongsTo(Module, { foreignKey: 'module_id', as: 'module' });

User.hasMany(Absence, { foreignKey: 'professor_id', as: 'recordedAbsences' });
Absence.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });

User.hasMany(Absence, { foreignKey: 'student_id', as: 'absences' });
Absence.belongsTo(User, { foreignKey: 'student_id', as: 'student' });

User.hasMany(Discipline, { foreignKey: 'student_id', as: 'disciplines' });
Discipline.belongsTo(User, { foreignKey: 'student_id', as: 'student' });

User.hasMany(Announcement, { foreignKey: 'professor_id', as: 'announcements' });
Announcement.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });

Module.hasMany(Absence, { foreignKey: 'module_id', as: 'absences' });
Absence.belongsTo(Module, { foreignKey: 'module_id', as: 'module' });

Module.hasMany(Schedule, { foreignKey: 'module_id', as: 'schedules' });
Schedule.belongsTo(Module, { foreignKey: 'module_id', as: 'module' });

User.hasMany(Schedule, { foreignKey: 'professor_id', as: 'teachingSchedules' });
Schedule.belongsTo(User, { foreignKey: 'professor_id', as: 'professor' });

User.hasMany(Presence, { foreignKey: 'student_id', as: 'presences' });
Presence.belongsTo(User, { foreignKey: 'student_id', as: 'student' });

User.hasMany(Presence, { foreignKey: 'validated_by_id', as: 'validatedPresences' });
Presence.belongsTo(User, { foreignKey: 'validated_by_id', as: 'validator' });

Schedule.hasMany(Presence, { foreignKey: 'schedule_id', as: 'presences' });
Presence.belongsTo(Schedule, { foreignKey: 'schedule_id', as: 'schedule' });

Module.hasMany(Presence, { foreignKey: 'module_id', as: 'presences' });
Presence.belongsTo(Module, { foreignKey: 'module_id', as: 'module' });

User.hasMany(AttestationRequest, { foreignKey: 'student_id', as: 'attestationRequests' });
AttestationRequest.belongsTo(User, { foreignKey: 'student_id', as: 'student' });

User.hasMany(AttestationRequest, { foreignKey: 'reviewed_by_id', as: 'reviewedAttestations' });
AttestationRequest.belongsTo(User, { foreignKey: 'reviewed_by_id', as: 'reviewer' });

module.exports = {
  sequelize,
  User,
  Module,
  Grade,
  Absence,
  Schedule,
  Announcement,
  Discipline,
  Presence,
  AttestationRequest
};
