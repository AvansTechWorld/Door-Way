/* Bump the version on every release so devices pick up new files. */
const C = 'door-way-v3';

const SHELL = [
  './',
  'index.html',
  'styles/app.css',
  'manifest.webmanifest',
  'config/tenant.js',
  'config/presets.js',
  'config/license-public.js',
  'src/main.js',
  'src/core/version.js',
  'src/core/config.js',
  'src/core/license.js',
  'src/core/edition.js',
  'src/core/db.js',
  'src/core/migrate.js',
  'src/core/store.js',
  'src/core/places.js',
  'src/core/people.js',
  'src/core/checkin.js',
  'src/core/attendance.js',
  'src/core/records.js',
  'src/core/backup.js',
  'src/core/pin.js',
  'src/lib/format.js',
  'src/lib/dom.js',
  'src/lib/csv.js',
  'src/ui/render.js',
  'src/ui/theme.js',
  'src/ui/gates.js',
  'src/ui/nav.js',
  'src/ui/checkin.js',
  'src/ui/inside.js',
  'src/ui/records.js',
  'src/ui/setup.js',
  'src/ui/branding.js',
  'src/ui/license.js',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(C).then(cache => cache.addAll(SHELL)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== C).map(key => caches.delete(key))))
      .then(() => clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(C);
    const cached = await cache.match(request, { ignoreSearch: true });
    const network = fetch(request)
      .then(response => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      })
      .catch(() => null);

    if (cached) {
      event.waitUntil(network);
      return cached;
    }
    return (await network) || (request.mode === 'navigate' ? cache.match('index.html') : Response.error());
  })());
});
