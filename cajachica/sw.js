// Caja Chica · aplicación instalable que FUNCIONA SIN INTERNET (Ing. Omar, 04-dic-2026)
// - Con internet: siempre baja la versión más nueva (red primero) y guarda una copia.
// - Sin internet: abre la copia guardada de la página, sus librerías y las de Firebase.
// - Las lecturas/escrituras de datos (Firestore) NO pasan por aquí: Firebase las guarda en el equipo y las sube al volver la red.
const CACHE = 'cajachica-v2';
const BASE = ['./', './index.html', './li-firebase.js?v=2', './manifest.json', './icono-192.png', './icono-512.png',
  './lib/jspdf.umd.min.js', './lib/jspdf.plugin.autotable.min.js', '../firebase-config.js', '../lib/dialogo-app.js?v=3', './cc-extra.js?v=1',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cajachica-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (/googleapis\.com|firebaseio\.com|identitytoolkit|securetoken/.test(u.hostname)) return;   // datos y sesión: los maneja Firebase
  const propio = u.origin === location.origin, sdk = u.hostname === 'www.gstatic.com';
  if (!propio && !sdk) return;
  if (sdk) { e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); return res; }))); return; }
  // propio: red primero (versión nueva) y, sin internet, la copia guardada
  e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : undefined)).then(m => m || new Response('Sin internet', { status: 503 }))));
});
