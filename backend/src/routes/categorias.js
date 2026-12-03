const express = require('express');
const { Op } = require('sequelize');
const { Categoria, Produto } = require('../models');
const { autenticar, somenteAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  const where = req.query.nome ? { nome: { [Op.like]: `%${req.query.nome}%` } } : {};
  res.json(await Categoria.findAll({ where, order: [['nome', 'ASC']] }));
});

router.get('/:id', async (req, res) => {
  const categoria = await Categoria.findByPk(req.params.id);
  if (!categoria) return res.status(404).json({ erro: 'Categoria não encontrada.' });
  res.json(categoria);
});

router.post('/', autenticar, somenteAdmin, async (req, res) => {
  const nome = (req.body.nome || '').trim();
  if (!nome) return res.status(400).json({ erro: 'Nome é obrigatório.' });
  if (await Categoria.findOne({ where: { nome } })) return res.status(409).json({ erro: 'Essa categoria já existe.' });
  res.status(201).json(await Categoria.create({ nome }));
});

async function atualizar(req, res) {
  const categoria = await Categoria.findByPk(req.params.id);
  if (!categoria) return res.status(404).json({ erro: 'Categoria não encontrada.' });

  const nome = (req.body.nome || '').trim();
  if (!nome) return res.status(400).json({ erro: 'Nome é obrigatório.' });

  const outra = await Categoria.findOne({ where: { nome, id: { [Op.ne]: categoria.id } } });
  if (outra) return res.status(409).json({ erro: 'Já existe outra categoria com esse nome.' });

  await categoria.update({ nome });
  res.json(categoria);
}
router.put('/:id', autenticar, somenteAdmin, atualizar);
router.patch('/:id', autenticar, somenteAdmin, atualizar);

router.delete('/:id', autenticar, somenteAdmin, async (req, res) => {
  const categoria = await Categoria.findByPk(req.params.id);
  if (!categoria) return res.status(404).json({ erro: 'Categoria não encontrada.' });
  if (await Produto.count({ where: { categoriaId: categoria.id } })) {
    return res.status(409).json({ erro: 'Há produtos nesta categoria. Mova ou apague-os primeiro.' });
  }
  await categoria.destroy();
  res.json({ ok: true });
});

module.exports = router;
