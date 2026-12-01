"use strict";
/* DLK.GG · configurador de overlays: arma el link y muestra la vista previa real en un iframe. */
(function(){
const API="https://api.deadlock-api.com/v1";
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const OPTS={
  tipo:[["todo","Todo junto"],["rango","Rango"],["hoy","Hoy (V-D)"],["partidas","Últimas partidas"],["heroe","Héroe"]],
  estilo:[["deco","Art Déco"],["minimal","Minimal"],["compacto","Compacto"]],
  tam:[["s","Chico"],["m","Mediano"],["l","Grande"]]
};
const BGS=[["15-fondo","Escena 1"],["6-fondo","Escena 2"],["","Verde"],["negro","Negro"]];
const Q=new URLSearchParams(location.search);
const C={id:0,name:"",avatar:"",demo:false,tipo:"todo",estilo:"deco",tam:"m"};
for(const k of ["tipo","estilo","tam"]){const v=Q.get(k);if(v&&OPTS[k].some(o=>o[0]===v))C[k]=v;}

function chips(){
  document.querySelectorAll(".chips[data-k]").forEach(el=>{const k=el.dataset.k;
    el.innerHTML=OPTS[k].map(([v,t])=>`<button type="button" class="chip" data-v="${v}" aria-pressed="${C[k]===v}">${t}</button>`).join("");
    el.onclick=e=>{const b=e.target.closest("button");if(!b)return;C[k]=b.dataset.v;chips();update();};});
}
function bgs(){
  const el=$("#bgs");
  el.innerHTML='<span class="hint" style="margin:0 4px 0 0;align-self:center">Fondo de prueba:</span>'+BGS.map(([v,t],i)=>`<button type="button" class="chip" data-i="${i}" aria-pressed="${i===bgI}">${t}</button>`).join("");
  el.onclick=e=>{const b=e.target.closest("button");if(!b)return;bgI=+b.dataset.i;bgs();paintBg();};
}
let bgI=0;
function paintBg(){const v=BGS[bgI][0],s=$("#stage").style;
  s.background=v==="negro"?"#000":v?`#000 url(/assets/heroes/${v}.webp) center/cover`:"#00b140";}

function url(){
  const p=new URLSearchParams();p.set("id",C.id);p.set("tipo",C.tipo);p.set("estilo",C.estilo);p.set("tam",C.tam);
  if(C.tipo==="partidas")p.set("n",$("#n").value);
  if($("#periodo").value!=="hoy"&&["todo","hoy","heroe"].includes(C.tipo))p.set("periodo",$("#periodo").value);
  if(!$("#nombre").checked)p.set("nombre","0");
  if($("#der").checked)p.set("alinear","der");
  return location.origin+"/overlay/?"+p.toString();
}
let lastSrc="";
function update(){
  $("#n").closest("div").style.opacity=C.tipo==="partidas"?1:.45;
  if(!C.id){$("#url").value="";$("#size").textContent="";return;}
  const u=url();
  $("#url").value=C.demo?"Primero elige tu cuenta (la vista previa es de un jugador en partida ahora)":u;
  $("#copy").disabled=C.demo;
  if(u!==lastSrc){lastSrc=u;$("#size").textContent="Calculando tamaño…";$("#pv").src=u;}
  const q=new URLSearchParams(location.search);["tipo","estilo","tam"].forEach(k=>q.set(k,C[k]));if(!C.demo)q.set("id",C.id);else q.delete("id");
  history.replaceState(null,"","?"+q.toString());
}
// el overlay avisa cuánto mide: se recomienda ese tamaño (con margen) en OBS
addEventListener("message",e=>{const d=e.data;if(!d||!d.dlkOverlay||e.origin!==location.origin)return;
  const pad=24,w=Math.ceil((d.w+pad)/10)*10,h=Math.ceil((d.h+pad)/10)*10;
  $("#size").innerHTML=`Tamaño recomendado en OBS: <b>${w} × ${h}</b> px (ancho × alto). Si la lista crece, deja un poco más de alto.`;});

/* ---------- cuenta ---------- */
function parseSteam(v){v=String(v||"").trim();if(!v)return null;
  let m=v.match(/(7656\d{13})/);if(m)return {id:Number(BigInt(m[1])-76561197960265728n)};
  m=v.match(/steamcommunity\.com\/id\/([^\/?#\s]+)/i);if(m)return {q:decodeURIComponent(m[1])};
  m=v.match(/^\[?U:1:(\d+)\]?$/i);if(m)return {id:+m[1]};
  if(/^\d{4,10}$/.test(v))return {id:+v};
  return {q:v};}
const j=p=>fetch(API+p).then(r=>{if(r.status===429)throw new Error("Hay muchas consultas en este momento, intenta en unos segundos.");if(!r.ok)throw new Error("Error "+r.status);return r.json();});
function choose(id,name,avatar,demo){
  C.id=id;C.name=name||"";C.avatar=avatar||"";C.demo=!!demo;
  $("#pick").innerHTML=demo?`<p class="hint">Vista previa con un jugador que está en partida ahora mismo. Busca tu cuenta arriba para crear tu link.</p>`:
    `<div class="me">${avatar?`<img src="${esc(avatar)}" alt="">`:""}<div><div class="n">${esc(name||"Cuenta "+id)}</div><div class="i">ID ${id}</div></div><button type="button" class="btn ghost" id="chg">Cambiar</button></div>`;
  const ch=$("#chg");if(ch)ch.onclick=()=>{$("#q").value="";$("#q").focus();};
  update();
}
let seq=0;
async function search(raw){
  const s=parseSteam(raw),my=++seq,pick=$("#pick");if(!s)return;
  pick.innerHTML='<p class="hint">Buscando…</p>';
  try{
    if(s.id){const r=await j("/players/steam?account_ids="+s.id);if(my!==seq)return;const p=Array.isArray(r)&&r[0];
      choose(s.id,p&&p.personaname,p&&p.avatarmedium);return;}
    const rows=await j("/players/steam-search?search_query="+encodeURIComponent(s.q)+"&limit=8");if(my!==seq)return;
    if(!rows||!rows.length){pick.innerHTML='<p class="err">No encontré a nadie con ese nombre. Prueba con el link de tu perfil de Steam.</p>';return;}
    pick.innerHTML='<div class="res">'+rows.map((p,i)=>`<button type="button" data-i="${i}">${p.avatarmedium?`<img src="${esc(p.avatarmedium)}" alt="">`:""}<span>${esc(p.personaname)}</span></button>`).join("")+"</div>";
    pick.querySelector(".res").onclick=e=>{const b=e.target.closest("button");if(!b)return;const p=rows[+b.dataset.i];choose(p.account_id,p.personaname,p.avatarmedium);};
  }catch(e){if(my===seq)pick.innerHTML=`<p class="err">${esc(e.message)}</p>`;}
}
$("#fsearch").onsubmit=e=>{e.preventDefault();search($("#q").value);};
let t;$("#q").addEventListener("input",()=>{clearTimeout(t);const v=$("#q").value;if(v.trim().length>=3)t=setTimeout(()=>search(v),450);});

$("#copy").onclick=async()=>{const u=$("#url").value;if(!u||C.demo)return;
  try{await navigator.clipboard.writeText(u);}catch(_){$("#url").select();document.execCommand("copy");}
  $("#copy").textContent="¡Copiado!";setTimeout(()=>$("#copy").textContent="Copiar",1600);};
["#n","#periodo","#nombre","#der"].forEach(s=>$(s).addEventListener("change",update));

chips();bgs();paintBg();
const qid=Q.get("id");
if(qid&&/^\d{1,10}$/.test(qid))search(qid);
else{ // ejemplo real: alguien que está jugando en este momento
  // prueba hasta 6 jugadores en partida y usa el primero que ya jugó en las últimas 3 horas
  j("/matches/active").then(async ms=>{const ids=[];(ms||[]).slice(0,6).forEach(m=>{const p=(m.players||[])[0];if(p)ids.push(p.account_id);});
    for(const id of ids){if(C.id)return;
      try{const h=await j("/players/"+id+"/match-history");const t=Math.max(0,...(h||[]).map(r=>r.start_time+(r.match_duration_s||0)));
        if(Date.now()/1000-t<10800){if(!C.id)choose(id,"","",true);return;}}catch(_){}}
    if(!C.id&&ids[0])choose(ids[0],"","",true);}).catch(()=>{});
}
})();
