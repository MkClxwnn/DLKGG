"""Ficha completa de cada item de la tienda, como la muestra el juego, en español latino.

Escribe sitio/items-detalle.json:
  {id: {"inn": ["+1 de resistencia", ...],                 stats base
        "sec": [{"k": "passive"|"active",
                 "d": "texto con **resaltes**",
                 "p": ["+10 % ...", ...],                  stats de esa sección
                 "big": [[valor, etiqueta, condicional], ...],   recuadros grandes
                 "cd": "270 s", "dur": ["160 s", "Duración"]}],
        "comp": [ids de los items de los que se mejora]}}

Uso:  python scripts/items_detalle.py
"""
import html, json, os, pathlib, re, time, urllib.request

ROOT = pathlib.Path(os.environ.get('DLK_SITIO') or pathlib.Path(__file__).resolve().parent.parent / 'sitio')
URL = 'https://api.deadlock-api.com/v1/assets/items?language=latam'
CLASES = {'cooldown', 'duration'}


def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'dlkgg-actualizador'}), timeout=90) as r:
                return json.loads(r.read())
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(3 * (i + 1))


def num(v):
    try:
        return float(str(v).replace(',', '.'))
    except ValueError:
        return None


def valor(p):
    v = str(p.get('value', '')).strip()
    if v == '' or v == str(p.get('disable_value', '__')) or num(v) == 0:
        return None
    if not re.fullmatch(r'-?[\d.,]+', v):
        return v
    pre = p.get('prefix') or ''
    if pre == '{s:sign}':
        pre = '' if v.startswith('-') else '+'
    elif '{' in pre:
        pre = ''
    post = p.get('postfix') or ''
    if '{' in post:
        post = ''
    if not post and p.get('display_units') == 'meters':
        post = ' m'
    return f'{pre}{v}{post}'


def etiqueta(p):
    t = (p.get('label') or p.get('postvalue_label') or '').strip()
    return t


def linea(p):
    v = valor(p)
    if v is None:
        return None
    t = etiqueta(p)
    return f'{v} {t}'.strip()


def condicional(p):
    return bool(p.get('conditional')) or 'ConditionallyApplied' in (p.get('usage_flags') or [])


def texto(s):
    s = re.sub(r'<br\s*/?>', '\n', s or '')
    s = re.sub(r'<span class="highlight[^"]*">(.*?)</span>', r'**\1**', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = html.unescape(s).replace('\xa0', ' ')
    s = re.sub(r'\*\*\s*\*\*', '', s)
    return re.sub(r'[ \t]+', ' ', s).strip()


def main():
    ids = set()
    for line in (ROOT / 'core.json').read_text(encoding='utf8').splitlines():
        line = line.strip().rstrip(',')
        if line.startswith('{') and '"rt":"item"' in line:
            ids.add(json.loads(line)['id'])
    todos = get(URL)
    por_clase = {it.get('class_name'): it.get('id') for it in todos}
    out = {}
    for it in todos:
        if it.get('id') not in ids:
            continue
        P = it.get('properties') or {}
        rec = {'inn': [], 'sec': [], 'comp': []}
        for s in it.get('tooltip_sections') or []:
            k = s.get('section_type')
            for a in s.get('section_attributes') or []:
                props = [n for n in (a.get('properties') or []) if n in P]
                big = [n for n in (a.get('important_properties') or []) + (a.get('elevated_properties') or []) if n in P]
                if k == 'innate':
                    rec['inn'] += [x for x in (linea(P[n]) for n in props + big) if x]
                    continue
                sec = {'k': k, 'd': texto(a.get('loc_string')), 'p': [], 'big': []}
                for n in props:
                    p = P[n]
                    if n == 'AbilityCooldown' or p.get('css_class') == 'cooldown':
                        v = valor(p)
                        if v:
                            sec['cd'] = v
                        continue
                    if n == 'AbilityDuration' or (p.get('css_class') == 'duration' and n.startswith('Ability')):
                        v = valor(p)
                        if v:
                            sec['dur'] = [v, etiqueta(p) or 'Duración']
                        continue
                    x = linea(p)
                    if x:
                        sec['p'].append(x)
                for n in big:
                    v = valor(P[n])
                    if v:
                        sec['big'].append([v, re.sub(r'^de\s+', '', etiqueta(P[n])), condicional(P[n])])
                if sec['d'] or sec['p'] or sec['big'] or sec.get('cd'):
                    rec['sec'].append(sec)
        # los componentes vienen con su nombre interno: se cambian a id
        comp = [por_clase.get(c) if isinstance(c, str) else c for c in it.get('component_items') or []]
        rec['comp'] = [c for c in comp if isinstance(c, int) and c in ids]
        out[str(it['id'])] = rec
    (ROOT / 'items-detalle.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
    print(f'Items con ficha: {len(out)} de {len(ids)}')


if __name__ == '__main__':
    main()
