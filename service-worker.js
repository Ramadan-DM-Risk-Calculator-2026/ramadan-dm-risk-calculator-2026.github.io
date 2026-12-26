/* Ramadan DM Risk Calculator (IDF-DAR 2026): offline support.
   The page is answered from the copy saved on the device, and that copy is refreshed in the
   background whenever a connection is available. Change VERSION when the files change. */
var VERSION = '2026-3';
var CACHE = 'ramadan-dm-risk-' + VERSION;
var FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) {
        return cache.addAll(FILES.map(function (file) { return new Request(file, { cache: 'reload' }); }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        var mine = key.indexOf('ramadan-dm-risk-') === 0 || key === 'dm-risk-cache';
        if (mine && key !== CACHE) { return caches.delete(key); }
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') { return; }
  if (new URL(request.url).origin !== self.location.origin) { return; }
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(request, { ignoreSearch: true }).then(function (saved) {
        var fresh = fetch(request).then(function (response) {
          if (response && response.ok && response.type === 'basic') { cache.put(request, response.clone()); }
          return response;
        });
        if (saved) {
          event.waitUntil(fresh.catch(function () { return null; }));
          return saved;
        }
        return fresh.catch(function () {
          if (request.mode === 'navigate') { return cache.match('index.html'); }
          return Response.error();
        });
      });
    })
  );
});
