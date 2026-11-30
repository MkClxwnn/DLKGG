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
function shareSheet(title,text){
  const ta=h("textarea",{class:"sharetxt",readonly:true,rows:4});ta.value=text;
  openSheet("Compartir",h("div",null,
    h("p",{class:"sec-p",style:"margin:0 0 10px"},title),ta,
    h("div",{class:"cta",style:"margin-top:12px"},
      h("button",{class:"btn primary",onclick:()=>copyText(text,"Texto copiado. Pégalo en Discord o WhatsApp")},"Copiar texto"),
      h("a",{class:"btn",href:"https://wa.me/?text="+encodeURIComponent(text),target:"_blank",rel:"noopener"},"Enviar por WhatsApp")),
    h("p",{class:"note",style:"margin-top:12px"},"En la versión publicada con dominio propio, este botón copiará un link directo que en Discord y WhatsApp se ve con imagen y resumen.")));
}
function shareBtn(title,getText){return h("button",{class:"btn sm",onclick:()=>shareSheet(title,getText())},"Compartir");}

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
  const s0=it.sec[0]||{s:[],d:""};
  itip.className="itip "+it.slot;
  const dd=(it.sec.find(z=>z.d)||{}).d||"";
  itip.replaceChildren(...[h("div",{class:"tt-h"},icon(it),h("div",null,h("b",null,it.n),h("div",{class:"tt-s"},SLOT[it.slot]+" · Nivel "+it.tier+" · "+costTxt(it)+(it.act?" · Activo":"")))),
    s0.s.length?h("ul",null,s0.s.slice(0,5).map(x=>h("li",null,x))):null,
    dd?h("p",null,rich(dd.length>190?dd.slice(0,190)+"…":dd)):null,
    it.m?h("div",{class:"tt-f"},"Winrate general ",wrSpan(it.w,it.l)," · clic para ver todo"):h("div",{class:"tt-f"},"Clic para ver todo")].filter(Boolean));
  itip.querySelectorAll("[data-item]").forEach(z=>z.removeAttribute("data-item"));
  itip.hidden=false;tipT=performance.now();
  const r=t.getBoundingClientRect(),w=itip.offsetWidth,hh=itip.offsetHeight;
  let x=r.left+r.width/2-w/2;x=Math.max(8,Math.min(innerWidth-w-8,x));
  let y=r.top-hh-10;if(y<70)y=r.bottom+10;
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
    h("p",{class:"note"},"Se arma sola con las partidas del parche actual. En la versión final cada héroe sumará una guía escrita por jugadores: combos, consejos de línea y errores comunes."));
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
    h("p",{class:"sec-p"},"Lo que Valve cambió de "+x.n+" en sus últimas actualizaciones. Se muestran tal como salen en las notas oficiales, en inglés; en la versión final se traducen."),
    h("div",{class:"pnotes"},x.pn.map(p=>h("div",{class:"card"},h("div",{class:"pn-h"},h("b",null,p.n),h("span",{class:"when"},date(p.d)),p.u?h("a",{href:p.u,target:"_blank",rel:"noopener"},"Notas completas"):null),
      h("ul",{lang:"en"},p.l.map(t=>h("li",null,t)))))));
}
function buildActions(x,b){
  const fav=favBtn(st.fav.b.some(z=>z.id===b.id),()=>toggleFavB(x,b),"Guardar la build "+b.n+" en favoritos");
  return h("div",{class:"bact"},fav,
    h("button",{class:"btn sm",onclick:()=>{planFromBuild(x,b);location.hash="crear";}},"Editar en el creador"),
    shareBtn("Comparte esta build con tus amigos.",()=>"Build “"+b.n+"” de "+x.n+" en DLK.GG · "+pct(wr(b.w,b.l))+" de victorias en "+fmtK(b.m)+" partidas · ID en el juego: "+b.id));
}

/* ---------- MATCH PAGE ---------- */
const MDC={};
function loadMatch(id){if(!MDC[id]){MDC[id]=fetch("match/"+id+".json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();});MDC[id].catch(()=>{delete MDC[id];});}return MDC[id];}
function viewMatch(id,hid){
  const app=$("#app");app.replaceChildren(h("div",{class:"loading"},"Cargando la partida…"));
  const back=hid&&HMAP.get(hid)?h("a",{class:"back",href:"#h-"+hid},"← Volver a "+HMAP.get(hid).n):h("a",{class:"back",href:"#inicio"},"← Inicio");
  loadMatch(id).then(m=>{if(!location.hash.startsWith("#m-"+id))return;renderMatch(m,hid,back);window.scrollTo(0,0);})
    .catch(e=>app.replaceChildren(back,h("div",{class:"empty"},"Esta partida no está en la vista previa ("+e.message+"). Con servidor propio se cargaría cualquier partida al momento.")));
}
function renderMatch(m,hid,back){
  const app=$("#app");app.replaceChildren(back);
  const T=[0,1].map(t=>m.p.filter(p=>p.tm===t));
  const me=m.p.find(p=>p.h===hid);
  const ranked=m.mo===4;
  const tot=T.map(L=>({k:L.reduce((s,p)=>s+p.k,0),nw:L.reduce((s,p)=>s+p.nw,0)}));
  app.append(h("div",{class:"intro"},
    h("div",null,h("h2",{"data-eyebrow":(ranked?"Ranked":"Normal")+" · "+dtm(m.t)},"Partida "+m.id),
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
      h("td",null,x?h("span",{class:"hname"},heroAv(x,true),h("span",null,h("b",null,x.n),h("small",{class:"pname"},p.n||"Jugador anónimo"))):"Héroe "+p.h),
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
    h("div",null,h("h2",{"data-eyebrow":"Herramienta"},"Crear build"),h("p",null,"Arma tu propia build: elige un héroe, toca los items de la tienda para agregarlos a la etapa que quieras y mira cuánto cuesta y qué tan bien les va a esos items con tu héroe.")),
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
      h("button",{class:"btn",onclick:()=>shareSheet("Pásale este código a alguien: lo pega en “Importar” y le aparece tu build.",(P.name?P.name+" · ":"")+x.n+" · DLK.GG\n"+planCode(P))},"Compartir código"),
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
  app.append(h("div",{class:"intro"},h("div",null,h("h2",{"data-eyebrow":"Tu colección"},"Favoritos"),h("p",null,"Tus héroes y builds guardados, y las builds que armaste en el creador. Se guardan en este navegador; con cuentas de usuario se sincronizarían entre tu celular y tu computadora."))));
  const fh=st.fav.h.map(id=>HMAP.get(id)).filter(Boolean);
  app.append(h("h3",{class:"sec-h"},"Héroes"));
  app.append(fh.length?h("div",{class:"favgrid"},fh.map(x=>h("a",{class:"hl-card",href:"#h-"+x.id,style:x.col?`--hc:${x.col}`:null},h("span",{class:"tpic"},x.img?h("img",{src:x.img,alt:""}):null),h("span",null,h("span",{class:"nm",style:"display:block"},x.n),h("span",{class:"sm num"},"Winrate ",wrSpan(x.w,x.l)))))):
    h("div",{class:"empty"},"Todavía no tienes héroes favoritos. Entra a un héroe y toca ★ Favorito."));
  app.append(h("h3",{class:"sec-h"},"Builds de la comunidad"));
  app.append(st.fav.b.length?h("div",{class:"mybl"},st.fav.b.map(b=>{const y=HMAP.get(b.h);if(!y)return null;return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · ID "+b.id)),h("a",{class:"btn sm",href:"#h-"+b.h},"Ver héroe"));})):
    h("div",{class:"empty"},"Abre una build en la página de un héroe y toca ★ Favorito."));
  app.append(h("h3",{class:"sec-h"},"Mis builds"));
  app.append(st.myb.length?h("div",{class:"mybl"},st.myb.map(b=>{const y=HMAP.get(b.h);if(!y)return null;return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · "+b.it.length+" items")),
    h("button",{class:"btn sm",onclick:()=>{st.plan={h:b.h,it:b.it.slice(),stage:"1",name:b.n};save();location.hash="crear";}},"Abrir"));})):
    h("div",{class:"empty"},"Arma una en ",h("a",{href:"#crear",style:"color:var(--accent)"},"Crear build"),"."));
  window.scrollTo(0,0);
}

/* ---------- PRIVACY ---------- */
function viewPrivacy(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},h("div",null,h("h2",{"data-eyebrow":"Borrador para la versión pública"},"Privacidad y aviso legal"),h("p",null,"Cómo usa DLK.GG los datos de los jugadores y cómo pedir que tu perfil no aparezca."))));
  const S=[["Qué mostramos","Nombres públicos de Steam, rango, héroes jugados, estadísticas y builds de partidas que el propio juego hace públicas. No mostramos correos, ubicación ni nada que no sea visible dentro del juego."],
    ["De dónde salen los datos","De deadlock-api.com, un proyecto de la comunidad que recopila partidas públicas de Deadlock. DLK.GG no tiene acceso a tu cuenta ni a tu Steam."],
    ["Qué se guarda en tu navegador","Tus favoritos, tus builds y tus filtros se guardan solo en tu navegador. No usamos cookies de publicidad ni rastreadores."],
    ["Cómo dejar de aparecer","En la versión pública habrá un formulario para pedir que tu perfil no salga en el Tracker ni en Ranked. Se verifica con tu cuenta de Steam para que nadie lo pida por ti, y se atiende en menos de 7 días."],
    ["Aviso legal","DLK.GG es un sitio de fans, gratuito y sin fines oficiales. Deadlock, sus héroes, items e imágenes son propiedad de Valve Corporation. DLK.GG no está afiliado, patrocinado ni respaldado por Valve."]];
  app.append(h("div",{class:"privgrid"},S.map(([t,d])=>h("div",{class:"card"},h("h3",null,t),h("p",null,d)))));
  app.append(h("p",{class:"note"},"Este texto es un borrador para la versión pública. Antes de publicarla conviene que lo revise alguien con conocimientos legales."));
  window.scrollTo(0,0);
}

/* ---------- HOME additions ---------- */
function homeNew(){
  const tierTop=TIER.all&&TIER.all.rows.find(r=>HMAP.has(r.h));const th=tierTop?tierTop.h:HEROES[0].id;
  const dm=META.demo;
  const N=[
    ["Partida completa",dm?"#m-"+dm.m+"-"+dm.h:"#heroes","Marcador de los 12 jugadores, almas por minuto y dónde murió cada quien.","01"],
    ["Counters y sinergias","#h-"+th,"Contra quién gana o pierde cada héroe, con quién combina y sus duelos de línea.","02"],
    ["Crear build","#crear","Arma tu build, mira su costo y su winrate, guárdala y compártela con un código.","03"],
    ["Tier list por rango","#tier","Elige tu rango y mira qué héroes rinden mejor ahí, con su tendencia de 14 semanas.","04"],
    ["Guía rápida","#h-"+th,"Cada héroe trae una guía en español armada con datos: qué comprar, qué subir y a quién evitar.","05"],
    ["Favoritos","#favoritos","Guarda tus héroes y builds con ★ para tenerlos siempre a la mano.","06"]];
  return h("section",{class:"home-sec"},h("h2",null,"Nuevo en esta versión"),
    h("div",{class:"newgrid"},N.map(([t,href,d,n])=>h("a",{class:"newc",href},h("span",{class:"nn num"},n),h("span",null,h("b",null,t),h("span",{class:"nd"},d))))),
    h("p",{class:"note"},"Vista previa: los datos son una foto del "+date(META.gen)+". Con servidor propio se actualizarían solos cada hora y el Tracker buscaría a cualquier jugador al momento."));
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

/* ---------- Tracker: Steam link ---------- */
function steamBox(){
  const inp=h("input",{type:"text",class:"tin",placeholder:"Pega tu link de perfil de Steam o tu ID (ej. steamcommunity.com/profiles/7656…)","aria-label":"Link de Steam o ID"});
  const msg=h("p",{class:"note",role:"status",style:"margin:6px 0 0"});
  const go=()=>{const v=inp.value.trim();let id=null;
    const m=v.match(/(\d{17})/);if(m)id=Number(BigInt(m[1])-76561197960265728n);else if(/^\d{3,10}$/.test(v))id=+v;
    if(id==null){msg.textContent=/\/id\//.test(v)?"Los links con nombre personalizado (/id/…) necesitan el servidor para convertirse en ID. Usa el link con números (/profiles/…) o tu ID de amigo.":"No reconocí ese link. Pega el link de tu perfil de Steam o tu ID de amigo.";return;}
    const p=TIDX&&TIDX.find(z=>z.i===id);
    if(p){st.tp=p.i;st.tq="";save();viewTracker();setTimeout(()=>{const pf=$("#tprof");if(pf)pf.scrollIntoView({behavior:"smooth",block:"start"});},300);}
    else msg.textContent="La cuenta "+id+" no está en esta vista previa (solo trae a los 1,332 mejores). Con servidor propio se buscaría en vivo en ese momento.";};
  inp.addEventListener("keydown",e=>{if(e.key==="Enter")go();});
  return h("div",{class:"card steambox"},h("div",{class:"cap2"},"¿Eres tú? Búscate con tu Steam"),h("div",{class:"impr"},inp,h("button",{class:"btn sm primary",onclick:go},"Buscar")),msg);
}

/* ---------- mobile "more" sheet ---------- */
function moreSheet(){
  const L=[["#items","Items"],["#ranked","Ranked"],["#mapa","Mapa"],["#favoritos","Favoritos"],["#privacidad","Privacidad"]];
  openSheet("Más secciones",h("div",{class:"morel"},L.map(([href,t])=>h("a",{href,onclick:closeSheet},t))));
}
