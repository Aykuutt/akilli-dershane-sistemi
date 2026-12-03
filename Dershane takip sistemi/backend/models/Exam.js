const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Exam = sequelize.define('Exam', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  sinav_adi: { type: DataTypes.STRING, allowNull: false },
  tarih: { type: DataTypes.DATE, allowNull: false }
});

module.exports = Exam;
