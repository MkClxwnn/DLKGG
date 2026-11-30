(function(){
"use strict";
const SLOT={weapon:"Arma",vitality:"Vitalidad",spirit:"Espíritu"};
const SLOT_ORDER=["weapon","vitality","spirit"];
const HSLUG=new Map(),SLUGH=new Map(),ISLUG=new Map(),SLUGI=new Map();let CUR="";
let DATA=null, ITEMS=new Map(), HEROES=[], HMAP=new Map(), META={}, TIER={}, LB={}, HLB=new Map(), RANKS=new Map();
const st={q:"",hq:"",slot:"",tier:0,sort:"tier",act:false,hsort:"wr",htype:"",bsort:"m",isort:"wr",tmode:"all",reg:"NAmerica",rhero:76,lq:""};
try{const s=JSON.parse(localStorage.getItem("dlkgg")||"{}");Object.assign(st,s,{q:"",hq:"",lq:""});}catch(e){}
function save(){try{const {q,hq,lq,...r}=st;localStorage.setItem("dlkgg",JSON.stringify(r));}catch(e){}}

const $=(s,el=document)=>el.querySelector(s);
function h(tag,attrs,...kids){const e=document.createElement(tag);
  if(attrs)for(const k in attrs){const v=attrs[k];if(v==null||v===false)continue;
    if(k==="class")e.className=v;else if(k==="style")e.style.cssText=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(k==="href"&&typeof v==="string"&&v.length>1&&v[0]==="#"){e.setAttribute(k,pathOf(v.slice(1))||v);}else e.setAttribute(k,v===true?"":v);}
  for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)));}
  return e;}
// render text with ⟦highlight⟧ markers safely
function rich(t){const out=[];const parts=String(t||"").split(/⟦|⟧/);parts.forEach((p,i)=>{if(!p)return;out.push(i%2?h("strong",{class:"hl"},p):document.createTextNode(p));});return out;}
const nf=new Intl.NumberFormat("es-MX");
const fmtN=n=>nf.format(Math.round(n||0));
const fmtK=n=>n>=1e6?(n/1e6).toFixed(1).replace(".0","")+" M":n>=1e4?Math.round(n/1e3)+" k":fmtN(n);
const wr=(w,l)=>(w+l)?w/(w+l):0;
const pct=x=>(x*100).toFixed(1)+" %";
const date=u=>u?new Date(u*1000).toLocaleDateString("es-MX",{day:"numeric",month:"short",year:"numeric"}):"—";

function splitBar(w,l,sm){const r=wr(w,l);return h("div",{class:"split"+(sm?" sm":""),role:"img","aria-label":`Victorias ${pct(r)}, derrotas ${pct(1-r)}`},
  h("div",{class:"w",style:`width:${r*100}%`}),h("div",{class:"l",style:`width:${(1-r)*100}%`}));}
function wlLine(w,l){const r=wr(w,l);return h("div",{class:"wl"},h("span",{class:"a"},"V "+pct(r)),h("span",{class:"b"},"D "+pct(1-r)));}
function wrSpan(w,l){const r=wr(w,l);return h("span",{class:"wr "+(r>=.5?"up":"dn")},pct(r));}
function icon(it,cls){return h("span",{class:"ico "+it.slot+(cls?" "+cls:""),"data-item":it.id},it.img?h("img",{src:it.img,alt:"",width:36,height:36,loading:"lazy"}):"");}

/* ---------- ITEMS VIEW ---------- */
function costTxt(i){return i.cost>=9999?"Legendario":fmtN(i.cost)+" almas";}
const ROM=["","I","II","III","IV","V"];
function viewItems(){
  const app=$("#app");app.replaceChildren();
  if(!SLOT_ORDER.includes(st.slot))st.slot="weapon";
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":ITEMS.size+" items · 5 niveles"},"Tienda de items"),h("p",null,"Los ",String(ITEMS.size)," items que se pueden comprar hoy, separados como en la tienda del juego: elige una categoría y verás sus items ordenados por nivel, del más barato al más caro. Toca uno para ver qué hace.")),
    srcNote()));
  const all=[...ITEMS.values()];
  const tabs=h("div",{class:"shop-tabs",role:"tablist","aria-label":"Categoría de items"},SLOT_ORDER.map(sl=>
    h("button",{class:"stab "+sl,role:"tab","aria-selected":String(st.slot===sl),onclick:()=>{st.slot=sl;save();viewItems();}},
      h("span",{class:"sname"},SLOT[sl]),h("span",{class:"scount num"},all.filter(i=>i.slot===sl).length+" items"))));
  const search=h("input",{type:"search",id:"q",placeholder:"Buscar en todas las categorías (ej. curación, balas, recarga)",value:st.q,"aria-label":"Buscar items"});
  const sort=h("select",{id:"isort"},...[["tier","Costo"],["wr","Winrate"],["m","Más comprados"],["n","Nombre"]].map(([v,t])=>h("option",{value:v,selected:st.sort===v},t)));
  sort.onchange=()=>{st.sort=sort.value;save();renderGrid();};
  const act=h("input",{type:"checkbox",id:"iact",checked:st.act});act.onchange=()=>{st.act=act.checked;save();renderGrid();};
  app.append(tabs,h("div",{class:"filters"},search,h("label",{class:"sel",for:"isort"},"Ordenar cada nivel por",sort),h("label",{class:"chk"},act,"Solo activos")));
  const grid=h("div",{id:"igrid"});app.append(grid);
  search.oninput=()=>{st.q=search.value;renderGrid();};
  renderGrid();
}
function norm(t){return String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
function itemText(i){return norm(i.n+" "+i.sec.map(s=>s.d+" "+s.s.join(" ")).join(" "));}
function renderGrid(){
  const g=$("#igrid");if(!g)return;g.replaceChildren();
  const q=norm(st.q.trim());
  const cmp={tier:(a,b)=>a.cost-b.cost||a.n.localeCompare(b.n,"es"),wr:(a,b)=>wr(b.w,b.l)-wr(a.w,a.l),m:(a,b)=>(b.m||0)-(a.m||0),n:(a,b)=>a.n.localeCompare(b.n,"es")}[st.sort]||((a,b)=>a.n.localeCompare(b.n,"es"));
  const list=[...ITEMS.values()].filter(i=>(q||i.slot===st.slot)&&(!st.act||i.act)&&(!q||i._t.includes(q)));
  if(!list.length){g.append(h("div",{class:"empty"},q?"Ningún item coincide con “"+st.q+"”. Prueba con otra palabra.":"No hay items con esos filtros."));return;}
  const slots=q?SLOT_ORDER:[st.slot];
  if(q)g.append(h("p",{class:"sec-p"},list.length+" resultados en todas las categorías."));
  for(const sl of slots){
    const L=list.filter(i=>i.slot===sl);if(!L.length)continue;
    const sec=h("section",{class:"shop "+sl});
    if(q)sec.append(h("h3",{class:"slot-h"},SLOT[sl],h("small",null,L.length+" items")));
    for(const t of [1,2,3,4,5]){
      const T=L.filter(i=>i.tier===t).sort(cmp);if(!T.length)continue;
      const ex=T[0];
      sec.append(h("div",{class:"tblk"},
        h("div",{class:"tier-h"},h("span",{class:"troman"},ROM[t]),
          h("span",{class:"tt"},t===5?"Nivel 5 · Legendarios":"Nivel "+t),
          h("span",{class:"tcost num"},t===5?"Objetos especiales":fmtN(ex.cost)+" almas"),
          h("span",{class:"tcount num"},T.length+" items")),
        h("div",{class:"tgrid"},T.map(itemTile))));
    }
    g.append(sec);
  }
}
function itemTile(i){
  return h("button",{class:"itile "+i.slot,"data-item":i.id,onclick:()=>openItem(i.id),"aria-label":i.n+(i.act?", activo":"")},
    i.act?h("span",{class:"tag-act corner"},"Activo"):null,
    h("span",{class:"ibig"},i.img?h("img",{src:i.img,alt:"",width:60,height:60,loading:"lazy"}):null),
    h("span",{class:"nm"},i.n),
    i.m?h("span",{class:"twr"},"WR ",wrSpan(i.w,i.l)):null);
}

/* ---------- ITEM DRAWER ---------- */
let lastFocus=null;
function openItem(id){
  const i=ITEMS.get(id);if(!i)return;lastFocus=document.activeElement;
  const d=$("#drawer");d.replaceChildren();d.className="drawer "+i.slot;
  d.append(h("button",{class:"x",onclick:closeItem},"Cerrar"));
  const dc=h("div",{class:"ifc",id:"dtitle"},itemCard(i,true));d.append(dc);
  if(!IDETV)loadIDet().then(()=>{if(dc.isConnected)dc.replaceChildren(...itemCard(i,true));});
  if(i.m){
    d.append(splitBar(i.w,i.l),wlLine(i.w,i.l));
    d.append(h("div",{class:"kv"},
      h("div",null,h("div",{class:"k"},"Compras"),h("div",{class:"v"},fmtK(i.m))),
      h("div",null,h("div",{class:"k"},"Se compra al"),h("div",{class:"v"},"min "+Math.round(i.bt/60))),
      h("div",null,h("div",{class:"k"},"Winrate"),h("div",{class:"v"},pct(wr(i.w,i.l))))));
  }
  // heroes for this item
  const rows=[];for(const hr of HEROES){const r=hr.it.find(x=>x.i===id);if(r)rows.push({hr,...r});}
  const minM=Math.max(500,Math.min(5000,(i.m||0)/200));
  const best=rows.filter(r=>r.m>=minM).sort((a,b)=>wr(b.w,b.l)-wr(a.w,a.l)).slice(0,5);
  const pop=rows.slice().sort((a,b)=>b.m-a.m).slice(0,5);
  const hl=(L,f)=>h("div",{class:"hlist"},L.map(r=>h("a",{href:"#h-"+r.hr.id,onclick:closeItem},h("span",null,r.hr.n),f(r))));
  if(best.length)d.append(h("div",{class:"dsec"},h("div",{class:"t"},"Mejor winrate con"),hl(best,r=>wrSpan(r.w,r.l))));
  if(pop.length)d.append(h("div",{class:"dsec"},h("div",{class:"t"},"Más comprado por"),hl(pop,r=>h("span",{class:"num"},fmtK(r.m)+" compras"))));
  $("#overlay").hidden=false;$(".x",d).focus();
}
function closeItem(why){$("#overlay").hidden=true;if(why!=="route"&&CUR.startsWith("i-")){CUR="items";history.replaceState(null,"","/items/");setMeta("items");}if(lastFocus&&document.contains(lastFocus))lastFocus.focus();}
$("#overlay").addEventListener("click",e=>{if(e.target.id==="overlay")closeItem();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#overlay").hidden)closeItem();});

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
    const card=(z,i)=>h("a",{class:"hp-card p"+(i+1),href:"#h-"+z.x.id,style:z.x.col?`--hc:${z.x.col}`:null},
      h("img",{class:"hp-art",src:"assets/heroes/"+z.x.id+"-carta.webp",alt:"",loading:"lazy",onerror:e=>{e.currentTarget.onerror=null;if(z.x.img)e.currentTarget.src=z.x.img;}}),
      h("span",{class:"hp-pos"},"#"+(i+1)),h("span",{class:"hp-info"},h("b",{class:"hp-nm"},z.x.n),h("span",{class:"hp-v num"},BIG[st.hrm](z.v)),
        h("span",{class:"hp-sub num"},pct(wr(z.r.w,z.r.l))+" WR · "+fmtK(z.r.m)+" partidas")));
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
function heroRoute(id,tab){return "h-"+id+(tab?"-"+tab:"");}
function viewHero(id,tab){
  tab=tab||"";
  const prevY=scrollY;const x=HMAP.get(id);const app=$("#app");app.replaceChildren();
  if(!x){app.append(h("a",{class:"back",href:"#heroes"},"← Todos los héroes"),h("div",{class:"empty"},"No encontré ese héroe. Regresa a la lista."));return;}
  app.style.setProperty("--hc",x.col||"var(--accent)");
  if(!x._full){app.append(h("div",{class:"loading"},"Cargando "+x.n+"…"));loadHero(id).then(()=>{if(CUR===heroRoute(id,tab))viewHero(id,tab);}).catch(e=>app.replaceChildren(h("div",{class:"empty"},"No se pudo cargar "+x.n+" ("+e.message+"). Recarga la página.")));return;}
  const sameHero=HV_LAST===id;HV_LAST=id;
  app.append(h("div",{class:"qsearch",style:"justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"},h("a",{class:"back",href:"#heroes",style:"margin:0"},"← Todos los héroes"),
    h("div",{class:"hact"},favBtn(st.fav.h.includes(x.id),()=>toggleFavH(x.id),"Guardar a "+x.n+" en favoritos"),
      shareBtn("Comparte a "+x.n+".",()=>x.n+" en DLK.GG · "+pct(wr(x.w,x.l))+" de victorias en el parche actual · tier "+((TIER.all&&TIER.all.rows.find(r=>r.h===x.id)||{}).t||"—")),
      heroSearch({id:"hq2",ph:"Ir a otro héroe…"}))));
  app.append(heroHeader(x),heroStats(x));
  const tabs=h("nav",{class:"htabs","aria-label":"Secciones de "+x.n},HTABS.map(([k,t])=>h("a",{href:"#"+heroRoute(x.id,k),class:k===tab?"on":null,"aria-current":k===tab?"page":null},t)));
  app.append(tabs);
  const body=h("div",{class:"htab"});app.append(body);
  if(tab==="builds")tabBuilds(x,body);else if(tab==="jugadores")tabPlayers(x,body);else if(tab==="historia")tabLore(x,body);else tabSummary(x,body);
  if(sameHero){const y=tabs.getBoundingClientRect().top+scrollY-(($("header.top")||{}).offsetHeight||0)-6;window.scrollTo(0,Math.min(prevY,y));}else window.scrollTo(0,0);
}
function heroHeader(x){
  const art="assets/heroes/"+x.id+"-fondo.webp",card="assets/heroes/"+x.id+"-carta.webp";
  const t=(TIER.all&&TIER.all.rows.find(r=>r.h===x.id)||{}).t;
  return h("section",{class:"hhero"},
    h("img",{class:"hh-bg",src:art,alt:"",onerror:e=>e.currentTarget.remove()}),
    h("div",{class:"hh-in"},
      h("div",{class:"hh-card"},h("img",{src:card,alt:"Retrato de "+x.n,onerror:e=>{e.currentTarget.onerror=null;if(x.img)e.currentTarget.src=x.img;}})),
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
      h("div",{class:"hs-c"},h("div",{class:"k"},"Winrate"),h("div",{class:"v",style:`color:var(${w>=.5?"--win":"--loss"})`},pct(w)),
        pos?h("div",{class:"hs-sub"},h("span",null,"#"+pos+" de "+rows.length),h("i",{class:"hs-bar"},h("i",{style:`width:${Math.round((1-(pos-1)/Math.max(1,rows.length-1))*100)}%`}))):null,
        trend!=null?h("div",{class:"hs-sub "+(trend>=0?"up":"down")},(trend>=0?"▲ +":"▼ ")+trend.toFixed(1)+" pts en 2 semanas"):null),
      h("div",{class:"hs-c"},h("div",{class:"k"},"Pick rate"),h("div",{class:"v"},r&&r.pr!=null?pct(r.pr):"—"),h("div",{class:"hs-sub"},"de todas las partidas")),
      h("div",{class:"hs-c"},h("div",{class:"k"},"KDA"),h("div",{class:"v kda"},m?((src.k+src.as)/Math.max(1,src.de)).toFixed(2):"—"),
        m?h("div",{class:"hs-sub num"},h("span",{class:"kda-k"},(src.k/m).toFixed(1))," / ",h("span",{class:"kda-d"},(src.de/m).toFixed(1))," / ",h("span",{class:"kda-a"},(src.as/m).toFixed(1))):null),
      h("div",{class:"hs-c"},h("div",{class:"k"},"Daño a héroes"),h("div",{class:"v"},m&&src.dmg?fmtK(src.dmg/m):"—"),h("div",{class:"hs-sub"},"promedio por partida")),
      h("div",{class:"hs-c"},h("div",{class:"k"},"Partidas"),h("div",{class:"v"},fmtK(m)),h("div",{class:"hs-sub"},"en el parche actual")));
  };
  sel.onchange=()=>{st.hrk=sel.value;save();fill();};
  box.append(h("label",{class:"hs-rank"},h("span",{class:"k"},"Estadísticas de"),sel),cells);fill();
  return box;
}
function tabSummary(x,app){
  {const g=guideBox(x);if(g)app.append(g);}
  app.append(perfSection(x));
  {const ps=phaseSection(x);if(ps)app.append(ps);}
  {const es=eternalSection(x);if(es)app.append(es);}
  for(const f of [matchupSection,laneSection]){const n=f(x);if(n)app.append(n);}
  if(x.ab.length){
    app.append(h("h3",{class:"sec-h",id:"hab"},"Habilidades"));
    app.append(h("div",{class:"legend"},h("span",null,"Tipo de daño y escalado según los datos del juego. La fórmula se lee como base + coeficiente × tu estadística:"),
      h("span",{class:"dmg"},["spirit","weapon","melee","boons"].map(s=>h("span",{class:"s-"+s},SCALE[s])))));
    app.append(h("div",{class:"abil"},x.ab.map((a,i)=>abilCard(a,i))));
  }
  {const n=patchSection(x);if(n)app.append(n);}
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
    const is=h("select",{id:"hisort"},...[["wr","Mejor winrate"],["m","Más comprados"]].map(([v,t])=>h("option",{value:v,selected:st.isort===v},t)));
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
      h("span",{class:"chev","aria-hidden":"true"},"▸"));
    card.append(btn,det);box.append(card);
  });
}
function fillBuild(b,det,x){
  det.append(buildActions(x,b));
  if(b.d)det.append(h("p",{class:"desc"},b.d+(b.d.length>=360?"…":"")));
  det.append(h("div",{class:"bm num"},fmtN(b.w)+" victorias · "+fmtN(b.l)+" derrotas · ID de build "+b.id+" (búscalo en el juego)"));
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
  tw.append(h("table",null,h("thead",null,h("tr",null,h("th",null,"Item"),h("th",null,"Tipo"),h("th",{class:"r"},"Compras"),h("th",{class:"r"},"Winrate"),h("th",{class:"r"},"vs. héroe"))),
    h("tbody",null,L.map(r=>{const it=ITEMS.get(r.i);const d=wr(r.w,r.l)-hw;
      return h("tr",null,h("td",null,h("button",{class:"it-cell",onclick:()=>openItem(r.i)},icon(it),h("span",null,it.n))),
        h("td",null,SLOT[it.slot]+" · Nv "+it.tier),h("td",{class:"r num"},fmtK(r.m)),h("td",{class:"r"},wrSpan(r.w,r.l)),
        h("td",{class:"r num delta "+(d>=0?"up":"dn")},(d>=0?"+":"")+(d*100).toFixed(1)+" pts"));}))));
}

/* ---------- SHARED: hero search, matches, ranks ---------- */
const REGN={NAmerica:"Norteamérica",SAmerica:"Sudamérica",Europe:"Europa",Asia:"Asia",Oceania:"Oceanía"};
const ROMAN=["","I","II","III","IV","V","VI"];
function heroAv(x,sm){return h("span",{class:"av"+(sm?" sm":""),style:x.col?`border-color:${x.col}`:null},x.img?h("img",{src:x.img,alt:""}):null);}
function heroSearch(opts){
  opts=opts||{};
  const wrap=h("div",{class:"hsearch"});
  const inp=h("input",{type:"search",id:opts.id||"hq",placeholder:opts.ph||"Buscar héroe…",autocomplete:"off","aria-label":opts.ph||"Buscar héroe",value:opts.value||""});
  const ul=h("ul",{class:"sugg",role:"listbox",hidden:true});
  let sel=0,res=[];
  const match=q=>{q=norm(q.trim());if(!q)return[];return HEROES.filter(x=>x._n.includes(q)).sort((a,b)=>{const ia=norm(a.n).indexOf(q),ib=norm(b.n).indexOf(q);return (ia<0?99:ia)-(ib<0?99:ib)||a.n.localeCompare(b.n,"es");}).slice(0,8);};
  const go=x=>{ul.hidden=true;if(opts.onPick){inp.value="";opts.onPick(x);}else go2("h-"+x.id);};
  const draw=()=>{ul.replaceChildren();if(opts.dropdown===false||!res.length){ul.hidden=true;return;}
    res.forEach((x,i)=>ul.append(h("li",{role:"option","aria-selected":String(i===sel)},h("a",{href:"#h-"+x.id,class:i===sel?"on":"",onmousedown:e=>e.preventDefault(),onclick:e=>{e.preventDefault();go(x);}},heroAv(x,true),h("span",null,x.n),wrSpan(x.w,x.l)))));ul.hidden=false;};
  inp.addEventListener("input",()=>{res=match(inp.value);sel=0;draw();if(opts.onInput)opts.onInput(inp.value);});
  inp.addEventListener("keydown",e=>{
    if(e.key==="ArrowDown"&&res.length){sel=(sel+1)%res.length;draw();e.preventDefault();}
    else if(e.key==="ArrowUp"&&res.length){sel=(sel-1+res.length)%res.length;draw();e.preventDefault();}
    else if(e.key==="Enter"){const r=res.length?res:match(inp.value);if(r.length){go(r[Math.min(sel,r.length-1)]);e.preventDefault();}}
    else if(e.key==="Escape"){ul.hidden=true;}});
  inp.addEventListener("focus",()=>{if(inp.value){res=match(inp.value);draw();}});
  inp.addEventListener("blur",()=>setTimeout(()=>{ul.hidden=true;},120));
  wrap.append(inp,ul);return wrap;
}
const dtm=t=>new Date(t*1000).toLocaleString("es-MX",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
const dur=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
function rankBadge(b,lg){
  if(!b)return h("span",{class:"rk"},"Sin rango");
  const t=Math.floor(b/10),sub=b%10,r=RANKS.get(t);
  return h("span",{class:"rk"+(lg?" lg":"")},r&&r.img?h("img",{src:r.img,alt:""}):null,(r?r.n:"Rango "+t)+(ROMAN[sub]?" "+ROMAN[sub]:""));
}
function itemIcons(ids){
  if(!ids||!ids.length)return h("span",{class:"when"},"Sin datos de items");
  return h("div",{class:"its"},ids.map(id=>{const it=ITEMS.get(id);if(!it)return null;
    return h("button",{class:"ico "+it.slot,"data-item":id,"aria-label":it.n,onclick:()=>openItem(id)},it.img?h("img",{src:it.img,alt:""}):"");}));
}
function matchTable(rows){
  const hasRank=rows.some(m=>m.b);
  return h("div",{class:"tablewrap"},h("table",{class:"mt"},
    h("thead",null,h("tr",null,h("th",null,"Res."),h("th",null,"Partida"),hasRank?h("th",null,"Rango"):null,h("th",{class:"r"},"K / M / A"),h("th",{class:"r"},"Almas"),h("th",null,"Build (items al final)"))),
    h("tbody",null,rows.map(m=>h("tr",null,
      h("td",{class:"c-res"},h("span",{class:"res "+(m.r?"w":"l")},m.r?"V":"D")),
      h("td",{class:"when c-when"},h("b",null,dtm(m.t)),h("br"),(m.mo==="R"?"Ranked":"Normal")+" · "+dur(m.d)+(m.lv?" · Nv "+m.lv:"")),
      hasRank?h("td",{class:"c-rank"},m.b?rankBadge(m.b):h("span",{class:"when"},"—")):null,
      h("td",{class:"r kda num c-kda"},m.k+" / "+m.de+" / "+m.a),
      h("td",{class:"r num c-nw"},fmtN(m.nw)),
      h("td",{class:"c-build"},itemIcons(m.it),m.bn?h("div",{class:"when"},"Build: "+m.bn):null))))));
}
function recentSummary(rows){
  const w=rows.filter(m=>m.r).length,l=rows.length-w;
  const k=rows.reduce((s,m)=>s+m.k,0),d=rows.reduce((s,m)=>s+m.de,0),a=rows.reduce((s,m)=>s+m.a,0);
  const n=rows.length||1;
  return h("div",{class:"recsum"},
    h("span",{class:"streak","aria-label":"Resultados de la más antigua a la más reciente"},rows.slice().reverse().map(m=>h("i",{class:m.r?"w":""}))),
    h("span",{class:"num"},h("b",{style:"color:var(--win)"},w+" V")," · ",h("b",{style:"color:var(--loss)"},l+" D")," · "+pct(wr(w,l))),
    h("span",{class:"num"},"Promedio K/M/A "+(k/n).toFixed(1)+" / "+(d/n).toFixed(1)+" / "+(a/n).toFixed(1)));
}


/* ability order + match cards */
const LVL=["Desbloquear","Mejora 1 (1 punto)","Mejora 2 (2 puntos)","Mejora 3 (5 puntos)"];
function abilImg(a,cls){return h("span",{class:"aimg "+(cls||""),title:a?a.n:""},a&&a.img?h("img",{src:a.img,alt:""}):null);}
function abilityGrid(x,ao){
  const n=ao.length;
  return h("div",{class:"tablewrap aowrap"},h("table",{class:"aot"},
    h("thead",null,h("tr",null,h("th",null,"Habilidad"),...ao.map((_,j)=>h("th",{class:"num"},String(j+1))))),
    h("tbody",null,x.ab.map((a,i)=>h("tr",null,h("td",{class:"an"},abilImg(a,"xs"),h("span",null,a.n)),
      ...ao.map(([k,l])=>h("td",{class:k===i?"on l"+l:"",title:k===i?a.n+" · "+LVL[l]:null},k===i?(l?String(l):"●"):"")))))),
    h("div",{class:"aolegend"},"● = desbloquear la habilidad · 1, 2, 3 = mejoras (cuestan 1, 2 y 5 puntos). Se lee de izquierda a derecha."));
}
function abilityStrip(x,ao){
  if(!ao||!ao.length)return h("span",{class:"when"},"Sin datos de habilidades");
  return h("div",{class:"astrip","aria-label":"Orden de habilidades"},ao.map(([k,l])=>{const a=x.ab[k];
    return h("span",{class:"astep",title:(a?a.n:"")+" · "+LVL[l]},abilImg(a,"xs"),h("b",{class:l?"":"u"},l?String(l):"●"));}));
}
function teamRow(ids,me){
  return h("div",{class:"team"},ids.map(id=>{const y=HMAP.get(id);if(!y)return null;
    return h("a",{href:"#h-"+id,title:y.n,"aria-label":y.n,class:id===me?"me":""},heroAv(y,true));}));
}
function matchCard(x,m){
  return h("div",{class:"mcard "+(m.r?"w":"l")},
    h("div",{class:"mc-meta"},h("span",{class:"res "+(m.r?"w":"l")},m.r?"Victoria":"Derrota"),
      h("div",{class:"when"},h("b",null,dtm(m.t)),h("br"),"Ranked · "+dur(m.d)),
      m.b?h("div",{class:"when"},"Promedio de la partida",h("br"),rankBadge(m.b)):null),
    h("div",{class:"mc-kda"},h("div",{class:"kda num"},m.k+" / "+m.de+" / "+m.a),h("div",{class:"when num"},fmtN(m.nw)+" almas"+(m.lv?" · Nv "+m.lv:""))),
    h("div",{class:"mc-build"},h("div",{class:"cap"},"Build (orden de compra)"),itemIcons(m.it),h("div",{class:"cap"},"Orden de habilidades"),abilityPlan(x,m.ao,true)),
    h("div",{class:"mc-teams"},h("div",{class:"cap"},"Su equipo"),teamRow([x.id,...(m.al||[])],x.id),h("div",{class:"cap"},"Rivales"),teamRow(m.en||[]),h("a",{class:"btn sm mc-more",href:"#m-"+m.id+"-"+x.id},"Ver partida completa →")));
}

/* ---------- HOME ---------- */
function viewHome(){
  const app=$("#app");app.replaceChildren();
  const P=META.patch||{};const T=TIER.all;
  const top=T?T.rows.filter(r=>HMAP.has(r.h)).slice(0,3):[];
  const visItems=SLOT_ORDER.map(s=>[...ITEMS.values()].filter(i=>i.slot===s&&i.tier===3).sort((a,b)=>(b.m||0)-(a.m||0))[0]).filter(Boolean);
  const visHeroes=HEROES.slice().sort((a,b)=>b.m-a.m).slice(0,3);
  const eter=RANKS.get(11);
  app.append(h("section",{class:"home-hero frame"},h("div",{class:"sky","aria-hidden":"true"}),
    h("div",{class:"home-in"},
      h("div",{class:"eyebrow"},"Estadísticas de Deadlock en español"),
      h("div",{class:"home-logo"},logoSVG(84),h("h1",{class:"t"},"DLK",h("span",null,".GG"))),
      h("p",{class:"tagline"},"Builds, héroes, tier list y ranked de Deadlock, ordenados para que elijas mejor en cada partida."),
      P.n?h("div",{class:"patchchip"},"Parche actual",h("b",null,P.n),"· "+date(P.d),P.u?h("a",{href:P.u,target:"_blank",rel:"noopener"},"Notas del parche"):null):null,
      h("div",{class:"home-search"},heroSearch({id:"homeq",ph:"Busca un héroe…"})),
      h("div",{class:"cta"},h("a",{class:"btn primary",href:"#tier"},"Ver la tier list"),h("a",{class:"btn",href:"#heroes"},"Explorar héroes")))));
  {const f=homeFavs();if(f)app.append(f);}
  const cards=[
    ["#items","Items","Los "+ITEMS.size+" items de la tienda, separados por categoría y nivel.",visItems.map(i=>icon(i))],
    ["#heroes","Héroes y builds",HEROES.length+" héroes con sus habilidades, builds y últimas partidas ranked.",visHeroes.map(x=>heroAv(x))],
    ["#tier","Tier List","Del mejor al peor héroe en el parche actual, por rango.",["S","A","B"].map(t=>h("span",{class:"tpill tc-"+t},t))],
    ["#ranked","Ranked","Tablas de las 5 regiones y el perfil de los 10 mejores con cada héroe.",[eter&&eter.img?h("img",{src:eter.img,alt:"",width:56,height:56}):null]],
    ["#crear","Crear build","Arma tu build con la tienda completa, mira su costo y compártela.",[h("span",{class:"tpill tc-S",style:"width:auto;padding:0 10px;font-size:18px"},"VS")]],
    ["#mapa","Mapa","Campamentos, jefe central, cajas y mejoras, con el minuto en que aparecen.",[h("span",{class:"mapthumb"})]],
  ];
  app.append(h("section",{class:"home-sec"},h("h2",null,"Explora"),
    h("div",{class:"scards"},cards.map(([href,t,d,vis])=>h("a",{class:"scard",href},h("div",{class:"vis","aria-hidden":"true"},vis),h("h3",null,t),h("p",null,d),h("span",{class:"go"},"Entrar →"))))));
  if(top.length)app.append(h("section",{class:"home-sec"},h("h2",null,"Lo más fuerte del parche"),
    h("div",{class:"highlights"},top.map(r=>{const x=HMAP.get(r.h);
      return h("a",{class:"hl-card",href:"#h-"+x.id,style:x.col?`--hc:${x.col}`:null},h("span",{class:"tpic"},x.img?h("img",{src:x.img,alt:""}):null),
        h("span",null,h("span",{class:"eyebrow"},"Tier "+r.t),h("span",{class:"nm",style:"display:block;margin:4px 0"},x.n),
          h("span",{class:"sm num"},"Winrate ",wrSpan(r.w,r.l)," · pick "+pct(r.pr))));})),
    h("p",{class:"note"},"Según todas las partidas desde el inicio del parche. La tier list completa tiene a los "+HEROES.length+" héroes.")));
  app.append(installCard());
  app.append(homeNew());
  app.append(homeCommunity());
  window.scrollTo(0,0);
}

/* ---------- MAP ---------- */
let MAPD=null;
const MAPC={weak:"#d9c27a",medium:"#d98a3a",strong:"#c9584f",vault:"#6fb7c9",midboss:"#e0b25f",buffs:"#86b555",urn:"#a98ad8",statues:"#e3c25a",crates:"#a27f55",tough:"#7f6f5c",snacks:"#5fb49a",shops:"#ece5d3",tele:"#6fa9cf",zip:"#29b1cc",pads:"#b0c4c0",ropes:"#8f9891",veils:"#7b6ca8"};
const MSHAPE={buffs:["dia",14],urn:["round",13],statues:["dia",7],crates:["sq",5],tough:["sq",7],snacks:["round",8],shops:["sq",11],tele:["round",12],pads:["dia",8],ropes:["sq",5],veils:["round",9]};
const AFTER={weak:"después de limpiarlo",medium:"después de limpiarlo",strong:"después de limpiarlo",vault:"después de vaciarla",midboss:"después de morir",statues:"después de romperla",crates:"después de romperla",tough:"después de romperla",snacks:"después de recogerlo"};
const mmss=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
function timing(L){
  if(L.first==null)return {a:"Sin tiempo publicado",b:"El juego no incluye su tiempo en estos datos"};
  if(!L.every&&!L.first)return {a:L.firstTxt||"Siempre disponible",b:""};
  const a=L.firstTxt||("Aparece al minuto "+mmss(L.first));
  const b=L.id==="buffs"?"Aparece una nueva cada "+mmss(L.every):"Reaparece "+mmss(L.every)+" "+(AFTER[L.id]||"después");
  return {a,b};
}
const LANE_N={"#f1cc30":"amarilla","#29b1cc":"azul","#59b247":"verde"};MAPC.lanes="#F1CC30";
if(Array.isArray(st.mapOn)&&!st.lanesOn){st.mapOn.push("lanes");st.lanesOn=1;}
if(!Array.isArray(st.mapOn))st.mapOn=["lanes","weak","medium","strong","vault","midboss","buffs","urn","statues"];
if(!st.mapBase)st.mapBase="surface";
let mapZ=1;
function viewMap(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":"La ciudad"},"Mapa"),h("p",null,"El mapa actual del juego. Activa o desactiva capas para ver dónde están los campamentos, el jefe central, las cajas y las mejoras, a qué minuto aparecen y cada cuánto vuelven. Toca cualquier punto para ver su detalle.")),
    h("div",{class:"src"},"Posiciones y tiempos de los archivos del juego vía ",h("a",{href:"https://deadlock-api.com",target:"_blank",rel:"noopener"},"deadlock-api.com"))));
  const holder=h("div",null,h("div",{class:"loading"},"Cargando el mapa…"));app.append(holder);
  const go=()=>{holder.replaceChildren();buildMap(holder);};
  if(MAPD)go();else fetch("map.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{MAPD=d;go();})
    .catch(e=>holder.replaceChildren(h("div",{class:"empty"},"No se pudo cargar el mapa ("+e.message+"). Recarga la página.")));
}
function buildMap(holder){
  const zipL=MAPD.layers.find(x=>x.id==="zip");
  const L=(zipL?[{id:"lanes",n:"Líneas del mapa",g:"Líneas",pts:[],lanes:zipL.lines,c:3,first:0,every:0,firstTxt:"Amarilla, azul y verde",d:"Las tres líneas por donde avanzan los soldados de cada equipo. Solo se marcan en la vista de superficie."}]:[]).concat(MAPD.layers);
  const BASES=[["surface","Superficie","assets/map-surface.webp","Superficie"],["tunnels","Túneles del centro","assets/map-tunnels.webp","Túnel centro"],["rats","Túneles de ratas","assets/map-rats.webp","Túnel ratas"]];
  const base=h("img",{class:"base",src:(BASES.find(b=>b[0]===st.mapBase)||BASES[0])[2],alt:"Mapa de Deadlock",draggable:"false"});
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("class","lines");svg.setAttribute("viewBox","0 0 1000 1000");svg.setAttribute("preserveAspectRatio","none");
  const marks=h("div",{class:"marks"});
  const tip=h("div",{class:"maptip",hidden:true,role:"status"});
  const inner=h("div",{class:"mapinner"},base,svg,marks,tip);
  const scroll=h("div",{class:"mapscroll"},inner);
  const setZ=z=>{const cx=(scroll.scrollLeft+scroll.clientWidth/2)/inner.clientWidth,cy=(scroll.scrollTop+scroll.clientHeight/2)/inner.clientHeight;
    mapZ=Math.max(1,Math.min(4,z));inner.style.width=(mapZ*100)+"%";
    requestAnimationFrame(()=>{scroll.scrollLeft=cx*inner.clientWidth-scroll.clientWidth/2;scroll.scrollTop=cy*inner.clientHeight-scroll.clientHeight/2;});};
  const ctl=h("div",{class:"mapctl"},h("button",{"aria-label":"Acercar",onclick:()=>setZ(mapZ+0.5)},"+"),h("button",{"aria-label":"Alejar",onclick:()=>setZ(mapZ-0.5)},"−"),h("button",{"aria-label":"Restablecer zoom",onclick:()=>setZ(1)},"⟲"));
  const box=h("div",{class:"mapbox frame"},scroll,ctl);
  // drag to pan
  let drag=null;
  scroll.addEventListener("pointerdown",e=>{if(e.target.closest(".mk")||mapZ===1)return;drag={x:e.clientX,y:e.clientY,l:scroll.scrollLeft,t:scroll.scrollTop};scroll.classList.add("drag");scroll.setPointerCapture(e.pointerId);});
  scroll.addEventListener("pointermove",e=>{if(!drag)return;scroll.scrollLeft=drag.l-(e.clientX-drag.x);scroll.scrollTop=drag.t-(e.clientY-drag.y);});
  const end=()=>{drag=null;scroll.classList.remove("drag");};
  scroll.addEventListener("pointerup",end);scroll.addEventListener("pointercancel",end);
  inner.addEventListener("click",e=>{if(!e.target.closest(".mk"))tip.hidden=true;});
  function showTip(Lr,pt){const t=timing(Lr);tip.replaceChildren(h("b",null,Lr.n),h("div",{class:"tm"},t.a+(t.b?" · "+t.b:"")),h("p",null,Lr.d));
    tip.style.left=(pt[0]*100)+"%";tip.style.top=(pt[1]*100)+"%";tip.hidden=false;
    tip.style.transform=pt[1]<0.2?"translate(-50%,16px)":"translate(-50%,calc(-100% - 14px))";}
  function draw(){
    marks.replaceChildren();while(svg.firstChild)svg.removeChild(svg.firstChild);tip.hidden=true;
    if(st.mapOn.includes("lanes")&&st.mapBase==="surface")drawLanes(L[0].lanes||[]);
    for(const Lr of L){if(!st.mapOn.includes(Lr.id))continue;const c=MAPC[Lr.id]||"#fff";
      (Lr.lines||[]).forEach(ln=>{const pl=document.createElementNS("http://www.w3.org/2000/svg","polyline");pl.setAttribute("points",ln.p.map(p=>(p[0]*1000).toFixed(1)+","+(p[1]*1000).toFixed(1)).join(" "));
        pl.setAttribute("fill","none");pl.setAttribute("stroke",ln.c||c);pl.setAttribute("stroke-width","3");pl.setAttribute("vector-effect","non-scaling-stroke");pl.setAttribute("opacity",".85");svg.appendChild(pl);});
      (Lr.links||[]).forEach(([a,b])=>{const ln=document.createElementNS("http://www.w3.org/2000/svg","line");ln.setAttribute("x1",a[0]*1000);ln.setAttribute("y1",a[1]*1000);ln.setAttribute("x2",b[0]*1000);ln.setAttribute("y2",b[1]*1000);
        ln.setAttribute("stroke",c);ln.setAttribute("stroke-width","1.5");ln.setAttribute("stroke-dasharray","6 6");ln.setAttribute("vector-effect","non-scaling-stroke");svg.appendChild(ln);});
      for(const pt of Lr.pts){
        const sh=MSHAPE[Lr.id];
        const inside=Lr.icon?h("img",{src:"assets/"+Lr.icon+".webp",alt:""}):h("span",{class:"dot"+(sh&&sh[0]==="round"?" round":"")+(sh&&sh[0]==="dia"?" dia":""),style:sh?`--s:${sh[1]}px`:null});
        marks.append(h("button",{class:"mk"+(Lr.id==="midboss"?" boss":""),style:`left:${pt[0]*100}%;top:${pt[1]*100}%;--mc:${c}`,"aria-label":Lr.n,onclick:e=>{e.stopPropagation();showTip(Lr,pt);},onmouseenter:()=>showTip(Lr,pt)},inside));
      }}
  }
  function drawLanes(lines){
    const NS="http://www.w3.org/2000/svg";
    const pts=ln=>ln.p.map(p=>(p[0]*1000).toFixed(1)+","+(p[1]*1000).toFixed(1)).join(" ");
    for(const ln of lines){
      for(const [w,o] of [[18,".22"],[5,".95"]]){const pl=document.createElementNS(NS,"polyline");pl.setAttribute("points",pts(ln));pl.setAttribute("fill","none");pl.setAttribute("stroke",ln.c);
        pl.setAttribute("stroke-width",String(w));pl.setAttribute("stroke-linecap","round");pl.setAttribute("stroke-linejoin","round");pl.setAttribute("vector-effect","non-scaling-stroke");pl.setAttribute("opacity",o);svg.appendChild(pl);}
    }
  }
  // layers panel
  const groups=[...new Set(L.map(x=>x.g))];
  const panel=h("aside",{class:"layers","aria-label":"Capas del mapa"},
    h("div",{class:"lgrp"},h("div",{class:"gh"},"Vista del mapa"),h("div",{class:"seg",role:"group","aria-label":"Vista del mapa"},BASES.map(([k,t,src,sh])=>h("button",{title:t,"aria-label":t,"aria-pressed":String(st.mapBase===k),onclick:e=>{st.mapBase=k;save();base.src=src;draw();e.currentTarget.parentNode.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));}},sh)))),
    groups.map(g=>{const rows=L.filter(x=>x.g===g);
      const toggleAll=on=>{rows.forEach(r=>{const i=st.mapOn.indexOf(r.id);if(on&&i<0)st.mapOn.push(r.id);if(!on&&i>=0)st.mapOn.splice(i,1);});save();draw();
        panel.querySelectorAll("input[data-l]").forEach(inp=>inp.checked=st.mapOn.includes(inp.dataset.l));};
      return h("div",{class:"lgrp"},h("div",{class:"gh"},g,h("span",null,h("button",{onclick:()=>toggleAll(true)},"Todo")," · ",h("button",{onclick:()=>toggleAll(false)},"Nada"))),
        rows.map(r=>{const t=timing(r);const sh=MSHAPE[r.id];
          const inp=h("input",{type:"checkbox",id:"ly-"+r.id,"data-l":r.id,checked:st.mapOn.includes(r.id)});
          inp.onchange=()=>{const i=st.mapOn.indexOf(r.id);if(inp.checked&&i<0)st.mapOn.push(r.id);if(!inp.checked&&i>=0)st.mapOn.splice(i,1);save();draw();};
          return h("label",{class:"lrow",for:"ly-"+r.id,style:`--mc:${MAPC[r.id]}`},inp,
            h("span",{class:"sw mk"+(r.id==="midboss"?" boss":""),style:`position:static;transform:none;--mc:${MAPC[r.id]}`},r.icon?h("img",{src:"assets/"+r.icon+".webp",alt:""}):r.id==="lanes"?h("span",{class:"laneSw"},h("i",{style:"background:#F1CC30"}),h("i",{style:"background:#29b1cc"}),h("i",{style:"background:#59b247"})):r.id==="zip"?h("span",{class:"dot",style:"--s:18px;height:3px"}):h("span",{class:"dot"+(sh&&sh[0]==="round"?" round":"")+(sh&&sh[0]==="dia"?" dia":""),style:`--s:${r.id==="midboss"?14:Math.max(8,sh?sh[1]:8)}px`})),
            h("span",null,h("span",{class:"ln"},r.n+" ",h("span",{class:"lt",style:"display:inline"},"("+r.c+")")),h("span",{class:"lt"},h("b",null,t.a),t.b?" · "+t.b:"")));}));}));
  const timed=L.filter(x=>x.first!=null&&x.every>0);
  const MAX=25*60;
  const tl=h("section",{class:"tlbox"},
    h("div",{class:"tlh"},h("h3",null,"Línea de tiempo de la partida"),h("span",{class:"src"},"Primeros 25 min · desliza a los lados si no ves todo")),
    h("div",{class:"tlscroll"},h("div",{class:"tlgrid"},
      timed.map(Lr=>{const ticks=[];for(let t=Lr.first;t<=MAX;t+=Lr.every)ticks.push(t);
        return h("div",{class:"tl2",style:`--mc:${MAPC[Lr.id]}`},
          h("span",{class:"nm",title:Lr.n},h("span",{class:"ic"},Lr.icon?h("img",{src:"assets/"+Lr.icon+".webp",alt:""}):h("span",{class:"dot"})),Lr.n),
          h("div",{class:"tl-track","aria-label":Lr.n+": "+ticks.map(mmss).join(", ")},ticks.map((t,i)=>h("i",{class:i?"":"f",style:`left:${t/MAX*100}%`,title:mmss(t)}))));}),
      h("div",{class:"tl2 axis"},h("span",{class:"nm"},"Minuto"),h("div",{class:"ax"},[0,5,10,15,20,25].map(m=>h("span",{style:`left:${m/25*100}%`},m+":00")))))),
    h("div",{class:"tlnote"},"Rombo con borde = primera aparición. Los demás = lo más pronto que puede volver si se elimina en cuanto aparece."));
  holder.append(h("div",{class:"mapwrap"},h("div",{class:"mapleft"},box,tl),panel));
  draw();
}

const TYPE_ES={healer:"Sanador",assassin:"Asesino",brawler:"Peleador",marksman:"Tirador",mystic:"Místico"};
function fixType(t){if(!t)return t;return TYPE_ES[t.toLowerCase()]||t.charAt(0).toUpperCase()+t.slice(1);}

const JUMP=[["guide","Guía"],["Rendimiento","Rendimiento"],["¿Cuándo pega","Etapas"],["Counters","Counters"],["Duelos","Duelos"],["Habilidades","Habilidades"],["Builds","Builds"],["Mejores items","Items por minuto"],["Últimas","Partidas"],["Items en","Items"],["Cambios","Parches"]];
let jumpObs=null;
function jumpBar(app){
  if(jumpObs){jumpObs.disconnect();jumpObs=null;}
  const T=[];const g=app.querySelector(".guide");if(g)T.push([g,"Guía"]);
  app.querySelectorAll("h3.sec-h").forEach(e=>{const t=e.textContent.trim();const j=JUMP.find(([k])=>k!=="guide"&&t.startsWith(k));T.push([e,j?j[1]:t]);});
  if(T.length<3)return;
  const hdr=$("header.top");const top=hdr?hdr.offsetHeight:0;
  const nav=h("nav",{class:"jump","aria-label":"Secciones del héroe",style:"top:"+top+"px"});
  app.style.setProperty("--jt",(top+60)+"px");
  const links=T.map(([el,lab],i)=>{el.id=el.id||"s-"+i;return h("a",{href:"#",onclick:ev=>{ev.preventDefault();el.scrollIntoView({behavior:"smooth",block:"start"});}},lab);});
  nav.append(...links);
  const d=app.querySelector(".dossier");if(d)d.after(nav);else app.prepend(nav);
  const upd=()=>{if(!nav.isConnected){removeEventListener("scroll",onS);return;}
    const tp=hdr?hdr.offsetHeight:0;nav.style.top=tp+"px";app.style.setProperty("--jt",(tp+60)+"px");
    let cur=0;T.forEach(([el],i)=>{if(el.getBoundingClientRect().top<tp+90)cur=i;});
    links.forEach((a,i)=>a.classList.toggle("on",i===cur));
    if(nav.scrollWidth>nav.clientWidth){const a=links[cur];nav.scrollLeft=a.offsetLeft-nav.clientWidth/2+a.offsetWidth/2;}};
  let raf=0;const onS=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;upd();});};
  jumpObs={disconnect:()=>removeEventListener("scroll",onS)};
  addEventListener("scroll",onS,{passive:true});upd();
}

/* ---------- RANKED PROFILES ---------- */
const RANKED={};
function loadRanked(reg){
  if(RANKED[reg])return Promise.resolve(RANKED[reg]);
  return fetch("ranked-"+reg+".json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(rows=>{const m=new Map();rows.forEach(r=>m.set(r.h,r));RANKED[reg]=m;return m;});
}

/* ---------- GAME PHASES ---------- */
const PHASES=[["e","Inicio","Partidas de menos de 31 min"],["m","Mitad","Partidas de 31 a 39 min"],["l","Final","Partidas de más de 39 min"]];
function phaseLabel(r){return r>=.52?["Fuerte","up"]:r<=.48?["Débil","dn"]:["Normal","mid"];}
function phaseSection(x){
  if(!x.ph)return null;
  const rs=PHASES.map(([k])=>{const v=x.ph[k];return v?wr(v[0],v[1]):null;});
  if(rs.some(r=>r==null))return null;
  const best=rs.indexOf(Math.max(...rs));
  const diff=rs[2]-rs[0];
  const trend=diff>=0.02?"gana fuerza conforme avanza la partida":diff<=-0.02?"pierde fuerza conforme avanza la partida":"se mantiene parejo durante toda la partida";
  const sum=h("p",{class:"ph-sum"},h("strong",null,x.n+" tiene más impacto al "+PHASES[best][1].toLowerCase()+" de la partida")," y "+trend+".");
  return h("section",null,h("h3",{class:"sec-h"},"¿Cuándo pega más fuerte?"),
    h("p",{class:"sec-p"},"Winrate de "+x.n+" según cuánto duró la partida, desde el parche actual. Si gana más las partidas cortas, es fuerte al inicio; si gana más las largas, escala hacia el final."),
    sum,
    h("div",{class:"phases"},PHASES.map(([k,t,d],i)=>{const v=x.ph[k],r=rs[i],[lab,cls]=phaseLabel(r);
      return h("div",{class:"phase"+(i===best?" best":"")},
        h("div",{class:"ph-t"},t,i===best?h("span",{class:"ph-star"},"Su mejor momento"):null),
        h("div",{class:"ph-d"},d),
        h("div",{class:"ph-lab "+cls},lab),
        h("div",{class:"ph-wr num"},pct(r)),
        h("div",{class:"ph-bar"},h("i",{style:`width:${Math.max(0,Math.min(100,(r-.4)/.2*100))}%`}),h("b",{"aria-hidden":"true"})),
        h("div",{class:"ph-m num"},fmtK(v[0]+v[1])+" partidas"));})),
    h("p",{class:"note"},"Fuerte = gana 52 % o más · Débil = 48 % o menos. La marca en cada barra es el 50 %."));
}

/* ---------- SIMPLE ABILITY ORDER ---------- */
function abilityPlanData(ao){
  const unlock=[];const last={};const lv=[0,0,0,0];const firstUp={};
  ao.forEach(([k,l],j)=>{if(l===0){if(!unlock.includes(k))unlock.push(k);}else{lv[k]=Math.max(lv[k],l);if(firstUp[k]==null)firstUp[k]=j;if(l===3)last[k]=j;}});
  const prio=[0,1,2,3].filter(k=>lv[k]>0).sort((a,b)=>{const A=last[a]??1e9,B=last[b]??1e9;if(A!==B)return A-B;if(lv[b]!==lv[a])return lv[b]-lv[a];return (firstUp[a]??1e9)-(firstUp[b]??1e9);});
  return {unlock,prio,lv};
}
function abilityChip(x,k,num,sub){const a=x.ab[k];
  return h("span",{class:"achip"},num!=null?h("b",{class:"anum"},String(num)):null,abilImg(a,"sm"),h("span",{class:"an2"},h("span",null,a?a.n:"?"),sub?h("small",null,sub):null));}
function abilityPlan(x,ao,compact){
  if(!ao||!ao.length)return h("span",{class:"when"},"Sin datos de habilidades");
  const {unlock,prio,lv}=abilityPlanData(ao);
  const arrow=()=>h("span",{class:"aarrow","aria-hidden":"true"},"›");
  const join=(arr,fn)=>arr.flatMap((k,i)=>i?[arrow(),fn(k,i)]:[fn(k,i)]);
  if(compact){
    return h("div",{class:"aplan compact"},
      h("div",{class:"arow"},h("span",{class:"albl"},"Desbloqueo"),h("span",{class:"aseq"},unlock.map((k,i)=>h("span",{class:"amini",title:(i+1)+". "+(x.ab[k]?x.ab[k].n:"")},abilImg(x.ab[k],"xs"),h("b",null,String(i+1)))))),
      prio.length?h("div",{class:"arow"},h("span",{class:"albl"},"Prioridad"),h("span",{class:"aseq"},join(prio,k=>h("span",{class:"amini",title:(x.ab[k]?x.ab[k].n:"")+" · nivel "+lv[k]},abilImg(x.ab[k],"xs"))))):null);
  }
  const steps=h("details",{class:"asteps"},h("summary",null,"Ver los "+ao.length+" puntos uno por uno"),
    h("ol",null,ao.map(([k,l])=>h("li",null,abilImg(x.ab[k],"xs"),h("span",null,(l?"Mejorar ":"Desbloquear ")+(x.ab[k]?x.ab[k].n:"")+(l?" (nivel "+l+")":""))))));
  return h("div",{class:"aplan"},
    h("div",{class:"astep2"},h("div",{class:"ah2"},h("span",{class:"anum big"},"1"),"Desbloquea las habilidades en este orden"),
      h("div",{class:"aseq"},join(unlock,(k,i)=>abilityChip(x,k,i+1)))),
    prio.length?h("div",{class:"astep2"},h("div",{class:"ah2"},h("span",{class:"anum big"},"2"),"Después, gasta tus puntos de mejora en este orden"),
      h("div",{class:"aseq"},join(prio,(k,i)=>abilityChip(x,k,null,lv[k]===3?"al máximo":"hasta nivel "+lv[k]))),
      h("p",{class:"note",style:"margin-top:6px"},"Sube la primera hasta el máximo antes de pasar a la siguiente.")):null,
    steps);
}

/* ---------- TRACKER ---------- */
let TIDX=null;const TSH={};
if(!st.treg)st.treg="";if(!st.tmodef)st.tmodef="all";
function tagsOf(p){const t=[];(p.lb||[]).forEach(e=>t.push("#"+e.r+" en "+REGN[e.reg]));(p.hl||[]).slice(0,3).forEach(e=>{const x=HMAP.get(e.h);if(x)t.push("Top "+e.r+" con "+x.n+" · "+REGN[e.reg]);});if((p.hl||[]).length>3)t.push("+"+(p.hl.length-3)+" héroes más");return t;}
/* ---------- LIVE API (deadlock-api.com, se consulta desde el navegador) ---------- */
const API="https://api.deadlock-api.com/v1";
const LIVEC=new Map();
function api(path,ttl){ttl=ttl||120000;const c=LIVEC.get(path);if(c&&Date.now()-c.t<ttl)return c.p;
  const p=fetch(API+path).then(r=>{if(r.status===404)return null;if(r.status===429)throw new Error("hay muchas consultas en este momento, intenta en unos segundos");if(!r.ok)throw new Error("error "+r.status);return r.json();});
  LIVEC.set(path,{t:Date.now(),p});p.catch(()=>LIVEC.delete(path));return p;}
let HIDDEN=null,HIDDEN_SET=new Set();
function loadHidden(){if(!HIDDEN)HIDDEN=fetch("ocultos.json").then(r=>r.ok?r.json():[]).then(a=>new Set((Array.isArray(a)?a:[]).map(Number))).catch(()=>new Set()).then(x=>{HIDDEN_SET=x;return x;});return HIDDEN;}
function parseSteam(v){v=String(v||"").trim();if(!v)return null;
  let m=v.match(/(7656\d{13})/);if(m)return {id:Number(BigInt(m[1])-76561197960265728n)};
  m=v.match(/steamcommunity\.com\/id\/([^\/?#\s]+)/i);if(m)return {vanity:decodeURIComponent(m[1])};
  m=v.match(/^\[?U:1:(\d+)\]?$/i);if(m)return {id:+m[1]};
  if(/^\d{4,10}$/.test(v))return {id:+v};
  return null;}
function sigOf(hid){const x=HMAP.get(hid);return ((x&&x.ab)||[]).map(a=>a.id);}
function abilityOrderOf(items,sig){const out=[],lv=[0,0,0,0];
  for(const it of [...(items||[])].sort((a,b)=>a.game_time_s-b.game_time_s)){const k=sig.indexOf(it.item_id);if(k<0)continue;
    if(!it.upgrade_id)out.push([k,0]);else if(lv[k]<3){lv[k]++;out.push([k,lv[k]]);}}
  return out;}
function finalItemsOf(items){const out=[];
  for(const it of [...(items||[])].sort((a,b)=>a.game_time_s-b.game_time_s)){const i=it.item_id;if(ITEMS.has(i)&&!it.sold_time_s&&!out.includes(i))out.push(i);}
  return out.slice(0,14);}
function historyToMs(rows){
  return (Array.isArray(rows)?rows:[]).filter(r=>r.game_mode===1&&(r.match_mode===1||r.match_mode===4)).sort((a,b)=>b.start_time-a.start_time)
    .map(r=>({id:r.match_id,h:r.hero_id,t:r.start_time,d:r.match_duration_s,r:r.match_result===r.player_team?1:0,k:r.player_kills,de:r.player_deaths,a:r.player_assists,
      nw:r.net_worth,lv:r.hero_level,mo:r.match_mode===4?"R":"N",b:r.ranked_display_badge||0}));}
async function loadPlayer(id){
  const [pr,rk,mh,hs]=await Promise.allSettled([api("/players/steam?account_ids="+id,600000),api("/players/"+id+"/rank"),api("/players/"+id+"/match-history"),api("/players/hero-stats?account_ids="+id+"&game_mode=normal",600000)]);
  if(mh.status==="rejected"&&pr.status==="rejected")throw mh.reason;
  const prof=pr.status==="fulfilled"&&Array.isArray(pr.value)?pr.value[0]||null:null;
  const rank=rk.status==="fulfilled"&&rk.value?rk.value:null;
  const all=mh.status==="fulfilled"?historyToMs(mh.value):[];
  const heroes=hs.status==="fulfilled"&&Array.isArray(hs.value)?hs.value.filter(x=>HMAP.has(x.hero_id)&&x.matches_played).sort((a,b)=>b.matches_played-a.matches_played):[];
  return {id,prof,badge:(rank&&rank.badge)||(all.find(m=>m.b)||{}).b||0,ms:all.slice(0,30),total:all.length,heroes,histErr:mh.status==="rejected"?mh.reason:null};
}
// build y orden de habilidades de sus últimas partidas (una sola consulta)
function enrichBuilds(id,ms){
  const need=ms.filter(m=>!m.it).slice(0,15);if(!need.length)return Promise.resolve(false);
  return api("/matches/metadata?match_ids="+need.map(m=>m.id).join(",")+"&account_ids="+id+"&only_filtered_players=true&include_player_items=true&limit="+need.length,600000).then(rows=>{
    const by=new Map();(rows||[]).forEach(r=>{const p=(r.players||[]).find(q=>q.account_id===id);if(p)by.set(r.match_id,p);});
    need.forEach(m=>{const p=by.get(m.id);if(p){m.it=finalItemsOf(p.items);m.ao=abilityOrderOf(p.items,sigOf(m.h));}else m.it=m.it||null;m._nb=!p;});
    return true;});
}
// partida completa en vivo, con el mismo formato que los archivos match/*.json
const R_MAP=10752;
function matchFromMeta(d,names){
  const ps=[];let times=null;
  for(const p of [...d.players].sort((a,b)=>a.team-b.team||a.player_slot-b.player_slot)){
    const sig=sigOf(p.hero_id);
    const its=[...(p.items||[])].sort((a,b)=>a.game_time_s-b.game_time_s).filter(it=>!sig.includes(it.item_id)&&ITEMS.has(it.item_id)&&ITEMS.get(it.item_id).cost).map(it=>[it.item_id,it.game_time_s,it.sold_time_s||0]);
    const stt=p.stats||[];if(!times||stt.length>times.length)times=stt.map(s=>s.time_stamp_s);
    const last=stt[stt.length-1]||{};
    ps.push({s:p.player_slot,tm:p.team,h:p.hero_id,a:p.account_id,n:names.get(p.account_id)||null,k:p.kills||0,de:p.deaths||0,as:p.assists||0,nw:p.net_worth||0,lh:p.last_hits||0,dn:p.denies||0,
      lv:p.level||0,ln:p.assigned_lane,dmg:last.player_damage||0,heal:last.player_healing||0,tk:last.player_damage_taken||0,obj:last.boss_damage||0,it:its,ao:abilityOrderOf(p.items,sig),
      nws:stt.map(s=>s.net_worth),dt:(p.death_details||[]).filter(x=>x.death_pos).map(x=>[x.game_time_s,+(.5+x.death_pos.x/(2*R_MAP)).toFixed(4),+(.5-x.death_pos.y/(2*R_MAP)).toFixed(4),x.killer_player_slot]),
      r:p.team===d.winning_team?1:0});
  }
  return {id:d.match_id,t:d.start_time,d:d.duration_s,wt:d.winning_team,b0:d.average_badge_team0||0,b1:d.average_badge_team1||0,mo:d.match_mode,ts:times||[],
    obj:(d.objectives||[]).filter(o=>o.destroyed_time_s).map(o=>[o.team,o.team_objective_id,o.destroyed_time_s]),mb:(d.mid_boss||[]).map(x=>[x.team_killed,x.destroyed_time_s]),p:ps,live:1};
}
async function liveMatch(id){
  const r=await api("/matches/"+id+"/metadata",1800000);
  if(!r||!r.match_info)throw new Error("la partida no está disponible");
  const d=r.match_info;const hid=await loadHidden();
  const accs=[...new Set(d.players.map(p=>p.account_id).filter(Boolean))];
  const names=new Map();
  try{(await api("/players/steam?account_ids="+accs.join(","),600000)||[]).forEach(x=>{if(!hid.has(x.account_id))names.set(x.account_id,x.personaname);});}catch(e){}
  const m=matchFromMeta(d,names);m.p.forEach(p=>{if(hid.has(p.a))p.a=null;});return m;
}

function viewTracker(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":"Todos los jugadores"},"Tracker"),h("p",null,"Busca a cualquier jugador de Deadlock por su nombre de Steam, o pega el link de su perfil. Verás su rango, sus héroes y sus últimas partidas con la build que se hizo y el orden de sus habilidades.")),
    srcNote(null,true)));
  const body=h("div",null,h("div",{class:"loading"},"Cargando jugadores…"));app.append(body);
  const go=()=>{body.replaceChildren();buildTracker(body);};
  Promise.all([TIDX?TIDX:fetch("tracker-index.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{TIDX=d;d.forEach(p=>p._n=norm(p.n));return d;}),loadHidden()])
    .then(go).catch(e=>body.replaceChildren(h("div",{class:"empty"},"No se pudo cargar el tracker ("+e.message+"). Recarga la página.")));
}
function openPlayer(id){go2("p-"+id);}
function buildTracker(body){
  const q=h("input",{type:"search",id:"tq",placeholder:"Nombre de Steam, link de perfil o ID…",value:st.tq||"","aria-label":"Buscar jugador",autocomplete:"off"});
  const regs=[["","Todas"],...Object.keys(REGN).map(r=>[r,REGN[r]])];
  const seg=h("div",{class:"seg",role:"group","aria-label":"Región de las tablas oficiales"},regs.map(([k,t])=>h("button",{"aria-pressed":String(st.treg===k),onclick:e=>{st.treg=k;save();seg.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));draw();}},t)));
  const res=h("div",{class:"tres"});const prof=h("div",{id:"tprof"});let first=null,drawn=false;
  let live={q:"",rows:null,err:null,busy:false},timer=0;
  body.append(h("div",{class:"filters"},h("div",{class:"hsearch"},q),seg),
    h("p",{class:"note",style:"margin:-8px 0 14px"},"Encuentra a cualquier jugador que tenga partidas registradas en deadlock-api.com. Sin búsqueda, la lista muestra a los mejores de las tablas oficiales; las regiones solo filtran esa lista."),
    h("div",{class:"tgrid2"+(st.tp!=null?" pfirst":"")},res,prof));
  const row=(id,name,right,sub,av)=>h("button",{class:"trow"+(st.tp===id?" sel":""),onclick:()=>openPlayer(id)},
    h("span",{class:"tn"},av?h("img",{class:"tav",src:av,alt:"",loading:"lazy",width:22,height:22}):null,name||("Cuenta "+id)),right||h("span",{class:"when"},""),sub?h("span",{class:"tt"},sub):null);
  function liveSearch(raw){
    clearTimeout(timer);live={q:raw,rows:null,err:null,busy:true};
    timer=setTimeout(()=>{api("/players/steam-search?search_query="+encodeURIComponent(raw)+"&limit=20",300000).then(r=>{if(live.q!==raw)return;live.rows=Array.isArray(r)?r:[];live.busy=false;draw(true);})
      .catch(e=>{if(live.q!==raw)return;live.err=e.message;live.busy=false;draw(true);});},350);
  }
  function draw(fromLive){
    const raw=q.value.trim();const qq=norm(raw);st.tq=raw;
    const sid=parseSteam(raw);const hid=HIDDEN_SET;
    let L=TIDX.filter(p=>!hid.has(p.i)&&(!st.treg||(p.g||[]).includes(st.treg))&&(!qq||p._n.includes(qq)));
    if(qq)L.sort((a,b)=>a._n.indexOf(qq)-b._n.indexOf(qq)||(b.b||0)-(a.b||0));
    else L.sort((a,b)=>{const ra=Math.min(...(a.lb||[]).filter(e=>!st.treg||e.reg===st.treg).map(e=>e.r),999),rb=Math.min(...(b.lb||[]).filter(e=>!st.treg||e.reg===st.treg).map(e=>e.r),999);return ra-rb||(b.b||0)-(a.b||0);});
    const nf=L[0]||null;if(st.tp==null&&nf!==first){first=nf;if(drawn)renderTP();}else first=nf;
    const kids=[];
    if(sid&&sid.id!=null){kids.push(h("div",{class:"tres-h"},"Cuenta de Steam"),h("div",{class:"tlist"},row(sid.id,"Abrir la cuenta "+sid.id,null,"Del link o ID que pegaste")));}
    else if(sid&&sid.vanity&&!fromLive&&live.q!==sid.vanity){liveSearch(sid.vanity);}
    if(qq){
      const loc=L.slice(0,8);
      if(loc.length)kids.push(h("div",{class:"tres-h"},"En las tablas oficiales"),h("div",{class:"tlist"},loc.map(p=>row(p.i,p.n,p.b?rankBadge(p.b):null,tagsOf(p)[0]||""))));
      const term=sid&&sid.vanity?sid.vanity:raw;
      if(!(sid&&sid.id!=null)){
        if(term.length>=2&&live.q!==term&&!fromLive)liveSearch(term);
        kids.push(h("div",{class:"tres-h"},"Todos los jugadores"+(sid&&sid.vanity?" · “"+sid.vanity+"”":"")));
        if(term.length<2)kids.push(h("div",{class:"empty"},"Escribe al menos 2 letras."));
        else if(live.busy||live.q!==term)kids.push(h("div",{class:"loading",style:"padding:18px 0"},"Buscando jugadores…"));
        else if(live.err)kids.push(h("div",{class:"empty"},"No se pudo buscar ("+live.err+")."));
        else{const R=(live.rows||[]).filter(x=>!hid.has(x.account_id)&&!loc.some(p=>p.i===x.account_id));
          kids.push(R.length?h("div",{class:"tlist"},R.map(x=>row(x.account_id,x.personaname,x.last_team_avg_badge?rankBadge(x.last_team_avg_badge):null,x.matches_played_last_30d?fmtN(x.matches_played_last_30d)+" partidas en los últimos 30 días":"Sin partidas recientes",x.avatar))):
            h("div",{class:"empty"},sid&&sid.vanity?"No encontré un perfil con ese nombre. Los links con nombre personalizado (/id/…) se buscan por nombre; si no aparece, pega el link con números (/profiles/…) o su ID de amigo.":"No encontré a nadie con ese nombre. Revisa cómo se escribe; es el nombre que tiene en Steam."));}
      }
    }else{
      kids.push(h("div",{class:"tres-h"},"Mejor clasificados"+(st.treg?" · "+REGN[st.treg]:"")),
        h("div",{class:"tlist"},L.slice(0,40).map(p=>row(p.i,p.n,p.b?rankBadge(p.b):h("span",{class:"when"},"Sin rango"),tagsOf(p)[0]||""))));
    }
    res.replaceChildren(...kids);
  }
  let tok=0;
  function renderTP(){
    const id=st.tp!=null?st.tp:(first&&first.i);const my=++tok;
    prof.replaceChildren();
    if(id==null){prof.append(h("div",{class:"empty tp-empty"},"Busca a un jugador para ver sus últimas partidas."));return;}
    if(HIDDEN_SET.has(id)){prof.append(h("div",{class:"empty tp-empty"},"Este jugador pidió no aparecer en DLK.GG."));return;}
    const top=TIDX.find(z=>z.i===id)||null;
    if(st.tp==null&&top)prof.append(h("p",{class:"note",style:"margin:0 0 8px"},"Mostrando a "+top.n+", el primero de la lista. Busca a cualquier otro jugador arriba."));
    const holder=h("div",null,h("div",{class:"loading",style:"padding:30px 0"},"Cargando el perfil…"));prof.append(holder);
    loadPlayer(id).then(P=>{if(my!==tok)return;const nm=(P.prof&&P.prof.personaname)||(top&&top.n);if(nm&&CUR==="p-"+id)document.title=nm+" · Tracker de Deadlock | DLK.GG";holder.replaceChildren(profileCard(P,top));
      if(P.ms.length)enrichBuilds(id,P.ms).then(ok=>{if(ok&&my===tok){holder.replaceChildren(profileCard(P,top));}}).catch(()=>{P.ms.forEach(m=>{if(m.it===undefined)m._nb=true;});if(my===tok)holder.replaceChildren(profileCard(P,top));});})
      .catch(e=>{if(my!==tok)return;
        if(top)return staticProfile(top,holder);
        holder.replaceChildren(h("div",{class:"empty"},"No se pudo cargar este jugador ("+e.message+"). Intenta de nuevo en un momento."));});
  }
  function staticProfile(p,holder){
    const sh=p.s;
    if(!TSH[sh]){fetch("tracker-"+sh+".json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{const m=new Map();d.forEach(z=>m.set(z.i,z));TSH[sh]=m;staticProfile(p,holder);})
      .catch(e=>holder.replaceChildren(h("div",{class:"empty"},"No se pudieron cargar sus partidas ("+e.message+").")));return;}
    const rec=TSH[sh].get(p.i)||{ms:[]};
    holder.replaceChildren(profileCard({id:p.i,prof:{personaname:p.n},badge:p.b,ms:rec.ms||[],total:(rec.ms||[]).length,heroes:[],offline:true},p));
  }
  function profileCard(P,top){
    const pf=P.prof||{};const name=pf.personaname||(top&&top.n)||("Cuenta "+P.id);
    const card=h("div",{class:"card frame"});
    card.append(h("div",{class:"pro"},pf.avatarmedium?h("img",{class:"pav",src:pf.avatarmedium,alt:"",width:56,height:56}):null,
      h("div",{style:"min-width:0;flex:1"},h("div",{class:"crown"},"Perfil del jugador"),h("div",{class:"pn"},name),
        pf.profileurl&&/^https:\/\/steamcommunity\.com\//.test(pf.profileurl)?h("a",{class:"when",href:pf.profileurl,target:"_blank",rel:"noopener"},"Ver en Steam ↗"):null),
      P.badge?rankBadge(P.badge,true):h("span",{class:"when"},"Sin rango")),
      top?h("div",{class:"tags",style:"margin-bottom:12px"},tagsOf(top).map(t=>h("span",null,t))):null,
      h("div",{class:"bact",style:"margin-bottom:12px"},shareBtn("Comparte el perfil de "+name+".",()=>name+" en DLK.GG · Deadlock",location.origin+"/jugador/"+P.id+"/")));
    if(P.heroes&&P.heroes.length){
      card.append(h("div",{class:"cap2"},"Sus héroes más jugados"),h("div",{class:"phgrid"},P.heroes.slice(0,6).map(x=>{const y=HMAP.get(x.hero_id);const n=x.matches_played;
        return h("a",{class:"phc",href:"#h-"+y.id},heroAv(y,true),h("span",{class:"phn"},h("b",null,y.n),h("small",{class:"num"},fmtN(n)+" partidas · "+pct(x.wins/n)+" · "+((x.kills+x.assists)/Math.max(1,x.deaths)).toFixed(1)+" KDA")));})),
        h("p",{class:"note",style:"margin:4px 0 14px"},"En todas sus partidas normales y ranked registradas."));
    }
    const all=P.ms||[];
    if(!all.length){card.append(h("div",{class:"empty"},P.histErr?"No se pudo cargar su historial ("+P.histErr.message+"). Intenta de nuevo en un momento.":"No hay partidas registradas de este jugador. Puede que su historial sea privado o que todavía no lo tenga deadlock-api.com."));return card;}
    const segm=h("div",{class:"seg",role:"group","aria-label":"Tipo de partida"},[["all","Todas ("+all.length+")"],["R","Ranked ("+all.filter(m=>m.mo==="R").length+")"],["N","Normales ("+all.filter(m=>m.mo==="N").length+")"]].map(([k,t])=>
      h("button",{"aria-pressed":String(st.tmodef===k),onclick:()=>{st.tmodef=k;save();card.replaceWith(profileCard(P,top));}},t)));
    card.append(h("div",{class:"bhead"},segm,h("span",{class:"src"},P.offline?"Partidas guardadas (no se pudo consultar en vivo)":"Sus últimas "+all.length+" partidas · en vivo")));
    const L=all.filter(m=>st.tmodef==="all"||m.mo===st.tmodef);
    if(!L.length){card.append(h("div",{class:"empty"},st.tmodef==="R"?"No tiene partidas ranked entre sus últimas registradas.":"No tiene partidas normales entre sus últimas registradas."));return card;}
    const hc={};L.forEach(m=>hc[m.h]=(hc[m.h]||0)+1);
    const fav=Object.entries(hc).sort((a,b)=>b[1]-a[1]).slice(0,4);
    card.append(recentSummary(L),h("div",{class:"favh"},h("span",{class:"albl"},"Más jugados aquí"),fav.map(([hid,c])=>{const x=HMAP.get(+hid);return x?h("a",{class:"hname",href:"#h-"+x.id},heroAv(x,true),x.n+" ×"+c):null;})));
    card.append(h("div",{class:"mlist"},L.map(m=>trackCard(m))));
    return card;
  }
  q.addEventListener("input",()=>draw());
  q.addEventListener("keydown",e=>{if(e.key==="Enter"){const sid=parseSteam(q.value);if(sid&&sid.id!=null)openPlayer(sid.id);}});
  draw();renderTP();drawn=true;
}
function trackCard(m){
  const x=HMAP.get(m.h);
  const build=m.it&&m.it.length?itemIcons(m.it):h("span",{class:"when"},m.it===undefined&&!m._nb?"Cargando build…":"Sin datos de build");
  return h("div",{class:"mcard tcard "+(m.r?"w":"l"),style:x&&x.col?`--hc:${x.col}`:null},
    h("div",{class:"mc-hero"},x?h("a",{href:"#h-"+x.id,class:"hname"},heroAv(x),h("span",null,x.n)):h("span",null,"Héroe "+m.h),
      h("div",{class:"mc-line"},h("span",{class:"res "+(m.r?"w":"l")},m.r?"Victoria":"Derrota"),h("span",{class:"mode "+(m.mo==="R"?"r":"")},m.mo==="R"?"Ranked":"Normal")),
      h("div",{class:"when"},h("b",null,dtm(m.t))," · "+dur(m.d))),
    h("div",{class:"mc-kda"},h("div",{class:"kda num"},m.k+" / "+m.de+" / "+m.a),h("div",{class:"when num"},fmtN(m.nw)+" almas"+(m.lv?" · Nv "+m.lv:"")),m.b?h("div",{style:"margin-top:6px"},rankBadge(m.b)):null,
      h("a",{class:"btn sm mc-more",href:"#m-"+m.id+"-"+m.h,style:"margin-top:8px"},"Ver partida →")),
    h("div",{class:"mc-build"},h("div",{class:"cap"},"Build (orden de compra)"),build,
      h("div",{class:"cap"},"Orden de habilidades"),x&&m.ao&&m.ao.length?abilityPlan(x,m.ao,true):h("span",{class:"when"},m.it===undefined&&!m._nb?"…":"Sin datos de habilidades")));
}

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
    app.append(h("div",{class:"tierrow tc-"+t},h("div",{class:"tl"},h("div",null,t)),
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

/* ================= DLK.GG v2 ================= */
const SVGNS="http://www.w3.org/2000/svg";
function sv(tag,attrs,...kids){const e=document.createElementNS(SVGNS,tag);
  if(attrs)for(const k in attrs){const v=attrs[k];if(v==null||v===false)continue;if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v);}
  for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)));}return e;}
function logoSVG(sz){return sv("svg",{viewBox:"0 0 64 64",width:sz,height:sz,"aria-hidden":"true",class:"logo"},
  sv("path",{d:"M32 2.5L61.5 32L32 61.5L2.5 32Z",fill:"#0d1211",stroke:"#c9a25b","stroke-width":"2.4"}),
  sv("path",{d:"M32 10L54 32L32 54L10 32Z",fill:"none",stroke:"#c9a25b","stroke-width":".9",opacity:".55"}),
  sv("path",{d:"M12.5 32Q32 12 51.5 32Q32 52 12.5 32Z",fill:"none",stroke:"#e6c98f","stroke-width":"2.2"}),
  sv("path",{d:"M32 19.5L36.4 32L32 44.5L27.6 32Z",fill:"#c9a25b"}),
  sv("circle",{cx:32,cy:32,r:1.9,fill:"#0a0d0c"}),
  sv("path",{d:"M32 2.5V8M32 56V61.5M2.5 32H8M56 32H61.5",stroke:"#c9a25b","stroke-width":"2.4"}));}
const TEAM=[["Ámbar","#c4912f","amb"],["Zafiro","#5d8fd8","zaf"]];
const adjWR=(w,m,base,K)=>(w+K*base)/(m+K);
const sgn=d=>(d>=0?"+":"−")+Math.abs(d*100).toFixed(1)+" pts";

/* ---------- toast + share ---------- */
function toast(msg){let t=$("#toast");if(!t){t=h("div",{id:"toast",role:"status","aria-live":"polite"});document.body.append(t);}
  t.textContent=msg;t.classList.add("on");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("on"),2400);}
function copyText(txt,ok){
  const fb=()=>{const ta=h("textarea",{style:"position:fixed;left:-9999px;top:0"});ta.value=txt;document.body.append(ta);ta.select();let r=false;try{r=document.execCommand("copy");}catch(e){}ta.remove();toast(r?(ok||"Copiado"):"No se pudo copiar; selecciona el texto y cópialo a mano");};
  try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(()=>toast(ok||"Copiado"),fb);return;}}catch(e){}
  fb();}
let sheetFocus=null;
function closeSheet(){const s=$("#sheet");if(s){s.remove();if(sheetFocus&&document.contains(sheetFocus))sheetFocus.focus();}}
function openSheet(title,body){closeSheet();sheetFocus=document.activeElement;
  const box=h("div",{class:"sheetbox frame",role:"dialog","aria-modal":"true","aria-label":title},
    h("div",{class:"sh-h"},h("h3",null,title),h("button",{class:"x",onclick:closeSheet},"Cerrar")),body);
  const ov=h("div",{id:"sheet",class:"sheet",onclick:e=>{if(e.target.id==="sheet")closeSheet();}},box);
  document.body.append(ov);const f=box.querySelector("button,textarea,a,input");if(f)f.focus();}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#sheet"))closeSheet();});
function shareSheet(title,text,url){
  url=url||(location.origin+location.pathname+location.search);if(!text.includes(url))text=text+"\n"+url;
  const ta=h("textarea",{class:"sharetxt",readonly:true,rows:4});ta.value=text;
  openSheet("Compartir",h("div",null,
    h("p",{class:"sec-p",style:"margin:0 0 10px"},title),ta,
    h("div",{class:"cta",style:"margin-top:12px"},
      h("button",{class:"btn primary",onclick:()=>copyText(text,"Texto copiado. Pégalo en Discord o WhatsApp")},"Copiar texto"),
      h("a",{class:"btn",href:"https://wa.me/?text="+encodeURIComponent(text),target:"_blank",rel:"noopener"},"Enviar por WhatsApp")),
    h("p",{class:"note",style:"margin-top:12px"},"El link se ve con imagen y resumen en Discord y WhatsApp.")));
}
function shareBtn(title,getText,url){return h("button",{class:"btn sm",onclick:()=>shareSheet(title,getText(),url)},"Compartir");}

/* ---------- favorites ---------- */
if(!st.fav||typeof st.fav!=="object"||!Array.isArray(st.fav.h))st.fav={h:[],b:[]};
if(!Array.isArray(st.fav.b))st.fav.b=[];
if(!Array.isArray(st.myb))st.myb=[];
function favBtn(on,toggle,label){const b=h("button",{class:"favb","aria-pressed":String(on),"aria-label":label,title:label,onclick:e=>{e.stopPropagation();e.preventDefault();const v=toggle();b.setAttribute("aria-pressed",String(v));toast(v?"Guardado en tus favoritos":"Quitado de tus favoritos");}},h("span",{"aria-hidden":"true"},"★"),h("span",{class:"fl"},on?"En favoritos":"Favorito"));
  const obs=new MutationObserver(()=>{b.querySelector(".fl").textContent=b.getAttribute("aria-pressed")==="true"?"En favoritos":"Favorito";});obs.observe(b,{attributes:true,attributeFilter:["aria-pressed"]});return b;}
function toggleFavH(id){const i=st.fav.h.indexOf(id);if(i>=0)st.fav.h.splice(i,1);else st.fav.h.push(id);save();return i<0;}
function toggleFavB(x,b){const i=st.fav.b.findIndex(z=>z.id===b.id);if(i>=0)st.fav.b.splice(i,1);else st.fav.b.push({id:b.id,h:x.id,n:b.n});save();return i<0;}

/* ---------- item tooltip (mouse only) ---------- */
const itip=h("div",{class:"itip",hidden:true,"aria-hidden":"true"});document.body.append(itip);
let tipEl=null,tipT=0;
document.addEventListener("pointerover",e=>{
  if(e.pointerType&&e.pointerType!=="mouse")return;
  const t=e.target.closest&&e.target.closest("[data-item]");
  if(!t){if(tipEl){itip.hidden=true;tipEl=null;}return;}
  if(t===tipEl)return;tipEl=t;
  const it=ITEMS.get(+t.dataset.item);if(!it){itip.hidden=true;return;}
  itip.className="itip ifc "+it.slot;
  itip.replaceChildren(...itemCard(it),h("div",{class:"ic-hint"},"Clic para ver todo"));
  if(!IDETV)loadIDet().then(()=>{if(tipEl===t&&!itip.hidden){itip.replaceChildren(...itemCard(it),h("div",{class:"ic-hint"},"Clic para ver todo"));itip.querySelectorAll("[data-item]").forEach(z=>z.removeAttribute("data-item"));}});
  itip.querySelectorAll("[data-item]").forEach(z=>z.removeAttribute("data-item"));
  itip.hidden=false;tipT=performance.now();
  const r=t.getBoundingClientRect(),w=itip.offsetWidth,hh=itip.offsetHeight;
  let x=r.right+12;if(x+w>innerWidth-8)x=r.left-w-12;if(x<8)x=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2));
  const side=x>=r.right||x+w<=r.left;
  let y=side?r.top+r.height/2-hh/2:r.top-hh-10;
  if(!side&&y<70)y=r.bottom+10;
  y=Math.max(70,Math.min(innerHeight-hh-8,y));
  itip.style.left=x+"px";itip.style.top=y+"px";
});
addEventListener("scroll",()=>{if(tipEl&&performance.now()-tipT>250){itip.hidden=true;tipEl=null;}},{passive:true});

/* ---------- lazy hero detail ---------- */
const HDET={};
function loadHero(id){if(HDET[id])return HDET[id];const x=HMAP.get(id);
  HDET[id]=fetch("hero/"+id+".json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{Object.assign(x,d,{_full:true});return x;});
  HDET[id].catch(()=>{delete HDET[id];});return HDET[id];}

/* ---------- analysis helpers ---------- */
function matchups(rows,base,min){rows=(rows||[]).filter(r=>r[2]>=(min||1500)&&HMAP.has(r[0])).map(r=>({id:r[0],w:r[1],m:r[2],r:r[1]/r[2],a:adjWR(r[1],r[2],base,1500),x:r}));
  rows.sort((a,b)=>b.a-a.a);return {best:rows.slice(0,5),worst:rows.slice(-5).reverse(),all:rows};}
function stageItems(x,k,n){const rows=((x.iw||{})[k]||[]).map(([i,w,l])=>({i,w,l,m:w+l})).filter(r=>ITEMS.has(r.i));
  const W=rows.reduce((s,r)=>s+r.w,0),M=rows.reduce((s,r)=>s+r.m,0);const base=M?W/M:.5;
  const min=Math.max(300,Math.min(2000,M/400));
  const L=rows.filter(r=>r.m>=min).map(r=>({...r,r:r.w/r.m,a:adjWR(r.w,r.m,base,400)}));
  L.sort((a,b)=>b.a-a.a);L.forEach(r=>r.d=r.r-base);const out=L.slice(0,n||6);out.base=base;out.M=M;return out;}
function heroLink(id,sm){const y=HMAP.get(id);return y?h("a",{class:"hname",href:"#h-"+id},heroAv(y,sm!==false),y.n):null;}
function joinNodes(arr,sep){return arr.flatMap((n,i)=>i?[sep||", ",n]:[n]);}

/* ---------- charts ---------- */
function trendData(x){const W=META.weeks||[];return (x.tr||[]).map(([w,l],i)=>({t:W[i],w,l,m:w+l,r:(w+l)>=200?w/(w+l):null}));}
function sparkline(x){const D=trendData(x).filter(d=>d.r!=null);if(D.length<2)return h("span",{class:"when"},"—");
  const W=96,H=26,lo=Math.min(.46,...D.map(d=>d.r)),hi=Math.max(.54,...D.map(d=>d.r));
  const X=i=>2+i*(W-4)/(D.length-1),Y=r=>H-3-(r-lo)/(hi-lo)*(H-6);
  const last=D[D.length-1],first=D[0];const up=last.r>=first.r;
  const s=sv("svg",{viewBox:`0 0 ${W} ${H}`,width:W,height:H,class:"spark",role:"img","aria-label":"Winrate de "+pct(first.r)+" a "+pct(last.r)+" en "+D.length+" semanas"},
    sv("line",{x1:0,x2:W,y1:Y(.5),y2:Y(.5),class:"mid"}),
    sv("polyline",{points:D.map((d,i)=>X(i)+","+Y(d.r)).join(" "),class:"ln"}),
    sv("circle",{cx:X(D.length-1),cy:Y(last.r),r:2.6,class:up?"up":"dn"}));
  return h("span",{class:"sparkw",title:"De "+pct(first.r)+" a "+pct(last.r)},s);}
function lineChart(cfg){
  // cfg: {series:[{name,color,pts:[[x,y]],cls}], xfmt, yfmt, yzero, h, marks:[{x,label}], tipRows(xIndex)}
  const W=640,H=cfg.h||220,P={l:52,r:70,t:16,b:28};
  const xs=cfg.series[0].pts.map(p=>p[0]);
  const ys=cfg.series.flatMap(s=>s.pts.map(p=>p[1])).filter(v=>v!=null);
  let lo=Math.min(...ys),hi=Math.max(...ys);if(cfg.yzero)lo=0;if(cfg.yband){lo=Math.min(lo,cfg.yband[0]);hi=Math.max(hi,cfg.yband[1]);}
  const pad=(hi-lo)*.08||1;if(!cfg.yzero)lo-=pad;hi+=pad;
  const x0=xs[0],x1=xs[xs.length-1]||1;
  const X=v=>P.l+(v-x0)/((x1-x0)||1)*(W-P.l-P.r),Y=v=>H-P.b-(v-lo)/((hi-lo)||1)*(H-P.t-P.b);
  const ticks=cfg.yticks||(()=>{const n=4,st=(hi-lo)/n;return Array.from({length:n+1},(_,i)=>lo+i*st);})();
  const g=sv("g",null);
  ticks.forEach(t=>g.append(sv("line",{x1:P.l,x2:W-P.r,y1:Y(t),y2:Y(t),class:"grid"}),sv("text",{x:P.l-8,y:Y(t)+4,class:"ax","text-anchor":"end"},cfg.yfmt(t))));
  (cfg.xticks||xs).forEach(t=>g.append(sv("text",{x:X(t),y:H-8,class:"ax","text-anchor":"middle"},cfg.xfmt(t))));
  let lastL=-1e9;(cfg.marks||[]).forEach(m=>{if(m.x<x0||m.x>x1)return;g.append(sv("line",{x1:X(m.x),x2:X(m.x),y1:P.t,y2:H-P.b,class:"pmark"}));if(X(m.x)-lastL>60){g.append(sv("text",{x:X(m.x)+4,y:P.t+10,class:"ax pm"},m.label));lastL=X(m.x);}});
  if(cfg.ref!=null)g.append(sv("line",{x1:P.l,x2:W-P.r,y1:Y(cfg.ref),y2:Y(cfg.ref),class:"ref"}));
  cfg.series.forEach(s=>{const pts=s.pts.filter(p=>p[1]!=null);
    g.append(sv("polyline",{points:pts.map(p=>X(p[0])+","+Y(p[1])).join(" "),fill:"none",stroke:s.color,"stroke-width":2,"stroke-linejoin":"round","stroke-linecap":"round"}));
    const lp=pts[pts.length-1];if(lp){g.append(sv("circle",{cx:X(lp[0]),cy:Y(lp[1]),r:4,fill:s.color,stroke:"var(--panel)","stroke-width":2}));
      g.append(sv("text",{x:X(lp[0])+8,y:Y(lp[1])+4+(s.dy||0),class:"dl"},s.label||s.name));}});
  const cross=sv("line",{y1:P.t,y2:H-P.b,class:"cross",visibility:"hidden"});g.append(cross);
  const dots=cfg.series.map(s=>{const c=sv("circle",{r:4,fill:s.color,stroke:"var(--panel)","stroke-width":2,visibility:"hidden"});g.append(c);return c;});
  const svg=sv("svg",{viewBox:`0 0 ${W} ${H}`,class:"lchart",role:"img","aria-label":cfg.label},g);
  const tip=h("div",{class:"ctip",hidden:true});
  const wrap=h("div",{class:"chartw"},svg,tip);
  const hit=sv("rect",{x:P.l,y:P.t,width:W-P.l-P.r,height:H-P.t-P.b,fill:"transparent"});svg.append(hit);
  const move=e=>{const r=svg.getBoundingClientRect();const vx=(e.clientX-r.left)/r.width*W;
    let i=0,bd=1e9;xs.forEach((v,j)=>{const d=Math.abs(X(v)-vx);if(d<bd){bd=d;i=j;}});
    cross.setAttribute("x1",X(xs[i]));cross.setAttribute("x2",X(xs[i]));cross.setAttribute("visibility","visible");
    cfg.series.forEach((s,k)=>{const p=s.pts[i];if(p&&p[1]!=null){dots[k].setAttribute("cx",X(p[0]));dots[k].setAttribute("cy",Y(p[1]));dots[k].setAttribute("visibility","visible");}else dots[k].setAttribute("visibility","hidden");});
    tip.replaceChildren(...cfg.tip(i));tip.hidden=false;
    const px=X(xs[i])/W*r.width;tip.style.left=Math.max(4,Math.min(r.width-tip.offsetWidth-4,px+12))+"px";tip.style.top="8px";};
  hit.addEventListener("pointermove",move);hit.addEventListener("pointerdown",move);
  hit.addEventListener("pointerleave",()=>{tip.hidden=true;cross.setAttribute("visibility","hidden");dots.forEach(d=>d.setAttribute("visibility","hidden"));});
  return wrap;}
const wk=t=>new Date(t*1000).toLocaleDateString("es-MX",{day:"numeric",month:"short"});
function trendChart(x){
  const D=trendData(x);if(D.filter(d=>d.r!=null).length<3)return h("div",{class:"empty"},"No hay suficientes partidas semanales.");
  const xt=D.filter((d,i)=>i%3===0).map(d=>d.t);
  return lineChart({h:200,label:"Winrate semanal de "+x.n,series:[{name:"Winrate",color:"var(--accent)",pts:D.map(d=>[d.t,d.r]),label:pct(D.filter(d=>d.r!=null).slice(-1)[0].r)}],
    xfmt:wk,xticks:xt,yfmt:v=>(v*100).toFixed(0)+" %",yband:[.47,.53],ref:.5,
    marks:(META.pmark||[]).map(p=>({x:p.d,label:"Parche"})),
    tip:i=>{const d=D[i];const pm=(META.pmark||[]).filter(p=>p.d>=d.t&&p.d<d.t+7*86400);
      return [h("b",null,"Semana del "+wk(d.t)),h("div",null,d.r!=null?"Winrate "+pct(d.r):"Pocas partidas"),h("div",{class:"when"},fmtK(d.m)+" partidas"),...pm.map(p=>h("div",{class:"when"},"Parche: "+p.n))];}});}
function rankBars(x){
  const B=META.br||[];if(!x.rk)return null;
  return h("div",{class:"rbars"},B.map(([k,n,lo,hi],i)=>{const [w,l]=x.rk[i]||[0,0];const r=wr(w,l);const rk=RANKS.get(hi);
    return h("div",{class:"rbar"},h("span",{class:"rb-n"},rk&&rk.img?h("img",{src:rk.img,alt:"",width:24,height:24}):null,n),
      h("span",{class:"rb-t"},h("i",{style:`width:${Math.max(2,Math.min(100,(r-.4)/.2*100))}%`,class:r>=.5?"up":"dn"}),h("b",{"aria-hidden":"true"})),
      h("span",{class:"rb-v num"},w+l?pct(r):"—"),h("span",{class:"rb-m num when"},fmtK(w+l)));}),
    h("p",{class:"note"},"La marca es el 50 %. Cada fila usa las partidas cuyo rango promedio cae en ese grupo."));}

/* ---------- hero page: new sections ---------- */
function guideBox(x){
  const hw=wr(x.w,x.l);const pts=[];
  if(x.ph&&PHASES.every(([k])=>x.ph[k])){const rs=PHASES.map(([k])=>wr(...x.ph[k]));const bi=rs.indexOf(Math.max(...rs));
    pts.push(["Su mejor momento",["Al "+PHASES[bi][1].toLowerCase()+" de la partida: gana el "+pct(rs[bi])+" de las partidas "+(bi===0?"cortas":bi===2?"largas":"medianas")+"."]]);}
  const tb=(x.b||[]).slice().sort((a,b)=>b.m-a.m).find(b=>b.ao&&b.ao.length);
  if(tb){const {unlock,prio}=abilityPlanData(tb.ao);const n=k=>x.ab[k]?x.ab[k].n:"?";
    pts.push(["Habilidades",["Desbloquea primero ",h("b",null,n(unlock[0])),prio.length?[" y sube al máximo ",h("b",null,n(prio[0]))," antes que las demás."]:"."]]);}
  const e=stageItems(x,"1",2),l=stageItems(x,"3",2);
  const itl=L=>joinNodes(L.map(r=>{const it=ITEMS.get(r.i);return h("button",{class:"ilink","data-item":r.i,onclick:()=>openItem(r.i)},it.n);})," y ");
  if(e.length)pts.push(["Compra temprano",[itl(e)," (los items de los primeros 10 minutos que más ganan con "+x.n+")."]]);
  if(l.length)pts.push(["Para cerrar la partida",[itl(l)," (los mejores después del minuto 20)."]]);
  const mu=matchups(x.co,hw);
  if(mu.worst.length)pts.push(["Le cuesta contra",[joinNodes(mu.worst.slice(0,2).map(r=>heroLink(r.id))," y "),". Evita pelear de frente contra ellos."]]);
  if(mu.best.length)pts.push(["Le gana a",[joinNodes(mu.best.slice(0,2).map(r=>heroLink(r.id))," y "),"."]]);
  const sy=matchups(x.sy,hw);if(sy.best.length)pts.push(["Mejor compañero",[heroLink(sy.best[0].id)," (ganan juntos el "+pct(sy.best[0].r)+")."]]);
  if(x.rk&&META.br){const rs=x.rk.map(([w,l])=>wr(w,l));const bi=rs.indexOf(Math.max(...rs));pts.push(["Donde mejor rinde",["En "+META.br[bi][1]+" ("+pct(rs[bi])+")."]]);}
  if(!pts.length)return null;
  return h("section",{class:"guide frame"},
    h("div",{class:"g-h"},h("span",{class:"eyebrow"},"Guía rápida"),h("h3",null,"Cómo jugar "+x.n+" en este parche")),
    h("dl",{class:"g-list"},pts.map(([k,v])=>h("div",null,h("dt",null,k),h("dd",null,[v].flat(Infinity))))),
    h("p",{class:"note"},"Se arma sola con las partidas del parche actual y se actualiza cada 3 horas."));
}
function perfSection(x){
  return h("section",null,h("h3",{class:"sec-h"},"Rendimiento"),
    h("div",{class:"perf"},
      h("div",{class:"card"},h("div",{class:"cap2"},"Winrate por semana · últimas "+(META.weeks||[]).length+" semanas"),trendChart(x),
        h("p",{class:"note"},"Las líneas punteadas marcan parches grandes. Pasa el mouse o toca la gráfica para ver cada semana.")),
      h("div",{class:"card"},h("div",{class:"cap2"},"Winrate por rango · parche actual"),rankBars(x))));
}
function muList(L,hw,title,cls){
  return h("div",{class:"mul "+cls},h("div",{class:"cap2"},title),
    L.length?h("ol",null,L.map(r=>h("li",null,heroLink(r.id),h("span",{class:"mu-v"},wrSpan(r.w,r.m-r.w),h("small",{class:"num"},sgn(r.r-hw))),h("span",{class:"mu-m num when"},fmtK(r.m))))):h("div",{class:"when"},"Sin datos suficientes."));
}
function matchupSection(x){
  const hw=wr(x.w,x.l);const co=matchups(x.co,hw),sy=matchups(x.sy,hw);
  if(!co.all.length&&!sy.all.length)return null;
  return h("section",null,h("h3",{class:"sec-h"},"Counters y sinergias"),
    h("p",{class:"sec-p"},"Winrate de "+x.n+" según quién juega en el otro equipo y en el suyo, desde el parche actual. Los puntos comparan contra su winrate general ("+pct(hw)+")."),
    h("div",{class:"mugrid"},
      h("div",{class:"card"},h("h4",{class:"c4"},"Contra quién"),h("div",{class:"mu2"},muList(co.best,hw,"Le gana a","up"),muList(co.worst,hw,"Le cuesta contra","dn"))),
      h("div",{class:"card"},h("h4",{class:"c4"},"Con quién"),h("div",{class:"mu2"},muList(sy.best,hw,"Combina mejor con","up"),muList(sy.worst,hw,"Combina peor con","dn")))));
}
function laneSection(x){
  const rows=(x.ln||[]).filter(r=>r[2]>=800&&HMAP.has(r[0]));if(!rows.length)return null;
  const hw=wr(x.w,x.l);
  const L=rows.map(r=>({id:r[0],w:r[1],m:r[2],nw:r[3],r:r[1]/r[2],a:adjWR(r[1],r[2],hw,1200)}));
  let mode="dn";const tw=h("div",{class:"tablewrap"});
  const draw=()=>{const S=L.slice().sort((a,b)=>mode==="dn"?a.a-b.a:b.a-a.a).slice(0,8);
    tw.replaceChildren(h("table",null,h("thead",null,h("tr",null,h("th",null,"Rival en su línea"),h("th",{class:"r"},"Winrate"),h("th",{class:"r"},"Almas al final vs. él"),h("th",{class:"r"},"Partidas"))),
      h("tbody",null,S.map(r=>h("tr",null,h("td",null,heroLink(r.id)),h("td",{class:"r"},wrSpan(r.w,r.m-r.w)),
        h("td",{class:"r num delta "+(r.nw>=0?"up":"dn")},(r.nw>=0?"+":"−")+fmtN(Math.abs(r.nw))),h("td",{class:"r num"},fmtK(r.m)))))));};
  const seg=h("div",{class:"seg",role:"group","aria-label":"Orden de duelos"},[["dn","Más difíciles"],["up","Más fáciles"]].map(([k,t])=>h("button",{"aria-pressed":String(mode===k),onclick:e=>{mode=k;seg.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));draw();}},t)));
  draw();
  return h("section",null,h("h3",{class:"sec-h"},"Duelos de línea"),
    h("p",{class:"sec-p"},"Partidas donde "+x.n+" y el rival empezaron en la misma línea. La columna de almas es cuántas almas de más (o de menos) terminó teniendo "+x.n+" frente a ese rival."),
    h("div",{class:"bhead"},seg),tw);
}
const STAGES=[["1","Minuto 0 a 10","Inicio"],["2","Minuto 10 a 20","Mitad"],["3","Minuto 20 en adelante","Final"]];
function itemStageSection(x){
  if(!x.iw)return null;
  return h("section",null,h("h3",{class:"sec-h"},"Mejores items según el minuto"),
    h("p",{class:"sec-p"},"Winrate de cada item según el minuto en que "+x.n+" lo compró. Se compara contra el promedio de los items comprados en ese mismo tramo, para que los items tardíos no salgan inflados."),
    h("div",{class:"stg"},STAGES.map(([k,t,s])=>{const L=stageItems(x,k,6);
      return h("div",{class:"card"},h("div",{class:"stg-h"},h("span",{class:"eyebrow"},s),h("b",null,t)),
        L.length?h("ol",{class:"stg-l"},L.map(r=>{const it=ITEMS.get(r.i);return h("li",null,h("button",{class:"it-cell",onclick:()=>openItem(r.i)},icon(it),h("span",null,it.n)),
          h("span",{class:"mu-v"},wrSpan(r.w,r.l),h("small",{class:"num"},sgn(r.d))));})):h("div",{class:"when"},"Sin datos."),
        L.length?h("div",{class:"note"},"Promedio del tramo: "+pct(L.base)):null);})));
}
function patchSection(x){
  if(!x.pn||!x.pn.length)return null;
  return h("section",null,h("h3",{class:"sec-h"},"Cambios recientes en los parches"),
    h("p",{class:"sec-p"},"Lo que Valve cambió de "+x.n+" en sus últimas actualizaciones. Se muestran tal como salen en las notas oficiales de Valve, en inglés."),
    h("div",{class:"pnotes"},x.pn.map(p=>h("div",{class:"card"},h("div",{class:"pn-h"},h("b",null,p.n),h("span",{class:"when"},date(p.d)),p.u?h("a",{href:p.u,target:"_blank",rel:"noopener"},"Notas completas"):null),
      h("ul",{lang:"en"},p.l.map(t=>h("li",null,t)))))));
}
function buildActions(x,b){
  const fav=favBtn(st.fav.b.some(z=>z.id===b.id),()=>toggleFavB(x,b),"Guardar la build "+b.n+" en favoritos");
  return h("div",{class:"bact"},fav,
    h("button",{class:"btn sm",onclick:()=>{planFromBuild(x,b);go2("crear");}},"Editar en el creador"),
    shareBtn("Comparte esta build con tus amigos.",()=>"Build “"+b.n+"” de "+x.n+" en DLK.GG · "+pct(wr(b.w,b.l))+" de victorias en "+fmtK(b.m)+" partidas · ID en el juego: "+b.id));
}

/* ---------- MATCH PAGE ---------- */
const MDC={};
function loadMatch(id){if(!MDC[id]){MDC[id]=fetch("match/"+id+".json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).catch(()=>liveMatch(id));MDC[id].catch(()=>{delete MDC[id];});}return MDC[id];}
function viewMatch(id,hid){
  const app=$("#app");app.replaceChildren(h("div",{class:"loading"},"Cargando la partida…"));
  const back=hid&&HMAP.get(hid)?h("a",{class:"back",href:"#h-"+hid},"← Volver a "+HMAP.get(hid).n):h("a",{class:"back",href:"#inicio"},"← Inicio");
  Promise.all([loadMatch(id),loadHidden()]).then(([m,hd])=>{if(!CUR.startsWith("m-"+id))return;m.p.forEach(p=>{if(p.a&&hd.has(p.a)){p.a=null;p.n=null;}});renderMatch(m,hid,back);window.scrollTo(0,0);})
    .catch(e=>app.replaceChildren(back,h("div",{class:"empty"},"No se pudo cargar esta partida ("+e.message+"). Puede que sea muy reciente y todavía no esté disponible; intenta en unos minutos.")));
}
function renderMatch(m,hid,back){
  const app=$("#app");app.replaceChildren(back);
  const T=[0,1].map(t=>m.p.filter(p=>p.tm===t));
  const me=m.p.find(p=>p.h===hid);
  const ranked=m.mo===4;
  const tot=T.map(L=>({k:L.reduce((s,p)=>s+p.k,0),nw:L.reduce((s,p)=>s+p.nw,0)}));
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":(ranked?"Ranked":"Normal")+" · "+dtm(m.t)},"Partida "+m.id),
      h("p",null,"Ganó el equipo ",h("b",{class:"tm-"+TEAM[m.wt][2]},TEAM[m.wt][0])," en "+dur(m.d)+". "+(me?"Resaltamos a "+HMAP.get(me.h).n+".":""))),
    shareBtn("Comparte esta partida.",()=>"Partida "+m.id+" de Deadlock en DLK.GG · ganó "+TEAM[m.wt][0]+" en "+dur(m.d)+" · "+tot[0].k+" a "+tot[1].k+" en bajas")));
  app.append(h("div",{class:"msum"},T.map((L,t)=>h("div",{class:"ms-t "+TEAM[t][2]+(m.wt===t?" win":"")},
    h("div",{class:"ms-n"},h("i",{class:"tdot "+TEAM[t][2]}),TEAM[t][0],m.wt===t?h("span",{class:"res w"},"Victoria"):h("span",{class:"res l"},"Derrota")),
    h("div",{class:"ms-v num"},h("span",null,h("b",null,String(tot[t].k)),"bajas"),h("span",null,h("b",null,fmtK(tot[t].nw)),"almas"),(t?m.b1:m.b0)?h("span",null,rankBadge(t?m.b1:m.b0)):null)))));
  // souls chart
  if(m.ts&&m.ts.length>1){
    const S=[0,1].map(t=>m.ts.map((x,i)=>[x/60,T[t].reduce((s,p)=>s+(p.nws[i]||0),0)]));
    const xt=[];for(let v=0;v<=m.d/60;v+=5)xt.push(v);
    app.append(h("h3",{class:"sec-h"},"Almas por minuto"),
      h("div",{class:"card"},h("div",{class:"legend2"},TEAM.map(([n,c,k])=>h("span",null,h("i",{class:"tdot "+k}),"Equipo "+n))),
        lineChart({h:230,label:"Almas totales de cada equipo por minuto",yzero:true,series:TEAM.map(([n,c],t)=>({name:n,color:c,pts:S[t],label:n,dy:S[t][S[t].length-1][1]>=S[1-t][S[t].length-1][1]?-4:10})),
          xfmt:v=>Math.round(v)+" min",xticks:xt,yfmt:v=>fmtK(v),
          tip:i=>{const a=S[0][i][1],b=S[1][i][1];return [h("b",null,"Minuto "+Math.round(S[0][i][0])),h("div",null,"Ámbar "+fmtN(a)),h("div",null,"Zafiro "+fmtN(b)),h("div",{class:"when"},(a>=b?"Ámbar":"Zafiro")+" va arriba por "+fmtN(Math.abs(a-b)))];}}),
        h("p",{class:"note"},"Suma de las almas de los 6 jugadores de cada equipo. El juego guarda un registro cada 3 minutos.")));
  }
  // scoreboard
  app.append(h("h3",{class:"sec-h"},"Marcador"),h("p",{class:"sec-p"},"Toca a un jugador para ver en qué minuto compró cada item y cómo subió sus habilidades."));
  T.forEach((L,t)=>app.append(scoreTable(L,t,m,hid)));
  // deaths map
  app.append(h("h3",{class:"sec-h"},"Dónde murió cada quien"),deathMap(m,hid));
}
function scoreTable(L,t,m,hid){
  const body=h("tbody");
  L.slice().sort((a,b)=>b.nw-a.nw).forEach(p=>{const x=HMAP.get(p.h);
    const fin=p.it.filter(z=>!z[2]).map(z=>z[0]);
    const det=h("tr",{class:"sdet",hidden:true},h("td",{colspan:8},h("div",{class:"sd-in"},
      h("div",null,h("div",{class:"cap"},"Compras en orden"),h("div",{class:"buys"},p.it.map(([i,ts,sold])=>{const it=ITEMS.get(i);if(!it)return null;
        return h("span",{class:"buy"+(sold?" sold":"")},h("button",{class:"ico mini "+it.slot,"data-item":i,"aria-label":it.n,onclick:()=>openItem(i)},it.img?h("img",{src:it.img,alt:""}):""),h("small",{class:"num"},mmss(ts)),sold?h("small",{class:"when"},"vendido"):null);}))),
      x?h("div",null,h("div",{class:"cap"},"Habilidades"),abilityPlan(x,p.ao,true)):null)));
    const tr=h("tr",{class:"srow"+(p.h===hid?" me":""),tabindex:"0","aria-expanded":"false"},
      h("td",null,x?h("span",{class:"hname"},heroAv(x,true),h("span",null,h("b",null,x.n),(p.a?h("a",{class:"pname",href:"#p-"+p.a,title:"Ver su perfil"},p.n||"Ver perfil"):h("small",{class:"pname"},p.n||"Jugador anónimo")))):"Héroe "+p.h),
      h("td",{class:"r num kda"},p.k+" / "+p.de+" / "+p.as),h("td",{class:"r num"},fmtN(p.nw)),h("td",{class:"r num"},fmtK(p.dmg)),h("td",{class:"r num"},fmtK(p.heal)),
      h("td",{class:"r num"},fmtN(p.lh)),h("td",{class:"r num"},String(p.lv||"—")),
      h("td",{class:"sitems"},h("div",{class:"its"},fin.slice(0,12).map(i=>{const it=ITEMS.get(i);return it?h("span",{class:"ico mini "+it.slot,"data-item":i,title:it.n},it.img?h("img",{src:it.img,alt:""}):""):null;}))));
    const tog=()=>{const o=det.hidden;det.hidden=!o;tr.setAttribute("aria-expanded",String(o));};
    tr.addEventListener("click",e=>{if(!e.target.closest("button"))tog();});tr.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();tog();}});
    body.append(tr,det);});
  return h("div",{class:"tablewrap steam "+TEAM[t][2]},h("table",{class:"score"},
    h("caption",null,h("i",{class:"tdot "+TEAM[t][2]}),"Equipo "+TEAM[t][0]+(m.wt===t?" · Victoria":" · Derrota")),
    h("thead",null,h("tr",null,h("th",null,"Héroe y jugador"),h("th",{class:"r"},"K / M / A"),h("th",{class:"r"},"Almas"),h("th",{class:"r"},"Daño a héroes"),h("th",{class:"r"},"Curación"),h("th",{class:"r"},"Creeps"),h("th",{class:"r"},"Nv"),h("th",null,"Items al final"))),body));
}
function deathMap(m,hid){
  const all=m.p.flatMap(p=>p.dt.map(d=>({p,t:d[0],x:d[1],y:d[2],k:m.p.find(q=>q.s===d[3])})));
  let who=hid&&m.p.some(p=>p.h===hid)?hid:0;
  const inner=h("div",{class:"dmap-in"},h("img",{class:"base",src:"assets/map-surface.webp",alt:"Mapa de la ciudad"}));
  const tip=h("div",{class:"maptip",hidden:true});
  const box=h("div",{class:"dmap mapbox"},inner,tip);
  const sel=h("select",{"aria-label":"Ver muertes de"},h("option",{value:0},"Todos los jugadores"),...m.p.map(p=>{const x=HMAP.get(p.h);return h("option",{value:p.h,selected:p.h===who},(x?x.n:"Héroe")+" · "+TEAM[p.tm][0]);}));
  const cnt=h("span",{class:"when"});
  const draw=()=>{inner.querySelectorAll(".dd").forEach(e=>e.remove());const L=all.filter(d=>!who||d.p.h===who);cnt.textContent=L.length+" muertes";
    L.forEach(d=>{const x=HMAP.get(d.p.h),kx=d.k&&HMAP.get(d.k.h);
      const lab="Minuto "+mmss(d.t)+": murió "+(x?x.n:"?")+" ("+TEAM[d.p.tm][0]+")"+(kx?". Lo eliminó "+kx.n:"");
      const b=h("button",{class:"dd "+TEAM[d.p.tm][2],style:`left:${d.x*100}%;top:${d.y*100}%`,"aria-label":lab},h("span",{class:"dmk"}));
      const show=()=>{tip.replaceChildren(h("b",null,"Minuto "+mmss(d.t)),h("p",null,(x?x.n:"?")+" ("+TEAM[d.p.tm][0]+")"+(kx?" · lo eliminó "+kx.n:"")));tip.hidden=false;tip.style.left=d.x*100+"%";tip.style.top=d.y*100+"%";};
      b.addEventListener("mouseenter",show);b.addEventListener("focus",show);b.addEventListener("click",show);b.addEventListener("mouseleave",()=>tip.hidden=true);b.addEventListener("blur",()=>tip.hidden=true);
      inner.append(b);});};
  sel.onchange=()=>{who=+sel.value;draw();};draw();
  return h("div",null,h("div",{class:"filters"},h("label",{class:"sel"},"Ver muertes de",sel),cnt,h("span",{class:"legend2"},TEAM.map(([n,c,k])=>h("span",null,h("i",{class:"dmk "+k}),n)))),box);
}

/* ---------- BUILD PLANNER ---------- */
const MAXI=16;
if(!st.plan||typeof st.plan!=="object"||!Array.isArray(st.plan.it))st.plan={h:76,it:[],stage:"1",name:""};
if(!st.pslot)st.pslot="weapon";
function planCode(p){return "DLK1-"+p.h+"-"+p.it.map(([i,s])=>s+i.toString(36)).join(".");}
function parseCode(c){const m=String(c||"").trim().match(/^DLK1-(\d+)-([0-9a-z.]*)$/i);if(!m)return null;const hid=+m[1];if(!HMAP.has(hid))return null;
  const it=m[2]?m[2].split(".").map(z=>[parseInt(z.slice(1),36),z[0]]).filter(([i,s])=>ITEMS.has(i)&&"123".includes(s)):[];return {h:hid,it:it.slice(0,MAXI),stage:"1",name:""};}
function planFromBuild(x,b){const n=b.c.length;const map=i=>n>=3?(i===0?"1":i===n-1?"3":"2"):n===2?(i?"3":"1"):"2";
  const it=[];b.c.forEach((c,ci)=>c.i.forEach(id=>{if(ITEMS.has(id)&&!it.some(z=>z[0]===id)&&it.length<MAXI)it.push([id,map(ci)]);}));
  st.plan={h:x.id,it,stage:"1",name:b.n.slice(0,40)};save();toast("Build cargada en el creador");}
function viewPlanner(){
  const app=$("#app");app.replaceChildren();
  const P=st.plan;if(!HMAP.has(P.h))P.h=HEROES[0].id;
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":"Herramienta"},"Crear build"),h("p",null,"Arma tu propia build: elige un héroe, toca los items de la tienda para agregarlos a la etapa que quieras y mira cuánto cuesta y qué tan bien les va a esos items con tu héroe.")),
    h("div",{class:"src"},"Se guarda en este navegador. Comparte el código para pasársela a alguien.")));
  const left=h("div",{class:"pl-left"}),right=h("div",{class:"pl-right card"});
  app.append(h("div",{class:"plgrid"},left,right));
  const rerender=()=>{save();drawLeft();};
  function drawLeft(){
    left.replaceChildren();const x=HMAP.get(P.h);
    left.append(h("div",{class:"card frame pl-hero",style:`--hc:${x.col||"var(--accent)"}`},heroAv(x),
      h("div",{style:"min-width:0;flex:1"},h("div",{class:"crown"},"Héroe"),h("div",{class:"pn"},x.n)),
      heroSearch({id:"plq",ph:"Cambiar de héroe…",onPick:y=>{P.h=y.id;rerender();}})));
    const name=h("input",{type:"text",class:"tin",value:P.name||"",placeholder:"Nombre de tu build (ej. Graves espiritual)","aria-label":"Nombre de la build",maxlength:40});
    name.oninput=()=>{P.name=name.value;save();};
    left.append(name);
    const seg=h("div",{class:"seg",role:"group","aria-label":"Etapa a la que se agregan los items"},STAGES.map(([k,t,s])=>h("button",{"aria-pressed":String(P.stage===k),onclick:()=>{P.stage=k;rerender();}},s)));
    left.append(h("div",{class:"bhead"},h("span",{class:"albl"},"Agregar items a:"),seg,h("span",{class:"when num"},P.it.length+" / "+MAXI+" espacios")));
    left.append(h("div",{class:"plstages"},STAGES.map(([k,t,s])=>{const L=P.it.filter(z=>z[1]===k);
      return h("div",{class:"plst"+(P.stage===k?" on":""),onclick:e=>{if(!e.target.closest("button"))
        {P.stage=k;rerender();}}},h("div",{class:"stg-h"},h("span",{class:"eyebrow"},s),h("b",null,t)),
        h("div",{class:"plits"},L.length?L.map(([i])=>{const it=ITEMS.get(i);return h("button",{class:"ico "+it.slot,"data-item":i,"aria-label":"Quitar "+it.n,title:"Quitar "+it.n,onclick:()=>{P.it=P.it.filter(z=>z[0]!==i);rerender();}},it.img?h("img",{src:it.img,alt:""}):"");}):h("span",{class:"when"},P.stage===k?"Toca items de la tienda →":"Vacío")));})));
    // summary
    const its=P.it.map(([i])=>ITEMS.get(i)).filter(Boolean);
    const cost=its.reduce((s,i)=>s+(i.cost<9999?i.cost:0),0);
    const bySlot=SLOT_ORDER.map(sl=>its.filter(i=>i.slot===sl).reduce((s,i)=>s+(i.cost<9999?i.cost:0),0));
    const hw=wr(x.w,x.l);const st2=its.map(i=>x.it.find(r=>r.i===i.id)).filter(r=>r&&r.m>=300);
    const avg=st2.length?st2.reduce((s,r)=>s+wr(r.w,r.l),0)/st2.length:null;
    left.append(h("div",{class:"card plsum"},
      h("div",{class:"statrow",style:"margin-top:0"},
        h("div",null,h("div",{class:"k"},"Costo total"),h("div",{class:"v num"},fmtN(cost))),
        h("div",null,h("div",{class:"k"},"Items"),h("div",{class:"v num"},String(its.length))),
        h("div",null,h("div",{class:"k"},"Winrate de estos items"),h("div",{class:"v num",style:avg!=null?`color:var(${avg>=hw?"--win":"--loss"})`:null},avg!=null?pct(avg):"—")),
        h("div",null,h("div",{class:"k"},"vs. "+x.n),h("div",{class:"v num"},avg!=null?sgn(avg-hw):"—"))),
      cost?h("div",{class:"slotbar",role:"img","aria-label":SLOT_ORDER.map((sl,i)=>SLOT[sl]+" "+fmtN(bySlot[i])).join(", ")},SLOT_ORDER.map((sl,i)=>bySlot[i]?h("i",{class:sl,style:`flex:${bySlot[i]}`}):null)):null,
      cost?h("div",{class:"legend2"},SLOT_ORDER.map((sl,i)=>h("span",null,h("i",{class:"sq "+sl}),SLOT[sl]+" "+fmtN(bySlot[i])))):null,
      h("p",{class:"note"},"El winrate es el promedio de cada item cuando lo compran jugadores de "+x.n+". Es una guía, no una predicción.")));
    // suggestions
    const sug=x.it.filter(r=>ITEMS.has(r.i)&&!P.it.some(z=>z[0]===r.i)).sort((a,b)=>b.m-a.m).slice(0,8);
    if(sug.length)left.append(h("div",{class:"card"},h("div",{class:"cap2"},"Lo que más compran con "+x.n+" y no tienes"),
      h("div",{class:"its"},sug.map(r=>{const it=ITEMS.get(r.i);return h("button",{class:"ico "+it.slot,"data-item":r.i,"aria-label":"Agregar "+it.n,onclick:()=>addItem(r.i)},it.img?h("img",{src:it.img,alt:""}):"");}))));
    // ability suggestion
    const ab=h("div",{class:"card"},h("div",{class:"cap2"},"Orden de habilidades sugerido"));left.append(ab);
    loadHero(x.id).then(()=>{const tb=(x.b||[]).slice().sort((a,b)=>b.m-a.m).find(b=>b.ao&&b.ao.length);ab.append(tb?abilityPlan(x,tb.ao):h("span",{class:"when"},"Sin datos."),tb?h("p",{class:"note"},"De la build de la comunidad más jugada: “"+tb.n+"”."):null);}).catch(()=>ab.append(h("span",{class:"when"},"No se pudo cargar.")));
    // actions
    const imp=h("input",{type:"text",class:"tin",placeholder:"Pega un código DLK1-…","aria-label":"Código de build"});
    left.append(h("div",{class:"card"},h("div",{class:"cta"},
      h("button",{class:"btn primary",onclick:()=>{if(!P.it.length){toast("Agrega al menos un item");return;}st.myb.unshift({n:P.name||("Mi build de "+x.n),h:P.h,it:P.it.slice(),t:Date.now()});st.myb=st.myb.slice(0,30);save();toast("Guardada en tus builds");drawSaved();}},"Guardar en mis builds"),
      h("button",{class:"btn",onclick:()=>shareSheet("Pásale este código a alguien: lo pega en “Importar” y le aparece tu build.",(P.name?P.name+" · ":"")+x.n+" · DLK.GG\n"+planCode(P),location.origin+"/crear-build/?b="+encodeURIComponent(planCode(P)))},"Compartir código"),
      h("button",{class:"btn",onclick:()=>{P.it=[];rerender();}},"Vaciar")),
      h("div",{class:"impr"},imp,h("button",{class:"btn sm",onclick:()=>{const m=String(imp.value).match(/DLK1-[0-9]+-[0-9a-z.]*/i);const p=m&&parseCode(m[0]);if(!p){toast("Ese código no es válido");return;}Object.assign(P,p);rerender();toast("Build importada");}},"Importar"))));
    const saved=h("div",{id:"saved"});left.append(saved);
    function drawSaved(){saved.replaceChildren();if(!st.myb.length)return;
      saved.append(h("h3",{class:"sec-h"},"Mis builds"),h("div",{class:"mybl"},st.myb.map((b,i)=>{const y=HMAP.get(b.h);if(!y)return null;
        const c=b.it.reduce((s,[id])=>{const it=ITEMS.get(id);return s+(it&&it.cost<9999?it.cost:0);},0);
        return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · "+b.it.length+" items · "+fmtN(c)+" almas")),
          h("button",{class:"btn sm",onclick:()=>{st.plan={h:b.h,it:b.it.slice(),stage:"1",name:b.n};Object.assign(P,st.plan);rerender();window.scrollTo({top:0,behavior:"smooth"});}},"Abrir"),
          h("button",{class:"btn sm ghost",onclick:()=>{st.myb.splice(i,1);save();drawSaved();}},"Borrar"));})));}
    drawSaved();
  }
  function addItem(id){if(P.it.some(z=>z[0]===id)){toast("Ya está en tu build");return;}if(P.it.length>=MAXI){toast("Ya usaste los "+MAXI+" espacios");return;}P.it.push([id,P.stage]);rerender();}
  // palette
  const pq=h("input",{type:"search",placeholder:"Buscar item…","aria-label":"Buscar item en la tienda",class:"tin"});
  const ptabs=h("div",{class:"seg",role:"group","aria-label":"Categoría"},SLOT_ORDER.map(sl=>h("button",{"aria-pressed":String(st.pslot===sl),onclick:e=>{st.pslot=sl;save();ptabs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));drawPal();}},SLOT[sl])));
  const pal=h("div",{class:"pal"});
  right.append(h("h3",null,"Tienda"),ptabs,pq,pal);
  function drawPal(){const q=norm(pq.value.trim());pal.replaceChildren();
    const L=[...ITEMS.values()].filter(i=>i.cost<9999&&(q?i._t.includes(q):i.slot===st.pslot));
    for(const t of [1,2,3,4]){const T=L.filter(i=>i.tier===t).sort((a,b)=>a.slot.localeCompare(b.slot)||a.n.localeCompare(b.n,"es"));if(!T.length)continue;
      pal.append(h("div",{class:"pal-t"},h("span",{class:"troman"},ROM[t]),fmtN(T[0].cost)+" almas"),
        h("div",{class:"its"},T.map(i=>h("button",{class:"ico "+i.slot+(P.it.some(z=>z[0]===i.id)?" picked":""),"data-item":i.id,"aria-label":"Agregar "+i.n,onclick:()=>{addItem(i.id);drawPal();}},i.img?h("img",{src:i.img,alt:""}):""))));}
    if(!pal.childElementCount)pal.append(h("div",{class:"empty"},"Ningún item coincide."));}
  pq.oninput=drawPal;
  drawLeft();drawPal();
}

/* ---------- FAVORITES ---------- */
function viewFavs(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"Tu colección"},"Favoritos"),h("p",null,"Tus héroes y builds guardados, y las builds que armaste en el creador. Se guardan solo en este navegador, así que no aparecen en tu otro celular o computadora. Para pasar una build, usa su código de Compartir."))));
  const fh=st.fav.h.map(id=>HMAP.get(id)).filter(Boolean);
  app.append(h("h3",{class:"sec-h"},"Héroes"));
  app.append(fh.length?h("div",{class:"favgrid"},fh.map(x=>h("a",{class:"hl-card",href:"#h-"+x.id,style:x.col?`--hc:${x.col}`:null},h("span",{class:"tpic"},x.img?h("img",{src:x.img,alt:""}):null),h("span",null,h("span",{class:"nm",style:"display:block"},x.n),h("span",{class:"sm num"},"Winrate ",wrSpan(x.w,x.l)))))):
    h("div",{class:"empty"},"Todavía no tienes héroes favoritos. Entra a un héroe y toca ★ Favorito."));
  app.append(h("h3",{class:"sec-h"},"Builds de la comunidad"));
  app.append(st.fav.b.length?h("div",{class:"mybl"},st.fav.b.map(b=>{const y=HMAP.get(b.h);if(!y)return null;return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · ID "+b.id)),h("a",{class:"btn sm",href:"#h-"+b.h},"Ver héroe"));})):
    h("div",{class:"empty"},"Abre una build en la página de un héroe y toca ★ Favorito."));
  app.append(h("h3",{class:"sec-h"},"Mis builds"));
  app.append(st.myb.length?h("div",{class:"mybl"},st.myb.map(b=>{const y=HMAP.get(b.h);if(!y)return null;return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · "+b.it.length+" items")),
    h("button",{class:"btn sm",onclick:()=>{st.plan={h:b.h,it:b.it.slice(),stage:"1",name:b.n};save();go2("crear");}},"Abrir"));})):
    h("div",{class:"empty"},"Arma una en ",h("a",{href:"#crear",style:"color:var(--accent)"},"Crear build"),"."));
  window.scrollTo(0,0);
}

/* ---------- PRIVACY ---------- */
function viewPrivacy(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"DLK.GG"},"Privacidad y aviso legal"),h("p",null,"Cómo usa DLK.GG los datos de los jugadores y cómo pedir que tu perfil no aparezca."))));
  const S=[["Qué mostramos","Nombres públicos de Steam, avatar, rango, héroes jugados, estadísticas y builds de partidas que el propio juego hace públicas. No mostramos correos, ubicación ni nada que no sea visible dentro del juego o en tu perfil público de Steam."],
    ["De dónde salen los datos","De deadlock-api.com, un proyecto de la comunidad que recopila partidas públicas de Deadlock. El Tracker las consulta en vivo cuando alguien busca a un jugador. DLK.GG no tiene acceso a tu cuenta ni a tu Steam."],
    ["Qué se guarda en tu navegador","Tus favoritos, tus builds y tus filtros se guardan solo en tu navegador. No usamos cookies de publicidad ni rastreadores."],
    ["Cómo dejar de aparecer",h("span",null,"Si no quieres que tu perfil salga en el Tracker ni tu nombre en las partidas, ",h("a",{href:"https://github.com/MkClxwnn/DLKGG/issues/new?title=Ocultar%20mi%20perfil",target:"_blank",rel:"noopener"},"pídelo aquí")," con el link de tu perfil de Steam. Para comprobar que la cuenta es tuya, te pediremos poner un texto corto en tu perfil de Steam por unos minutos. Se atiende en menos de 7 días.")],
    ["Aviso legal","DLK.GG es un sitio de fans, gratuito y sin fines oficiales. Deadlock, sus héroes, items e imágenes son propiedad de Valve Corporation. DLK.GG no está afiliado, patrocinado ni respaldado por Valve."]];
  app.append(h("div",{class:"privgrid"},S.map(([t,d])=>h("div",{class:"card"},h("h3",null,t),h("p",null,d)))));
  window.scrollTo(0,0);
}

/* ---------- HOME additions ---------- */
function homeNew(){
  const tierTop=TIER.all&&TIER.all.rows.find(r=>HMAP.has(r.h));const th=tierTop?tierTop.h:HEROES[0].id;
  const dm=META.demo;
  const N=[
    ["Tracker global","#tracker","Busca a cualquier jugador por su nombre de Steam y mira su rango, sus héroes y sus partidas en vivo.","01"],
    ["Wiki en español","#wiki","Almas, niveles, tienda, campamentos, jefe central y objetivos explicados con los datos del parche.","02"],
    ["Partida completa",dm?"#m-"+dm.m+"-"+dm.h:"#heroes","Marcador de los 12 jugadores, almas por minuto y dónde murió cada quien.","03"],
    ["Counters y sinergias","#h-"+th,"Contra quién gana o pierde cada héroe, con quién combina y sus duelos de línea.","04"],
    ["Crear build","#crear","Arma tu build, mira su costo y su winrate, guárdala y compártela con un link.","05"],
    ["Tier list por rango","#tier","Elige tu rango y mira qué héroes rinden mejor ahí, con su tendencia de 14 semanas.","06"]];
  return h("section",{class:"home-sec"},h("h2",null,"Novedades"),
    h("div",{class:"newgrid"},N.map(([t,href,d,n])=>h("a",{class:"newc",href},h("span",{class:"nn num"},n),h("span",null,h("b",null,t),h("span",{class:"nd"},d))))),
    h("p",{class:"note"},"Los datos se actualizan solos cada 3 horas desde deadlock-api.com (última vez: "+dtm(META.gen)+"). El Tracker busca a cualquier jugador en vivo."));
}
function homeFavs(){
  const fh=st.fav.h.map(id=>HMAP.get(id)).filter(Boolean);
  if(!fh.length&&!st.myb.length)return null;
  return h("section",{class:"home-sec"},h("h2",null,"Tus favoritos"),
    h("div",{class:"favrow"},fh.slice(0,8).map(x=>h("a",{class:"favchip",href:"#h-"+x.id},heroAv(x,true),x.n)),
      st.myb.slice(0,3).map(b=>{const y=HMAP.get(b.h);return y?h("a",{class:"favchip",href:"#crear",onclick:()=>{st.plan={h:b.h,it:b.it.slice(),stage:"1",name:b.n};save();}},heroAv(y,true),b.n):null;}),
      h("a",{class:"favchip more",href:"#favoritos"},"Ver todos →")));
}
function homeCommunity(){
  return h("section",{class:"home-sec"},h("div",{class:"community frame"},
    h("div",null,h("span",{class:"eyebrow"},"Comunidad"),h("h3",null,"Únete a la comunidad de DLK.GG"),
      h("p",null,"Un servidor de Discord en español para compartir builds, reportar errores y proponer guías. Las mejores guías de la comunidad aparecerán en la página de cada héroe.")),
    h("span",{class:"btn",role:"note"},"Próximamente")));
}

/* ---------- app instalable (PWA) ---------- */
let INSTP=null;
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
function canInstall(){return !isStandalone()&&(!!INSTP||isIOS());}
function doInstall(){
  if(INSTP){const e=INSTP;e.prompt();e.userChoice.finally(()=>{INSTP=null;updInstall();});return;}
  if(isIOS())openSheet("Instalar DLK.GG",h("div",null,h("ol",{class:"iosteps"},h("li",null,"Abre DLK.GG en Safari."),h("li",null,"Toca el botón Compartir (el cuadrito con la flecha hacia arriba)."),h("li",null,"Elige “Agregar a inicio” y luego “Agregar”.")),
    h("p",{class:"note"},"Te queda el ícono de DLK.GG en tu pantalla de inicio y se abre como una app.")));
}
function fillInstall(box){box.replaceChildren();if(!canInstall()){box.hidden=true;return;}box.hidden=false;
  box.append(h("div",{class:"community frame instc"},h("div",null,h("span",{class:"eyebrow"},"App"),h("h3",null,"Instala DLK.GG"),
    h("p",null,"Tenla en tu celular o computadora como una app: se abre al instante desde su ícono y las secciones que ya visitaste funcionan sin internet.")),
    h("button",{class:"btn primary",onclick:doInstall},!INSTP&&isIOS()?"Cómo instalarla":"Instalar app")));}
function installCard(){const box=h("section",{class:"home-sec",id:"instcard"});fillInstall(box);return box;}
function updInstall(){const b=$("#instcard");if(b)fillInstall(b);}
addEventListener("beforeinstallprompt",e=>{e.preventDefault();INSTP=e;updInstall();});
addEventListener("appinstalled",()=>{INSTP=null;updInstall();toast("DLK.GG quedó instalada");});
if("serviceWorker" in navigator)addEventListener("load",()=>{navigator.serviceWorker.register("/sw.js").catch(()=>{});});

/* ---------- mobile "more" sheet ---------- */
function moreSheet(){
  const L=[["#items","Items"],["#ranked","Ranked"],["#mapa","Mapa"],["#wiki","Wiki"],["#favoritos","Favoritos"],["#privacidad","Privacidad"]];
  openSheet("Más secciones",h("div",{class:"morel"},L.map(([href,t])=>h("a",{href,onclick:closeSheet},t)),canInstall()?h("button",{class:"btn primary",style:"margin-top:10px",onclick:()=>{closeSheet();doInstall();}},"Instalar app"):null));
}

/* ---------- WIKI ---------- */
let WIKI=null,WK_ANCHOR=null,GL=null;
function loadWiki(){if(!WIKI){WIKI=fetch("wiki.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(W=>{wikiPrep(W);return W;});WIKI.catch(()=>{WIKI=null;});}return WIKI;}
function wikiPrep(W){
  GL=new Map();
  const g=W.arts.find(a=>a.s==="glosario");
  if(g)g.b.forEach(b=>{if(b[0]==="dl")b[1].forEach(([t,d])=>GL.set(slugify(t),{t,d}));});
  W.order=W.cats.flatMap(c=>W.arts.filter(a=>a.c===c.id));
}
function glFind(k){k=slugify(k);if(!GL)return null;if(GL.has(k))return GL.get(k);for(const [key,v] of GL)if(key.startsWith(k+"-"))return v;return null;}
function inl(t){const out=[];const re=/\*\*([^*]+)\*\*|\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\(([^)\s]+)\)/g;let i=0,m;t=String(t);
  while((m=re.exec(t))){if(m.index>i)out.push(t.slice(i,m.index));
    if(m[1]!=null)out.push(h("b",null,inl(m[1])));
    else if(m[2]!=null)out.push(h("span",{class:"gl",tabindex:"0","data-k":m[2]},m[3]||m[2]));
    else out.push(h("a",{href:m[5]},m[4]));
    i=re.lastIndex;}
  if(i<t.length)out.push(t.slice(i));return out;}
function wkIcon(src,cls){
  if(src==="logo")return h("span",{class:cls||"wk-ic"},logoSVG(34));
  if(src==="lanes")return h("span",{class:(cls||"wk-ic")+" wk-lanes"},["yellow","blue","green"].map(c=>h("img",{src:"assets/wiki/lane_"+c+".svg",alt:""})));
  return h("span",{class:cls||"wk-ic"},h("img",{src,alt:"",loading:"lazy"}));
}
const MAPBASE={surface:"assets/map-surface.webp",tunnels:"assets/map-tunnels.webp",rats:"assets/map-rats.webp"};
function miniMap(o){
  const fig=h("figure",{class:"wk-map"},h("div",{class:"loading",style:"padding:30px 0"},"Cargando el mapa…"));
  const fill=()=>{
    const NS="http://www.w3.org/2000/svg";
    const svg=document.createElementNS(NS,"svg");svg.setAttribute("class","lines");svg.setAttribute("viewBox","0 0 1000 1000");svg.setAttribute("preserveAspectRatio","none");
    const marks=h("div",{class:"marks"});
    for(const id of o.layers){
      if(id==="lanes"){const z=MAPD.layers.find(x=>x.id==="zip");((z&&z.lines)||[]).forEach(ln=>{for(const [w,op] of [[16,".25"],[5,".95"]]){const pl=document.createElementNS(NS,"polyline");
        pl.setAttribute("points",ln.p.map(p=>(p[0]*1000).toFixed(1)+","+(p[1]*1000).toFixed(1)).join(" "));pl.setAttribute("fill","none");pl.setAttribute("stroke",ln.c);pl.setAttribute("stroke-width",String(w));
        pl.setAttribute("stroke-linecap","round");pl.setAttribute("stroke-linejoin","round");pl.setAttribute("vector-effect","non-scaling-stroke");pl.setAttribute("opacity",op);svg.appendChild(pl);}});continue;}
      const Lr=MAPD.layers.find(x=>x.id===id);if(!Lr)continue;const c=MAPC[id]||"#fff";const sh=MSHAPE[id];
      for(const pt of Lr.pts)marks.append(h("span",{class:"mk"+(id==="midboss"?" boss":""),style:`left:${pt[0]*100}%;top:${pt[1]*100}%;--mc:${c}`,title:Lr.n},
        Lr.icon?h("img",{src:"assets/"+Lr.icon+".webp",alt:""}):h("span",{class:"dot"+(sh&&sh[0]==="round"?" round":"")+(sh&&sh[0]==="dia"?" dia":""),style:sh?`--s:${sh[1]}px`:null})));
    }
    const inner=h("div",{class:"mapinner"},h("img",{class:"base",src:MAPBASE[o.base||"surface"],alt:"Mapa de Deadlock: "+(o.cap||""),loading:"lazy"}),svg,marks);
    fig.replaceChildren(h("a",{class:"wk-maplink",href:"/mapa/","aria-label":"Abrir en el mapa: "+(o.cap||""),onclick:()=>{st.mapOn=o.layers.slice();st.mapBase=o.base||"surface";save();}},inner,h("span",{class:"wk-mapgo"},"Abrir en el mapa →")),
      o.cap?h("figcaption",null,o.cap):null);
  };
  if(MAPD)fill();else fetch("map.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{MAPD=d;fill();}).catch(e=>fig.replaceChildren(h("p",{class:"note"},"No se pudo cargar el mapa ("+e.message+").")));
  return fig;
}
function wikiLive(kind){
  if(kind==="tiers"){
    const rows=[1,2,3,4].map(t=>{const L=[...ITEMS.values()].filter(i=>i.tier===t&&i.cost<9999);const c=L.length?Math.min(...L.map(i=>i.cost)):0;
      return h("tr",null,h("td",null,"Nivel "+t),h("td",{class:"num"},fmtN(c)+" almas"),...SLOT_ORDER.map(sl=>h("td",{class:"num"},String(L.filter(i=>i.slot===sl).length))));});
    return h("div",{class:"tablewrap"},h("table",{class:"wk-t"},h("thead",null,h("tr",null,["Nivel","Precio",...SLOT_ORDER.map(sl=>SLOT[sl])].map(c=>h("th",null,c)))),h("tbody",null,rows)),
      h("p",{class:"note",style:"padding:6px 10px;margin:0"},"Cantidad de items de cada categoría en cada nivel, según la tienda actual. Ver todos en ",h("a",{href:"/items/"},"Items"),"."));
  }
  if(kind==="camps"){
    const box=h("div",null,h("div",{class:"loading",style:"padding:14px 0"},"Cargando tiempos…"));
    const fill=()=>{const L=MAPD.layers.filter(x=>x.g==="Campamentos"||x.id==="midboss");
      box.replaceChildren(h("div",{class:"tablewrap"},h("table",{class:"wk-t"},h("thead",null,h("tr",null,["Qué","Aparece","Vuelve","En el mapa"].map(c=>h("th",null,c)))),
        h("tbody",null,L.map(x=>h("tr",null,h("td",null,h("span",{class:"wk-tdi"},x.icon?h("img",{src:"assets/"+x.icon+".webp",alt:""}):null,x.n)),h("td",{class:"num"},x.first?"Minuto "+mmss(x.first):"Desde el inicio"),h("td",{class:"num"},x.every?mmss(x.every)+" min":"—"),h("td",{class:"num"},String(x.c||x.pts||"—"))))))));};
    if(MAPD)fill();else fetch("map.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{MAPD=d;fill();}).catch(e=>box.replaceChildren(h("p",{class:"note"},"No se pudieron cargar los tiempos ("+e.message+").")));
    return box;
  }
  return null;
}
function wikiItems(){
  return h("div",{class:"wk-shop"},SLOT_ORDER.map(sl=>h("div",{class:"wk-shrow "+sl},h("div",{class:"wk-shn"},SLOT[sl]),
    h("div",{class:"wk-shtiers"},[1,2,3,4].map(t=>{const L=[...ITEMS.values()].filter(i=>i.slot===sl&&i.tier===t&&i.cost<9999).sort((a,b)=>(b.m||0)-(a.m||0)).slice(0,3);
      return h("div",{class:"wk-tier"},h("small",{class:"num"},fmtN(L[0]?L[0].cost:0)),h("div",{class:"its"},L.map(i=>h("button",{class:"ico "+i.slot,"data-item":i.id,"aria-label":i.n,title:i.n,onclick:()=>openItem(i.id)},i.img?h("img",{src:i.img,alt:""}):""))));})))),
    h("p",{class:"note",style:"margin:6px 0 0"},"Los 3 items más comprados de cada categoría y nivel. Tócalos para ver qué hacen."));
}
function wikiAbilities(){
  const x=HEROES.slice().sort((a,b)=>b.m-a.m)[0];if(!x||!x.ab)return null;
  return h("div",{class:"wk-abil"},h("a",{class:"wk-abh",href:"#h-"+x.id},heroAv(x),h("span",null,h("small",null,"Ejemplo: el héroe más jugado del parche"),h("b",null,x.n))),
    h("div",{class:"wk-abrow"},x.ab.slice(0,4).map((a,i)=>h("div",{class:"wk-ab"},a.img?h("img",{src:a.img,alt:""}):null,h("span",null,h("small",null,"Habilidad "+(i+1)),a.n)))));
}
function wikiBlock([k,v]){
  if(k==="p")return h("p",null,inl(v));
  if(k==="h")return h("h2",{class:"wk-h",id:"s-"+slugify(v)},v);
  if(k==="ul"||k==="ol")return h(k,{class:"wk-list"},v.map(x=>h("li",null,inl(x))));
  if(k==="tip")return h("div",{class:"wk-tip"},h("span",{class:"cap2"},"Consejo"),h("p",null,inl(v)));
  if(k==="table")return h("div",{class:"tablewrap"},h("table",{class:"wk-t"},h("thead",null,h("tr",null,v.cols.map(c=>h("th",null,c)))),
    h("tbody",null,v.rows.map(r=>h("tr",null,r.map((c,i)=>h("td",{class:i?"num":null},inl(c))))))));
  if(k==="dl")return h("dl",{class:"wk-dl"},v.map(([t,d])=>h("div",{id:"g-"+slugify(t)},h("dt",null,t),h("dd",null,inl(d)))));
  if(k==="icons")return h("div",{class:"wk-icons"},v.map(([src,t,d])=>h("div",{class:"wk-icard"},wkIcon(src),h("span",null,h("b",null,t),d?h("small",null,d):null))));
  if(k==="map")return miniMap(v);
  if(k==="img")return h("figure",{class:"wk-img"},h("img",{src:v.src,alt:v.alt||v.cap||"",loading:"lazy"}),v.cap?h("figcaption",null,v.cap):null);
  if(k==="items")return wikiItems();
  if(k==="abilities")return wikiAbilities();
  if(k==="live")return wikiLive(v);
  return null;
}
// glosario: definición al pasar el mouse o tocar un término marcado
const glPop=h("div",{class:"glpop",role:"tooltip",hidden:true});document.body.append(glPop);
let glFor=null;
function glShow(el){const g=glFind(el.dataset.k);if(!g)return;glFor=el;
  glPop.replaceChildren(h("b",null,g.t),h("p",null,inl(g.d)),h("a",{href:"/wiki/glosario/",onclick:()=>{WK_ANCHOR="g-"+slugify(g.t);glHide();}},"Ver en el glosario →"));
  glPop.hidden=false;const r=el.getBoundingClientRect();const w=Math.min(300,innerWidth-24);glPop.style.width=w+"px";
  let x=r.left+r.width/2-w/2;x=Math.max(12,Math.min(innerWidth-w-12,x));glPop.style.left=(x+scrollX)+"px";
  const below=r.top<180;glPop.style.top=(below?r.bottom+8+scrollY:r.top+scrollY-8)+"px";glPop.style.transform=below?"none":"translateY(-100%)";}
function glHide(){glPop.hidden=true;glFor=null;}
document.addEventListener("mouseover",e=>{const el=e.target.closest&&e.target.closest(".gl");if(el&&el!==glFor&&matchMedia("(hover:hover)").matches)glShow(el);});
document.addEventListener("mouseout",e=>{if(!matchMedia("(hover:hover)").matches)return;const el=e.target.closest&&e.target.closest(".gl");if(el&&!(e.relatedTarget&&(glPop.contains(e.relatedTarget)||el.contains(e.relatedTarget))))setTimeout(()=>{if(!glPop.matches(":hover"))glHide();},120);});
glPop.addEventListener("mouseleave",glHide);
document.addEventListener("click",e=>{const el=e.target.closest&&e.target.closest(".gl");if(el){e.preventDefault();glShow(el);return;}if(!glPop.contains(e.target))glHide();},true);
document.addEventListener("focusin",e=>{if(e.target.classList&&e.target.classList.contains("gl"))glShow(e.target);});
document.addEventListener("keydown",e=>{if(e.key==="Escape")glHide();});
addEventListener("scroll",()=>{if(!glPop.hidden)glHide();},{passive:true});

// buscador de la wiki
function wikiIndex(W){
  if(W._idx)return W._idx;const R=[];
  for(const a of W.arts){
    const txt=a.b.map(b=>typeof b[1]==="string"?b[1]:Array.isArray(b[1])?b[1].flat(3).filter(x=>typeof x==="string").join(" "):"").join(" ");
    R.push({k:"Artículo",t:a.t,sub:a.d,s:a.s,n:norm(a.t),body:norm(a.d+" "+txt)});
    a.b.forEach(b=>{if(b[0]==="h")R.push({k:"Sección",t:b[1],sub:a.t,s:a.s,anc:"s-"+slugify(b[1]),n:norm(b[1]),body:""});
      if(b[0]==="dl")b[1].forEach(([t,d])=>R.push({k:"Glosario",t,sub:d.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(m,x,y)=>y||x).replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/\*\*/g,""),s:a.s,anc:"g-"+slugify(t),n:norm(t),body:norm(d)}));});
  }
  return W._idx=R;
}
function wikiSearch(W){
  const inp=h("input",{type:"search",placeholder:"Buscar en la wiki (ej. urna, parry, almas)…","aria-label":"Buscar en la wiki",autocomplete:"off"});
  const res=h("div",{class:"wk-sres",hidden:true,role:"listbox"});
  const go=r=>{res.hidden=true;inp.value="";WK_ANCHOR=r.anc||null;closeSheet();if(CUR==="w-"+r.s&&r.anc){wkScrollTo(r.anc);}else go2("w-"+r.s);};
  inp.addEventListener("input",()=>{const q=norm(inp.value.trim());if(q.length<2){res.hidden=true;return;}
    const R=wikiIndex(W).map(r=>({r,sc:r.n===q?100:r.n.startsWith(q)?60:r.n.includes(q)?40:r.body.includes(q)?(r.k==="Artículo"?12:8):0})).filter(x=>x.sc).sort((a,b)=>b.sc-a.sc).slice(0,8);
    res.replaceChildren(...(R.length?R.map(({r})=>h("button",{class:"wk-sr",role:"option",onclick:()=>go(r)},h("small",null,r.k),h("b",null,r.t),h("span",null,r.sub))):[h("div",{class:"empty",style:"padding:12px"},"Nada con “"+inp.value.trim()+"”.")]));res.hidden=false;});
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"){const b=res.querySelector(".wk-sr");if(b)b.click();}if(e.key==="Escape")res.hidden=true;});
  document.addEventListener("click",e=>{if(!res.contains(e.target)&&e.target!==inp)res.hidden=true;});
  return h("div",{class:"wk-search hsearch"},inp,res);
}
function wkScrollTo(id){const el=document.getElementById(id);if(!el)return;el.scrollIntoView({behavior:"smooth",block:"start"});el.classList.add("wk-flash");setTimeout(()=>el.classList.remove("wk-flash"),1800);}
function wikiNav(W,cur){
  return h("nav",{class:"wk-nav","aria-label":"Temas de la wiki"},h("a",{class:"wk-home"+(cur?"":" on"),href:"/wiki/"},"Portada de la wiki"),
    W.cats.map(c=>h("div",{class:"wk-navg"},h("div",{class:"wk-navh"},c.n),W.arts.filter(a=>a.c===c.id).map(a=>h("a",{href:"/wiki/"+a.s+"/",class:a.s===cur?"on":null,"aria-current":a.s===cur?"page":null},wkIcon(a.i,"wk-ic sm"),a.t.split(":")[0])))));
}
function wikiShell(W,cur,main,toc){
  const side=h("aside",{class:"wk-side"},wikiSearch(W),wikiNav(W,cur),toc?h("div",{class:"wk-toc"},h("div",{class:"wk-navh"},"En este artículo"),toc()):null);
  const bar=h("div",{class:"wk-bar"},h("button",{class:"btn sm",onclick:()=>openSheet("Temas de la wiki",h("div",{class:"wk-sheet"},wikiSearch(W),wikiNav(W,cur)))},"☰ Temas"),
    toc?h("details",{class:"wk-tocm"},h("summary",null,"En este artículo"),toc()):null);
  return h("div",{class:"wk-layout"},side,h("div",{class:"wk-main"},bar,main));
}
function viewWiki(){
  const app=$("#app");app.replaceChildren(h("div",{class:"loading"},"Cargando la wiki…"));
  loadWiki().then(W=>{if(CUR!=="wiki")return;
    const main=h("div",null,h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"Guías en español"},"Wiki de Deadlock"),
        h("p",null,"Cómo funciona el juego explicado en español: almas, niveles, tienda, líneas, campamentos, el jefe central y los objetivos, con los valores del parche actual."))),
      h("a",{class:"wk-start frame",href:"/wiki/"+W.order[0].s+"/"},wkIcon(W.order[0].i,"wk-ic lg"),h("span",null,h("small",null,"¿Nuevo en Deadlock? Empieza aquí"),h("b",null,W.order[0].t),h("span",null,W.order[0].d)),h("span",{class:"wk-go"},"Leer →")),
      ...W.cats.map(c=>{const A=W.arts.filter(a=>a.c===c.id&&a!==W.order[0]);if(!A.length)return null;
        return h("section",{class:"home-sec"},h("h2",null,c.n),h("p",{class:"sec-p",style:"margin-top:-4px"},c.d),
          h("div",{class:"wk-grid"},A.map(a=>h("a",{class:"wk-card",href:"/wiki/"+a.s+"/"},wkIcon(a.i),h("span",null,h("b",null,a.t),h("span",null,a.d))))));}),
      h("p",{class:"note"},W.fuente));
    app.replaceChildren(wikiShell(W,null,main,null));window.scrollTo(0,0);})
    .catch(e=>app.replaceChildren(h("div",{class:"empty"},"No se pudo cargar la wiki ("+e.message+"). Recarga la página.")));
}
function viewWikiArt(slug){
  const app=$("#app");app.replaceChildren(h("div",{class:"loading"},"Cargando…"));
  loadWiki().then(W=>{if(CUR!=="w-"+slug)return;
    const a=W.arts.find(x=>x.s===slug);
    if(!a){app.replaceChildren(h("a",{class:"back",href:"/wiki/"},"← Wiki"),h("div",{class:"empty"},"No encontré ese artículo."));return;}
    const cat=W.cats.find(c=>c.id===a.c);
    if(!firstMetaPending())document.title=a.t+" · Wiki de Deadlock | DLK.GG";
    const heads=a.b.filter(b=>b[0]==="h").map(b=>b[1]);
    const toc=heads.length>1?()=>h("ol",{class:"wk-tocl"},heads.map(t=>h("li",null,h("a",{href:"#",onclick:e=>{e.preventDefault();const d=e.currentTarget.closest("details");if(d)d.open=false;wkScrollTo("s-"+slugify(t));}},t)))):null;
    const i=W.order.indexOf(a),prev=W.order[i-1],next=W.order[i+1];
    const main=h("article",{class:"wk-art"},
      h("div",{class:"intro wk-intro"},wkIcon(a.i,"wk-ic lg"),h("div",null,h("h1",{"data-eyebrow":cat?cat.n:"Wiki"},a.t),h("p",null,a.d))),
      ...a.b.map(wikiBlock).filter(Boolean),
      h("p",{class:"note wk-src"},W.fuente),
      h("div",{class:"wk-pn"},prev?h("a",{class:"wk-pnb",href:"/wiki/"+prev.s+"/"},h("small",null,"← Anterior"),h("b",null,prev.t)):h("span"),
        next?h("a",{class:"wk-pnb nx",href:"/wiki/"+next.s+"/"},h("small",null,"Siguiente →"),h("b",null,next.t)):h("span")));
    app.replaceChildren(wikiShell(W,a.s,main,toc));
    if(WK_ANCHOR){const id=WK_ANCHOR;WK_ANCHOR=null;setTimeout(()=>wkScrollTo(id),80);}else window.scrollTo(0,0);})
    .catch(e=>app.replaceChildren(h("div",{class:"empty"},"No se pudo cargar el artículo ("+e.message+"). Recarga la página.")));
}

/* ---------- ROUTER ---------- */
// Real paths for every view; old #hash links keep working and are rewritten to the path.
const SECP={inicio:"/",wiki:"/wiki/",items:"/items/",heroes:"/heroes/",tier:"/tier-list/",ranked:"/ranked/",tracker:"/tracker/",mapa:"/mapa/",crear:"/crear-build/",favoritos:"/favoritos/",privacidad:"/privacidad/"};
const PSEC=Object.fromEntries(Object.entries(SECP).map(([k,v])=>[v,k]));
function slugify(t){return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");}
function buildSlugs(){
  const used=new Set();
  for(const x of HEROES){let k=slugify(x.n)||String(x.id);if(used.has(k))k+="-"+x.id;used.add(k);HSLUG.set(x.id,k);SLUGH.set(k,x.id);}
  const usedI=new Set();
  for(const i of [...ITEMS.values()].sort((a,b)=>a.id-b.id)){let k=slugify(i.n)||String(i.id);if(usedI.has(k))k+="-"+i.id;usedI.add(k);ISLUG.set(i.id,k);SLUGI.set(k,i.id);}
}
function isRoute(r){return /^(inicio|wiki|items|heroes|tier|ranked|tracker|mapa|crear|favoritos|privacidad)$|^[hip]-\d+$|^h-\d+-(builds|jugadores|historia)$|^m-\d+(-\d+)?$|^crear-.|^w-[a-z0-9-]+$/.test(r);}
function pathOf(r){
  if(SECP[r])return SECP[r];
  {const mm=r.match(/^h-(\d+)(?:-(builds|jugadores|historia))?$/);if(mm){const k=HSLUG.get(+mm[1]);return k?"/heroes/"+k+"/"+(mm[2]?mm[2]+"/":""):null;}}
  if(/^i-\d+$/.test(r)){const k=ISLUG.get(+r.slice(2));return k?"/items/"+k+"/":null;}
  if(/^m-\d+(-\d+)?$/.test(r))return "/partida/"+r.slice(2)+"/";
  if(/^p-\d+$/.test(r))return "/jugador/"+r.slice(2)+"/";
  if(/^w-[a-z0-9-]+$/.test(r))return "/wiki/"+r.slice(2)+"/";
  if(r.startsWith("crear-"))return "/crear-build/?b="+encodeURIComponent(decodeURIComponent(r.slice(6)));
  return null;
}
function routeOfURL(u){
  let p=u.pathname;if(!p.endsWith("/"))p+="/";
  if(p==="/index.html/")p="/";
  if(p==="/crear-build/"){const b=new URLSearchParams(u.search).get("b");if(b)return "crear-"+encodeURIComponent(b);}
  if(PSEC[p])return PSEC[p];
  let m=p.match(/^\/heroes\/([^/]+)\/(?:(builds|jugadores|historia)\/)?$/);if(m){const id=SLUGH.get(m[1]);return id?"h-"+id+(m[2]?"-"+m[2]:""):"h-0";}
  m=p.match(/^\/items\/([^/]+)\/$/);if(m){const id=SLUGI.get(m[1]);return id?"i-"+id:"items";}
  m=p.match(/^\/partida\/(\d+(?:-\d+)?)\/$/);if(m)return "m-"+m[1];
  m=p.match(/^\/jugador\/(\d+)\/$/);if(m)return "p-"+m[1];
  m=p.match(/^\/wiki\/([a-z0-9-]+)\/$/);if(m)return "w-"+m[1];
  return "inicio";
}
function currentRoute(){const hh=location.hash.slice(1);return hh&&isRoute(hh)?hh:routeOfURL(location);}
function go2(r){const p=pathOf(r);if(p){history.pushState(null,"",p);route();}else location.hash=r;}
const SITE_D="Builds, tier list, counters, ranked y mapa de Deadlock en español, con datos que se actualizan cada 3 horas.";
const SEC_META={
  inicio:["DLK.GG · Builds, tier list y estadísticas de Deadlock en español",SITE_D],
  items:["Items de Deadlock: toda la tienda y su winrate | DLK.GG","Todos los items de la tienda de Deadlock en español, por categoría y nivel, con su costo, qué hacen y su winrate en el parche actual."],
  heroes:["Héroes de Deadlock: builds, counters y winrate | DLK.GG","Los héroes de Deadlock en español con sus builds, habilidades, counters, sinergias y últimas partidas ranked."],
  tier:["Tier list de Deadlock del parche actual, por rango | DLK.GG","La tier list de Deadlock del parche actual, del mejor al peor héroe, para todos los rangos o el tuyo."],
  ranked:["Ranked de Deadlock: tablas de las 5 regiones | DLK.GG","Las tablas de clasificación ranked de Deadlock de Norteamérica, Sudamérica, Europa, Asia y Oceanía, y los mejores jugadores de cada héroe."],
  tracker:["Tracker de Deadlock: busca a cualquier jugador | DLK.GG","Busca a cualquier jugador de Deadlock por su nombre de Steam y mira su rango, sus héroes y sus últimas partidas con build y orden de habilidades."],
  mapa:["Mapa de Deadlock: campamentos, jefe y tiempos | DLK.GG","Mapa interactivo de Deadlock con campamentos, jefe central, cajas, mejoras, túneles y el minuto en que aparece cada cosa."],
  crear:["Crear build de Deadlock: arma y comparte la tuya | DLK.GG","Arma tu build de Deadlock con la tienda completa, mira su costo y su winrate, y compártela con un link."],
  favoritos:["Tus favoritos | DLK.GG",SITE_D],
  privacidad:["Privacidad y aviso legal | DLK.GG",SITE_D],
  wiki:["Wiki de Deadlock en español: guías y mecánicas | DLK.GG","Guías de Deadlock en español: almas, niveles, tienda, líneas, campamentos, jefe central, objetivos y glosario, con datos del parche actual."]};
let firstMeta=true,firstMetaKept=false,INIT_ROUTE="";
function firstMetaPending(){return firstMetaKept&&CUR===INIT_ROUTE;}
function setMeta(r){
  let t,d,c=pathOf(r);
  // la primera vez se queda el título que trae la página (incluye el nombre en inglés)
  if(firstMeta){firstMeta=false;const cl0=$('link[rel="canonical"]');if(cl0&&c&&new URL(cl0.href).pathname===c.split("?")[0]){firstMetaKept=true;INIT_ROUTE=r;return;}}
  if(r.startsWith("h-")){const mm=r.match(/^h-(\d+)(?:-(\w+))?$/)||[];const x=HMAP.get(+mm[1]);if(x&&mm[2]){t={builds:"Builds de "+x.n+": ruta de compra y orden de habilidades",jugadores:"Mejores jugadores de "+x.n,historia:"Historia de "+x.n}[mm[2]]+" · Deadlock | DLK.GG";d={builds:"Las builds más jugadas de "+x.n+" en Deadlock con su ruta de compra por etapa, minuto de compra, winrate de cada item y orden de habilidades.",jugadores:"Los mejores jugadores de "+x.n+" en cada región de Deadlock, con su rango, winrate y partidas.",historia:"La historia oficial de "+x.n+" en Deadlock, en español."}[mm[2]];}else if(x){t=x.n+": builds, counters y winrate en Deadlock | DLK.GG";d="Las mejores builds de "+x.n+" en Deadlock, su winrate ("+pct(wr(x.w,x.l))+"), counters, sinergias y una guía rápida del parche actual. En español.";}}
  else if(r.startsWith("i-")){const i=ITEMS.get(+r.slice(2));if(i){t=i.n+": qué hace y su winrate en Deadlock | DLK.GG";d=i.n+" ("+SLOT[i.slot]+", nivel "+i.tier+", "+fmtN(i.cost)+" almas): qué hace, cuándo se compra y su winrate en el parche actual de Deadlock.";}}
  else if(r.startsWith("w-")){t="Wiki de Deadlock | DLK.GG";d=SEC_META.wiki[1];}
  else if(r.startsWith("p-")){t="Perfil de jugador · Tracker de Deadlock | DLK.GG";d="Rango, héroes más jugados y últimas partidas de este jugador de Deadlock.";}
  else if(r.startsWith("m-")){t="Partida "+r.slice(2).split("-")[0]+" | DLK.GG";d="Marcador, almas por minuto y dónde murió cada jugador en esta partida de Deadlock.";}
  else if(r.startsWith("crear"))[t,d]=SEC_META.crear;
  else if(SEC_META[r])[t,d]=SEC_META[r];
  [t,d]=[t||SEC_META.inicio[0],d||SITE_D];
  document.title=t;
  {let rb=$('meta[name="robots"]');const priv=/^[pm]-/.test(r);if(priv&&!rb){rb=h("meta",{name:"robots",content:"noindex"});document.head.append(rb);}else if(!priv&&rb&&!rb.dataset.keep)rb.remove();}
  const md=$('meta[name="description"]');if(md)md.setAttribute("content",d);
  const cl=$('link[rel="canonical"]');if(cl&&c)cl.setAttribute("href",location.origin+c.split("?")[0]);
}
function route(){
  const hh=location.hash.slice(1);
  if(DATA&&!HSLUG.size)buildSlugs();
  const hs=currentRoute();
  if(hh&&isRoute(hh)){const p=pathOf(hs);if(p)history.replaceState(null,"",p);}
  if(!$("#overlay").hidden)closeItem("route");
  CUR=hs;
  $("#app").style.removeProperty("--hc");
  closeSheet();itip.hidden=true;
  const tab=hs.startsWith("h-")||hs==="heroes"||hs.startsWith("m-")?"heroes":hs.startsWith("crear")?"crear":hs.startsWith("i-")?"items":hs.startsWith("p-")?"tracker":hs.startsWith("w-")?"wiki":["tier","ranked","mapa","items","tracker","favoritos","privacidad","wiki"].includes(hs)?hs:"inicio";
  document.querySelectorAll("nav.tabs a,nav.bnav a").forEach(a=>{if(a.dataset.tab===tab)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
  if(!DATA)return;
  setMeta(hs);
  if(hs.startsWith("m-")){const [mid,hid]=hs.slice(2).split("-");viewMatch(+mid,+hid||0);}else if(hs.startsWith("crear")){const c=hs.slice(6);if(c){const p=parseCode(decodeURIComponent(c));if(p){st.plan=p;save();}}viewPlanner();window.scrollTo(0,0);}else if(hs==="favoritos")viewFavs();else if(hs==="wiki")viewWiki();else if(hs.startsWith("w-"))viewWikiArt(hs.slice(2));else if(hs==="privacidad")viewPrivacy();
  else if(hs.startsWith("i-")){viewItems();const id=+hs.slice(2);if(ITEMS.has(id))openItem(id);}
  else if(hs.startsWith("h-")){const mm=hs.match(/^h-(\d+)(?:-(\w+))?$/)||[];viewHero(+mm[1],mm[2]||"");}else if(hs==="heroes")viewHeroes();else if(hs==="tier")viewTier();else if(hs==="ranked")viewRanked();else if(hs==="mapa")viewMap();else if(hs==="tracker"){st.tp=null;viewTracker();}else if(hs.startsWith("p-")){st.tp=+hs.slice(2);viewTracker();}else if(hs==="items")viewItems();else viewHome();
}
window.addEventListener("hashchange",()=>{if(isRoute(location.hash.slice(1)))route();});
window.addEventListener("popstate",route);
{const setH=()=>{const hd=$("header.top");if(hd)document.documentElement.style.setProperty("--hdrh",hd.offsetHeight+"px");};setH();addEventListener("resize",setH);addEventListener("load",setH);}
document.addEventListener("click",e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest&&e.target.closest("a[href]");if(!a||(a.target&&a.target!=="_self")||a.hasAttribute("download"))return;
  const u=new URL(a.getAttribute("href"),document.baseURI);if(u.origin!==location.origin)return;
  const hh=u.hash.slice(1);
  if(u.pathname==="/"&&hh&&isRoute(hh)){e.preventDefault();go2(hh);return;}
  if(u.hash&&!isRoute(hh))return;
  if(/\.[a-z0-9]{2,5}$/i.test(u.pathname))return;
  e.preventDefault();
  if(u.pathname+u.search!==location.pathname+location.search||location.hash)history.pushState(null,"",u.pathname+u.search);
  route();
});
document.querySelectorAll('a[href^="#"]').forEach(a=>{const p=pathOf(a.getAttribute("href").slice(1));if(p)a.setAttribute("href",p);});
$("#logo-h").append(logoSVG(38));
$("#skip").addEventListener("click",()=>{const a=$("#app");a.focus();a.scrollIntoView();});
$("#bmore").addEventListener("click",moreSheet);
route();

fetch("core.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(rows=>{
  DATA=rows;
  for(const r of rows){if(r.rt==="meta")META=r;else if(r.rt==="hero"){const t0=r.type;r.type=fixType(t0);r._n=norm(r.n+" "+r.tags.join(" ")+" "+(r.type||"")+" "+(t0||""));HEROES.push(r);HMAP.set(r.id,r);}else if(r.rt==="item"){r._t=itemText(r);ITEMS.set(r.id,r);}
    else if(r.rt==="tier")TIER[r.mode]=r;else if(r.rt==="lb")LB[r.reg]=r.top;else if(r.rt==="hlb")HLB.set(r.reg+"-"+r.h,r);else if(r.rt==="rank")RANKS.set(r.tier,r);}
  setTimeout(loadIDet,1200);
  $("#stamp").textContent="Al día · "+dtm(META.gen);$("#stamp").title="Datos del "+dtm(META.gen)+". Se actualizan solos cada 3 horas.";
  route();
}).catch(e=>{$("#app").replaceChildren(h("div",{class:"empty",style:"margin-top:40px"},"No se pudieron cargar los datos ("+e.message+"). Recarga la página para intentar de nuevo."));});
})();
