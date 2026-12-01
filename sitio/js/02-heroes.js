"use strict";
/* ---------- HEROES VIEW ---------- */
function viewHeroes(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":HEROES.length+" personajes"},"Héroes jugables"),h("p",null,"Los ",String(HEROES.length)," héroes que se pueden elegir hoy. Escribe un nombre para encontrarlo al instante y presiona Enter para abrirlo, o entra a cualquiera para ver sus habilidades, sus builds y sus últimas 30 partidas ranked.")),
    srcNote()));
  const types=[...new Set(HEROES.map(x=>x.type).filter(Boolean))].sort();if(st.htype&&!types.includes(st.htype))st.htype="";
  const sort=h("select",{id:"hsort"},...[["wr","Winrate"],["m","Más jugados"],["n","Nombre"]].map(([v,t])=>h("option",{value:v,selected:st.hsort===v},t)));
  const grid=h("div",{class:"hgrid"});
  const draw=()=>{const q=norm(st.hq.trim());
    let L=HEROES.filter(x=>(!st.htype||x.type===st.htype)&&(!q||x._n.includes(q)));
    L.sort({wr:(a,b)=>wr(b.w,b.l)-wr(a.w,a.l),m:(a,b)=>b.m-a.m,n:(a,b)=>a.n.localeCompare(b.n,"es")}[st.hsort]);
    grid.replaceChildren(...L.map(x=>h("a",{class:"hcard",href:"#h-"+x.id,style:`--hc:${x.col||"var(--accent)"}`},
      h("div",{class:"pic"},x.img?h("img",{src:x.img,alt:"",loading:"lazy"}):null),
      h("div",{class:"info"},h("div",{class:"nm"},x.n),
        h("div",{class:"row"},h("span",null,x.type||"Héroe"),wrSpan(x.w,x.l)),
        splitBar(x.w,x.l,true),
        h("div",{class:"row"},h("span",null,fmtK(x.m)+" partidas"),h("span",null,(x.nb??(x.b||[]).length)+" builds"))))));
    if(!L.length)grid.replaceChildren(h("div",{class:"empty",style:"grid-column:1/-1"},"Ningún héroe coincide con \u201c"+st.hq+"\u201d. Revisa cómo se escribe; los nombres están en español latino (por ejemplo Siete, Garra Gris, Rey Rata)."));};
  sort.onchange=()=>{st.hsort=sort.value;save();draw();};
  const search=heroSearch({id:"hq",ph:"Buscar héroe por nombre o etiqueta (ej. Graves, francotirador)",value:st.hq,dropdown:false,onInput:v=>{st.hq=v;draw();}});
  const filters=h("div",{class:"filters"},search,
    types.length>1?h("div",{class:"chips",role:"group","aria-label":"Tipo de héroe"},[["","Todos"],...types.map(t=>[t,t])].map(([k,t])=>h("button",{class:"chip","aria-pressed":String(st.htype===k),onclick:e=>{st.htype=k;save();e.currentTarget.parentNode.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",String(c===e.currentTarget)));draw();}},t))):null,
    h("label",{class:"sel",for:"hsort"},"Ordenar",sort));
  app.append(heroRanking(),h("h2",{class:"sec-h"},"Todos los héroes"),filters,grid);draw();
}

/* ---------- ficha completa de items (como en el juego) ---------- */
let IDET=null,IDETV=null,ITO=null;
function loadIDet(){if(!IDET){IDET=fetch("items-detalle.json").then(r=>r.ok?r.json():{}).catch(()=>({})).then(d=>{IDETV=d;ITO=new Map();for(const [k,v] of Object.entries(d))(v.comp||[]).forEach(c=>{if(!ITO.has(c))ITO.set(c,[]);ITO.get(c).push(+k);});return d;});}return IDET;}
const SECN={passive:"Pasivo",active:"Activo",innate:"Base"};
function itemCard(it,noFoot){
  const det=IDETV&&IDETV[it.id];
  const out=[h("div",{class:"ic-h"},icon(it),h("div",{class:"ic-ht"},h("b",null,it.n),h("div",{class:"ic-cost num"},h("img",{src:"assets/wiki/soul.svg",alt:""}),fmtN(it.cost)),
    h("div",{class:"ic-sub"},SLOT[it.slot]+" · Nivel "+it.tier+(it.act?" · Activo":""))))];
  if(det){
    if(det.inn.length)out.push(h("ul",{class:"ic-inn"},det.inn.map(x=>h("li",null,inl(x)))));
    det.sec.forEach(s=>out.push(h("div",{class:"ic-sec "+s.k},
      h("div",{class:"ic-sh"},h("span",null,SECN[s.k]||s.k),s.cd?h("span",{class:"ic-cd num"},"Recarga "+s.cd):null),
      s.d?h("p",null,inl(s.d)):null,
      s.p.length?h("ul",null,s.p.map(x=>h("li",null,x))):null,
      s.big.length?h("div",{class:"ic-big"},s.big.map(([v,l,c])=>h("div",null,h("b",{class:"num"},v),h("span",null,l),c?h("small",null,"Condicional"):null))):null,
      s.dur?h("div",{class:"ic-dur num"},s.dur[1]+": "+s.dur[0]):null)));
    const from=(det.comp||[]).map(c=>ITEMS.get(c)).filter(Boolean),to=((ITO&&ITO.get(it.id))||[]).map(c=>ITEMS.get(c)).filter(Boolean);
    if(from.length||to.length)out.push(h("div",{class:"ic-comp"},
      from.length?h("div",null,h("small",null,"Se mejora desde"),from.map(z=>h("span",{class:"ic-ci "+z.slot},icon(z),z.n))):null,
      to.length?h("div",null,h("small",null,"Se mejora a"),to.map(z=>h("span",{class:"ic-ci "+z.slot},icon(z),z.n))):null));
  }else{
    const s0=it.sec[0]||{s:[],d:""};const dd=(it.sec.find(z=>z.d)||{}).d||"";
    if(s0.s.length)out.push(h("ul",{class:"ic-inn"},s0.s.slice(0,6).map(x=>h("li",null,x))));
    if(dd)out.push(h("div",{class:"ic-sec"},h("p",null,rich(dd))));
  }
  if(it.m&&!noFoot)out.push(h("div",{class:"ic-f"},"Winrate ",wrSpan(it.w,it.l),it.bt?" · se compra cerca del minuto "+Math.max(1,Math.round(it.bt/60)):""));
  return out;
}

/* ---------- ranking de héroes con podio ---------- */
if(!st.hrm)st.hrm="wr";
const HRM=[["wr","Winrate"],["m","Más jugados"],["k","Bajas"],["kda","KDA"],["dmg","Daño"],["nw","Almas"]];
function heroRanking(){
  const box=h("section",{class:"hrank"});
  const modes=[["all","Todos los rangos"],...((META.br||[]).filter(b=>TIER[b[0]]).map(b=>[b[0],b[1]]))];
  if(!modes.some(m=>m[0]===st.hrk))st.hrk="all";
  const sel=h("select",{"aria-label":"Rango"},modes.map(([k,t])=>h("option",{value:k,selected:st.hrk===k},t)));
  const tabs=h("div",{class:"seg",role:"group","aria-label":"Ordenar ranking por"},HRM.map(([k,t])=>h("button",{"aria-pressed":String(st.hrm===k),onclick:e=>{st.hrm=k;save();tabs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));draw();}},t)));
  const body=h("div");let all=false;
  const VAL={wr:r=>wr(r.w,r.l),m:r=>r.m,k:r=>r.m?r.k/r.m:0,kda:r=>(r.k+r.as)/Math.max(1,r.de),dmg:r=>r.m?(r.dmg||0)/r.m:0,nw:r=>r.m?(r.nw||0)/r.m:0};
  const FMT={wr:v=>pct(v),m:v=>fmtK(v)+" partidas",k:v=>v.toFixed(1)+" por partida",kda:v=>v.toFixed(2),dmg:v=>fmtK(v)+" por partida",nw:v=>fmtK(v)+" por partida"};
  const BIG={wr:v=>pct(v),m:v=>fmtK(v),k:v=>v.toFixed(1),kda:v=>v.toFixed(2),dmg:v=>fmtK(v),nw:v=>fmtK(v)};
  function draw(){
    const T=TIER[st.hrk]||TIER.all;const f=VAL[st.hrm];
    const R=(T&&T.rows||[]).filter(r=>HMAP.has(r.h)).map(r=>({r,x:HMAP.get(r.h),v:f(r)})).filter(z=>isFinite(z.v)&&z.v>0).sort((a,b)=>b.v-a.v);
    if(!R.length){body.replaceChildren(h("div",{class:"empty"},"Sin datos para este rango."));return;}
    const max=R[0].v,min=st.hrm==="wr"?Math.min(...R.map(z=>z.v))-.01:0;
    const card=(z,i)=>tilt3d(h("a",{class:"hp-card plate p"+(i+1)+(HCUT.has(z.x.id)?" has-cut":""),href:"#h-"+z.x.id,style:z.x.col?`--hc:${z.x.col}`:null},
      HCUT.has(z.x.id)?[h("img",{class:"hp-cut",src:"assets/heroes/"+z.x.id+"-cut-sm.webp",srcset:"assets/heroes/"+z.x.id+"-cut-sm.webp 540w, assets/heroes/"+z.x.id+"-cut.webp 1024w",sizes:"(max-width:640px) 50vw, 340px",alt:"",loading:"lazy",decoding:"async",onerror:e=>e.currentTarget.remove()}),
        heroImg(z.x,{cls:"hp-art hp-in",lazy:true,sizes:"(max-width:640px) 50vw, 340px"})]
      :heroImg(z.x,{cls:"hp-art pop3d",lazy:true,sizes:"(max-width:640px) 34vw, 260px"}),
      h("span",{class:"hp-glow","aria-hidden":"true"}),
      h("span",{class:"hp-pos"},"#"+(i+1)),h("span",{class:"hp-info"},h("b",{class:"hp-nm"},z.x.n),countUp(h("span",{class:"hp-v num"}),z.v,BIG[st.hrm]),
        h("span",{class:"hp-sub num"},pct(wr(z.r.w,z.r.l))+" WR · "+fmtK(z.r.m)+" partidas"))));
    const top=R.slice(0,3);const pod=[top[1],top[0],top[2]].filter(Boolean).map(z=>card(z,R.indexOf(z)));
    const rest=R.slice(3,all?R.length:10);
    body.replaceChildren(h("div",{class:"hpod"},pod),
      h("div",{class:"hp-list"},rest.map((z,i)=>h("a",{class:"hp-row",href:"#h-"+z.x.id},h("span",{class:"hp-n num"},String(i+4)),heroAv(z.x,true),h("b",null,z.x.n),
        h("i",{class:"hp-bar"},h("i",{style:`width:${Math.max(4,Math.round((z.v-min)/(max-min||1)*100))}%`})),h("span",{class:"hp-val num"},FMT[st.hrm](z.v)),h("span",{class:"hp-g num"},fmtK(z.r.m)+" partidas")))),
      R.length>10?h("button",{class:"btn sm",style:"margin-top:8px",onclick:()=>{all=!all;draw();}},all?"Ver menos":"Ver los "+R.length+" héroes"):null);
  }
  sel.onchange=()=>{st.hrk=sel.value;save();draw();};
  box.append(h("div",{class:"hr-head"},h("h2",{class:"sec-h",style:"margin:0;flex:1"},"Ranking de héroes"),h("label",{class:"sel"},"Rango",sel)),tabs,body);draw();
  return box;
}

/* ---------- récords del héroe en el parche ---------- */
function heroRecords(x){
  const box=h("div",{class:"recs"},h("div",{class:"loading",style:"padding:20px 0"},"Cargando récords…"));
  const since=(META.patch&&META.patch.d)||META.since||Math.floor(Date.now()/1000)-30*86400;
  const R=[["max_kills_per_match","Más bajas en una partida",v=>fmtN(v)],["max_player_damage_per_match","Más daño a héroes en una partida",v=>fmtK(v)],["max_net_worth_per_match","Más almas en una partida",v=>fmtK(v)]];
  Promise.all([...R.map(([k])=>api("/analytics/scoreboards/players?sort_by="+k+"&hero_id="+x.id+"&min_unix_timestamp="+since+"&limit=8",900000).catch(()=>[])),loadHidden()]).then(async res=>{
    const hid=res.pop();const L=res.map(a=>(Array.isArray(a)?a:[]).filter(r=>!hid.has(r.account_id)).slice(0,5));
    const ids=[...new Set(L.flat().map(r=>r.account_id))];
    let P=new Map();try{(await api("/players/steam?account_ids="+ids.join(","),900000)||[]).forEach(p=>P.set(p.account_id,p));}catch(e){}
    box.replaceChildren(...R.map(([k,t,f],i)=>h("div",{class:"rec"},h("div",{class:"rec-h"},t),
      L[i].length?h("ol",null,L[i].map((r,j)=>{const p=P.get(r.account_id)||{};return h("li",null,h("span",{class:"rec-n num"},String(j+1)),
        h("a",{class:"rec-p",href:"#p-"+r.account_id},h("span",{class:"lp-av"},p.avatar?h("img",{src:p.avatar,alt:"",loading:"lazy"}):null),h("span",null,p.personaname||("Cuenta "+r.account_id))),h("b",{class:"num"},f(r.value)));})):h("div",{class:"empty",style:"padding:12px"},"Sin datos todavía."))));
  });
  return box;
}

/* ---------- cómo juegan los Eternos ---------- */
function eternalSection(x){
  const c=x.cmp;if(!c||!c.e||!c.a)return null;
  const LB=["Bajas por partida","Muertes por partida","Asistencias por partida","Almas","Daño a héroes","Daño recibido","Last hits","Daño a objetivos"];
  const rows=LB.map((l,i)=>{const a=c.a[i],e=c.e[i];if(!a)return null;const d=e/a-1;const good=i===1?d<=0:d>=0;
    const w=Math.min(1,Math.abs(d)/.5)*50;
    return h("div",{class:"et-row"},h("span",{class:"et-l"},l),h("span",{class:"et-track"},h("i",{class:"et-mid"}),h("i",{class:"et-bar "+(good?"g":"b"),style:d>=0?`left:50%;width:${w}%`:`right:50%;width:${w}%`})),
      h("span",{class:"et-v num "+(good?"g":"b")},(d>=0?"+":"−")+Math.round(Math.abs(d)*100)+" %"),h("span",{class:"et-raw num"},(i<3?e.toFixed(1):fmtK(e))+" vs "+(i<3?a.toFixed(1):fmtK(a))));}).filter(Boolean);
  return h("section",null,h("h3",{class:"sec-h"},"Cómo juegan a "+x.n+" los Eternos"),
    h("p",{class:"sec-p"},"Promedio por partida de los jugadores de rango Eterno con "+x.n+" contra el promedio de "+x.n+" en todos los rangos, en el parche actual · "+fmtN(c.n)+" partidas de Eternos."),
    h("div",{class:"card et"},rows),
    h("p",{class:"note"},"Verde: hacen más (o mueren menos) que el promedio. Rojo: hacen menos (o mueren más)."));
}

/* ---------- HERO PAGE (pestañas) ---------- */
const HTABS=[["","Resumen"],["builds","Builds"],["jugadores","Mejores jugadores"],["historia","Historia"]];
let LORE=null,HV_LAST=null;
function loadLore(){if(!LORE){LORE=fetch("lore.json").then(r=>r.ok?r.json():{}).catch(()=>({}));}return LORE;}
if(!st.hrk)st.hrk="all";if(!st.hb||typeof st.hb!=="object")st.hb={};if(!st.hreg)st.hreg="NAmerica";
function icoSearch(){const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");s.innerHTML='<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>';return s;}
function heroRoute(id,tab){return "h-"+id+(tab?"-"+tab:"");}
function viewHero(id,tab){
  tab=tab||"";
  const prevY=scrollY;const x=HMAP.get(id);const app=$("#app");app.replaceChildren();
  if(!x){app.append(h("a",{class:"back",href:"#heroes"},"← Todos los héroes"),h("div",{class:"empty"},"No encontré ese héroe. Regresa a la lista."));return;}
  app.style.setProperty("--hc",x.col||"var(--accent)");
  if(typeof setAmb==="function")setAmb(x.col);
  {const ac=heroAccent(x.col);if(ac){app.style.setProperty("--accent",ac);app.style.setProperty("--brass-line","color-mix(in srgb,"+ac+" 38%,#151a18)");app.classList.add("hero-tint");}}
  if(!x._full){app.append(h("div",{class:"loading"},"Cargando "+x.n+"…"));loadHero(id).then(()=>{if(CUR===heroRoute(id,tab))viewHero(id,tab);}).catch(e=>app.replaceChildren(h("div",{class:"empty"},"No se pudo cargar "+x.n+" ("+e.message+"). Recarga la página.")));return;}
  const sameHero=HV_LAST===id;HV_LAST=id;
  app.append(h("div",{class:"qsearch",style:"justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"},h("a",{class:"back",href:"#heroes",style:"margin:0"},"← Todos los héroes"),
    h("div",{class:"hact"},favBtn(st.fav.h.includes(x.id),()=>toggleFavH(x.id),"Guardar a "+x.n+" en favoritos"),
      h("button",{class:"btn sm hq-tog",type:"button","aria-expanded":"false","aria-label":"Buscar otro héroe",onclick:e=>{const b=e.currentTarget,o=b.closest(".hact").classList.toggle("sopen");b.setAttribute("aria-expanded",String(o));if(o){const i=b.closest(".hact").querySelector(".hsearch input");if(i)i.focus();}}},
        ico("search")),
      shareBtn("Comparte a "+x.n+".",()=>x.n+" en DLK.GG · "+pct(wr(x.w,x.l))+" de victorias en el parche actual · tier "+((TIER.all&&TIER.all.rows.find(r=>r.h===x.id)||{}).t||"—")),
      heroSearch({id:"hq2",ph:"Ir a otro héroe…"}))));
  app.append(heroHeader(x),heroStats(x));
  const tier=(TIER.all&&TIER.all.rows.find(r=>r.h===x.id)||{}).t;
  const mini=h("a",{class:"ht-mini",href:"#"+heroRoute(x.id,tab),"aria-label":"Volver arriba: "+x.n,onclick:e=>{e.preventDefault();window.scrollTo({top:0,behavior:RMOTION.matches?"auto":"smooth"});}},
    h("img",{src:"assets/heroes/"+x.id+"-carta.webp",alt:"",onerror:e=>{e.currentTarget.onerror=null;if(x.img)e.currentTarget.src=x.img;}}),h("b",null,x.n),tier?h("span",{class:"ht-tier tc-"+tier},tier):null);
  const tabs=h("nav",{class:"htabs","aria-label":"Secciones de "+x.n},mini,HTABS.map(([k,t])=>h("a",{href:"#"+heroRoute(x.id,k),class:k===tab?"on":null,"aria-current":k===tab?"page":null},t)));
  app.append(tabs);
  // cabecera fija: al bajar y dejar de ver la portada del héroe, las pestañas muestran su retrato, nombre y tier
  {const hd=app.querySelector(".hhero");if(hd&&"IntersectionObserver" in window){const io=new IntersectionObserver(es=>{if(!tabs.isConnected){io.disconnect();return;}tabs.classList.toggle("stuck",!es[0].isIntersecting);},{rootMargin:"-"+((($("header.top")||{}).offsetHeight||0)+60)+"px 0px 0px 0px"});io.observe(hd);}}
  const body=h("div",{class:"htab"});app.append(body);
  if(tab==="builds")tabBuilds(x,body);else if(tab==="jugadores")tabPlayers(x,body);else if(tab==="historia")tabLore(x,body);else tabSummary(x,body);
  if(sameHero){const y=tabs.getBoundingClientRect().top+scrollY-(($("header.top")||{}).offsetHeight||0)-6;window.scrollTo(0,Math.min(prevY,y));}else window.scrollTo(0,0);
}
function heroHeader(x){
  const art="assets/heroes/"+x.id+"-fondo.webp",card="assets/heroes/"+x.id+"-carta.webp";
  const t=(TIER.all&&TIER.all.rows.find(r=>r.h===x.id)||{}).t;
  const big=HREND.has(x.id);
  return h("section",{class:"hhero"+(big?" has-art":"")},
    h("img",{class:"hh-bg",src:art,alt:"",onerror:e=>e.currentTarget.remove()}),
    // con arte de cuerpo completo: el personaje va grande a la derecha y sale por arriba de la portada
    big?h("div",{class:"hh-art"},heroImg(x,{alt:"Arte de "+x.n,big:true,sizes:"(max-width:760px) 92vw, 620px"})):null,
    h("div",{class:"hh-in"},
      big?null:h("div",{class:"hh-card"},heroImg(x,{alt:"Retrato de "+x.n,sizes:"(max-width:640px) 40vw, 260px"})),
      h("div",{class:"hh-info"},
        h("div",{class:"kick"},[t?"Tier "+t:null,x.type,x.gun,x.cx?("Complejidad "+"◆".repeat(x.cx)+"◇".repeat(Math.max(0,3-x.cx))):null].filter(Boolean).join(" · ")),
        h("h1",null,x.n),
        x.role?h("p",{class:"role"},rich(x.role)):null,
        h("div",{class:"tags"},x.tags.map(z=>h("span",null,z))),
        x.ab&&x.ab.length?h("div",{class:"hh-ab"},h("div",{class:"cap2"},"Habilidades"),h("div",{class:"hh-abrow"},x.ab.slice(0,4).map((a,i)=>h("a",{class:"hh-abi",href:"#"+heroRoute(x.id,""),onclick:()=>{HV_SCROLL="hab";},title:a.n},
          h("span",{class:"hh-abimg"},a.img?h("img",{src:a.img,alt:""}):null,h("b",null,String(i+1))),h("span",null,a.n))))):null)));
}
let HV_SCROLL=null;
function heroStats(x){
  const box=h("section",{class:"hstats"});
  const modes=[["all","Todos los rangos"],...((META.br||[]).filter(b=>TIER[b[0]]).map(b=>[b[0],b[1]]))];
  if(!modes.some(m=>m[0]===st.hrk))st.hrk="all";
  const sel=h("select",{"aria-label":"Rango de las estadísticas"},modes.map(([k,t])=>h("option",{value:k,selected:st.hrk===k},t)));
  const cells=h("div",{class:"hs-cells"});
  const fill=()=>{
    const T=TIER[st.hrk]||TIER.all;const rows=(T&&T.rows||[]).filter(r=>HMAP.has(r.h));const r=rows.find(z=>z.h===x.id);
    const src=r||{w:x.w,l:x.l,m:x.m,k:x.k,de:x.de,as:x.as,dmg:x.dmg};const m=src.m||0;
    const w=wr(src.w,src.l);const pos=r?rows.indexOf(r)+1:null;
    let trend=null;
    if(st.hrk==="all"&&x.tr&&x.tr.length>=4){const s=a=>a.reduce((q,[w2,l2])=>[q[0]+w2,q[1]+l2],[0,0]);const A=s(x.tr.slice(-2)),B=s(x.tr.slice(-4,-2));
      if(A[0]+A[1]>0&&B[0]+B[1]>0)trend=(wr(A[0],A[1])-wr(B[0],B[1]))*100;}
    cells.replaceChildren(
      h("div",{class:"hs-c"},h("div",{class:"k"},"Winrate"),countUp(h("div",{class:"v",style:`color:var(${w>=.5?"--win":"--loss"})`}),w,pct),
        pos?h("div",{class:"hs-sub"},h("span",null,"#"+pos+" de "+rows.length),h("i",{class:"hs-bar"},h("i",{style:`width:${Math.round((1-(pos-1)/Math.max(1,rows.length-1))*100)}%`}))):null,
        trend!=null?h("div",{class:"hs-sub "+(trend>=0?"up":"down")},ico(trend>=0?"up":"down"),(trend>=0?"+":"")+trend.toFixed(1)+" pts en 2 semanas"):null),
      h("div",{class:"hs-c"},h("div",{class:"k"},"Pick rate"),r&&r.pr!=null?countUp(h("div",{class:"v"}),r.pr,pct):h("div",{class:"v"},"—"),h("div",{class:"hs-sub"},"de todas las partidas")),
      h("div",{class:"hs-c"},h("div",{class:"k"},"KDA"),m?countUp(h("div",{class:"v kda"}),(src.k+src.as)/Math.max(1,src.de),v=>v.toFixed(2)):h("div",{class:"v kda"},"—"),
        m?h("div",{class:"hs-sub num"},h("span",{class:"kda-k"},(src.k/m).toFixed(1))," / ",h("span",{class:"kda-d"},(src.de/m).toFixed(1))," / ",h("span",{class:"kda-a"},(src.as/m).toFixed(1))):null),
      h("div",{class:"hs-c"},h("div",{class:"k"},"Daño a héroes"),m&&src.dmg?countUp(h("div",{class:"v"}),src.dmg/m,fmtK):h("div",{class:"v"},"—"),h("div",{class:"hs-sub"},"promedio por partida")),
      h("div",{class:"hs-c"},h("div",{class:"k"},"Partidas"),countUp(h("div",{class:"v"}),m,fmtK),h("div",{class:"hs-sub"},"en el parche actual")));
  };
  sel.onchange=()=>{st.hrk=sel.value;save();fill();};
  box.append(h("label",{class:"hs-rank"},h("span",{class:"k"},"Estadísticas de"),sel),cells);fill();
  return box;
}
/* sección plegable: usa el título de la sección como encabezado */
function fold(node,hint){
  const hh=node.querySelector(".sec-h");const t=hh?hh.textContent:"Ver más";if(hh)hh.remove();
  return h("details",{class:"fold"},h("summary",null,h("span",{class:"fold-t"},t),hint?h("span",{class:"fold-h"},hint):null),h("div",{class:"fold-b"},node));
}
function tabSummary(x,app){
  {const g=guideBox(x);if(g)app.append(g);}
  app.append(perfSection(x));
  {const n=matchupSection(x);if(n)app.append(n);}
  if(x.ab.length){
    app.append(h("h3",{class:"sec-h",id:"hab"},"Habilidades"));
    app.append(h("div",{class:"legend"},h("span",null,"Tipo de daño y escalado según los datos del juego. La fórmula se lee como base + coeficiente × tu estadística:"),
      h("span",{class:"dmg"},["spirit","weapon","melee","boons"].map(s=>h("span",{class:"s-"+s},SCALE[s])))));
    app.append(h("div",{class:"abil"},x.ab.map((a,i)=>abilCard(a,i))));
  }
  {const F=[[phaseSection(x),"En qué fase de la partida gana más"],[eternalSection(x),"Qué hacen distinto los mejores jugadores"],[laneSection(x),"Contra quién le va mejor y peor en la línea"],[patchSection(x),"Lo que cambió Valve en los últimos parches"]].filter(z=>z[0]);
   if(F.length)app.append(h("section",{class:"more-an"},h("h3",{class:"sec-h"},"Más análisis"),h("p",{class:"sec-p"},"Toca un tema para abrirlo."),F.map(([n,d])=>fold(n,d))));}
  app.append(h("div",{class:"hnext"},h("a",{class:"btn primary",href:"#"+heroRoute(x.id,"builds")},"Ver builds y ruta de compra →"),h("a",{class:"btn",href:"#"+heroRoute(x.id,"jugadores")},"Mejores jugadores con "+x.n)));
  if(HV_SCROLL){const id=HV_SCROLL;HV_SCROLL=null;setTimeout(()=>{const el=document.getElementById(id);if(el)el.scrollIntoView({behavior:"smooth",block:"start"});},60);}
}
/* --- Builds --- */
const AP_COST=[0,1,2,5];
function buildItemsOrdered(x,b){
  const HIT=new Map((x.it||[]).map(r=>[r.i,r]));const seen=new Set();const L=[];
  b.c.forEach(c=>c.i.forEach(i=>{if(!seen.has(i)&&ITEMS.has(i)){seen.add(i);const r=HIT.get(i);const it=ITEMS.get(i);L.push({i,it,t:(r&&r.t)||it.bt||0,w:r?r.w:null,l:r?r.l:null});}}));
  return L.sort((a,b2)=>a.t-b2.t);
}
function buildPath(x,b){
  const L=buildItemsOrdered(x,b);const hw=wr(x.w,x.l);
  const PH=[["Línea","0 – 10 min",0,600],["Mitad","10 – 22 min",600,1320],["Final","22+ min",1320,1e9]];
  let n=0;
  return h("div",{class:"bpath"},PH.map(([t,rng,a,z],pi)=>{const R=L.filter(r=>r.t>=a&&r.t<z);
    return h("div",{class:"bp-col p"+pi},h("div",{class:"bp-h"},h("b",null,t),h("span",null,rng)),
      R.length?h("ol",{class:"bp-list"},R.map(r=>{n++;const w2=r.w!=null?wr(r.w,r.l):null;
        return h("li",null,h("span",{class:"bp-n num"},String(n)),h("button",{class:"ico "+r.it.slot,"data-item":r.i,"aria-label":r.it.n,onclick:()=>openItem(r.i)},r.it.img?h("img",{src:r.it.img,alt:""}):""),
          h("span",{class:"bp-nm"},r.it.n),h("span",{class:"bp-st num"},h("b",null,r.t?"~"+Math.max(1,Math.round(r.t/60))+" min":"—"),w2!=null?h("small",{style:`color:var(${w2>=hw?"--win":"--loss"})`},pct(w2)):null));})):h("div",{class:"empty",style:"padding:14px"},"Sin items en esta etapa."));}));
}
function skillGrid(x,ao){
  if(!ao||!ao.length)return h("div",{class:"empty"},"Esta build no indica orden de habilidades.");
  const N=ao.length;const lvl=[0,0,0,0];
  const grid=h("div",{class:"sgrid",style:`--n:${N}`});
  grid.append(h("span",{class:"sg-corner"}),...ao.map((_,j)=>h("span",{class:"sg-col num"+((j+1)%4===0?" hl":"")},String(j+1))));
  [0,1,2,3].forEach(k=>{const a=x.ab[k];
    grid.append(h("span",{class:"sg-ab"},abilImg(a,"sm"),h("span",null,a?a.n:"Habilidad "+(k+1))));
    ao.forEach(([kk,l],j)=>{grid.append(kk===k?h("span",{class:"sg-cell "+(l?"up":"un"),title:(l?"Mejora "+l+" · cuesta "+AP_COST[l]+" punto"+(AP_COST[l]>1?"s":""):"Desbloquear")},l?"◆"+AP_COST[l]:"◆"):h("span",{class:"sg-cell"}));});
  });
  return h("div",{class:"sgwrap"},grid,h("div",{class:"sg-leg"},h("span",null,h("i",{class:"sg-cell un"},"◆")," Desbloqueo"),h("span",null,h("i",{class:"sg-cell up"},"◆1")," Mejora (costo en puntos)")));
}
function tabBuilds(x,app){
  if(!x.b||!x.b.length){app.append(h("div",{class:"empty"},"No hay builds con suficientes partidas registradas para este héroe."));}
  else{
    const B=x.b.slice().sort((a,b)=>b.m-a.m);
    let cur=B.find(b=>b.id===st.hb[x.id])||B[0];
    const chips=h("div",{class:"bchips",role:"group","aria-label":"Elige una build"});
    const holder=h("div");
    const draw=()=>{
      chips.querySelectorAll("button").forEach(bt=>bt.setAttribute("aria-pressed",String(+bt.dataset.b===cur.id)));
      const w2=wr(cur.w,cur.l);
      holder.replaceChildren(
        h("div",{class:"bp-meta"},h("div",null,h("div",{class:"cap2"},"Build seleccionada"),h("h3",{class:"bp-title"},cur.n),
          h("div",{class:"when num"},fmtK(cur.m)+" partidas · ",h("b",{style:`color:var(${w2>=wr(x.w,x.l)?"--win":"--loss"})`},pct(w2))," de victorias · versión "+cur.v+" · actualizada "+date(cur.u)+" · ID en el juego "+cur.id)),
          buildActions(x,cur)),
        h("h3",{class:"sec-h"},"Ruta de compra"),
        h("p",{class:"sec-p"},"Los items de esta build en el orden en que los jugadores de "+x.n+" suelen comprarlos: minuto promedio de compra y winrate de quienes lo compran (verde si supera el "+pct(wr(x.w,x.l))+" del héroe)."),
        buildPath(x,cur),
        h("h3",{class:"sec-h"},"Orden de habilidades"),
        h("p",{class:"sec-p"},"Cada columna es un punto que gastas, en orden. Desbloquear no cuesta puntos; las mejoras cuestan 1, 2 y 5."),
        skillGrid(x,cur.ao));
    };
    B.slice(0,6).forEach(b=>chips.append(h("button",{class:"bchip","data-b":b.id,title:b.n,onclick:()=>{cur=b;st.hb[x.id]=b.id;save();draw();}},h("span",null,b.n),h("small",{class:"num"},fmtK(b.m)))));
    app.append(h("h3",{class:"sec-h"},"Builds de "+x.n),h("p",{class:"sec-p"},"Las builds de la comunidad más jugadas con "+x.n+" en los últimos 30 días. Elige una para ver su ruta de compra y su orden de habilidades."),chips,holder);
    draw();
    app.append(h("h3",{class:"sec-h"},"Todas las builds"));
    const bs=h("select",{id:"bsort"},...[["m","Más jugadas"],["wr","Mejor winrate"],["u","Actualizadas hace poco"]].map(([v,t])=>h("option",{value:v,selected:st.bsort===v},t)));
    const blist=h("div",{class:"blist"});
    bs.onchange=()=>{st.bsort=bs.value;save();renderBuilds(x,blist);};
    app.append(h("div",{class:"bhead"},h("label",{class:"sel",for:"bsort"},"Ordenar builds",bs),h("span",{class:"src num"},"Total en estas builds: "+fmtK(x.b.reduce((s,b)=>s+b.m,0))+" partidas")),blist);
    renderBuilds(x,blist);
  }
  {const n=itemStageSection(x);if(n)app.append(n);}
  if(x.it.length){
    app.append(h("h3",{class:"sec-h"},"Items en "+x.n));
    app.append(h("p",{class:"sec-p"},"Winrate de los jugadores de "+x.n+" que compraron cada item, comparado con el winrate general del héroe ("+pct(wr(x.w,x.l))+"). Los items que se compran tarde suelen salir más altos porque aparecen en partidas largas que ya iban ganadas."));
    const is=h("select",{id:"hisort"},...[["wr","Mejor winrate"],["m","Pick rate"]].map(([v,t])=>h("option",{value:v,selected:st.isort===v},t)));
    const tw=h("div",{class:"tablewrap"});
    is.onchange=()=>{st.isort=is.value;save();renderHeroItems(x,tw);};
    app.append(h("div",{class:"bhead"},h("label",{class:"sel",for:"hisort"},"Ordenar",is)),tw);
    renderHeroItems(x,tw);
  }
}
/* --- Mejores jugadores --- */
async function heroLeaders(hid,reg){
  const lb=await api("/leaderboard/"+reg+"/"+hid,900000);const E=((lb&&lb.entries)||[]).slice(0,20);
  if(!E.length)return [];
  const cand=[...new Set(E.flatMap(e=>(e.possible_account_ids||[]).slice(0,30)))];
  const since=Math.floor(Date.now()/1000)-30*86400;
  let hs=[];try{hs=await api("/players/hero-stats?account_ids="+cand.join(",")+"&hero_ids="+hid+"&min_unix_timestamp="+since,900000)||[];}catch(e){}
  const by=new Map((Array.isArray(hs)?hs:[]).map(r=>[r.account_id,r]));
  const rows=E.map(e=>{const c=(e.possible_account_ids||[]);const best=c.map(a=>by.get(a)).filter(Boolean).sort((a,b)=>b.matches_played-a.matches_played)[0];
    return {rank:e.rank,name:e.account_name,id:best?best.account_id:(c.length===1?c[0]:null),m:best?best.matches_played:null,w:best?best.wins:null};});
  const ids=rows.map(r=>r.id).filter(Boolean);
  const [pf,rk]=await Promise.allSettled([api("/players/steam?account_ids="+ids.join(","),900000),api("/players/rank?account_ids="+ids.join(","),900000)]);
  const P=new Map(((pf.status==="fulfilled"&&pf.value)||[]).map(p=>[p.account_id,p]));const K=new Map(((rk.status==="fulfilled"&&rk.value)||[]).map(p=>[p.account_id,p]));
  rows.forEach(r=>{const p=P.get(r.id);if(p){r.av=p.avatarmedium||p.avatar;}const k=K.get(r.id);if(k)r.badge=k.badge;});
  return rows;
}
function tabPlayers(x,app){
  const regs=Object.keys(REGN);
  const seg=h("div",{class:"seg",role:"group","aria-label":"Región"},regs.map(r=>h("button",{"aria-pressed":String(st.hreg===r),onclick:e=>{st.hreg=r;save();seg.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));load();}},REGN[r])));
  const box=h("div");
  app.append(h("h3",{class:"sec-h"},"Mejores jugadores de "+x.n),h("p",{class:"sec-p"},"La tabla oficial de los mejores con "+x.n+" en cada región, con su rango actual y sus partidas con el héroe en los últimos 30 días. Toca a un jugador para ver su perfil."),seg,box);
  let tok=0;
  function load(){const my=++tok;box.replaceChildren(h("div",{class:"loading",style:"padding:30px 0"},"Cargando la tabla de "+REGN[st.hreg]+"…"));
    Promise.all([heroLeaders(x.id,st.hreg),loadHidden()]).then(([R,hid])=>{if(my!==tok)return;R=R.filter(r=>!(r.id&&hid.has(r.id)));
      if(!R.length){box.replaceChildren(h("div",{class:"empty"},"Todavía no hay tabla de "+x.n+" en "+REGN[st.hreg]+"."));return;}
      const link=(r,kids)=>r.id?h("a",{class:"lp",href:"#p-"+r.id},kids):h("span",{class:"lp"},kids);
      const av=r=>h("span",{class:"lp-av"},r.av?h("img",{src:r.av,alt:"",loading:"lazy"}):h("span",null,(r.name||"?").slice(0,1).toUpperCase()));
      const stat=r=>r.m?[h("b",{style:`color:var(${r.w/r.m>=.5?"--win":"--loss"})`},pct(r.w/r.m)),h("span",null,fmtN(r.m)+" partidas")]:[h("span",{class:"when"},"Sin partidas recientes")];
      box.replaceChildren(
        h("div",{class:"lp-top"},R.slice(0,3).map(r=>link(r,[h("span",{class:"lp-pos"},"#"+r.rank),av(r),h("span",{class:"lp-nm"},r.name||"Jugador"),r.badge?rankBadge(r.badge):null,h("span",{class:"lp-st num"},...stat(r))]))),
        R.length>3?h("div",{class:"lp-list"},R.slice(3).map(r=>{const p=r.m?r.w/r.m:0;return link(r,[h("span",{class:"lp-pos num"},String(r.rank)),av(r),h("span",{class:"lp-nm"},r.name||"Jugador"),r.badge?rankBadge(r.badge):h("span"),
          h("span",{class:"lp-wr num"},r.m?h("b",{style:`color:var(${p>=.5?"--win":"--loss"})`},pct(p)):h("span",{class:"when"},"—"),h("i",{class:"hs-bar"},h("i",{style:`width:${Math.round(Math.min(1,(r.m||0)/Math.max(...R.map(z=>z.m||0),1))*100)}%`}))),
          h("span",{class:"lp-m num"},r.m?fmtN(r.m)+" partidas":"")]);})):null,
        h("p",{class:"note"},"Tabla oficial de "+REGN[st.hreg]+" vía deadlock-api.com, en vivo. Las partidas y el winrate son de los últimos 30 días con "+x.n+"."));})
      .catch(e=>{if(my===tok)box.replaceChildren(h("div",{class:"empty"},"No se pudo cargar la tabla ("+e.message+"). Intenta de nuevo en un momento."));});}
  load();
  app.append(h("h3",{class:"sec-h"},"Récords con "+x.n+" en este parche"),h("p",{class:"sec-p"},"Las mejores partidas individuales con "+x.n+" desde el último parche grande."),heroRecords(x));
  if(x.rc&&x.rc.length){
    app.append(h("h3",{class:"sec-h"},"Últimas "+x.rc.length+" partidas ranked con "+x.n));
    app.append(h("p",{class:"sec-p"},"Las partidas ranked más recientes de cualquier jugador con "+x.n+" registradas al "+date(META.gen)+", con la build en el orden en que se compró y el orden de habilidades."));
    app.append(recentSummary(x.rc),h("div",{class:"mlist"},x.rc.map(m=>matchCard(x,m))));
  }
}
/* --- Historia --- */
function tabLore(x,app){
  const holder=h("div",null,h("div",{class:"loading"},"Cargando…"));app.append(holder);
  loadLore().then(L=>{const t=L[x.id]||L[String(x.id)];
    holder.replaceChildren(h("article",{class:"lore frame"},
      h("div",{class:"lore-txt"},h("div",{class:"cap2"},"Expediente · "+x.n),h("h2",null,x.n),
        t?h("div",{class:"lore-p"},t.replace(/([.!?…])\s+(?=[A-ZÁÉÍÓÚÑ¿¡“"])/g,"$1\n").split("\n").reduce((acc,s)=>{const last=acc[acc.length-1];if(last&&last.length<260)acc[acc.length-1]=last+" "+s;else acc.push(s);return acc;},[]).map(p=>h("p",null,p))):h("p",{class:"when"},"El juego todavía no trae la historia de este héroe."),
        h("dl",{class:"lore-dl"},
          h("div",null,h("dt",null,"Etiquetas"),h("dd",null,h("span",{class:"tags"},x.tags.map(z=>h("span",null,z))))),
          x.type?h("div",null,h("dt",null,"Tipo"),h("dd",null,x.type)):null,
          x.cx?h("div",null,h("dt",null,"Complejidad"),h("dd",null,"◆".repeat(x.cx)+"◇".repeat(Math.max(0,3-x.cx))+" "+(["","Fácil","Media","Difícil"][x.cx]||""))):null,
          x.gun?h("div",null,h("dt",null,"Arma"),h("dd",null,x.gun)):null),
        x.play?h("p",{class:"lore-play"},rich(x.play)):null,
        h("p",{class:"note"},"Historia oficial del juego en español latino.")),
      h("div",{class:"lore-art"},h("img",{src:"assets/heroes/"+x.id+"-carta.webp",alt:"Retrato de "+x.n,onerror:e=>{e.currentTarget.onerror=null;if(x.img)e.currentTarget.src=x.img;}}))));});
}

const SCALE={spirit:"Poder espiritual",weapon:"Daño de arma",melee:"Cuerpo a cuerpo",boons:"Nivel del héroe"};
const DMG={spirit:"Daño espiritual",weapon:"Daño de arma",melee:"Daño cuerpo a cuerpo"};
function abilCard(a,i){
  const sc=a.sc||[], dt=a.dt||[];
  const srcs=[...new Set(sc.map(l=>l.s))];
  const badges=dt.map(t=>h("span",{class:"s-"+t},DMG[t]));
  if(!dt.length)badges.push(h("span",{class:"s-none"},sc.length?"Sin daño directo":"Utilidad · no escala"));
  return h("div",null,
    h("div",{class:"ah"},
      h("span",{class:"aimg"},a.img?h("img",{src:a.img,alt:"",width:38,height:38,loading:"lazy"}):null),
      h("div",{style:"min-width:0"},h("div",{class:"k"},i===3?"DEFINITIVA":"HABILIDAD "+(i+1)),h("div",{class:"n"},a.n))),
    h("div",{class:"dmg","aria-label":"Tipo de daño"},badges),
    sc.length?h("div",{class:"scal"},
      h("div",{class:"cap"},"Escala con "+srcs.map(s=>SCALE[s].toLowerCase()).join(" y ")),
      h("ul",null,sc.map(l=>h("li",{class:"s-"+l.s},l.t)))):null,
    a.d?h("p",null,rich(a.d)):null);
}
function renderBuilds(x,box){
  box.replaceChildren();
  if(!x.b.length){box.append(h("div",{class:"empty"},"No hay builds con suficientes partidas registradas para este héroe."));return;}
  const L=x.b.slice().sort({m:(a,b)=>b.m-a.m,wr:(a,b)=>wr(b.w,b.l)-wr(a.w,a.l),u:(a,b)=>(b.u||0)-(a.u||0)}[st.bsort]);
  const herowr=wr(x.w,x.l);
  L.forEach((b,idx)=>{
    const card=h("div",{class:"build","data-open":"false"});
    const det=h("div",{class:"bdet",hidden:true});
    const btn=h("button",{"aria-expanded":"false",onclick:()=>{const o=card.dataset.open!=="true";card.dataset.open=String(o);btn.setAttribute("aria-expanded",String(o));det.hidden=!o;if(o&&!det.childElementCount)fillBuild(b,det,x);}},
      h("span",{class:"rank"},String(idx+1)),
      h("span",{class:"bnw"},heroAv(x),h("span",{style:"min-width:0"},h("span",{class:"bn"},b.n),h("span",{class:"bm num",style:"display:block"},"Versión "+b.v+" · actualizada "+date(b.u)+" · "+(wr(b.w,b.l)>=herowr?"+":"")+((wr(b.w,b.l)-herowr)*100).toFixed(1)+" pts vs. el héroe"))),
      h("span",{class:"bar"},splitBar(b.w,b.l),wlLine(b.w,b.l)),
      h("span",{class:"cnt"},h("b",null,fmtK(b.m)),"partidas · "+fmtK(b.p)+" jug."),
      h("span",{class:"chev","aria-hidden":"true"},ico("chevR")));
    card.append(btn,det);box.append(card);
  });
}
function fillBuild(b,det,x){
  det.append(buildActions(x,b));
  if(b.d)det.append(h("p",{class:"desc"},b.d+(b.d.length>=360?"…":"")));
  det.append(h("div",{class:"bm num"},(b.m?fmtN(b.w)+" victorias · "+fmtN(b.l)+" derrotas · ":"")+"ID de build "+b.id+" (búscalo en el juego)"));
  det.append(h("div",{class:"cat"},h("div",{class:"cn"},"Orden de habilidades"),b.ao&&b.ao.length?abilityPlan(x,b.ao):h("div",{class:"when"},"Esta build no indica orden de habilidades.")));
  for(const c of b.c){det.append(h("div",{class:"cat"},h("div",{class:"cn"},c.n),
    h("div",{class:"its"},c.i.map(id=>{const it=ITEMS.get(id);if(!it)return null;
      return h("button",{class:"ico mini "+it.slot,"data-item":id,"aria-label":it.n,onclick:()=>openItem(id)},it.img?h("img",{src:it.img,alt:""}):it.n.slice(0,2));}))));}
  if(!b.c.length)det.append(h("div",{class:"empty"},"Esta build no trae items guardados."));
}
function renderHeroItems(x,tw){
  tw.replaceChildren();const hw=wr(x.w,x.l);
  const minM=Math.max(300,x.m*0.01);
  let L=x.it.filter(r=>ITEMS.has(r.i)&&r.m>=minM);
  L.sort(st.isort==="m"?(a,b)=>b.m-a.m:(a,b)=>wr(b.w,b.l)-wr(a.w,a.l));L=L.slice(0,20);
  tw.append(h("table",null,h("thead",null,h("tr",null,h("th",null,"Item"),h("th",null,"Tipo"),h("th",{class:"r",title:"% de las partidas de este héroe en las que se compra"},"Pick rate"),h("th",{class:"r"},"Winrate"),h("th",{class:"r"},"vs. héroe"))),
    h("tbody",null,L.map(r=>{const it=ITEMS.get(r.i);const d=wr(r.w,r.l)-hw;
      return h("tr",null,h("td",null,h("button",{class:"it-cell",onclick:()=>openItem(r.i)},icon(it),h("span",null,it.n))),
        h("td",null,SLOT[it.slot]+" · Nv "+it.tier),h("td",{class:"r num"},pct(r.m/x.m),h("small",{class:"when",style:"display:block"},fmtK(r.m))),h("td",{class:"r"},wrSpan(r.w,r.l)),
        h("td",{class:"r num delta "+(d>=0?"up":"dn")},(d>=0?"+":"")+(d*100).toFixed(1)+" pts"));}))));
}
