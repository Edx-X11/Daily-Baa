// Daily Baa's service worker: keeps the game's own files on the device so the installed app opens and plays with
// no connection. Files are served from the copy on the device and refreshed in the background, so a new version
// shows the next time the app is opened. Anything outside this list (the VRChat listing, downloads) is left alone.
var CACHE = 'daily-baa-1';
var FILES = [
  './',
  'manifest.webmanifest',
  'static/base.css', 'static/app.css', 'static/edx-load.css', 'static/compat.css',
  'static/baa.js', 'static/app.js', 'static/theme.js', 'static/edx-load.js', 'static/install.js',
  'static/edx-logo.png',
  'static/img/sheep.svg', 'static/img/baa.svg', 'static/img/favicon-32.png', 'static/img/icon-64.png',
  'static/img/icon-192.png', 'static/img/icon-512.png', 'static/img/maskable-512.png', 'static/img/apple-touch-icon.png',
  'static/fonts/Gelasio.woff', 'static/fonts/Gelasio-Italic.woff', 'static/fonts/SourceSans3.woff',
  'static/fonts/SourceSans3-Italic.woff', 'static/fonts/AnonymousPro.woff'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.map(function (name) { return name !== CACHE && name.indexOf('daily-baa-') === 0 ? caches.delete(name) : null; }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;
  var url = new URL(request.url), scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin) return;
  var path = url.pathname.slice(scope.pathname.length);
  var page = path === '' || path === 'index.html';
  if (!page && path !== 'manifest.webmanifest' && path.indexOf('static/') !== 0) return;
  var key = page ? scope.href : request;      // the page is kept once, whatever is after the "?"
  event.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(key).then(function (kept) {
      var fresh = fetch(request).then(function (response) {
        if (response && response.ok) cache.put(key, response.clone());
        return response;
      });
      if (kept) { fresh.catch(function () {}); return kept; }
      return fresh;
    });
  }));
});
