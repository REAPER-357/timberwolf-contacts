// Timberwolf Contacts service worker: everything the app needs is local, so it works fully offline.
const CACHE = 'timberwolf-contacts-v4';
const ASSETS = ['./', './index.html', './css/app.css', './manifest.json', './icon.png', './small-icon.png'];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE)
            .then(cache => Promise.all(ASSETS.map(u => cache.add(u).catch(() => {}))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;                       // never touch webhook POSTs
    if (new URL(req.url).origin !== location.origin) return; // only our own files
    // Network first so updates arrive when online; cached copy when offline
    event.respondWith(
        fetch(req).then(res => {
            if (res && res.ok) {
                const copy = res.clone();
                caches.open(CACHE).then(c => c.put(req, copy));
            }
            return res;
        }).catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
    );
});
