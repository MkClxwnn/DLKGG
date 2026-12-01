"use strict";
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
    .then(go).catch(e=>body.replaceChildren(emptyBox("No se pudo cargar el tracker ("+e.message+").",()=>route())));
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
        holder.replaceChildren(emptyBox("No se pudo cargar este jugador ("+e.message+").",()=>route()));});
  }
  function staticProfile(p,holder){
    const sh=p.s;
    if(!TSH[sh]){fetch("tracker-"+sh+".json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(d=>{const m=new Map();d.forEach(z=>m.set(z.i,z));TSH[sh]=m;staticProfile(p,holder);})
      .catch(e=>holder.replaceChildren(emptyBox("No se pudieron cargar sus partidas ("+e.message+").",()=>route())));return;}
    const rec=TSH[sh].get(p.i)||{ms:[]};
    holder.replaceChildren(profileCard({id:p.i,prof:{personaname:p.n},badge:p.b,ms:rec.ms||[],total:(rec.ms||[]).length,heroes:[],offline:true},p));
  }
  function profileCard(P,top){
    const pf=P.prof||{};const name=pf.personaname||(top&&top.n)||("Cuenta "+P.id);
    const card=h("div",{class:"card frame"});
    card.append(h("div",{class:"pro"},pf.avatarmedium?h("img",{class:"pav",src:pf.avatarmedium,alt:"",width:56,height:56}):null,
      h("div",{style:"min-width:0;flex:1"},h("div",{class:"crown"},"Perfil del jugador"),h("div",{class:"pn"},name),
        pf.profileurl&&/^https:\/\/steamcommunity\.com\//.test(pf.profileurl)?h("a",{class:"when",href:pf.profileurl,target:"_blank",rel:"noopener"},"Ver en Steam ↗"):null,
        h("a",{class:"when ov-link",href:"/overlay/crear/?id="+P.id},"Overlay para stream ↗")),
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
