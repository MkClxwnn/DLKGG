"use strict";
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
    h("span",{class:"num"},countUp(h("b",{style:"color:var(--win)"}),w,v=>fmtN(v)+" V")," · ",countUp(h("b",{style:"color:var(--loss)"}),l,v=>fmtN(v)+" D")," · ",countUp(h("span"),wr(w,l),pct)),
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
