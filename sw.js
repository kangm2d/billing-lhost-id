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

  // Hanya GET yang boleh lewat cache
  if (event.request.method !== 'GET') return;

  // Jangan cache Supabase / API / Cloud
  if (
    url.includes('supabase.co') ||
    url.includes('fonnte') ||
    url.includes('api.')
  ) {
    return;
  }

  // Halaman: online ambil terbaru, offline ambil cache halaman itu sendiri
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(async () => {
        const cached = await caches.match(event.request, { ignoreSearch: true });
        return cached || caches.match('./index.html');
      })
    );
    return;
  }

  // File lain: cache dulu, kalau belum ada ambil online lalu simpan
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (response && (response.ok || response.type === 'opaque')) {
          const copy = response.clone();
          caches.open(OFFLINE_CACHE).then(cache => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});
