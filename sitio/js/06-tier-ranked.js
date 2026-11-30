"use strict";
/* ---------- TIER LIST ---------- */
function viewTier(){
  const app=$("#app");app.replaceChildren();
  if(st.tmode==="high")st.tmode="all";
  const T=TIER[st.tmode]||TIER.all;
  const P=META.patch||{};
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":"Parche del "+date((META.patch||{}).d)},"Tier List"),h("p",null,"Héroes ordenados del mejor al peor en el parche actual, ",
      P.u?h("a",{href:P.u,target:"_blank",rel:"noopener",style:"color:var(--accent)"},P.n):P.n," (",date(P.d),"). Se ordenan por winrate ajustado: a los héroes con pocas partidas se les acerca al 50 % para que una racha corta no los suba de más.")),
    srcNote(T&&T.since)));
  const seg=h("div",{class:"seg",role:"group","aria-label":"Rango de las partidas"},
    [["all","Todos los rangos"],...(META.br||[]).map(([k,n])=>[k,n])].map(([k,t])=>h("button",{"aria-pressed":String(st.tmode===k),onclick:()=>{st.tmode=k;save();viewTier();}},t)));
  app.append(h("div",{class:"filters"},seg,h("span",{class:"src"},"S = 12 % mejor · A = siguiente 22 % · B = 32 % del medio · C = 22 % · D = 12 % más bajo")));
  if(!T){app.append(h("div",{class:"empty"},"No hay datos de tier list."));return;}
  for(const t of ["S","A","B","C","D"]){
    const rows=T.rows.filter(r=>r.t===t&&HMAP.has(r.h));
    app.append(h("div",{class:"tierrow tc-"+t+(t==="S"?" plate":"")},h("div",{class:"tl"},h("div",null,t)),
      h("div",{class:"hs"},rows.map(r=>{const x=HMAP.get(r.h);
        return h("a",{class:"ttile",href:"#h-"+x.id,style:x.col?`--hc:${x.col}`:null},h("span",{class:"tpic"},x.img?h("img",{src:x.img,alt:"",loading:"lazy"}):null),
          h("span",{class:"nm"},x.n),h("span",{class:"sm num"},"WR ",wrSpan(r.w,r.l)),h("span",{class:"sm num",style:"display:block"},"pick "+pct(r.pr)));}))));
  }
  app.append(h("h3",{class:"sec-h"},"Detalle"));
  app.append(h("div",{class:"tablewrap"},h("table",null,
    h("thead",null,h("tr",null,h("th",null,"#"),h("th",null,"Tier"),h("th",null,"Héroe"),h("th",{class:"r"},"Winrate"),h("th",null,"Tendencia (14 sem.)"),h("th",{class:"r"},"Partidas"),h("th",{class:"r"},"Pick rate"),st.tmode==="all"?h("th",{class:"r"},"Ban rate"):null,h("th",{class:"r"},"K / M / A"))),
    h("tbody",null,T.rows.filter(r=>HMAP.has(r.h)).map((r,i)=>{const x=HMAP.get(r.h);const m=r.m||1;
      return h("tr",null,h("td",{class:"num"},String(i+1)),h("td",null,h("span",{class:"tpill tc-"+r.t},r.t)),
        h("td",null,h("a",{class:"hname",href:"#h-"+x.id},heroAv(x,true),x.n)),
        h("td",{class:"r"},wrSpan(r.w,r.l)),h("td",null,sparkline(x)),h("td",{class:"r num"},fmtK(r.m)),h("td",{class:"r num"},pct(r.pr)),
        st.tmode==="all"?h("td",{class:"r num"},r.ban!=null?pct(r.ban):"—"):null,
        h("td",{class:"r num"},[r.k,r.de,r.as].map(v=>(v/m).toFixed(1)).join(" / ")));})))));
}

/* ---------- RANKED ---------- */
function viewRanked(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":"5 regiones"},"Clasificación Ranked"),h("p",null,"Las tablas de posiciones oficiales de las 5 regiones del juego. Busca un héroe para ver el top 10 de esa región y toca a cualquier jugador para ver su rango, su historial y sus builds con ese héroe.")),
    srcNote(null,true)));
  const regs=Object.keys(REGN);
  app.append(h("div",{class:"filters"},h("div",{class:"seg",role:"group","aria-label":"Región"},
    regs.map(r=>h("button",{"aria-pressed":String(st.reg===r),onclick:()=>{st.reg=r;st.rpos=1;save();viewRanked();}},REGN[r]))),
    heroSearch({id:"rq",ph:"Buscar los mejores jugadores de un héroe…",onPick:x=>{st.rhero=x.id;st.rpos=1;save();renderPro();}})));
  const left=h("div",{id:"pro"});
  const right=h("div",{class:"card"});
  app.append(h("div",{class:"rgrid"},left,right));
  renderPro();
  // general leaderboard
  const top=LB[st.reg]||[];
  right.append(h("h3",null,"Top 100 · "+REGN[st.reg]));
  const fq=h("input",{type:"search",id:"lq",placeholder:"Filtrar por nombre",value:st.lq,"aria-label":"Filtrar jugadores por nombre",style:"width:100%;background:var(--bg);border:1px solid var(--line);border-radius:4px;color:var(--fg);padding:8px 10px;font:inherit;margin-bottom:8px"});
  const box=h("div",{class:"gtable"});
  const draw=()=>{const q=norm(fq.value);box.replaceChildren(h("table",{class:"lbl"},h("tbody",null,
    top.filter(e=>!q||norm(e.n).includes(q)).map(e=>h("tr",{class:e.r===1?"top1":""},h("td",{class:"pos num"},String(e.r)),h("td",{class:"who"},e.n),
      h("td",{class:"hhc"},h("div",{class:"hh"},e.h.map(id=>{const x=HMAP.get(id);return x?h("a",{href:"#h-"+id,title:x.n,"aria-label":x.n},heroAv(x,true)):null;}))))))));
    if(!box.querySelector("tr"))box.append(h("div",{class:"empty"},"Nadie del top 100 coincide con ese nombre."));};
  fq.oninput=()=>{st.lq=fq.value;draw();};
  right.append(fq,box,h("p",{class:"note"},"Los íconos son los héroes que más juega cada jugador. Se actualiza cada 3 horas; última vez: "+dtm(META.gen)+"."));
  draw();
}
function renderPro(){
  const box=$("#pro");if(!box)return;box.replaceChildren();
  const x=HMAP.get(st.rhero)||HEROES[0];
  const sel=h("select",{id:"rhero","aria-label":"Héroe"},...HEROES.slice().sort((a,b)=>a.n.localeCompare(b.n,"es")).map(y=>h("option",{value:y.id,selected:y.id===x.id},y.n)));
  sel.onchange=()=>{st.rhero=+sel.value;st.rpos=1;save();renderPro();};
  const head=h("div",{class:"pro",style:"margin-bottom:4px"},heroAv(x),h("div",{style:"min-width:0;flex:1"},h("div",{class:"crown"},"Los 10 mejores por héroe · "+REGN[st.reg]),h("h3",{style:"margin:0"},x.n)),sel);
  const card=h("div",{class:"card frame",style:`--hc:${x.col||"var(--accent)"}`},head);
  box.append(card);
  const M=RANKED[st.reg];
  if(!M){card.append(h("div",{class:"loading",style:"padding:30px 0"},"Cargando perfiles de "+REGN[st.reg]+"…"));
    loadRanked(st.reg).then(()=>renderPro()).catch(e=>{card.querySelector(".loading")?.remove();card.append(h("div",{class:"empty"},"No se pudieron cargar los perfiles ("+e.message+")."));});return;}
  const rec=M.get(x.id);
  if(!rec||!rec.top.length){card.append(h("div",{class:"empty"},"Todavía no hay tabla de "+x.n+" en "+REGN[st.reg]+". Prueba con otra región."));return;}
  const e=rec.top.find(t=>t.r===(st.rpos||1))||rec.top[0];
  const prof=h("div",{id:"profile"});
  const p=e.p;
  prof.append(h("div",{class:"pro"},h("div",{style:"min-width:0"},h("div",{class:"crown"},"#"+e.r+" con "+x.n+" · "+REGN[st.reg]),h("div",{class:"pn"},e.n)),
    p&&p.badge?rankBadge(p.badge,true):null,
    p?h("div",{class:"recsum",style:"margin:0"},h("span",{class:"num"},fmtN(p.tm)+" partidas con "+x.n+" · "),wrSpan(p.tw,p.tm-p.tw),h("span",null," de victorias")):null));
  if(!p)prof.append(h("div",{class:"empty"},"Este jugador tiene su historial privado o no hay partidas registradas."));
  else if(p.ms.length){prof.append(h("h3",{style:"font-size:18px;margin-top:6px"},"Sus últimas "+p.ms.length+" partidas con "+x.n),recentSummary(p.ms),matchTable(p.ms));}
  else prof.append(h("div",{class:"empty"},"No hay partidas recientes registradas de este jugador con "+x.n+"."));
  card.append(prof);
  card.append(h("h3",{style:"font-size:18px;margin-top:18px"},"Top 10 de "+x.n+" · "+REGN[st.reg]),h("p",{class:"note",style:"margin:-4px 0 8px"},"Toca un jugador para ver su perfil."));
  card.append(h("table",{class:"lbl"},h("tbody",null,rec.top.map(t=>{const q=t.p;
    const go=()=>{st.rpos=t.r;save();renderPro();const pf=$("#profile");if(pf)pf.scrollIntoView({behavior:"smooth",block:"start"});};
    return h("tr",{class:"pick"+(t.r===e.r?" sel":"")+(t.r===1?" top1":""),tabindex:"0",role:"button","aria-label":"Ver el perfil de "+t.n,onclick:go,onkeydown:ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();go();}}},
      h("td",{class:"pos num"},String(t.r)),h("td",{class:"who"},t.n),h("td",{class:"rkc"},q&&q.badge?rankBadge(q.badge):h("span",{class:"when"},"—")),
      h("td",{class:"wrc num"},q&&q.tm?wrSpan(q.tw,q.tm-q.tw):"—"));}))));
}
function srcNote(since,lbOnly){return h("div",{class:"src"},"Datos de ",h("a",{href:"https://deadlock-api.com",target:"_blank",rel:"noopener"},"deadlock-api.com"),
  lbOnly?" · clasificación al "+date(META.gen):" · partidas del "+date(since||META.since)+" al "+date(META.gen));}
