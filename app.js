/* ============================================================
   SAAI — Sistema Autônomo Angolano de Integridade
   Protótipo funcional (client-side + persistent storage)
   ============================================================ */

const LOGO_SRC = "logo.jpeg";
const CATEGORIES = ["Hidratos","Incrustação","Flow Assurance","Nanotecnologia","Inteligência Artificial","Micro-dose","EOR","Dália","Bloco 17","Offshore","Integridade","Segurança","Ambiente","Economia","Bibliografia","Outros"];
const STATUSES = ["Confirmada","Hipótese","Estimativa","Simulação","Em validação","Referência externa"];
const ROLES = [
  {id:"ADMINISTRADOR", label:"Administrador", desc:"Gestão total: utilizadores, categorias, documentos, exclusões."},
  {id:"MEMBRO", label:"Membro", desc:"Adiciona informação, documentos, pesquisa, IA, relatórios."},
  {id:"CONSULTOR", label:"Consultor", desc:"Consulta, pesquisa, IA e relatórios — sem apagar dados."}
];

let state = {
  route:"home",
  session:null,
  knowledge:[],
  documents:[],
  team:[],
  activity:[],
  reports:[],
  loaded:false,
  modal:null,
  chat:[],
  reportDraft:null,
  reportProgress:0,
};

/* ---------------- storage helpers ---------------- */
async function loadAll(){
  const k = await safeGet('knowledge', true, []);
  const d = await safeGet('documents', true, []);
  const t = await safeGet('team', true, []);
  const a = await safeGet('activity', true, []);
  const r = await safeGet('reports', true, []);
  const s = await safeGet('session', false, null);
  state.knowledge = k; state.documents = d; state.team = t; state.activity = a; state.reports = r; state.session = s;
  if(!state.knowledge.length && !state.documents.length && !state.team.length){
    seedDemoData();
  }
  state.loaded = true;
}
async function safeGet(key, shared, fallback){
  try{
    const res = await window.storage.get(key, shared);
    return res ? JSON.parse(res.value) : fallback;
  }catch(e){ return fallback; }
}
async function save(key, shared, value){
  try{ await window.storage.set(key, JSON.stringify(value), shared); }catch(e){ console.error('storage error', e); }
}
function uid(){ return Math.random().toString(36).slice(2,9); }
function nowStr(){
  const d = new Date();
  return d.toLocaleDateString('pt-PT') + ' ' + d.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'});
}
function logActivity(action){
  const who = state.session ? state.session.name : "Visitante";
  state.activity.unshift({id:uid(), who, action, time:nowStr()});
  state.activity = state.activity.slice(0,120);
  save('activity', true, state.activity);
}

function seedDemoData(){
  state.knowledge = [
    {id:uid(), title:"Análise de risco de hidratos no Campo Dália", category:"Hidratos", description:"Levantamento das condições de pressão e temperatura ao longo do duto submarino associadas à formação de hidratos.", content:"Os hidratos formam-se em condições de baixa temperatura e alta pressão, tipicamente presentes em dutos offshore de águas profundas como os do Bloco 17. A proposta do SAAI combina monitorização contínua com micro-dosagem preventiva de inibidores.", author:"Equipa SAAI", date:"2026-06-02", tags:["hidratos","dália","offshore"], source:"Nota técnica interna", status:"Hipótese", demo:true},
    {id:uid(), title:"Estratégias de prevenção de incrustação", category:"Incrustação", description:"Comparação entre métodos convencionais de remoção de incrustação e a abordagem preditiva do SAAI.", content:"A incrustação (scaling) reduz a secção útil dos dutos e compromete a garantia de escoamento. O SAAI propõe identificar precursores químicos via IA antes da precipitação, permitindo atuação direcionada por micro-dose.", author:"Equipa SAAI", date:"2026-06-10", tags:["incrustação","flow assurance"], source:"Revisão bibliográfica", status:"Em validação", demo:true},
    {id:uid(), title:"Aplicação de IA na garantia de escoamento", category:"Inteligência Artificial", description:"Registo de pesquisa sobre modelos preditivos aplicados a flow assurance.", content:"Modelos de aprendizagem supervisionada podem identificar padrões operacionais associados a risco de hidratos com base em séries temporais de pressão, temperatura e vazão. Este é o núcleo do pilar 'Cérebro Preditivo' do SAAI.", author:"Equipa SAAI", date:"2026-07-01", tags:["ia","predição"], source:"Pesquisa própria", status:"Estimativa", demo:true},
    {id:uid(), title:"Conceito de pele inteligente (nanorrevestimento)", category:"Nanotecnologia", description:"Princípios de nanorrevestimentos para reduzir aderência de depósitos na parede interna do duto.", content:"Revestimentos nanoestruturados podem reduzir a energia de superfície da parede do duto, dificultando a nucleação de hidratos e incrustações. É o pilar 'NANO — Pele Inteligente' do SAAI.", author:"Equipa SAAI", date:"2026-07-15", tags:["nano","revestimento"], source:"Referência externa — literatura de engenharia de superfícies", status:"Referência externa", demo:true},
  ];
  state.documents = [
    {id:uid(), name:"relatorio_hidratos_dalia_v1.pdf", category:"Hidratos", author:"Equipa SAAI", date:"2026-06-03", type:"PDF", size:"—", content:"Documento de demonstração — conteúdo simulado sobre hidratos no Campo Dália.", demo:true},
    {id:uid(), name:"revisao_incrustacao.docx", category:"Incrustação", author:"Equipa SAAI", date:"2026-06-12", type:"DOCX", size:"—", content:"Documento de demonstração — revisão bibliográfica sobre incrustação.", demo:true},
  ];
  state.team = [
    {id:uid(), name:"Anastácio", role:"Coordenador do Projeto", area:"Engenharia de Petróleo / Integridade", email:"anastacio@saai.ao", joined:"2026-03-01", demo:true},
    {id:uid(), name:"Membro SAAI", role:"Investigador — Flow Assurance", area:"Hidratos e Incrustação", email:"membro@saai.ao", joined:"2026-03-10", demo:true},
  ];
  state.activity = [
    {id:uid(), who:"Anastácio", action:"criou o projeto SAAI e adicionou dados de demonstração", time:nowStr()},
  ];
  save('knowledge', true, state.knowledge);
  save('documents', true, state.documents);
  save('team', true, state.team);
  save('activity', true, state.activity);
}

/* ---------------- retrieval / "RAG" (client-side keyword search) ---------------- */
function tokenize(s){ return (s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").match(/[a-z0-9]+/g) || []; }
function searchAll(query){
  const q = tokenize(query);
  if(!q.length) return [];
  const pool = [
    ...state.knowledge.map(k=>({type:'knowledge', ref:k, text:[k.title,k.description,k.content,k.category,(k.tags||[]).join(' ')].join(' ')})),
    ...state.documents.map(d=>({type:'document', ref:d, text:[d.name,d.category,d.content].join(' ')})),
  ];
  const scored = pool.map(item=>{
    const tokens = tokenize(item.text);
    let score = 0;
    q.forEach(term=>{ tokens.forEach(t=>{ if(t===term) score+=3; else if(t.includes(term)||term.includes(t)) score+=1; }); });
    return {...item, score};
  }).filter(x=>x.score>0);
  scored.sort((a,b)=>b.score-a.score);
  return scored;
}

/* ---------------- rendering ---------------- */
function h(tag, attrs, children){
  attrs = attrs || {};
  const el = document.createElement(tag);
  Object.keys(attrs).forEach(k=>{
    if(k==='class') el.className = attrs[k];
    else if(k.startsWith('on') && typeof attrs[k]==='function') el.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
    else if(k==='html') el.innerHTML = attrs[k];
    else el.setAttribute(k, attrs[k]);
  });
  (children||[]).forEach(c=>{ if(c) el.appendChild(typeof c==='string'?document.createTextNode(c):c); });
  return el;
}
function icon(name){
  const map = {home:"⌂",dashboard:"▤",knowledge:"◈",docs:"▣",search:"⌕",ai:"✦",reports:"▦",dalia:"⬡",team:"⛁",activity:"◷",profile:"◍",logout:"⏻",add:"+",delete:"✕",edit:"✎",download:"⇩",open:"⤢",trend:"↗"};
  return map[name]||"•";
}

function render(){
  const root = document.getElementById('root');
  root.innerHTML = "";
  if(!state.loaded){
    root.appendChild(h('div',{style:"min-height:100vh;display:flex;align-items:center;justify-content:center;color:#8A96A6;font-family:'IBM Plex Mono',monospace;font-size:13px;"},["A carregar SAAI…"]));
    return;
  }
  if(state.route==='home'){ root.appendChild(renderLanding()); return; }
  if(state.route==='login'){ root.appendChild(renderLogin()); return; }
  if(!state.session){ state.route='login'; render(); return; }
  root.appendChild(renderApp());
  if(state.modal) root.appendChild(state.modal());
}

function nav(route){ state.route = route; state.modal=null; render(); window.scrollTo(0,0); }

/* ---------- Landing ---------- */
function renderLanding(){
  const wrap = h('div',{class:'landing'});
  wrap.appendChild(h('div',{class:'landing-nav'},[
    h('div',{style:"display:flex;align-items:center;gap:10px;"},[
      h('div',{class:'brand-mark'},[h('img',{src:LOGO_SRC, alt:'SAAI'})]),
      h('div',{},[ h('div',{class:'brand-text'},["SAAI"]), h('div',{class:'brand-sub'},["Sistema Autônomo Angolano de Integridade"]) ])
    ]),
    h('button',{class:'btn btn-primary', onClick:()=>nav('login')},["Entrar na plataforma"])
  ]));

  const hero = h('div',{class:'hero'});
  hero.appendChild(h('div',{class:'hero-eyebrow'},["Engenharia de Petróleo · Offshore · Flow Assurance · Inteligência Artificial"]));
  hero.appendChild(h('h1',{},["SAAI", h('br'), h('span',{},["Sistema Autônomo Angolano de Integridade"])]));
  hero.appendChild(h('p',{class:'hero-sub'},["Cérebro digital colaborativo do projeto SAAI — conhecimento técnico, documentos, pesquisa e um assistente de IA que responde apenas com base no que a equipa já registou."]));
  hero.appendChild(h('div',{class:'hero-tagline'},["“",h('b',{},["Prevenir. Predizer. Proteger. Produzir."]),"” — proposta aplicada ao Campo Dália, Bloco 17."]));
  const actions = h('div',{class:'hero-actions'});
  actions.appendChild(h('button',{class:'btn btn-primary', onClick:()=>nav('login')},["Explorar Projeto"]));
  actions.appendChild(h('button',{class:'btn btn-outline', onClick:()=>nav('login')},["Adicionar Informação"]));
  actions.appendChild(h('button',{class:'btn btn-outline', onClick:()=>nav('login')},["Gerar Relatório"]));
  actions.appendChild(h('button',{class:'btn btn-outline', onClick:()=>nav('login')},["Consultar IA"]));
  hero.appendChild(actions);

  const pipe = h('div',{class:'pipeline'});
  const nodes = [["⬡","Duto"],["◈","Sensor"],["✦","IA"],["↗","Previsão"],["●","Micro-dose"],["◷","Monitorização"]];
  nodes.forEach((n,i)=>{
    pipe.appendChild(h('div',{class:'pipe-node'},[ h('div',{class:'dot'},[n[0]]), h('div',{class:'lbl'},["etapa "+(i+1), h('b',{},[n[1]])]) ]));
    if(i<nodes.length-1) pipe.appendChild(h('div',{class:'pipe-arrow'},["→"]));
  });
  hero.appendChild(pipe);
  wrap.appendChild(hero);

  const pillars = h('div',{class:'pillars'});
  const pdata = [
    ["NANO","Pele Inteligente","Nanorrevestimento e tecnologias de prevenção de aderência e deposição na parede interna do duto."],
    ["IA","Cérebro Preditivo","Inteligência artificial que analisa dados operacionais para identificar padrões de risco de hidratos e incrustação."],
    ["MICRO-DOSE","Atuação Precisa","Aplicação inteligente e direcionada de produtos químicos, orientada pelas previsões do sistema."],
  ];
  pdata.forEach(p=>{
    pillars.appendChild(h('div',{class:'pillar-card'},[ h('div',{class:'pillar-tag'},[p[0]]), h('h3',{},[p[1]]), h('p',{},[p[2]]) ]));
  });
  wrap.appendChild(pillars);
  return wrap;
}

/* ---------- Login (mock auth) ---------- */
function renderLogin(){
  const wrap = h('div',{class:'login-wrap'});
  const card = h('div',{class:'login-card'});
  card.appendChild(h('div',{class:'login-logo'},[ h('img',{src:LOGO_SRC, alt:'SAAI'}) ]));
  card.appendChild(h('div',{style:"text-align:center;margin-bottom:22px;"},[ h('div',{class:'brand-text'},["Entrar no SAAI"]), h('div',{class:'brand-sub'},["Sessão local do protótipo"]) ]));
  const nameField = h('div',{class:'field'},[ h('label',{},["O seu nome"]), h('input',{class:'input', id:'login-name', placeholder:'ex: Anastácio'}) ]);
  card.appendChild(nameField);
  card.appendChild(h('div',{class:'field'},[ h('label',{},["Função na equipa"]) ]));
  let selectedRole = 'MEMBRO';
  const rolesBox = h('div',{});
  ROLES.forEach(r=>{
    const opt = h('label',{class:'role-opt'+(r.id===selectedRole?' sel':'')},[
      h('input',{type:'radio',name:'role',value:r.id, checked: r.id===selectedRole ? 'checked': null, onChange:()=>{selectedRole=r.id; document.querySelectorAll('.role-opt').forEach(e=>e.classList.remove('sel')); opt.classList.add('sel');}}),
      h('div',{},[ h('b',{},[r.label]), h('span',{},[r.desc]) ])
    ]);
    rolesBox.appendChild(opt);
  });
  card.appendChild(rolesBox);
  card.appendChild(h('button',{class:'btn btn-primary', style:'width:100%;justify-content:center;margin-top:14px;', onClick:async ()=>{
    const nameInput = document.getElementById('login-name');
    const name = (nameInput.value||'').trim() || 'Convidado';
    state.session = {name, role:selectedRole};
    await save('session', false, state.session);
    if(!state.team.find(t=>t.name===name)){
      state.team.push({id:uid(), name, role:ROLES.find(r=>r.id===selectedRole).label, area:"—", email:"", joined:new Date().toISOString().slice(0,10), demo:false});
      save('team', true, state.team);
    }
    logActivity("iniciou sessão como "+ROLES.find(r=>r.id===selectedRole).label);
    save('activity', true, state.activity);
    nav('dashboard');
  }},["Entrar"]));
  card.appendChild(h('div',{style:'text-align:center;margin-top:14px;'},[ h('a',{href:'#',style:'font-size:12px;color:#8A96A6;', onClick:(e)=>{e.preventDefault();nav('home');}},["← voltar à página inicial"]) ]));
  wrap.appendChild(card);
  return wrap;
}

/* ---------- App shell ---------- */
const NAV_ITEMS = [
  {group:"Visão geral", items:[["dashboard","dashboard","Dashboard"],["dalia","dalia","Campo Dália"]]},
  {group:"Conhecimento", items:[["knowledge","knowledge","Base de Conhecimento"],["docs","docs","Documentos"],["search","search","Pesquisa"]]},
  {group:"Inteligência", items:[["ai","ai","SAAI AI"],["reports","reports","Relatórios"]]},
  {group:"Equipa", items:[["team","team","Equipa"],["activity","activity","Atividade"]]},
];

function renderApp(){
  const wrap = h('div',{id:'app'});
  const sidebar = h('div',{class:'sidebar', id:'sidebar'});
  sidebar.appendChild(h('a',{href:'#', class:'brand', onClick:(e)=>{e.preventDefault();nav('home');}},[
    h('div',{class:'brand-mark'},[h('img',{src:LOGO_SRC, alt:'SAAI'})]),
    h('div',{},[ h('div',{class:'brand-text'},["SAAI"]), h('div',{class:'brand-sub'},["Angolan Autonomous","Integrity System"]) ])
  ]));
  NAV_ITEMS.forEach(g=>{
    const grp = h('div',{class:'nav-group'});
    grp.appendChild(h('div',{class:'nav-label'},[g.group]));
    g.items.forEach(([route,ic,label])=>{
      grp.appendChild(h('a',{href:'#', class:'nav-item'+(state.route===route?' active':''), onClick:(e)=>{e.preventDefault();nav(route);}},[ h('span',{class:'nav-icon'},[icon(ic)]), label ]));
    });
    sidebar.appendChild(grp);
  });
  const footer = h('div',{class:'sidebar-footer'});
  const chip = h('div',{class:'session-chip'},[
    h('div',{class:'session-avatar'},[(state.session.name||'?').slice(0,1).toUpperCase()]),
    h('div',{},[ h('div',{class:'session-name'},[state.session.name]), h('div',{class:'session-role'},[state.session.role]) ])
  ]);
  footer.appendChild(chip);
  footer.appendChild(h('a',{href:'#',class:'nav-item', style:'margin-top:6px;', onClick: async (e)=>{e.preventDefault(); logActivity('terminou a sessão'); await save('activity',true,state.activity); state.session=null; await save('session',false,null); nav('home');}},[ h('span',{class:'nav-icon'},[icon('logout')]), "Terminar sessão" ]));
  sidebar.appendChild(footer);
  wrap.appendChild(sidebar);

  const main = h('div',{class:'main'});
  const topbar = h('div',{class:'topbar'});
  topbar.appendChild(h('button',{class:'icon-btn', style:'display:none;', id:'menu-btn'},["☰"]));
  topbar.appendChild(h('div',{class:'topbar-title'},[pageTitle(state.route)]));
  const searchBox = h('div',{class:'topbar-search'});
  const sInput = h('input',{placeholder:'Pesquisar em todo o SAAI…', onKeydown:(e)=>{ if(e.key==='Enter'){ state.pendingQuery=e.target.value; nav('search'); } }});
  searchBox.appendChild(h('span',{style:'color:#8A96A6;'},["⌕"]));
  searchBox.appendChild(sInput);
  topbar.appendChild(searchBox);
  const actions = h('div',{class:'topbar-actions'});
  actions.appendChild(h('button',{class:'btn btn-outline btn-sm', onClick:()=>nav('reports')},["Gerar Relatório"]));
  actions.appendChild(h('button',{class:'btn btn-primary btn-sm', onClick:()=>openKnowledgeModal()},["+ Adicionar"]));
  topbar.appendChild(actions);
  main.appendChild(topbar);

  const content = h('div',{class:'content'});
  content.appendChild(routeView());
  main.appendChild(content);
  wrap.appendChild(main);
  return wrap;
}
function pageTitle(r){
  const map = {dashboard:"Dashboard",dalia:"Campo Dália",knowledge:"Base de Conhecimento",docs:"Documentos",search:"Pesquisa Global",ai:"SAAI AI",reports:"Gerador de Relatórios",team:"Equipa SAAI",activity:"Histórico de Atividades"};
  return map[r]||"SAAI";
}
function routeView(){
  switch(state.route){
    case 'dashboard': return viewDashboard();
    case 'dalia': return viewDalia();
    case 'knowledge': return viewKnowledge();
    case 'docs': return viewDocs();
    case 'search': return viewSearch();
    case 'ai': return viewAI();
    case 'reports': return viewReports();
    case 'team': return viewTeam();
    case 'activity': return viewActivity();
    default: return viewDashboard();
  }
}

/* ---------- Dashboard ---------- */
function viewDashboard(){
  const v = h('div',{});
  v.appendChild(h('div',{class:'page-head'},[ h('div',{},[ h('h1',{},["Visão geral do projeto"]), h('div',{class:'sub'},["Estado atual do cérebro digital SAAI"]) ]) ]));
  const stats = h('div',{class:'stat-grid'});
  const items = [
    [state.knowledge.length, "Informações registadas"],
    [state.documents.length, "Documentos"],
    [state.reports.length, "Relatórios gerados"],
    [state.team.length, "Membros da equipa"],
    [new Set(state.knowledge.map(k=>k.category)).size, "Categorias ativas"],
    [state.activity.length, "Eventos no histórico"],
  ];
  items.forEach(([n,l])=> stats.appendChild(h('div',{class:'stat-card'},[ h('div',{class:'n'},[String(n)]), h('div',{class:'l'},[l]) ])));
  v.appendChild(stats);

  const grid = h('div',{style:'display:grid;grid-template-columns:1.3fr 1fr;gap:18px;'});
  const panel1 = h('div',{class:'panel'});
  panel1.appendChild(h('h2',{},["Conhecimento do Projeto"]));
  const counts = {};
  CATEGORIES.forEach(c=>counts[c]=0);
  state.knowledge.forEach(k=>{ counts[k.category] = (counts[k.category]||0)+1; });
  const max = Math.max(1, ...Object.values(counts));
  Object.entries(counts).filter(([c,n])=>n>0 || CATEGORIES.indexOf(c)<8).slice(0,8).forEach(([c,n])=>{
    panel1.appendChild(h('div',{class:'bar-row'},[ h('div',{class:'k'},[c]), h('div',{class:'bar-track'},[ h('div',{class:'bar-fill', style:'width:'+Math.round((n/max)*100)+'%'}) ]), h('div',{class:'v'},[String(n)]) ]));
  });
  grid.appendChild(panel1);

  const panel2 = h('div',{class:'panel'});
  panel2.appendChild(h('h2',{},["Últimas atualizações"]));
  if(!state.activity.length){ panel2.appendChild(h('div',{class:'empty'},["Sem atividade ainda."])); }
  state.activity.slice(0,6).forEach(a=>{
    panel2.appendChild(h('div',{class:'log-line'},[ h('div',{class:'t'},[a.time.split(' ')[1]||'']), h('div',{},[ h('b',{},[a.who]), " "+a.action ]) ]));
  });
  grid.appendChild(panel2);
  v.appendChild(grid);
  return v;
}

/* ---------- Campo Dália ---------- */
function viewDalia(){
  const v = h('div',{});
  v.appendChild(h('div',{class:'page-head'},[ h('div',{},[ h('h1',{},["Campo Dália — Bloco 17"]), h('div',{class:'sub'},["Projeto de referência do SAAI, Angola (offshore)"]) ]) ]));
  const grid = h('div',{style:'display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;'});
  const info = [
    ["Bloco","17"],["Tipo","Offshore — águas profundas"],["Profundidade","Referência de literatura do setor — a confirmar com dados do projeto"],
    ["Condições operacionais","Baixa temperatura / alta pressão, favoráveis à formação de hidratos"],
    ["Problema principal 1","Formação de hidratos no duto de produção"],
    ["Problema principal 2","Incrustação (scaling) e perda de garantia de escoamento"],
  ];
  info.forEach(([k,val])=>{
    grid.appendChild(h('div',{class:'panel', style:'margin-bottom:0;padding:16px 18px;'},[ h('div',{class:'section-label'},[k]), h('div',{style:'font-size:13.5px;color:#D5DDE6;'},[val]) ]));
  });
  v.appendChild(grid);

  const flowPanel = h('div',{class:'panel'});
  flowPanel.appendChild(h('h2',{},["Proposta SAAI aplicada ao duto"]));
  const flow = h('div',{class:'flow'});
  const steps = [["⬡","Duto","secção offshore"],["◈","Sensor","pressão / temperatura"],["✦","IA","deteção de padrão"],["↗","Previsão","risco de hidrato/incrustação"],["●","Micro-dose","inibidor direcionado"],["◷","Monitorização","verificação contínua"]];
  steps.forEach((s,i)=>{
    flow.appendChild(h('div',{class:'flow-node'},[ h('div',{class:'ic'},[s[0]]), h('b',{},[s[1]]), h('span',{},[s[2]]) ]));
    if(i<steps.length-1) flow.appendChild(h('div',{class:'flow-sep'},["→"]));
  });
  flowPanel.appendChild(flow);
  v.appendChild(flowPanel);

  v.appendChild(h('div',{class:'panel'},[
    h('h2',{},["Conhecimento registado sobre a Dália"]),
    ...renderKnowledgeList(state.knowledge.filter(k=>k.category==='Dália' || tokenize(k.title+k.content).includes('dalia') || tokenize(k.title+k.content).includes('dália')), true)
  ]));
  return v;
}

/* ---------- Knowledge base ---------- */
function renderKnowledgeList(list, compact){
  if(!list.length) return [h('div',{class:'empty'},[ h('div',{class:'ic'},["◈"]), "Nenhuma informação encontrada nesta categoria ainda." ])];
  return list.map(k=>{
    const card = h('div',{class:'kcard'});
    const top = h('div',{class:'kcard-top'});
    top.appendChild(h('div',{},[ h('h3',{},[k.title]), h('div',{class:'kcard-meta'},[k.author+" · "+k.date+" · "+k.source]) ]));
    top.appendChild(h('div',{style:'display:flex;gap:6px;align-items:center;flex-shrink:0;'},[
      h('span',{class:'status-badge status-'+k.status.replace(/ /g,'_')},[k.status]),
      k.demo ? h('span',{class:'demo-tag'},["exemplo"]) : null
    ]));
    card.appendChild(top);
    card.appendChild(h('p',{},[k.description]));
    if(!compact) card.appendChild(h('p',{style:'color:#8A96A6;'},[k.content]));
    const tags = h('div',{class:'kcard-tags'});
    tags.appendChild(h('span',{class:'chip cat'},[k.category]));
    (k.tags||[]).forEach(t=>tags.appendChild(h('span',{class:'chip'},["#"+t])));
    card.appendChild(tags);
    if(!compact){
      const acts = h('div',{class:'kcard-actions'});
      acts.appendChild(h('button',{class:'btn btn-outline btn-sm', onClick:()=>openKnowledgeModal(k)},["Editar"]));
      if(canDelete()) acts.appendChild(h('button',{class:'btn btn-danger btn-sm', onClick:async ()=>{ if(confirm('Apagar esta informação?')){ state.knowledge = state.knowledge.filter(x=>x.id!==k.id); await save('knowledge',true,state.knowledge); logActivity('apagou a informação "'+k.title+'"'); await save('activity',true,state.activity); render(); } }},["Apagar"]));
      card.appendChild(acts);
    }
    return card;
  });
}
function canDelete(){ return state.session && state.session.role==='ADMINISTRADOR'; }

function viewKnowledge(){
  const v = h('div',{});
  v.appendChild(h('div',{class:'page-head'},[
    h('div',{},[ h('h1',{},["Base de Conhecimento"]), h('div',{class:'sub'},["Toda a informação técnica registada pela equipa SAAI"]) ]),
    h('button',{class:'btn btn-primary', onClick:()=>openKnowledgeModal()},["+ Nova informação"])
  ]));
  const toolbar = h('div',{class:'toolbar'});
  const catSel = h('select',{class:'select'});
  catSel.appendChild(h('option',{value:''},["Todas as categorias"]));
  CATEGORIES.forEach(c=>catSel.appendChild(h('option',{value:c},[c])));
  catSel.value = state.kFilterCat||'';
  catSel.addEventListener('change', e=>{ state.kFilterCat = e.target.value; render(); });
  const statSel = h('select',{class:'select'});
  statSel.appendChild(h('option',{value:''},["Todos os estados"]));
  STATUSES.forEach(s=>statSel.appendChild(h('option',{value:s},[s])));
  statSel.value = state.kFilterStatus||'';
  statSel.addEventListener('change', e=>{ state.kFilterStatus = e.target.value; render(); });
  toolbar.appendChild(catSel); toolbar.appendChild(statSel);
  v.appendChild(toolbar);

  let list = state.knowledge.slice().sort((a,b)=> (b.date||'').localeCompare(a.date||''));
  if(state.kFilterCat) list = list.filter(k=>k.category===state.kFilterCat);
  if(state.kFilterStatus) list = list.filter(k=>k.status===state.kFilterStatus);
  renderKnowledgeList(list,false).forEach(el=>v.appendChild(el));
  return v;
}

function openKnowledgeModal(existing){
  state.modal = ()=>{
    const isEdit = !!existing;
    const data = existing ? {...existing} : {title:'',category:CATEGORIES[0],description:'',content:'',author:state.session.name,date:new Date().toISOString().slice(0,10),tags:'',source:'',status:'Hipótese'};
    const bg = h('div',{class:'modal-bg', onClick:(e)=>{ if(e.target===bg){ state.modal=null; render(); } }});
    const modal = h('div',{class:'modal'});
    modal.appendChild(h('h2',{},[isEdit?'Editar informação':'Adicionar informação']));
    const fTitle = h('input',{class:'input', value:data.title, placeholder:'Título'});
    const fCat = h('select',{class:'select'}); CATEGORIES.forEach(c=>fCat.appendChild(h('option',{value:c, selected: c===data.category?'selected':null},[c])));
    const fStatus = h('select',{class:'select'}); STATUSES.forEach(s=>fStatus.appendChild(h('option',{value:s, selected: s===data.status?'selected':null},[s])));
    const fDesc = h('textarea',{class:'input', rows:2, placeholder:'Descrição breve'},[]); fDesc.value = data.description;
    const fContent = h('textarea',{class:'input', rows:4, placeholder:'Conteúdo técnico completo'},[]); fContent.value = data.content;
    const fTags = h('input',{class:'input', value: Array.isArray(data.tags)?data.tags.join(', '):data.tags, placeholder:'Tags separadas por vírgula'});
    const fSource = h('input',{class:'input', value:data.source, placeholder:'Fonte / referência'});
    modal.appendChild(h('div',{class:'field'},[h('label',{},['Título']), fTitle]));
    modal.appendChild(h('div',{class:'field-row'},[
      h('div',{class:'field'},[h('label',{},['Categoria']), fCat]),
      h('div',{class:'field'},[h('label',{},['Estado']), fStatus]),
    ]));
    modal.appendChild(h('div',{class:'field'},[h('label',{},['Descrição']), fDesc]));
    modal.appendChild(h('div',{class:'field'},[h('label',{},['Conteúdo técnico']), fContent]));
    modal.appendChild(h('div',{class:'field-row'},[
      h('div',{class:'field'},[h('label',{},['Tags']), fTags]),
      h('div',{class:'field'},[h('label',{},['Fonte / referência']), fSource]),
    ]));
    const actions = h('div',{class:'modal-actions'});
    actions.appendChild(h('button',{class:'btn btn-ghost', onClick:()=>{state.modal=null;render();}},['Cancelar']));
    actions.appendChild(h('button',{class:'btn btn-primary', onClick: async ()=>{
      if(!fTitle.value.trim()){ alert('Indique um título.'); return; }
      const entry = {
        id: existing?existing.id:uid(), title:fTitle.value.trim(), category:fCat.value, status:fStatus.value,
        description:fDesc.value.trim(), content:fContent.value.trim(),
        tags: fTags.value.split(',').map(t=>t.trim()).filter(Boolean),
        source:fSource.value.trim(), author: existing?existing.author:state.session.name,
        date: existing?existing.date:new Date().toISOString().slice(0,10), demo:false
      };
      if(isEdit){
        const versions = existing.versions || [];
        versions.push({...existing, versionedAt: nowStr()});
        entry.versions = versions;
        state.knowledge = state.knowledge.map(k=>k.id===entry.id?entry:k);
        logActivity('atualizou a informação "'+entry.title+'"');
      }else{
        state.knowledge.push(entry);
        logActivity('adicionou a informação "'+entry.title+'"');
      }
      await save('knowledge', true, state.knowledge);
      await save('activity', true, state.activity);
      state.modal = null; render();
    }},[isEdit?'Guardar alterações':'Adicionar']));
    modal.appendChild(actions);
    bg.appendChild(modal);
    return bg;
  };
  render();
}

/* ---------- Documents ---------- */
function viewDocs(){
  const v = h('div',{});
  v.appendChild(h('div',{class:'page-head'},[
    h('div',{},[ h('h1',{},["Documentos"]), h('div',{class:'sub'},["Ficheiros carregados pela equipa (PDF, DOCX, PPTX, XLSX, TXT, imagens)"]) ]),
    h('label',{class:'btn btn-primary'},["+ Carregar documento", h('input',{type:'file', style:'display:none;', onChange:handleUpload})])
  ]));
  if(!state.documents.length){ v.appendChild(h('div',{class:'empty'},[ h('div',{class:'ic'},["▣"]), "Ainda não há documentos carregados." ])); return v; }
  const table = h('table',{});
  table.appendChild(h('thead',{},[ h('tr',{},[ h('th',{},['Nome']), h('th',{},['Categoria']), h('th',{},['Autor']), h('th',{},['Data']), h('th',{},['Tipo']), h('th',{},['Ações']) ]) ]));
  const tbody = h('tbody',{});
  state.documents.slice().reverse().forEach(d=>{
    const row = h('tr',{});
    row.appendChild(h('td',{},[d.name, d.demo?h('span',{class:'demo-tag'},['exemplo']):null]));
    row.appendChild(h('td',{},[h('span',{class:'chip cat'},[d.category])]));
    row.appendChild(h('td',{},[d.author]));
    row.appendChild(h('td',{},[d.date]));
    row.appendChild(h('td',{},[d.type]));
    const actionsTd = h('td',{});
    const btnRow = h('div',{style:'display:flex;gap:6px;'});
    btnRow.appendChild(h('button',{class:'btn btn-outline btn-sm', onClick:()=>{ state.pendingQuery=d.name; nav('search'); }},['Pesquisar']));
    if(canDelete()) btnRow.appendChild(h('button',{class:'btn btn-danger btn-sm', onClick: async ()=>{ if(confirm('Apagar este documento?')){ state.documents = state.documents.filter(x=>x.id!==d.id); await save('documents',true,state.documents); logActivity('apagou o documento "'+d.name+'"'); await save('activity',true,state.activity); render(); } }},['Apagar']));
    actionsTd.appendChild(btnRow);
    row.appendChild(actionsTd);
    tbody.appendChild(row);
  });
  table.appendChild(tbody);
  v.appendChild(table);
  v.appendChild(h('p',{style:'color:#8A96A6;font-size:11.5px;margin-top:14px;'},["Neste protótipo, o conteúdo de ficheiros de texto (.txt) é extraído e indexado para pesquisa/IA. Outros formatos (PDF, DOCX, PPTX, XLSX) guardam apenas metadados — a extração automática de texto requer processamento no servidor, descrita na arquitetura de evolução."]));
  return v;
}
function handleUpload(e){
  const file = e.target.files[0];
  if(!file) return;
  const ext = file.name.split('.').pop().toUpperCase();
  const reader = new FileReader();
  const finish = async (content)=>{
    const doc = {id:uid(), name:file.name, category:'Outros', author:state.session.name, date:new Date().toISOString().slice(0,10), type:ext, size:(file.size/1024).toFixed(1)+' KB', content: content||'', demo:false};
    state.documents.push(doc);
    await save('documents', true, state.documents);
    logActivity('carregou o documento "'+file.name+'"');
    await save('activity', true, state.activity);
    render();
  };
  if(ext==='TXT'){ reader.onload = ()=>finish(reader.result); reader.readAsText(file); }
  else { finish(''); }
}

/* ---------- Search ---------- */
function viewSearch(){
  const v = h('div',{});
  v.appendChild(h('div',{class:'page-head'},[ h('div',{},[ h('h1',{},["Pesquisa Global"]), h('div',{class:'sub'},["Procure em toda a base de conhecimento, documentos e pesquisas"]) ]) ]));
  const box = h('div',{class:'topbar-search', style:'max-width:none;margin-bottom:20px;'});
  const input = h('input',{placeholder:'ex: hidratos no Campo Dália', value: state.pendingQuery||''});
  box.appendChild(h('span',{style:'color:#8A96A6;'},["⌕"]));
  box.appendChild(input);
  const btn = h('button',{class:'btn btn-primary btn-sm', style:'margin-left:8px;', onClick:()=>{ state.pendingQuery=input.value; render(); }},['Pesquisar']);
  const row = h('div',{style:'display:flex;gap:8px;margin-bottom:6px;'},[box,btn]);
  v.appendChild(row);

  const q = state.pendingQuery||'';
  if(!q.trim()){ v.appendChild(h('div',{class:'empty'},[ h('div',{class:'ic'},["⌕"]), "Escreva um termo para pesquisar em documentos, informações e referências." ])); return v; }
  const results = searchAll(q);
  v.appendChild(h('div',{class:'sub', style:'margin-bottom:14px;'},[results.length+" resultado(s) para “"+q+"”, por relevância"]));
  if(!results.length){ v.appendChild(h('div',{class:'empty'},["Nenhum resultado encontrado na base de conhecimento do SAAI."])); return v; }
  results.forEach(r=>{
    if(r.type==='knowledge'){
      renderKnowledgeList([r.ref], true).forEach(el=>v.appendChild(el));
    } else {
      const card = h('div',{class:'kcard'});
      card.appendChild(h('div',{class:'kcard-top'},[ h('div',{},[ h('h3',{},[r.ref.name]), h('div',{class:'kcard-meta'},['Documento · '+r.ref.author+' · '+r.ref.date]) ]), h('span',{class:'chip cat'},[r.ref.category]) ]));
      if(r.ref.content) card.appendChild(h('p',{},[r.ref.content.slice(0,220)]));
      v.appendChild(card);
    }
  });
  return v;
}

/* ---------- AI ---------- */
function viewAI(){
  const v = h('div',{});
  v.appendChild(h('div',{class:'page-head'},[ h('div',{},[ h('h1',{},["SAAI AI"]), h('div',{class:'sub'},["Responde apenas com base no conhecimento registado na plataforma, com fontes citadas"]) ]) ]));
  const wrap = h('div',{class:'chat-wrap'});
  const log = h('div',{class:'chat-log', id:'chat-log'});
  if(!state.chat.length){
    log.appendChild(h('div',{class:'msg ai'},["Olá, "+state.session.name+". Sou o assistente do SAAI. Pergunte-me sobre hidratos, incrustação, os três pilares do projeto, ou o Campo Dália — respondo com base no que a equipa já registou."]));
  }
  state.chat.forEach(m=>{
    const msg = h('div',{class:'msg '+m.role},[m.text]);
    if(m.sources && m.sources.length){
      const s = h('div',{class:'sources'},[ h('b',{},['Fontes utilizadas']) ]);
      m.sources.forEach(src=>s.appendChild(h('div',{},['• '+src])));
      msg.appendChild(s);
    }
    log.appendChild(msg);
  });
  wrap.appendChild(log);
  const suggestions = h('div',{class:'suggest-row'});
  ["Quais são os três pilares do SAAI?","Explique o problema dos hidratos no Campo Dália.","Compare hidratos e incrustação.","Que documentos temos sobre nanotecnologia?"].forEach(s=>{
    suggestions.appendChild(h('div',{class:'suggest-pill', onClick:()=>askAI(s)},[s]));
  });
  wrap.appendChild(suggestions);
  const inputRow = h('div',{class:'chat-input-row'});
  const input = h('input',{class:'input', placeholder:'Escreva a sua pergunta…', onKeydown:(e)=>{ if(e.key==='Enter' && e.target.value.trim()){ askAI(e.target.value.trim()); e.target.value=''; } }});
  inputRow.appendChild(input);
  inputRow.appendChild(h('button',{class:'btn btn-primary', onClick:()=>{ if(input.value.trim()){ askAI(input.value.trim()); input.value=''; } }},['Enviar']));
  wrap.appendChild(inputRow);
  v.appendChild(wrap);
  setTimeout(()=>{ const l=document.getElementById('chat-log'); if(l) l.scrollTop = l.scrollHeight; },0);
  return v;
}
function askAI(question){
  state.chat.push({role:'user', text:question});
  const lower = tokenize(question);
  let answer, sources=[];
  if(lower.some(t=>['pilar','pilares','três','3','tres'].includes(t))){
    answer = "O SAAI assenta em três pilares: NANO — Pele Inteligente (nanorrevestimento que reduz aderência e deposição na parede do duto), IA — Cérebro Preditivo (identificação de padrões de risco de hidratos e incrustação a partir de dados operacionais) e MICRO-DOSE — Atuação Precisa (aplicação direcionada de produtos químicos, orientada pelas previsões do sistema).";
    sources = ["Definição do projeto SAAI"];
  } else {
    const results = searchAll(question).slice(0,3);
    if(!results.length){
      answer = "Não encontrei informação suficiente na base de conhecimento do SAAI para responder com segurança. Considere adicionar uma entrada na Base de Conhecimento sobre este tema.";
    } else {
      const parts = results.map(r=> r.type==='knowledge' ? r.ref.description : (r.ref.content||('Documento '+r.ref.name)) );
      answer = "Com base no que está registado: " + parts.join(' ');
      sources = results.map(r=> r.type==='knowledge' ? (r.ref.title+' — '+r.ref.status) : ('Documento: '+r.ref.name));
    }
  }
  state.chat.push({role:'ai', text:answer, sources});
  render();
}

/* ---------- Reports ---------- */
const REPORT_TYPES = ["Relatório geral do projeto","Relatório técnico","Relatório sobre hidratos","Relatório sobre incrustação","Relatório sobre nanotecnologia","Relatório sobre IA","Relatório sobre micro-dose","Relatório sobre o Campo Dália","Relatório de progresso","Revisão bibliográfica","Relatório personalizado"];
function viewReports(){
  const v = h('div',{});
  v.appendChild(h('div',{class:'page-head'},[ h('div',{},[ h('h1',{},["Gerador de Relatórios"]), h('div',{class:'sub'},["Gera um relatório estruturado a partir do conhecimento já registado"]) ]) ]));
  const panel = h('div',{class:'panel'});
  const fTema = h('input',{class:'input', placeholder:'ex: aplicação do SAAI na prevenção de hidratos no Campo Dália'});
  const fObj = h('textarea',{class:'input', rows:2, placeholder:'Objetivo do relatório'});
  const fTipo = h('select',{class:'select'}); REPORT_TYPES.forEach(t=>fTipo.appendChild(h('option',{value:t},[t])));
  const fPag = h('input',{class:'input', type:'number', value:'5', min:'1', max:'40'});
  const fCat = h('select',{class:'select', multiple:'multiple', size:'6'}); CATEGORIES.forEach(c=>fCat.appendChild(h('option',{value:c},[c])));
  const fProf = h('select',{class:'select'}); ['Resumido','Intermédio','Aprofundado'].forEach(x=>fProf.appendChild(h('option',{value:x},[x])));
  panel.appendChild(h('div',{class:'field'},[h('label',{},['Tema']), fTema]));
  panel.appendChild(h('div',{class:'field'},[h('label',{},['Objetivo']), fObj]));
  panel.appendChild(h('div',{class:'field-row'},[
    h('div',{class:'field'},[h('label',{},['Tipo de relatório']), fTipo]),
    h('div',{class:'field'},[h('label',{},['Nº aproximado de páginas']), fPag]),
  ]));
  panel.appendChild(h('div',{class:'field-row'},[
    h('div',{class:'field'},[h('label',{},['Categorias a utilizar (opcional)']), fCat]),
    h('div',{class:'field'},[h('label',{},['Nível de profundidade']), fProf]),
  ]));
  panel.appendChild(h('button',{class:'btn btn-primary', style:'width:100%;justify-content:center;', onClick:()=>generateReport({
    tema:fTema.value.trim()||fTipo.value, objetivo:fObj.value.trim(), tipo:fTipo.value, paginas:fPag.value,
    categorias: Array.from(fCat.selectedOptions).map(o=>o.value), profundidade: fProf.value
  })},['GERAR RELATÓRIO']));
  if(state.reportProgress>0 && state.reportProgress<100){
    panel.appendChild(h('div',{class:'progress-wrap'},[ h('div',{class:'progress-bar', style:'width:'+state.reportProgress+'%'}) ]));
  }
  v.appendChild(panel);

  if(state.reportDraft){
    const outPanel = h('div',{class:'panel'});
    outPanel.appendChild(h('h2',{},[ 'Relatório gerado', h('div',{style:'display:flex;gap:8px;'},[
      h('button',{class:'btn btn-outline btn-sm', onClick:()=>downloadText(state.reportDraft.title+'.txt', state.reportDraft.text)},['⇩ Descarregar .txt'])
    ]) ]));
    outPanel.appendChild(h('div',{class:'report-out'},[state.reportDraft.text]));
    v.appendChild(outPanel);
  }

  if(state.reports.length){
    const hist = h('div',{class:'panel'});
    hist.appendChild(h('h2',{},['Relatórios anteriores']));
    state.reports.slice().reverse().slice(0,8).forEach(r=>{
      hist.appendChild(h('div',{class:'log-line'},[ h('div',{class:'t'},[r.date]), h('div',{},[ h('b',{},[r.title]), ' — gerado por '+r.author ]) ]));
    });
    v.appendChild(hist);
  }
  return v;
}
function generateReport(cfg){
  state.reportProgress = 12; render();
  setTimeout(()=>{
    let matches = searchAll(cfg.tema).filter(r=>r.type==='knowledge').map(r=>r.ref);
    if(cfg.categorias.length) matches = state.knowledge.filter(k=>cfg.categorias.includes(k.category));
    if(!matches.length) matches = state.knowledge.slice(0, 4);
    const fontes = matches.map(m=>m.title+' ('+m.status+', fonte: '+(m.source||'—')+')');
    const title = cfg.tipo+" — "+cfg.tema;
    const text =
`${title}
${'='.repeat(Math.min(70,title.length))}

RESUMO
Este relatório aborda "${cfg.tema}", no âmbito do projeto SAAI (Sistema Autônomo Angolano de Integridade), aplicado ao Campo Dália, Bloco 17. Nível de profundidade: ${cfg.profundidade}. Extensão aproximada: ${cfg.paginas} página(s).

INTRODUÇÃO
${cfg.objetivo || ('O objetivo deste relatório é sintetizar o conhecimento já registado na plataforma SAAI sobre "'+cfg.tema+'", servindo de apoio técnico à equipa do projeto.')}

DESENVOLVIMENTO
${matches.map(m=>`• ${m.title} [${m.status}]\n  ${m.content || m.description}`).join('\n\n') || 'Sem informação suficiente registada para desenvolver este tema em detalhe — recomenda-se adicionar entradas na Base de Conhecimento.'}

ANÁLISE
Os registos disponíveis situam o tema dentro dos pilares do SAAI (NANO, IA, MICRO-DOSE). Valores numéricos apresentados nos registos de origem mantêm o estado que lhes foi atribuído (ex: Hipótese, Estimativa, Simulação) e não devem ser lidos como resultados comprovados salvo indicação de "Confirmada".

RESULTADOS
${matches.length} registo(s) da base de conhecimento foram utilizados na compilação deste relatório. Não foram inventados dados fora do que está armazenado na plataforma.

CONCLUSÃO
Este relatório reflete o estado atual do conhecimento registado pela equipa SAAI sobre o tema indicado, devendo ser revisto à medida que novas informações forem adicionadas à plataforma.

REFERÊNCIAS E FONTES UTILIZADAS
${fontes.length ? fontes.map(f=>'- '+f).join('\n') : '- Nenhuma fonte específica encontrada na base de conhecimento.'}

---
Gerado por ${state.session.name} em ${nowStr()} · SAAI — protótipo de demonstração`;
    state.reportDraft = {title, text};
    state.reports.push({id:uid(), title, date:new Date().toISOString().slice(0,10), author:state.session.name});
    save('reports', true, state.reports);
    logActivity('gerou o relatório "'+title+'"');
    save('activity', true, state.activity);
    state.reportProgress = 100;
    render();
  }, 550);
}
function downloadText(filename, text){
  const blob = new Blob([text], {type:'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
}

/* ---------- Team ---------- */
function viewTeam(){
  const v = h('div',{});
  v.appendChild(h('div',{class:'page-head'},[
    h('div',{},[ h('h1',{},["Equipa SAAI"]), h('div',{class:'sub'},["Membros envolvidos no desenvolvimento do projeto"]) ]),
    h('button',{class:'btn btn-primary', onClick:()=>openTeamModal()},['+ Adicionar membro'])
  ]));
  const grid = h('div',{style:'display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px;'});
  state.team.forEach(t=>{
    const card = h('div',{class:'panel', style:'margin-bottom:0;'});
    card.appendChild(h('div',{style:'display:flex;align-items:center;gap:12px;margin-bottom:10px;'},[
      h('div',{class:'session-avatar', style:'width:44px;height:44px;font-size:15px;'},[(t.name||'?').slice(0,1).toUpperCase()]),
      h('div',{},[ h('div',{style:'font-weight:600;font-size:14px;'},[t.name]), h('div',{style:'font-size:11.5px;color:#8A96A6;'},[t.role]) ])
    ]));
    card.appendChild(h('div',{style:'font-size:12px;color:#AEB9C7;margin-bottom:4px;'},['Área: '+t.area]));
    if(t.email) card.appendChild(h('div',{style:'font-size:12px;color:#AEB9C7;'},['Email: '+t.email]));
    card.appendChild(h('div',{style:'font-size:11px;color:#8A96A6;margin-top:8px;font-family:var(--font-mono);'},['desde '+t.joined]));
    grid.appendChild(card);
  });
  v.appendChild(grid);
  return v;
}
function openTeamModal(){
  state.modal = ()=>{
    const bg = h('div',{class:'modal-bg', onClick:(e)=>{ if(e.target===bg){state.modal=null;render();} }});
    const modal = h('div',{class:'modal'});
    modal.appendChild(h('h2',{},['Adicionar membro à equipa']));
    const fName = h('input',{class:'input', placeholder:'Nome'});
    const fRole = h('input',{class:'input', placeholder:'Função (ex: Investigador — Hidratos)'});
    const fArea = h('input',{class:'input', placeholder:'Área de responsabilidade'});
    const fEmail = h('input',{class:'input', placeholder:'Email'});
    modal.appendChild(h('div',{class:'field'},[h('label',{},['Nome']), fName]));
    modal.appendChild(h('div',{class:'field'},[h('label',{},['Função']), fRole]));
    modal.appendChild(h('div',{class:'field'},[h('label',{},['Área de responsabilidade']), fArea]));
    modal.appendChild(h('div',{class:'field'},[h('label',{},['Email']), fEmail]));
    const actions = h('div',{class:'modal-actions'});
    actions.appendChild(h('button',{class:'btn btn-ghost', onClick:()=>{state.modal=null;render();}},['Cancelar']));
    actions.appendChild(h('button',{class:'btn btn-primary', onClick: async ()=>{
      if(!fName.value.trim()) return alert('Indique o nome.');
      state.team.push({id:uid(), name:fName.value.trim(), role:fRole.value.trim()||'Membro', area:fArea.value.trim()||'—', email:fEmail.value.trim(), joined:new Date().toISOString().slice(0,10), demo:false});
      await save('team', true, state.team);
      logActivity('adicionou "'+fName.value.trim()+'" à equipa');
      await save('activity', true, state.activity);
      state.modal=null; render();
    }},['Adicionar']));
    modal.appendChild(actions);
    bg.appendChild(modal);
    return bg;
  };
  render();
}

/* ---------- Activity ---------- */
function viewActivity(){
  const v = h('div',{});
  v.appendChild(h('div',{class:'page-head'},[ h('div',{},[ h('h1',{},["Histórico de Atividades"]), h('div',{class:'sub'},["Auditoria de tudo o que foi feito na plataforma"]) ]) ]));
  const panel = h('div',{class:'panel'});
  if(!state.activity.length){ panel.appendChild(h('div',{class:'empty'},['Sem atividade registada.'])); }
  state.activity.forEach(a=>{
    panel.appendChild(h('div',{class:'log-line'},[ h('div',{class:'t'},[a.time]), h('div',{},[ h('b',{},[a.who]), ' '+a.action ]) ]));
  });
  v.appendChild(panel);
  return v;
}

/* ---------- boot ---------- */
(function setFavicon(){
  const link = document.createElement('link');
  link.rel = 'icon'; link.href = LOGO_SRC;
  document.head.appendChild(link);
})();
loadAll().then(render);