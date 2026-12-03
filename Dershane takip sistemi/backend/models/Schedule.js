const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Schedule = sequelize.define('Schedule', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  ders_tarihi: { type: DataTypes.DATE, allowNull: false },
  konu: { type: DataTypes.STRING, allowNull: false }
});

module.exports = Schedule;
