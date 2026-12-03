const { Sequelize } = require('sequelize');
require('dotenv').config();

const connectionString =
  process.env.DATABASE_URL ||
  process.env.MYSQL_URL ||
  process.env.MYSQL_PUBLIC_URL;

let host = process.env.MYSQLHOST || process.env.DB_HOST || 'localhost';
if (connectionString) {
  try { host = new URL(connectionString).hostname; } catch { /* mantém o padrão */ }
}

const dialectOptions = { connectTimeout: 20000 };

// Banco no próprio computador: libera a autenticação do MySQL 8 (caching_sha2_password).
// Em produção (Railway) isso não é ativado, a menos que DB_ALLOW_PUBLIC_KEY=true.
if (['localhost', '127.0.0.1', '::1'].includes(host) || process.env.DB_ALLOW_PUBLIC_KEY === 'true') {
  dialectOptions.allowPublicKeyRetrieval = true;
}

let sequelize;

if (connectionString) {
  sequelize = new Sequelize(connectionString, {
    dialect: 'mysql',
    logging: false,
    dialectOptions
  });
} else {
  sequelize = new Sequelize(
    process.env.MYSQLDATABASE || process.env.DB_NAME,
    process.env.MYSQLUSER || process.env.DB_USER,
    process.env.MYSQLPASSWORD || process.env.DB_PASSWORD,
    {
      host,
      port: process.env.MYSQLPORT || process.env.DB_PORT || 3306,
      dialect: 'mysql',
      logging: false,
      dialectOptions
    }
  );
}

module.exports = sequelize;