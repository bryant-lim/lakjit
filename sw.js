// Lakjit Service Worker — network-first so updates reach people quickly,
// with the cache as the offline fallback.
const CACHE_NAME = 'lakjit-v8';
const PRECACHE = [
    '/', '/index.html', '/manifest.json',
    '/static/style.css', '/static/app.js',
    '/static/vendor/lunar.js', '/static/vendor/html2canvas.min.js',
    '/static/quotes.json', '/static/holidays.json',
    '/static/lak-jit.jpg', '/static/icon-192.jpg', '/static/icon-512.jpg'
];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(PRECACHE)));
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    const sameOrigin = url.origin === self.location.origin;
    const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
    if (!sameOrigin && !isFont) return;

    event.respondWith(
        fetch(req).then((res) => {
            if (res && res.status === 200 && (res.type === 'basic' || isFont)) {
                const copy = res.clone();
                caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
        }).catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('/index.html') : Response.error())))
    );
});
