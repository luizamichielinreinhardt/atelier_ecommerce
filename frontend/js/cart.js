const CART_KEY = 'carrinho_atelier';

const FAIXAS_DESCONTO = [
  { minimoPecas: 10, percentual: 15 },
  { minimoPecas: 5, percentual: 10 },
  { minimoPecas: 3, percentual: 5 }
];

function getCart() {
  try {
    const dados = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(dados) ? dados : [];
  } catch { return []; }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  atualizarContadorCarrinho();
}

function atualizarContadorCarrinho() {
  const el = document.getElementById('cartCount');
  if (el) el.textContent = getCart().reduce((s, i) => s + i.qtde, 0);
}

function adicionarAoCarrinho(card, qtde) {
  const { codProd, nome, preco, estoque } = card.dataset;
  const disponivel = Number(estoque);

  if (disponivel <= 0) {
    alert(`"${nome}" está esgotado e não pode ser adicionado ao carrinho.`);
    return false;
  }

  const cart = getCart();
  const item = cart.find(i => i.codProd === codProd);
  const jaNoCarrinho = item ? item.qtde : 0;

  if (jaNoCarrinho + qtde > disponivel) {
    alert(`Só há ${disponivel} unidade(s) de "${nome}" em estoque` + (jaNoCarrinho ? ` (você já tem ${jaNoCarrinho} no carrinho).` : '.'));
    return false;
  }

  if (item) {
    item.qtde += qtde;
    item.estoque = disponivel;
  } else {
    cart.push({ codProd, nome, preco: Number(preco), qtde, estoque: disponivel });
  }
  saveCart(cart);
  return true;
}

function removerDoCarrinho(codProd) {
  saveCart(getCart().filter(i => i.codProd !== codProd));
}

function esvaziarCarrinho() {
  saveCart([]);
}

function totalPecas(cart) { return cart.reduce((s, i) => s + i.qtde, 0); }
function subtotalCarrinho(cart) { return cart.reduce((s, i) => s + i.preco * i.qtde, 0); }

function percentualDesconto(pecas) {
  const faixa = FAIXAS_DESCONTO.find(f => pecas >= f.minimoPecas);
  return faixa ? faixa.percentual : 0;
}

function proximaFaixa(pecas) {
  return [...FAIXAS_DESCONTO].reverse().find(f => pecas < f.minimoPecas) || null;
}
