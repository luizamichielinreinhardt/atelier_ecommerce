const Usuario = require('./Usuario');
const Categoria = require('./Categoria');
const Produto = require('./Produto');
const Estoque = require('./Estoque');
const Pedido = require('./Pedido');
const ItemPedido = require('./ItemPedido');
const Entrega = require('./Entrega');

Categoria.hasMany(Produto, { foreignKey: 'categoriaId' });
Produto.belongsTo(Categoria, { foreignKey: 'categoriaId', as: 'Categoria' });

Produto.hasOne(Estoque, { foreignKey: 'produtoId' });
Estoque.belongsTo(Produto, { foreignKey: 'produtoId' });

Usuario.hasMany(Pedido, { foreignKey: 'usuarioId' });
Pedido.belongsTo(Usuario, { foreignKey: 'usuarioId' });

Pedido.hasMany(ItemPedido, { foreignKey: 'pedidoId', as: 'itens' });
ItemPedido.belongsTo(Pedido, { foreignKey: 'pedidoId' });

Produto.hasMany(ItemPedido, { foreignKey: 'produtoId' });
ItemPedido.belongsTo(Produto, { foreignKey: 'produtoId' });

Pedido.hasOne(Entrega, { foreignKey: 'pedidoId' });
Entrega.belongsTo(Pedido, { foreignKey: 'pedidoId' });

module.exports = { Usuario, Categoria, Produto, Estoque, Pedido, ItemPedido, Entrega };
