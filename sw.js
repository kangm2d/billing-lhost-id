const OFFLINE_CACHE = 'lhost-billing-v3';
const OFFLINE_FILES = [
  './',
  './index.html',
  './nota.html',
  './manifest.json',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(OFFLINE_CACHE)
      .then(cache => cache.addAll(OFFLINE_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(key => {
        if (key !== OFFLINE_CACHE) return caches.delete(key);
      }))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = event.request.url;

  // Jangan cache Supabase / API / Cloud
  if (
    url.includes('supabase.co') ||
    url.includes('fonnte') ||
    url.includes('api.')
  ) {
    return;
  }

  // Navigasi: index tetap index, nota tetap nota
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const cache = await caches.open(OFFLINE_CACHE);
        const urlObj = new URL(event.request.url);

        // Kalau yang dibuka nota.html, kembalikan nota.html dari cache
        if (urlObj.pathname.includes('nota')) {
          return (await cache.match('./nota.html')) || (await cache.match('./index.html'));
        }
        return (await cache.match('./index.html')) || (await cache.match('./'));
      })
    );
    return;
  }

  // File lain + CDN library: cache dulu, kalau belum ada ambil dari internet lalu simpan
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request).then(response => {
        // Simpan library CDN ke cache biar offline berikutnya bisa cetak
        if (
          response &&
          response.status === 200 &&
          (
            url.includes('cdn.') ||
            url.includes('cdnjs.') ||
            url.includes('unpkg.') ||
            url.includes('jsdelivr.')
          )
        ) {
          const clone = response.clone();
          caches.open(OFFLINE_CACHE).then(cache => {
            cache.put(event.request, clone);
          });
        }
        return response;
      });
    })
  );
});
