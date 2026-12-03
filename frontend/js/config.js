// ============================================================
// CONFIGURAÇÃO DO SITE
// ============================================================
// Depois de publicar o backend (Railway), cole a URL pública dele aqui,
// sem barra no final. Exemplo: 'https://atelier-api.up.railway.app'
// Enquanto estiver vazio, o site publicado (Vercel/GitHub Pages) funciona
// em MODO DEMONSTRAÇÃO (dados de exemplo salvos no navegador).
const API_PRODUCAO = '';

// Rodando no seu computador (Live Server, localhost ou arquivo aberto) usa a API local.
// Publicado na internet usa API_PRODUCAO (nunca tenta "localhost" de dentro do Vercel).
const RODANDO_LOCAL = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
const API_URL = RODANDO_LOCAL ? 'http://localhost:3000' : API_PRODUCAO;

const WHATSAPP_NUMERO = '5547999589792';

// true  = se a API não responder, usa os dados de exemplo (admin@atelier.com / admin123)
// false = usa somente a API real
const USAR_DEMO_SE_OFFLINE = true;
