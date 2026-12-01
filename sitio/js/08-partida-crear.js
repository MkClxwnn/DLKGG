"use strict";
/* ---------- MATCH PAGE ---------- */
const MDC={};
function loadMatch(id){if(!MDC[id]){MDC[id]=fetch("match/"+id+".json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).catch(()=>liveMatch(id));MDC[id].catch(()=>{delete MDC[id];});}return MDC[id];}
function viewMatch(id,hid){
  const app=$("#app");app.replaceChildren(h("div",{class:"loading"},"Cargando la partida…"));
  const back=hid&&HMAP.get(hid)?h("a",{class:"back",href:"#h-"+hid},"← Volver a "+HMAP.get(hid).n):h("a",{class:"back",href:"#inicio"},"← Inicio");
  Promise.all([loadMatch(id),loadHidden()]).then(([m,hd])=>{if(!CUR.startsWith("m-"+id))return;m.p.forEach(p=>{if(p.a&&hd.has(p.a)){p.a=null;p.n=null;}});renderMatch(m,hid,back);window.scrollTo(0,0);})
    .catch(e=>app.replaceChildren(back,emptyBox("No se pudo cargar esta partida ("+e.message+"). Puede que sea muy reciente y todavía no esté disponible.",()=>route())));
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
function planCode(p){const ao=aoClean(p.ao);return "DLK1-"+p.h+"-"+p.it.map(([i,s])=>s+i.toString(36)).join(".")+(ao.length?"-"+ao.join(""):"");}
function parseCode(c){const m=String(c||"").trim().match(/^DLK1-(\d+)-([0-9a-z.]*)(?:-([0-3]{1,16}))?$/i);if(!m)return null;const hid=+m[1];if(!HMAP.has(hid))return null;
  const it=m[2]?m[2].split(".").map(z=>[parseInt(z.slice(1),36),z[0]]).filter(([i,s])=>ITEMS.has(i)&&"123".includes(s)):[];return {h:hid,it:it.slice(0,MAXI),ao:aoClean(m[3]?m[3].split("").map(Number):[]),stage:"1",name:""};}
function planFromBuild(x,b){const n=b.c.length;const map=i=>n>=3?(i===0?"1":i===n-1?"3":"2"):n===2?(i?"3":"1"):"2";
  const it=[];b.c.forEach((c,ci)=>c.i.forEach(id=>{if(ITEMS.has(id)&&!it.some(z=>z[0]===id)&&it.length<MAXI)it.push([id,map(ci)]);}));
  st.plan={h:x.id,it,ao:aoClean((b.ao||[]).map(z=>z[0])),stage:"1",name:b.n.slice(0,40)};save();toast("Build cargada en el creador");}
// orden de habilidades del creador: lista de índices 0-3; el nivel sale solo (1.ª vez desbloqueo, luego mejoras 1, 2 y 5 puntos)
const AO_MAX=16;
function aoPairs(ks){const lv=[0,0,0,0],out=[];for(const k of ks||[]){if(!(k>=0&&k<4))continue;const n=lv[k]++;if(n>3)continue;out.push([k,n]);}return out;}
function aoClean(ks){return aoPairs(ks).map(z=>z[0]).slice(0,AO_MAX);}
function abilityEditor(x,P,onChange){
  const box=h("div",{class:"sgwrap sg-edit"});
  function draw(){
    const ks=aoClean(P.ao);P.ao=ks;const pr=aoPairs(ks);const nx=pr.length;
    const grid=h("div",{class:"sgrid",style:"--n:"+AO_MAX});
    grid.append(h("span",{class:"sg-corner"}),...Array.from({length:AO_MAX},(_,j)=>h("span",{class:"sg-col num"+((j+1)%4===0?" hl":"")+(j===nx?" nx":"")},String(j+1))));
    [0,1,2,3].forEach(k=>{const a=x.ab&&x.ab[k];const used=pr.filter(z=>z[0]===k).length;
      grid.append(h("span",{class:"sg-ab"},abilImg(a,"sm"),h("span",null,a?a.n:"Habilidad "+(k+1)),h("small",{class:"sg-cnt num"},used+"/4")));
      for(let j=0;j<AO_MAX;j++){const z=pr[j];
        if(z&&z[0]===k)grid.append(h("button",{class:"sg-cell "+(z[1]?"up":"un"),title:"Quitar este paso",onclick:()=>{ks.splice(j,1);P.ao=aoClean(ks);onChange();draw();}},z[1]?"◆"+AP_COST[z[1]]:"◆"));
        else grid.append(h("button",{class:"sg-cell"+(j===nx||j<nx?" pick":""),"aria-label":"Poner "+(a?a.n:"habilidad "+(k+1))+" en el paso "+(Math.min(j,nx)+1),
          onclick:()=>{if(used>=4){toast((a?a.n:"Esa habilidad")+" ya tiene todas sus mejoras");return;}if(nx>=AO_MAX&&j>=nx)return;
            const pos=Math.min(j,nx);ks.splice(pos,0,k);const c=aoClean(ks);if(c.length<ks.length){toast("No cabe: pasaría de 3 mejoras");return;}P.ao=c;onChange();draw();}}));}
    });
    const pts=pr.reduce((s,z)=>s+AP_COST[z[1]],0);
    box.replaceChildren(h("div",{class:"sg-scroll"},grid),
      h("div",{class:"sg-leg"},h("span",null,h("i",{class:"sg-cell un"},"◆")," Desbloqueo"),h("span",null,h("i",{class:"sg-cell up"},"◆1")," Mejora (costo en puntos)"),
        h("span",{class:"num",style:"margin-left:auto"},nx+" / "+AO_MAX+" pasos · "+pts+" de 32 puntos")),
      h("div",{class:"bact",style:"margin-top:10px"},
        h("button",{class:"btn sm",disabled:!nx,onclick:()=>{ks.pop();P.ao=ks;onChange();draw();}},"Deshacer"),
        h("button",{class:"btn sm ghost",disabled:!nx,onclick:()=>{P.ao=[];onChange();draw();}},"Borrar todo"),
        h("button",{class:"btn sm",onclick:()=>{loadHero(x.id).then(()=>{const tb=(x.b||[]).slice().sort((a,b)=>b.m-a.m).find(b=>b.ao&&b.ao.length);
          if(!tb){toast("No hay un orden de la comunidad para "+x.n);return;}P.ao=aoClean(tb.ao.map(z=>z[0]));onChange();draw();toast("Orden de “"+tb.n+"”");}).catch(()=>toast("No se pudo cargar"));}},"Usar el más popular")));
  }
  draw();return box;
}
function viewPlanner(){
  const app=$("#app");app.replaceChildren();
  const P=st.plan;if(!HMAP.has(P.h))P.h=HEROES[0].id;if(!Array.isArray(P.ao))P.ao=[];
  app.append(h("div",{class:"intro"},
    h("div",null,h("h1",{"data-eyebrow":"Herramienta"},"Crear build"),h("p",null,"Arma tu build en 4 pasos: elige el héroe, agrega los items de cada etapa, marca el orden de habilidades y guárdala o compártela.")),
    h("div",{class:"src"},"Se guarda sola en este navegador mientras la armas.")));
  const step=(n,t,sub,...kids)=>h("section",{class:"card pl-step"},h("div",{class:"pl-sh"},h("span",{class:"pl-n"},h("i",null,String(n))),h("div",null,h("h2",null,t),sub?h("p",null,sub):null)),...kids);
  const s2=h("div"),s3=h("div"),s4=h("div");
  const heroName=h("b",{class:"pl-hn"});
  app.append(
    step(1,"Elige tu héroe",null,heroPicker(P.h,false,id=>{if(id===P.h)return;const had=P.ao.length;P.h=id;P.ao=[];save();drawAll();if(had)toast("Se reinició el orden de habilidades");})),
    step(2,"Agrega los items","Elige la etapa y toca los items de la tienda. Toca un item de tu build para quitarlo. Pasa el mouse sobre cualquiera para ver qué hace.",s2),
    step(3,"Orden de habilidades","Toca una casilla para poner esa habilidad en ese paso: la primera vez es el desbloqueo y las siguientes son mejoras (cuestan 1, 2 y 5 puntos). Toca una casilla marcada para quitarla.",s3),
    step(4,"Guarda y comparte",null,s4));
  function drawAll(){save();drawItems();drawAbil();drawSave();}
  // ---- paso 2: etapas + tienda
  const pq=h("input",{type:"search",placeholder:"Buscar item…","aria-label":"Buscar item en la tienda",class:"tin"});
  const ptabs=h("div",{class:"seg",role:"group","aria-label":"Categoría"},SLOT_ORDER.map(sl=>h("button",{"aria-pressed":String(st.pslot===sl),onclick:e=>{st.pslot=sl;save();ptabs.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b===e.currentTarget)));drawPal();}},SLOT[sl])));
  const pal=h("div",{class:"pal"}),buildBox=h("div",{class:"pl-left"});
  const shopHead=h("div",{class:"pl-shoph"});
  s2.append(h("div",{class:"plgrid"},buildBox,h("div",{class:"pl-right"},shopHead,ptabs,pq,pal)));
  function addItem(id){if(P.it.some(z=>z[0]===id)){P.it=P.it.filter(z=>z[0]!==id);drawItems();drawPal();return;}
    if(P.it.length>=MAXI){toast("Ya usaste los "+MAXI+" espacios");return;}P.it.push([id,P.stage]);save();drawItems();drawPal();}
  function drawItems(){
    const x=HMAP.get(P.h);buildBox.replaceChildren();
    shopHead.replaceChildren(h("h3",null,"Tienda"),h("span",{class:"pl-to"},"Agregando a: ",h("b",null,(STAGES.find(s=>s[0]===P.stage)||STAGES[0])[2])));
    buildBox.append(h("div",{class:"plstages"},STAGES.map(([k,t,s])=>{const L=P.it.filter(z=>z[1]===k);
      return h("div",{class:"plst"+(P.stage===k?" on":""),role:"button",tabindex:"0","aria-pressed":String(P.stage===k),onclick:e=>{if(e.target.closest(".ico"))return;P.stage=k;save();drawItems();},
        onkeydown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();P.stage=k;save();drawItems();}}},
        h("div",{class:"stg-h"},h("span",{class:"eyebrow"},s),h("b",null,t),P.stage===k?h("span",{class:"pl-act"},"Agregando aquí"):null),
        h("div",{class:"plits"},L.length?L.map(([i])=>{const it=ITEMS.get(i);return h("button",{class:"ico "+it.slot,"data-item":i,"aria-label":"Quitar "+it.n,onclick:()=>{P.it=P.it.filter(z=>z[0]!==i);save();drawItems();drawPal();}},it.img?h("img",{src:it.img,alt:""}):"",h("i",{class:"pl-x","aria-hidden":"true"},ico("x")));}):h("span",{class:"when"},P.stage===k?"Toca items de la tienda":"Vacío · toca para elegir")));})));
    const its=P.it.map(([i])=>ITEMS.get(i)).filter(Boolean);
    const cost=its.reduce((s,i)=>s+(i.cost<9999?i.cost:0),0);
    const bySlot=SLOT_ORDER.map(sl=>its.filter(i=>i.slot===sl).reduce((s,i)=>s+(i.cost<9999?i.cost:0),0));
    const hw=wr(x.w,x.l);const st2=its.map(i=>x.it.find(r=>r.i===i.id)).filter(r=>r&&r.m>=300);
    const avg=st2.length?st2.reduce((s,r)=>s+wr(r.w,r.l),0)/st2.length:null;
    buildBox.append(h("div",{class:"plsum"},
      h("div",{class:"statrow",style:"margin-top:0"},
        h("div",null,h("div",{class:"k"},"Items"),h("div",{class:"v num"},its.length+" / "+MAXI)),
        h("div",null,h("div",{class:"k"},"Costo total"),h("div",{class:"v num"},fmtN(cost))),
        h("div",null,h("div",{class:"k"},"Winrate de estos items"),h("div",{class:"v num",style:avg!=null?`color:var(${avg>=hw?"--win":"--loss"})`:null},avg!=null?pct(avg):"—")),
        h("div",null,h("div",{class:"k"},"vs. "+x.n),h("div",{class:"v num"},avg!=null?sgn(avg-hw):"—"))),
      cost?h("div",{class:"slotbar",role:"img","aria-label":SLOT_ORDER.map((sl,i)=>SLOT[sl]+" "+fmtN(bySlot[i])).join(", ")},SLOT_ORDER.map((sl,i)=>bySlot[i]?h("i",{class:sl,style:`flex:${bySlot[i]}`}):null)):null,
      cost?h("div",{class:"legend2"},SLOT_ORDER.map((sl,i)=>h("span",null,h("i",{class:"sq "+sl}),SLOT[sl]+" "+fmtN(bySlot[i])))):null));
    const sug=x.it.filter(r=>ITEMS.has(r.i)&&!P.it.some(z=>z[0]===r.i)).sort((a,b)=>b.m-a.m).slice(0,10);
    if(sug.length)buildBox.append(h("div",{class:"pl-sug"},h("div",{class:"cap2"},"Lo que más compran con "+x.n),
      h("div",{class:"its"},sug.map(r=>{const it=ITEMS.get(r.i);return h("button",{class:"ico "+it.slot,"data-item":r.i,"aria-label":"Agregar "+it.n,onclick:()=>addItem(r.i)},it.img?h("img",{src:it.img,alt:""}):"");}))));
    buildBox.append(h("div",{class:"bact"},h("button",{class:"btn sm ghost",disabled:!P.it.length,onclick:()=>{P.it=[];save();drawItems();drawPal();}},"Quitar todos los items")));
  }
  function drawPal(){const q=norm(pq.value.trim());pal.replaceChildren();
    const L=[...ITEMS.values()].filter(i=>i.cost<9999&&(q?i._t.includes(q):i.slot===st.pslot));
    for(const t of [1,2,3,4,5]){const T=L.filter(i=>i.tier===t).sort((a,b)=>a.slot.localeCompare(b.slot)||a.n.localeCompare(b.n,"es"));if(!T.length)continue;
      pal.append(h("div",{class:"pal-t"},h("span",{class:"troman"},ROM[t]),fmtN(T[0].cost)+" almas"),
        h("div",{class:"its"},T.map(i=>{const on=P.it.some(z=>z[0]===i.id);return h("button",{class:"ico "+i.slot+(on?" picked":""),"data-item":i.id,"aria-pressed":String(on),"aria-label":(on?"Quitar ":"Agregar ")+i.n,onclick:()=>addItem(i.id)},i.img?h("img",{src:i.img,alt:""}):"",on?h("i",{class:"pl-ck","aria-hidden":"true"},"✓"):null);})));}
    if(!pal.childElementCount)pal.append(h("div",{class:"empty"},"Ningún item coincide."));}
  pq.oninput=drawPal;
  // ---- paso 3: habilidades
  function drawAbil(){const x=HMAP.get(P.h);s3.replaceChildren(abilityEditor(x,P,()=>{save();}));}
  // ---- paso 4: guardar y compartir
  function drawSave(){
    const x=HMAP.get(P.h);s4.replaceChildren();
    const name=h("input",{type:"text",class:"tin",value:P.name||"",placeholder:"Nombre de tu build (ej. "+x.n+" espiritual)","aria-label":"Nombre de la build",maxlength:40});
    name.oninput=()=>{P.name=name.value;save();};
    const imp=h("input",{type:"text",class:"tin",placeholder:"Pega un código DLK1-…","aria-label":"Código de build"});
    s4.append(h("div",{class:"pl-save"},h("label",{class:"pl-lbl"},"Nombre",name),
      h("div",{class:"cta"},
        h("button",{class:"btn primary",onclick:()=>{if(!P.it.length){toast("Agrega al menos un item");return;}st.myb.unshift({n:P.name||("Mi build de "+x.n),h:P.h,it:P.it.slice(),ao:P.ao.slice(),t:Date.now()});st.myb=st.myb.slice(0,30);save();toast("Guardada en tus builds");drawSaved();}},"Guardar en mis builds"),
        h("button",{class:"btn",onclick:()=>shareSheet("Pásale este código a alguien: lo pega en “Importar” y le aparece tu build.",(P.name?P.name+" · ":"")+x.n+" · DLK.GG\n"+planCode(P),location.origin+"/crear-build/?b="+encodeURIComponent(planCode(P)))},"Compartir"),
        h("button",{class:"btn ghost",onclick:()=>{P.it=[];P.ao=[];P.name="";drawAll();drawPal();toast("Build vacía");}},"Empezar de cero")),
      h("div",{class:"impr"},imp,h("button",{class:"btn sm",onclick:()=>{const m=String(imp.value).match(/DLK1-[0-9]+-[0-9a-z.]*(?:-[0-3]+)?/i);const p=m&&parseCode(m[0]);if(!p){toast("Ese código no es válido");return;}Object.assign(P,p);viewPlanner();toast("Build importada");}},"Importar"))));
    const saved=h("div");s4.append(saved);
    function drawSaved(){saved.replaceChildren();if(!st.myb.length)return;
      saved.append(h("h3",{class:"sec-h"},"Mis builds"),h("div",{class:"mybl"},st.myb.map((b,i)=>{const y=HMAP.get(b.h);if(!y)return null;
        const c=b.it.reduce((s,[id])=>{const it=ITEMS.get(id);return s+(it&&it.cost<9999?it.cost:0);},0);
        return h("div",{class:"myb card"},heroAv(y,true),h("div",{style:"min-width:0;flex:1"},h("b",null,b.n),h("div",{class:"when num"},y.n+" · "+b.it.length+" items · "+fmtN(c)+" almas"+(b.ao&&b.ao.length?" · habilidades":""))),
          h("button",{class:"btn sm",onclick:()=>{st.plan={h:b.h,it:b.it.slice(),ao:(b.ao||[]).slice(),stage:"1",name:b.n};save();viewPlanner();window.scrollTo({top:0,behavior:"smooth"});}},"Abrir"),
          h("button",{class:"btn sm ghost",onclick:()=>{st.myb.splice(i,1);save();drawSaved();}},"Borrar"));})));}
    drawSaved();
  }
  drawAll();drawPal();
}

/* ---------- FAVORITES ---------- */
function viewFavs(){
  const app=$("#app");app.replaceChildren();
  app.append(h("div",{class:"intro"},h("div",null,h("h1",{"data-eyebrow":"Tu colección"},"Favoritos"),h("p",null,"Tus héroes y builds guardados, y las builds que armaste en el creador. Se guardan solo en este navegador, así que no aparecen en tu otro celular o computadora. Para pasar una build, usa su código de Compartir."))));
  const fh=st.fav.h.map(id=>HMAP.get(id)).filter(Boolean);
  app.append(h("h3",{class:"sec-h"},"Héroes"));
  app.append(fh.length?h("div",{class:"favgrid"},fh.map(x=>h("a",{class:"hl-card",href:"#h-"+x.id,style:x.col?`--hc:${x.col}`:null},h("span",{class:"tpic"},x.img?h("img",{src:x.img,alt:""}):null),h("span",null,h("span",{class:"nm",style:"display:block"},x.n),h("span",{class:"sm num"},"Winrate ",wrSpan(x.w,x.l)))))):
    h("div",{class:"empty"},h("p",null,"Todavía no tienes héroes favoritos. Entra a un héroe y toca ★ Favorito."),h("a",{class:"btn sm",href:"#heroes"},"Ver héroes")));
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
const NAVI={"overlay": ["<rect x=\"3\" y=\"4\" width=\"18\" height=\"12\" rx=\"1\"/><path d=\"M8 20h8M12 16v4\"/><circle cx=\"17.5\" cy=\"7.5\" r=\"1.2\"/>", "Tu rango y partidas en tu stream"], "items": ["<path d=\"M9 3h6M10 3v5L5 18a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-10V3\"/><path d=\"M7.5 14h9\"/>", "Toda la tienda, por categoría"], "ranked": ["<path d=\"M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z\"/><path d=\"M8.5 12l3.5-3 3.5 3M8.5 15.5l3.5-3 3.5 3\"/>", "Tablas de las 5 regiones"], "mapa": ["<path d=\"M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z\"/><path d=\"M9 4v14M15 6v14\"/>", "Campamentos, jefes y tiempos"], "wiki": ["<path d=\"M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5z\"/><path d=\"M12 6v14.5\"/>", "Mecánicas y guías del juego"], "draft": ["<path d=\"M4 4l9 9M4 4h4M4 4v4M20 4l-9 9M20 4h-4M20 4v4\"/><path d=\"M7 14l3 3M14 17l3-3M6 18l2 2M18 18l-2 2\"/>", "Arma tu equipo y mide la ventaja"], "builds": ["<path d=\"M5 4h11l3 3v13H5z\"/><path d=\"M8 10h8M8 14h8M8 18h5\"/>", "Comunidad, pros y las tuyas"], "favoritos": ["<path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z\"/>", "Tus héroes y builds guardados"], "privacidad": ["<rect x=\"5\" y=\"10\" width=\"14\" height=\"10\" rx=\"1\"/><path d=\"M8 10V7a4 4 0 0 1 8 0v3\"/>", "Qué datos guardamos"]};
function navIco(k){const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");s.innerHTML=NAVI[k]?NAVI[k][0]:"";return s;}
function moreSheet(){
  const L=[["items","Items"],["builds","Builds"],["draft","Draft"],["ranked","Ranked"],["mapa","Mapa"],["wiki","Wiki"],["overlay","Overlays","/overlay/crear/"],["favoritos","Favoritos"],["privacidad","Privacidad"]];
  openSheet("Más secciones",h("div",{class:"morel"},L.map(([k,t,u])=>h("a",{href:u||"#"+k,onclick:closeSheet},navIco(k),h("span",{class:"nm-tx"},h("b",null,t),NAVI[k]?h("small",null,NAVI[k][1]):null))),canInstall()?h("button",{class:"btn primary",style:"margin-top:10px",onclick:()=>{closeSheet();doInstall();}},"Instalar app"):null));
}
