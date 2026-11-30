"""Baja el arte grande y la historia (en español latino) de cada héroe.

Guarda:
  sitio/assets/heroes/<id>-fondo.webp   ilustración de fondo del héroe (1400 px de ancho)
  sitio/assets/heroes/<id>-carta.webp   retrato expresivo (carta "gloat" del juego)
  sitio/lore.json                        {id: historia del héroe}

Solo descarga las imágenes que faltan (o todas con --forzar). La historia se revisa cada vez.
Necesita Pillow:  pip install pillow
Uso:  python scripts/arte_heroes.py [--forzar]
"""
import io, json, os, pathlib, sys, time, urllib.request

from PIL import Image

ROOT = pathlib.Path(os.environ.get('DLK_SITIO') or pathlib.Path(__file__).resolve().parent.parent / 'sitio')
API = 'https://api.deadlock-api.com/v1'
UA = {'User-Agent': 'dlkgg-actualizador'}
FORZAR = '--forzar' in sys.argv


def get(url, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(2 * (i + 1))


def guardar(url, destino, ancho=None, calidad=78):
    im = Image.open(io.BytesIO(get(url))).convert('RGBA')
    if ancho and im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    destino.parent.mkdir(parents=True, exist_ok=True)
    im.save(destino, 'WEBP', quality=calidad, method=6)


def main():
    ids = []
    for line in (ROOT / 'core.json').read_text(encoding='utf8').splitlines():
        line = line.strip().rstrip(',')
        if line.startswith('{') and '"rt":"hero"' in line:
            ids.append(json.loads(line)['id'])
    lore_path = ROOT / 'lore.json'
    try:
        lore = {int(k): v for k, v in json.loads(lore_path.read_text(encoding='utf8')).items()}
    except (OSError, ValueError):
        lore = {}
    nuevas, fallos = 0, []
    for hid in ids:
        try:
            h = json.loads(get(f'{API}/assets/heroes/{hid}?language=latam'))
        except Exception as e:
            fallos.append(f'{hid}: {e}')
            continue
        d = h.get('description') or {}
        if isinstance(d, dict) and d.get('lore'):
            lore[hid] = ' '.join(d['lore'].split())
        im = h.get('images') or {}
        for clave, nombre, ancho, q in (('background_image_webp', 'fondo', 1400, 72), ('hero_card_gloat_webp', 'carta', None, 82)):
            destino = ROOT / 'assets' / 'heroes' / f'{hid}-{nombre}.webp'
            if im.get(clave) and (FORZAR or not destino.exists()):
                try:
                    guardar(im[clave], destino, ancho, q)
                    nuevas += 1
                except Exception as e:
                    fallos.append(f'{hid} {nombre}: {e}')
        time.sleep(.3)
    lore_path.write_text(json.dumps({str(k): lore[k] for k in sorted(lore)}, ensure_ascii=False, indent=0) + '\n', encoding='utf8')
    print(f'Héroes: {len(ids)} · imágenes nuevas: {nuevas} · con historia: {len(lore)}')
    for f in fallos[:5]:
        print('  aviso:', f)


if __name__ == '__main__':
    main()
