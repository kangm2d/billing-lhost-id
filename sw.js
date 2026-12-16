const CACHE_NAME = 'kasir-lhost-offline-v1';

// 1. File lokal di repositori GitHub kamu
const LOCAL_ASSETS = [
  './',
  './index.html',
  './nota.html',
  './logo.jpeg'
];

// Tahap Install: Simpan file lokal ke memori perangkat
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(LOCAL_ASSETS))
  );
  self.skipWaiting();
});

// Tahap Activate: Hapus cache versi lama jika ada pembaruan
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => key !== CACHE_NAME && caches.delete(key)))
    )
  );
  self.clients.claim();
});

// Tahap Fetch: Simpan otomatis file lokal + CDN (Tailwind, Firebase SDK, dll)
self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Abaikan koneksi database langsung ke Firebase RTDB agar tidak bentrok
  if (event.request.method !== 'GET' || url.includes('firebasedatabase.app')) {
    return;
  }

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        // Simpan otomatis script/CSS luar (Tailwind, Firebase, Font, dll) saat pertama dibuka online
        if (response && (response.status === 200 || response.type === 'opaque')) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
