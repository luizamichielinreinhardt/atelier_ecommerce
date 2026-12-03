const express = require('express');
const { Estoque, Produto } = require('../models');
const { autenticar, somenteAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(autenticar, somenteAdmin);

router.get('/', async (req, res) => {
  res.json(await Estoque.findAll({ include: [Produto], order: [['id', 'ASC']] }));
});

router.get('/:id', async (req, res) => {
  const estoque = await Estoque.findByPk(req.params.id, { include: [Produto] });
  if (!estoque) return res.status(404).json({ erro: 'Registro de estoque não encontrado.' });
  res.json(estoque);
});

router.post('/', async (req, res) => {
  const { produtoId, quantidade } = req.body;
  if (!produtoId || quantidade === undefined) return res.status(400).json({ erro: 'produtoId e quantidade são obrigatórios.' });
  if (!Number.isInteger(Number(quantidade)) || Number(quantidade) < 0) return res.status(400).json({ erro: 'Quantidade inválida.' });

  if (!(await Produto.findByPk(produtoId))) return res.status(404).json({ erro: 'Produto não encontrado.' });
  if (await Estoque.findOne({ where: { produtoId } })) {
    return res.status(409).json({ erro: 'Esse produto já tem estoque cadastrado. Use PUT/PATCH para atualizar.' });
  }
  res.status(201).json(await Estoque.create({ produtoId, quantidade: Number(quantidade) }));
});

async function movimentar(req, res) {
  const estoque = await Estoque.findByPk(req.params.id);
  if (!estoque) return res.status(404).json({ erro: 'Registro de estoque não encontrado.' });

  const { quantidade, ajuste } = req.body;
  let nova;
  if (req.method === 'PATCH' && ajuste !== undefined) nova = estoque.quantidade + Number(ajuste);
  else if (quantidade !== undefined) nova = Number(quantidade);
  else return res.status(400).json({ erro: 'Informe "quantidade"' + (req.method === 'PATCH' ? ' ou "ajuste".' : '.') });

  if (!Number.isInteger(nova)) return res.status(400).json({ erro: 'Quantidade inválida.' });
  if (nova < 0) return res.status(400).json({ erro: 'O estoque não pode ficar negativo.' });

  await estoque.update({ quantidade: nova });
  res.json(estoque);
}
router.put('/:id', movimentar);
router.patch('/:id', movimentar);

router.delete('/:id', async (req, res) => {
  const estoque = await Estoque.findByPk(req.params.id);
  if (!estoque) return res.status(404).json({ erro: 'Registro de estoque não encontrado.' });
  await estoque.destroy();
  res.json({ ok: true });
});

module.exports = router;
