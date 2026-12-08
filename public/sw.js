// Service worker mínimo: guarda a "casca" do app para abrir rápido.
// Os dados (API) sempre vêm da rede.
const CACHE = 'origem-v3';
const ARQUIVOS = ['/', '/styles.css', '/js/app.js', '/js/admin.js', '/js/aluno.js', '/js/jiujitsu.js', '/logo.png', '/logo-192.png', '/manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  // rede primeiro, cache como reserva (sem internet)
  e.respondWith(fetch(e.request).then(r => {
    const copia = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copia));
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('/'))));
});
