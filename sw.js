// Lakjit Service Worker — network-first so updates reach people quickly,
// with the cache as the offline fallback.
const CACHE_NAME = 'lakjit-v17';
const PRECACHE = [
    '/', '/index.html', '/manifest.json',
    '/static/style.css', '/static/app.js',
    '/static/vendor/lunar.js', '/static/vendor/html2canvas.min.js',
    '/static/quotes.json', '/static/holidays.json',
    '/static/card.js', '/static/greetings.json', '/static/cards.json', '/static/fonts/NotoSerifTC-900-sub.woff2',
    '/static/lak-jit.jpg', '/static/icon-192.png', '/static/icon-512.png'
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
    if (url.pathname.startsWith('/api/')) return; // never cache push API calls

    // Card photos never change under the same name: serve from cache first (they are big)
    if (sameOrigin && url.pathname.startsWith('/static/cards/')) {
        event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
            if (res && res.status === 200) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(req, copy)); }
            return res;
        })));
        return;
    }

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

// Web push: 初一 / 十五 reminders sent by the server two days ahead.
self.addEventListener('push', (event) => {
    let data = {};
    try { data = event.data ? event.data.json() : {}; } catch (e) { /* plain text */ }
    event.waitUntil(self.registration.showNotification(data.title || '曆日 Lakjit', {
        body: data.body || '',
        tag: data.tag || 'lakjit',
        icon: '/static/icon-192.png',
        badge: '/static/icon-192.png',
        data: { url: data.url || '/' }
    }));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const url = (event.notification.data && event.notification.data.url) || '/';
    event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
        for (const c of list) { if ('focus' in c) return c.focus(); }
        return self.clients.openWindow(url);
    }));
});
