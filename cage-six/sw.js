// Cage Six service worker — bump VERSION on every release so devices pick up the new files.
// Only deletes its own 'cage-six-v*' caches: other apps on this github.io address share Cache Storage.
const VERSION = 'cage-six-v1.2';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
const FONTS = 'cage-six-fonts';

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's HTTP cache so a release never saves stale files
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('cage-six-v') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => self.clients.matchAll().then(cs => cs.forEach(c => c.postMessage({ type: 'offline-ready', version: VERSION })))));
});
self.addEventListener('message', e => {
  if (e.data === 'status') caches.open(VERSION).then(c => c.keys()).then(k => e.source && e.source.postMessage({ type: k.length >= CORE.length ? 'offline-ready' : 'offline-pending', version: VERSION }));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // The page itself: network first (so updates arrive), saved copy when offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); }
      return r;
    }).catch(() => caches.match('index.html', { ignoreSearch: true }).then(r => r || caches.match('./', { ignoreSearch: true }))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; })));
});
