/* Guarda la app en el móvil para que funcione sin conexión. Sube VERSION en cada cambio. */
const VERSION = 'batu-app-11';
const BASE = ['./', 'index.html', 'css/app.css', 'css/look.css', 'js/tinta.js', 'js/particulas.js', 'img/simbolo-blanco.svg', 'img/logo-batu-blanco.svg', 'js/textos.js', 'js/datos.js', 'js/dibujos.js', 'js/mapa.js', 'js/calendario.js', 'js/app.js', 'lib/maplibre-gl.js', 'lib/maplibre-gl.css', 'datos/mapa-ssd.js', 'datos/mapa-vit.js', 'js/ruta.js', 'datos/ruta-ssd.js', 'datos/ruta-vit.js',
  'fonts/figtree-latin.woff2', 'fonts/figtree-latin-ext.woff2', 'img/peine.webp', 'img/familia.webp', 'img/tambor-mayor.svg', 'img/aldeano.svg', 'img/logo-batu-negro.svg', 'img/icono-app-180.png'];
for (const id of ['peine', 'constitucion', 'santelmo', 'kursaal', 'udalinfo', 'colegio', 'catedral', 'virgenblanca']) BASE.push(`img/lugares/${id}.webp`, `img/lugares/${id}-p.webp`);
for (const i of ['es', 'eu', 'ar', 'ro', 'ur', 'fr']) BASE.push(`docs/excursion-albaola-${i}.pdf`, `docs/excursion-albaola-${i}.webp`, `docs/visita-san-telmo-${i}.pdf`, `docs/visita-san-telmo-${i}.webp`);
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('batu-app-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
