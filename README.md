# DLK.GG

Sitio de fans de Deadlock en español: items, héroes y builds, tier list, ranked, tracker, mapa y creador de builds.

## Carpetas

- `sitio/`: la página completa, lista para publicar. Abre `sitio/index.html` con un servidor local (no con doble clic, porque los navegadores bloquean la carga de los archivos `.json`).
- `version-1/`: la versión anterior de la página, solo como referencia.
- `scripts/`: los scripts que bajan los datos de deadlock-api.com y generan los archivos `.json` del sitio.

## Probarlo en tu computadora

Con Python instalado, desde la carpeta `sitio/`:

```
python -m http.server 8000
```

Luego abre http://localhost:8000 en el navegador.

## Publicarlo gratis

En Cloudflare Pages: crea un proyecto conectado a este repositorio, con la carpeta de salida `sitio`. Queda en una dirección gratuita del tipo `dlk-gg.pages.dev`.

## Datos que se actualizan solos

La tarea `.github/workflows/actualizar-datos.yml` corre `scripts/actualizar.py` en GitHub Actions:

- **Cada 3 horas (modo ligero, ~1 min):** winrates de héroes e items, tier list general y por rango, fuerza por etapa, tendencia semanal, counters, duelos de línea, sinergias, tablas de ranked y notas de parche. También detecta solo cuando sale un parche grande.
- **Una vez al día, 09:17 UTC (modo diario, ~10 min):** lo anterior más builds de la comunidad, últimas 30 partidas ranked por héroe, partidas completas e items según el minuto.

Cada actualización guarda los datos en `sitio/` y Cloudflare Pages publica la página sola. Son unas 240 publicaciones al mes, por debajo del límite gratuito de 500.

Para correrla a mano: pestaña **Actions → Actualizar datos → Run workflow**, y elige el modo.

Lo que **no** se actualiza solo: imágenes y textos de héroes, items y habilidades (solo cambian con un parche grande o un héroe nuevo; se regeneran con los scripts `process*.py`), y la lista de jugadores del Tracker.

## Fuente

Los datos son de deadlock-api.com. DLK.GG no está afiliado con Valve. Deadlock y sus imágenes son propiedad de Valve Corporation.
