const CACHE_NAME = 'webosuseland-cache-v4';
const ASSETS = [
  '/',
  '/index.html',
  '/vite.svg',
  '/assets/v86/libv86.js',
  '/assets/v86/v86.wasm',
  '/assets/v86/v86-fallback.wasm',
  '/assets/v86/seabios.bin',
  '/assets/v86/vgabios.bin',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      await cache.addAll(ASSETS);
    } catch (err) {
      console.warn('SW preload parcial:', err);
    }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
    self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req);
    if (cached) return cached;
    try {
      const resp = await fetch(req);
      if (resp && resp.status === 200 && resp.type === 'basic') {
        cache.put(req, resp.clone());
      }
      return resp;
    } catch (e) {
      return cached || new Response('Offline', { status: 503 });
    }
  })());
});
