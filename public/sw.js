// Service worker de Construye tu Pueblo: funciona sin conexión tras la primera visita.
// - Archivos con hash (/assets/): caché primero (son inmutables).
// - Página principal: red primero (para recibir actualizaciones) y caché como respaldo.
// - Resto (iconos, manifiesto): devuelve la caché y se refresca en segundo plano.
const CACHE = 'pueblo-v2';
const SHELL = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(u => c.add(u).catch(() => {})));
    try { // precarga los archivos con hash que usa la página
      const html = await (await fetch('./', { cache: 'no-store' })).text();
      const urls = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map(m => m[1]);
      await Promise.all(urls.map(u => c.add(u).catch(() => {})));
    } catch { /* sin red durante la instalación */ }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
const put = (req, res) => { if (res && res.ok) { const c = res.clone(); caches.open(CACHE).then(ca => ca.put(req, c)); } return res; };
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(req, { ignoreVary: true }).then(r => r || fetch(req).then(res => put(req, res))));
  } else if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => put('./', res)).catch(() => caches.match('./', { ignoreVary: true }).then(r => r || caches.match(req, { ignoreVary: true }))));
  } else {
    e.respondWith(caches.match(req, { ignoreVary: true }).then(r => { const net = fetch(req).then(res => put(req, res)).catch(() => r); return r || net; }));
  }
});
