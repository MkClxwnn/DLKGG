"use strict";
/* DLK.GG · Overlay para OBS (fuente de navegador). Página ligera: no carga el sitio completo.
   Datos en vivo de api.deadlock-api.com. Parámetros en la URL:
   id (cuenta, SteamID3) · tipo=todo|rango|hoy|partidas|heroe · estilo=deco|minimal|compacto
   tam=s|m|l · n=3..8 (partidas) · periodo=hoy|sesion · nombre=0|1 · alinear=izq|der */
(function(){
const API="https://api.deadlock-api.com/v1";
const Q=new URLSearchParams(location.search);
const pick=(k,ok,d)=>{const v=(Q.get(k)||"").toLowerCase();return ok.includes(v)?v:d;};
const O={
  id:/^\d{1,10}$/.test(Q.get("id")||"")?+Q.get("id"):0,
  tipo:pick("tipo",["todo","rango","hoy","partidas","heroe"],"todo"),
  estilo:pick("estilo",["deco","minimal","compacto"],"deco"),
  tam:pick("tam",["s","m","l"],"m"),
  n:Math.min(8,Math.max(3,parseInt(Q.get("n"),10)||5)),
  periodo:pick("periodo",["hoy","sesion"],"hoy"),
  nombre:Q.get("nombre")!=="0",
  alinear:pick("alinear",["izq","der"],"izq")
};
const ROMAN=["","I","II","III","IV","V","VI"];
const LOAD_T=Math.floor(Date.now()/1000);
const root=document.getElementById("ov");
document.documentElement.className=["e-"+O.estilo,"t-"+O.tam,"a-"+O.alinear,"k-"+O.tipo].join(" ");

const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let D={h:{},r:{}};
const S={prof:null,rank:null,ms:null,active:null,err:null};
const heroN=id=>(D.h[id]||["Héroe "+id])[0];
const heroC=id=>(D.h[id]||[])[1]||"#c9a25b";
const heroImg=id=>"/assets/heroes/"+id+"-carta.webp";

/* ---------- consultas con espera si la API pide calma (429) ---------- */
const wait={};
async function get(path,key){
  if(wait[key]&&Date.now()<wait[key].until)throw new Error("espera");
  const r=await fetch(API+path,{cache:"no-store"});
  if(r.status===429){const n=Math.min(8,((wait[key]&&wait[key].n)||0)+1);wait[key]={n,until:Date.now()+60000*n};throw new Error("429");}
  if(r.status===404)return null;
  if(!r.ok)throw new Error("error "+r.status);
  delete wait[key];return r.json();
}
function toMs(rows){
  return (Array.isArray(rows)?rows:[]).filter(r=>r.game_mode===1&&(r.match_mode===1||r.match_mode===4))
    .sort((a,b)=>b.start_time-a.start_time)
    .map(r=>({id:r.match_id,h:r.hero_id,t:r.start_time,d:r.match_duration_s||0,w:r.match_result===r.player_team,
      k:r.player_kills,de:r.player_deaths,a:r.player_assists,R:r.match_mode===4}));
}
async function tick(full){
  const id=O.id,jobs=[];
  jobs.push(get("/players/"+id+"/rank","rank").then(v=>{S.rank=v||{badge:0};}));
  jobs.push(get("/matches/active?account_id="+id,"active").then(v=>{
    const m=Array.isArray(v)?v.find(x=>(x.players||[]).some(p=>p.account_id===id)):null;
    S.active=m?{h:m.players.find(p=>p.account_id===id).hero_id,t:m.start_time}:null;}));
  if(full)jobs.push(get("/players/"+id+"/match-history","hist").then(v=>{S.ms=toMs(v);}));
  if(!S.prof)jobs.push(get("/players/steam?account_ids="+id,"prof").then(v=>{S.prof=Array.isArray(v)?v[0]||{}:{};}));
  const res=await Promise.allSettled(jobs);
  const bad=res.filter(r=>r.status==="rejected");
  S.err=bad.length===res.length&&S.ms===null&&S.rank===null?bad[0].reason.message:null;
  draw();
}

/* ---------- cálculos ---------- */
function periodMs(){
  if(!S.ms)return [];
  if(O.periodo==="sesion")return S.ms.filter(m=>m.t+m.d>=LOAD_T-60);
  const d=new Date();if(d.getHours()<5)d.setDate(d.getDate()-1);d.setHours(5,0,0,0);const t0=d.getTime()/1000; // el "día" de stream cambia a las 5 a. m.
  return S.ms.filter(m=>m.t+m.d>=t0);
}
const kda=(k,d,a)=>((k+a)/Math.max(1,d)).toFixed(1);
function ago(t){
  const s=Math.max(0,Date.now()/1000-t);
  if(s<3600)return "hace "+Math.max(1,Math.round(s/60))+" min";
  if(s<86400)return "hace "+Math.round(s/3600)+" h";
  const n=Math.round(s/86400);return n===1?"ayer":"hace "+n+" días";
}
function rankInfo(){
  const b=S.rank?S.rank.badge||0:null;
  if(b===null)return null;
  if(!b)return {n:"Sin rango",sub:"",img:"",col:"#8f9891"};
  const t=Math.floor(b/10),sub=b%10,r=D.r[t]||["Rango "+t,"",""];
  return {n:r[0],sub:ROMAN[sub]||"",img:r[2],col:r[1]||"#c9a25b"};
}

/* ---------- piezas ---------- */
const lbl=t=>`<div class="lbl"><i></i>${esc(t)}<i></i></div>`;
function pName(){const n=S.prof&&S.prof.personaname;return O.nombre&&n?`<div class="who">${esc(n)}</div>`:"";}
function blockRank(){
  const r=rankInfo();
  if(!r)return `<div class="blk rank">${lbl("Rango")}<div class="dim">Cargando…</div></div>`;
  return `<div class="blk rank">${r.img?`<img class="medal" src="${r.img}" alt="">`:`<span class="medal none"></span>`}
    <div class="col">${lbl("Rango")}<div class="big" style="--c:${esc(r.col)}">${esc(r.n)}${r.sub?` <span class="sub">${r.sub}</span>`:""}</div>${pName()}</div></div>`;
}
function blockToday(){
  const ms=periodMs(),w=ms.filter(m=>m.w).length,l=ms.length-w;
  const K=ms.reduce((s,m)=>s+m.k,0),De=ms.reduce((s,m)=>s+m.de,0),A=ms.reduce((s,m)=>s+m.a,0);
  const t=O.periodo==="sesion"?"Esta sesión":"Hoy";
  const pips=ms.slice(0,14).reverse().map(m=>`<span class="pip ${m.w?"w":"l"}"></span>`).join("");
  const body=S.ms===null?`<div class="dim">Cargando…</div>`:
    `<div class="big"><span class="wv">${w}V</span><span class="sep">–</span><span class="lv">${l}D</span></div>
     <div class="row">${ms.length?`<span class="wr">${Math.round(w/ms.length*100)}%</span><span class="dim">KDA ${kda(K,De,A)}</span>`:`<span class="dim">Sin partidas todavía</span>`}</div>
     ${pips?`<div class="pips">${pips}</div>`:""}`;
  return `<div class="blk today">${lbl(t)}${body}</div>`;
}
function matchRow(m){
  return `<div class="m ${m.w?"w":"l"}"><img class="av" src="${heroImg(m.h)}" alt="" style="--c:${heroC(m.h)}">
    <span class="hn">${esc(heroN(m.h))}</span><span class="res">${m.w?"V":"D"}</span>
    <span class="kda">${m.k}/${m.de}/${m.a}</span><span class="ago">${ago(m.t+m.d)}</span></div>`;
}
function blockMatches(){
  if(S.ms===null)return `<div class="blk list">${lbl("Últimas partidas")}<div class="dim">Cargando…</div></div>`;
  const ms=S.ms.slice(0,O.n);
  return `<div class="blk list">${lbl("Últimas partidas")}${ms.length?ms.map(matchRow).join(""):`<div class="dim">Sin partidas registradas</div>`}</div>`;
}
function blockHero(){
  const live=S.active,last=S.ms&&S.ms[0];
  const h=live?live.h:last?last.h:0;
  if(!h)return `<div class="blk hero">${lbl("Héroe")}<div class="dim">${S.ms===null?"Cargando…":"Sin partidas registradas"}</div></div>`;
  const today=periodMs().filter(m=>m.h===h),w=today.filter(m=>m.w).length;
  const sub=live?`<span class="live">● En partida</span>`:`<span class="dim">Última partida · ${last.w?"Victoria":"Derrota"} ${last.k}/${last.de}/${last.a}</span>`;
  return `<div class="blk hero" style="--c:${heroC(h)}"><img class="port" src="${heroImg(h)}" alt="">
    <div class="col">${lbl(live?"Jugando ahora":"Último héroe")}<div class="big">${esc(heroN(h))}</div>
    <div class="row">${sub}</div>${today.length?`<div class="row dim">${O.periodo==="sesion"?"Sesión":"Hoy"}: ${w}V – ${today.length-w}D</div>`:""}</div></div>`;
}
function blockStrip(){
  if(!S.ms||!S.ms.length)return "";
  return `<div class="strip">${S.ms.slice(0,5).map(m=>`<img class="av ${m.w?"w":"l"}" src="${heroImg(m.h)}" alt="" title="${esc(heroN(m.h))}">`).join("")}</div>`;
}

/* ---------- versión compacta (una línea) ---------- */
function compact(){
  const parts=[],r=rankInfo(),ms=periodMs(),w=ms.filter(m=>m.w).length;
  const want=k=>O.tipo==="todo"||O.tipo===k;
  if(want("rango")&&r)parts.push(`<span class="c rank">${r.img?`<img class="medal" src="${r.img}" alt="">`:""}<b style="--c:${esc(r.col)}">${esc(r.n)}${r.sub?" "+r.sub:""}</b></span>`);
  if(want("hoy")&&S.ms)parts.push(`<span class="c"><em>${O.periodo==="sesion"?"Sesión":"Hoy"}</em> <b class="wv">${w}V</b>–<b class="lv">${ms.length-w}D</b>${ms.length?` <span class="dim">${Math.round(w/ms.length*100)}%</span>`:""}</span>`);
  if(O.tipo==="partidas"&&S.ms)parts.push(`<span class="c">${S.ms.slice(0,O.n).map(m=>`<img class="av ${m.w?"w":"l"}" src="${heroImg(m.h)}" alt=""><span class="kda">${m.k}/${m.de}/${m.a}</span>`).join("")}</span>`);
  if(O.tipo==="todo"&&S.ms&&S.ms.length)parts.push(`<span class="c">${S.ms.slice(0,5).map(m=>`<img class="av ${m.w?"w":"l"}" src="${heroImg(m.h)}" alt="">`).join("")}</span>`);
  if(O.tipo==="heroe"){const h=S.active?S.active.h:S.ms&&S.ms[0]?S.ms[0].h:0;
    if(h)parts.push(`<span class="c"><img class="av" src="${heroImg(h)}" alt=""><b style="--c:${heroC(h)}">${esc(heroN(h))}</b>${S.active?` <span class="live">● En partida</span>`:""}</span>`);}
  return parts.length?`<div class="card line">${parts.join('<span class="dot">◆</span>')}</div>`:`<div class="card line"><span class="dim">Cargando…</span></div>`;
}

/* ---------- dibujar ---------- */
let lastHtml="";
function draw(){
  let html;
  if(!O.id)html=`<div class="card"><div class="blk">${lbl("Overlay DLK.GG")}<div class="dim">Falta la cuenta. Crea tu link en dlk-gg.pages.dev/overlay/crear</div></div></div>`;
  else if(S.err)html=`<div class="card"><div class="blk">${lbl("DLK.GG")}<div class="dim">No se pudo cargar (${esc(S.err)}). Reintentando…</div></div></div>`;
  else if(O.estilo==="compacto")html=compact();
  else{
    const b={rango:blockRank,hoy:blockToday,partidas:blockMatches,heroe:blockHero}[O.tipo];
    html=b?`<div class="card">${b()}</div>`:`<div class="card all">${blockRank()}<div class="hr"></div>${blockToday()}${blockStrip()}</div>`;
  }
  if(html===lastHtml)return;
  const changed=lastHtml!=="";lastHtml=html;root.innerHTML=html;
  if(changed){root.classList.remove("pulse");void root.offsetWidth;root.classList.add("pulse");}
  report();
}
// en la página de configuración (iframe) avisa el tamaño que ocupa, para recomendar el tamaño en OBS
function report(){
  if(parent===window)return;
  const imgs=[...root.querySelectorAll("img")].filter(i=>!i.complete);
  const send=()=>{const c=root.firstElementChild;if(!c)return;const r=c.getBoundingClientRect();
    parent.postMessage({dlkOverlay:1,w:Math.ceil(r.width),h:Math.ceil(r.height)},"*");};
  send();imgs.forEach(i=>i.addEventListener("load",send,{once:true}));
}

fetch("/overlay/datos.json").then(r=>r.ok?r.json():D).catch(()=>D).then(d=>{D=d||D;draw();
  if(!O.id)return;
  let n=0;
  const loop=()=>{tick(n%2===0).finally(()=>{n++;setTimeout(loop,60000);});};
  loop();
});
})();
