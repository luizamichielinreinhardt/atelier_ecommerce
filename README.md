# Atelier Michielin — E-commerce (1ª versão)

Loja online do atelier (figurinos, fantasias, peças autorais e moldes) com controle de estoque,
carrinho, pedidos com entrega, painel administrativo e relatórios em gráficos.

- **Backend:** Node.js + Express + Sequelize (MySQL), senhas com bcrypt, autorização com JWT
- **Frontend:** HTML, CSS e JavaScript puro (REST), responsivo (390x844 e 1366x768)
- **7 entidades:** Usuario, Produto, Categoria, Estoque, Pedido, ItemPedido, Entrega

```
backend/    API (src/, rest_client.http, .env.example)
frontend/   Site (index, carrinho, login, conta, admin) — js/config.js aponta para a API
docs/       Diagramas (.png) e documentos (.pdf)
```

## Rodar localmente

1. Crie o banco: `CREATE DATABASE atelier_michielin CHARACTER SET utf8mb4;`
2. Em `backend/`: copie `.env.example` para `.env` e ajuste `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL` e `ADMIN_SENHA`.
3. `npm install` → `npm start`. Ao iniciar, o servidor cria as tabelas, **cria/atualiza o admin** com o e-mail e a senha do `.env`
   e **insere os produtos de exemplo** se o banco estiver vazio (não precisa mais rodar `npm run seed`).
4. Abra `frontend/index.html` com o Live Server (porta 5500). Rodando local, o site usa sozinho `http://localhost:3000`.
5. Entre no painel com `ADMIN_EMAIL` / `ADMIN_SENHA` (menu "Movimentação de Vendas" ou "Cadastro de Produtos").
6. Teste as rotas com `backend/rest_client.http` (extensão REST Client).

## O que NÃO enviar ao GitHub

O arquivo `backend/.env` guarda senhas e o `JWT_SECRET`: o GitHub bloqueia (e o `.gitignore` já ignora) — **isso é o correto**.
Envie só o `.env.example`. Em produção, cadastre as mesmas chaves no painel do Railway (aba *Variables*).

## Publicar

**Frontend (Vercel ou GitHub Pages):** o `vercel.json` da raiz já aponta para a pasta `frontend`
(se preferir, no Vercel defina *Root Directory = frontend*). No GitHub Pages use *Settings → Pages → Source: GitHub Actions*.

- **Sem backend publicado:** deixe `API_PRODUCAO = ''` em `frontend/js/config.js`. O site roda em **modo demonstração**
  (dados de exemplo no navegador). Admin: `admin@atelier.com` / `admin123`. O site publicado nunca tenta falar com `localhost`.
- **Com backend publicado:** coloque a URL do Railway em `API_PRODUCAO` (sem barra no final). Se a API ficar fora do ar,
  o site volta para o modo demonstração (para desligar isso: `USAR_DEMO_SE_OFFLINE = false`).

**Backend (Railway):** crie o projeto a partir do GitHub (root `backend`), adicione o plugin **MySQL** (a variável `MYSQL_URL`
é criada sozinha) e configure em *Variables*: `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_SENHA`, `ADMIN_CPF` e `FRONTEND_URL`
(ex.: `https://seu-site.vercel.app,https://*.vercel.app`). O admin e os produtos de exemplo são criados na primeira inicialização.

## Regras importantes

- **Desconto por quantidade de peças:** 3 = 5% · 5 = 10% · 10 ou mais = 15% (`backend/src/utils/desconto.js` e `frontend/js/cart.js`).
- **Estoque:** sem estoque não vai ao carrinho (alerta); ao finalizar o pedido o estoque é deduzido; cancelar devolve.
- **Rotas públicas:** vitrine, busca, carrinho (LocalStorage), login, cadastro, categorias.
  **Privadas (JWT):** checkout, perfil, histórico, e todo o painel do admin.
- Fotos do seed ficam em `frontend/image/` (o banco guarda só o caminho); fotos enviadas pelo painel são reduzidas e gravadas no banco.
- Preços e estoques do seed são exemplos — ajuste pelo painel.
