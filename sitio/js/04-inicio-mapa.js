"use strict";
/* ---------- HOME ---------- */
function viewHome(){
  const app=$("#app");app.replaceChildren();
  const P=META.patch||{};const T=TIER.all;
  const top=T?T.rows.filter(r=>HMAP.has(r.h)).slice(0,3):[];
  const visItems=SLOT_ORDER.map(s=>[...ITEMS.values()].filter(i=>i.slot===s&&i.tier===3).sort((a,b)=>(b.m||0)-(a.m||0))[0]).filter(Boolean);
  const visHeroes=HEROES.slice().sort((a,b)=>b.m-a.m).slice(0,3);
  const eter=RANKS.get(11);
  app.append(h("h1",{class:"sr-only"},"DLK.GG · Estadísticas de Deadlock en español"),
    h("div",{class:"home-top"},heroSearch({id:"homeq",ph:"Busca un héroe…"})));
  {const f=homeFeatured();if(f)app.append(f);}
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

/* ---------- héroe destacado (héroe del día entre los 10 mejores) ---------- */
let FEAT_OFF=0,FEAT_PAUSE=false;const FEAT_PRE=new Map();
/* carga y decodifica el fondo y el retrato antes de mostrarlos (máx. 1.5 s de espera) */
function featPreload(id){
  if(!FEAT_PRE.has(id)){const one=src=>new Promise(res=>{const i=new Image();i.decoding="async";i.onload=()=>(i.decode?i.decode():Promise.resolve()).then(res,res);i.onerror=res;i.src=src;});
    FEAT_PRE.set(id,Promise.all([one("assets/heroes/"+id+"-fondo.webp"),one(HREND.has(id)?heroRenderSrc(id,innerWidth>640||devicePixelRatio>1.5):"assets/heroes/"+id+"-carta.webp")]));}
  return Promise.race([FEAT_PRE.get(id),new Promise(r=>setTimeout(r,1500))]);
}
function homeFeatured(){
  const T=TIER.all;if(!T)return null;
  const rank=T.rows.filter(r=>HMAP.has(r.h));
  const L=rank.slice(0,10).slice().sort((a,b)=>a.h-b.h);if(!L.length)return null;
  // mismo héroe todo el día para todos: día calendario en hora de Sonora (UTC−7)
  const day=Math.floor((Date.now()-7*3600e3)/864e5);
  const base=((day*2654435761)>>>0)%L.length;
  const box=h("section",{class:"feat plate","aria-label":"Héroe destacado"});
  const draw=dir=>{
    const k=((FEAT_OFF%L.length)+L.length)%L.length;
    const r=L[(base+k)%L.length];const x=HMAP.get(r.h);
    const pos=rank.indexOf(r)+1;const w=wr(r.w,r.l);
    box.style.setProperty("--hc",x.col||"var(--accent)");
    if(typeof setAmb==="function")setAmb(x.col);
    const ac=heroAccent(x.col);if(ac)box.style.setProperty("--fac",ac);
    const bg=h("img",{class:"ft-bg",src:"assets/heroes/"+x.id+"-fondo.webp",alt:"",onerror:e=>e.currentTarget.remove()});
    const pic=h("a",{class:"ft-pic"+(HREND.has(x.id)?" is-render":""),href:"#h-"+x.id,"aria-label":"Ver a "+x.n},
      heroImg(x,{alt:"Retrato de "+x.n,big:true,sizes:"(max-width:640px) 92vw, 600px"}));
    const nav=(d,t)=>h("button",{class:"ft-nav",type:"button","aria-label":t,onclick:()=>go(d)},ico(d<0?"chevL":"chevR"));
    const pz=h("button",{class:"ft-nav ft-pause",type:"button","aria-pressed":String(FEAT_PAUSE),"aria-label":FEAT_PAUSE?"Reanudar el cambio automático":"Pausar el cambio automático",
      onclick:()=>{FEAT_PAUSE=!FEAT_PAUSE;box.classList.toggle("paused",FEAT_PAUSE);pz.setAttribute("aria-pressed",String(FEAT_PAUSE));pz.setAttribute("aria-label",FEAT_PAUSE?"Reanudar el cambio automático":"Pausar el cambio automático");pz.replaceChildren(ico(FEAT_PAUSE?"play":"pause"));}},ico(FEAT_PAUSE?"play":"pause"));
    const prog=h("i");prog.addEventListener("animationend",()=>{if(box.isConnected)go(1);});
    const oldBg=dir?box.querySelector(".ft-bg"):null;
    box.replaceChildren(bg,h("div",{class:"ft-shade","aria-hidden":"true"}),pic,
      h("div",{class:"ft-in"+(dir?" sw":"")},
        h("div",{class:"ft-top"},h("span",{class:"ft-chip"},k===0?"Héroe del día":"Top 10 · "+(k+1)+" de "+L.length),
          x.type?h("span",{class:"ft-meta"},x.type):null,
          x.cx?h("span",{class:"ft-meta ft-cx","aria-label":"Complejidad "+x.cx+" de 3"},"Complejidad ",h("span",{"aria-hidden":"true"},[1,2,3].map(i=>h("i",{class:i<=x.cx?"on":null})))):null),
        h("div",{class:"ft-name"},h("h2",{class:"ft-nm"+(x.n.length>9?" long":"")},x.n),h("span",{class:"ft-tier tc-"+r.t,title:"Tier "+r.t},r.t)),
        h("p",{class:"ft-sub"},"Tier "+r.t+" · ",h("b",null,"#"+pos+" de "+rank.length)," por winrate"),
        x.tags&&x.tags.length?h("div",{class:"ft-tags"},x.tags.slice(0,3).map(t=>h("span",null,t))):null,
        x.ab&&x.ab.length?h("div",{class:"ft-ab"},h("div",{class:"ft-cap"},"Habilidades"),h("div",{class:"ft-abrow"},x.ab.slice(0,4).map((a,i)=>
          h("a",{class:"ft-abi",href:"#h-"+x.id,title:a.n,onclick:()=>{HV_SCROLL="hab";}},h("span",{class:"ft-abimg"},a.img?h("img",{src:a.img,alt:""}):null,h("b",null,String(i+1))),h("span",null,a.n))))):null,
        h("div",{class:"ft-stats"},
          h("div",null,h("span",{class:"k"},"Winrate"),countUp(h("b",{class:"num "+(w>=.5?"up":"dn")}),w,pct)),
          h("div",null,h("span",{class:"k"},"Partidas"),countUp(h("b",{class:"num"}),r.m,fmtK)),
          r.pr!=null?h("div",null,h("span",{class:"k"},"Pick rate"),countUp(h("b",{class:"num"}),r.pr,pct)):null),
        h("div",{class:"cta"},h("a",{class:"btn primary shine",href:"#h-"+x.id+"-builds"},"Ver su build"),h("a",{class:"btn shine",href:"#h-"+x.id},"Página de "+x.n))),
      h("div",{class:"ft-arrows"},pz,nav(-1,"Héroe anterior"),nav(1,"Siguiente héroe")),
      h("div",{class:"ft-prog","aria-hidden":"true"},prog));
    // el fondo nuevo aparece encima del anterior (sin hueco ni parpadeo) y luego se quita el viejo
    if(dir){pic.classList.add("sw");bg.classList.add("sw");if(oldBg){oldBg.classList.remove("sw");oldBg.classList.add("old");box.prepend(oldBg);setTimeout(()=>oldBg.remove(),500);}}
    box.classList.remove("leaving");
    // deja lista la imagen del siguiente héroe para que el cambio no espere a la red
    const nx=L[(base+k+1)%L.length];if(nx)featPreload(nx.h);
  };
  // cambio suave: sale el actual (~0.22 s) y entra el siguiente
  let busy=false;
  const go=d=>{if(busy)return;busy=true;
    const t=L[(base+((((FEAT_OFF+d)%L.length)+L.length)%L.length))%L.length];
    featPreload(t.h).then(()=>{if(!box.isConnected){busy=false;return;}box.classList.add("leaving");
      setTimeout(()=>{FEAT_OFF+=d;draw(d);busy=false;},RMOTION.matches?0:220);});};
  // pausa sola si la pestaña no se ve o la tarjeta está fuera de pantalla
  const vis=()=>box.classList.toggle("hid",document.hidden);
  document.addEventListener("visibilitychange",vis);
  if("IntersectionObserver" in window)new IntersectionObserver(es=>es.forEach(e=>box.classList.toggle("off",!e.isIntersecting)),{threshold:.25}).observe(box);
  if(FEAT_PAUSE)box.classList.add("paused");
  draw(0);
  return box;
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
const MAPBASES=["surface","tunnels","rats"];
// artículo de la wiki que explica cada capa
const MAPWIKI={lanes:"lineas-y-soldados",weak:"campamentos",medium:"campamentos",strong:"campamentos",vault:"campamentos",midboss:"jefe-central-y-rejuvenecedor",buffs:"cajas-y-estatuas",statues:"cajas-y-estatuas",crates:"cajas-y-estatuas",tough:"cajas-y-estatuas",shops:"tienda-e-items",zip:"movilidad",tele:"movilidad",pads:"movilidad",ropes:"movilidad",snacks:"curacion"};
function viewMap(){
  const app=$("#app");app.replaceChildren();
  // enlaces desde la wiki: /mapa/?capas=zip,pads&base=tunnels
  {const q=new URLSearchParams(location.search),qc=q.get("capas"),qb=q.get("base");if(qc)st.mapOn=qc.split(",").filter(Boolean);if(qb&&MAPBASES.includes(qb))st.mapBase=qb;}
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
  // Capas: las de muchos puntos (cajas, estatuas, orbes…) van en un <canvas>; las de pocos, como botones.
  const NS="http://www.w3.org/2000/svg";
  const isDom=Lr=>!!Lr.icon||Lr.id==="midboss"||Lr.pts.length<=20;
  const on=Lr=>st.mapOn.includes(Lr.id)&&(Lr.id!=="lanes"||st.mapBase==="surface");
  const base=h("img",{class:"base",src:(BASES.find(b=>b[0]===st.mapBase)||BASES[0])[2],alt:"Mapa de Deadlock",draggable:"false"});
  const svg=document.createElementNS(NS,"svg");svg.setAttribute("class","lines");svg.setAttribute("viewBox","0 0 1000 1000");svg.setAttribute("preserveAspectRatio","none");
  const inner=h("div",{class:"mapinner"},base,svg);
  const cv=h("canvas",{class:"mapdots","aria-hidden":"true"});
  const marks=h("div",{class:"marks"});
  const tip=h("div",{class:"maptip",hidden:true,role:"status"});
  const view=h("div",{class:"mapview"},inner,cv,marks,tip);
  // un grupo por capa, en orden; se llena la primera vez que se prende
  const gSvg={},gDom={},built={};
  for(const Lr of L){if(Lr.lanes||Lr.lines){gSvg[Lr.id]=document.createElementNS(NS,"g");svg.appendChild(gSvg[Lr.id]);}
    if(isDom(Lr)&&Lr.pts.length){gDom[Lr.id]=h("div",{class:"mlayer",hidden:true});marks.append(gDom[Lr.id]);}}
  const poly=(g,p,col,w,op,round)=>{const pl=document.createElementNS(NS,"polyline");pl.setAttribute("points",p.map(q=>(q[0]*1000).toFixed(1)+","+(q[1]*1000).toFixed(1)).join(" "));
    pl.setAttribute("fill","none");pl.setAttribute("stroke",col);pl.style.strokeWidth=`calc(${w}px * var(--iz,1))`;pl.setAttribute("vector-effect","non-scaling-stroke");pl.setAttribute("opacity",op);
    if(round){pl.setAttribute("stroke-linecap","round");pl.setAttribute("stroke-linejoin","round");}g.appendChild(pl);};
  function build(Lr){built[Lr.id]=1;const c=MAPC[Lr.id]||"#fff";
    if(Lr.lanes)for(const ln of Lr.lanes)for(const [w,o] of [[18,".22"],[5,".95"]])poly(gSvg[Lr.id],ln.p,ln.c,w,o,1);
    if(Lr.lines)for(const ln of Lr.lines)poly(gSvg[Lr.id],ln.p,ln.c||c,3,".85");
    if(gDom[Lr.id]){const sh=MSHAPE[Lr.id];
      gDom[Lr.id].append(...Lr.pts.map(pt=>{
        const inside=Lr.icon?h("img",{src:"assets/"+Lr.icon+".webp",alt:""}):h("span",{class:"dot"+(sh&&sh[0]==="round"?" round":"")+(sh&&sh[0]==="dia"?" dia":""),style:sh?`--s:${sh[1]}px`:null});
        return h("button",{class:"mk"+(Lr.id==="midboss"?" boss":""),style:`left:${pt[0]*100}%;top:${pt[1]*100}%;--mc:${c}`,"aria-label":Lr.n,onclick:e=>{e.stopPropagation();showTip(Lr,pt);},onmouseenter:()=>showTip(Lr,pt)},inside);}));}}
  // zoom y arrastre con transform (no mueve el layout); (tx,ty) en px de pantalla
  let W=0,tx=0,ty=0,raf=0,tipAt=null,tipCv=false;mapZ=1;
  const ZMAX=5;
  const clamp=()=>{tx=Math.min(0,Math.max(W-W*mapZ,tx));ty=Math.min(0,Math.max(W-W*mapZ,ty));};
  function apply(){clamp();const t=`translate(${tx}px,${ty}px) scale(${mapZ})`;inner.style.transform=t;marks.style.transform=t;
    marks.style.setProperty("--iz",String(1/mapZ));inner.style.setProperty("--iz",String(1/mapZ));view.classList.toggle("zoomed",mapZ>1);placeTip();paint();}
  const sched=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;apply();});};
  const zoomAt=(nz,cx,cy)=>{nz=Math.max(1,Math.min(ZMAX,nz));const k=nz/mapZ;tx=cx-(cx-tx)*k;ty=cy-(cy-ty)*k;mapZ=nz;apply();};
  function paint(){
    if(!W)return;const dpr=Math.min(2,window.devicePixelRatio||1),px=Math.round(W*dpr);
    if(cv.width!==px){cv.width=px;cv.height=px;}
    const c=cv.getContext("2d");c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,W);const S=W*mapZ;
    for(const Lr of L){if(!on(Lr))continue;const col=MAPC[Lr.id]||"#fff";
      if(Lr.links){c.strokeStyle=col;c.fillStyle=col;c.lineWidth=1.5;
        for(const [a,b] of Lr.links){const x1=tx+a[0]*S,y1=ty+a[1]*S,x2=tx+b[0]*S,y2=ty+b[1]*S,an=Math.atan2(y2-y1,x2-x1);
          c.setLineDash([6,5]);c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([]);
          c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-9*Math.cos(an-.45),y2-9*Math.sin(an-.45));c.lineTo(x2-9*Math.cos(an+.45),y2-9*Math.sin(an+.45));c.closePath();c.fill();}}
      if(isDom(Lr)||!Lr.pts.length)continue;
      const sh=MSHAPE[Lr.id]||["sq",6],s=sh[1],r=s/2;c.fillStyle=col;c.strokeStyle="rgba(0,0,0,.7)";c.lineWidth=1;c.beginPath();
      for(const p of Lr.pts){const x=tx+p[0]*S,y=ty+p[1]*S;if(x<-s||y<-s||x>W+s||y>W+s)continue;
        if(sh[0]==="round"){c.moveTo(x+r,y);c.arc(x,y,r,0,6.2832);}
        else if(sh[0]==="dia"){const d=s*.7071;c.moveTo(x,y-d);c.lineTo(x+d,y);c.lineTo(x,y+d);c.lineTo(x-d,y);c.closePath();}
        else c.rect(x-r,y-r,s,s);}
      c.fill();c.stroke();}
  }
  // toque o ratón sobre el canvas: el punto más cercano a menos de 14 px
  function hit(e){const rc=view.getBoundingClientRect(),mx=e.clientX-rc.left,my=e.clientY-rc.top,S=W*mapZ;let best=null,bd=196;
    for(const Lr of L){if(!on(Lr)||isDom(Lr))continue;for(const p of Lr.pts){const dx=tx+p[0]*S-mx,dy=ty+p[1]*S-my,d=dx*dx+dy*dy;if(d<bd){bd=d;best=[Lr,p];}}}
    return best;}
  function placeTip(){if(!tipAt||tip.hidden)return;const S=W*mapZ,x=tx+tipAt[0]*S,y=ty+tipAt[1]*S;
    if(x<0||y<0||x>W||y>W){tip.hidden=true;return;}
    tip.style.left=x+"px";tip.style.top=y+"px";tip.style.transform=y<W*.25?"translate(-50%,16px)":"translate(-50%,calc(-100% - 14px))";
    // que no se salga por los lados
    tip.style.marginLeft="0px";const vr=view.getBoundingClientRect();if(tip.getBoundingClientRect().top<vr.top+4)tip.style.transform="translate(-50%,16px)";const tr=tip.getBoundingClientRect();
    if(tr.left<vr.left+4)tip.style.marginLeft=(vr.left+4-tr.left)+"px";else if(tr.right>vr.right-4)tip.style.marginLeft=(vr.right-4-tr.right)+"px";}
  function showTip(Lr,pt,fromCv){const t=timing(Lr);tip.replaceChildren(h("b",null,Lr.n),h("div",{class:"tm"},t.a+(t.b?" · "+t.b:"")),h("p",null,Lr.d),MAPWIKI[Lr.id]?h("a",{class:"tipwk",href:"/wiki/"+MAPWIKI[Lr.id]+"/"},"Leer en la wiki →"):null);
    tipAt=pt;tipCv=!!fromCv;tip.hidden=false;placeTip();}
  const hideTip=()=>{tip.hidden=true;tipAt=null;};
  // gestos: un dedo arrastra (con zoom), dos dedos pellizcan
  const ptrs=new Map();let g=null,moved=false;
  const gest=()=>{const p=[...ptrs.values()];if(!p.length)return null;
    if(p.length===1)return {n:1,x:p[0].x,y:p[0].y,tx,ty};
    const rc=view.getBoundingClientRect(),[a,b]=p;return {n:2,d:Math.hypot(a.x-b.x,a.y-b.y)||1,cx:(a.x+b.x)/2-rc.left,cy:(a.y+b.y)/2-rc.top,z:mapZ,tx,ty};};
  view.addEventListener("pointerdown",e=>{if(e.button>0)return;if(!ptrs.size)moved=false;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});g=gest();});
  view.addEventListener("pointermove",e=>{
    if(!ptrs.has(e.pointerId)){if(e.pointerType==="mouse"&&!e.target.closest(".mk,.maptip")){const b=hit(e);view.style.cursor=b?"pointer":"";if(b)showTip(b[0],b[1],1);else if(tipCv)hideTip();}return;}
    ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(g.n===1){const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(mapZ===1||(!moved&&Math.hypot(dx,dy)<6))return;
      if(!moved){moved=true;try{view.setPointerCapture(e.pointerId);}catch(_){}view.classList.add("moving");}
      tx=g.tx+dx;ty=g.ty+dy;sched();}
    else{const [a,b]=[...ptrs.values()],rc=view.getBoundingClientRect(),nz=Math.max(1,Math.min(ZMAX,g.z*Math.hypot(a.x-b.x,a.y-b.y)/g.d));
      const cx=(a.x+b.x)/2-rc.left,cy=(a.y+b.y)/2-rc.top;moved=true;view.classList.add("moving");
      tx=cx-(g.cx-g.tx)*nz/g.z;ty=cy-(g.cy-g.ty)*nz/g.z;mapZ=nz;sched();}
  });
  const up=e=>{ptrs.delete(e.pointerId);g=gest();if(!ptrs.size)view.classList.remove("moving");};
  view.addEventListener("pointerup",up);view.addEventListener("pointercancel",up);
  view.addEventListener("click",e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false;}},true);
  view.addEventListener("click",e=>{if(e.target.closest(".mk,.maptip"))return;const b=hit(e);if(b)showTip(b[0],b[1],1);else hideTip();});
  view.addEventListener("dblclick",e=>{const rc=view.getBoundingClientRect();zoomAt(mapZ*2,e.clientX-rc.left,e.clientY-rc.top);});
  view.addEventListener("wheel",e=>{const rc=view.getBoundingClientRect();
    if(e.ctrlKey){e.preventDefault();zoomAt(mapZ*Math.exp(-e.deltaY/200),e.clientX-rc.left,e.clientY-rc.top);return;}
    if(mapZ===1)return;const ox=tx,oy=ty;tx-=e.deltaX;ty-=e.deltaY;clamp();if(tx!==ox||ty!==oy){e.preventDefault();sched();}},{passive:false});
  new ResizeObserver(()=>{const nw=view.clientWidth;if(!nw||nw===W)return;if(W){tx*=nw/W;ty*=nw/W;}W=nw;apply();}).observe(view);
  const ctl=h("div",{class:"mapctl"},h("button",{"aria-label":"Acercar",title:"Acercar (también con dos dedos o doble toque)",onclick:()=>zoomAt(mapZ*1.5,W/2,W/2)},"+"),h("button",{"aria-label":"Alejar",onclick:()=>zoomAt(mapZ/1.5,W/2,W/2)},"−"),h("button",{"aria-label":"Restablecer zoom",onclick:()=>{mapZ=1;tx=ty=0;apply();}},"⟲"));
  const box=h("div",{class:"mapbox frame"},view,ctl);
  // prender/apagar capas: solo muestra u oculta su grupo (no rehace todo)
  function draw(){hideTip();
    for(const Lr of L){const vis=on(Lr);if(vis&&!built[Lr.id])build(Lr);
      if(gSvg[Lr.id])gSvg[Lr.id].style.display=vis?"":"none";if(gDom[Lr.id])gDom[Lr.id].hidden=!vis;}
    paint();}
  // layers panel
  const groups=[...new Set(L.map(x=>x.g))];
  const panel=h("aside",{class:"layers","aria-label":"Capas del mapa"},
    h("div",{class:"lgrp"},h("div",{class:"gh"},"Vista del mapa"),h("div",{class:"seg",role:"group","aria-label":"Vista del mapa"},BASES.map(([k,t,src,sh])=>h("button",{title:t,"aria-label":t,"aria-pressed":String(st.mapBase===k),onclick:e=>{st.mapBase=k;save();base.src=src;draw();e.currentTarget.parentNode.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));}},sh)))),
    h("div",{class:"lgrp mpre"},h("div",{class:"gh"},"Vistas rápidas"),h("div",{class:"seg",role:"group","aria-label":"Vistas rápidas"},
      [["Movilidad",["lanes","zip","tele","pads","ropes"]],["Curación",["lanes","snacks"]],["Farmeo",["lanes","weak","medium","strong","vault","midboss","statues"]],["Todo",L.map(x=>x.id)]].map(([t,ids])=>
        h("button",{title:"Ver solo: "+t,onclick:()=>{st.mapOn=ids.slice();save();draw();panel.querySelectorAll("input[data-l]").forEach(inp=>inp.checked=st.mapOn.includes(inp.dataset.l));}},t)))),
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
  const arrow=()=>h("span",{class:"aarrow","aria-hidden":"true"},ico("chevR"));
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
