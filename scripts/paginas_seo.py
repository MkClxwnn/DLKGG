"""Genera una página con su propia dirección para cada héroe, item y sección,
para que Google y las vistas previas de Discord/WhatsApp las entiendan.

Usa sitio/index.html como plantilla y solo reemplaza dos bloques:
  <!--seo-->...<!--/seo-->   título, descripción, link canónico e imagen para compartir
  <!--pre-->...<!--/pre-->   texto de la página para buscadores (se oculta cuando carga la app)

También escribe sitemap.xml, robots.txt y las imágenes en og/.
Correr después de actualizar.py:  python scripts/paginas_seo.py
"""
import base64, html, json, os, pathlib, re, shutil, sys, unicodedata
from datetime import datetime, timezone

ROOT = pathlib.Path(os.environ.get('DLK_SITIO') or pathlib.Path(__file__).resolve().parent.parent / 'sitio')
SITE = (os.environ.get('DLK_URL') or 'https://dlk-gg.pages.dev').rstrip('/')
NOMBRES_EN = pathlib.Path(__file__).resolve().parent / 'nombres_en.json'

SLOT = {'weapon': 'Arma', 'vitality': 'Vitalidad', 'spirit': 'Espíritu'}

SECCIONES = [
    # ruta interna, carpeta, título, descripción
    ('items', 'items', 'Items de Deadlock: toda la tienda y su winrate | DLK.GG',
     'Todos los items de la tienda de Deadlock en español, por categoría y nivel, con su costo, qué hacen y su winrate en el parche actual.'),
    ('heroes', 'heroes', 'Héroes de Deadlock: builds, counters y winrate | DLK.GG',
     'Los héroes de Deadlock en español con sus builds, habilidades, counters, sinergias y últimas partidas ranked.'),
    ('tier', 'tier-list', 'Tier list de Deadlock del parche actual, por rango | DLK.GG',
     'La tier list de Deadlock del parche actual, del mejor al peor héroe, para todos los rangos o el tuyo.'),
    ('ranked', 'ranked', 'Ranked de Deadlock: tablas de las 5 regiones | DLK.GG',
     'Las tablas de clasificación ranked de Deadlock de Norteamérica, Sudamérica, Europa, Asia y Oceanía, y los mejores jugadores de cada héroe.'),
    ('tracker', 'tracker', 'Tracker de Deadlock: busca a cualquier jugador | DLK.GG',
     'Busca a cualquier jugador de Deadlock por su nombre de Steam y mira su rango, sus héroes y sus últimas partidas con build y orden de habilidades.'),
    ('mapa', 'mapa', 'Mapa de Deadlock: campamentos, jefe y tiempos | DLK.GG',
     'Mapa interactivo de Deadlock con campamentos, jefe central, cajas, mejoras, túneles y el minuto en que aparece cada cosa.'),
    ('crear', 'crear-build', 'Crear build de Deadlock: arma y comparte la tuya | DLK.GG',
     'Arma tu build de Deadlock con la tienda completa, mira su costo y su winrate, y compártela con un link.'),
    ('builds', 'builds', 'Builds de Deadlock: comunidad, pros y las tuyas | DLK.GG',
     'Biblioteca de builds de Deadlock en español: las más populares de la comunidad, lo que compran los mejores jugadores de cada región y tus builds guardadas.'),
    ('draft', 'draft', 'Draft de Deadlock: arma los equipos y mira la ventaja | DLK.GG',
     'Herramienta de draft para Deadlock: elige los 12 héroes y mira qué equipo tiene ventaja por fuerza, sinergia y counters, con sugerencias de a quién elegir.'),
    ('overlays', 'overlays', 'Overlays de Deadlock para OBS: rango, winrate y partidas en vivo | DLK.GG',
     'Crea gratis un overlay para tu stream de Deadlock: rango, victorias y derrotas de hoy, últimas partidas con KDA y héroe actual. Fondo transparente para OBS.'),
    ('favoritos', 'favoritos', 'Tus favoritos | DLK.GG',
     'Tus héroes y builds de Deadlock guardados en DLK.GG.'),
    ('privacidad', 'privacidad', 'Privacidad y aviso legal | DLK.GG',
     'Qué datos usa DLK.GG, de dónde vienen y cómo pedir que se quite un perfil.'),
]
SECCIONES.insert(0, ('wiki', 'wiki', 'Wiki de Deadlock en español: guías y mecánicas | DLK.GG',
                      'Guías de Deadlock en español: almas, niveles, tienda, líneas, campamentos, jefe central, objetivos y glosario, con datos del parche actual.'))
SIN_INDEXAR = {'favoritos'}
HOME_T = 'DLK.GG · Builds, tier list y estadísticas de Deadlock en español'
HOME_D = 'Builds, tier list, counters, ranked y mapa de Deadlock en español, con datos que se actualizan cada 3 horas.'


TIPO_ES = {'healer': 'Sanador', 'assassin': 'Asesino', 'brawler': 'Peleador', 'marksman': 'Tirador', 'mystic': 'Místico'}


def tipo(t):
    if not t:
        return t
    return TIPO_ES.get(t.lower()) or t[:1].upper() + t[1:]


def slugify(t):
    t = unicodedata.normalize('NFD', str(t))
    t = ''.join(c for c in t if not (0x300 <= ord(c) <= 0x36f)).lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def e(t):
    return html.escape(str(t), quote=True)


def pct(w, l):
    n = w + l
    return f'{(w / n * 100 if n else 0):.1f} %'


def fmt_k(n):
    n = float(n or 0)
    if n >= 1e6:
        return f'{n / 1e6:.1f} M'
    if n >= 1e3:
        return f'{round(n / 1e3)} k'
    return str(int(n))


def leer_core():
    rows = []
    for line in (ROOT / 'core.json').read_text(encoding='utf8').splitlines():
        line = line.strip().rstrip(',')
        if line in ('', '[', ']'):
            continue
        rows.append(json.loads(line))
    return rows


def guardar_imagen(data_uri, destino):
    """Las imágenes de héroes e items vienen dentro de core.json; aquí se guardan como archivo."""
    m = re.match(r'data:image/(\w+);base64,(.*)', data_uri or '')
    if not m:
        return None
    ext = 'jpg' if m.group(1) == 'jpeg' else m.group(1)
    destino = destino.with_suffix('.' + ext)
    destino.parent.mkdir(parents=True, exist_ok=True)
    datos = base64.b64decode(m.group(2))
    if not destino.exists() or destino.read_bytes() != datos:
        destino.write_bytes(datos)
    return '/' + destino.relative_to(ROOT).as_posix()


def bloque_seo(titulo, desc, ruta, imagen, grande=False, jsonld=None, indexar=True):
    url = SITE + ruta
    partes = [
        f'<title>{e(titulo)}</title>',
        f'<meta name="description" content="{e(desc)}">',
        f'<link rel="canonical" href="{e(url)}">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="DLK.GG">',
        '<meta property="og:locale" content="es_MX">',
        f'<meta property="og:title" content="{e(titulo)}">',
        f'<meta property="og:description" content="{e(desc)}">',
        f'<meta property="og:url" content="{e(url)}">',
        f'<meta property="og:image" content="{e(SITE + imagen)}">',
        f'<meta name="twitter:card" content="{"summary_large_image" if grande else "summary"}">',
        '<meta name="theme-color" content="#0a0d0c">',
    ]
    if not indexar:
        partes.append('<meta name="robots" content="noindex">')
    if jsonld:
        partes.append('<script type="application/ld+json">' + json.dumps(jsonld, ensure_ascii=False).replace('<', '\\u003c') + '</script>')
    return '\n'.join(partes)


def migas(*pasos):
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList',
            'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE + r}
                                for i, (n, r) in enumerate(pasos)]}


def inline(t):
    t = e(t)
    t = re.sub(r'\[\[([^\]|]+)\|([^\]]+)\]\]', r'\2', t)
    t = re.sub(r'\[\[([^\]|]+)\]\]', r'\1', t)
    t = re.sub(r'\*\*([^*]+)\*\*', r'<b>\1</b>', t)
    return re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', r'<a href="\2">\1</a>', t)


def mmss(s):
    s = int(s or 0)
    return f'{s // 60}:{s % 60:02d}'


def bloque_wiki(b, items, mapa):
    k, v = b[0], b[1]
    if k == 'p':
        return f'<p>{inline(v)}</p>'
    if k == 'h':
        return f'<h2>{e(v)}</h2>'
    if k in ('ul', 'ol'):
        return f'<{k}>' + ''.join(f'<li>{inline(x)}</li>' for x in v) + f'</{k}>'
    if k == 'tip':
        return f'<p><b>Consejo:</b> {inline(v)}</p>'
    if k == 'table':
        return ('<table><tr>' + ''.join(f'<th>{e(c)}</th>' for c in v['cols']) + '</tr>'
                + ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in v['rows']) + '</table>')
    if k == 'dl':
        return '<dl>' + ''.join(f'<dt>{e(t)}</dt><dd>{inline(d)}</dd>' for t, d in v) + '</dl>'
    if k == 'icons':
        return '<ul>' + ''.join(f'<li><b>{e(t)}</b>' + (f': {e(d)}' if d else '') + '</li>' for _, t, d in v) + '</ul>'
    if k == 'map':
        q = ','.join(v.get('layers', [])) + (f"&base={v['base']}" if v.get('base') not in (None, 'surface') else '')
        return f'<p><a href="/mapa/?capas={e(q)}">Ver en el mapa</a>: {e(v.get("cap", ""))}</p>'
    if k == 'img':
        return f'<figure><img src="{e(v["src"])}" alt="{e(v.get("alt") or v.get("cap") or "")}"><figcaption>{e(v.get("cap", ""))}</figcaption></figure>'
    if k == 'items':
        filas = []
        for sl, nom in SLOT.items():
            top = sorted((i for i in items if i['slot'] == sl and i['cost'] < 9999), key=lambda i: (i['tier'], -(i.get('m') or 0)))
            por = {}
            for i in top:
                por.setdefault(i['tier'], []).append(i)
            filas.append(f'<li><b>{nom}:</b> ' + '; '.join(f'nivel {t}: ' + ', '.join(e(i['n']) for i in L[:3]) for t, L in sorted(por.items())) + '</li>')
        return '<ul>' + ''.join(filas) + '</ul>'
    if k == 'abilities':
        return ''
    if k == 'live' and v == 'tiers':
        filas = []
        for t in (1, 2, 3, 4):
            L = [i for i in items if i['tier'] == t and i['cost'] < 9999]
            if L:
                filas.append(f'<tr><td>Nivel {t}</td><td>{min(i["cost"] for i in L):,} almas</td>'
                             + ''.join(f'<td>{sum(1 for i in L if i["slot"] == sl)}</td>' for sl in SLOT) + '</tr>')
        return '<table><tr><th>Nivel</th><th>Precio</th>' + ''.join(f'<th>{n}</th>' for n in SLOT.values()) + '</tr>' + ''.join(filas) + '</table>'
    if k == 'live' and v == 'camps':
        L = [x for x in (mapa.get('layers') or []) if x.get('g') == 'Campamentos' or x.get('id') == 'midboss']
        return ('<table><tr><th>Qué</th><th>Aparece</th><th>Vuelve</th></tr>' + ''.join(
            f'<tr><td>{e(x["n"])}</td><td>{"Minuto " + mmss(x["first"]) if x.get("first") else "Desde el inicio"}</td>'
            f'<td>{mmss(x["every"]) + " min" if x.get("every") else "—"}</td></tr>' for x in L) + '</table>')
    return ''


def pagina(plantilla, seo, pre):
    out = re.sub(r'<!--seo-->[\s\S]*?<!--/seo-->', lambda _: '<!--seo-->\n' + seo + '\n<!--/seo-->', plantilla, count=1)
    out = re.sub(r'<!--pre-->[\s\S]*?<!--/pre-->', lambda _: '<!--pre--><div class="pre">' + pre + '</div><!--/pre-->', out, count=1)
    return out


def escribir(ruta_url, contenido, escritas):
    destino = ROOT / ruta_url.strip('/') / 'index.html' if ruta_url != '/' else ROOT / 'index.html'
    destino.parent.mkdir(parents=True, exist_ok=True)
    if not destino.exists() or destino.read_text(encoding='utf8') != contenido:
        destino.write_text(contenido, encoding='utf8')
    escritas.append(ruta_url)


def main():
    plantilla = (ROOT / 'index.html').read_text(encoding='utf8')
    if '<!--seo-->' not in plantilla or '<!--pre-->' not in plantilla:
        sys.exit('index.html no tiene los bloques <!--seo--> y <!--pre-->')
    rows = leer_core()
    meta = next(r for r in rows if r['rt'] == 'meta')
    heroes = [r for r in rows if r['rt'] == 'hero']
    items = sorted((r for r in rows if r['rt'] == 'item'), key=lambda r: r['id'])
    tier_all = next((r for r in rows if r['rt'] == 'tier' and r.get('mode') == 'all'), {'rows': []})
    tier_de = {r['h']: r['t'] for r in tier_all['rows']}
    try:
        en = json.loads(NOMBRES_EN.read_text(encoding='utf8'))
    except (OSError, ValueError):
        en = {'heroes': {}, 'items': {}}

    # mismas reglas que buildSlugs() en sitio/js/11-router.js
    hslug, usados = {}, set()
    for x in heroes:
        k = slugify(x['n']) or str(x['id'])
        if k in usados:
            k += f'-{x["id"]}'
        usados.add(k)
        hslug[x['id']] = k
    islug, usados = {}, set()
    for i in items:
        k = slugify(i['n']) or str(i['id'])
        if k in usados:
            k += f'-{i["id"]}'
        usados.add(k)
        islug[i['id']] = k

    og_default = '/og/dlkgg.png'
    escritas = []
    hmap = {x['id']: x for x in heroes}
    por_wr = sorted(heroes, key=lambda x: x['n'])
    links_heroes = ' · '.join(f'<a href="/heroes/{hslug[x["id"]]}/">{e(x["n"])}</a>' for x in por_wr)

    # ---------- héroes ----------
    try:
        lore = json.loads((ROOT / 'lore.json').read_text(encoding='utf8'))
    except (OSError, ValueError):
        lore = {}
    imap = {i['id']: i for i in items}
    for x in heroes:
        k = hslug[x['id']]
        ruta = f'/heroes/{k}/'
        n_en = en['heroes'].get(str(x['id']))
        nombre = x['n'] + (f' ({n_en})' if n_en and n_en.lower() != x['n'].lower() else '')
        img = guardar_imagen(x.get('img'), ROOT / 'og' / 'heroes' / k) or og_default
        if (ROOT / 'assets' / 'heroes' / f'{x["id"]}-carta.webp').exists():
            img = f'/assets/heroes/{x["id"]}-carta.webp'
        w, l, m = x.get('w', 0), x.get('l', 0), x.get('m', 0)
        t = tier_de.get(x['id'])
        titulo = f'{nombre}: builds, counters y winrate en Deadlock | DLK.GG'
        desc = (f'Las mejores builds de {x["n"]} en Deadlock, su winrate ({pct(w, l)}'
                + (f', tier {t}' if t else '') + '), counters, sinergias y una guía rápida del parche actual. En español.')
        try:
            det = json.loads((ROOT / 'hero' / f'{x["id"]}.json').read_text(encoding='utf8'))
        except (OSError, ValueError):
            det = {}
        builds = sorted(det.get('b') or [], key=lambda b: -(b.get('m') or 0))[:5]
        co = [c for c in (det.get('co') or []) if len(c) >= 3 and c[2] and c[0] in hmap]
        if co:
            minimo = max(c[2] for c in co) * 0.15
            co = [c for c in co if c[2] >= minimo]
        dificiles = sorted(co, key=lambda c: c[1] / c[2])[:3]
        faciles = sorted(co, key=lambda c: -c[1] / c[2])[:3]
        def hl(lista):
            return ', '.join(f'<a href="/heroes/{hslug[c[0]]}/">{e(hmap[c[0]]["n"])}</a> ({c[1] / c[2] * 100:.1f} %)' for c in lista)
        pre = [f'<p><a href="/heroes/">← Todos los héroes</a></p>',
               f'<h1>{e(nombre)}</h1>',
               f'<p>{e(" · ".join(v for v in [tipo(x.get("type")), x.get("gun")] if v))}. {e(x.get("role") or "")}</p>',
               f'<p>{e(x.get("play") or "")}</p>',
               '<ul>'
               f'<li>Winrate en el parche actual: {pct(w, l)}</li>'
               f'<li>Partidas en el parche: {fmt_k(m)}</li>'
               + (f'<li>Tier: {t}</li>' if t else '')
               + (f'<li>K / M / A por partida: {x["k"] / m:.1f} / {x["de"] / m:.1f} / {x["as"] / m:.1f}</li>' if m else '')
               + '</ul>']
        if builds:
            pre.append('<h2>Builds más jugadas de ' + e(x['n']) + '</h2><ol>' + ''.join(
                f'<li>{e(b.get("n", ""))} — {pct(b.get("w", 0), b.get("l", 0))} en {fmt_k(b.get("m", 0))} partidas</li>' for b in builds) + '</ol>')
        if dificiles:
            pre.append(f'<h2>Counters de {e(x["n"])}</h2><p>Le cuesta contra: {hl(dificiles)}.</p><p>Le gana a: {hl(faciles)}.</p>')
        pre.append(f'<h2>Otros héroes</h2><p>{links_heroes}</p>')
        tabs = '<p>' + ' · '.join(f'<a href="{ruta}{t}">{n}</a>' for t, n in (('', 'Resumen'), ('builds/', 'Builds'), ('jugadores/', 'Mejores jugadores'), ('historia/', 'Historia'))) + '</p>'
        seo = bloque_seo(titulo, desc, ruta, img, jsonld=migas(('Inicio', '/'), ('Héroes', '/heroes/'), (x['n'], ruta)))
        escribir(ruta, pagina(plantilla, seo, tabs + ''.join(pre)), escritas)
        # pestañas
        hit = {r['i']: r for r in (x.get('it') or [])}
        bp = []
        if builds:
            b = builds[0]
            ids = []
            for c in b.get('c') or []:
                for i in c.get('i') or []:
                    if i in imap and i not in ids:
                        ids.append(i)
            ids.sort(key=lambda i: (hit.get(i) or {}).get('t') or imap[i].get('bt') or 0)
            for nom, a_, z in (('Línea (0 a 10 min)', 0, 600), ('Mitad (10 a 22 min)', 600, 1320), ('Final (22+ min)', 1320, 10 ** 9)):
                L = [i for i in ids if a_ <= ((hit.get(i) or {}).get('t') or imap[i].get('bt') or 0) < z]
                if L:
                    bp.append(f'<h3>{nom}</h3><ol>' + ''.join(f'<li><a href="/items/{islug[i]}/">{e(imap[i]["n"])}</a> (~{max(1, round(((hit.get(i) or {}).get("t") or imap[i].get("bt") or 0) / 60))} min)</li>' for i in L) + '</ol>')
        sub = [
            ('builds', f'Builds de {nombre}: ruta de compra y orden de habilidades · Deadlock | DLK.GG',
             f'Las builds más jugadas de {x["n"]} en Deadlock con su ruta de compra por etapa, el minuto de compra y winrate de cada item, y el orden de habilidades.',
             [f'<h1>Builds de {e(nombre)}</h1>'] + ([f'<h2>Ruta de compra: {e(builds[0].get("n", ""))}</h2>'] + bp if builds else []) +
             (['<h2>Builds más jugadas</h2><ol>' + ''.join(f'<li>{e(b.get("n", ""))} — {pct(b.get("w", 0), b.get("l", 0))} en {fmt_k(b.get("m", 0))} partidas</li>' for b in builds) + '</ol>'] if builds else [])),
            ('jugadores', f'Mejores jugadores de {nombre} en Deadlock | DLK.GG',
             f'Los mejores jugadores de {x["n"]} en cada región de Deadlock (Norteamérica, Sudamérica, Europa, Asia y Oceanía), con su rango, winrate y partidas.',
             [f'<h1>Mejores jugadores de {e(nombre)}</h1>', f'<p>La tabla oficial de los mejores con {e(x["n"])} en cada región, con su rango actual y sus partidas con el héroe en los últimos 30 días.</p>']),
            ('historia', f'Historia de {nombre} en Deadlock | DLK.GG',
             (f'La historia oficial de {x["n"]} en Deadlock, en español: ' + (lore.get(str(x['id'])) or '')[:110].rsplit(' ', 1)[0] + '…') if lore.get(str(x['id'])) else f'La historia oficial de {x["n"]} en Deadlock, en español.',
             [f'<h1>Historia de {e(nombre)}</h1>', f'<p>{e(lore.get(str(x["id"])) or "")}</p>']),
        ]
        for slug_t, tt, dd, pp in sub:
            r2 = f'{ruta}{slug_t}/'
            seo = bloque_seo(tt, dd, r2, img, jsonld=migas(('Inicio', '/'), ('Héroes', '/heroes/'), (x['n'], ruta), (tt.split(' · ')[0].split(' | ')[0], r2)))
            escribir(r2, pagina(plantilla, seo, f'<p><a href="{ruta}">← {e(x["n"])}</a></p>' + tabs + ''.join(pp)), escritas)

    # ---------- items ----------
    for i in items:
        k = islug[i['id']]
        ruta = f'/items/{k}/'
        n_en = en['items'].get(str(i['id']))
        nombre = i['n'] + (f' ({n_en})' if n_en and n_en.lower() != i['n'].lower() else '')
        img = guardar_imagen(i.get('img'), ROOT / 'og' / 'items' / k) or og_default
        w, l = i.get('w', 0), i.get('l', 0)
        cat = f'{SLOT.get(i["slot"], i["slot"])}, nivel {i["tier"]}, {i["cost"]:,} almas'
        titulo = f'{nombre}: qué hace y su winrate en Deadlock | DLK.GG'
        desc = f'{i["n"]} ({cat}): qué hace, cuándo se compra y su winrate ({pct(w, l)}) en el parche actual de Deadlock.'
        pre = [f'<p><a href="/items/">← Todos los items</a></p>', f'<h1>{e(nombre)}</h1>',
               f'<p>{e(cat)} · {"Activo" if i.get("act") else "Pasivo"}</p>']
        for sec in i.get('sec') or []:
            pre.append(f'<h2>{e(sec.get("t", ""))}</h2>')
            if sec.get('d'):
                pre.append(f'<p>{e(re.sub(r"<[^>]+>", "", sec["d"]))}</p>')
            if sec.get('s'):
                pre.append('<ul>' + ''.join(f'<li>{e(v)}</li>' for v in sec['s']) + '</ul>')
        if i.get('m'):
            pre.append(f'<p>Winrate: {pct(w, l)} en {fmt_k(i["m"])} compras. Se compra cerca del minuto {round((i.get("bt") or 0) / 60)}.</p>')
        seo = bloque_seo(titulo, desc, ruta, img, jsonld=migas(('Inicio', '/'), ('Items', '/items/'), (i['n'], ruta)))
        escribir(ruta, pagina(plantilla, seo, ''.join(pre)), escritas)

    # ---------- wiki ----------
    try:
        wiki = json.loads((ROOT / 'wiki.json').read_text(encoding='utf8'))
    except (OSError, ValueError):
        wiki = {'cats': [], 'arts': []}
    try:
        mapa = json.loads((ROOT / 'map.json').read_text(encoding='utf8'))
    except (OSError, ValueError):
        mapa = {}
    for a in wiki['arts']:
        ruta = f'/wiki/{a["s"]}/'
        cat = next((c['n'] for c in wiki['cats'] if c['id'] == a['c']), 'Wiki')
        titulo = f'{a["t"]} · Wiki de Deadlock | DLK.GG'
        pre = [f'<p><a href="/wiki/">← Wiki</a> · {e(cat)}</p>', f'<h1>{e(a["t"])}</h1>', f'<p>{e(a["d"])}</p>']
        pre += [bloque_wiki(b, items, mapa) for b in a['b']]
        pre.append(f'<p>{e(wiki.get("fuente", ""))}</p>')
        pre.append('<h2>Más de la wiki</h2><ul>' + ''.join(f'<li><a href="/wiki/{x["s"]}/">{e(x["t"])}</a></li>' for x in wiki['arts'] if x['s'] != a['s']) + '</ul>')
        art = {'@context': 'https://schema.org', '@type': 'Article', 'headline': a['t'], 'description': a['d'], 'inLanguage': 'es',
               'dateModified': datetime.fromtimestamp(meta.get('gen') or 0, timezone.utc).strftime('%Y-%m-%d'),
               'publisher': {'@type': 'Organization', 'name': 'DLK.GG'}, 'mainEntityOfPage': SITE + ruta}
        seo = bloque_seo(titulo, a['d'], ruta, og_default, grande=True, jsonld=[migas(('Inicio', '/'), ('Wiki', '/wiki/'), (a['t'], ruta)), art])
        escribir(ruta, pagina(plantilla, seo, ''.join(pre)), escritas)

    # ---------- secciones ----------
    for clave, carpeta, titulo, desc in SECCIONES:
        ruta = f'/{carpeta}/'
        pre = [f'<h1>{e(titulo.split(" | ")[0])}</h1>', f'<p>{e(desc)}</p>']
        if clave == 'heroes':
            pre.append(f'<p>{links_heroes}</p>')
        elif clave == 'items':
            for slot, nom in SLOT.items():
                pre.append(f'<h2>{nom}</h2><p>' + ' · '.join(
                    f'<a href="/items/{islug[i["id"]]}/">{e(i["n"])}</a>' for i in sorted(items, key=lambda r: (r['tier'], r['n'])) if i['slot'] == slot) + '</p>')
        elif clave == 'wiki':
            for c in wiki['cats']:
                A = [a for a in wiki['arts'] if a['c'] == c['id']]
                if A:
                    pre.append(f'<h2>{e(c["n"])}</h2><ul>' + ''.join(f'<li><a href="/wiki/{a["s"]}/">{e(a["t"])}</a>: {e(a["d"])}</li>' for a in A) + '</ul>')
        elif clave == 'tier':
            for t in 'SABCD':
                fila = [r for r in tier_all['rows'] if r.get('t') == t and r['h'] in hmap]
                if fila:
                    pre.append(f'<h2>Tier {t}</h2><p>' + ', '.join(
                        f'<a href="/heroes/{hslug[r["h"]]}/">{e(hmap[r["h"]]["n"])}</a> ({pct(r["w"], r["l"])})' for r in fila) + '</p>')
        seo = bloque_seo(titulo, desc, ruta, og_default, grande=True,
                         jsonld=migas(('Inicio', '/'), (titulo.split(' | ')[0].split(':')[0], ruta)),
                         indexar=clave not in SIN_INDEXAR)
        escribir(ruta, pagina(plantilla, seo, ''.join(pre)), escritas)

    # ---------- inicio ----------
    top = [r for r in tier_all['rows'] if r['h'] in hmap][:5]
    pre = ['<h1>DLK.GG</h1>', f'<p>{e(HOME_D)}</p>', '<ul>'
           '<li><a href="/tier-list/">Tier list</a></li><li><a href="/heroes/">Héroes y builds</a></li>'
           '<li><a href="/items/">Items</a></li><li><a href="/ranked/">Ranked</a></li><li><a href="/tracker/">Tracker</a></li>'
           '<li><a href="/mapa/">Mapa</a></li><li><a href="/builds/">Builds</a></li><li><a href="/draft/">Draft</a></li><li><a href="/crear-build/">Crear build</a></li><li><a href="/wiki/">Wiki</a></li></ul>']
    if top:
        pre.append('<h2>Lo más fuerte del parche</h2><p>' + ', '.join(
            f'<a href="/heroes/{hslug[r["h"]]}/">{e(hmap[r["h"]]["n"])}</a> ({pct(r["w"], r["l"])})' for r in top) + '</p>')
    sitio = {'@context': 'https://schema.org', '@type': 'WebSite', 'name': 'DLK.GG', 'url': SITE + '/', 'inLanguage': 'es'}
    escribir('/', pagina(plantilla, bloque_seo(HOME_T, HOME_D, '/', og_default, grande=True, jsonld=sitio), ''.join(pre)), escritas)

    # ---------- limpiar páginas de héroes o items que ya no existen ----------
    vivas = {r.strip('/') for r in escritas}
    for carpeta in ('heroes', 'items', 'wiki'):
        for d in (ROOT / carpeta).iterdir():
            if d.is_dir() and f'{carpeta}/{d.name}' not in vivas:
                shutil.rmtree(d)
    for carpeta, validos in (('og/heroes', set(hslug.values())), ('og/items', set(islug.values()))):
        p = ROOT / carpeta
        if p.exists():
            for f in p.iterdir():
                if f.stem not in validos:
                    f.unlink()

    # ---------- datos ligeros para los overlays de stream (/overlay/) ----------
    ranks = sorted((r for r in rows if r['rt'] == 'rank'), key=lambda r: r['tier'])
    ov = {'gen': meta.get('gen'),
          'h': {str(x['id']): [x['n'], x.get('col') or ''] for x in heroes},
          'r': {str(r['tier']): [r['n'], r.get('col') or '', r.get('img') or ''] for r in ranks}}
    (ROOT / 'overlay').mkdir(exist_ok=True)
    (ROOT / 'overlay' / 'datos.json').write_text(json.dumps(ov, ensure_ascii=False, separators=(',', ':')), encoding='utf8')

    # ---------- sitemap y robots ----------
    hoy = datetime.fromtimestamp(meta.get('gen') or 0, timezone.utc).strftime('%Y-%m-%d')
    urls = [r for r in escritas if r.strip('/') not in SIN_INDEXAR]
    prioridad = lambda r: '1.0' if r == '/' else '0.9' if r.count('/') == 2 else '0.7'
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for r in sorted(urls, key=lambda r: (r.count('/'), r)):
        sm.append(f'<url><loc>{e(SITE + r)}</loc><lastmod>{hoy}</lastmod><priority>{prioridad(r)}</priority></url>')
    sm.append('</urlset>')
    (ROOT / 'sitemap.xml').write_text('\n'.join(sm) + '\n', encoding='utf8')
    (ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n# perfiles de jugadores y partidas: no se indexan\nDisallow: /jugador/\nDisallow: /partida/\n\nSitemap: {SITE}/sitemap.xml\n', encoding='utf8')
    print(f'Páginas: {len(escritas)} ({len(heroes)} héroes, {len(items)} items) · sitemap con {len(urls)} direcciones')


if __name__ == '__main__':
    main()
