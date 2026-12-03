const express = require('express');
const { Op } = require('sequelize');
const { Produto, Categoria, Estoque, ItemPedido } = require('../models');
const { autenticar, somenteAdmin } = require('../middleware/auth');

const router = express.Router();

const includePadrao = [{ model: Categoria, as: 'Categoria' }, { model: Estoque }];

function validarPreco(preco) {
  const n = Number(preco);
  return preco !== '' && preco !== null && preco !== undefined && Number.isFinite(n) && n >= 0;
}

router.get('/', async (req, res) => {
  const { nome, categoria, tipo } = req.query;
  const where = {};
  if (nome) where.titulo = { [Op.like]: `%${nome}%` };
  if (tipo) where.tipo = tipo;

  const include = [
    { model: Categoria, as: 'Categoria', ...(categoria ? { where: { nome: categoria } } : {}) },
    { model: Estoque }
  ];
  res.json(await Produto.findAll({ where, include, order: [['id', 'ASC']] }));
});

router.get('/buscar', async (req, res) => {
  const { nome, codigo } = req.query;
  if (!codigo && !nome) return res.status(400).json({ erro: 'Informe "nome" ou "codigo" para buscar.' });

  const where = {};
  if (codigo) where.id = codigo;
  if (nome) where.titulo = { [Op.like]: `%${nome}%` };
  res.json(await Produto.findAll({ where, include: includePadrao }));
});

router.get('/:id', async (req, res) => {
  const produto = await Produto.findByPk(req.params.id, { include: includePadrao });
  if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });
  res.json(produto);
});

router.post('/', autenticar, somenteAdmin, async (req, res) => {
  const { titulo, descricao, preco, imagem, tipo, categoriaId, quantidadeEstoque } = req.body;

  if (!titulo || !imagem || !categoriaId) {
    return res.status(400).json({ erro: 'Título, imagem e categoria são obrigatórios.' });
  }
  if (!validarPreco(preco)) return res.status(400).json({ erro: 'Informe um preço válido.' });
  if (tipo && !['roupa', 'molde'].includes(tipo)) return res.status(400).json({ erro: 'Tipo deve ser "roupa" ou "molde".' });

  if (!(await Categoria.findByPk(categoriaId))) return res.status(404).json({ erro: 'Categoria informada não existe.' });
  if (await Produto.findOne({ where: { titulo } })) return res.status(409).json({ erro: 'Já existe um produto com esse título.' });

  const produto = await Produto.create({
    titulo, descricao: descricao || null, preco, imagem, tipo: tipo || 'roupa', categoriaId
  });
  await Estoque.create({ produtoId: produto.id, quantidade: Math.max(0, Number(quantidadeEstoque) || 0) });

  res.status(201).json(await Produto.findByPk(produto.id, { include: includePadrao }));
});

router.put('/:id', autenticar, somenteAdmin, async (req, res) => {
  const produto = await Produto.findByPk(req.params.id);
  if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });

  const { titulo, descricao, preco, imagem, tipo, categoriaId } = req.body;
  if (!titulo || !imagem || !categoriaId) return res.status(400).json({ erro: 'Título, imagem e categoria são obrigatórios.' });
  if (!validarPreco(preco)) return res.status(400).json({ erro: 'Informe um preço válido.' });
  if (tipo && !['roupa', 'molde'].includes(tipo)) return res.status(400).json({ erro: 'Tipo deve ser "roupa" ou "molde".' });
  if (!(await Categoria.findByPk(categoriaId))) return res.status(404).json({ erro: 'Categoria informada não existe.' });

  const duplicado = await Produto.findOne({ where: { titulo, id: { [Op.ne]: produto.id } } });
  if (duplicado) return res.status(409).json({ erro: 'Já existe outro produto com esse título.' });

  await produto.update({ titulo, descricao: descricao || null, preco, imagem, tipo: tipo || 'roupa', categoriaId });
  res.json(await Produto.findByPk(produto.id, { include: includePadrao }));
});

router.patch('/:id', autenticar, somenteAdmin, async (req, res) => {
  const produto = await Produto.findByPk(req.params.id);
  if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });

  const dados = {};
  for (const campo of ['titulo', 'descricao', 'preco', 'imagem', 'tipo', 'categoriaId']) {
    if (req.body[campo] !== undefined) dados[campo] = req.body[campo];
  }
  if (Object.keys(dados).length === 0) return res.status(400).json({ erro: 'Nenhum campo válido para atualizar.' });

  if (dados.preco !== undefined && !validarPreco(dados.preco)) return res.status(400).json({ erro: 'Informe um preço válido.' });
  if (dados.tipo && !['roupa', 'molde'].includes(dados.tipo)) return res.status(400).json({ erro: 'Tipo deve ser "roupa" ou "molde".' });
  if (dados.categoriaId && !(await Categoria.findByPk(dados.categoriaId))) {
    return res.status(404).json({ erro: 'Categoria informada não existe.' });
  }
  if (dados.titulo) {
    const duplicado = await Produto.findOne({ where: { titulo: dados.titulo, id: { [Op.ne]: produto.id } } });
    if (duplicado) return res.status(409).json({ erro: 'Já existe outro produto com esse título.' });
  }

  await produto.update(dados);
  res.json(await Produto.findByPk(produto.id, { include: includePadrao }));
});

router.delete('/:id', autenticar, somenteAdmin, async (req, res) => {
  const produto = await Produto.findByPk(req.params.id);
  if (!produto) return res.status(404).json({ erro: 'Produto não encontrado.' });

  if (await ItemPedido.count({ where: { produtoId: produto.id } })) {
    return res.status(409).json({ erro: 'Este produto já foi vendido e não pode ser apagado (zere o estoque para tirá-lo de venda).' });
  }
  await Estoque.destroy({ where: { produtoId: produto.id } });
  await produto.destroy();
  res.json({ ok: true });
});

module.exports = router;
