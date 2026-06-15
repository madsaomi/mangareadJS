const CACHE_NAME = 'mangared-v3';
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/manifest.json',
    '/css/variables.css',
    '/css/base.css',
    '/css/components.css',
    '/css/reader.css',
    '/js/app.js',
    '/js/router.js',
    '/js/utils/helpers.js',
    '/js/utils/api.js',
    '/js/utils/storage.js',
    '/js/utils/theme.js',
    '/js/components/header.js',
    '/js/components/footer.js',
    '/js/components/manga-card.js',
    '/js/components/chapter-list.js',
    '/js/components/genre-sidebar.js',
    '/js/pages/home.js',
    '/js/pages/catalog.js',
    '/js/pages/manga-detail.js',
    '/js/pages/reader.js',
    '/js/pages/library.js',
    '/js/pages/settings.js',
    '/images/favicon.svg',
    '/images/no-cover.svg',
    '/images/icon-192.svg',
    '/images/icon-512.svg',
    '/images/icon-192.png',
    '/images/icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const url = event.request.url;

    if (!url.startsWith(self.location.origin)) return;

    // Static assets - cache first
    if (url.match(/\.(css|js|json|png|jpg|jpeg|svg|webp|ico)$/)) {
        event.respondWith(
            caches.match(event.request).then(cached => cached || fetch(event.request))
        );
        return;
    }

    // SPA navigation - always serve cached index.html, let JS handle routing
    if (event.request.mode === 'navigate') {
        event.respondWith(caches.match('/'));
        return;
    }
});
