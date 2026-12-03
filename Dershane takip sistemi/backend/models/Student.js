const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Student = sequelize.define('Student', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  kayit_tarihi: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  sinif_seviyesi: { type: DataTypes.INTEGER, allowNull: true, validate: { min: 9, max: 12 } },
  bolum: { type: DataTypes.ENUM('Sayısal', 'Sözel', 'Eşit Ağırlık', 'Dil'), allowNull: true }
});

module.exports = Student;
