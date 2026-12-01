"use strict";
/* ---------- BIBLIOTECA DE BUILDS (comunidad en vivo, pros y las tuyas) ---------- */
if(!["com","pro","mis"].includes(st.bt))st.bt="com";if(typeof st.bh!=="number")st.bh=0;
if(!st.bsc)st.bsc="weekly_favorites";if(st.blang==null)st.blang="";if(!st.bpreg)st.bpreg="NAmerica";
const BSORT=[["weekly_favorites","Populares esta semana"],["favorites","Más favoritas de siempre"],["updated_at","Recién actualizadas"],["published_at","Nuevas"]];
const BLANG=[["","Todos los idiomas"],["SpanishLatinAmerica","Español (Latinoamérica)"],["SpanishSpain","Español (España)"],["English","Inglés"]];
const toSec=t=>typeof t==="number"?t:(Date.parse(String(t).replace(" ","T")+(String(t).includes("Z")?"":"Z"))/1000)||0;
function ago(u){const s=Date.now()/1000-u;if(s<3600)return "hace "+Math.max(1,Math.round(s/60))+" min";if(s<86400)return "hace "+Math.round(s/3600)+" h";return "hace "+Math.round(s/86400)+" d";}

// build del API → mismo formato que las builds de hero/ID.json
function apiBuild(r){const hb=r.hero_build||{};const sig=HMAP.has(hb.hero_id)?sigOf(hb.hero_id):[];const det=hb.details||{};
  const c=(det.mod_categories||[]).map(k=>({n:String(k.name||"Items").trim().slice(0,60)||"Items",i:(k.mods||[]).map(m=>m.ability_id).filter(i=>ITEMS.has(i))})).filter(k=>k.i.length);
  const ao=[],lv=[0,0,0,0];
  for(const cc of ((det.ability_order||{}).currency_changes)||[]){const k=sig.indexOf(cc.ability_id);if(k<0||(cc.delta||0)>=0)continue;
    if(cc.currency_type===2)ao.push([k,0]);else if(cc.currency_type===1&&lv[k]<3){lv[k]++;ao.push([k,lv[k]]);}}
  return {id:hb.hero_build_id,h:hb.hero_id,n:String(hb.name||"").trim().slice(0,90)||("Build "+hb.hero_build_id),d:String(hb.description||"").trim().slice(0,360),
    v:hb.version,u:hb.last_updated_timestamp,a:hb.author_account_id,fw:r.num_weekly_favorites,f:r.num_favorites,c,ao};}

function libCard(b,idx){const x=HMAP.get(b.h);if(!x)return null;
  const card=h("div",{class:"build lib","data-open":"false"});const det=h("div",{class:"bdet",hidden:true});
  const all=[...new Set(b.c.flatMap(c=>c.i))];const fav=st.bsc==="weekly_favorites"?b.fw:b.f;
  const btn=h("button",{"aria-expanded":"false",onclick:()=>{const o=card.dataset.open!=="true";card.dataset.open=String(o);btn.setAttribute("aria-expanded",String(o));det.hidden=!o;if(o&&!det.childElementCount)fillBuild(b,det,x);}},
    h("span",{class:"rank"},String(idx+1)),
    h("span",{class:"bnw"},heroAv(x),h("span",{style:"min-width:0"},h("span",{class:"bn"},b.n),h("span",{class:"bm num",style:"display:block"},x.n+" · versión "+b.v+" · actualizada "+date(b.u)))),
    h("span",{class:"bl-its"},all.slice(0,7).map(i=>icon(ITEMS.get(i),"mini")),all.length>7?h("small",{class:"num"},"+"+(all.length-7)):null),
    h("span",{class:"cnt"},fav!=null?[h("b",null,fmtK(fav)),st.bsc==="weekly_favorites"?"favs. semana":"favoritos"]:[h("b",null,String(all.length)),"items"]),
    h("span",{class:"chev","aria-hidden":"true"},ico("chevR")));
  card.append(btn,det);return card;}

// selector de héroe con retratos y buscador
function heroPicker(val,withAll,on,compact){
  const L=HEROES.slice().sort((a,b)=>a.n.localeCompare(b.n,"es"));let cur=val;
  const set=id=>{cur=id;box.querySelectorAll("[data-h]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.h===cur)));lab.textContent=cur?HMAP.get(cur).n:"Todos los héroes";
    if(compact){drawQuick();open(false);}on(id);};
  const q=h("input",{type:"search",class:"hp-q",placeholder:"Buscar héroe…","aria-label":"Buscar héroe"});
  const all=withAll?h("button",{class:"hp-all","data-h":"0","aria-pressed":String(!cur),onclick:()=>set(0)},"Todos"):null;
  const btn=(x,cls)=>h("button",{class:cls||"hp-h","data-h":x.id,"aria-pressed":String(x.id===cur),title:x.n,"aria-label":x.n,
    style:x.col?"--hc:"+x.col:null,onclick:()=>set(x.id)},x.img?h("img",{src:x.img,alt:"",loading:"lazy"}):x.n.slice(0,2));
  const grid=h("div",{class:"hp-grid",role:"group","aria-label":"Héroes"},L.map(x=>btn(x)));
  const lab=h("span",{class:"hp-lab"},cur?HMAP.get(cur).n:"Todos los héroes");
  let quick=null,tog=null;
  const open=v=>{if(!compact)return;grid.hidden=!v;tog.setAttribute("aria-expanded",String(v));tog.firstChild.textContent=v?"Ocultar héroes":"Ver los "+L.length+" héroes";};
  function drawQuick(){if(!quick)return;
    const top=HEROES.slice().sort((a,b)=>b.m-a.m).slice(0,7);if(cur&&!top.some(x=>x.id===cur))top.unshift(HMAP.get(cur));
    quick.replaceChildren(...top.slice(0,8).map(x=>btn(x)));}
  if(compact){quick=h("div",{class:"hp-quick",role:"group","aria-label":"Héroes más jugados"});
    tog=h("button",{class:"hp-more",type:"button","aria-expanded":"false",onclick:()=>open(grid.hidden)},"Ver los "+L.length+" héroes",ico("chevD"));drawQuick();grid.hidden=true;}
  q.oninput=()=>{const t=norm(q.value);if(compact&&t)open(true);grid.querySelectorAll(".hp-h").forEach(b=>{b.hidden=!!t&&!HMAP.get(+b.dataset.h)._n.includes(t);});};
  q.onkeydown=e=>{if(e.key==="Enter"){const b=grid.querySelector(".hp-h:not([hidden])");if(b)b.click();}};
  const box=h("div",{class:"hpick"+(compact?" compact":"")},h("div",{class:"hp-top"},q,all,quick,tog,h("span",{class:"hp-sel"},"Mostrando: ",lab)),grid);
  return box;}

function viewBuilds(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro bl-intro"},h("div",null,h("h1",{"data-eyebrow":"Biblioteca"},"Builds de Deadlock"),
    h("p",null,"Las builds publicadas en el juego por la comunidad, lo que compran ahorita los mejores jugadores de cada región y las builds que tú armaste o guardaste. Elige un héroe o búscalo por nombre.")),
    st.bt!=="pro"?h("button",{class:"bl-pro",onclick:()=>{st.bt="pro";save();viewBuilds();}},h("span",{class:"bl-pro-i","aria-hidden":"true"},ico("star")),h("span",null,h("b",null,"Builds de pros"),h("small",null,"Lo que compran los mejores"))):null));
  const T=[["com","Comunidad"],["pro","Pros"],["mis","Mis builds"]];
  const tabs=h("div",{class:"seg",role:"group","aria-label":"Tipo de builds"},T.map(([k,t])=>h("button",{"aria-pressed":String(st.bt===k),onclick:()=>{st.bt=k;save();viewBuilds();}},t)));
  const body=h("div",{class:"blib"});app.append(tabs,body);
  if(st.bt==="pro")libPros(body);else if(st.bt==="mis")libMine(body);else libCommunity(body);
}

function libCommunity(body){
  let start=0,tok=0,q="";const list=h("div",{class:"blist"}),more=h("div",{class:"bmore"});
  const sort=h("select",{"aria-label":"Ordenar"},BSORT.map(([k,t])=>h("option",{value:k,selected:st.bsc===k},t)));
  const lang=h("select",{"aria-label":"Idioma"},BLANG.map(([k,t])=>h("option",{value:k,selected:st.blang===k},t)));
  const srch=h("input",{type:"search",placeholder:"Buscar por nombre de la build…","aria-label":"Buscar build"});
  sort.onchange=()=>{st.bsc=sort.value;save();load(true);};lang.onchange=()=>{st.blang=lang.value;save();load(true);};
  let tm;srch.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{q=srch.value.trim();load(true);},450);};
  body.append(heroPicker(st.bh,true,v=>{st.bh=v;save();load(true);},true),h("div",{class:"filters"},h("label",{class:"sel"},"Ordenar",sort),h("label",{class:"sel"},"Idioma",lang),srch),list,more,
    h("p",{class:"note"},"En vivo desde las builds publicadas en el juego (vía deadlock-api.com). Copia el ID de la build y búscalo en la pestaña de builds del juego."));
  async function load(reset){const my=++tok;if(reset){start=0;list.replaceChildren(h("div",{class:"loading",style:"padding:30px 0"},"Cargando builds…"));}
    more.replaceChildren();
    const p=new URLSearchParams({only_latest:"true",sort_by:st.bsc,sort_direction:"desc",limit:"20",start:String(start)});
    if(st.bh)p.set("hero_id",st.bh);if(q)p.set("search_name",q);if(st.blang)p.set("build_language",st.blang);
    let rows;try{rows=await api("/builds?"+p,600000);}catch(e){if(my!==tok)return;list.replaceChildren(emptyBox("No se pudieron cargar las builds. Puede ser un problema momentáneo de la API.",()=>load(true)));return;}
    if(my!==tok)return;if(reset)list.replaceChildren();
    const B=(Array.isArray(rows)?rows:[]).map(apiBuild).filter(b=>HMAP.has(b.h));
    B.forEach((b,i)=>{const c=libCard(b,start+i);if(c)list.append(c);});
    if(!list.childElementCount)list.append(emptyBox("No hay builds con esos filtros.",st.bh?()=>{st.bh=0;save();viewBuilds();}:null,"Ver builds de todos los héroes"));
    start+=(rows||[]).length;
    if((rows||[]).length===20)more.append(h("button",{class:"btn",onclick:()=>load(false)},"Cargar más builds"));}
  load(true);
}

async function proBuilds(hid,reg){
  const [L,hidden]=await Promise.all([heroLeaders(hid,reg),loadHidden()]);
  const by=new Map(L.filter(r=>r.id&&!hidden.has(r.id)).map(r=>[r.id,r]));if(!by.size)return [];
  const since=Math.floor(Date.now()/1000)-21*86400;
  const rows=await api("/matches/metadata?account_ids="+[...by.keys()].join(",")+"&hero_ids="+hid+"&only_filtered_players=true&include_player_items=true&include_player_kda=true&include_player_info=true&include_info=true&order_by=start_time&order_direction=desc&limit=40&min_unix_timestamp="+since,600000);
  const seen=new Map(),out=[],sig=sigOf(hid);
  for(const m of Array.isArray(rows)?rows:[])for(const p of m.players||[]){
    if(+p.hero_id!==hid||!by.has(+p.account_id))continue;const n=seen.get(+p.account_id)||0;if(n>=2)continue;
    const it=finalItemsOf(p.items);if(it.length<4)continue;seen.set(+p.account_id,n+1);
    out.push({pl:by.get(+p.account_id),mid:+m.match_id,t:toSec(m.start_time),d:+m.duration_s||0,win:m.winning_team===p.team,k:p.kills,de:p.deaths,a:p.assists,nw:p.net_worth,it,ao:abilityOrderOf(p.items,sig)});}
  return out.sort((a,b)=>a.pl.rank-b.pl.rank||b.t-a.t);
}
function libPros(body){
  if(!HMAP.has(st.bh))st.bh=(TIER.all&&TIER.all.rows&&TIER.all.rows[0]&&TIER.all.rows[0].h)||HEROES[0].id;
  const box=h("div");let tok=0;
  const regs=h("div",{class:"seg",role:"group","aria-label":"Región"},Object.keys(REGN).map(r=>h("button",{"aria-pressed":String(st.bpreg===r),onclick:e=>{st.bpreg=r;save();regs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));load();}},REGN[r])));
  body.append(heroPicker(st.bh,false,v=>{st.bh=v;save();load();},true),h("div",{class:"filters"},regs),box,
    h("p",{class:"note"},"Los jugadores del top 20 de cada héroe en la tabla oficial de la región y sus partidas de las últimas 3 semanas con ese héroe. Items finales en el orden en que los compraron (sin los que vendieron)."));
  async function load(){const my=++tok;const x=HMAP.get(st.bh);
    box.replaceChildren(h("div",{class:"loading",style:"padding:30px 0"},"Buscando las partidas de los mejores "+x.n+" de "+REGN[st.bpreg]+"…"));
    let R;try{R=await proBuilds(x.id,st.bpreg);}catch(e){R=null;}
    if(my!==tok)return;
    if(!R){box.replaceChildren(emptyBox("No se pudo consultar ahora. Puede ser un problema momentáneo de la API.",()=>route()));return;}
    if(!R.length){box.replaceChildren(h("div",{class:"empty"},"Los mejores "+x.n+" de "+REGN[st.bpreg]+" no lo han jugado en las últimas 3 semanas. Prueba con otra región."));return;}
    box.replaceChildren(h("div",{class:"prbl"},R.map(r=>proCard(x,r))));}
  load();
}
function proCard(x,r){
  const its=h("div",{class:"its"},r.it.map(id=>{const it=ITEMS.get(id);return h("button",{class:"ico mini "+it.slot,"data-item":id,"aria-label":it.n,onclick:()=>openItem(id)},it.img?h("img",{src:it.img,alt:""}):it.n.slice(0,2));}));
  const toPlan=()=>{st.plan={h:x.id,it:r.it.slice(0,MAXI).map((id,i)=>[id,i<4?"1":i<9?"2":"3"]),ao:aoClean((r.ao||[]).map(z=>z[0])),stage:"1",name:("Build de "+r.pl.name).slice(0,40)};save();toast("Build cargada en el creador");go2("crear");};
  return h("div",{class:"prb card"},
    h("div",{class:"prb-h"},h("span",{class:"lp-av"},r.pl.av?h("img",{src:r.pl.av,alt:"",loading:"lazy"}):null),
      h("div",{style:"flex:1;min-width:0"},h("a",{class:"prb-n",href:"#p-"+r.pl.id},r.pl.name),h("div",{class:"when num"},"#"+r.pl.rank+" con "+x.n+" en "+REGN[st.bpreg]+" · "+ago(r.t))),
      r.pl.badge?rankBadge(r.pl.badge):null),
    h("div",{class:"prb-s num"},h("span",{class:r.win?"up":"dn"},r.win?"Victoria":"Derrota"),h("span",null,r.k+" / "+r.de+" / "+r.a),h("span",null,fmtK(r.nw||0)+" almas"),h("span",null,Math.round(r.d/60)+" min")),
    its,
    r.ao&&r.ao.length?h("details",{class:"prb-ao"},h("summary",null,"Orden de habilidades"),abilityPlan(x,r.ao)):null,
    h("div",{class:"bact"},h("a",{class:"btn sm",href:"#m-"+r.mid+"-"+x.id},"Ver partida"),h("button",{class:"btn sm",onclick:toPlan},"Editar en el creador")));
}

function libMine(body){
  const mine=st.myb.filter(b=>HMAP.has(b.h)),favs=st.fav.b.filter(b=>HMAP.has(b.h));
  body.append(h("div",{class:"bact",style:"margin:4px 0 14px"},h("a",{class:"btn primary",href:"#crear"},"Crear una build nueva"),h("a",{class:"btn",href:"#favoritos"},"Ver todos mis favoritos")));
  body.append(h("h3",{class:"sec-h"},"Armadas por ti"));
  body.append(mine.length?h("div",{class:"mybl"},mine.map(b=>{const y=HMAP.get(b.h);
    return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · "+b.it.length+" items")),
      h("a",{class:"btn sm",href:"#crear-"+encodeURIComponent(planCode({h:b.h,it:b.it,ao:b.ao}))},"Abrir"));})):h("div",{class:"empty"},"Todavía no guardas ninguna. Ármala en el creador y presiona Guardar."));
  body.append(h("h3",{class:"sec-h"},"Builds guardadas"));
  body.append(favs.length?h("div",{class:"mybl"},favs.map(b=>{const y=HMAP.get(b.h);
    return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · ID "+b.id)),
      h("a",{class:"btn sm",href:"#h-"+b.h+"-builds"},"Ver builds de "+y.n));})):h("div",{class:"empty"},"Toca la estrella de cualquier build para guardarla aquí."));
  body.append(h("p",{class:"note"},"Se guardan solo en este navegador."));
}

/* ---------- DRAFT: arma los dos equipos y mira quién tiene ventaja ---------- */
if(!st.dr||!Array.isArray(st.dr.a)||!Array.isArray(st.dr.b))st.dr={a:[],b:[]};
const TEAMS=[["a","La Mano Ámbar"],["b","La Llama Zafiro"]];
const hwr=id=>{const x=HMAP.get(id);return x?wr(x.w,x.l):.5;};
function rowOf(x,key,id){return x&&x[key]?x[key].find(r=>r[0]===id):null;}
// sinergia de a con b (puntos por encima de lo esperado)
function synAB(xa,idb){const r=rowOf(xa,"sy",idb);if(!r||r[2]<300)return null;const exp=Math.min(.95,Math.max(.05,hwr(xa.id)+hwr(idb)-.5));return adjWR(r[1],r[2],exp,1500)-exp;}
// ventaja de a contra b: cuánto gana por encima de lo esperado por la fuerza de cada uno (así no cuenta dos veces que un héroe sea fuerte)
function cntAB(xa,idb){const r=rowOf(xa,"co",idb);if(!r||r[2]<300)return null;const exp=Math.min(.95,Math.max(.05,hwr(xa.id)-hwr(idb)+.5));return adjWR(r[1],r[2],exp,1500)-exp;}
const avg=L=>{L=L.filter(v=>v!=null&&isFinite(v));return L.length?L.reduce((s,v)=>s+v,0)/L.length:0;};
function pairSyn(xa,xb){return avg([synAB(xa,xb.id),synAB(xb,xa.id)]);}
function pairCnt(xa,xb){const a=cntAB(xa,xb.id),b=cntAB(xb,xa.id);return avg([a,b==null?null:-b]);}
function draftScore(A,B){
  const str=L=>avg(L.map(x=>hwr(x.id)-.5));
  const syn=L=>{const v=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)v.push(pairSyn(L[i],L[j]));return avg(v);};
  const c=[];const pairs=[];for(const a of A)for(const b of B){const v=pairCnt(a,b);c.push(v);pairs.push([a,b,v]);}
  const s={strA:str(A),strB:str(B),synA:syn(A),synB:syn(B),cnt:avg(c),pairs};
  s.diff=(s.strA-s.strB)+(s.synA-s.synB)+s.cnt;s.p=Math.min(.9,Math.max(.1,.5+s.diff));return s;}
function draftSuggest(own,enemy){
  const taken=new Set([...st.dr.a,...st.dr.b]);
  return HEROES.filter(c=>!taken.has(c.id)).map(c=>{
    const sy=avg(own.map(a=>synAB(a,c.id))),ct=avg(enemy.map(e=>{const v=cntAB(e,c.id);return v==null?null:-v;}));
    return {x:c,s:(hwr(c.id)-.5)+sy+ct,sy,ct};}).sort((a,b)=>b.s-a.s).slice(0,6);}
const pts=v=>(v>=0?"+":"−")+Math.abs(v*100).toFixed(1);

function viewDraft(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"Herramienta"},"Draft"),
    h("p",null,"Arma los dos equipos de 6 y mira qué equipo llega con ventaja según las partidas del parche: la fuerza de cada héroe, qué tan bien combinan entre ellos y cómo se cuentean. También te sugiere a quién elegir."))));
  const teams=h("div",{class:"dr-teams"}),res=h("div",{class:"dr-res"});
  app.append(teams,res,h("div",{class:"bact",style:"margin-top:12px"},h("button",{class:"btn ghost",onclick:()=>{st.dr={a:[],b:[]};save();viewDraft();}},"Vaciar equipos")));
  TEAMS.forEach(([k,t])=>{const L=st.dr[k];
    teams.append(h("div",{class:"dr-team card "+k},h("div",{class:"dr-th"},h("b",null,t),h("span",{class:"when num"},L.length+" / 6")),
      h("div",{class:"dr-slots"},Array.from({length:6},(_,i)=>{const x=HMAP.get(L[i]);
        return x?h("button",{class:"dr-slot on",title:"Quitar a "+x.n,onclick:()=>{L.splice(i,1);save();viewDraft();}},h("img",{src:"assets/heroes/"+x.id+"-carta.webp",alt:"",onerror:e=>{e.currentTarget.onerror=null;e.currentTarget.src=x.img||"";}}),h("span",null,x.n),h("i",{"aria-hidden":"true"},ico("x")))
          :h("button",{class:"dr-slot",onclick:()=>draftPick(k)},h("span",null,"+"),h("small",null,"Elegir"));}))));});
  const ids=[...st.dr.a,...st.dr.b];
  if(!ids.length){res.append(h("div",{class:"empty"},"Toca un espacio para elegir héroe."));return;}
  res.append(h("div",{class:"loading",style:"padding:20px 0"},"Calculando…"));
  Promise.all(ids.map(id=>loadHero(id).catch(()=>HMAP.get(id)))).then(()=>{if(!res.isConnected)return;
    const A=st.dr.a.map(id=>HMAP.get(id)),B=st.dr.b.map(id=>HMAP.get(id));res.replaceChildren();
    if(A.length&&B.length){const s=draftScore(A,B);
      res.append(h("section",{class:"card dr-sum"},h("h3",{class:"sec-h",style:"margin-top:0"},"Ventaja estimada"),
        h("div",{class:"dr-bar"},countUp(h("i",{class:"a",style:"width:"+(s.p*100)+"%"}),s.p,pct),countUp(h("i",{class:"b",style:"width:"+((1-s.p)*100)+"%"}),1-s.p,pct)),
        h("div",{class:"dr-bk num"},
          h("div",null,h("span",null,"Fuerza de los héroes"),h("b",null,pts(s.strA-s.strB)+" pts")),
          h("div",null,h("span",null,"Sinergia dentro del equipo"),h("b",null,pts(s.synA-s.synB)+" pts")),
          h("div",null,h("span",null,"Counters entre equipos"),h("b",null,pts(s.cnt)+" pts"))),
        h("p",{class:"note"},"Positivo favorece a La Mano Ámbar. Los counters y la sinergia miden lo que ganan por encima de lo esperado por la fuerza de cada héroe. Es una estimación con promedios de miles de partidas: la habilidad de cada jugador pesa mucho más.")));
      const P=s.pairs.filter(z=>z[2]).sort((a,b)=>b[2]-a[2]);
      const ml=(L,cls)=>!L.length?h("div",{class:"when"},"Ningún duelo a su favor."):h("ol",{class:"dr-ml"},L.map(([a,b,v])=>h("li",null,heroLink(a.id),h("span",{class:"when"}," vs "),heroLink(b.id),h("b",{class:"num "+cls},pts(v)))));
      if(P.length)res.append(h("section",{class:"mugrid"},h("div",{class:"card"},h("h4",{class:"c4"},"Mejores duelos de Ámbar"),ml(P.slice(0,4).filter(z=>z[2]>0),"up")),
        h("div",{class:"card"},h("h4",{class:"c4"},"Mejores duelos de Zafiro"),ml(P.slice(-4).reverse().filter(z=>z[2]<0).map(([a,b,v])=>[b,a,-v]),"up"))));}
    const sug=h("section",{class:"mugrid"});
    TEAMS.forEach(([k,t])=>{const own=k==="a"?A:B,en=k==="a"?B:A;if(own.length>=6)return;
      sug.append(h("div",{class:"card"},h("h4",{class:"c4"},"Sugerencias para "+t),h("ol",{class:"dr-sg"},draftSuggest(own,en).map(z=>h("li",null,
        h("button",{class:"dr-sgb",onclick:()=>{st.dr[k].push(z.x.id);save();viewDraft();}},heroAv(z.x,true),h("b",null,z.x.n),
          h("small",{class:"when num"},"WR "+pct(hwr(z.x.id))+(own.length?" · sinergia "+pts(z.sy):"")+(en.length?" · counter "+pts(z.ct):""))))))));});
    if(sug.childElementCount)res.append(h("h3",{class:"sec-h"},"A quién elegir"),sug);
  });
}
function draftPick(k){
  const taken=new Set([...st.dr.a,...st.dr.b]);const grid=h("div",{class:"dr-pick"});
  const q=h("input",{type:"search",placeholder:"Buscar héroe…","aria-label":"Buscar héroe"});
  const draw=()=>{const t=norm(q.value);grid.replaceChildren(...HEROES.slice().sort((a,b)=>a.n.localeCompare(b.n,"es")).filter(x=>!t||x._n.includes(t)).map(x=>
    h("button",{class:"dr-ph",disabled:taken.has(x.id),onclick:()=>{st.dr[k].push(x.id);save();closeSheet();viewDraft();}},heroAv(x),h("span",null,x.n))));};
  q.oninput=draw;draw();openSheet("Elegir héroe · "+(k==="a"?"La Mano Ámbar":"La Llama Zafiro"),h("div",null,q,grid));setTimeout(()=>q.focus(),50);
}

/* ---------- OVERLAYS PARA STREAM (configurador; el overlay de OBS vive aparte en /overlay/) ---------- */
const OVC_OPTS={
  tipo:[["todo","Todo junto"],["rango","Rango"],["hoy","Hoy (V-D)"],["partidas","Últimas partidas"],["heroe","Héroe"]],
  estilo:[["deco","Art Déco"],["minimal","Minimal"],["compacto","Compacto"]],
  tam:[["s","Chico"],["m","Mediano"],["l","Grande"]]};
const OVC_BGS=[["15-fondo","Escena 1"],["6-fondo","Escena 2"],["verde","Verde"],["negro","Negro"]];
let OVC_MSG=false;
function viewOverlays(){
  const app=$("#app");app.replaceChildren();
  if(!st.ovc||typeof st.ovc!=="object")st.ovc={};
  const C=Object.assign({id:0,name:"",av:"",tipo:"todo",estilo:"deco",tam:"m",n:"5",periodo:"hoy",nombre:true,der:false,bg:0},st.ovc);
  const qid=new URLSearchParams(location.search).get("id");
  let demo=false;
  app.append(h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"Para streamers"},"Overlays"),
    h("p",null,"Muestra tu rango, cómo vas hoy y tus últimas partidas en OBS. Se actualiza solo cada minuto y tiene fondo transparente. Elige tu cuenta y el diseño, copia el link y pégalo como fuente de navegador."))));
  const keep=()=>{const {id,name,av,tipo,estilo,tam,n,periodo,nombre,der,bg}=C;if(!demo)st.ovc={id,name,av,tipo,estilo,tam,n,periodo,nombre,der,bg};else st.ovc=Object.assign({},st.ovc,{tipo,estilo,tam,n,periodo,nombre,der,bg});save();};
  // ---- columna de opciones ----
  const q=h("input",{type:"search",placeholder:"Link de Steam, ID de amigo o nombre",autocomplete:"off","aria-label":"Cuenta de Steam"});
  const pick=h("div",{class:"ovc-pick"});
  const step=(n,t,...k)=>h("div",{class:"ovc-step"},h("h2",null,h("b",null,h("i",null,n)),t),...k);
  const chipRow=k=>{const el=h("div",{class:"chips"});const draw=()=>el.replaceChildren(...OVC_OPTS[k].map(([v,t])=>h("button",{type:"button",class:"chip","aria-pressed":String(C[k]===v),onclick:()=>{C[k]=v;draw();update();}},t)));draw();return el;};
  const sel=(k,opts,label)=>{const s=h("select",{"aria-label":label,onchange:()=>{C[k]=s.value;update();}},opts.map(([v,t])=>h("option",{value:v},t)));s.value=C[k];return s;};
  const ck=(k,t)=>{const i=h("input",{type:"checkbox",onchange:()=>{C[k]=i.checked;update();}});i.checked=!!C[k];return h("label",{class:"ovc-ck"},i,t);};
  const nSel=sel("n",[["3","3"],["4","4"],["5","5"],["6","6"],["8","8"]],"Partidas en la lista");
  const form=h("div",{class:"card ovc-form"},
    step("1","Tu cuenta",h("form",{onsubmit:e=>{e.preventDefault();search(q.value);}},q),pick,h("p",{class:"ovc-hint"},"Sirve el link de tu perfil de Steam, tu ID de amigo o tu nombre en Steam.")),
    step("2","Qué mostrar",chipRow("tipo")),
    step("3","Estilo y tamaño",chipRow("estilo"),h("div",{style:"height:8px"}),chipRow("tam")),
    step("4","Opciones",h("div",{class:"ovc-2"},
      h("label",{class:"ovc-lab"},"Contar desde",sel("periodo",[["hoy","Hoy (cambia a las 5 a. m.)"],["sesion","Que abrí el stream"]],"Contar desde")),
      h("label",{class:"ovc-lab ovc-n"},"Partidas en la lista",nSel)),
      h("div",{class:"ovc-2",style:"margin-top:10px"},ck("nombre","Mostrar mi nombre"),ck("der","Pegar a la derecha"))));
  // ---- vista previa y link ----
  const frame=h("iframe",{title:"Vista previa del overlay"});
  const stage=h("div",{class:"ovc-stage"},frame,h("span",{class:"ovc-tag"},"Vista previa · datos en vivo"));
  const bgRow=h("div",{class:"chips ovc-bgs"});
  const paintBg=()=>{const v=OVC_BGS[C.bg]?OVC_BGS[C.bg][0]:"15-fondo";stage.style.background=v==="negro"?"#000":v==="verde"?"#00b140":`#000 url(/assets/heroes/${v}.webp) center/cover`;
    bgRow.replaceChildren(h("span",{class:"ovc-hint",style:"margin:0 4px 0 0;align-self:center"},"Fondo de prueba:"),...OVC_BGS.map(([,t],i)=>h("button",{type:"button",class:"chip","aria-pressed":String(i===C.bg),onclick:()=>{C.bg=i;paintBg();keep();}},t)));};
  const url=h("input",{type:"text",readonly:true,"aria-label":"Link del overlay",class:"ovc-url"});
  const copy=h("button",{type:"button",class:"btn primary",onclick:async()=>{if(demo||!url.value)return;try{await navigator.clipboard.writeText(url.value);}catch(_){url.select();document.execCommand("copy");}copy.textContent="¡Copiado!";setTimeout(()=>copy.textContent="Copiar",1600);}},"Copiar");
  const size=h("p",{class:"ovc-size"});
  const out=h("div",null,stage,bgRow,h("div",{class:"card ovc-link"},
    h("div",{class:"ovc-eb"},"Tu link"),h("p",{class:"ovc-hint"},"Se arma solo con lo que elijas arriba; no hay que escribir nada. Solo cópialo y pégalo en OBS."),h("div",{class:"ovc-row"},url,copy),size,
    h("ol",{class:"ovc-obs"},h("li",null,"En OBS, en ",h("b",null,"Fuentes"),", pulsa ",h("b",null,"+")," y elige ",h("b",null,"Navegador"),"."),
      h("li",null,"Pega el link en ",h("b",null,"URL")," y pon el ",h("b",null,"ancho")," y ",h("b",null,"alto")," recomendados."),
      h("li",null,"Acomódalo en tu escena. El fondo ya es transparente.")),
    h("p",{class:"ovc-note"},"Los datos salen de la API pública de deadlock-api.com. Las partidas pueden tardar unos minutos en aparecer después de terminar. \"Jugando ahora\" solo aparece si tu partida está entre las que el juego muestra en la pestaña de ver partidas (normalmente las de rango alto).")));
  app.append(h("div",{class:"ovc-grid"},form,out));

  let lastSrc="";
  function link(){const p=new URLSearchParams();p.set("id",C.id);p.set("tipo",C.tipo);p.set("estilo",C.estilo);p.set("tam",C.tam);
    if(C.tipo==="partidas")p.set("n",C.n);
    if(C.periodo!=="hoy"&&["todo","hoy","heroe"].includes(C.tipo))p.set("periodo",C.periodo);
    if(!C.nombre)p.set("nombre","0");if(C.der)p.set("alinear","der");
    return location.origin+"/overlay/?"+p.toString();}
  function update(){
    nSel.closest("label").style.opacity=C.tipo==="partidas"?1:.45;
    keep();
    if(!C.id){url.value="";size.textContent="";return;}
    const u=link();url.value=demo?"Primero elige tu cuenta (la vista previa es de un jugador en partida ahora)":u;copy.disabled=demo;
    if(u!==lastSrc){lastSrc=u;size.textContent="Calculando tamaño…";frame.src=u;}
  }
  if(!OVC_MSG){OVC_MSG=true;addEventListener("message",e=>{const d=e.data;if(!d||!d.dlkOverlay||e.origin!==location.origin)return;const s=$(".ovc-size");if(!s)return;
    const w=Math.ceil((d.w+24)/10)*10,hh=Math.ceil((d.h+24)/10)*10;
    s.replaceChildren("Tamaño recomendado en OBS: ",h("b",null,w+" × "+hh)," px (ancho × alto). Si la lista crece, deja un poco más de alto.");});}

  function choose(id,name,av,isDemo){
    C.id=id;C.name=name||"";C.av=av||"";demo=!!isDemo;
    pick.replaceChildren(demo?h("p",{class:"ovc-hint"},"Vista previa con un jugador que está en partida ahora mismo. Busca tu cuenta arriba para crear tu link."):
      h("div",{class:"ovc-me"},av?h("img",{src:av,alt:""}):null,h("div",null,h("div",{class:"n"},name||"Cuenta "+id),h("div",{class:"i"},"ID "+id)),
        h("button",{type:"button",class:"btn",onclick:()=>{q.value="";q.focus();}},"Cambiar")));
    update();}
  let seq=0,tm;
  async function search(raw){
    const s=parseSteam(raw),my=++seq;const term=s&&s.vanity?s.vanity:String(raw||"").trim();if(!s&&!term)return;
    pick.replaceChildren(h("p",{class:"ovc-hint"},"Buscando…"));
    try{
      if(s&&s.id){const r=await api("/players/steam?account_ids="+s.id,600000);if(my!==seq)return;const p=Array.isArray(r)&&r[0];choose(s.id,p&&p.personaname,p&&p.avatarmedium);return;}
      const rows=await api("/players/steam-search?search_query="+encodeURIComponent(term)+"&limit=8",300000);if(my!==seq)return;
      if(!rows||!rows.length){pick.replaceChildren(h("p",{class:"ovc-err"},"No encontré a nadie con ese nombre. Prueba con el link de tu perfil de Steam."));return;}
      pick.replaceChildren(h("div",{class:"ovc-res"},rows.map(p=>h("button",{type:"button",onclick:()=>choose(p.account_id,p.personaname,p.avatarmedium)},p.avatarmedium?h("img",{src:p.avatarmedium,alt:""}):null,h("span",null,p.personaname)))));
    }catch(e){if(my===seq)pick.replaceChildren(h("p",{class:"ovc-err"},e.message));}
  }
  q.addEventListener("input",()=>{clearTimeout(tm);const v=q.value;if(v.trim().length>=3)tm=setTimeout(()=>search(v),450);});
  paintBg();
  if(qid&&/^\d{1,10}$/.test(qid))search(qid);
  else if(C.id)choose(C.id,C.name,C.av);
  else{ // ejemplo real: alguien que está jugando ahora y ya jugó en las últimas 3 horas
    api("/matches/active",60000).then(async ms=>{const ids=[];(ms||[]).slice(0,6).forEach(m=>{const p=(m.players||[])[0];if(p)ids.push(p.account_id);});
      for(const id of ids){if(C.id||!app.contains(form))return;
        try{const hs=await api("/players/"+id+"/match-history");const t=Math.max(0,...(hs||[]).map(r=>r.start_time+(r.match_duration_s||0)));
          if(Date.now()/1000-t<10800){if(!C.id)choose(id,"","",true);return;}}catch(_){}}
      if(!C.id&&ids[0])choose(ids[0],"","",true);}).catch(()=>{});
    update();
  }
}
