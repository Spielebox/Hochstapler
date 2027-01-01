// Service Worker: Die App startet auch ohne Netz (Pass-and-Play). Mehrspieler braucht weiterhin Internet.
const CACHE = 'hochstapler-v1';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // Server-Anfragen (Worker) nie abfangen
  if (r.mode === 'navigate') { e.respondWith(nav(r)); return; }
  e.respondWith(caches.match(r).then(c => {
    const n = fetch(r).then(x => { if (x.ok) caches.open(CACHE).then(k => k.put(r, x.clone())); return x; }).catch(() => c);
    return c || n;
  }));
});
// Seite: zuerst aus dem Netz (damit Updates sofort ankommen), nach 4 Sekunden oder ohne Netz aus dem Speicher
async function nav(r) {
  try {
    const x = await Promise.race([fetch(r), new Promise((_, j) => setTimeout(j, 4000))]);
    if (x.ok) { const k = await caches.open(CACHE); k.put('index.html', x.clone()); }
    return x;
  } catch (err) {
    return (await caches.match('index.html', { ignoreSearch: true })) || (await caches.match('./')) || Response.error();
  }
}
