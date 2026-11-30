# DLK.GG

Sitio de fans de Deadlock en español: items, héroes y builds, tier list, ranked, tracker, mapa y creador de builds.

## Carpetas

- `sitio/`: la página completa, lista para publicar. `index.html` es la base, `js/` el código (un archivo por sección, se cargan en orden) y `app.css` los estilos. Las carpetas `heroes/`, `items/`, `tier-list/`, etc. y `sitemap.xml` las genera `scripts/paginas_seo.py`; no se editan a mano.
- `version-1/`: la versión anterior de la página, solo como referencia.
- `scripts/`: los scripts que bajan los datos de deadlock-api.com y generan los archivos `.json` del sitio.

## Probarlo en tu computadora

Con Python instalado, desde la carpeta `sitio/`:

```
python -m http.server 8000
```

Luego abre http://localhost:8000 en el navegador. Las direcciones de partidas (`/partida/…`) solo funcionan ya publicadas en Cloudflare, que manda cualquier dirección desconocida a `index.html`.

## Publicarlo gratis

En Cloudflare Pages: crea un proyecto conectado a este repositorio, con la carpeta de salida `sitio`. Queda en una dirección gratuita del tipo `dlk-gg.pages.dev`.

## Datos que se actualizan solos

La tarea `.github/workflows/actualizar-datos.yml` corre `scripts/actualizar.py` en GitHub Actions:

- **Cada 3 horas (modo ligero, ~1 min):** winrates de héroes e items, tier list general y por rango, fuerza por etapa, tendencia semanal, counters, duelos de línea, sinergias, tablas de ranked y notas de parche. También detecta solo cuando sale un parche grande.
- **Una vez al día, 09:17 UTC (modo diario, ~10 min):** lo anterior más builds de la comunidad, últimas 30 partidas ranked por héroe, partidas completas e items según el minuto.

Después de bajar los datos corre `scripts/paginas_seo.py`, que rehace las páginas para Google (ver abajo). Cada actualización guarda los datos en `sitio/` y Cloudflare Pages publica la página sola. Son unas 240 publicaciones al mes, por debajo del límite gratuito de 500.

Para correrla a mano: pestaña **Actions → Actualizar datos → Run workflow**, y elige el modo.

El **Tracker** y las **partidas** se consultan en vivo desde el navegador a deadlock-api.com: se puede buscar a cualquier jugador por su nombre de Steam, por el link de su perfil o por su ID, y abrir cualquier partida. Cada perfil tiene su dirección (`/jugador/<ID>/`) y cada partida la suya (`/partida/<ID>/`); Google no las indexa. La lista de los mejores clasificados que sale sin búsqueda sí viene de los archivos `tracker-*.json`.

**Ocultar a un jugador:** agrega su ID de cuenta (SteamID3, el número que sale en `/jugador/<ID>/`) a `sitio/ocultos.json`, por ejemplo `[123456789]`. Su perfil deja de mostrarse y su nombre no aparece en las partidas.

Lo que **no** se actualiza solo: imágenes y textos de héroes, items y habilidades (solo cambian con un parche grande o un héroe nuevo; se regeneran con los scripts `process*.py`), y la lista de mejores clasificados del Tracker.

## Página de cada héroe

Tiene cuatro pestañas, cada una con su dirección: Resumen (`/heroes/paige/`), Builds (`/heroes/paige/builds/`), Mejores jugadores (`/heroes/paige/jugadores/`) e Historia (`/heroes/paige/historia/`). La cabecera usa el arte del juego y la historia sale en español latino; ambos los baja `scripts/arte_heroes.py` (a `sitio/assets/heroes/` y `sitio/lore.json`), que corre solo una vez al día y solo descarga las imágenes que faltan (para volver a bajarlas todas: `--forzar`). La tabla de mejores jugadores de cada héroe se consulta en vivo a deadlock-api.com.

## Ficha de items, ranking, récords y Eternos

- **Ficha de cada item** (al pasar el mouse por cualquier ícono de item, o al tocarlo en el celular): stats base, pasivo/activo con su texto, recuadros de stats (con "Condicional"), recarga, duración y de qué item se mejora o a cuál. Sale de `sitio/items-detalle.json`, que genera `scripts/items_detalle.py` una vez al día con los datos del juego en español latino.
- **Ranking de héroes** en la página de Héroes: podio con el top 3 y lista, por winrate, más jugados, bajas, KDA, daño o almas, y por rango.
- **Récords** de cada héroe (más bajas, daño y almas en una partida desde el último parche grande): en vivo, en la pestaña Mejores jugadores.
- **Cómo juegan los Eternos**: en el Resumen de cada héroe, comparación de los jugadores Eternos contra el promedio (guardado por `actualizar.py` en `hero/<id>.json`, campo `cmp`).

## Páginas para Google

Cada héroe, item y sección tiene su propia dirección, por ejemplo `/heroes/siete/`, `/items/carga-extra/` o `/tier-list/`. `scripts/paginas_seo.py` crea una página pequeña para cada una con su título, descripción, imagen para compartir y un resumen en texto, más `sitemap.xml` y `robots.txt`. Los nombres en inglés para los títulos (por ejemplo "Siete (Seven)") salen de `scripts/nombres_en.json`.

Los links viejos con `#` (por ejemplo `/#h-6`) siguen funcionando y se cambian solos a la dirección nueva.

## Wiki

Los artículos de la wiki están en `sitio/wiki.json`: categorías (`cats`) y artículos (`arts`), cada uno con `s` (dirección, por ejemplo `almas` → `/wiki/almas/`), `t` (título), `d` (descripción para Google), `c` (categoría) y `b` (bloques). Tipos de bloque: `p` (párrafo), `h` (subtítulo), `ul`/`ol` (lista), `tip` (consejo), `table` (`{"cols": [...], "rows": [[...]]}`), `dl` (glosario: pares término-definición), `live` (`tiers` = precios y cantidad de items de la tienda actual; `camps` = tiempos de campamentos sacados de `map.json`), `map` (mini-mapa: `{"layers": ["weak", "midboss", "lanes"…], "cap": "pie de foto"}`, con las mismas capas que el Mapa), `icons` (fila de íconos: `[["assets/wiki/guardian.svg", "Título", "Texto corto"], …]`), `img` (imagen propia: `{"src": "assets/wiki/captura.webp", "cap": "pie de foto"}`), `items` (los items más comprados de cada categoría y nivel) y `abilities` (las habilidades del héroe más jugado). Cada artículo puede llevar `i` con su ícono. Dentro del texto: `**negritas**`, `[texto](/ruta/)` para links y `[[término|texto]]` para marcar una palabra del glosario (al pasar el mouse o tocarla sale su definición).

Para agregar capturas del juego: guarda la imagen en `sitio/assets/wiki/` (mejor en `.webp`) y agrega un bloque `["img", {"src": "assets/wiki/nombre.webp", "cap": "…"}]` donde quieras que aparezca. Los íconos de `sitio/assets/wiki/` son los oficiales del juego, descargados de deadlock-api.com. Después de editarlo, `scripts/paginas_seo.py` genera las páginas (lo hace solo en cada actualización).

Los números de la wiki salen de los archivos del juego publicados por deadlock-api.com (`/v1/assets/generic-data`, `npc-units`, `misc-entities` y `heroes`). Si un parche los cambia, hay que actualizarlos en `wiki.json`.

## App instalable

DLK.GG se puede instalar como app en el celular o la computadora (`sitio/manifest.webmanifest`, íconos en `sitio/icons/`). `sitio/sw.js` guarda una copia de lo que se visita para que abra sin internet; con internet siempre pide lo más nuevo. Las imágenes se guardan sin volver a pedirlas: si cambias una imagen que ya existía (por ejemplo el mapa), sube el número de `VERSION` en `sitio/sw.js` para que se renueve.

## Fuente

Los datos son de deadlock-api.com. DLK.GG no está afiliado con Valve. Deadlock y sus imágenes son propiedad de Valve Corporation.
