"use strict";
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
/* estado vacío o de error con una acción sugerida */
function emptyBox(msg,act,label){return h("div",{class:"empty"},h("p",null,msg),act?h("button",{class:"btn sm",type:"button",onclick:act},label||"Intentar de nuevo"):null);}
function shareBtn(title,getText,url){return h("button",{class:"btn sm sharebtn",onclick:()=>shareSheet(title,getText(),url)},"Compartir");}

/* ---------- favorites ---------- */
if(!st.fav||typeof st.fav!=="object"||!Array.isArray(st.fav.h))st.fav={h:[],b:[]};
if(!Array.isArray(st.fav.b))st.fav.b=[];
if(!Array.isArray(st.myb))st.myb=[];
function favBtn(on,toggle,label){const b=h("button",{class:"favb","aria-pressed":String(on),"aria-label":label,title:label,onclick:e=>{e.stopPropagation();e.preventDefault();const v=toggle();b.setAttribute("aria-pressed",String(v));toast(v?"Guardado en tus favoritos":"Quitado de tus favoritos");}},ico("star"),h("span",{class:"fl"},on?"En favoritos":"Favorito"));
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
  const sy=synergies(x);if(sy.best.length&&sy.best[0].d>0)pts.push(["Mejor compañero",[heroLink(sy.best[0].id)," (ganan juntos el "+pct(sy.best[0].r)+", "+sgn(sy.best[0].d)+" por encima de lo esperado)."]]);
  if(x.rk&&META.br){const rs=x.rk.map(([w,l])=>wr(w,l));const bi=rs.indexOf(Math.max(...rs));pts.push(["Donde mejor rinde",["En "+META.br[bi][1]+" ("+pct(rs[bi])+")."]]);}
  if(!pts.length)return null;
  return h("section",{class:"guide"},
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
// sinergia: cuánto ganan juntos por encima de lo esperado por el winrate de cada uno (modelo aditivo)
function synergies(x){const hw=wr(x.w,x.l);
  const rows=(x.sy||[]).filter(r=>r[2]>=1500&&HMAP.has(r[0])).map(r=>{const p=HMAP.get(r[0]);const exp=Math.min(.95,Math.max(.05,hw+wr(p.w,p.l)-.5));
    const a=adjWR(r[1],r[2],exp,1500);return {id:r[0],w:r[1],m:r[2],r:r[1]/r[2],exp,d:a-exp,x:r};});
  rows.sort((a,b)=>b.d-a.d);return {best:rows.slice(0,5),worst:rows.slice(-5).reverse(),all:rows};}
function muList(L,hw,title,cls){
  return h("div",{class:"mul "+cls},h("div",{class:"cap2"},title),
    L.length?h("ol",null,L.map(r=>h("li",null,heroLink(r.id),h("span",{class:"mu-v"},wrSpan(r.w,r.m-r.w),h("small",{class:"num",title:r.exp!=null?"Esperado juntos: "+pct(r.exp):null},sgn(r.d!=null?r.d:r.r-hw))),h("span",{class:"mu-m num when"},fmtK(r.m))))):h("div",{class:"when"},"Sin datos suficientes."));
}
function matchupSection(x){
  const hw=wr(x.w,x.l);const co=matchups(x.co,hw),sy=synergies(x);
  if(!co.all.length&&!sy.all.length)return null;
  return h("section",null,h("h3",{class:"sec-h"},"Counters y sinergias"),
    h("p",{class:"sec-p"},"Winrate de "+x.n+" según quién juega en el otro equipo y en el suyo, desde el parche actual. En rivales, los puntos comparan contra su winrate general ("+pct(hw)+"). En compañeros miden la sinergia: cuánto ganan juntos por encima de lo esperado por el winrate de cada uno, así un héroe fuerte no sale arriba solo por ser fuerte."),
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
    shareBtn("Comparte esta build con tus amigos.",()=>"Build “"+b.n+"” de "+x.n+" en DLK.GG"+(b.m?" · "+pct(wr(b.w,b.l))+" de victorias en "+fmtK(b.m)+" partidas":"")+" · ID en el juego: "+b.id));
}

/* ---------- buscador global (Ctrl+K, "/" o la lupa del encabezado) ---------- */
const GS_SEC=[["inicio","Inicio","Héroe del día y lo más fuerte del parche"],["heroes","Héroes","Todos los héroes"],["builds","Builds","Comunidad, pros y las tuyas"],["tier","Tier List","Del mejor al peor héroe"],
  ["tracker","Tracker","Perfil y partidas de cualquier jugador"],["crear","Crear build","Arma tu build paso a paso"],["items","Items","Toda la tienda, por categoría"],["ranked","Ranked","Tablas de las 5 regiones"],
  ["mapa","Mapa","Campamentos, jefes y tiempos"],["wiki","Wiki","Mecánicas y guías del juego"],["draft","Draft","Arma tu equipo y mide la ventaja"],["favoritos","Favoritos","Tus héroes y builds guardados"]];
let GS_WIKI=null;
// prioridad: nombre que empieza igual > palabra que empieza igual > lo contiene > solo coincide en etiquetas
function gsIdx(n,t){n=norm(n);if(n.startsWith(t))return 0;if(n.split(/\s+/).some(w=>w.startsWith(t)))return 1;return n.includes(t)?2:3;}
const GS_ICO={inicio:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',heroes:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',tier:'<path d="M4 6h16M4 12h11M4 18h6"/>',
  tracker:'<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>',crear:'<path d="M12 3l9 9-9 9-9-9z"/><path d="M12 8v8M8 12h8"/>'};
function gsOpen(){
  if($("#gsbox"))return;const prev=document.activeElement;
  if(!GS_WIKI&&typeof loadWiki==="function")loadWiki().then(W=>{GS_WIKI=W.arts;if(box.isConnected)draw();}).catch(()=>{});
  const q=h("input",{type:"search",class:"gs-q",placeholder:"Busca héroes, items, secciones o un ID de Steam…","aria-label":"Buscar en todo el sitio",autocomplete:"off",role:"combobox","aria-expanded":"true","aria-controls":"gs-list"});
  const list=h("div",{class:"gs-list",id:"gs-list",role:"listbox"});let items=[],sel=0;
  const close=()=>{box.remove();document.documentElement.classList.remove("gs-lock");if(prev&&prev.focus)prev.focus();};
  const go=r=>{close();go2(r);};
  const row=(r,ic,t,sub,tag)=>({r,el:h("a",{class:"gs-it",href:"#"+r,role:"option",onclick:e=>{e.preventDefault();go(r);}},ic,h("span",{class:"gs-tx"},h("b",null,t),sub?h("small",null,sub):null),tag?h("span",{class:"gs-tag"},tag):null)});
  const heroRow=x=>{const t=(TIER.all&&TIER.all.rows.find(z=>z.h===x.id)||{}).t;return row("h-"+x.id,heroAv(x,true),x.n,[x.type,t?"Tier "+t:null,pct(wr(x.w,x.l))+" WR"].filter(Boolean).join(" · "),"Héroe");};
  const secIco=k=>{if(NAVI[k])return navIco(k);const v=document.createElementNS("http://www.w3.org/2000/svg","svg");v.setAttribute("viewBox","0 0 24 24");v.setAttribute("aria-hidden","true");v.innerHTML=GS_ICO[k]||ICO.chevR;return v;};
  function draw(){
    const t=norm(q.value.trim());const G=[];
    if(/^\d{5,12}$/.test(q.value.trim()))G.push(["Jugador",[row("p-"+q.value.trim(),ico("search"),"Ver el perfil "+q.value.trim(),"Abrir en el Tracker","Tracker")]]);
    if(!t){G.push(["Héroes populares",HEROES.slice().sort((a,b)=>b.m-a.m).slice(0,5).map(heroRow)]);
      G.push(["Secciones",GS_SEC.map(([k,n,d])=>row(k,secIco(k),n,k==="heroes"?"Los "+HEROES.length+" héroes":d))]);}
    else{
      const H=HEROES.filter(x=>x._n.includes(t)).sort((a,b)=>gsIdx(a.n,t)-gsIdx(b.n,t)||b.m-a.m).slice(0,6).map(heroRow);
      const I=[...ITEMS.values()].filter(i=>norm(i.n).includes(t)).sort((a,b)=>gsIdx(a.n,t)-gsIdx(b.n,t)||(b.m||0)-(a.m||0)).slice(0,6)
        .map(i=>row("i-"+i.id,icon(i),i.n,SLOT[i.slot]+" · nivel "+i.tier+" · "+fmtN(i.cost)+" almas","Item"));
      const S=GS_SEC.filter(([k,n,d])=>norm(n+" "+d).includes(t)).map(([k,n,d])=>row(k,secIco(k),n,d,"Sección"));
      const W=(GS_WIKI||[]).filter(a=>norm(a.t+" "+a.d).includes(t)).slice(0,4).map(a=>row("w-"+a.s,secIco("wiki"),a.t,a.d,"Wiki"));
      if(H.length)G.push(["Héroes",H]);if(I.length)G.push(["Items",I]);if(S.length)G.push(["Secciones",S]);if(W.length)G.push(["Wiki",W]);}
    items=G.flatMap(g=>g[1]);sel=0;
    list.replaceChildren(...(items.length?G.map(([n,L])=>h("div",{class:"gs-g"},h("div",{class:"gs-gh"},n),L.map(z=>z.el))):[emptyBox("No encontré nada con “"+q.value.trim()+"”. Prueba con otra palabra.")]));
    mark();}
  function mark(){items.forEach((z,i)=>{z.el.classList.toggle("on",i===sel);z.el.setAttribute("aria-selected",String(i===sel));});const c=items[sel];if(c)c.el.scrollIntoView({block:"nearest"});}
  q.addEventListener("input",draw);
  q.addEventListener("keydown",e=>{
    if(e.key==="ArrowDown"){e.preventDefault();if(items.length){sel=(sel+1)%items.length;mark();}}
    else if(e.key==="ArrowUp"){e.preventDefault();if(items.length){sel=(sel-1+items.length)%items.length;mark();}}
    else if(e.key==="Enter"){e.preventDefault();const c=items[sel];if(c)go(c.r);}
    else if(e.key==="Escape"){e.preventDefault();close();}});
  const box=h("div",{id:"gsbox",class:"gs-ov",onclick:e=>{if(e.target===box)close();}},
    h("div",{class:"gs-panel",role:"dialog","aria-modal":"true","aria-label":"Buscar en DLK.GG"},
      h("div",{class:"gs-top"},ico("search"),q,h("button",{class:"gs-x",type:"button","aria-label":"Cerrar",onclick:close},h("kbd",null,"Esc"))),list,
      h("div",{class:"gs-foot"},h("span",null,h("kbd",null,"↑"),h("kbd",null,"↓")," moverte"),h("span",null,h("kbd",null,"Enter")," abrir"),h("span",null,h("kbd",null,"Esc")," cerrar"))));
  document.body.append(box);document.documentElement.classList.add("gs-lock");draw();q.focus();
}
document.addEventListener("keydown",e=>{
  const tg=e.target,typing=tg&&(tg.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName));
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();if($("#gsbox"))return;gsOpen();}
  else if(e.key==="/"&&!typing&&!$("#gsbox")&&!$("#sheet")){e.preventDefault();gsOpen();}
});
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest(".gs-open")){e.preventDefault();if(DATA)gsOpen();}});
