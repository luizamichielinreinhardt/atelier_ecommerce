function destinoSeguro() {
  const next = new URLSearchParams(location.search).get('next') || 'index.html';
  return /^[\w\-]+\.html(#[\w\-]+)?(\?[\w=&\-]*)?$/.test(next) ? next : 'index.html';
}

function trocarAba(qual) {
  const login = qual === 'login';
  document.getElementById('tabLogin').classList.toggle('active', login);
  document.getElementById('tabCadastro').classList.toggle('active', !login);
  document.getElementById('secLogin').classList.toggle('active', login);
  document.getElementById('secCadastro').classList.toggle('active', !login);
}

async function entrar(email, senha, msgId) {
  const r = await api('POST', '/login', { email, senha });
  setSession(r.token, r.usuario);
  location.href = r.usuario.tipo === 'admin' && destinoSeguro() === 'index.html' ? 'admin.html#vendas' : destinoSeguro();
}

async function submitLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const senha = document.getElementById('loginSenha').value;
  if (!email || !senha) { setMsg('loginMsg', 'Informe e-mail e senha.'); return; }
  setMsg('loginMsg', 'Entrando…', 'info');
  try { await entrar(email, senha); }
  catch (err) { setMsg('loginMsg', err.message); }
}

async function buscarCep() {
  const cep = document.getElementById('cadCep').value.replace(/\D/g, '');
  const status = document.getElementById('cepStatus');
  if (cep.length !== 8) { status.textContent = cep.length ? 'CEP deve ter 8 dígitos.' : ''; return; }
  status.textContent = 'Buscando endereço…';
  try {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const d = await r.json();
    if (d.erro) { status.textContent = 'CEP não encontrado.'; return; }
    document.getElementById('cadRua').value = d.logradouro || '';
    document.getElementById('cadBairro').value = d.bairro || '';
    document.getElementById('cadCidade').value = `${d.localidade}/${d.uf}`;
    status.textContent = 'Endereço preenchido.';
    document.getElementById('cadNumero').focus();
  } catch {
    status.textContent = 'Não foi possível consultar o ViaCEP. Preencha o endereço manualmente.';
  }
}

async function submitCadastro() {
  const v = id => document.getElementById(id).value.trim();
  const [cidade, uf] = v('cadCidade').split('/');

  if (!v('cadNome') || !v('cadEmail') || !document.getElementById('cadSenha').value || !v('cadCpf') || !v('cadCep')) {
    setMsg('cadMsg', 'Preencha nome, e-mail, senha, CPF e CEP.'); return;
  }
  if (!validarCpf(v('cadCpf'))) { setMsg('cadMsg', 'CPF inválido.'); return; }
  if (!v('cadRua') || !v('cadCidade')) { setMsg('cadMsg', 'O endereço é obrigatório: digite o CEP para preenchê-lo.'); return; }

  const senha = document.getElementById('cadSenha').value;
  setMsg('cadMsg', 'Criando conta…', 'info');
  try {
    await api('POST', '/usuarios', {
      nome: v('cadNome'), email: v('cadEmail'), senha, cpf: v('cadCpf'), telefone: v('cadTelefone'),
      cep: v('cadCep'), rua: v('cadRua'), bairro: v('cadBairro'), cidade: (cidade || '').trim(),
      uf: (uf || '').trim(), numero: v('cadNumero'), complemento: v('cadComplemento')
    });
    await entrar(v('cadEmail'), senha);
  } catch (err) {
    setMsg('cadMsg', err.message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderLayout('login');
  if (getToken()) { location.replace('conta.html'); return; }

  document.getElementById('tabLogin').addEventListener('click', () => trocarAba('login'));
  document.getElementById('tabCadastro').addEventListener('click', () => trocarAba('cadastro'));
  document.getElementById('btnLogin').addEventListener('click', submitLogin);
  document.getElementById('loginSenha').addEventListener('keydown', e => { if (e.key === 'Enter') submitLogin(); });
  document.getElementById('btnCadastro').addEventListener('click', submitCadastro);

  const cpf = document.getElementById('cadCpf');
  cpf.addEventListener('input', () => { cpf.value = mascaraCpf(cpf.value); document.getElementById('cpfStatus').textContent = ''; });
  cpf.addEventListener('blur', () => {
    if (cpf.value) document.getElementById('cpfStatus').textContent = validarCpf(cpf.value) ? 'CPF válido.' : 'CPF inválido.';
  });
  const cep = document.getElementById('cadCep');
  cep.addEventListener('input', () => { cep.value = mascaraCep(cep.value); });
  cep.addEventListener('blur', buscarCep);

  if (location.hash === '#cadastro') trocarAba('cadastro');

  if (/^admin\.html/.test(destinoSeguro())) {
    document.getElementById('avisoAdmin').style.display = 'flex';
    document.getElementById('tabCadastro').style.display = 'none';
  }
});
