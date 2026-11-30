"""Actualiza los datos de DLK.GG desde deadlock-api.com.

Uso:
  python scripts/actualizar.py --modo ligero   # cada 3 horas: winrates, tier list, counters, ranked...
  python scripts/actualizar.py --modo diario   # una vez al día: lo ligero + builds, partidas e items por minuto

Solo usa la biblioteca estándar de Python. Trabaja sobre los archivos de la carpeta sitio/.
Si una sección falla, conserva los datos anteriores de esa sección y sigue con las demás.
Las imágenes y los textos de héroes, items y habilidades no se tocan: solo cambian con un parche
grande y se regeneran con los scripts completos (process*.py).
"""
import argparse, glob, html, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timezone

API = 'https://api.deadlock-api.com/v1'
ROOT = os.environ.get('DLK_SITIO') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sitio')
UA = 'DLK.GG-actualizador/1.0 (+https://github.com/MkClxwnn/DLKGG)'
NOW = int(time.time())
REG = ['Europe', 'Asia', 'NAmerica', 'SAmerica', 'Oceania']
BR = [('b1', 'Iniciado a Alquimista', 1, 3), ('b2', 'Arcano a Emisario', 4, 6), ('b3', 'Arconte y Oráculo', 7, 8), ('b4', 'Fénix o más', 9, 11)]
PHASE_CUTS = (1860, 2340)  # inicio < 31 min, mitad 31-39 min, final > 39 min
R_MAP = 10752
problemas = []


def log(*a):
    print(*a, flush=True)


def get(path, params=None, tries=4, timeout=90):
    url = (path if path.startswith('http') else API + path) + ('?' + urllib.parse.urlencode(params, doseq=True) if params else '')
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code in (400, 404): raise
            wait = 5 * (i + 1) * (3 if e.code == 429 else 1)
        except Exception:
            wait = 5 * (i + 1)
        if i < tries - 1: time.sleep(wait)
    raise RuntimeError('sin respuesta: ' + url)


def seccion(nombre):
    def deco(fn):
        def run(*a, **k):
            t = time.time()
            try:
                r = fn(*a, **k); log(f'  ok  {nombre} ({time.time() - t:.0f} s)'); return r
            except Exception as e:
                problemas.append(f'{nombre}: {e}'); log(f'  !!  {nombre} falló, se conservan los datos anteriores: {e}')
        return run
    return deco


def load(p): return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))


def dump(p, obj, lines=False):
    full = os.path.join(ROOT, p)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8') as f:
        if lines: f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in obj) + '\n]\n')
        else: json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


# ---------------------------------------------------------------- estado actual
core = load('core.json')
meta = next(r for r in core if r['rt'] == 'meta')
HEROES = {r['id']: r for r in core if r['rt'] == 'hero'}
ITEMS = {r['id']: r for r in core if r['rt'] == 'item'}
HFILE = {hid: load(f'hero/{hid}.json') for hid in HEROES if os.path.exists(os.path.join(ROOT, f'hero/{hid}.json'))}
P = int(meta.get('patch', {}).get('d') or meta.get('since'))


def tiers(rows, K, bans=None):
    rows = [r for r in rows if r['hero_id'] in HEROES]
    total = sum(r['matches'] for r in rows) / 12
    out = []
    for r in rows:
        w, l = r['wins'], r['losses']; m = w + l
        b = (bans or {}).get(r['hero_id'])
        out.append({'h': r['hero_id'], 'w': w, 'l': l, 'm': m, 'pr': m / total if total else 0, 'adj': (w + .5 * K) / (m + K) if m else .5,
                    'ban': (b['bans'] / b['matches']) if b and b.get('matches') else None,
                    'k': r.get('total_kills', 0), 'de': r.get('total_deaths', 0), 'as': r.get('total_assists', 0), 'dmg': r.get('total_player_damage', 0), 'nw': r.get('total_net_worth', 0)})
    out.sort(key=lambda x: -x['adj'])
    cuts = [('S', .12), ('A', .34), ('B', .66), ('C', .88), ('D', 1.01)]
    for i, x in enumerate(out): x['t'] = next(t for t, c in cuts if (i + .5) / len(out) < c)
    return out


def set_tier(mode, rows, **extra):
    global core
    rec = {'rt': 'tier', 'mode': mode, 'since': P, 'rows': rows, **extra}
    for i, r in enumerate(core):
        if r['rt'] == 'tier' and r.get('mode') == mode: core[i] = rec; return
    core.append(rec)


# ---------------------------------------------------------------- parche y notas
EN = {}


@seccion('parches y notas por héroe')
def parches():
    global P
    for h in get('/assets/heroes', {'only_active': 'true', 'language': 'english'}): EN[h['id']] = h['name']
    pats = []
    for p in get('https://api.deadlock-api.com/v2/patches'):
        txt = html.unescape(re.sub(r'<[^>]+>', '\n', p.get('content') or ''))
        lines = [x for x in (re.sub(r'\s+', ' ', y).strip(' -•\t') for y in txt.split('\n')) if x]
        d = int(datetime.strptime(p['pub_date'], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc).timestamp())
        pats.append({'n': p['title'].strip(), 'd': d, 'u': p.get('link'), 'lines': lines})
    pats.sort(key=lambda p: -p['d'])
    names = [re.escape(n) for n in EN.values()]
    hero_re = re.compile(r'^(' + '|'.join(names) + r')\s*:', re.I)
    # parche grande nuevo = más reciente que el actual, no "Minor" y con cambios a 8 o más héroes
    for p in pats:
        if p['d'] <= P: break
        touched = {hero_re.match(x).group(1).lower() for x in p['lines'] if hero_re.match(x)}
        if 'minor' not in p['n'].lower() and len(touched) >= 8:
            log(f'  ** parche grande nuevo: {p["n"]}')
            meta['patch'] = {'n': p['n'], 'd': p['d'], 'u': p['u']}; P = p['d']; break
    meta['_pats'] = pats
    for hid, det in HFILE.items():
        name = EN.get(hid)
        if not name: continue
        pat = re.compile(r'^' + re.escape(name) + r'\s*:', re.I); out = []
        for p in pats:
            ls = [pat.sub('', x).strip() for x in p['lines'] if pat.match(x)]
            if ls: out.append({'n': p['n'], 'd': p['d'], 'u': p['u'], 'l': ls[:14]})
            if len(out) >= 5: break
        det['pn'] = out


# ---------------------------------------------------------------- héroes y tier list
@seccion('winrate de héroes y tier list')
def heroes_tier():
    rows = get('/analytics/hero-stats', {'min_unix_timestamp': P})
    bans = {r['hero_id']: r for r in get('/analytics/hero-ban-stats', {'min_unix_timestamp': P})}
    for r in rows:
        h = HEROES.get(r['hero_id'])
        if h: h.update(w=r['wins'], l=r['losses'], m=r['matches'], k=r.get('total_kills', 0), de=r.get('total_deaths', 0), **{'as': r.get('total_assists', 0)}, nw=r.get('total_net_worth', 0), dmg=r.get('total_player_damage', 0))
    set_tier('all', tiers(rows, 3000, bans))
    # cómo juegan los Eternos a cada héroe, contra el promedio de todos los rangos
    CMP = ('total_kills', 'total_deaths', 'total_assists', 'total_net_worth', 'total_player_damage', 'total_player_damage_taken', 'total_last_hits', 'total_boss_damage')
    try:
        et = {r['hero_id']: r for r in get('/analytics/hero-stats', {'min_unix_timestamp': P, 'min_average_badge': 110})}
    except Exception:
        et = {}
    for r in rows:
        e2 = et.get(r['hero_id'])
        if r['hero_id'] in HFILE and e2 and e2.get('matches') and r.get('matches'):
            HFILE[r['hero_id']]['cmp'] = {'n': e2['matches'], 'e': [round(e2.get(f, 0) / e2['matches'], 2) for f in CMP], 'a': [round(r.get(f, 0) / r['matches'], 2) for f in CMP]}


@seccion('tier list por rango')
def por_rango():
    agg = {}
    for r in get('/analytics/hero-stats', {'min_unix_timestamp': P, 'bucket': 'avg_badge'}):
        t = r['bucket'] // 10
        for k, _, lo, hi in BR:
            if lo <= t <= hi:
                a = agg.setdefault(k, {}).setdefault(r['hero_id'], {'hero_id': r['hero_id'], 'wins': 0, 'losses': 0, 'matches': 0, 'total_kills': 0, 'total_deaths': 0, 'total_assists': 0, 'total_player_damage': 0, 'total_net_worth': 0})
                for f in ('wins', 'losses', 'matches', 'total_kills', 'total_deaths', 'total_assists', 'total_player_damage', 'total_net_worth'): a[f] += r.get(f, 0) or 0
    for k, name, lo, hi in BR:
        if agg.get(k): set_tier(k, tiers(list(agg[k].values()), 1500), name=name, lo=lo, hi=hi)
    for hid, h in HEROES.items():
        h['rk'] = [[agg.get(k, {}).get(hid, {}).get('wins', 0), agg.get(k, {}).get(hid, {}).get('losses', 0)] for k, *_ in BR]
    meta['br'] = [[k, n, lo, hi] for k, n, lo, hi in BR]


@seccion('fuerza por etapa de la partida')
def fases():
    a, b = PHASE_CUTS
    q = {'e': {'max_duration_s': a - 1}, 'm': {'min_duration_s': a, 'max_duration_s': b - 1}, 'l': {'min_duration_s': b}}
    res = {k: {r['hero_id']: [r['wins'], r['losses']] for r in get('/analytics/hero-stats', {'min_unix_timestamp': P, **v})} for k, v in q.items()}
    for hid, h in HEROES.items():
        ph = {k: res[k][hid] for k in res if hid in res[k]}
        h['ph'] = ph
        if hid in HFILE: HFILE[hid]['ph'] = ph


@seccion('tendencia semanal')
def semanas():
    rows = get('/analytics/hero-stats', {'min_unix_timestamp': NOW - 17 * 7 * 86400, 'bucket': 'start_time_week'})
    allw = sorted({r['bucket'] for r in rows})
    weeks = [w for w in allw if w + 7 * 86400 <= NOW][-14:]
    tr = {}
    for r in rows:
        if r['bucket'] in weeks: tr.setdefault(r['hero_id'], {})[r['bucket']] = [r['wins'], r['losses']]
    for hid, h in HEROES.items(): h['tr'] = [tr.get(hid, {}).get(w, [0, 0]) for w in weeks]
    meta['weeks'] = weeks
    pats = meta.get('_pats')
    if pats and weeks: meta['pmark'] = [{'n': p['n'], 'd': p['d']} for p in pats if p['d'] >= weeks[0] and len(p['lines']) > 15]


# ---------------------------------------------------------------- items
@seccion('winrate de items')
def items():
    for r in get('/analytics/item-stats', {'min_unix_timestamp': P}):
        it = ITEMS.get(r['item_id'])
        if it: it.update(w=r['wins'], l=r['losses'], m=r['matches'], bt=round(r.get('avg_buy_time_s') or 0))


@seccion('items por héroe')
def items_heroe():
    by = {}
    for r in get('/analytics/item-stats', {'bucket': 'hero', 'min_matches': 200, 'min_unix_timestamp': P}, timeout=180):
        if r['item_id'] in ITEMS: by.setdefault(r['bucket'], []).append({'i': r['item_id'], 'w': r['wins'], 'l': r['losses'], 'm': r['matches'], 't': round(r.get('avg_buy_time_s') or 0)})
    for hid, h in HEROES.items():
        if hid in by:
            L = sorted(by[hid], key=lambda r: -r['m'])[:60]
            h['it'] = L
            if hid in HFILE: HFILE[hid]['it'] = L


@seccion('items según el minuto (por héroe)')
def items_minuto():
    win = {'1': {'max_bought_at_s': 599}, '2': {'min_bought_at_s': 600, 'max_bought_at_s': 1199}, '3': {'min_bought_at_s': 1200}}
    fallos = 0
    for hid in HFILE:
        out = {}
        for k, v in win.items():
            try: rows = get('/analytics/item-stats', {'hero_id': hid, 'min_unix_timestamp': P, 'min_matches': 50, **v})
            except Exception: fallos += 1; out = None; break
            rows = [[r['item_id'], r['wins'], r['losses']] for r in rows if r['item_id'] in ITEMS and ITEMS[r['item_id']].get('cost') and r['wins'] + r['losses'] >= 300]
            out[k] = sorted(rows, key=lambda x: -(x[1] + x[2]))[:40]
            time.sleep(.4)
        if out: HFILE[hid]['iw'] = out
    if fallos: problemas.append(f'items según el minuto: {fallos} héroes sin actualizar')


# ---------------------------------------------------------------- counters y sinergias
@seccion('counters, duelos de línea y sinergias')
def matchups():
    co, ln, sy = {}, {}, {}
    for r in get('/analytics/hero-counter-stats', {'min_unix_timestamp': P, 'same_lane_filter': 'false'}):
        if r['hero_id'] in HEROES and r['enemy_hero_id'] in HEROES: co.setdefault(r['hero_id'], []).append([r['enemy_hero_id'], r['wins'], r['matches_played']])
    for r in get('/analytics/hero-counter-stats', {'min_unix_timestamp': P, 'same_lane_filter': 'true'}):
        if r['hero_id'] in HEROES and r['enemy_hero_id'] in HEROES:
            m = r['matches_played'] or 1
            ln.setdefault(r['hero_id'], []).append([r['enemy_hero_id'], r['wins'], r['matches_played'], round((r['networth'] - r['enemy_networth']) / m), round((r['kills'] - r['enemy_kills']) / m, 2)])
    for r in get('/analytics/hero-synergy-stats', {'min_unix_timestamp': P}):
        a, b = r['hero_id1'], r['hero_id2']
        if a in HEROES and b in HEROES:
            sy.setdefault(a, []).append([b, r['wins'], r['matches_played']]); sy.setdefault(b, []).append([a, r['wins'], r['matches_played']])
    for hid, det in HFILE.items():
        if co.get(hid): det['co'] = co[hid]
        if ln.get(hid): det['ln'] = ln[hid]
        if sy.get(hid): det['sy'] = sy[hid]


# ---------------------------------------------------------------- ranked
@seccion('tablas de ranked (top 100 por región)')
def ranked():
    for reg in REG:
        e = get(f'/leaderboard/{reg}').get('entries') or []
        if not e: continue
        rec = {'rt': 'lb', 'reg': reg, 'top': [{'r': x['rank'], 'n': x.get('account_name') or '—', 'h': (x.get('top_hero_ids') or [])[:3]} for x in e[:100]]}
        for i, r in enumerate(core):
            if r['rt'] == 'lb' and r['reg'] == reg: core[i] = rec; break
        else: core.append(rec)
        time.sleep(.5)


# ---------------------------------------------------------------- builds (diario)
def clean(s):
    if not s: return ''
    s = re.sub(r'<span class="highlight">(.*?)</span>', r'⟦\1⟧', s, flags=re.S)
    s = re.sub(r'<br\s*/?>', ' ', s); s = re.sub(r'<[^>]+>', '', s); s = re.sub(r'\{[gs]:[^}]*\}', '', s)
    return re.sub(r'\s+', ' ', s.replace('\xa0', ' ')).strip()


def parse_build(bj, sig, r):
    hb = bj['hero_build']; cats = []
    for c in (hb.get('details') or {}).get('mod_categories') or []:
        ids = [m['ability_id'] for m in c.get('mods') or [] if m.get('ability_id') in ITEMS]
        if ids: cats.append({'n': clean(c.get('name'))[:60] or 'Items', 'i': ids})
    ao, lv = [], [0, 0, 0, 0]
    for cc in ((hb.get('details') or {}).get('ability_order') or {}).get('currency_changes') or []:
        aid = cc.get('ability_id')
        if aid not in sig or (cc.get('delta') or 0) >= 0: continue
        k = sig.index(aid)
        if cc.get('currency_type') == 2: ao.append([k, 0])
        elif cc.get('currency_type') == 1 and lv[k] < 3: lv[k] += 1; ao.append([k, lv[k]])
    return {'ao': ao, 'id': r['hero_build_id'], 'n': clean(hb.get('name'))[:90] or f"Build {r['hero_build_id']}", 'd': clean(hb.get('description'))[:360],
            'v': hb.get('version'), 'u': hb.get('last_updated_timestamp'), 'w': r['wins'], 'l': r['losses'], 'm': r['matches'], 'p': r['players'], 'c': cats}


@seccion('builds de la comunidad')
def builds():
    nuevas = 0
    for hid, det in HFILE.items():
        sig = [a['id'] for a in det.get('ab') or []]
        old = {b['id']: b for b in det.get('b') or []}
        rows = get(f'/analytics/hero-build-stats/{hid}', {'min_unix_timestamp': NOW - 30 * 86400})
        rows = sorted(rows, key=lambda r: -r['matches'])[:10]
        out = []
        for r in rows:
            b = old.get(r['hero_build_id'])
            if b:
                b = dict(b, w=r['wins'], l=r['losses'], m=r['matches'], p=r['players'])
            else:
                try:
                    bj = get('/builds', {'build_id': r['hero_build_id'], 'only_latest': 'true'})
                    if not bj: continue
                    b = parse_build(bj[0], sig, r); nuevas += 1; time.sleep(.3)
                except Exception: continue
            out.append(b)
        if out:
            det['b'] = out; HEROES[hid]['nb'] = len(out)
        time.sleep(.3)
    log(f'      builds nuevas descargadas: {nuevas}')


# ---------------------------------------------------------------- partidas recientes (diario)
def ts(s):
    if isinstance(s, (int, float)): return int(s)
    return int(datetime.strptime(s, '%Y-%m-%d %H:%M:%S').replace(tzinfo=timezone.utc).timestamp())


def ability_order(items, sig):
    out, lv = [], [0, 0, 0, 0]
    for it in sorted(items or [], key=lambda x: x['game_time_s']):
        if it['item_id'] not in sig: continue
        k = sig.index(it['item_id'])
        if not it.get('upgrade_id'): out.append([k, 0])
        elif lv[k] < 3: lv[k] += 1; out.append([k, lv[k]])
    return out


def final_items(items):
    out = []
    for it in sorted(items or [], key=lambda x: x['game_time_s']):
        i = it['item_id']
        if i in ITEMS and not it.get('sold_time_s') and i not in out: out.append(i)
    return out[:14]


@seccion('últimas 30 partidas ranked por héroe')
def recientes():
    for hid, det in HFILE.items():
        sig = [a['id'] for a in det.get('ab') or []]
        ms = get('/matches/metadata', {'hero_ids': hid, 'order_by': 'start_time', 'order_direction': 'desc', 'limit': 30, 'min_unix_timestamp': NOW - 3 * 86400,
                                       'include_player_info': 'true', 'include_player_items': 'true', 'game_mode': 'normal', 'match_mode': 'ranked'}, timeout=120)
        rows = []
        for m in ms:
            p = next((q for q in m['players'] if q.get('hero_id') == hid), None)
            if not p: continue
            o = p.get('player_match_outcome')
            win = (o == 'Win') if o in ('Win', 'Loss') else (m.get('winning_team') == p.get('team'))
            team = p.get('team'); T0 = m.get('average_badge_team0') or 0; T1 = m.get('average_badge_team1') or 0
            rows.append({'id': m['match_id'], 't': ts(m['start_time']), 'd': m.get('duration_s', 0), 'r': 1 if win else 0, 'k': p.get('kills', 0), 'de': p.get('deaths', 0),
                         'a': p.get('assists', 0), 'nw': p.get('net_worth', 0), 'lv': p.get('player_level'), 'mo': 'R',
                         'b': m.get('average_badge') or max(T0, T1), 'bm': T0 if team == 'Team0' else T1, 'be': T1 if team == 'Team0' else T0,
                         'it': final_items(p.get('items')), 'al': [q['hero_id'] for q in m['players'] if q.get('team') == team and q is not p],
                         'en': [q['hero_id'] for q in m['players'] if q.get('team') != team], 'ao': ability_order(p.get('items'), sig)})
        if rows:
            rows.sort(key=lambda r: -r['t']); det['rc'] = rows[:30]
        time.sleep(.5)


def match_detail(resp, names):
    d = resp['match_info']
    ps, times = [], None
    for p in sorted(d['players'], key=lambda p: (p['team'], p['player_slot'])):
        hid = p['hero_id']; sig = [a['id'] for a in (HFILE.get(hid) or {}).get('ab') or []]
        its = [[it['item_id'], it['game_time_s'], it.get('sold_time_s') or 0] for it in sorted(p.get('items') or [], key=lambda x: x['game_time_s'])
               if it['item_id'] not in sig and it['item_id'] in ITEMS and ITEMS[it['item_id']].get('cost')]
        st = p.get('stats') or []
        if times is None or len(st) > len(times): times = [s['time_stamp_s'] for s in st]
        last = st[-1] if st else {}
        ps.append({'s': p['player_slot'], 'tm': p['team'], 'h': hid, 'a': p.get('account_id'), 'n': names.get(p.get('account_id')),
                   'k': p.get('kills', 0), 'de': p.get('deaths', 0), 'as': p.get('assists', 0), 'nw': p.get('net_worth', 0), 'lh': p.get('last_hits', 0), 'dn': p.get('denies', 0),
                   'lv': p.get('level', 0), 'ln': p.get('assigned_lane'), 'dmg': last.get('player_damage', 0), 'heal': last.get('player_healing', 0), 'tk': last.get('player_damage_taken', 0),
                   'obj': last.get('boss_damage', 0), 'it': its, 'ao': ability_order(p.get('items'), sig), 'nws': [s['net_worth'] for s in st],
                   'dt': [[x['game_time_s'], round(.5 + x['death_pos']['x'] / (2 * R_MAP), 4), round(.5 - x['death_pos']['y'] / (2 * R_MAP), 4), x.get('killer_player_slot')]
                          for x in (p.get('death_details') or []) if x.get('death_pos')], 'r': 1 if p['team'] == d['winning_team'] else 0})
    return {'id': d['match_id'], 't': d['start_time'], 'd': d['duration_s'], 'wt': d['winning_team'], 'b0': d.get('average_badge_team0') or 0, 'b1': d.get('average_badge_team1') or 0,
            'mo': d.get('match_mode'), 'ts': times or [], 'obj': [[o['team'], o['team_objective_id'], o['destroyed_time_s']] for o in d.get('objectives') or [] if o.get('destroyed_time_s')],
            'mb': [[x.get('team_killed'), x.get('destroyed_time_s')] for x in d.get('mid_boss') or []], 'p': ps}


@seccion('partidas completas')
def partidas():
    have = {int(os.path.basename(f)[:-5]) for f in glob.glob(os.path.join(ROOT, 'match', '*.json'))}
    raw, fallidas, keep = {}, {}, set()
    # por héroe: las 3 partidas más recientes que ya tengan detalle disponible (las recién jugadas a veces aún no)
    for hid, det in HFILE.items():
        listas, intentos = 0, 0
        for m in det.get('rc') or []:
            if listas >= 3 or intentos >= 10: break
            mid = m['id']
            if mid in have or mid in raw: listas += 1; keep.add(mid); continue
            if mid in fallidas: continue
            intentos += 1
            try:
                raw[mid] = get(f'/matches/{mid}/metadata', tries=2); listas += 1; keep.add(mid)
            except Exception as e:
                fallidas[mid] = str(e)
            time.sleep(1)
    accs = sorted({p['account_id'] for r in raw.values() for p in r['match_info']['players']})
    names = {}
    for i in range(0, len(accs), 100):
        try:
            for r in get('/players/steam', {'account_ids': ','.join(map(str, accs[i:i + 100]))}): names[r['account_id']] = r.get('personaname')
        except Exception: pass
        time.sleep(.5)
    done = set(have)
    for mid, r in raw.items():
        try: dump(f'match/{mid}.json', match_detail(r, names)); done.add(mid)
        except Exception as e: log('      partida', mid, 'no se pudo procesar:', e)
    for mid in have - keep: os.remove(os.path.join(ROOT, 'match', f'{mid}.json')); done.discard(mid)
    for det in HFILE.values():
        for m in det.get('rc') or []: m['md'] = 1 if m['id'] in done else 0
    for hid in sorted(HEROES, key=lambda h: -HEROES[h].get('m', 0)):
        ok = [m for m in (HFILE.get(hid) or {}).get('rc') or [] if m.get('md')]
        if ok: meta['demo'] = {'m': ok[0]['id'], 'h': hid}; break
    log(f'      partidas nuevas: {len(raw)} · sin detalle todavía: {len(fallidas)} · borradas: {len(have - keep)}')
    if fallidas: log('      ejemplo de error:', next(iter(fallidas.values()))[:160])


# ---------------------------------------------------------------- principal
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--modo', choices=['ligero', 'diario'], default='ligero'); a = ap.parse_args()
    log(f'DLK.GG · actualización {a.modo} · {datetime.now(timezone.utc):%Y-%m-%d %H:%M} UTC')
    parches(); heroes_tier(); por_rango(); fases(); semanas(); items(); items_heroe(); matchups(); ranked()
    if a.modo == 'diario':
        builds(); recientes(); partidas(); items_minuto()
    meta.pop('_pats', None)
    meta['gen'] = NOW; meta['since'] = P
    for hid, det in HFILE.items(): dump(f'hero/{hid}.json', det)
    order = {'meta': 0, 'hero': 1, 'item': 2, 'tier': 3, 'rank': 4, 'lb': 5}
    core.sort(key=lambda r: order.get(r['rt'], 9))
    dump('core.json', core, lines=True)
    log('Listo.' if not problemas else f'Listo con {len(problemas)} aviso(s):')
    for p in problemas: log('  -', p)
    # falla solo si no se pudo actualizar nada de lo básico
    if any(p.startswith('winrate de héroes') for p in problemas) and any(p.startswith('winrate de items') for p in problemas): sys.exit(1)


if __name__ == '__main__':
    main()
