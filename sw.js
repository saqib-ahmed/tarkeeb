// Tarkeeb service worker (made by scripts/build_site.py). Version 061e3ebf4356
const V = 'tarkeeb-061e3ebf4356';
const CORE = ["./", "index.html", "manifest.webmanifest", "data.json", "gardaan.json", "gram.json", "colored.json", "qgardaan.json", "qgfull.json", "amr.json", "ui-fonts.css", "quran-font.css", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const url = new URL(r.url);
  // pages and data: newest from the network, the saved copy when offline
  if (r.mode === 'navigate' || url.pathname.endsWith('.json') || url.pathname.endsWith('.html') || url.pathname === '/') {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); if (res.ok) caches.open(V).then(c => c.put(r.mode === 'navigate' ? 'index.html' : r, cp)); return res; })
      .catch(() => caches.match(r.mode === 'navigate' ? 'index.html' : r, { ignoreSearch: true })));
    return;
  }
  // fonts, icons, worksheet PDFs: saved copy first, kept after the first use
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })));
});
