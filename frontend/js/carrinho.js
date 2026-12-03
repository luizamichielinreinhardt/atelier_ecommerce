async function sincronizarEstoque() {
  const cart = getCart();
  const avisos = [];
  const atualizado = [];

  for (const item of cart) {
    try {
      const p = await api('GET', '/produtos/' + item.codProd);
      const estoque = p.Estoque ? p.Estoque.quantidade : 0;
      if (estoque <= 0) { avisos.push(`"${item.nome}" esgotou e saiu do carrinho.`); continue; }
      if (item.qtde > estoque) { avisos.push(`"${item.nome}": quantidade ajustada para ${estoque} (estoque disponível).`); item.qtde = estoque; }
      item.estoque = estoque;
      item.preco = Number(p.preco);
      item.nome = p.titulo;
      atualizado.push(item);
    } catch (err) {
      if (err.status === 404) { avisos.push(`"${item.nome}" não existe mais e saiu do carrinho.`); continue; }
      atualizado.push(item);
    }
  }
  saveCart(atualizado);
  if (avisos.length) setMsg('cartMsg', avisos.join(' '), 'info');
}

function renderCarrinho() {
  const cart = getCart();
  const box = document.getElementById('cartContent');
  const botoes = document.getElementById('cartButtons');
  const entrega = document.getElementById('entregaPanel');

  if (cart.length === 0) {
    box.innerHTML = '<div class="empty-state">Seu carrinho está vazio.</div>';
    botoes.style.display = 'flex';
    document.getElementById('btnFinalizar').style.display = 'none';
    document.getElementById('btnEsvaziar').style.display = 'none';
    entrega.style.display = 'none';
    return;
  }

  document.getElementById('btnFinalizar').style.display = '';
  document.getElementById('btnEsvaziar').style.display = '';
  botoes.style.display = 'flex';
  entrega.style.display = 'block';

  const pecas = totalPecas(cart);
  const subtotal = subtotalCarrinho(cart);
  const perc = percentualDesconto(pecas);
  const total = Math.round(subtotal * (100 - perc)) / 100;
  const prox = proximaFaixa(pecas);

  box.innerHTML = `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Produto</th><th class="num">Preço (R$)</th><th>Qtde</th><th class="num">Subtotal (R$)</th><th></th></tr></thead>
        <tbody>
          ${cart.map(i => `
            <tr>
              <td>${esc(i.nome)}</td>
              <td class="num">${i.preco.toFixed(2)}</td>
              <td>
                <div class="qty-control">
                  <button type="button" data-acao="menos" data-cod="${esc(i.codProd)}" aria-label="Diminuir">−</button>
                  <span>${i.qtde}</span>
                  <button type="button" data-acao="mais" data-cod="${esc(i.codProd)}" aria-label="Aumentar">+</button>
                </div>
              </td>
              <td class="num">${(i.preco * i.qtde).toFixed(2)}</td>
              <td><button class="btn danger small" type="button" data-acao="remover" data-cod="${esc(i.codProd)}">Remover</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div class="cart-summary">
      <div class="row"><span>Peças</span><span>${pecas}</span></div>
      <div class="row"><span>Subtotal</span><span>${formatBRL(subtotal)}</span></div>
      ${perc ? `<div class="row desc"><span>Desconto (${perc}%)</span><span>− ${formatBRL(subtotal - total)}</span></div>` : ''}
      <div class="row total"><span>Total</span><span>${formatBRL(total)}</span></div>
    </div>
    <div class="discount-hint">${prox
      ? `Leve mais ${prox.minimoPecas - pecas} peça(s) e ganhe ${prox.percentual}% de desconto.`
      : (perc ? 'Você já está na maior faixa de desconto.' : '')}</div>`;
}

async function finalizarCompra() {
  const cart = getCart();
  if (cart.length === 0) return;

  if (!getToken()) {
    alert('Para finalizar a compra é preciso entrar na sua conta (ou criar uma). Seu carrinho será mantido.');
    location.href = 'login.html?next=carrinho.html';
    return;
  }

  const data = document.getElementById('dataEntrega').value;
  if (data && data < new Date().toISOString().slice(0, 10)) {
    setMsg('dataMsg', 'A data de entrega não pode estar no passado.');
    return;
  }

  const btn = document.getElementById('btnFinalizar');
  btn.disabled = true;
  setMsg('cartMsg', 'Registrando seu pedido…', 'info');

  try {
    const pedido = await api('POST', '/pedidos', {
      itens: cart.map(i => ({ produtoId: Number(i.codProd), quantidade: i.qtde })),
      dataEntregaDesejada: data || undefined
    });
    esvaziarCarrinho();
    location.href = 'conta.html?novo=' + pedido.id + '#pedidos';
  } catch (err) {
    setMsg('cartMsg', err.message);
    btn.disabled = false;
    await sincronizarEstoque();
    renderCarrinho();
  }
}

async function init() {
  renderLayout('carrinho');

  document.getElementById('cartContent').addEventListener('click', e => {
    const btn = e.target.closest('[data-acao]');
    if (!btn) return;
    const cart = getCart();
    const item = cart.find(i => i.codProd === btn.dataset.cod);
    if (!item) return;

    if (btn.dataset.acao === 'remover') {
      removerDoCarrinho(item.codProd);
    } else if (btn.dataset.acao === 'mais') {
      if (item.qtde + 1 > item.estoque) { alert(`Só há ${item.estoque} unidade(s) de "${item.nome}" em estoque.`); return; }
      item.qtde++; saveCart(cart);
    } else if (btn.dataset.acao === 'menos') {
      if (item.qtde <= 1) removerDoCarrinho(item.codProd);
      else { item.qtde--; saveCart(cart); }
    }
    setMsg('cartMsg', '');
    renderCarrinho();
  });

  document.getElementById('btnEsvaziar').addEventListener('click', () => {
    if (confirm('Esvaziar o carrinho?')) { esvaziarCarrinho(); setMsg('cartMsg', ''); renderCarrinho(); }
  });
  document.getElementById('btnFinalizar').addEventListener('click', finalizarCompra);

  const inputData = document.getElementById('dataEntrega');
  inputData.min = new Date().toISOString().slice(0, 10);
  inputData.addEventListener('change', () => setMsg('dataMsg', ''));

  renderCarrinho();
  await sincronizarEstoque();
  renderCarrinho();
}

document.addEventListener('DOMContentLoaded', init);
