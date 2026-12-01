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
/* número que cuenta de 0 a v al entrar en pantalla (una sola vez); el texto final es exactamente fmt(v) */
const RMOTION=matchMedia("(prefers-reduced-motion: reduce)");
const CNT_IO="IntersectionObserver" in window?new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting)continue;CNT_IO.unobserve(e.target);const f=e.target._cnt;if(f)f();}},{threshold:.4}):null;
function countUp(el,v,fmt,ms){
  fmt=fmt||fmtN;el.textContent=fmt(v);
  if(!CNT_IO||RMOTION.matches||!isFinite(v)||!v)return el;
  ms=ms||800;
  el._cnt=()=>{el._cnt=null;const t0=performance.now();
    const step=t=>{const p=Math.min(1,(t-t0)/ms);el.textContent=p<1?fmt(v*(1-Math.pow(1-p,3))):fmt(v);if(p<1&&el.isConnected)requestAnimationFrame(step);};
    el.textContent=fmt(0);requestAnimationFrame(step);};
  CNT_IO.observe(el);return el;
}
/* acento legible a partir del color del héroe: lo aclara hasta tener contraste ≥ 6:1 sobre el fondo oscuro */
function heroAccent(col){
  const m=/^#?([0-9a-f]{6})$/i.exec(col||"");if(!m)return null;
  let c=[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16));
  const lum=a=>{const [r,g,b]=a.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*r+.7152*g+.0722*b;};
  const bg=lum([10,13,12]);
  for(let i=0;i<30&&(lum(c)+.05)/(bg+.05)<6;i++)c=c.map(v=>Math.round(v+(255-v)*.08));
  return "#"+c.map(v=>v.toString(16).padStart(2,"0")).join("");
}
/* íconos SVG propios (se ven igual en todos los dispositivos) */
const ICO={chevL:'<path d="M15 5l-7 7 7 7"/>',chevR:'<path d="M9 5l7 7-7 7"/>',chevD:'<path d="M5 9l7 7 7-7"/>',
  pause:'<path d="M9 5v14M15 5v14"/>',play:'<path d="M8 5l11 7-11 7z"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
  star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z"/>',
  up:'<path d="M12 19V5M6 11l6-6 6 6"/>',down:'<path d="M12 5v14M6 13l6 6 6-6"/>',search:'<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>'};
function ico(n,cls){const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");
  s.setAttribute("class","svi svi-"+n+(cls?" "+cls:""));s.innerHTML=ICO[n]||"";return s;}
/* arte de cuerpo completo (render) de cada héroe: si no existe, usa la carta del juego y luego el ícono */
const HREND=new Set([1, 2, 3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 27, 31, 35, 50, 52, 58, 60, 63, 64, 65, 66, 67, 69, 72, 76, 77, 78, 79, 80, 81, 84, 85, 86, 87, 88]);
/* personaje recortado sin fondo (para que asome fuera del marco) */
const HCUT=new Set([1, 2, 3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25, 27, 31, 35, 50, 52, 58, 60, 63, 64, 65, 66, 67, 69, 72, 76, 77, 78, 79, 80, 81, 84, 85, 86, 87, 88]);
/* giro 3D hacia el mouse con brillo que sigue al cursor (solo mouse; se apaga con "reducir movimiento") */
function tilt3d(el,max){max=max||9;if(!matchMedia("(hover:hover) and (pointer:fine)").matches)return el;let raf=0;
  el.addEventListener("pointermove",e=>{if(RMOTION.matches)return;const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{el.style.setProperty("--ry",((x-.5)*2*max).toFixed(2)+"deg");el.style.setProperty("--rx",((.5-y)*2*max).toFixed(2)+"deg");
      el.style.setProperty("--mx",(x*100).toFixed(1)+"%");el.style.setProperty("--my",(y*100).toFixed(1)+"%");el.classList.add("tilting");});});
  el.addEventListener("pointerleave",()=>{cancelAnimationFrame(raf);el.classList.remove("tilting");el.style.setProperty("--rx","0deg");el.style.setProperty("--ry","0deg");});
  return el;}
function heroRenderSrc(id,big){return "assets/heroes/"+id+"-render"+(big?"":"-sm")+".webp";}
function heroImg(x,o){o=o||{};const r=HREND.has(x.id);
  const im=h("img",{class:(o.cls||"")+(r?" is-render":""),alt:o.alt||"",loading:o.lazy?"lazy":null,decoding:"async",
    src:r?heroRenderSrc(x.id,o.big):"assets/heroes/"+x.id+"-carta.webp",
    srcset:r?heroRenderSrc(x.id,false)+" 540w, "+heroRenderSrc(x.id,true)+" 1024w":null,sizes:r?(o.sizes||"300px"):null,
    onerror:e=>{const i=e.currentTarget;if(i.dataset.fb==="1"){i.onerror=null;if(x.img)i.src=x.img;return;}i.dataset.fb="1";i.removeAttribute("srcset");i.classList.remove("is-render");i.src="assets/heroes/"+x.id+"-carta.webp";}});
  return im;}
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
  const pr=rows.filter(r=>r.hr.m>=1000).map(r=>({...r,pr:r.m/r.hr.m})).sort((a,b)=>b.pr-a.pr);
  const hl=(L,f)=>h("div",{class:"hlist"},L.map(r=>h("a",{href:"#h-"+r.hr.id,onclick:closeItem},h("span",null,r.hr.n),f(r))));
  if(best.length)d.append(h("div",{class:"dsec"},h("div",{class:"t"},"Mejor winrate con"),hl(best,r=>wrSpan(r.w,r.l))));
  if(pr.length){const box=h("div",{class:"prl"});let all=false;const mx=pr[0].pr;
    const draw=()=>{box.replaceChildren(...pr.slice(0,all?pr.length:8).map(r=>h("a",{class:"pr-row",href:"#h-"+r.hr.id,onclick:closeItem},heroAv(r.hr,true),h("span",{class:"pr-n"},r.hr.n),
      h("i",{class:"pr-bar"},h("i",{style:"width:"+Math.max(3,r.pr/mx*100)+"%"})),h("b",{class:"num"},pct(r.pr)),h("small",{class:"num"},wrSpan(r.w,r.l)))),
      pr.length>8?h("button",{class:"btn sm",onclick:()=>{all=!all;draw();}},all?"Ver menos":"Ver los "+pr.length+" héroes"):"");};draw();
    d.append(h("div",{class:"dsec"},h("div",{class:"t"},"Pick rate por héroe"),h("p",{class:"when",style:"margin:0 0 8px"},"% de las partidas de cada héroe en las que lo compran, con su winrate."),box));}
  $("#overlay").hidden=false;$(".x",d).focus();
}
function closeItem(why){$("#overlay").hidden=true;if(why!=="route"&&CUR.startsWith("i-")){CUR="items";history.replaceState(null,"","/items/");setMeta("items");}if(lastFocus&&document.contains(lastFocus))lastFocus.focus();}
$("#overlay").addEventListener("click",e=>{if(e.target.id==="overlay")closeItem();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#overlay").hidden)closeItem();});
