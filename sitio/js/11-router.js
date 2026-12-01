"use strict";
/* ---------- ROUTER ---------- */
// Real paths for every view; old #hash links keep working and are rewritten to the path.
const SECP={inicio:"/",wiki:"/wiki/",items:"/items/",heroes:"/heroes/",tier:"/tier-list/",ranked:"/ranked/",tracker:"/tracker/",mapa:"/mapa/",crear:"/crear-build/",builds:"/builds/",draft:"/draft/",favoritos:"/favoritos/",privacidad:"/privacidad/",overlays:"/overlays/"};
const PSEC=Object.fromEntries(Object.entries(SECP).map(([k,v])=>[v,k]));
function slugify(t){return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");}
function buildSlugs(){
  const used=new Set();
  for(const x of HEROES){let k=slugify(x.n)||String(x.id);if(used.has(k))k+="-"+x.id;used.add(k);HSLUG.set(x.id,k);SLUGH.set(k,x.id);}
  const usedI=new Set();
  for(const i of [...ITEMS.values()].sort((a,b)=>a.id-b.id)){let k=slugify(i.n)||String(i.id);if(usedI.has(k))k+="-"+i.id;usedI.add(k);ISLUG.set(i.id,k);SLUGI.set(k,i.id);}
}
function isRoute(r){return /^(inicio|wiki|items|heroes|tier|ranked|tracker|mapa|crear|favoritos|privacidad|builds|draft|overlays)$|^[hip]-\d+$|^h-\d+-(builds|jugadores|historia)$|^m-\d+(-\d+)?$|^crear-.|^w-[a-z0-9-]+$/.test(r);}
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
  builds:["Builds de Deadlock: comunidad, pros y las tuyas | DLK.GG","Biblioteca de builds de Deadlock en español: las más populares de la comunidad, lo que compran los mejores jugadores de cada región y tus builds guardadas."],
  draft:["Draft de Deadlock: arma los equipos y mira la ventaja | DLK.GG","Herramienta de draft para Deadlock: elige los 12 héroes y mira qué equipo tiene ventaja por fuerza, sinergia y counters, con sugerencias de a quién elegir."],
  overlays:["Overlays de Deadlock para OBS: rango, winrate y partidas en vivo | DLK.GG","Crea gratis un overlay para tu stream de Deadlock: rango, victorias y derrotas de hoy, últimas partidas con KDA y héroe actual. Fondo transparente para OBS."],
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
  setAmb(null);{const ap=$("#app");ap.style.removeProperty("--hc");ap.style.removeProperty("--accent");ap.style.removeProperty("--brass-line");ap.classList.remove("hero-tint");}
  closeSheet();itip.hidden=true;
  const tab=hs.startsWith("h-")||hs==="heroes"||hs.startsWith("m-")?"heroes":hs.startsWith("crear")?"crear":hs.startsWith("i-")?"items":hs.startsWith("p-")?"tracker":hs.startsWith("w-")?"wiki":["tier","ranked","mapa","items","tracker","favoritos","privacidad","wiki","builds","draft","overlays"].includes(hs)?hs:"inicio";
  document.querySelectorAll("nav.tabs a,nav.bnav a").forEach(a=>{if(a.dataset.tab===tab)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
  if(!DATA)return;
  {const ap=$("#app");ap.classList.remove("pg-in");void ap.offsetWidth;ap.classList.add("pg-in");}
  setMeta(hs);
  if(hs.startsWith("m-")){const [mid,hid]=hs.slice(2).split("-");viewMatch(+mid,+hid||0);}else if(hs.startsWith("crear")){const c=hs.slice(6);if(c){const p=parseCode(decodeURIComponent(c));if(p){st.plan=p;save();}}viewPlanner();window.scrollTo(0,0);}else if(hs==="favoritos")viewFavs();else if(hs==="wiki")viewWiki();else if(hs.startsWith("w-"))viewWikiArt(hs.slice(2));else if(hs==="privacidad")viewPrivacy();else if(hs==="builds")viewBuilds();else if(hs==="draft")viewDraft();else if(hs==="overlays")viewOverlays();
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
  if(u.pathname.startsWith("/overlay/"))return;
  e.preventDefault();
  if(u.pathname+u.search!==location.pathname+location.search||location.hash)history.pushState(null,"",u.pathname+u.search);
  route();
});
document.querySelectorAll('a[href^="#"]').forEach(a=>{const p=pathOf(a.getAttribute("href").slice(1));if(p)a.setAttribute("href",p);});
/* fondo vivo: capa fija detrás de todo; color ambiental según la página y movimiento lento */
const BGFX=h("div",{id:"bgfx","aria-hidden":"true"},h("i",{class:"bg-glow"}),h("i",{class:"bg-deco"}),h("i",{class:"bg-vig"}));document.body.prepend(BGFX);
function setAmb(col){if(col)BGFX.style.setProperty("--amb",col);else BGFX.style.removeProperty("--amb");}
document.addEventListener("visibilitychange",()=>BGFX.classList.toggle("paused",document.hidden));
// profundidad: en computadora el abanico se mueve al 3 % de la velocidad del scroll
{const deco=BGFX.querySelector(".bg-deco");const mq=matchMedia("(min-width:900px) and (pointer:fine)");let tk=false;
  addEventListener("scroll",()=>{if(tk||!mq.matches||RMOTION.matches)return;tk=true;requestAnimationFrame(()=>{deco.style.transform="translate3d(0,"+(-Math.min(scrollY,4000)*.03).toFixed(1)+"px,0)";tk=false;});},{passive:true});}
$("#logo-h").append(logoSVG(38));{const fl=document.querySelector(".sf-logo img");if(fl)fl.replaceWith(logoSVG(36));}
$("#skip").addEventListener("click",()=>{const a=$("#app");a.focus();a.scrollIntoView();});
$("#bmore").addEventListener("click",moreSheet);
{const b=$("#nm-btn"),m=$("#nm-menu");if(b&&m){const set=v=>{b.setAttribute("aria-expanded",String(v));m.hidden=!v;};
  b.addEventListener("click",e=>{e.stopPropagation();set(m.hidden);if(!m.hidden){const a=m.querySelector("a");if(a&&e.detail===0)a.focus();}});
  m.addEventListener("click",e=>{if(e.target.closest("a"))set(false);});
  document.addEventListener("click",e=>{if(!m.hidden&&!e.target.closest(".nav-more"))set(false);});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!m.hidden){set(false);b.focus();}});}}
route();

fetch("core.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(rows=>{
  DATA=rows;
  for(const r of rows){if(r.rt==="meta")META=r;else if(r.rt==="hero"){const t0=r.type;r.type=fixType(t0);r._n=norm(r.n+" "+r.tags.join(" ")+" "+(r.type||"")+" "+(t0||""));HEROES.push(r);HMAP.set(r.id,r);}else if(r.rt==="item"){r._t=itemText(r);ITEMS.set(r.id,r);}
    else if(r.rt==="tier")TIER[r.mode]=r;else if(r.rt==="lb")LB[r.reg]=r.top;else if(r.rt==="hlb")HLB.set(r.reg+"-"+r.h,r);else if(r.rt==="rank")RANKS.set(r.tier,r);}
  setTimeout(loadIDet,1200);
  $("#stamp").textContent="Al día · "+dtm(META.gen);$("#stamp").title="Datos del "+dtm(META.gen)+". Se actualizan solos cada 3 horas.";{const f=$("#fstamp");if(f)f.textContent="Datos del "+dtm(META.gen)+" · se actualizan solos cada 3 horas.";}
  route();
}).catch(e=>{$("#app").replaceChildren(h("div",{class:"empty",style:"margin-top:40px"},"No se pudieron cargar los datos ("+e.message+"). Recarga la página para intentar de nuevo."));});
