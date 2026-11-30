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
    h("span",{class:"chev","aria-hidden":"true"},"▸"));
  card.append(btn,det);return card;}

function heroSelect(val,withAll,on){const L=HEROES.slice().sort((a,b)=>a.n.localeCompare(b.n,"es"));
  const s=h("select",{"aria-label":"Héroe"},withAll?h("option",{value:"0",selected:!val},"Todos los héroes"):null,L.map(x=>h("option",{value:x.id,selected:x.id===val},x.n)));
  s.onchange=()=>on(+s.value);return s;}

function viewBuilds(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"Biblioteca"},"Builds de Deadlock"),
    h("p",null,"Las builds publicadas en el juego por la comunidad, lo que compran ahorita los mejores jugadores de cada región y las builds que tú armaste o guardaste."))));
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
  body.append(h("div",{class:"filters"},h("label",{class:"sel"},"Héroe",heroSelect(st.bh,true,v=>{st.bh=v;save();load(true);})),h("label",{class:"sel"},"Ordenar",sort),h("label",{class:"sel"},"Idioma",lang),srch),list,more,
    h("p",{class:"note"},"En vivo desde las builds publicadas en el juego (vía deadlock-api.com). Copia el ID de la build y búscalo en la pestaña de builds del juego."));
  async function load(reset){const my=++tok;if(reset){start=0;list.replaceChildren(h("div",{class:"loading",style:"padding:30px 0"},"Cargando builds…"));}
    more.replaceChildren();
    const p=new URLSearchParams({only_latest:"true",sort_by:st.bsc,sort_direction:"desc",limit:"20",start:String(start)});
    if(st.bh)p.set("hero_id",st.bh);if(q)p.set("search_name",q);if(st.blang)p.set("build_language",st.blang);
    let rows;try{rows=await api("/builds?"+p,600000);}catch(e){if(my!==tok)return;list.replaceChildren(h("div",{class:"empty"},"No se pudieron cargar las builds. Intenta de nuevo en un momento."));return;}
    if(my!==tok)return;if(reset)list.replaceChildren();
    const B=(Array.isArray(rows)?rows:[]).map(apiBuild).filter(b=>HMAP.has(b.h));
    B.forEach((b,i)=>{const c=libCard(b,start+i);if(c)list.append(c);});
    if(!list.childElementCount)list.append(h("div",{class:"empty"},"No hay builds con esos filtros."));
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
  body.append(h("div",{class:"filters"},h("label",{class:"sel"},"Héroe",heroSelect(st.bh,false,v=>{st.bh=v;save();load();})),regs),box,
    h("p",{class:"note"},"Los jugadores del top 20 de cada héroe en la tabla oficial de la región y sus partidas de las últimas 3 semanas con ese héroe. Items finales en el orden en que los compraron (sin los que vendieron)."));
  async function load(){const my=++tok;const x=HMAP.get(st.bh);
    box.replaceChildren(h("div",{class:"loading",style:"padding:30px 0"},"Buscando las partidas de los mejores "+x.n+" de "+REGN[st.bpreg]+"…"));
    let R;try{R=await proBuilds(x.id,st.bpreg);}catch(e){R=null;}
    if(my!==tok)return;
    if(!R){box.replaceChildren(h("div",{class:"empty"},"No se pudo consultar ahora. Intenta de nuevo en un momento."));return;}
    if(!R.length){box.replaceChildren(h("div",{class:"empty"},"Los mejores "+x.n+" de "+REGN[st.bpreg]+" no lo han jugado en las últimas 3 semanas. Prueba con otra región."));return;}
    box.replaceChildren(h("div",{class:"prbl"},R.map(r=>proCard(x,r))));}
  load();
}
function proCard(x,r){
  const its=h("div",{class:"its"},r.it.map(id=>{const it=ITEMS.get(id);return h("button",{class:"ico mini "+it.slot,"data-item":id,"aria-label":it.n,onclick:()=>openItem(id)},it.img?h("img",{src:it.img,alt:""}):it.n.slice(0,2));}));
  const toPlan=()=>{st.plan={h:x.id,it:r.it.slice(0,MAXI).map((id,i)=>[id,i<4?"1":i<9?"2":"3"]),stage:"1",name:("Build de "+r.pl.name).slice(0,40)};save();toast("Build cargada en el creador");go2("crear");};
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
      h("a",{class:"btn sm",href:"#crear-"+encodeURIComponent(planCode({h:b.h,it:b.it}))},"Abrir"));})):h("div",{class:"empty"},"Todavía no guardas ninguna. Ármala en el creador y presiona Guardar."));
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
        return x?h("button",{class:"dr-slot on",title:"Quitar a "+x.n,onclick:()=>{L.splice(i,1);save();viewDraft();}},h("img",{src:"assets/heroes/"+x.id+"-carta.webp",alt:"",onerror:e=>{e.currentTarget.onerror=null;e.currentTarget.src=x.img||"";}}),h("span",null,x.n),h("i",{"aria-hidden":"true"},"×"))
          :h("button",{class:"dr-slot",onclick:()=>draftPick(k)},h("span",null,"+"),h("small",null,"Elegir"));}))));});
  const ids=[...st.dr.a,...st.dr.b];
  if(!ids.length){res.append(h("div",{class:"empty"},"Toca un espacio para elegir héroe."));return;}
  res.append(h("div",{class:"loading",style:"padding:20px 0"},"Calculando…"));
  Promise.all(ids.map(id=>loadHero(id).catch(()=>HMAP.get(id)))).then(()=>{if(!res.isConnected)return;
    const A=st.dr.a.map(id=>HMAP.get(id)),B=st.dr.b.map(id=>HMAP.get(id));res.replaceChildren();
    if(A.length&&B.length){const s=draftScore(A,B);
      res.append(h("section",{class:"card dr-sum"},h("h3",{class:"sec-h",style:"margin-top:0"},"Ventaja estimada"),
        h("div",{class:"dr-bar"},h("i",{class:"a",style:"width:"+(s.p*100)+"%"},pct(s.p)),h("i",{class:"b",style:"width:"+((1-s.p)*100)+"%"},pct(1-s.p))),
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

/* ---------- CROSSHAIR: generador con vista previa y comandos de consola ---------- */
const CX_DEF={r:255,g:255,b:255,gap:4,h:10,w:2,po:1,bo:true,dop:1,doo:1};
const CX_PRE=[["Clásico",{r:255,g:255,b:255,gap:4,h:10,w:2,po:1,bo:true,dop:1,doo:1}],["Cruz fina verde",{r:0,g:255,b:120,gap:3,h:8,w:2,po:1,bo:true,dop:0,doo:0}],
  ["Solo punto",{r:255,g:255,b:0,gap:0,h:0,w:0,po:0,bo:true,dop:1,doo:1}],["Grande cian",{r:0,g:230,b:255,gap:8,h:16,w:4,po:.9,bo:true,dop:1,doo:.6}],["Rosa sin contorno",{r:255,g:80,b:200,gap:5,h:12,w:2,po:1,bo:false,dop:1,doo:0}]];
if(!st.cx||typeof st.cx!=="object")st.cx={...CX_DEF};
const n2=v=>String(Math.round(v*100)/100);
function cxLines(c){return ["citadel_crosshair_color_r "+c.r,"citadel_crosshair_color_g "+c.g,"citadel_crosshair_color_b "+c.b,"citadel_crosshair_pip_gap "+c.gap,"citadel_crosshair_pip_height "+c.h,
  "citadel_crosshair_pip_width "+c.w,"citadel_crosshair_pip_opacity "+n2(c.po),"citadel_crosshair_pip_border "+(c.bo?"true":"false"),"citadel_crosshair_dot_opacity "+n2(c.dop),"citadel_crosshair_dot_outline_opacity "+n2(c.doo)];}
function cxDraw(cv,c,bg){const S=4,W=cv.width,H=cv.height,cx=W/2,cy=H/2,x=cv.getContext("2d");
  const BG={oscuro:["#1d2321","#0d1110"],claro:["#c9d3cf","#8f9c96"],cielo:["#7fb4d8","#d9c08a"]}[bg]||["#1d2321","#0d1110"];
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,BG[0]);g.addColorStop(1,BG[1]);x.fillStyle=g;x.fillRect(0,0,W,H);
  const col=`rgb(${c.r},${c.g},${c.b})`;const rect=(rx,ry,rw,rh,al)=>{if(rw<=0||rh<=0||al<=0)return;x.globalAlpha=al;
    if(c.bo){x.fillStyle="#000";x.fillRect(rx-S,ry-S,rw+2*S,rh+2*S);}x.fillStyle=col;x.fillRect(rx,ry,rw,rh);x.globalAlpha=1;};
  const w=c.w*S,len=c.h*S,gp=c.gap*S;
  rect(cx-w/2,cy-gp-len,w,len,c.po);rect(cx-w/2,cy+gp,w,len,c.po);rect(cx-gp-len,cy-w/2,len,w,c.po);rect(cx+gp,cy-w/2,len,w,c.po);
  const d=2*S;if(c.doo>0){x.globalAlpha=c.doo;x.fillStyle="#000";x.fillRect(cx-d/2-S,cy-d/2-S,d+2*S,d+2*S);x.globalAlpha=1;}
  if(c.dop>0){x.globalAlpha=c.dop;x.fillStyle=col;x.fillRect(cx-d/2,cy-d/2,d,d);x.globalAlpha=1;}}
function viewCrosshair(){
  const app=$("#app");app.replaceChildren();const c=st.cx;let bg=st.cxbg||"oscuro";
  app.append(h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"Herramienta"},"Crosshair"),
    h("p",null,"Diseña tu mira de Deadlock, mira cómo se ve y copia los comandos para pegarlos en la consola del juego."))));
  const cv=h("canvas",{width:360,height:360,class:"cx-cv","aria-label":"Vista previa de la mira"});
  const out=h("pre",{class:"cx-out"});
  const upd=()=>{cxDraw(cv,c,bg);out.textContent=cxLines(c).join("\n");save();};
  const sl=(k,l,min,max,step,hint)=>{const val=h("b",{class:"num"},n2(c[k]));const i=h("input",{type:"range",min,max,step,value:c[k],"aria-label":l});
    i.oninput=()=>{c[k]=+i.value;val.textContent=n2(c[k]);upd();};return h("label",{class:"cx-sl"},h("span",null,l,hint?h("small",{class:"when"}," "+hint):null),i,val);};
  const hex="#"+[c.r,c.g,c.b].map(v=>v.toString(16).padStart(2,"0")).join("");
  const colI=h("input",{type:"color",value:hex,"aria-label":"Color"});colI.oninput=()=>{const v=colI.value;c.r=parseInt(v.slice(1,3),16);c.g=parseInt(v.slice(3,5),16);c.b=parseInt(v.slice(5,7),16);upd();};
  const bord=h("input",{type:"checkbox",checked:c.bo});bord.onchange=()=>{c.bo=bord.checked;upd();};
  const bgs=h("div",{class:"seg",role:"group","aria-label":"Fondo"},[["oscuro","Oscuro"],["claro","Claro"],["cielo","Cielo"]].map(([k,t])=>h("button",{"aria-pressed":String(bg===k),onclick:e=>{bg=k;st.cxbg=k;bgs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));upd();}},t)));
  const pre=h("div",{class:"cx-pre"},CX_PRE.map(([t,v])=>h("button",{class:"btn sm",onclick:()=>{Object.assign(c,v);save();viewCrosshair();}},t)));
  app.append(h("div",{class:"cx"},
    h("div",{class:"card cx-left"},cv,bgs,h("p",{class:"note"},"Vista aproximada: en el juego el tamaño exacto depende de tu resolución.")),
    h("div",{class:"card cx-right"},h("h3",{class:"sec-h",style:"margin-top:0"},"Ajustes"),pre,
      h("label",{class:"cx-sl"},h("span",null,"Color"),colI,h("b",null,"")),
      sl("gap","Separación del centro",-10,30,1,"(negativo la cierra)"),sl("h","Largo de las líneas",0,40,1),sl("w","Grosor de las líneas",0,12,1,"(mejor en par)"),
      sl("po","Opacidad de las líneas",0,1,.05),h("label",{class:"chk"},bord,"Contorno negro en las líneas"),sl("dop","Opacidad del punto",0,1,.05),sl("doo","Opacidad del contorno del punto",0,1,.05))),
    h("section",{class:"card"},h("h3",{class:"sec-h",style:"margin-top:0"},"Comandos para la consola"),out,
      h("div",{class:"bact"},h("button",{class:"btn primary",onclick:()=>copyText(cxLines(c).join("; "),"Comandos copiados. Pégalos en la consola del juego")},"Copiar en una línea"),
        h("button",{class:"btn",onclick:()=>copyText(cxLines(c).join("\n"),"Comandos copiados")},"Copiar línea por línea"),
        h("button",{class:"btn ghost",onclick:()=>{Object.assign(c,CX_DEF);save();viewCrosshair();}},"Restablecer")),
      h("ol",{class:"cx-how"},h("li",null,"En Deadlock, activa la consola de desarrollador en las opciones del juego."),h("li",null,"Ábrela con F7 dentro del juego."),h("li",null,"Pega la línea y presiona Enter. Si algo no cambia, pega los comandos uno por uno."))));
  upd();
}
