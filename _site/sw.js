const STATIC_CACHE = 'rawafid-static-v3';

const STATIC_ASSETS = [
  '/fonts/fonts.css',
  '/fonts/thmanyahsans-Regular.woff2',
  '/fonts/thmanyahsans-Light.woff2',
  '/fonts/thmanyahsans-Medium.woff2',
  '/fonts/thmanyahsans-Bold.woff2',
  '/fonts/thmanyahsans-Black.woff2',
  '/fonts/thmanyahseriftext-Black.woff2',
  '/images/ibnfaris-banner.png',
  '/images/ibnfaris-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isStatic =
    isSameOrigin &&
    !url.pathname.endsWith('.html') &&
    (url.pathname.startsWith('/fonts/') ||
      url.pathname.startsWith('/assets/css/') ||
      url.pathname.startsWith('/assets/js/') ||
      url.pathname === '/images/ibnfaris-banner.png' ||
      url.pathname === '/images/ibnfaris-icon.png');

  if (!isStatic) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
