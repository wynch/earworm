// Offline support. The build (tools/build.mjs) replaces the two values below: a version taken from the content of
// every file, and the list of files to keep. A new build therefore gets a new cache, and the old one is dropped.
const VERSION = '__VERSION__';
const FILES = ['__FILES__'];
const CACHE = 'earworm-' + VERSION;

// 'no-cache' makes the browser check each file with the server, so a new version never stores files left over
// in the browser's own cache from the version before.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('earworm-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Same-origin GET requests are answered from the cache first; the network is the fallback (and the page itself falls back to the cached shell).
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
