const ABAS = ['produtos', 'estoque', 'categorias', 'vendas', 'relatorios'];
const STATUS_ENTREGA = { AGUARDANDO: 'Aguardando', EM_TRANSITO: 'Em trânsito', ENTREGUE: 'Entregue' };

let categorias = [];
let produtos = [];
let editandoId = null;
let imagemAtual = '';
let graficos = {};

const el = id => document.getElementById(id);
const tabela = (cabecalho, linhas, vazio) => linhas.length
  ? `<table class="data-table"><thead><tr>${cabecalho.map(c => `<th${c.num ? ' class="num"' : ''}>${c.t}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table>`
  : `<div class="empty-state">${vazio}</div>`;

function abrirAba(nome) {
  if (!ABAS.includes(nome)) nome = 'produtos';
  document.querySelectorAll('#adminTabs .main-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.aba === nome));
  document.querySelectorAll('.tab-section').forEach(s => s.classList.toggle('active', s.id === 'sec-' + nome));
  if (location.hash !== '#' + nome) history.replaceState(null, '', '#' + nome);
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === 'admin.html#' + nome));
  ({ produtos: abaProdutos, estoque: abaEstoque, categorias: abaCategorias, vendas: abaVendas, relatorios: abaRelatorios })[nome]();
}

async function carregarBase() {
  [categorias, produtos] = await Promise.all([api('GET', '/categorias'), api('GET', '/produtos')]);
}

async function abaProdutos() {
  try { await carregarBase(); } catch (err) { setMsg('produtoMsg', err.message); return; }
  el('aCategoria').innerHTML = categorias.map(c => `<option value="${c.id}">${esc(c.nome)}</option>`).join('');
  if (editandoId) { const p = produtos.find(x => x.id === editandoId); if (p) el('aCategoria').value = p.categoriaId; }
  renderTabelaProdutos();
}

function renderTabelaProdutos() {
  const filtro = el('filtroProdutos').value.trim().toLowerCase();
  const lista = produtos.filter(p => p.titulo.toLowerCase().includes(filtro));
  el('tabelaProdutos').innerHTML = tabela(
    [{ t: 'Foto' }, { t: 'Título' }, { t: 'Categoria' }, { t: 'Tipo' }, { t: 'Preço', num: true }, { t: 'Estoque', num: true }, { t: 'Ações' }],
    lista.map(p => {
      const est = p.Estoque ? p.Estoque.quantidade : 0;
      return `<tr>
        <td><img class="thumb" src="${esc(imgSrc(p.imagem))}" alt=""></td>
        <td>${esc(p.titulo)}</td>
        <td>${esc(p.Categoria ? p.Categoria.nome : '—')}</td>
        <td>${p.tipo === 'molde' ? 'Molde' : 'Roupa'}</td>
        <td class="num">${formatBRL(p.preco)}</td>
        <td class="num">${est > 0 ? est : '<span class="badge esgotado">Esgotado</span>'}</td>
        <td><div class="cell-actions">
          <button class="btn small outline" data-acao="editar" data-id="${p.id}">Editar</button>
          <button class="btn small outline" data-acao="preco" data-id="${p.id}">Preço</button>
          <button class="btn small danger" data-acao="apagar" data-id="${p.id}">Apagar</button>
        </div></td></tr>`;
    }), 'Nenhum produto encontrado.');
}

function limparFormProduto() {
  editandoId = null; imagemAtual = '';
  ['aTitulo', 'aPreco', 'aDescricao'].forEach(id => { el(id).value = ''; });
  el('aEstoque').value = 1; el('aEstoque').disabled = false; el('aEstoqueHint').textContent = '';
  el('aTipo').value = 'roupa'; el('aFoto').value = '';
  el('aPreview').style.display = 'none';
  el('formProdutoTitulo').textContent = 'Novo produto';
  el('btnCancelarEdicao').style.display = 'none';
  setMsg('produtoMsg', '');
}

function editarProduto(id) {
  const p = produtos.find(x => x.id === id);
  if (!p) return;
  editandoId = id; imagemAtual = p.imagem;
  el('aTitulo').value = p.titulo; el('aCategoria').value = p.categoriaId; el('aTipo').value = p.tipo;
  el('aPreco').value = p.preco; el('aDescricao').value = p.descricao || '';
  el('aEstoque').value = p.Estoque ? p.Estoque.quantidade : 0; el('aEstoque').disabled = true;
  el('aEstoqueHint').textContent = 'Altere o estoque na aba Estoque.';
  el('aPreview').src = imgSrc(p.imagem); el('aPreview').style.display = 'block';
  el('formProdutoTitulo').textContent = `Editando: ${p.titulo}`;
  el('btnCancelarEdicao').style.display = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function salvarProduto() {
  const titulo = el('aTitulo').value.trim();
  const preco = el('aPreco').value;
  if (!titulo || !el('aCategoria').value) { setMsg('produtoMsg', 'Informe título e categoria.'); return; }
  if (preco === '' || Number(preco) < 0) { setMsg('produtoMsg', 'Informe um preço válido.'); return; }
  if (!imagemAtual) { setMsg('produtoMsg', 'Escolha uma foto para o produto.'); return; }

  const corpo = {
    titulo, descricao: el('aDescricao').value.trim(), preco: Number(preco), imagem: imagemAtual,
    tipo: el('aTipo').value, categoriaId: Number(el('aCategoria').value)
  };
  setMsg('produtoMsg', 'Salvando…', 'info');
  try {
    if (editandoId) await api('PUT', `/produtos/${editandoId}`, corpo);
    else await api('POST', '/produtos', { ...corpo, quantidadeEstoque: Number(el('aEstoque').value) || 0 });
    toast(editandoId ? 'Produto atualizado.' : 'Produto cadastrado.');
    limparFormProduto();
    await abaProdutos();
  } catch (err) { setMsg('produtoMsg', err.message); }
}

async function alterarPreco(id) {
  const p = produtos.find(x => x.id === id);
  const novo = prompt(`Novo preço de "${p.titulo}" (R$):`, p.preco);
  if (novo === null) return;
  const valor = Number(String(novo).replace(',', '.'));
  if (!Number.isFinite(valor) || valor < 0) { alert('Preço inválido.'); return; }
  try {
    await api('PATCH', `/produtos/${id}`, { preco: valor });
    toast('Preço atualizado.'); await abaProdutos();
  } catch (err) { alert(err.message); }
}

async function apagarProduto(id) {
  const p = produtos.find(x => x.id === id);
  if (!confirm(`Apagar "${p.titulo}"?`)) return;
  try { await api('DELETE', `/produtos/${id}`); toast('Produto apagado.'); if (editandoId === id) limparFormProduto(); await abaProdutos(); }
  catch (err) { alert(err.message); }
}

async function abaEstoque() {
  try {
    const estoques = await api('GET', '/estoque');
    el('tabelaEstoque').innerHTML = tabela(
      [{ t: 'Produto' }, { t: 'Atual', num: true }, { t: 'Movimentar' }],
      estoques.map(e => `<tr>
        <td>${esc(e.Produto ? e.Produto.titulo : 'Produto ' + e.produtoId)}</td>
        <td class="num">${e.quantidade > 0 ? e.quantidade : '<span class="badge esgotado">0</span>'}</td>
        <td><div class="cell-actions">
          <input type="number" min="1" value="1" id="mov-${e.id}" aria-label="Quantidade">
          <button class="btn small" data-acao="entrada" data-id="${e.id}">Entrada</button>
          <button class="btn small outline" data-acao="saida" data-id="${e.id}">Saída</button>
        </div></td></tr>`), 'Nenhum registro de estoque.');
  } catch (err) { el('tabelaEstoque').innerHTML = `<p class="msg">${esc(err.message)}</p>`; }
}

async function movimentarEstoque(id, sinal) {
  const qtd = parseInt(el('mov-' + id).value, 10);
  if (!Number.isInteger(qtd) || qtd < 1) { alert('Informe uma quantidade válida.'); return; }
  try {
    await api('PATCH', `/estoque/${id}`, { ajuste: sinal * qtd });
    toast(sinal > 0 ? 'Entrada registrada.' : 'Saída registrada.');
    await abaEstoque();
  } catch (err) { alert(err.message); }
}

async function abaCategorias() {
  try {
    categorias = await api('GET', '/categorias');
    el('tabelaCategorias').innerHTML = tabela(
      [{ t: 'Nome' }, { t: 'Ações' }],
      categorias.map(c => `<tr><td>${esc(c.nome)}</td><td><div class="cell-actions">
        <button class="btn small outline" data-acao="renomear" data-id="${c.id}">Renomear</button>
        <button class="btn small danger" data-acao="apagar-cat" data-id="${c.id}">Apagar</button></div></td></tr>`),
      'Nenhuma categoria.');
  } catch (err) { el('tabelaCategorias').innerHTML = `<p class="msg">${esc(err.message)}</p>`; }
}

async function adicionarCategoria() {
  const nome = el('catNome').value.trim();
  if (!nome) { setMsg('catMsg', 'Informe o nome.'); return; }
  try { await api('POST', '/categorias', { nome }); el('catNome').value = ''; setMsg('catMsg', 'Categoria criada.', 'ok'); await abaCategorias(); }
  catch (err) { setMsg('catMsg', err.message); }
}

async function abaVendas() {
  try {
    const pedidos = await api('GET', '/pedidos');
    const ativos = pedidos.filter(p => p.status === 'CRIADO');
    const fat = ativos.reduce((s, p) => s + Number(p.total), 0);
    el('resumoVendas').textContent = `${ativos.length} pedido(s) ativo(s) · faturamento ${formatBRL(fat)}`;

    el('tabelaVendas').innerHTML = tabela(
      [{ t: 'Nº' }, { t: 'Data' }, { t: 'Cliente' }, { t: 'Itens' }, { t: 'Total', num: true }, { t: 'Status' }, { t: 'Entrega' }, { t: 'Ações' }],
      pedidos.map(p => {
        const cancelado = p.status === 'CANCELADO';
        return `<tr>
          <td>#${p.id}</td>
          <td>${new Date(p.createdAt).toLocaleDateString('pt-BR')}</td>
          <td>${esc(p.Usuario ? p.Usuario.nome : '—')}</td>
          <td class="order-items">${(p.itens || []).map(i => `${i.quantidade}× ${esc(i.Produto ? i.Produto.titulo : '?')}`).join('<br>')}</td>
          <td class="num">${formatBRL(p.total)}${Number(p.percentualDesconto) ? `<br><small>(−${Number(p.percentualDesconto)}%)</small>` : ''}</td>
          <td><span class="badge ${esc(p.status)}">${cancelado ? 'Cancelado' : 'Ativo'}</span></td>
          <td>${p.Entrega && !cancelado
            ? `<select data-entrega="${p.Entrega.id}">${Object.entries(STATUS_ENTREGA).map(([k, v]) => `<option value="${k}" ${p.Entrega.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
               <div class="order-items">Prevista: ${formatData(p.Entrega.dataPrevista)}</div>`
            : '—'}</td>
          <td><div class="cell-actions">
            ${cancelado ? '' : `<button class="btn small outline" data-acao="cancelar-pedido" data-id="${p.id}">Cancelar</button>`}
            <button class="btn small danger" data-acao="apagar-pedido" data-id="${p.id}">Apagar</button></div></td></tr>`;
      }), 'Nenhum pedido registrado ainda.');
  } catch (err) { el('tabelaVendas').innerHTML = `<p class="msg">${esc(err.message)}</p>`; }
}

function desenharGrafico(id, tipo, rotulos, valores, titulo, cor) {
  if (graficos[id]) graficos[id].destroy();
  graficos[id] = new Chart(el(id), {
    type: tipo,
    data: { labels: rotulos, datasets: [{ label: titulo, data: valores, backgroundColor: cor, borderColor: cor, borderWidth: 1 }] },
    options: {
      responsive: true,
      aspectRatio: window.innerWidth < 600 ? 1.1 : 2.2,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#c9bfb0' }, grid: { color: 'rgba(196,168,130,0.1)' } },
        y: { beginAtZero: true, ticks: { color: '#c9bfb0' }, grid: { color: 'rgba(196,168,130,0.1)' } }
      }
    }
  });
}

async function abaRelatorios() {
  if (typeof Chart === 'undefined') { setMsg('vendasVazio', 'Não foi possível carregar o Chart.js (verifique a internet).'); return; }
  Chart.defaults.color = '#c9bfb0';
  try {
    const [vendas, estoque] = await Promise.all([api('GET', '/relatorios/vendas'), api('GET', '/relatorios/estoque')]);
    desenharGrafico('graficoVendas', 'bar', vendas.map(v => v.categoria), vendas.map(v => v.total), 'Faturamento (R$)', '#c4a882');
    setMsg('vendasVazio', vendas.length ? '' : 'Ainda não há vendas registradas.', 'info');
    desenharGrafico('graficoEstoque', 'bar', estoque.map(e => e.produto), estoque.map(e => e.quantidade), 'Unidades em estoque', '#d4849a');
  } catch (err) { setMsg('vendasVazio', err.message); }
}

document.addEventListener('DOMContentLoaded', () => {
  renderLayout('');
  if (!exigirAdmin()) return;

  document.querySelectorAll('#adminTabs .main-tab-btn').forEach(b => b.addEventListener('click', () => abrirAba(b.dataset.aba)));
  window.addEventListener('hashchange', () => abrirAba(location.hash.slice(1)));

  el('btnSalvarProduto').addEventListener('click', salvarProduto);
  el('btnCancelarEdicao').addEventListener('click', limparFormProduto);
  el('filtroProdutos').addEventListener('input', renderTabelaProdutos);
  el('btnAddCat').addEventListener('click', adicionarCategoria);

  el('aFoto').addEventListener('change', async e => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    try {
      imagemAtual = await reduzirImagem(arquivo);
      el('aPreview').src = imagemAtual; el('aPreview').style.display = 'block';
      setMsg('produtoMsg', '');
    } catch (err) { setMsg('produtoMsg', err.message); }
  });

  document.querySelector('main').addEventListener('click', async e => {
    const btn = e.target.closest('[data-acao]');
    if (!btn || btn.classList.contains('main-tab-btn')) return;
    const id = Number(btn.dataset.id);
    try {
      switch (btn.dataset.acao) {
        case 'editar': editarProduto(id); break;
        case 'preco': await alterarPreco(id); break;
        case 'apagar': await apagarProduto(id); break;
        case 'entrada': await movimentarEstoque(id, 1); break;
        case 'saida': await movimentarEstoque(id, -1); break;
        case 'renomear': {
          const c = categorias.find(x => x.id === id);
          const nome = prompt('Novo nome da categoria:', c.nome);
          if (nome && nome.trim()) { await api('PUT', `/categorias/${id}`, { nome: nome.trim() }); await abaCategorias(); }
          break;
        }
        case 'apagar-cat':
          if (confirm('Apagar esta categoria?')) { await api('DELETE', `/categorias/${id}`); await abaCategorias(); }
          break;
        case 'cancelar-pedido':
          if (confirm(`Cancelar o pedido #${id}? As peças voltam ao estoque.`)) { await api('PATCH', `/pedidos/${id}`, { status: 'CANCELADO' }); await abaVendas(); }
          break;
        case 'apagar-pedido':
          if (confirm(`Apagar o pedido #${id}?`)) { await api('DELETE', `/pedidos/${id}`); await abaVendas(); }
          break;
      }
    } catch (err) { alert(err.message); }
  });

  document.querySelector('main').addEventListener('change', async e => {
    const sel = e.target.closest('select[data-entrega]');
    if (!sel) return;
    try { await api('PATCH', `/entregas/${sel.dataset.entrega}`, { status: sel.value }); toast('Status da entrega atualizado.'); await abaVendas(); }
    catch (err) { alert(err.message); await abaVendas(); }
  });

  abrirAba(location.hash.slice(1) || 'produtos');
});
