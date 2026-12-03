let filtroCategoria = 'todos';
let termoBusca = '';
let timerBusca;

function cardHTML(p) {
  const estoque = p.Estoque ? p.Estoque.quantidade : 0;
  const esgotado = estoque <= 0;
  return `
    <article class="product-card ${esgotado ? 'sold-out' : ''}"
             data-cod-prod="${esc(p.id)}"
             data-nome="${esc(p.titulo)}"
             data-preco="${esc(p.preco)}"
             data-estoque="${esc(estoque)}">
      <div class="product-photo"><img src="${esc(imgSrc(p.imagem))}" alt="${esc(p.titulo)}" loading="lazy"></div>
      <div class="product-info">
        <div class="product-cat">${esc(p.Categoria ? p.Categoria.nome : '')}</div>
        <div class="product-title">${esc(p.titulo)}</div>
        ${p.descricao ? `<div class="product-desc">${esc(p.descricao)}</div>` : ''}
        <div class="product-price">${formatBRL(p.preco)}</div>
        <div class="stock-note ${esgotado ? 'zero' : ''}">${esgotado ? 'Esgotado' : (estoque <= 3 ? `Restam ${estoque}` : 'Em estoque')}</div>
        <div class="product-buy">
          <input class="qty-input" type="number" min="1" value="1" aria-label="Quantidade">
          <button class="add-cart-btn" type="button">${esgotado ? 'Esgotado' : 'Adicionar'}</button>
        </div>
      </div>
    </article>`;
}

async function carregarProdutos() {
  const grid = document.getElementById('shopGrid');
  const qs = new URLSearchParams();
  if (termoBusca) qs.set('nome', termoBusca);
  if (filtroCategoria !== 'todos') qs.set('categoria', filtroCategoria);

  try {
    const produtos = await api('GET', '/produtos' + (qs.toString() ? '?' + qs : ''));
    if (produtos.length === 0) {
      grid.innerHTML = '<p class="loading-msg">Nenhuma peça encontrada.</p>';
      return produtos;
    }
    grid.innerHTML = produtos.map(cardHTML).join('');
    return produtos;
  } catch (err) {
    grid.innerHTML = `<p class="loading-msg">${esc(err.message)}</p>`;
    return [];
  }
}

async function montarAbas() {
  try {
    const todos = await api('GET', '/produtos');
    const nomes = [...new Set(todos.map(p => p.Categoria && p.Categoria.nome).filter(Boolean))];
    document.getElementById('categoryTabs').innerHTML =
      '<button class="tab-btn active" data-cat="todos">Todos</button>' +
      nomes.map(n => `<button class="tab-btn" data-cat="${esc(n)}">${esc(n)}</button>`).join('');
  } catch {  }
}

function enviarWhatsApp() {
  const nome = document.getElementById('contactNome').value.trim();
  const contato = document.getElementById('contactContato').value.trim();
  const tipo = document.getElementById('contactTipo').value;
  const msg = document.getElementById('contactMsg').value.trim();

  if (!nome || !contato || !msg) {
    alert('Por favor, preencha nome, contato e descrição do projeto.');
    return;
  }
  const texto = `Olá Atelier Michielin! 👋\n\nNova mensagem pelo site:\n\n👤 *Nome:* ${nome}\n📱 *Contato:* ${contato}\n🎭 *Tipo de projeto:* ${tipo}\n\n💬 *Mensagem:*\n${msg}`;
  window.open(`https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}`, '_blank');

  document.getElementById('contactModal').classList.remove('open');
  ['contactNome', 'contactContato', 'contactMsg'].forEach(id => { document.getElementById(id).value = ''; });
}

async function init() {
  renderLayout('home');
  iniciarReveal();

  await montarAbas();
  await carregarProdutos();

  document.getElementById('categoryTabs').addEventListener('click', e => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    document.querySelectorAll('#categoryTabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filtroCategoria = btn.dataset.cat;
    carregarProdutos();
  });

  document.getElementById('busca').addEventListener('input', e => {
    clearTimeout(timerBusca);
    timerBusca = setTimeout(() => { termoBusca = e.target.value.trim(); carregarProdutos(); }, 300);
  });

  document.getElementById('shopGrid').addEventListener('click', e => {
    const btn = e.target.closest('.add-cart-btn');
    if (!btn) return;
    const card = btn.closest('.product-card');
    const qtde = parseInt(card.querySelector('.qty-input').value, 10);
    if (!Number.isInteger(qtde) || qtde < 1) { alert('Informe uma quantidade válida.'); return; }

    if (adicionarAoCarrinho(card, qtde)) {
      toast(`${qtde}× ${card.dataset.nome} no carrinho`);
      card.querySelector('.qty-input').value = 1;
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
