self.addEventListener('install', e => {
    self.skipWaiting(); // Immediately install
});

self.addEventListener('activate', e => {
    // Clear all caches
    e.waitUntil(
        caches.keys().then(keys => Promise.all(
            keys.map(key => caches.delete(key))
        ))
    );
    self.clients.claim(); // Take control immediately
});

self.addEventListener('fetch', e => {
    // Bypass cache entirely
    e.respondWith(fetch(e.request));
});
