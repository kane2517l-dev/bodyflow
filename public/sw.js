/* Generated precache is injected at production build time. External media is deliberately not cached. */
const CACHE_NAME = 'bodyflow-core-__BUILD_REVISION__';
const CORE_URLS = __PRECACHE_URLS__;
const SHELL_URL = __SHELL_URL__;

self.addEventListener('install', event => {
  // Do not activate a partial shell: keep the previous worker if any asset fails.
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_URLS)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('bodyflow-core-') && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(CACHE_NAME).then(async cache => (await cache.match(SHELL_URL)) || fetch(request)));
    return;
  }
  // Only the versioned shell is served from cache; never substitute HTML for missing JS.
  if (!CORE_URLS.includes(url.pathname)) return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache => (await cache.match(url.pathname)) || fetch(request)));
});
