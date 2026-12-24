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
// A new worker does not wait for open pages to close: it takes them over as soon as its files are stored. The page
// (js/update.js) relies on that to reload into the new build.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('earworm-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Requests for this app's own files are answered from its cache first. A file that is missing there (other apps
// published on the same site may clear caches they do not own) is fetched and stored again. With no network, a
// page that is not in the cache falls back to the cached shell.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  }).catch(() => (req.mode === 'navigate' ? cache.match('./') : Response.error())))));
});
