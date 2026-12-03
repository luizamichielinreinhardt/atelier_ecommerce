const express = require('express');
const { Entrega, Pedido, Usuario } = require('../models');
const { autenticar, somenteAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(autenticar, somenteAdmin);

const STATUS = ['AGUARDANDO', 'EM_TRANSITO', 'ENTREGUE'];
const incluir = [{ model: Pedido, include: [{ model: Usuario, attributes: ['id', 'nome'] }] }];

router.get('/', async (req, res) => {
  const where = req.query.status ? { status: req.query.status } : {};
  res.json(await Entrega.findAll({ where, include: incluir, order: [['id', 'DESC']] }));
});

router.get('/:id', async (req, res) => {
  const entrega = await Entrega.findByPk(req.params.id, { include: incluir });
  if (!entrega) return res.status(404).json({ erro: 'Entrega não encontrada.' });
  res.json(entrega);
});

async function atualizar(req, res) {
  const entrega = await Entrega.findByPk(req.params.id);
  if (!entrega) return res.status(404).json({ erro: 'Entrega não encontrada.' });

  const { status, dataPrevista, dataRealizada, observacoes } = req.body;
  if (req.method === 'PUT' && !status) return res.status(400).json({ erro: 'No PUT, "status" é obrigatório.' });
  if (status && !STATUS.includes(status)) return res.status(400).json({ erro: `Status deve ser: ${STATUS.join(', ')}.` });

  const dados = {};
  if (status) dados.status = status;
  if (dataPrevista !== undefined) dados.dataPrevista = dataPrevista || null;
  if (dataRealizada !== undefined) dados.dataRealizada = dataRealizada || null;
  if (observacoes !== undefined) dados.observacoes = observacoes || null;
  if (Object.keys(dados).length === 0) return res.status(400).json({ erro: 'Nada para atualizar.' });

  if (status === 'ENTREGUE' && !dados.dataRealizada && !entrega.dataRealizada) {
    dados.dataRealizada = new Date().toISOString().slice(0, 10);
  }
  await entrega.update(dados);
  res.json(await Entrega.findByPk(entrega.id, { include: incluir }));
}
router.put('/:id', atualizar);
router.patch('/:id', atualizar);

module.exports = router;
