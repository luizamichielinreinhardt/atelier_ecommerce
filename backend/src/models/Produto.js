const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Produto = sequelize.define('Produto', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  titulo: { type: DataTypes.STRING, allowNull: false },
  descricao: { type: DataTypes.TEXT, allowNull: true },
  preco: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  imagem: { type: DataTypes.TEXT('long'), allowNull: false },
  tipo: { type: DataTypes.ENUM('roupa', 'molde'), allowNull: false, defaultValue: 'roupa' }
}, { tableName: 'produtos', timestamps: true });

module.exports = Produto;
