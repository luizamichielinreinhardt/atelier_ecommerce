if (typeof USAR_DEMO_SE_OFFLINE !== 'undefined' && USAR_DEMO_SE_OFFLINE) {
const IMG=new Proxy({},{get:(_,n)=>'image/'+n+'.jpg'});
const R=(n)=>n.toFixed(2),now=()=>new Date().toISOString(),hoje=()=>now().slice(0,10);
const cpfOk=c=>{c=String(c).replace(/\D/g,'');if(c.length!=11||/^(\d)\1{10}$/.test(c))return false;for(const t of[9,10]){let s=0;for(let i=0;i<t;i++)s+=+c[i]*(t+1-i);let r=s*10%11;if(r==10)r=0;if(r!=+c[t])return false}return true};
let D;function reset(){D={cat:['Figurinos','Fantasias','Peças Autorais','Crochê','Moldes'].map((nome,i)=>({id:i+1,nome})),
prod:[['Fantasia da Jasmine',2,380,1,'jasmine','roupa','Fantasia completa inspirada na personagem, tecido leve com detalhes bordados à mão.'],['Fantasia de Gênio',2,350,1,'genio','roupa','Conjunto de fantasia com colete e calça pantalona, acabamento em veludo.'],['Figurino de Teatro — Modelo 1',1,420,1,'mostra1','roupa','Figurino de cena confeccionado sob medida, ideal para montagens teatrais.'],['Figurino de Teatro — Modelo 2',1,450,1,'mostra2','roupa','Vestido de cena com forro reforçado, pensado para múltiplas apresentações.'],['Figurino de Teatro — Modelo 3',1,460,0,'mostra3','roupa','Vestido de gala para cena, com saia ampla e acabamento em cetim.'],['Figurino das Dynamos (musical)',1,480,1,'ma3','roupa','Réplica de figurino de musical, com brilho e caimento próprios para palco.'],['Peça Exclusiva Autoral',3,320,1,'ma5','roupa','Criação exclusiva do atelier, peça única com identidade visual própria.'],['Molde — Vestido de Festa',5,45,50,'ma4','molde','Molde em tamanho único com instruções de ajuste, do P ao GG.'],['Molde — Fantasia Infantil',5,35,50,'ma6','molde','Molde de fantasia para crianças, com riscos numerados e passo a passo.'],['Molde — Figurino Teatral Base',5,55,50,'ma7','molde','Base de figurino teatral adaptável, usada em produções do atelier.']].map((p,i)=>({id:i+1,titulo:p[0],categoriaId:p[1],preco:p[2],imagem:IMG[p[4]],tipo:p[5],descricao:p[6]})),
est:[50,1,1,1,1,0,1,1,1,50,50,50].slice(0,0),usu:[{id:1,nome:'Administrador',email:'admin@atelier.com',senha:'admin123',cpf:'52998224725',cep:'01001000',tipo:'admin'}],ped:[],itens:[],ent:[],n:{u:2,p:11,c:6,e:1,pe:1,i:1,en:1}};
D.est=D.prod.map((p,i)=>({id:i+1,produtoId:p.id,quantidade:[1,1,1,1,0,1,1,50,50,50][i]}));D.n.e=11}

const E=(s,erro)=>[s,{erro}];
const prodOut=p=>({...p,preco:R(p.preco),Categoria:D.cat.find(c=>c.id==p.categoriaId),Estoque:D.est.find(e=>e.produtoId==p.id)});
const pedOut=p=>({...p,subtotal:R(p.subtotal),total:R(p.total),percentualDesconto:R(p.percentualDesconto),itens:D.itens.filter(i=>i.pedidoId==p.id).map(i=>({...i,precoUnitario:R(i.precoUnitario),Produto:D.prod.find(x=>x.id==i.produtoId)})),Entrega:D.ent.find(e=>e.pedidoId==p.id),Usuario:(u=>({id:u.id,nome:u.nome,email:u.email}))(D.usu.find(u=>u.id==p.usuarioId))});
const pub=u=>{const{senha,...r}=u;return r};
function devolve(pid){D.itens.filter(i=>i.pedidoId==pid).forEach(i=>{const e=D.est.find(x=>x.produtoId==i.produtoId);if(e)e.quantidade+=i.quantidade})}
function demoApi(m,path,q,b,u){const A=u&&u.tipo=='admin';let x;
const L=(re)=>(x=path.match(re));
if(L(/^\/produtos$/)&&m=='GET'){let l=D.prod.filter(p=>(!q.nome||p.titulo.toLowerCase().includes(q.nome.toLowerCase()))&&(!q.categoria||D.cat.find(c=>c.id==p.categoriaId).nome==q.categoria));return[200,l.map(prodOut)]}
if(L(/^\/produtos\/(\d+)$/)&&m=='GET'){const p=D.prod.find(p=>p.id==x[1]);return p?[200,prodOut(p)]:E(404,'Produto não encontrado.')}
if(L(/^\/categorias$/)&&m=='GET')return[200,D.cat];
if(path=='/login'&&m=='POST'){const s=D.usu.find(s=>s.email==b.email&&s.senha==b.senha);return s?[200,{token:'demo.'+s.id,usuario:{id:s.id,nome:s.nome,email:s.email,tipo:s.tipo}}]:E(401,'Email ou senha inválidos.')}
if(path=='/usuarios'&&m=='POST'){if(!b.nome||!b.email||!b.senha||!b.cpf||!b.cep)return E(400,'Nome, email, senha, CPF e CEP são obrigatórios.');if(b.senha.length<6)return E(400,'A senha precisa ter ao menos 6 caracteres.');const c=b.cpf.replace(/\D/g,'');if(!cpfOk(c))return E(400,'CPF inválido.');if(D.usu.some(s=>s.email==b.email))return E(409,'Este email já está cadastrado.');if(D.usu.some(s=>s.cpf==c))return E(409,'Este CPF já está cadastrado.');const s={...b,id:D.n.u++,cpf:c,tipo:'cliente'};D.usu.push(s);return[201,{id:s.id,nome:s.nome,email:s.email,tipo:'cliente'}]}
if(!u)return E(401,'Token não informado.');
if(path=='/usuarios/perfil')return[200,pub(D.usu.find(s=>s.id==u.id))];
if(L(/^\/usuarios\/(\d+)$/)&&(m=='PUT'||m=='PATCH')){const s=D.usu.find(s=>s.id==x[1]);if(!s)return E(404,'Usuário não encontrado.');if(m=='PATCH'&&b.senha){if(b.senha.length<6)return E(400,'A senha precisa ter ao menos 6 caracteres.')}else if(m=='PUT'&&(!b.nome||!b.cep))return E(400,'Nome e CEP são obrigatórios.');const{email,cpf,tipo,...r}=b;Object.assign(s,r);return[200,pub(s)]}
if(path=='/pedidos/meus-pedidos')return[200,D.ped.filter(p=>p.usuarioId==u.id).map(pedOut).reverse()];
if(path=='/pedidos'&&m=='POST'){if(!b.itens||!b.itens.length)return E(400,'O pedido precisa ter ao menos um item.');if(b.dataEntregaDesejada){if(b.dataEntregaDesejada<hoje())return E(400,'A data de entrega não pode estar no passado.')}
let sub=0,qt=0,ls=[];for(const it of b.itens){const p=D.prod.find(p=>p.id==it.produtoId);if(!p)return E(404,'Produto '+it.produtoId+' não encontrado.');const e=D.est.find(e=>e.produtoId==p.id),dis=e?e.quantidade:0;if(dis<=0)return E(409,'"'+p.titulo+'" está sem estoque.');if(dis<it.quantidade)return E(409,'Estoque insuficiente para "'+p.titulo+'" (disponível: '+dis+').');sub+=p.preco*it.quantidade;qt+=it.quantidade;ls.push([p,e,it.quantidade])}
const pc=qt>=10?15:qt>=5?10:qt>=3?5:0,ped={id:D.n.pe++,usuarioId:u.id,subtotal:sub,percentualDesconto:pc,total:Math.round(sub*(100-pc))/100,dataEntregaDesejada:b.dataEntregaDesejada||null,status:'CRIADO',createdAt:now()};D.ped.push(ped);
ls.forEach(([p,e,n])=>{D.itens.push({id:D.n.i++,pedidoId:ped.id,produtoId:p.id,quantidade:n,precoUnitario:p.preco});e.quantidade-=n});D.ent.push({id:D.n.en++,pedidoId:ped.id,status:'AGUARDANDO',dataPrevista:ped.dataEntregaDesejada,dataRealizada:null});return[201,pedOut(ped)]}
if(!A)return E(403,'Acesso restrito ao administrador.');
if(path=='/pedidos'&&m=='GET')return[200,D.ped.map(pedOut).reverse()];
if(L(/^\/pedidos\/(\d+)$/)){const p=D.ped.find(p=>p.id==x[1]);if(!p)return E(404,'Pedido não encontrado.');if(m=='DELETE'){if(p.status=='CRIADO')devolve(p.id);D.itens=D.itens.filter(i=>i.pedidoId!=p.id);D.ent=D.ent.filter(e=>e.pedidoId!=p.id);D.ped=D.ped.filter(y=>y!=p);return[200,{ok:true}]}if(b.status=='CANCELADO'&&p.status!='CANCELADO'){devolve(p.id);p.status='CANCELADO'}return[200,pedOut(p)]}
if(L(/^\/entregas\/(\d+)$/)){const e=D.ent.find(e=>e.id==x[1]);if(!e)return E(404,'Entrega não encontrada.');Object.assign(e,b);if(b.status=='ENTREGUE'&&!e.dataRealizada)e.dataRealizada=hoje();return[200,e]}
if(path=='/categorias'&&m=='POST'){if(!b.nome)return E(400,'Nome é obrigatório.');if(D.cat.some(c=>c.nome==b.nome))return E(409,'Essa categoria já existe.');const c={id:D.n.c++,nome:b.nome};D.cat.push(c);return[201,c]}
if(L(/^\/categorias\/(\d+)$/)){const c=D.cat.find(c=>c.id==x[1]);if(!c)return E(404,'Categoria não encontrada.');if(m=='DELETE'){if(D.prod.some(p=>p.categoriaId==c.id))return E(409,'Há produtos nesta categoria. Mova ou apague-os primeiro.');D.cat=D.cat.filter(y=>y!=c);return[200,{ok:true}]}c.nome=b.nome;return[200,c]}
if(path=='/produtos'&&m=='POST'){if(!b.titulo||!b.imagem||!b.categoriaId)return E(400,'Título, imagem e categoria são obrigatórios.');if(D.prod.some(p=>p.titulo==b.titulo))return E(409,'Já existe um produto com esse título.');const p={...b,id:D.n.p++};delete p.quantidadeEstoque;D.prod.push(p);D.est.push({id:D.n.e++,produtoId:p.id,quantidade:+b.quantidadeEstoque||0});return[201,prodOut(p)]}
if(L(/^\/produtos\/(\d+)$/)){const p=D.prod.find(p=>p.id==x[1]);if(!p)return E(404,'Produto não encontrado.');if(m=='DELETE'){if(D.itens.some(i=>i.produtoId==p.id))return E(409,'Este produto já foi vendido e não pode ser apagado (zere o estoque para tirá-lo de venda).');D.est=D.est.filter(e=>e.produtoId!=p.id);D.prod=D.prod.filter(y=>y!=p);return[200,{ok:true}]}Object.assign(p,b);return[200,prodOut(p)]}
if(path=='/estoque'&&m=='GET')return[200,D.est.map(e=>({...e,Produto:D.prod.find(p=>p.id==e.produtoId)}))];
if(L(/^\/estoque\/(\d+)$/)&&m=='PATCH'){const e=D.est.find(e=>e.id==x[1]),n=b.ajuste!==undefined?e.quantidade+ +b.ajuste:+b.quantidade;if(n<0)return E(400,'O estoque não pode ficar negativo.');e.quantidade=n;return[200,e]}
if(path=='/relatorios/vendas'){const t={};D.itens.forEach(i=>{if(D.ped.find(p=>p.id==i.pedidoId).status!='CRIADO')return;const n=D.cat.find(c=>c.id==D.prod.find(p=>p.id==i.produtoId).categoriaId).nome;t[n]=(t[n]||0)+i.precoUnitario*i.quantidade});return[200,Object.entries(t).map(([categoria,total])=>({categoria,total}))]}
if(path=='/relatorios/estoque')return[200,D.est.map(e=>({produto:D.prod.find(p=>p.id==e.produtoId).titulo,quantidade:e.quantidade}))];
return E(404,'Rota não encontrada.')}
window.demoFetch=async(url,o={})=>{await new Promise(r=>setTimeout(r,60));
const u=new URL(url,location.href);const t=((o.headers||{}).Authorization||'').replace('Bearer demo.','');const us=t?D.usu.find(s=>s.id==t):null;
if((o.headers||{}).Authorization&&!us)return{ok:false,status:401,json:async()=>({erro:'Token inválido ou expirado.'})};
const[s,j]=demoApi((o.method||'GET').toUpperCase(),u.pathname,Object.fromEntries(u.searchParams),o.body?JSON.parse(o.body):{},us);salvar();return{ok:s<400,status:s,json:async()=>JSON.parse(JSON.stringify(j))}};

const DB_KEY='atelier_demo_db';
function salvar(){try{localStorage.setItem(DB_KEY,JSON.stringify(D))}catch(e){}}
try{D=JSON.parse(localStorage.getItem(DB_KEY))}catch(e){D=null}
if(!D||!D.prod){reset();salvar()}
}
