import json, os, sys, glob, re, html, datetime as dt
SRC = sys.argv[1]      # existing data.json
RAW = sys.argv[2]      # v2raw dir
OUT = sys.argv[3]      # output dir (v2)
os.makedirs(OUT + '/hero', exist_ok=True); os.makedirs(OUT + '/match', exist_ok=True)
L = lambda f: json.load(open(os.path.join(RAW, f)))
recs = json.load(open(SRC))
heroes = {r['id']: r for r in recs if r['rt'] == 'hero'}
items = {r['id']: r for r in recs if r['rt'] == 'item'}
bans = {}
try:
    bans = {r['hero_id']: r for r in json.load(open(os.path.join(os.path.dirname(RAW), 'data', 'bans.json')))}
except Exception:
    pass

def tiers(rows, K, ban=False):
    rows = [r for r in rows if r['hero_id'] in heroes]
    total = sum(r['matches'] for r in rows) / 12
    out = []
    for r in rows:
        w, l = r['wins'], r['losses']; m = w + l
        adj = (w + 0.5 * K) / (m + K) if m else 0.5
        b = bans.get(r['hero_id']) if ban else None
        out.append({'h': r['hero_id'], 'w': w, 'l': l, 'm': m, 'pr': m / total if total else 0, 'adj': adj,
                    'ban': (b['bans'] / b['matches']) if b and b.get('matches') else None,
                    'k': r.get('total_kills', 0), 'de': r.get('total_deaths', 0), 'as': r.get('total_assists', 0)})
    out.sort(key=lambda x: -x['adj'])
    n = len(out); cuts = [('S', .12), ('A', .34), ('B', .66), ('C', .88), ('D', 1.01)]
    for i, x in enumerate(out):
        q = (i + .5) / n; x['t'] = next(t for t, c in cuts if q < c)
    return out

# ---- rank brackets
BR = [('b1', 'Iniciado a Alquimista', 1, 3), ('b2', 'Arcano a Emisario', 4, 6), ('b3', 'Arconte y Oráculo', 7, 8), ('b4', 'Fénix o más', 9, 11)]
badge = L('badge.json'); agg = {}
for r in badge:
    t = r['bucket'] // 10
    for k, _, lo, hi in BR:
        if lo <= t <= hi:
            a = agg.setdefault(k, {}).setdefault(r['hero_id'], {'hero_id': r['hero_id'], 'wins': 0, 'losses': 0, 'matches': 0, 'total_kills': 0, 'total_deaths': 0, 'total_assists': 0})
            for f in ('wins', 'losses', 'matches', 'total_kills', 'total_deaths', 'total_assists'): a[f] += r.get(f, 0)
new_tiers = []
for k, name, lo, hi in BR:
    new_tiers.append({'rt': 'tier', 'mode': k, 'name': name, 'lo': lo, 'hi': hi, 'since': 1793394000, 'rows': tiers(list(agg[k].values()), 1500)})
rk = {hid: [[agg[k].get(hid, {}).get('wins', 0), agg[k].get(hid, {}).get('losses', 0)] for k, *_ in BR] for hid in heroes}

# ---- weekly trend (last 14 complete weeks)
week = L('week.json'); weeks = sorted({r['bucket'] for r in week})[-15:-1] if len({r['bucket'] for r in week}) > 15 else sorted({r['bucket'] for r in week})
tr = {}
for r in week:
    if r['bucket'] in weeks: tr.setdefault(r['hero_id'], {})[r['bucket']] = [r['wins'], r['losses']]
# ---- patches
patches = []
en = {h['id']: h['name'] for h in L('heroes_en.json')}
for p in json.load(open(os.path.join(os.path.dirname(RAW), 'data', 'patches2.json'))):
    txt = html.unescape(re.sub(r'<[^>]+>', '\n', p.get('content') or ''))
    lines = [re.sub(r'\s+', ' ', x).strip(' -•\t') for x in txt.split('\n')]
    lines = [x for x in lines if x]
    d = int(dt.datetime.strptime(p['pub_date'], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=dt.timezone.utc).timestamp())
    patches.append({'n': p['title'].strip(), 'd': d, 'u': p.get('link'), 'lines': lines})
patches.sort(key=lambda p: -p['d'])
pmark = [{'n': p['n'], 'd': p['d']} for p in patches if p['d'] >= (weeks[0] if weeks else 0) and len(p['lines']) > 15]

# ---- per hero files
cnt = L('cnt_all.json'); lane = L('counter.json'); syn = L('syn.json')
co = {}; ln = {}; sy = {}
for r in cnt:
    if r['hero_id'] in heroes and r['enemy_hero_id'] in heroes: co.setdefault(r['hero_id'], []).append([r['enemy_hero_id'], r['wins'], r['matches_played']])
for r in lane:
    if r['hero_id'] in heroes and r['enemy_hero_id'] in heroes:
        m = r['matches_played'] or 1
        ln.setdefault(r['hero_id'], []).append([r['enemy_hero_id'], r['wins'], r['matches_played'], round((r['networth'] - r['enemy_networth']) / m), round((r['kills'] - r['enemy_kills']) / m, 2)])
for r in syn:
    a, b = r['hero_id1'], r['hero_id2']
    if a in heroes and b in heroes:
        sy.setdefault(a, []).append([b, r['wins'], r['matches_played']]); sy.setdefault(b, []).append([a, r['wins'], r['matches_played']])

def itw(hid):
    out = {}
    for n in (1, 2, 3):
        f = os.path.join(RAW, 'itw', f'{hid}-{n}.json')
        try: rows = json.load(open(f))
        except Exception: rows = []
        rows = [[r['item_id'], r['wins'], r['losses']] for r in rows if r['item_id'] in items and items[r['item_id']].get('cost', 0) and r['wins'] + r['losses'] >= 300]
        rows.sort(key=lambda x: -(x[1] + x[2]))
        out[str(n)] = rows[:40]
    return out

def notes(hid):
    name = en.get(hid); out = []
    if not name: return out
    pat = re.compile(r'^' + re.escape(name) + r'\s*:', re.I)
    for p in patches:
        ls = [x for x in p['lines'] if pat.match(x)]
        if ls: out.append({'n': p['n'], 'd': p['d'], 'u': p['u'], 'l': [pat.sub('', x).strip() for x in ls][:14]})
        if len(out) >= 5: break
    return out

# ---- matches
mfiles = {int(os.path.basename(f)[:-5]): f for f in glob.glob(os.path.join(RAW, 'md', '*.json'))}
names = {}
try: names = L('names.json')
except Exception: pass
R = 10752
def mstats(mid):
    try: d = json.load(open(mfiles[mid]))['match_info']
    except Exception: return None
    ps = []
    times = None
    for p in sorted(d['players'], key=lambda p: (p['team'], p['player_slot'])):
        hid = p['hero_id']; h = heroes.get(hid)
        sig = [a['id'] for a in h['ab']] if h else []
        its = []; ao = []; lv = [0, 0, 0, 0]
        for it in sorted(p.get('items') or [], key=lambda x: x['game_time_s']):
            i = it['item_id']
            if i in sig:
                k = sig.index(i)
                if not it.get('upgrade_id'): ao.append([k, 0])
                elif lv[k] < 3: lv[k] += 1; ao.append([k, lv[k]])
            elif i in items and items[i].get('cost'):
                its.append([i, it['game_time_s'], it.get('sold_time_s') or 0])
        st = p.get('stats') or []
        if times is None or len(st) > len(times): times = [s['time_stamp_s'] for s in st]
        last = st[-1] if st else {}
        ps.append({'s': p['player_slot'], 'tm': p['team'], 'h': hid, 'a': p.get('account_id'), 'n': names.get(str(p.get('account_id'))),
                   'k': p.get('kills', 0), 'de': p.get('deaths', 0), 'as': p.get('assists', 0), 'nw': p.get('net_worth', 0),
                   'lh': p.get('last_hits', 0), 'dn': p.get('denies', 0), 'lv': p.get('level', 0), 'ln': p.get('assigned_lane'),
                   'dmg': last.get('player_damage', 0), 'heal': last.get('player_healing', 0), 'tk': last.get('player_damage_taken', 0), 'obj': last.get('boss_damage', 0),
                   'it': its, 'ao': ao, 'nws': [s['net_worth'] for s in st],
                   'dt': [[x['game_time_s'], round(.5 + x['death_pos']['x'] / (2 * R), 4), round(.5 - x['death_pos']['y'] / (2 * R), 4), x.get('killer_player_slot')] for x in (p.get('death_details') or []) if x.get('death_pos')],
                   'r': 1 if p.get('player_match_outcome') == 0 or (p.get('player_match_outcome') is None and p['team'] == d['winning_team']) else 0})
    for q in ps: q['r'] = 1 if q['tm'] == d['winning_team'] else 0
    obj = [[o['team'], o['team_objective_id'], o['destroyed_time_s']] for o in d.get('objectives') or [] if o.get('destroyed_time_s')]
    mb = [[x.get('team_killed'), x.get('destroyed_time_s')] for x in d.get('mid_boss') or []]
    return {'id': d['match_id'], 't': d['start_time'], 'd': d['duration_s'], 'wt': d['winning_team'], 'b0': d.get('average_badge_team0') or 0, 'b1': d.get('average_badge_team1') or 0,
            'mo': d.get('match_mode'), 'ts': times or [], 'obj': obj, 'mb': mb, 'p': ps}

done_m = set()
for mid in mfiles:
    m = mstats(mid)
    if not m: continue
    with open(f'{OUT}/match/{mid}.json', 'w') as f: json.dump(m, f, ensure_ascii=False, separators=(',', ':'))
    done_m.add(mid)

core = []
for r in recs:
    if r['rt'] == 'hero':
        hid = r['id']
        det = {k: r.get(k) for k in ('ab', 'b', 'it', 'rc', 'ph')}
        for m in det['rc'] or []: m['md'] = 1 if m['id'] in done_m else 0
        det.update({'co': co.get(hid, []), 'ln': ln.get(hid, []), 'sy': sy.get(hid, []), 'iw': itw(hid), 'pn': notes(hid)})
        with open(f'{OUT}/hero/{hid}.json', 'w') as f: json.dump(det, f, ensure_ascii=False, separators=(',', ':'))
        c = {k: v for k, v in r.items() if k not in ('ab', 'b', 'rc')}
        c['ab'] = [{'id': a['id'], 'n': a['n'], 'img': a.get('img')} for a in r.get('ab') or []]
        c['nb'] = len(r.get('b') or [])
        c['tr'] = [tr.get(hid, {}).get(w, [0, 0]) for w in weeks]
        c['rk'] = rk.get(hid)
        core.append(c)
    else:
        core.append(r)
meta = [r for r in core if r['rt'] == 'meta'][0]
demo = None
for r in core:
    if r['rt'] == 'hero' and demo is None:
        pass
tops = sorted([r for r in recs if r['rt'] == 'hero'], key=lambda r: -r.get('m', 0))
for r in tops:
    ok = [m for m in (r.get('rc') or []) if m['id'] in done_m]
    if ok: demo = {'m': ok[0]['id'], 'h': r['id']}; break
meta['demo'] = demo
meta['weeks'] = weeks; meta['pmark'] = pmark; meta['br'] = [[k, n, lo, hi] for k, n, lo, hi in BR]
core += new_tiers
with open(f'{OUT}/core.json', 'w') as f: f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in core) + '\n]\n')
print('matches', len(done_m), 'core KB', os.path.getsize(f'{OUT}/core.json') // 1024,
      'hero KB avg', sum(os.path.getsize(f) for f in glob.glob(OUT + '/hero/*.json')) // 1024 // max(1, len(heroes)),
      'weeks', len(weeks), 'pmark', len(pmark), 'notes', sum(1 for h in heroes if notes(h)))
