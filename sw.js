/* Drainage Field Book – service worker.
   App shell: precached, cache-first; old app caches removed on activate.
   Map tiles (OpenStreetMap, Esri World Imagery): cache-first in a separate cache that survives app updates,
   capped at TILE_MAX tiles, oldest dropped first.
   Bump VERSION whenever index.html, the manifest, the icons or the vendor files change, so phones pick up the new files. */
'use strict';
const VERSION = 'v7-dltest';
const CACHE = 'field-book-' + VERSION;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './vendor/leaflet.js',
  './vendor/leaflet.css'
];
const TILE_CACHE = 'fb-tiles-v1';
const TILE_MAX = 2000;
const TILE_RE = /^https:\/\/(tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png|server\.arcgisonline\.com\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tile\/\d+\/\d+\/\d+)$/;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('field-book-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

let putsSinceTrim = 0;
async function trimTiles(cache) {
  const keys = await cache.keys(); // insertion order: oldest first
  for (let i = 0; i < keys.length - TILE_MAX; i++) await cache.delete(keys[i]);
}
async function tileFetch(event) {
  const req = event.request, cache = await caches.open(TILE_CACHE);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  const res = await fetch(req); // network errors reach the page as a failed tile
  if (res.ok) { // only CORS responses: opaque ones would count several MB each against the storage quota
    event.waitUntil(cache.put(req.url, res.clone()).then(() => {
      if (++putsSinceTrim >= 25) { putsSinceTrim = 0; return trimTiles(cache); }
    }).catch(() => {}));
  }
  return res;
}

/* Export files: the page puts each file in the 'fb-dl' cache under ./__dl/<id>/<name> and links to it,
   so the browser's download manager gets a normal URL (some browsers ignore blob: downloads).
   Entries older than DL_KEEP are removed whenever an export file is served. */
const DL_KEEP = 2 * 60 * 60 * 1000;
async function dlFetch(url) {
  const c = await caches.open('fb-dl');
  const hit = await c.match(url);
  c.keys().then(keys => keys.forEach(k => {
    const id = (k.url.split('/__dl/')[1] || '').split('/')[0];
    const t = parseInt(id.slice(0, -6), 36);
    if (t && Date.now() - t > DL_KEEP) c.delete(k);
  })).catch(() => {});
  return hit || new Response('This export link has expired. Go back to the app and export again.', {status: 404, headers: {'Content-Type': 'text/plain'}});
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (TILE_RE.test(req.url)) { event.respondWith(tileFetch(event).catch(() => Response.error())); return; }
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  if (u.pathname.includes('/__dl/')) { event.respondWith(dlFetch(req.url)); return; }
  event.respondWith(
    caches.match(req, {ignoreSearch: true}).then(hit => {
      if (hit) return hit;
      return fetch(req).catch(() => {
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
