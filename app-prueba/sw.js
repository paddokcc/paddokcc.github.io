// PADDOK TALLERES: guarda la pantalla de la app para que abra aunque no haya internet. Con internet siempre usa la nueva.
const CAJA = 'paddok-talleres-1';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then((c) => c.add(new Request('./', { cache: 'reload' })).catch(() => {}))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('paddok-talleres-') && x !== CAJA).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (q.mode === 'navigate') {
    e.respondWith((async () => { const c = await caches.open(CAJA), red = fetch(q).then((r) => { if (r.ok) c.put('./', r.clone()); return r; }); red.catch(() => {});
      try { return await Promise.race([red, new Promise((_, no) => setTimeout(() => no(new Error('lento')), 6000))]); } catch (x) { return (await c.match('./')) || red; } })());
  } else if (/^(fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com)$/.test(u.hostname)) {
    e.respondWith(caches.open(CAJA).then(async (c) => (await c.match(q)) || fetch(q).then((r) => { if (r.ok || r.type === 'opaque') c.put(q, r.clone()); return r; })));
  }
});
