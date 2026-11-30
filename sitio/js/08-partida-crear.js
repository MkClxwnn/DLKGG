"use strict";
/* ---------- MATCH PAGE ---------- */
const MDC={};
function loadMatch(id){if(!MDC[id]){MDC[id]=fetch("match/"+id+".json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).catch(()=>liveMatch(id));MDC[id].catch(()=>{delete MDC[id];});}return MDC[id];}
function viewMatch(id,hid){
  const app=$("#app");app.replaceChildren(h("div",{class:"loading"},"Cargando la partida…"));
  const back=hid&&HMAP.get(hid)?h("a",{class:"back",href:"#h-"+hid},"← Volver a "+HMAP.get(hid).n):h("a",{class:"back",href:"#inicio"},"← Inicio");
  Promise.all([loadMatch(id),loadHidden()]).then(([m,hd])=>{if(!CUR.startsWith("m-"+id))return;m.p.forEach(p=>{if(p.a&&hd.has(p.a)){p.a=null;p.n=null;}});renderMatch(m,hid,back);window.scrollTo(0,0);})
    .catch(e=>app.replaceChildren(back,h("div",{class:"empty"},"No se pudo cargar esta partida ("+e.message+"). Puede que sea muy reciente y todavía no esté disponible; intenta en unos minutos.")));
}
function renderMatch(m,hid,back){
  const app=$("#app");app.replaceChildren(back);
  const T=[0,1].map(t=>m.p.filter(p=>p.tm===t));
  const me=m.p.find(p=>p.h===hid);
  const ranked=m.mo===4;
  const tot=T.map(L=>({k:L.reduce((s,p)=>s+p.k,0),nw:L.reduce((s,p)=>s+p.nw,0)}));
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":(ranked?"Ranked":"Normal")+" · "+dtm(m.t)},"Partida "+m.id),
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
      h("td",null,x?h("span",{class:"hname"},heroAv(x,true),h("span",null,h("b",null,x.n),(p.a?h("a",{class:"pname",href:"#p-"+p.a,title:"Ver su perfil"},p.n||"Ver perfil"):h("small",{class:"pname"},p.n||"Jugador anónimo")))):"Héroe "+p.h),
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
    h("div",null,h("h1",{"data-eyebrow":"Herramienta"},"Crear build"),h("p",null,"Arma tu propia build: elige un héroe, toca los items de la tienda para agregarlos a la etapa que quieras y mira cuánto cuesta y qué tan bien les va a esos items con tu héroe.")),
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
      h("button",{class:"btn",onclick:()=>shareSheet("Pásale este código a alguien: lo pega en “Importar” y le aparece tu build.",(P.name?P.name+" · ":"")+x.n+" · DLK.GG\n"+planCode(P),location.origin+"/crear-build/?b="+encodeURIComponent(planCode(P)))},"Compartir código"),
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
  app.append(h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"Tu colección"},"Favoritos"),h("p",null,"Tus héroes y builds guardados, y las builds que armaste en el creador. Se guardan solo en este navegador, así que no aparecen en tu otro celular o computadora. Para pasar una build, usa su código de Compartir."))));
  const fh=st.fav.h.map(id=>HMAP.get(id)).filter(Boolean);
  app.append(h("h3",{class:"sec-h"},"Héroes"));
  app.append(fh.length?h("div",{class:"favgrid"},fh.map(x=>h("a",{class:"hl-card",href:"#h-"+x.id,style:x.col?`--hc:${x.col}`:null},h("span",{class:"tpic"},x.img?h("img",{src:x.img,alt:""}):null),h("span",null,h("span",{class:"nm",style:"display:block"},x.n),h("span",{class:"sm num"},"Winrate ",wrSpan(x.w,x.l)))))):
    h("div",{class:"empty"},"Todavía no tienes héroes favoritos. Entra a un héroe y toca ★ Favorito."));
  app.append(h("h3",{class:"sec-h"},"Builds de la comunidad"));
  app.append(st.fav.b.length?h("div",{class:"mybl"},st.fav.b.map(b=>{const y=HMAP.get(b.h);if(!y)return null;return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · ID "+b.id)),h("a",{class:"btn sm",href:"#h-"+b.h},"Ver héroe"));})):
    h("div",{class:"empty"},"Abre una build en la página de un héroe y toca ★ Favorito."));
  app.append(h("h3",{class:"sec-h"},"Mis builds"));
  app.append(st.myb.length?h("div",{class:"mybl"},st.myb.map(b=>{const y=HMAP.get(b.h);if(!y)return null;return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · "+b.it.length+" items")),
    h("button",{class:"btn sm",onclick:()=>{st.plan={h:b.h,it:b.it.slice(),stage:"1",name:b.n};save();go2("crear");}},"Abrir"));})):
    h("div",{class:"empty"},"Arma una en ",h("a",{href:"#crear",style:"color:var(--accent)"},"Crear build"),"."));
  window.scrollTo(0,0);
}

/* ---------- PRIVACY ---------- */
function viewPrivacy(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"DLK.GG"},"Privacidad y aviso legal"),h("p",null,"Cómo usa DLK.GG los datos de los jugadores y cómo pedir que tu perfil no aparezca."))));
  const S=[["Qué mostramos","Nombres públicos de Steam, avatar, rango, héroes jugados, estadísticas y builds de partidas que el propio juego hace públicas. No mostramos correos, ubicación ni nada que no sea visible dentro del juego o en tu perfil público de Steam."],
    ["De dónde salen los datos","De deadlock-api.com, un proyecto de la comunidad que recopila partidas públicas de Deadlock. El Tracker las consulta en vivo cuando alguien busca a un jugador. DLK.GG no tiene acceso a tu cuenta ni a tu Steam."],
    ["Qué se guarda en tu navegador","Tus favoritos, tus builds y tus filtros se guardan solo en tu navegador. No usamos cookies de publicidad ni rastreadores."],
    ["Cómo dejar de aparecer",h("span",null,"Si no quieres que tu perfil salga en el Tracker ni tu nombre en las partidas, ",h("a",{href:"https://github.com/MkClxwnn/DLKGG/issues/new?title=Ocultar%20mi%20perfil",target:"_blank",rel:"noopener"},"pídelo aquí")," con el link de tu perfil de Steam. Para comprobar que la cuenta es tuya, te pediremos poner un texto corto en tu perfil de Steam por unos minutos. Se atiende en menos de 7 días.")],
    ["Aviso legal","DLK.GG es un sitio de fans, gratuito y sin fines oficiales. Deadlock, sus héroes, items e imágenes son propiedad de Valve Corporation. DLK.GG no está afiliado, patrocinado ni respaldado por Valve."]];
  app.append(h("div",{class:"privgrid"},S.map(([t,d])=>h("div",{class:"card"},h("h3",null,t),h("p",null,d)))));
  window.scrollTo(0,0);
}

/* ---------- HOME additions ---------- */
function homeNew(){
  const tierTop=TIER.all&&TIER.all.rows.find(r=>HMAP.has(r.h));const th=tierTop?tierTop.h:HEROES[0].id;
  const dm=META.demo;
  const N=[
    ["Tracker global","#tracker","Busca a cualquier jugador por su nombre de Steam y mira su rango, sus héroes y sus partidas en vivo.","01"],
    ["Wiki en español","#wiki","Almas, niveles, tienda, campamentos, jefe central y objetivos explicados con los datos del parche.","02"],
    ["Partida completa",dm?"#m-"+dm.m+"-"+dm.h:"#heroes","Marcador de los 12 jugadores, almas por minuto y dónde murió cada quien.","03"],
    ["Counters y sinergias","#h-"+th,"Contra quién gana o pierde cada héroe, con quién combina y sus duelos de línea.","04"],
    ["Crear build","#crear","Arma tu build, mira su costo y su winrate, guárdala y compártela con un link.","05"],
    ["Tier list por rango","#tier","Elige tu rango y mira qué héroes rinden mejor ahí, con su tendencia de 14 semanas.","06"]];
  return h("section",{class:"home-sec"},h("h2",null,"Novedades"),
    h("div",{class:"newgrid"},N.map(([t,href,d,n])=>h("a",{class:"newc",href},h("span",{class:"nn num"},n),h("span",null,h("b",null,t),h("span",{class:"nd"},d))))),
    h("p",{class:"note"},"Los datos se actualizan solos cada 3 horas desde deadlock-api.com (última vez: "+dtm(META.gen)+"). El Tracker busca a cualquier jugador en vivo."));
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

/* ---------- app instalable (PWA) ---------- */
let INSTP=null;
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
function canInstall(){return !isStandalone()&&(!!INSTP||isIOS());}
function doInstall(){
  if(INSTP){const e=INSTP;e.prompt();e.userChoice.finally(()=>{INSTP=null;updInstall();});return;}
  if(isIOS())openSheet("Instalar DLK.GG",h("div",null,h("ol",{class:"iosteps"},h("li",null,"Abre DLK.GG en Safari."),h("li",null,"Toca el botón Compartir (el cuadrito con la flecha hacia arriba)."),h("li",null,"Elige “Agregar a inicio” y luego “Agregar”.")),
    h("p",{class:"note"},"Te queda el ícono de DLK.GG en tu pantalla de inicio y se abre como una app.")));
}
function fillInstall(box){box.replaceChildren();if(!canInstall()){box.hidden=true;return;}box.hidden=false;
  box.append(h("div",{class:"community frame instc"},h("div",null,h("span",{class:"eyebrow"},"App"),h("h3",null,"Instala DLK.GG"),
    h("p",null,"Tenla en tu celular o computadora como una app: se abre al instante desde su ícono y las secciones que ya visitaste funcionan sin internet.")),
    h("button",{class:"btn primary",onclick:doInstall},!INSTP&&isIOS()?"Cómo instalarla":"Instalar app")));}
function installCard(){const box=h("section",{class:"home-sec",id:"instcard"});fillInstall(box);return box;}
function updInstall(){const b=$("#instcard");if(b)fillInstall(b);}
addEventListener("beforeinstallprompt",e=>{e.preventDefault();INSTP=e;updInstall();});
addEventListener("appinstalled",()=>{INSTP=null;updInstall();toast("DLK.GG quedó instalada");});
if("serviceWorker" in navigator)addEventListener("load",()=>{navigator.serviceWorker.register("/sw.js").catch(()=>{});});

/* ---------- mobile "more" sheet ---------- */
function moreSheet(){
  const L=[["#items","Items"],["#builds","Builds"],["#draft","Draft"],["#crosshair","Crosshair"],["#ranked","Ranked"],["#mapa","Mapa"],["#wiki","Wiki"],["#favoritos","Favoritos"],["#privacidad","Privacidad"]];
  openSheet("Más secciones",h("div",{class:"morel"},L.map(([href,t])=>h("a",{href,onclick:closeSheet},t)),canInstall()?h("button",{class:"btn primary",style:"margin-top:10px",onclick:()=>{closeSheet();doInstall();}},"Instalar app"):null));
}
