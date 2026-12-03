const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Class = sequelize.define('Class', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  sinif_adi: { type: DataTypes.STRING, allowNull: false },
  kapasite: { type: DataTypes.INTEGER, allowNull: false }
});

module.exports = Class;
