const express = require('express');
const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const { Usuario, Pedido } = require('../models');
const { autenticar, somenteAdmin } = require('../middleware/auth');
const validarCpf = require('../utils/validarCpf');

const router = express.Router();

const semSenha = { attributes: { exclude: ['senhaHash'] } };
const emailValido = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function donoOuAdmin(req, res, next) {
  if (req.usuario.id !== Number(req.params.id) && req.usuario.tipo !== 'admin') {
    return res.status(403).json({ erro: 'Você só pode alterar o seu próprio cadastro.' });
  }
  next();
}

router.post('/', async (req, res) => {
  const { nome, email, senha, cpf, telefone, cep, rua, bairro, cidade, uf, numero, complemento } = req.body;

  if (!nome || !email || !senha || !cpf || !cep) {
    return res.status(400).json({ erro: 'Nome, email, senha, CPF e CEP são obrigatórios.' });
  }
  if (!emailValido(email)) return res.status(400).json({ erro: 'Email inválido.' });
  if (String(senha).length < 6) return res.status(400).json({ erro: 'A senha precisa ter ao menos 6 caracteres.' });

  const cpfLimpo = String(cpf).replace(/\D/g, '');
  if (!validarCpf(cpfLimpo)) return res.status(400).json({ erro: 'CPF inválido.' });

  if (await Usuario.findOne({ where: { email } })) return res.status(409).json({ erro: 'Este email já está cadastrado.' });
  if (await Usuario.findOne({ where: { cpf: cpfLimpo } })) return res.status(409).json({ erro: 'Este CPF já está cadastrado.' });

  const usuario = await Usuario.create({
    nome, email, senhaHash: await bcrypt.hash(String(senha), 10), cpf: cpfLimpo,
    telefone: telefone || null, cep: String(cep).replace(/\D/g, ''),
    rua: rua || null, bairro: bairro || null, cidade: cidade || null, uf: uf || null,
    numero: numero || null, complemento: complemento || null, tipo: 'cliente'
  });

  res.status(201).json({ id: usuario.id, nome: usuario.nome, email: usuario.email, tipo: usuario.tipo });
});

router.get('/perfil', autenticar, async (req, res) => {
  const usuario = await Usuario.findByPk(req.usuario.id, semSenha);
  if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });
  res.json(usuario);
});

router.get('/', autenticar, somenteAdmin, async (req, res) => {
  const where = req.query.nome ? { nome: { [Op.like]: `%${req.query.nome}%` } } : {};
  res.json(await Usuario.findAll({ where, ...semSenha, order: [['nome', 'ASC']] }));
});

router.get('/:id', autenticar, donoOuAdmin, async (req, res) => {
  const usuario = await Usuario.findByPk(req.params.id, semSenha);
  if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });
  res.json(usuario);
});

router.put('/:id', autenticar, donoOuAdmin, async (req, res) => {
  const usuario = await Usuario.findByPk(req.params.id);
  if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });

  const { nome, telefone, cep, rua, bairro, cidade, uf, numero, complemento } = req.body;
  if (!nome || !cep) return res.status(400).json({ erro: 'Nome e CEP são obrigatórios.' });

  await usuario.update({
    nome, telefone: telefone || null, cep: String(cep).replace(/\D/g, ''),
    rua: rua || null, bairro: bairro || null, cidade: cidade || null, uf: uf || null,
    numero: numero || null, complemento: complemento || null
  });
  res.json(await Usuario.findByPk(usuario.id, semSenha));
});

router.patch('/:id', autenticar, donoOuAdmin, async (req, res) => {
  const usuario = await Usuario.findByPk(req.params.id);
  if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });

  const permitidos = ['nome', 'telefone', 'cep', 'rua', 'bairro', 'cidade', 'uf', 'numero', 'complemento'];
  const dados = {};
  for (const campo of permitidos) if (req.body[campo] !== undefined) dados[campo] = req.body[campo];

  if (req.body.senha) {
    if (String(req.body.senha).length < 6) return res.status(400).json({ erro: 'A senha precisa ter ao menos 6 caracteres.' });
    dados.senhaHash = await bcrypt.hash(String(req.body.senha), 10);
  }
  if (Object.keys(dados).length === 0) return res.status(400).json({ erro: 'Nenhum campo válido para atualizar.' });

  await usuario.update(dados);
  res.json(await Usuario.findByPk(usuario.id, semSenha));
});

router.delete('/:id', autenticar, donoOuAdmin, async (req, res) => {
  const usuario = await Usuario.findByPk(req.params.id);
  if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado.' });

  if (await Pedido.count({ where: { usuarioId: usuario.id } })) {
    return res.status(409).json({ erro: 'Este usuário possui pedidos e não pode ser apagado.' });
  }
  await usuario.destroy();
  res.json({ ok: true });
});

module.exports = router;
