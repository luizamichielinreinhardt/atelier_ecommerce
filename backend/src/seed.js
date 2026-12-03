require('dotenv').config();
const sequelize = require('./config/db');
const { garantirSeed } = require('./seedData');

async function seed() {
  await sequelize.authenticate();
  await sequelize.sync();
  const n = await garantirSeed();
  console.log(n ? `${n} produtos inseridos.` : 'Já existem produtos no banco, seed pulado.');
  process.exit(0);
}

seed().catch(err => { console.error('Erro no seed:', err); process.exit(1); });
