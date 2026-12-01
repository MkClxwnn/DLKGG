"use strict";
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
      (Lr.lines||[]).forEach(ln=>{const pl=document.createElementNS(NS,"polyline");pl.setAttribute("points",ln.p.map(p=>(p[0]*1000).toFixed(1)+","+(p[1]*1000).toFixed(1)).join(" "));pl.setAttribute("fill","none");pl.setAttribute("stroke",ln.c||c);pl.setAttribute("stroke-width","3");pl.setAttribute("vector-effect","non-scaling-stroke");svg.appendChild(pl);});
      (Lr.links||[]).forEach(([a,b])=>{const ln=document.createElementNS(NS,"line");ln.setAttribute("x1",a[0]*1000);ln.setAttribute("y1",a[1]*1000);ln.setAttribute("x2",b[0]*1000);ln.setAttribute("y2",b[1]*1000);ln.setAttribute("stroke",c);ln.setAttribute("stroke-width","1.5");ln.setAttribute("stroke-dasharray","5 4");ln.setAttribute("vector-effect","non-scaling-stroke");svg.appendChild(ln);});
      for(const pt of Lr.pts)marks.append(h("span",{class:"mk"+(id==="midboss"?" boss":""),style:`left:${pt[0]*100}%;top:${pt[1]*100}%;--mc:${c}`,title:Lr.n},
        Lr.icon?h("img",{src:"assets/"+Lr.icon+".webp",alt:""}):h("span",{class:"dot"+(sh&&sh[0]==="round"?" round":"")+(sh&&sh[0]==="dia"?" dia":""),style:sh?`--s:${sh[1]}px`:null})));
    }
    const inner=h("div",{class:"mapinner"},h("img",{class:"base",src:MAPBASE[o.base||"surface"],alt:"Mapa de Deadlock: "+(o.cap||""),loading:"lazy"}),svg,marks);
    fig.replaceChildren(h("a",{class:"wk-maplink",href:"/mapa/?capas="+o.layers.join(",")+(o.base&&o.base!=="surface"?"&base="+o.base:""),"aria-label":"Abrir en el mapa: "+(o.cap||""),onclick:()=>{st.mapOn=o.layers.slice();st.mapBase=o.base||"surface";save();}},inner,h("span",{class:"wk-mapgo"},"Abrir en el mapa →")),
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
