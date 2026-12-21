// Cage Six moved to https://therealgitguy.github.io/cage-six/ .
// This worker replaces the old one at /eye-suite-dashboard/cage-six/: it removes only
// Cage Six's old 'cage-six-' caches, then unregisters itself so the forwarding page loads fresh.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cage-six-')).map(k => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll()).then(cs => cs.forEach(c => c.navigate(c.url))));
});
