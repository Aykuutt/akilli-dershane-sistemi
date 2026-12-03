const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ExamResult = sequelize.define('ExamResult', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  turkce_net: { type: DataTypes.FLOAT, defaultValue: 0 },
  matematik_net: { type: DataTypes.FLOAT, defaultValue: 0 },
  toplam_puan: { type: DataTypes.FLOAT, defaultValue: 0 }
});

module.exports = ExamResult;
