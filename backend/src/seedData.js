const { Categoria, Produto, Estoque } = require('./models');

const categoriasSeed = ['Figurinos', 'Fantasias', 'Peças Autorais', 'Crochê', 'Moldes'];

const produtosSeed = [
  { titulo: 'Fantasia da Jasmine', categoria: 'Fantasias', tipo: 'roupa', preco: 380, estoque: 1, imagem: 'image/jasmine.jpg',
    descricao: 'Fantasia completa inspirada na personagem, tecido leve com detalhes bordados à mão.' },
  { titulo: 'Fantasia de Gênio', categoria: 'Fantasias', tipo: 'roupa', preco: 350, estoque: 1, imagem: 'image/genio.jpg',
    descricao: 'Conjunto de fantasia com colete e calça pantalona, acabamento em veludo.' },
  { titulo: 'Figurino de Teatro — Modelo 1', categoria: 'Figurinos', tipo: 'roupa', preco: 420, estoque: 1, imagem: 'image/mostra1.jpg',
    descricao: 'Figurino de cena confeccionado sob medida, ideal para montagens teatrais.' },
  { titulo: 'Figurino de Teatro — Modelo 2', categoria: 'Figurinos', tipo: 'roupa', preco: 450, estoque: 1, imagem: 'image/mostra2.jpg',
    descricao: 'Vestido de cena com forro reforçado, pensado para múltiplas apresentações.' },
  { titulo: 'Figurino de Teatro — Modelo 3', categoria: 'Figurinos', tipo: 'roupa', preco: 460, estoque: 0, imagem: 'image/mostra3.jpg',
    descricao: 'Vestido de gala para cena, com saia ampla e acabamento em cetim.' },
  { titulo: 'Figurino das Dynamos (musical)', categoria: 'Figurinos', tipo: 'roupa', preco: 480, estoque: 1, imagem: 'image/ma3.jpg',
    descricao: 'Réplica de figurino de musical, com brilho e caimento próprios para palco.' },
  { titulo: 'Peça Exclusiva Autoral', categoria: 'Peças Autorais', tipo: 'roupa', preco: 320, estoque: 1, imagem: 'image/ma5.jpg',
    descricao: 'Criação exclusiva do atelier, peça única com identidade visual própria.' },
  { titulo: 'Molde — Vestido de Festa', categoria: 'Moldes', tipo: 'molde', preco: 45, estoque: 50, imagem: 'image/ma4.jpg',
    descricao: 'Molde em tamanho único com instruções de ajuste, do P ao GG.' },
  { titulo: 'Molde — Fantasia Infantil', categoria: 'Moldes', tipo: 'molde', preco: 35, estoque: 50, imagem: 'image/ma6.jpg',
    descricao: 'Molde de fantasia para crianças, com riscos numerados e passo a passo.' },
  { titulo: 'Molde — Figurino Teatral Base', categoria: 'Moldes', tipo: 'molde', preco: 55, estoque: 50, imagem: 'image/ma7.jpg',
    descricao: 'Base de figurino teatral adaptável, usada em produções do atelier.' }
];


// Garante as categorias e, se o banco ainda não tem produtos, insere os de exemplo.
async function garantirSeed() {
  const porNome = {};
  for (const nome of categoriasSeed) {
    const [categoria] = await Categoria.findOrCreate({ where: { nome } });
    porNome[nome] = categoria;
  }
  if ((await Produto.count()) === 0) {
    for (const p of produtosSeed) {
      const produto = await Produto.create({
        titulo: p.titulo, descricao: p.descricao, preco: p.preco, imagem: p.imagem,
        tipo: p.tipo, categoriaId: porNome[p.categoria].id
      });
      await Estoque.create({ produtoId: produto.id, quantidade: p.estoque });
    }
    return produtosSeed.length;
  }
  return 0;
}

module.exports = { garantirSeed };
