// Kharcha — offline cache service worker
// Strategy: NETWORK-FIRST. When online the newest app loads straight away (so updates show up
// on the very next open); when offline or the network is slow (>4s) the saved copy is used.
// Your expense data lives in the page's localStorage, not here — this file only makes the
// app SHELL (HTML/CSS/JS/fonts) load without internet.

const CACHE_NAME = 'kharcha-cache-v2';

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
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const fromNetwork = fetch(event.request).then((res) => {
        if (res && res.status === 200) cache.put(event.request, res.clone());
        return res;
      });
      try {
        // wait for the network, but give up after 4 seconds
        return await Promise.race([
          fromNetwork,
          new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 4000)),
        ]);
      } catch (e) {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        return fromNetwork; // nothing saved yet — keep waiting for the network
      }
    })()
  );
});
