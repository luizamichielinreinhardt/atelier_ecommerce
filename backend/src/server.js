require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');

const sequelize = require('./config/db');
const { Usuario } = require('./models');
const { garantirSeed } = require('./seedData');

const app = express();

// CORS: FRONTEND_URL aceita várias origens separadas por vírgula.
// Aceita também curinga, ex.: https://*.vercel.app (deploys de preview do Vercel).
// Vazio ou "*" libera qualquer origem (a API usa token no cabeçalho, não cookies).
const lista = (process.env.FRONTEND_URL || '*').split(',').map(u => u.trim().replace(/\/$/, '')).filter(Boolean);
const liberarTudo = lista.length === 0 || lista.includes('*');
const virarRegex = padrao => new RegExp('^' + padrao.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
const permitidas = lista.map(virarRegex);

app.use(cors({
  origin: (origem, cb) => {
    if (!origem || liberarTudo || permitidas.some(r => r.test(origem))) return cb(null, true);
    return cb(null, false);
  }
}));
app.use(express.json({ limit: '8mb' }));

app.get('/', (req, res) => res.json({ ok: true, servico: 'Atelier Michielin API' }));

app.use('/login', require('./routes/login'));
app.use('/usuarios', require('./routes/usuarios'));
app.use('/categorias', require('./routes/categorias'));
app.use('/produtos', require('./routes/produtos'));
app.use('/estoque', require('./routes/estoque'));
app.use('/pedidos', require('./routes/pedidos'));
app.use('/entregas', require('./routes/entregas'));
app.use('/relatorios', require('./routes/relatorios'));

app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ erro: 'Imagem muito grande.' });
  console.error(err);
  res.status(500).json({ erro: 'Erro interno no servidor.' });
});

const PORT = process.env.PORT || 3000;

// Garante que o admin das variáveis ADMIN_EMAIL / ADMIN_SENHA exista e consiga entrar.
// (Antes, o admin só era criado se NÃO existisse nenhum admin; se o banco já tinha outro,
//  ou se a senha mudasse nas variáveis, o login do administrador falhava.)
async function garantirAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim();
  const senha = process.env.ADMIN_SENHA || '';
  if (!email || !senha) {
    console.warn('ADMIN_EMAIL / ADMIN_SENHA não definidos: nenhum admin foi criado ou atualizado.');
    return;
  }
  const senhaHash = await bcrypt.hash(senha, 10);
  const existente = await Usuario.findOne({ where: { email } });

  if (existente) {
    await existente.update({ senhaHash, tipo: 'admin' });
    console.log(`Admin atualizado: ${email}`);
  } else {
    await Usuario.create({
      nome: process.env.ADMIN_NOME || 'Administrador',
      email,
      senhaHash,
      cpf: (process.env.ADMIN_CPF || '52998224725').replace(/\D/g, ''),
      cep: '01001000',
      tipo: 'admin'
    });
    console.log(`Admin criado: ${email}`);
  }
}

async function iniciar() {
  try {
    if (!process.env.JWT_SECRET) throw new Error('Defina JWT_SECRET no .env / Variables.');

    await sequelize.authenticate();
    console.log('Conectado ao banco de dados.');
    await sequelize.sync();
    console.log('Tabelas sincronizadas.');

    await garantirAdmin();

    const novos = await garantirSeed();
    if (novos) console.log(`${novos} produtos de exemplo inseridos.`);

    app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
  } catch (err) {
    console.error('Erro ao iniciar o servidor:', err);
    process.exit(1);
  }
}

iniciar();
