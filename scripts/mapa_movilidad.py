"""Actualiza las capas de movilidad y curación de sitio/map.json con datos reales.

Uso:  python3 scripts/mapa_movilidad.py [ruta/map.json de la API]
Sin argumento descarga https://api.deadlock-api.com/v1/assets/map.

- Agrega los destinos de las plataformas de salto (flechas en el mapa).
- Reacomoda las capas en los grupos "Movilidad" y "Curación".
No toca las demás capas.
"""
import json, os, sys, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'sitio', 'map.json')

if len(sys.argv) > 1:
    api = json.load(open(sys.argv[1], encoding='utf-8'))
else:
    req = urllib.request.Request('https://api.deadlock-api.com/v1/assets/map', headers={'User-Agent': 'dlkgg-mapa'})
    api = json.load(urllib.request.urlopen(req, timeout=60))

R = api['radius']
E = api['entities']
P = lambda x: [round(x['left_relative'], 4), round(x['top_relative'], 4)]
def tgt(x):
    t = x.get('target')
    return [round(.5 + t[0] / (2 * R), 4), round(.5 - t[1] / (2 * R), 4)] if t else None
def enlaces(lst):
    return [[P(x), tgt(x)] for x in lst if tgt(x)]

d = json.load(open(SALIDA, encoding='utf-8'))
por_id = {L['id']: L for L in d['layers']}

cambios = {
    'zip':   {'g': 'Movilidad', 'n': 'Tirolesas de línea', 'd': 'Recorren cada una de las tres líneas, desde la base hasta el frente.'},
    'tele':  {'g': 'Movilidad', 'n': 'Teletransportadores', 'pts': [P(x) for x in E.get('teleporters', [])], 'links': enlaces(E.get('teleporters', [])),
              'd': 'Conectan los dos lados del mapa. La línea punteada marca a dónde te mandan.'},
    'pads':  {'g': 'Movilidad', 'n': 'Plataformas de salto', 'pts': [P(x) for x in E.get('bounce_pads', [])], 'links': enlaces(E.get('bounce_pads', [])),
              'd': 'Te lanzan por el aire. La flecha marca hacia dónde caes.'},
    'ropes': {'g': 'Movilidad', 'n': 'Cuerdas para escalar', 'pts': [P(x) for x in E.get('climb_ropes', [])],
              'd': 'Suben a techos y zonas altas.'},
    'snacks': {'g': 'Curación', 'n': 'Orbes de curación', 'pts': [P(x) for x in E.get('healing_snacks', [])],
               'd': 'Bocadillos curativos: recuperan vida al recogerlos.'},
}
for k, v in cambios.items():
    if k in por_id:
        por_id[k].update(v)

# Orden: los grupos aparecen en el panel en el orden de su primera capa
orden = ['weak', 'medium', 'strong', 'vault', 'midboss', 'buffs', 'urn',
         'zip', 'tele', 'pads', 'ropes', 'snacks',
         'statues', 'crates', 'tough', 'shops', 'veils']
d['layers'] = [por_id[i] for i in orden if i in por_id] + [L for L in d['layers'] if L['id'] not in orden]
for L in d['layers']:
    L['c'] = len(L['pts']) if L['pts'] else len(L.get('lines', []))

json.dump(d, open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print({L['id']: (L['g'], L['c'], len(L.get('links', []))) for L in d['layers']})
