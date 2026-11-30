import json,sys
D=sys.argv[1]; OUT=sys.argv[2]
m=json.load(open(D+'/map.json')); R=m['radius']
P=lambda x:[round(x['left_relative'],4),round(x['top_relative'],4)]
E=m['entities']
def cat(lst): return [P(x) for x in lst]
camps={k:[P(c) for c in m['neutral_camps'] if c['kind']==k] for k in ['weak','medium','strong','vault']}
zl=[]
for z in m['zipline_paths']:
    ox,oy,_=z['origin']
    for key in ('P0_points','P1_points','P2_points'):
        pts=z.get(key) or []
        if pts: zl.append({'c':z.get('color','#29b1cc'),'p':[[round(.5+(ox+p[0])/(2*R),4),round(.5-(oy+p[1])/(2*R),4)] for p in pts]}); break
def tgt(x):
    t=x.get('target'); 
    return [round(.5+t[0]/(2*R),4),round(.5-t[1]/(2*R),4)] if t else None
layers=[
 {'id':'weak','n':'Campamentos pequeños','g':'Campamentos','icon':'neutral_small','pts':camps['weak'],'first':120,'every':85,'d':'Enemigos neutrales débiles. Buena fuente de almas al inicio.'},
 {'id':'medium','n':'Campamentos medianos','g':'Campamentos','icon':'neutral_medium','pts':camps['medium'],'first':300,'every':290,'d':'Neutrales de nivel medio.'},
 {'id':'strong','n':'Campamentos grandes','g':'Campamentos','icon':'neutral_large','pts':camps['strong'],'first':480,'every':335,'d':'Neutrales fuertes con muchas almas.'},
 {'id':'vault','n':'Bóvedas (Sacrificio del pecador)','g':'Campamentos','icon':'neutral_vault','pts':camps['vault'],'first':480,'every':300,'d':'Máquina que suelta almas al golpearla.'},
 {'id':'midboss','n':'Jefe central','g':'Objetivos','shape':'boss','icon':'mi_boss','pts':[[0.5,0.5]],'first':0,'every':420,'d':'El jefe del centro del mapa. Al morir suelta el Rejuvenecedor para el equipo que lo remata.','firstTxt':'Desde el inicio'},
 {'id':'buffs','n':'Mejoras de los puentes','g':'Objetivos','shape':'buff','pts':cat(E.get('bridge_buffs',[])),'first':300,'every':300,'d':'Mejora temporal (arma, espíritu, vitalidad, movimiento…) que aparece en los puentes.'},
 {'id':'urn','n':'Urna de almas','g':'Objetivos','shape':'urn','icon':'mi_urn','pts':cat(E.get('soul_urn_spawns',[])),'first':None,'every':None,'d':'Puntos donde puede aparecer la urna; llévala a la base enemiga para ganar almas.'},
 {'id':'statues','n':'Estatuas doradas','g':'Rompibles','shape':'statue','pts':cat(E.get('golden_statues',[])),'first':180,'every':180,'d':'Al romperlas dan almas o una mejora permanente pequeña.'},
 {'id':'crates','n':'Cajas de madera','g':'Rompibles','shape':'crate','pts':cat(E.get('crates',[])),'first':180,'every':180,'d':'Rompibles con almas o mejoras de corta duración.'},
 {'id':'tough','n':'Cajas reforzadas','g':'Rompibles','shape':'tough','pts':cat(E.get('tough_crates',[])),'first':180,'every':180,'d':'Solo se rompen con golpes cuerpo a cuerpo pesados.'},
 {'id':'snacks','n':'Bocadillos curativos','g':'Rompibles','shape':'heal','pts':cat(E.get('healing_snacks',[])),'first':180,'every':120,'d':'Recuperan vida al recogerlos.'},
 {'id':'shops','n':'Tiendas','g':'Utilidad','shape':'shop','icon':'mi_shop','pts':cat(E.get('shops',[])),'first':0,'every':0,'d':'Tiendas de línea, de base y secretas.','firstTxt':'Siempre disponibles'},
 {'id':'tele','n':'Teletransportadores','g':'Utilidad','shape':'tele','pts':cat(E.get('teleporters',[])),'links':[[P(x),tgt(x)] for x in E.get('teleporters',[]) if tgt(x)],'first':0,'every':0,'d':'Conectan los dos lados del mapa.','firstTxt':'Siempre disponibles'},
 {'id':'zip','n':'Tirolesas de línea','g':'Utilidad','shape':'line','lines':zl,'pts':[],'first':0,'every':0,'d':'Recorren cada una de las tres líneas.','firstTxt':'Siempre disponibles'},
 {'id':'pads','n':'Plataformas de salto','g':'Utilidad','shape':'pad','pts':cat(E.get('bounce_pads',[])),'first':0,'every':0,'d':'Te impulsan hacia otro punto.','firstTxt':'Siempre disponibles'},
 {'id':'ropes','n':'Cuerdas para escalar','g':'Utilidad','shape':'rope','pts':cat(E.get('climb_ropes',[])),'first':0,'every':0,'d':'Suben a techos y zonas altas.','firstTxt':'Siempre disponibles'},
 {'id':'veils','n':'Velos cósmicos','g':'Utilidad','shape':'veil','pts':cat(E.get('cosmic_veils',[])),'first':0,'every':0,'d':'Cortinas que bloquean la visión.','firstTxt':'Siempre disponibles'},
]
for L in layers: L['c']=len(L['pts']) if L['pts'] else len(L.get('lines',[]))
json.dump({'layers':layers},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
print({L['id']:L['c'] for L in layers})
