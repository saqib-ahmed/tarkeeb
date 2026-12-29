// Tarkeeb service worker (made by scripts/build_site.py). Version 98ebb2570c2a
const V = 'tarkeeb-98ebb2570c2a';
const CORE = ["./", "manifest.webmanifest", "data.json", "gardaan.json", "gram.json", "colored.json", "qgardaan.json", "qgfull.json", "amr.json", "wbw.json", "course.json", "jameel.woff2", "ui-fonts.css", "quran-font.css"];
const PV = 'tarkeeb-pdf-7e336da7c1';  // worksheet PDFs: own cache, kept across app updates
const PDFS = ["wspdf/All-Worksheets-solved.pdf", "wspdf/Worksheet-1-solved.pdf", "wspdf/Worksheet-10-solved.pdf", "wspdf/Worksheet-11-solved.pdf", "wspdf/Worksheet-12-solved.pdf", "wspdf/Worksheet-13-solved.pdf", "wspdf/Worksheet-14-solved.pdf", "wspdf/Worksheet-15-solved.pdf", "wspdf/Worksheet-16-solved.pdf", "wspdf/Worksheet-17-solved.pdf", "wspdf/Worksheet-18-solved.pdf", "wspdf/Worksheet-19-solved.pdf", "wspdf/Worksheet-2-solved.pdf", "wspdf/Worksheet-20-solved.pdf", "wspdf/Worksheet-21-solved.pdf", "wspdf/Worksheet-22-solved.pdf", "wspdf/Worksheet-23-solved.pdf", "wspdf/Worksheet-24-solved.pdf", "wspdf/Worksheet-25-solved.pdf", "wspdf/Worksheet-26a-solved.pdf", "wspdf/Worksheet-26b-solved.pdf", "wspdf/Worksheet-26c-solved.pdf", "wspdf/Worksheet-27-solved.pdf", "wspdf/Worksheet-28-solved.pdf", "wspdf/Worksheet-29-solved.pdf", "wspdf/Worksheet-3-solved.pdf", "wspdf/Worksheet-30-solved.pdf", "wspdf/Worksheet-31-solved.pdf", "wspdf/Worksheet-32-solved.pdf", "wspdf/Worksheet-33-solved.pdf", "wspdf/Worksheet-34-solved.pdf", "wspdf/Worksheet-35-solved.pdf", "wspdf/Worksheet-36-solved.pdf", "wspdf/Worksheet-37-solved.pdf", "wspdf/Worksheet-38-solved.pdf", "wspdf/Worksheet-39-solved.pdf", "wspdf/Worksheet-4-solved.pdf", "wspdf/Worksheet-40-solved.pdf", "wspdf/Worksheet-41-solved.pdf", "wspdf/Worksheet-42-solved.pdf", "wspdf/Worksheet-43-solved.pdf", "wspdf/Worksheet-45-solved.pdf", "wspdf/Worksheet-5-solved.pdf", "wspdf/Worksheet-6-solved.pdf", "wspdf/Worksheet-7-solved.pdf", "wspdf/Worksheet-8-solved.pdf", "wspdf/Worksheet-9-solved.pdf", "books/index.json", "books/p1.json", "books/p10.json", "books/p11.json", "books/p12.json", "books/p13.json", "books/p14.json", "books/p15.json", "books/p16.json", "books/p17.json", "books/p18.json", "books/p19.json", "books/p2.json", "books/p20.json", "books/p21.json", "books/p22.json", "books/p23.json", "books/p24.json", "books/p25.json", "books/p26.json", "books/p27.json", "books/p28.json", "books/p29.json", "books/p3.json", "books/p30.json", "books/p4.json", "books/p5.json", "books/p6.json", "books/p7.json", "books/p8.json", "books/p9.json"];
// install = only the app itself (fast, so it works offline as soon as possible);
// worksheet PDFs and the grammarians' books are saved afterwards in the background (warm), a few at a time
const warm = () => caches.open(PV).then(c => PDFS.reduce((p, u) => p.then(() => c.match(u).then(h => h || c.add(u).catch(() => {}))), Promise.resolve()));
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== PV).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data === 'warm') e.waitUntil(warm());
  if (e.data === 'ready?') e.waitUntil(caches.open(V).then(c => c.match('./').then(h => h && c.match('data.json'))).then(ok => e.source && e.source.postMessage({ offlineReady: !!ok })));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const url = new URL(r.url);
  // pages and data: newest from the network, the saved copy when offline
  if (url.pathname.includes('/books/')) {
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(PV).then(c => c.put(r, cp)); } return res; })));
    return;
  }
  if (r.mode === 'navigate' || url.pathname.endsWith('.json') || url.pathname.endsWith('.html') || url.pathname === '/') {
    const nav = r.mode === 'navigate', key = nav ? './' : r;
    // a page must never be answered with a redirected response (Android WebView/Chrome refuse it): copy it into a plain one
    const plain = res => res && res.redirected ? res.blob().then(b => new Response(b, { status: 200, headers: res.headers })) : res;
    e.respondWith(fetch(r).then(res => { if (res.ok && !res.redirected) { const cp = res.clone(); caches.open(V).then(c => c.put(key, cp)); } return res; })
      .catch(() => caches.match(key, { ignoreSearch: true }).then(hit => hit || (nav ? caches.match('index.html', { ignoreSearch: true }) : hit)).then(plain)));
    return;
  }
  // fonts, icons, worksheet PDFs: saved copy first, kept after the first use
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })));
});
