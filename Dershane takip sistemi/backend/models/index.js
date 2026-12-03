const sequelize = require('../config/database');
const User = require('./User');
const Class = require('./Class');
const Student = require('./Student');
const Teacher = require('./Teacher');
const Schedule = require('./Schedule');
const Exam = require('./Exam');
const ExamResult = require('./ExamResult');

// İlişkiler (Relationships)

// Öğrenci İlişkileri
Student.belongsTo(User, { as: 'KullaniciBilgisi', foreignKey: 'user_id' });
Student.belongsTo(Class, { as: 'Sinif', foreignKey: 'sinif_id' });
Student.belongsTo(User, { as: 'VeliBilgisi', foreignKey: 'veli_id' });

// Öğretmen İlişkileri
Teacher.belongsTo(User, { as: 'KullaniciBilgisi', foreignKey: 'user_id' });

// Program İlişkileri
Schedule.belongsTo(Teacher, { foreignKey: 'ogretmen_id' });
Schedule.belongsTo(Class, { foreignKey: 'sinif_id' });

// Sınav Sonucu İlişkileri
ExamResult.belongsTo(Exam, { foreignKey: 'sinav_id' });
ExamResult.belongsTo(Student, { foreignKey: 'ogrenci_id' });

module.exports = {
  sequelize,
  User,
  Class,
  Student,
  Teacher,
  Schedule,
  Exam,
  ExamResult
};
