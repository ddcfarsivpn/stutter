const CACHE_NAME = 'stutter-trainer-v1';
const urlsToCache = [
  '/',
  '/stutter-trainer.html',
  '/stutter-trainer.js',
  '/images/icon-192.png',
  '/images/icon-512.png'
];

// نصب Service Worker و کش کردن فایل‌ها
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

// دریافت درخواست‌ها و پاسخ از کش (در صورت وجود)
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // اگر پاسخ در کش وجود داشت، آن را برگردان
        if (response) {
          return response;
        }
        // در غیر این صورت، درخواست را به شبکه بفرست
        return fetch(event.request);
      }
    )
  );
});