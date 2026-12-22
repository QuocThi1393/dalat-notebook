// Tăng số này khi đổi file trong vendor/ hoặc icons/. index.html và places.json tự cập nhật, không cần tăng.
const SHELL_CACHE = 'dalat-shell-v2';
const PHOTO_CACHE = 'dalat-photos-v1';
const TILE_CACHE = 'dalat-tiles-v1';
const KEEP = [SHELL_CACHE, PHOTO_CACHE, TILE_CACHE];
const NETWORK_TIMEOUT_MS = 4000;

const SHELL = [
  './',
  './data/places.json',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './vendor/tailwindcss.js',
  './vendor/leaflet.js',
  './vendor/leaflet.css',
  './vendor/fonts.css',
  './vendor/fonts/be-vietnam-pro-latin-400-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-500-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-600-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-700-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-ext-400-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-ext-500-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-ext-600-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-ext-700-normal.woff2',
  './vendor/fonts/be-vietnam-pro-vietnamese-400-normal.woff2',
  './vendor/fonts/be-vietnam-pro-vietnamese-500-normal.woff2',
  './vendor/fonts/be-vietnam-pro-vietnamese-600-normal.woff2',
  './vendor/fonts/be-vietnam-pro-vietnamese-700-normal.woff2',
  './vendor/fonts/lora-latin-600-normal.woff2',
  './vendor/fonts/lora-latin-700-normal.woff2',
  './vendor/fonts/lora-latin-ext-600-normal.woff2',
  './vendor/fonts/lora-latin-ext-700-normal.woff2',
  './vendor/fonts/lora-vietnamese-600-normal.woff2',
  './vendor/fonts/lora-vietnamese-700-normal.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Có mạng: lấy bản mới nhất. Mất mạng hoặc mạng quá chậm: dùng bản đã lưu.
async function networkFirst(request, cacheKey) {
  const cache = await caches.open(SHELL_CACHE);
  const network = fetch(request.url, { cache: 'no-cache' }).then(async (res) => {
    if (res.ok) await cache.put(cacheKey, res.clone());
    return res;
  });
  network.catch(() => {});
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS));
  const res = await Promise.race([network, timeout]).catch(() => null);
  if (res && res.ok) return res;
  return (await cache.match(cacheKey)) || network;
}

async function cacheFirst(request) {
  return (await caches.match(request)) || fetch(request);
}

// Ảnh quán và ô bản đồ đã xem thì lưu lại để xem khi mất mạng, có giới hạn số lượng
async function cacheFirstLimited(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request.url);
  if (cached) return cached;
  const res = await fetch(request.url, { mode: 'cors', credentials: 'omit', referrerPolicy: request.referrerPolicy });
  if (res.ok) {
    await cache.put(request.url, res.clone());
    const keys = await cache.keys();
    if (keys.length > limit) await Promise.all(keys.slice(0, keys.length - limit).map((k) => cache.delete(k)));
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.hostname === 'tile.openstreetmap.org') {
    event.respondWith(cacheFirstLimited(request, TILE_CACHE, 400));
  } else if (url.hostname === 'lh3.googleusercontent.com') {
    event.respondWith(cacheFirstLimited(request, PHOTO_CACHE, 200));
  } else if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') event.respondWith(networkFirst(request, './'));
    else if (url.pathname.endsWith('/data/places.json')) event.respondWith(networkFirst(request, './data/places.json'));
    else event.respondWith(cacheFirst(request));
  }
});
