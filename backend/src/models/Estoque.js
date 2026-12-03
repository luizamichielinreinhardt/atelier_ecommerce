const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Estoque = sequelize.define('Estoque', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  quantidade: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  }
}, {
  tableName: 'estoque',
  timestamps: true
});

module.exports = Estoque;
