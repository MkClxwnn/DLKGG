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

## Datos

Los datos son de deadlock-api.com y corresponden al 29 de noviembre de 2026. DLK.GG no está afiliado con Valve. Deadlock y sus imágenes son propiedad de Valve Corporation.
