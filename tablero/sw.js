// Mantenimiento Preventivo LI · service worker "red primero" (siempre la última versión).
// Baja siempre de la red (sin caché del navegador) cuando hay internet; usa la copia guardada solo si no hay red.
// Así las tablets ya no se quedan con una versión vieja. Solo toca archivos de esta app (no Firebase ni externos).
const CACHE = 'tab-cache-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  const ks = await caches.keys();
  await Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (x) { return; }
  if (url.origin !== location.origin) return; // deja pasar Firebase y todo lo externo tal cual
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'reload' }); // siempre de la red, ignora el caché de 10 min
      if (res && res.ok) { try { const c = await caches.open(CACHE); await c.put(req, res.clone()); } catch (x) {} }
      return res;
    } catch (err) {
      const cached = await caches.match(req);
      return cached || Response.error();
    }
  })());
});
