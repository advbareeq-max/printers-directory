/* دليل المطابع - service worker */
var CACHE = 'printers-v3';
var SHELL = ['./', './index.html', './data.json', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function netFirst(req, fallbackUrl) {
  return fetch(req).then(function (resp) {
    var copy = resp.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); });
    return resp;
  }).catch(function () {
    return caches.match(req).then(function (hit) { return hit || caches.match(fallbackUrl); });
  });
}

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (e.request.method !== 'GET') return;

  // صفحات وبيانات: الأحدث من الشبكة الأول، والكاش وقت انقطاع النت
  if (e.request.mode === 'navigate' || url.pathname.slice(-9) === 'data.json') {
    e.respondWith(netFirst(e.request, './index.html'));
    return;
  }

  e.respondWith(
    caches.match(e.request).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (resp) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return resp;
      });
    })
  );
});
