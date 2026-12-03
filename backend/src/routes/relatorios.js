const express = require('express');
const { ItemPedido, Produto, Categoria, Estoque, Pedido } = require('../models');
const { autenticar, somenteAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(autenticar, somenteAdmin);

router.get('/vendas', async (req, res) => {
  const itens = await ItemPedido.findAll({
    include: [
      { model: Pedido, where: { status: 'CRIADO' }, attributes: [] },
      { model: Produto, include: [{ model: Categoria, as: 'Categoria' }] }
    ]
  });

  const porCategoria = {};
  for (const item of itens) {
    const nome = item.Produto?.Categoria?.nome || 'Sem categoria';
    porCategoria[nome] = (porCategoria[nome] || 0) + Number(item.precoUnitario) * item.quantidade;
  }
  res.json(Object.entries(porCategoria).map(([categoria, total]) => ({ categoria, total: Math.round(total * 100) / 100 })));
});

router.get('/estoque', async (req, res) => {
  const estoques = await Estoque.findAll({ include: [Produto], order: [['id', 'ASC']] });
  res.json(estoques.map(e => ({ produto: e.Produto?.titulo || `Produto ${e.produtoId}`, quantidade: e.quantidade })));
});

module.exports = router;
