const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Entrega = sequelize.define('Entrega', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  status: {
    type: DataTypes.ENUM('AGUARDANDO', 'EM_TRANSITO', 'ENTREGUE'),
    allowNull: false,
    defaultValue: 'AGUARDANDO'
  },
  dataPrevista: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  dataRealizada: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  observacoes: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  tableName: 'entregas',
  timestamps: true
});

module.exports = Entrega;
