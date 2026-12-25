// Kharcha — offline cache service worker
// Strategy: cache-first, with a silent background refresh whenever online.
// Your expense data itself lives in the page's localStorage, not here —
// this file only makes the app SHELL (HTML/CSS/JS/fonts) load without internet.

const CACHE_NAME = 'kharcha-cache-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      // Serve cache instantly if we have it (works offline); otherwise wait on network.
      return cached || network;
    })
  );
});
