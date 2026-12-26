// Guarda la web para usarla sin internet. Con conexión, siempre pide la última versión.
const V = 'escuela-9eaa5b54fd', F = ["./","app.js","app.webmanifest","arte/aprender.svg","arte/azulejo.svg","arte/bar.svg","arte/blackjack.svg","arte/cm-claro.png","arte/datos.svg","arte/logo-claro.png","arte/marmol.svg","arte/poker.svg","blackjack-ui.js","blackjack.js","core/blackjack-table.js","core/random.js","core/school.js","core/seed.js","core/table.js","fonts/jost.woff2","icono-192.png","icono-48.png","icono-512.png","lessons.js","net.js","poker.js","styles.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('escuela-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || /\.apk$/.test(e.request.url)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.match(e.request, { ignoreSearch: true, cacheName: V }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./', { cacheName: V }) : Response.error()))));
});
