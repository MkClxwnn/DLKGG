import sys
SRC, JS, CSS, OUT = sys.argv[1:5]
s = open(SRC, encoding='utf-8').read()
js = open(JS, encoding='utf-8').read(); css = open(CSS, encoding='utf-8').read()
def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count: raise SystemExit(f'expected {count} got {n}: {old[:80]!r}')
    s = s.replace(old, new)

rep('<title>DLK.GG</title>', '<title>DLK.GG</title>\n<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 64 64%22%3E%3Cpath d=%22M32 3L61 32L32 61L3 32Z%22 fill=%22%230d1211%22 stroke=%22%23c9a25b%22 stroke-width=%223%22/%3E%3Cpath d=%22M32 19L37 32L32 45L27 32Z%22 fill=%22%23c9a25b%22/%3E%3C/svg%3E">')
rep('</style>', css + '\n</style>')
# header: own logo, new nav items, skip link, live stamp
rep('<div class="wrap">', '<button class="skip" id="skip">Saltar al contenido</button>\n<div class="wrap">')
rep('<a class="brand" href="#inicio" aria-label="DLK.GG, inicio"><img src="assets/logo.webp" alt="" width="38" height="38">', '<a class="brand" href="#inicio" aria-label="DLK.GG, inicio"><span id="logo-h"></span>')
rep('<small id="stamp">Cargando datos…</small>', '<small id="stamp" class="live">Cargando datos…</small>')
rep('        <a href="#mapa" data-tab="mapa">Mapa</a>\n', '        <a href="#mapa" data-tab="mapa">Mapa</a>\n        <a href="#crear" data-tab="crear">Crear build</a>\n        <a href="#favoritos" data-tab="favoritos" class="favlink" aria-label="Favoritos" title="Favoritos">★</a>\n')
BN = '''  <nav class="bnav" aria-label="Secciones">
    <a href="#inicio" data-tab="inicio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>Inicio</a>
    <a href="#heroes" data-tab="heroes"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>Héroes</a>
    <a href="#tier" data-tab="tier"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h6"/></svg>Tier</a>
    <a href="#tracker" data-tab="tracker"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/></svg>Tracker</a>
    <a href="#crear" data-tab="crear"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 9-9 9-9-9z"/><path d="M12 8v8M8 12h8"/></svg>Crear</a>
    <button type="button" id="bmore"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>Más</button>
  </nav>
'''
rep('  <main id="app">', BN + '  <main id="app" tabindex="-1">')
rep('<span>Datos: <a href="https://deadlock-api.com" target="_blank" rel="noopener">deadlock-api.com</a></span></footer>',
    '<span class="foot-links"><a href="#privacidad">Privacidad y aviso legal</a><span>Datos: <a href="https://deadlock-api.com" target="_blank" rel="noopener">deadlock-api.com</a></span></span></footer>')
# tooltips on item icons
rep('function icon(it,cls){return h("span",{class:"ico "+it.slot+(cls?" "+cls:"")},', 'function icon(it,cls){return h("span",{class:"ico "+it.slot+(cls?" "+cls:""),"data-item":it.id},')
rep('return h("button",{class:"ico "+it.slot,title:it.n,"aria-label":it.n,onclick:()=>openItem(id)}', 'return h("button",{class:"ico "+it.slot,"data-item":id,"aria-label":it.n,onclick:()=>openItem(id)}')
rep('return h("button",{class:"ico mini "+it.slot,title:it.n,"aria-label":it.n,onclick:()=>openItem(id)}', 'return h("button",{class:"ico mini "+it.slot,"data-item":id,"aria-label":it.n,onclick:()=>openItem(id)}')
# hero grid build count
rep('h("span",null,x.b.length+" builds")', 'h("span",null,(x.nb??(x.b||[]).length)+" builds")')
# hero page: lazy load + new sections
rep('''  app.style.setProperty("--hc",x.col||"var(--accent)");
  const kda=''', '''  app.style.setProperty("--hc",x.col||"var(--accent)");
  if(!x._full){app.append(h("div",{class:"loading"},"Cargando "+x.n+"…"));loadHero(id).then(()=>{if(location.hash==="#h-"+id)viewHero(id);}).catch(e=>app.replaceChildren(h("div",{class:"empty"},"No se pudo cargar "+x.n+" ("+e.message+"). Recarga la página.")));return;}
  const kda=''')
rep('h("a",{class:"back",href:"#heroes",style:"margin:0"},"← Todos los héroes"),heroSearch({id:"hq2",ph:"Ir a otro héroe…"})',
    'h("a",{class:"back",href:"#heroes",style:"margin:0"},"← Todos los héroes"),h("div",{class:"hact"},favBtn(st.fav.h.includes(x.id),()=>toggleFavH(x.id),"Guardar a "+x.n+" en favoritos"),shareBtn("Comparte a "+x.n+".",()=>x.n+" en DLK.GG · "+pct(wr(x.w,x.l))+" de victorias en el parche actual · tier "+((TIER.all&&TIER.all.rows.find(r=>r.h===x.id)||{}).t||"—")),heroSearch({id:"hq2",ph:"Ir a otro héroe…"}))')
rep('  {const ps=phaseSection(x);if(ps)app.append(ps);}', '  {const g=guideBox(x);if(g)app.append(g);}\n  app.append(perfSection(x));\n  {const ps=phaseSection(x);if(ps)app.append(ps);}\n  for(const f of [matchupSection,laneSection]){const n=f(x);if(n)app.append(n);}')
rep('  app.append(blist);renderBuilds(x,blist);', '  app.append(blist);renderBuilds(x,blist);\n  {const n=itemStageSection(x);if(n)app.append(n);}')
rep('''    renderHeroItems(x,tw);
  }
  window.scrollTo(0,0);''', '''    renderHeroItems(x,tw);
  }
  {const n=patchSection(x);if(n)app.append(n);}
  window.scrollTo(0,0);''')
rep('  if(b.d)det.append(h("p",{class:"desc"},b.d+(b.d.length>=360?"…":"")));', '  det.append(buildActions(x,b));\n  if(b.d)det.append(h("p",{class:"desc"},b.d+(b.d.length>=360?"…":"")));')
rep('h("div",{class:"cap"},"Rivales"),teamRow(m.en||[])));', 'h("div",{class:"cap"},"Rivales"),teamRow(m.en||[]),m.md?h("a",{class:"btn sm mc-more",href:"#m-"+m.id+"-"+x.id},"Ver partida completa →"):null));')
rep('"Las partidas ranked más recientes de cualquier jugador con "+x.n+" registradas al "+date(META.gen)+". Cada una muestra la build en el orden en que se compró, el orden en que subió sus habilidades, su equipo y el equipo rival."',
    '"Las partidas ranked más recientes de cualquier jugador con "+x.n+" registradas al "+date(META.gen)+". Cada una muestra la build en el orden en que se compró, el orden en que subió sus habilidades, su equipo y el equipo rival. Las que dicen “Ver partida completa” traen el marcador de los 12 jugadores, las almas por minuto y el mapa de muertes."')
# home
rep('h("div",{class:"home-logo"},h("img",{src:"assets/logo.webp",alt:"",width:84,height:84}),', 'h("div",{class:"home-logo"},logoSVG(84),')
rep('  const cards=[\n', '  {const f=homeFavs();if(f)app.append(f);}\n  app.append(homeNew());\n  const cards=[\n')
rep('''    h("p",{class:"note"},"Según todas las partidas desde el inicio del parche. La tier list completa tiene a los "+HEROES.length+" héroes.")));''',
    '''    h("p",{class:"note"},"Según todas las partidas desde el inicio del parche. La tier list completa tiene a los "+HEROES.length+" héroes.")));
  app.append(homeCommunity());''')
rep('["#tracker","Tracker","Busca a los mejores jugadores y mira sus últimas partidas, héroes y builds."', '["#crear","Crear build","Arma tu build con la tienda completa, mira su costo y compártela."')
# tier list brackets + trend column
rep('[["all","Todos los rangos"],["high","Oráculo o más"]].map(', '[["all","Todos los rangos"],...(META.br||[]).map(([k,n])=>[k,n])].map(')
rep('  const T=TIER[st.tmode]||TIER.all;', '  if(st.tmode==="high")st.tmode="all";\n  const T=TIER[st.tmode]||TIER.all;')
rep('h("th",{class:"r"},"Winrate"),h("th",{class:"r"},"Partidas"),h("th",{class:"r"},"Pick rate")', 'h("th",{class:"r"},"Winrate"),h("th",null,"Tendencia (14 sem.)"),h("th",{class:"r"},"Partidas"),h("th",{class:"r"},"Pick rate")')
rep('h("td",{class:"r"},wrSpan(r.w,r.l)),h("td",{class:"r num"},fmtK(r.m)),h("td",{class:"r num"},pct(r.pr))', 'h("td",{class:"r"},wrSpan(r.w,r.l)),h("td",null,sparkline(x)),h("td",{class:"r num"},fmtK(r.m)),h("td",{class:"r num"},pct(r.pr))')
# tracker steam box
rep('''    h("div",{class:"tgrid2"},res,prof));''', '''    steamBox(),
    h("div",{class:"tgrid2"},res,prof));''')
# inject module + router
rep('/* ---------- ROUTER ---------- */', js + '\n/* ---------- ROUTER ---------- */')
rep('''  const tab=hs.startsWith("h-")||hs==="heroes"?"heroes":["tier","ranked","mapa","items","tracker"].includes(hs)?hs:"inicio";
  document.querySelectorAll("nav.tabs a").forEach(''', '''  closeSheet();itip.hidden=true;
  const tab=hs.startsWith("h-")||hs==="heroes"||hs.startsWith("m-")?"heroes":hs.startsWith("crear")?"crear":["tier","ranked","mapa","items","tracker","favoritos","privacidad"].includes(hs)?hs:"inicio";
  document.querySelectorAll("nav.tabs a,nav.bnav a").forEach(''')
rep('if(hs.startsWith("h-"))viewHero(+hs.slice(2));else', 'if(hs.startsWith("m-")){const [mid,hid]=hs.slice(2).split("-");viewMatch(+mid,+hid||0);}else if(hs.startsWith("crear")){const c=hs.slice(6);if(c){const p=parseCode(decodeURIComponent(c));if(p){st.plan=p;save();}}viewPlanner();window.scrollTo(0,0);}else if(hs==="favoritos")viewFavs();else if(hs==="privacidad")viewPrivacy();\n  else if(hs.startsWith("h-"))viewHero(+hs.slice(2));else')
rep('window.addEventListener("hashchange",route);', '''window.addEventListener("hashchange",route);
$("#logo-h").append(logoSVG(38));
$("#skip").addEventListener("click",()=>{const a=$("#app");a.focus();a.scrollIntoView();});
$("#bmore").addEventListener("click",moreSheet);''')
rep('fetch("data.json")', 'fetch("core.json")')
rep('$("#stamp").textContent=HEROES.length+" héroes · "+ITEMS.size+" items · al "+date(META.gen);', '$("#stamp").textContent="Al día · "+date(META.gen);$("#stamp").title="Datos del "+date(META.gen)+". Con servidor propio se actualizarían solos cada hora.";')
open(OUT, 'w', encoding='utf-8').write(s)
print('ok', len(s))
