const express = require('express');
const sequelize = require('../config/db');
const { Pedido, ItemPedido, Produto, Estoque, Entrega, Usuario } = require('../models');
const { autenticar, somenteAdmin } = require('../middleware/auth');
const { calcularPercentualDesconto } = require('../utils/desconto');

const router = express.Router();

router.use(autenticar);

const incluirTudo = [
  { model: ItemPedido, as: 'itens', include: [Produto] },
  { model: Entrega },
  { model: Usuario, attributes: ['id', 'nome', 'email'] }
];

const hojeISO = () => new Date().toISOString().slice(0, 10);

router.post('/', async (req, res) => {
  const { itens, dataEntregaDesejada } = req.body;

  if (!Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({ erro: 'O pedido precisa ter ao menos um item.' });
  }

  if (dataEntregaDesejada) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataEntregaDesejada)) return res.status(400).json({ erro: 'Data de entrega inválida (use AAAA-MM-DD).' });
    if (dataEntregaDesejada < hojeISO()) return res.status(400).json({ erro: 'A data de entrega não pode estar no passado.' });
  }

  const somados = new Map();
  for (const item of itens) {
    const quantidade = Number(item.quantidade);
    if (!Number.isInteger(quantidade) || quantidade < 1) return res.status(400).json({ erro: 'Quantidade inválida em um dos itens.' });
    const id = Number(item.produtoId);
    somados.set(id, (somados.get(id) || 0) + quantidade);
  }

  const t = await sequelize.transaction();
  try {
    let subtotal = 0;
    let totalPecas = 0;
    const linhas = [];

    for (const [produtoId, quantidade] of somados) {
      const produto = await Produto.findByPk(produtoId, { transaction: t });
      if (!produto) throw { status: 404, erro: `Produto ${produtoId} não encontrado.` };

      const estoque = await Estoque.findOne({ where: { produtoId }, transaction: t, lock: t.LOCK.UPDATE });
      const disponivel = estoque ? estoque.quantidade : 0;
      if (disponivel <= 0) throw { status: 409, erro: `"${produto.titulo}" está sem estoque.` };
      if (disponivel < quantidade) throw { status: 409, erro: `Estoque insuficiente para "${produto.titulo}" (disponível: ${disponivel}).` };

      subtotal += Number(produto.preco) * quantidade;
      totalPecas += quantidade;
      linhas.push({ produto, estoque, quantidade });
    }

    const percentualDesconto = calcularPercentualDesconto(totalPecas);
    const total = Math.round(subtotal * (100 - percentualDesconto)) / 100;

    const pedido = await Pedido.create({
      usuarioId: req.usuario.id, subtotal, percentualDesconto, total,
      dataEntregaDesejada: dataEntregaDesejada || null
    }, { transaction: t });

    for (const l of linhas) {
      await ItemPedido.create({
        pedidoId: pedido.id, produtoId: l.produto.id, quantidade: l.quantidade, precoUnitario: l.produto.preco
      }, { transaction: t });
      await l.estoque.update({ quantidade: l.estoque.quantidade - l.quantidade }, { transaction: t });
    }

    await Entrega.create({
      pedidoId: pedido.id, status: 'AGUARDANDO', dataPrevista: dataEntregaDesejada || null
    }, { transaction: t });

    await t.commit();
    res.status(201).json(await Pedido.findByPk(pedido.id, { include: incluirTudo }));
  } catch (err) {
    await t.rollback();
    if (err.status) return res.status(err.status).json({ erro: err.erro });
    console.error(err);
    res.status(500).json({ erro: 'Erro ao processar o pedido.' });
  }
});

router.get('/meus-pedidos', async (req, res) => {
  res.json(await Pedido.findAll({
    where: { usuarioId: req.usuario.id }, include: incluirTudo, order: [['createdAt', 'DESC']]
  }));
});

router.get('/', somenteAdmin, async (req, res) => {
  res.json(await Pedido.findAll({ include: incluirTudo, order: [['createdAt', 'DESC']] }));
});

router.get('/:id', async (req, res) => {
  const pedido = await Pedido.findByPk(req.params.id, { include: incluirTudo });
  if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
  if (pedido.usuarioId !== req.usuario.id && req.usuario.tipo !== 'admin') {
    return res.status(403).json({ erro: 'Este pedido não é seu.' });
  }
  res.json(pedido);
});

async function devolverEstoque(pedidoId, t) {
  const itens = await ItemPedido.findAll({ where: { pedidoId }, transaction: t });
  for (const item of itens) {
    const estoque = await Estoque.findOne({ where: { produtoId: item.produtoId }, transaction: t });
    if (estoque) await estoque.update({ quantidade: estoque.quantidade + item.quantidade }, { transaction: t });
  }
}

async function atualizar(req, res) {
  const pedido = await Pedido.findByPk(req.params.id);
  if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

  const { status, dataEntregaDesejada } = req.body;
  if (req.method === 'PUT' && !status) return res.status(400).json({ erro: 'No PUT, "status" é obrigatório.' });
  if (status === undefined && dataEntregaDesejada === undefined) return res.status(400).json({ erro: 'Nada para atualizar.' });
  if (status && !['CRIADO', 'CANCELADO'].includes(status)) return res.status(400).json({ erro: 'Status deve ser CRIADO ou CANCELADO.' });
  if (dataEntregaDesejada && !/^\d{4}-\d{2}-\d{2}$/.test(dataEntregaDesejada)) return res.status(400).json({ erro: 'Data inválida (use AAAA-MM-DD).' });

  const t = await sequelize.transaction();
  try {
    if (status === 'CANCELADO' && pedido.status !== 'CANCELADO') await devolverEstoque(pedido.id, t);
    if (status === 'CRIADO' && pedido.status === 'CANCELADO') {
      throw { status: 409, erro: 'Pedido cancelado não pode ser reaberto. Peça ao cliente um novo pedido.' };
    }

    const dados = {};
    if (status) dados.status = status;
    if (dataEntregaDesejada !== undefined) dados.dataEntregaDesejada = dataEntregaDesejada || null;
    await pedido.update(dados, { transaction: t });

    if (dataEntregaDesejada !== undefined) {
      await Entrega.update({ dataPrevista: dataEntregaDesejada || null }, { where: { pedidoId: pedido.id }, transaction: t });
    }
    await t.commit();
    res.json(await Pedido.findByPk(pedido.id, { include: incluirTudo }));
  } catch (err) {
    await t.rollback();
    if (err.status) return res.status(err.status).json({ erro: err.erro });
    throw err;
  }
}
router.put('/:id', somenteAdmin, atualizar);
router.patch('/:id', somenteAdmin, atualizar);

router.delete('/:id', somenteAdmin, async (req, res) => {
  const pedido = await Pedido.findByPk(req.params.id);
  if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

  const t = await sequelize.transaction();
  try {
    if (pedido.status === 'CRIADO') await devolverEstoque(pedido.id, t);
    await ItemPedido.destroy({ where: { pedidoId: pedido.id }, transaction: t });
    await Entrega.destroy({ where: { pedidoId: pedido.id }, transaction: t });
    await pedido.destroy({ transaction: t });
    await t.commit();
    res.json({ ok: true });
  } catch (err) {
    await t.rollback();
    throw err;
  }
});

module.exports = router;
