// DLK.GG: hace que la página se pueda instalar como app y abra sin internet.
// Con internet siempre pide lo más nuevo (los datos cambian cada 3 horas);
// sin internet usa la última copia guardada.
const VERSION = "dlkgg-v13";
const SHELL = ["/", "/js/01-base-items.js", "/js/02-heroes.js", "/js/03-comun.js", "/js/04-inicio-mapa.js", "/js/05-tracker.js", "/js/06-tier-ranked.js", "/js/07-extras.js", "/js/08-partida-crear.js", "/js/09-wiki.js", "/js/10-herramientas.js", "/js/11-router.js", "/app.css", "/core.json", "/map.json", "/manifest.webmanifest", "/icons/icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isImg = u => /\.(png|webp|jpg|jpeg|svg|gif|ico)$/i.test(u.pathname);
const isFont = u => u.hostname === "fonts.gstatic.com" || u.hostname === "fonts.googleapis.com";

async function networkFirst(req, fallbackToShell) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: fallbackToShell });
    if (hit) return hit;
    if (fallbackToShell) {
      const shell = await cache.match("/");
      if (shell) return shell;
    }
    throw err;
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  // la API de deadlock-api.com (Tracker y partidas en vivo) no se guarda: siempre en vivo
  if (u.origin !== self.location.origin && !isFont(u)) return;
  if (isFont(u) || (u.origin === self.location.origin && isImg(u))) { e.respondWith(cacheFirst(req)); return; }
  e.respondWith(networkFirst(req, req.mode === "navigate"));
});
