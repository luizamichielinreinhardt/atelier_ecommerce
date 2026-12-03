const ROTULO_ENTREGA = { AGUARDANDO: 'Aguardando', EM_TRANSITO: 'Em trânsito', ENTREGUE: 'Entregue' };
let usuarioLogado = null;

function mostrarAba(nome) {
  document.querySelectorAll('.main-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.aba === nome));
  document.querySelectorAll('.tab-section').forEach(s => s.classList.toggle('active', s.id === 'sec-' + nome));
}

function pedidoHTML(p, destacar) {
  const entrega = p.Entrega;
  const linhas = (p.itens || []).map(i =>
    `${i.quantidade}× ${esc(i.Produto ? i.Produto.titulo : 'Produto removido')} — ${formatBRL(Number(i.precoUnitario) * i.quantidade)}`).join('<br>');
  const dataPedido = new Date(p.createdAt).toLocaleDateString('pt-BR');
  return `
    <div class="order-card ${destacar ? 'novo' : ''}">
      <div class="order-head">
        <span class="num">Pedido #${p.id}</span>
        <span class="when">${dataPedido}</span>
        <span>
          <span class="badge ${esc(p.status)}">${p.status === 'CANCELADO' ? 'Cancelado' : 'Pedido registrado'}</span>
          ${entrega && p.status !== 'CANCELADO' ? `<span class="badge ${esc(entrega.status)}">${esc(ROTULO_ENTREGA[entrega.status] || entrega.status)}</span>` : ''}
        </span>
      </div>
      <div class="order-lines">${linhas}</div>
      <div class="order-foot">
        <span>Entrega prevista: ${formatData(entrega && entrega.dataPrevista)}${entrega && entrega.dataRealizada ? ` · entregue em ${formatData(entrega.dataRealizada)}` : ''}</span>
        <span>${Number(p.percentualDesconto) > 0 ? `Desconto ${Number(p.percentualDesconto)}% · ` : ''}<span class="tot">${formatBRL(p.total)}</span></span>
      </div>
    </div>`;
}

async function carregarPedidos() {
  const alvo = document.getElementById('listaPedidos');
  const novoId = Number(new URLSearchParams(location.search).get('novo')) || null;
  try {
    const pedidos = await api('GET', '/pedidos/meus-pedidos');

    if (novoId && pedidos.some(p => p.id === novoId)) {
      const p = pedidos.find(x => x.id === novoId);
      const texto = `Olá Atelier Michielin! Acabei de fazer o pedido #${p.id} (total ${formatBRL(p.total)}) pelo site. Como combinamos o pagamento?`;
      document.getElementById('bannerNovo').innerHTML = `
        <div class="banner-ok">
          <strong>Pedido #${p.id} registrado!</strong> O estoque já foi reservado para você.
          Para combinar o pagamento e a entrega, fale com o atelier:
          <div class="btn-row" style="margin-top:0.9rem;">
            <a class="btn" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}">Combinar pelo WhatsApp</a>
          </div>
        </div>`;
    }

    alvo.innerHTML = pedidos.length
      ? pedidos.map(p => pedidoHTML(p, p.id === novoId)).join('')
      : '<div class="empty-state">Você ainda não fez nenhum pedido.</div><div class="btn-row" style="justify-content:center;"><a class="btn" href="index.html#loja">Ir para a loja</a></div>';
  } catch (err) {
    alvo.innerHTML = `<p class="msg">${esc(err.message)}</p>`;
  }
}

function preencherPerfil(u) {
  const set = (id, v) => { document.getElementById(id).value = v || ''; };
  set('pNome', u.nome); set('pEmail', u.email); set('pCpf', mascaraCpf(u.cpf || ''));
  set('pTelefone', u.telefone); set('pCep', mascaraCep(u.cep || '')); set('pRua', u.rua); set('pBairro', u.bairro);
  set('pCidade', u.cidade ? `${u.cidade}${u.uf ? '/' + u.uf : ''}` : ''); set('pNumero', u.numero); set('pComplemento', u.complemento);
}

async function buscarCepPerfil() {
  const cep = document.getElementById('pCep').value.replace(/\D/g, '');
  const status = document.getElementById('pCepStatus');
  if (cep.length !== 8) return;
  status.textContent = 'Buscando endereço…';
  try {
    const d = await (await fetch(`https://viacep.com.br/ws/${cep}/json/`)).json();
    if (d.erro) { status.textContent = 'CEP não encontrado.'; return; }
    document.getElementById('pRua').value = d.logradouro || '';
    document.getElementById('pBairro').value = d.bairro || '';
    document.getElementById('pCidade').value = `${d.localidade}/${d.uf}`;
    status.textContent = 'Endereço atualizado.';
  } catch { status.textContent = 'Não foi possível consultar o ViaCEP.'; }
}

async function salvarPerfil() {
  const v = id => document.getElementById(id).value.trim();
  if (!v('pNome') || !v('pCep')) { setMsg('perfilMsg', 'Nome e CEP são obrigatórios.'); return; }
  const [cidade, uf] = v('pCidade').split('/');
  setMsg('perfilMsg', 'Salvando…', 'info');
  try {
    const atualizado = await api('PUT', `/usuarios/${usuarioLogado.id}`, {
      nome: v('pNome'), telefone: v('pTelefone'), cep: v('pCep'), rua: v('pRua'), bairro: v('pBairro'),
      cidade: (cidade || '').trim(), uf: (uf || '').trim(), numero: v('pNumero'), complemento: v('pComplemento')
    });
    setSession(getToken(), { ...getUser(), nome: atualizado.nome });
    setMsg('perfilMsg', 'Dados atualizados.', 'ok');
    renderLayout('conta');
  } catch (err) { setMsg('perfilMsg', err.message); }
}

async function trocarSenha() {
  const senha = document.getElementById('pSenha').value;
  if (senha.length < 6) { setMsg('senhaMsg', 'A senha precisa ter ao menos 6 caracteres.'); return; }
  try {
    await api('PATCH', `/usuarios/${usuarioLogado.id}`, { senha });
    document.getElementById('pSenha').value = '';
    setMsg('senhaMsg', 'Senha atualizada.', 'ok');
  } catch (err) { setMsg('senhaMsg', err.message); }
}

document.addEventListener('DOMContentLoaded', async () => {
  renderLayout('conta');
  if (!exigirLogin()) return;

  document.querySelectorAll('.main-tab-btn').forEach(b => b.addEventListener('click', () => mostrarAba(b.dataset.aba)));
  document.getElementById('btnSalvarPerfil').addEventListener('click', salvarPerfil);
  document.getElementById('btnSenha').addEventListener('click', trocarSenha);
  const cep = document.getElementById('pCep');
  cep.addEventListener('input', () => { cep.value = mascaraCep(cep.value); });
  cep.addEventListener('blur', buscarCepPerfil);

  if (location.hash === '#dados') mostrarAba('dados');

  try {
    usuarioLogado = await api('GET', '/usuarios/perfil');
    document.getElementById('subtitulo').textContent = `Olá, ${usuarioLogado.nome.split(' ')[0]}`;
    preencherPerfil(usuarioLogado);
  } catch (err) { setMsg('perfilMsg', err.message); }
  carregarPedidos();
});
