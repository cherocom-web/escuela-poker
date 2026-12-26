// Guarda la web para usarla sin internet. Con conexión, siempre pide la última versión.
const V = 'escuela-21676cc35b', F = ["./","app.js","app.webmanifest","arte/aprender.svg","arte/azulejo.svg","arte/cm-claro.png","arte/cm-der.png","arte/cm-izq.png","arte/cm.png","arte/datos.svg","arte/logo-claro.png","arte/marca-clara.png","arte/marmol.svg","blackjack-ui.js","blackjack.js","caribe-ui.js","caribe.js","core/blackjack-table.js","core/caribbean-table.js","core/random.js","core/school.js","core/seed.js","core/table.js","fonts/jost.woff2","fotos/blackjack-alta.webp","fotos/blackjack.webp","fotos/caribe-alta.webp","fotos/caribe.webp","fotos/poker-alta.webp","fotos/poker.webp","fotos/ruleta.webp","fotos/sala.webp","fotos/tapete.webp","icono-192.png","icono-48.png","icono-512.png","lessons.js","net.js","poker.js","styles.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('escuela-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || /\.apk$/.test(e.request.url)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).catch(() => caches.match(e.request, { ignoreSearch: true, cacheName: V }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./', { cacheName: V }) : Response.error()))));
});
