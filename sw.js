'use strict';
// Changer VERSION à chaque mise à jour de l'écran. Le préfixe évite de toucher aux copies locales des autres applis de la même adresse.
const PREFIXE = 'estimation-viabilis-', VERSION = PREFIXE + '13', FICHIERS = ['./', 'index.html', 'app.js', 'rapport.js', 'logo-grand.png', 'facade.jpg', 'vendor/html-to-image.js', 'vendor/jspdf.umd.min.js', 'fonts/montserrat-latin-400-normal.woff2', 'fonts/montserrat-latin-500-normal.woff2', 'fonts/montserrat-latin-600-normal.woff2', 'fonts/montserrat-latin-700-normal.woff2', 'fonts/montserrat-latin-800-normal.woff2', 'fonts/caveat-latin-500-normal.woff2', 'fonts/caveat-latin-700-normal.woff2', 'manifest.webmanifest', 'logo.png', 'icone-180.png', 'icone-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith(PREFIXE) && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// Réseau d'abord, copie locale si le téléphone est hors ligne (polices Google comprises)
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  const req = u.origin === location.origin ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : e.request;
  e.respondWith(fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); e.waitUntil(caches.open(VERSION).then(x => x.put(e.request, c))); } return r; })
    .catch(() => caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || Response.error())));
});
