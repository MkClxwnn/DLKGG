# DLK.GG: guía rápida para Claude

DLK.GG es un sitio de fans de Deadlock en español: estadísticas, builds, tier list, ranked, tracker, wiki y mapa.
- En vivo: https://dlk-gg.pages.dev (Cloudflare Pages, carpeta de salida `sitio/`, rama `main`).
- El dueño escribe en español de México. Responde siempre en español de México; los precios van en MXN.

## Reglas
- **Secretos:** tokens y API keys (Discord, YouTube, etc.) se piden SOLO con el formulario seguro (`request_credential`), nunca en el chat ni en archivos.
- **Commit `819d99f`:** no reescribirlo ni hacer force-push salvo que el dueño escriba "sí, corrígelo".
- **Hook de "Unverified commits":** marca los commits del bot `github-actions` y el `819d99f`. Se contesta en una línea; no se toca nada.
- **Commits:** van directo a `main` y luego `git push`. Antes de hacer commit, haz `git pull --rebase --autostash`, porque el bot sube datos cada 3 h.
- **Datos del juego:** usa solo datos reales de deadlock-api.com. No inventes cifras (ya se quitaron afirmaciones de la wiki sin respaldo).
- deadlocklabs.gg y deadlock.wiki bloquean descargas automáticas; no lo intentes.

## Ahorro de contexto (importante)
- **No leas archivos completos.** Busca con Grep el nombre de la función y lee solo ese rango (`offset`/`limit`).
- `.ignore` saca de las búsquedas lo generado (páginas SEO, `sitio/*.json` de datos, `version-1/`, scripts viejos). Para buscar ahí usa la ruta exacta.
- **No abras** `core.json`, `hero/*.json`, `match/*.json`, `tracker-*.json` ni `ranked-*.json`: son datos grandes. Si necesitas su forma, lee la descripción de abajo o usa `head -c 400`.
- **Verificación proporcional:** si cambias CSS o texto, basta con revisar la ruta afectada. Usa Playwright solo en lo que tocaste, sin capturas salvo que el dueño las pida.
- **No repitas en el chat** lo que ya está en este archivo ni el código que escribiste.

## Estructura
```
sitio/index.html        plantilla (shell). Tiene <base href="/">, bloques <!--seo-->…<!--/seo--> y <!--pre-->…<!--/pre-->,
                        y carga los js/ en orden. NO edites heroes/, items/, wiki/, tier-list/…: los genera paginas_seo.py
sitio/app.css           todos los estilos (secciones marcadas con /* ===== nombre ===== */)
sitio/js/01..10-*.js    el código, scripts clásicos en orden y con alcance global compartido (no son módulos).
                        Todo se ejecuta al final en 10-router.js (route() y la carga de core.json).
sitio/sw.js             service worker (PWA). Si agregas o renombras un js/, actualiza SHELL y sube VERSION
sitio/wiki.json         artículos de la wiki (fuente editable a mano)
sitio/ocultos.json      cuentas que pidieron no aparecer en el tracker (lista de account_id)
sitio/_redirects        reescrituras 200 de Cloudflare (verificación de Google)
scripts/actualizar.py   baja datos (cada 3 h ligero; diario completo) → core.json, hero/, match/, ranked-*, tracker-*
scripts/arte_heroes.py  arte y lore de héroes (diario, necesita Pillow)
scripts/items_detalle.py ficha completa de items → items-detalle.json (diario)
scripts/paginas_seo.py  genera ~370 páginas estáticas + sitemap + robots (correr después de cambiar index.html o wiki.json)
.github/workflows/actualizar-datos.yml   corre lo anterior y hace commit como github-actions
```

### Qué hay en cada js/ (busca la función con Grep)
- **01-base-items:**
  - estado `st` (se guarda en localStorage con `save()`)
  - `h(tag,attrs,...kids)` crea el DOM; `$` es el selector
  - formateadores `fmtN`, `fmtK`, `pct`, `wr`, `date`
  - `icon`, `wrSpan`
  - vista Items: `viewItems`, `renderGrid`
  - panel de item: `openItem`, `closeItem`
- **02-heroes:**
  - lista de héroes: `viewHeroes`, `heroRanking` (podio)
  - ficha tipo juego: `itemCard`, `loadIDet`
  - `heroRecords`, `eternalSection`
  - página de héroe con pestañas: `viewHero`, `heroHeader`, `tabSummary`, `tabBuilds`, `buildPath`, `skillGrid`, `tabPlayers`, `tabLore`
- **03-comun:** `heroAv`, `heroSearch`, `rankBadge`, `matchTable`, `matchCard`, `abilityGrid`
- **04-inicio-mapa:** `viewHome`, `viewMap`, `buildMap`, fases, orden de habilidades
- **05-tracker:**
  - `api(path, ttlMs)` hace las llamadas en vivo a api.deadlock-api.com, con caché
  - `loadHidden`, `loadPlayer`, `liveMatch`, `viewTracker`, `buildTracker`, `trackCard`
- **06-tier-ranked:** `viewTier`, `viewRanked`
- **07-extras:**
  - `toast`, hojas de compartir, favoritos, tooltip de items al pasar el mouse (`pointerover`)
  - gráficas: `lineChart`, `trendChart`
  - secciones del héroe: `matchupSection`, `laneSection`, `itemStageSection`, `patchSection`
- **08-partida-crear:**
  - partida: `viewMatch`, `scoreTable`, `deathMap`
  - planner de builds: `viewPlanner`
  - `viewFavs`, `viewPrivacy`, extras de inicio, instalación PWA, menú "Más"
- **09-wiki:** `loadWiki`, `wikiBlock` (tipos de bloque), glosario (`glShow`), `wikiSearch`, `viewWiki`, `viewWikiArt`
- **10-router:**
  - `SECP`, `slugify`, `buildSlugs` (deben coincidir con paginas_seo.py), `pathOf`, `routeOfURL`, `go2`, `setMeta`, `route()`
  - clicks globales y arranque

### Rutas internas → URL
- `h-ID` → /heroes/slug/, y sus pestañas `h-ID-builds`, `-jugadores` y `-historia`
- `i-ID` → /items/slug/
- `w-slug` → /wiki/slug/
- `p-ID` → /jugador/ID/ (noindex)
- `m-ID` → /partida/ID/ (noindex)
- secciones en `SECP`
- Los enlaces del código usan `#ruta`; el router los convierte en rutas reales.

### Datos
- **core.json:** lista de filas con `rt` igual a:
  - `meta`
  - `hero`: `id`, `n`, `w`, `l`, `m`, `k`, `de`, `as`, `dmg`, `it[{id,…,t}]`, `cmp{n,e[8],a[8]}`
  - `item`: `id`, `n`, `slot`, `tier`, `cost`, `w`, `l`, `m`, `bt`, `sec`
  - `tier`: `mode`, `rows[{h,w,l,m,k,de,as,dmg,nw}]`
  - `rank`, `lb`, `hlb`
- **hero/ID.json:** detalle del héroe (se carga al abrirlo).
- **items-detalle.json:** `{id:{inn[], sec[{k,d,p,big,cd,dur}], comp[]}}`.
- **API en vivo** (CORS abierto): `/v1/players/...`, `/v1/matches/...`, `/v1/leaderboard/...`, `/v1/analytics/scoreboards/players`, `/v1/assets/...?language=latam`.

## Diseño
- Estilo Art Déco oscuro con acento latón `#c9a25b`.
- Fuentes: Antonio (títulos), Cormorant Garamond, Barlow y Barlow Condensed.
- Variables en `:root` de app.css (`--loss`, `--tD`, `--hdrh`…). Reutiliza las clases existentes (`sec-h`, `card`, `seg`, `btn`, `empty`, `note`).
- Antes de crear una clase nueva, búscala con Grep para no chocar con otra (ya pasó con `.mk`, `.kk` e `.icard`).
- Todo debe verse bien en el celular.

## Probar en local
```bash
cd sitio && python3 -m http.server 8000
```
Ese servidor no manda las rutas desconocidas a `index.html`; para probar /heroes/x/ abre las páginas generadas o simula ese fallback.
Playwright ya está instalado (`require('playwright')`).

## Pendientes
- Videos de jugadores pro: falta una API key de YouTube (formulario seguro) o una lista manual del dueño.
- Capturas para la wiki (Guardian, Walker, Patron): las tiene que mandar el dueño.
- Análisis de partida contra el promedio: ofrecido, no pedido aún.
- Servidor de Discord: espera el token por el formulario seguro.
