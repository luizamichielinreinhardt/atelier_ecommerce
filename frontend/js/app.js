const TOKEN_KEY = 'atelier_token';
const USER_KEY = 'atelier_user';

function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatBRL(v) {
  return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatData(iso) {
  if (!iso) return '—';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

function imgSrc(imagem) {
  const s = String(imagem || '').trim();
  if (/^data:image\/(jpeg|png|webp|gif);base64,/.test(s) || /^https?:\/\//.test(s)) return s;
  // caminhos do seed (image/jasmine.jpg); aceita também "/image/..." e "./image/..."
  const m = s.match(/^(?:\.?\/)?(image\/[\w.\-]+)$/);
  return m ? m[1] : 'image/favicon.png';
}

function getToken() { return localStorage.getItem(TOKEN_KEY); }
function getUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
}
function setSession(token, usuario) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(usuario));
}
function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
function logout() {
  clearSession();
  location.href = 'index.html';
}
function paginaAtual() {
  return (location.pathname.split('/').pop() || 'index.html') + location.hash;
}
function irParaLogin() {
  location.href = 'login.html?next=' + encodeURIComponent(paginaAtual());
}

function exigirLogin() {
  if (!getToken()) { irParaLogin(); return false; }
  return true;
}
function exigirAdmin() {
  if (!exigirLogin()) return false;
  const u = getUser();
  if (!u || u.tipo !== 'admin') {
    alert('Área restrita ao administrador.');
    location.href = 'index.html';
    return false;
  }
  return true;
}

function usandoDemo() {
  if (typeof demoFetch !== 'function') return false;
  return !API_URL || sessionStorage.getItem('atelier_demo') === '1';
}

const TEMPO_LIMITE_API_MS = 8000;

async function buscarComLimite(url, opcoes) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TEMPO_LIMITE_API_MS);
  try { return await fetch(url, { ...opcoes, signal: ctrl.signal }); }
  finally { clearTimeout(timer); }
}

function ativarDemo() {
  sessionStorage.setItem('atelier_demo', '1');
  if (typeof toast === 'function' && !sessionStorage.getItem('atelier_demo_aviso')) {
    sessionStorage.setItem('atelier_demo_aviso', '1');
    toast('Servidor indisponível: usando dados de demonstração.');
  }
}

async function api(method, caminho, corpo) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;

  const opcoes = { method, headers, body: corpo !== undefined ? JSON.stringify(corpo) : undefined };
  let res;

  if (usandoDemo()) {
    res = await demoFetch(API_URL + caminho, opcoes);
  } else {
    try {
      res = await buscarComLimite(API_URL + caminho, opcoes);
      // 502/503/504 = servidor fora do ar (ex.: Railway dormindo ou reiniciando)
      if ([502, 503, 504].includes(res.status)) throw new Error('servidor indisponível');
    } catch {
      if (typeof demoFetch === 'function') {
        ativarDemo();
        res = await demoFetch(API_URL + caminho, opcoes);
      } else {
        throw new Error('Não foi possível conectar ao servidor. Verifique se o backend está no ar.');
      }
    }
  }

  let dados = null;
  try { dados = await res.json(); } catch {  }

  if (res.status === 401 && token) {
    clearSession();
    irParaLogin();
    throw new Error('Sua sessão expirou. Entre novamente.');
  }
  if (!res.ok) {
    const e = new Error((dados && dados.erro) || `Erro ${res.status}`);
    e.status = res.status;
    throw e;
  }
  return dados;
}

let toastTimer;
function toast(texto, tipo) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = texto;
  el.className = 'show' + (tipo === 'erro' ? ' erro' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, 3200);
}

function setMsg(id, texto, tipo) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = texto || '';
  el.className = 'msg' + (tipo ? ' ' + tipo : '');
}

function validarCpf(bruto) {
  const cpf = String(bruto || '').replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  for (const tam of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < tam; i++) soma += Number(cpf[i]) * (tam + 1 - i);
    let resto = (soma * 10) % 11;
    if (resto === 10) resto = 0;
    if (resto !== Number(cpf[tam])) return false;
  }
  return true;
}

function mascaraCpf(v) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}
function mascaraCep(v) {
  const d = v.replace(/\D/g, '').slice(0, 8);
  return d.replace(/(\d{5})(\d)/, '$1-$2');
}

function renderLayout(ativo) {
  const user = getUser();
  const trava = '<span class="lock-tag" title="Área restrita a administradores"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Admin</span>';
  const link = (href, texto, chave) =>
    `<li><a href="${href}" class="${ativo === chave ? 'active' : ''}">${texto}</a></li>`;

  const nav = document.getElementById('nav-root');
  if (nav) {
    nav.innerHTML = `
    <nav id="navbar">
      <a class="nav-logo" href="index.html">Atelier Michielin</a>
      <ul class="nav-links">
        ${link('index.html', 'Início', 'home')}
        ${link('index.html#loja', 'Loja', 'loja')}
        ${link('admin.html#vendas', 'Movimentação de Vendas ' + trava, 'vendas')}
        ${link('admin.html#produtos', 'Cadastro de Produtos ' + trava, 'produtos')}
        ${link('index.html#sobre', 'Sobre', 'sobre')}
        ${link('index.html#contato', 'Contato', 'contato')}
      </ul>
      <div class="nav-actions">
        <a class="cart-btn account-btn" href="${user ? 'conta.html' : 'login.html'}" aria-label="${user ? 'Minha conta' : 'Entrar'}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <span class="account-label">${user ? esc(user.nome.split(' ')[0]) : 'Entrar'}</span>
        </a>
        <a class="cart-btn" href="carrinho.html" aria-label="Carrinho">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          <span class="cart-count" id="cartCount">0</span>
        </a>
        <div class="hamburger" onclick="toggleMenu()" aria-label="Abrir menu"><span></span><span></span><span></span></div>
      </div>
    </nav>
    <div class="mobile-menu" id="mobileMenu">
      <a href="index.html" onclick="toggleMenu()">Início</a>
      <a href="index.html#loja" onclick="toggleMenu()">Loja</a>
      <a href="carrinho.html" onclick="toggleMenu()">Carrinho</a>
      <a href="admin.html#vendas" onclick="toggleMenu()">Movimentação de Vendas ${trava}</a>
      <a href="admin.html#produtos" onclick="toggleMenu()">Cadastro de Produtos ${trava}</a>
      <a href="${user ? 'conta.html' : 'login.html'}" onclick="toggleMenu()">${user ? 'Minha conta' : 'Entrar / Cadastrar'}</a>
      ${user ? '<a href="#" onclick="logout()">Sair</a>' : ''}
    </div>`;
  }

  const rodape = document.getElementById('footer-root');
  if (rodape) {
    rodape.innerHTML = `
    <footer>
      <div class="footer-logo">Atelier Michielin</div>
      <p class="footer-text">Figurinos & Moda · Loja · Moldes · Criações exclusivas${user ? ' · <a href="#" onclick="logout()" style="color:inherit;">Sair</a>' : ''}</p>
    </footer>`;
  }
  atualizarContadorCarrinho();
}

function toggleMenu() {
  document.getElementById('mobileMenu').classList.toggle('open');
}

function iniciarReveal() {
  const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }), { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

function reduzirImagem(arquivo, max = 900, qualidade = 0.8) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo não é uma imagem válida.'));
      img.onload = () => {
        const escala = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', qualidade));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });
}
