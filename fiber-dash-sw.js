/* كاش صفحة المكتب لوحدها (سكربت منفصل عن كاش صفحة الفني عشان كل تطبيق يبقى مستقل). */
var CACHE = 'fiber-dash-v1';
var ASSETS = [
  './fiber-dash.html', './fiber-dash.webmanifest',
  './fiber-dash-icon-192.png', './fiber-dash-icon-512.png'
];
var ASSET_PATHS = ['/fiber-dash.webmanifest', '/fiber-dash-icon-192.png', '/fiber-dash-icon-512.png'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf('fiber-dash-') === 0 && k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  var isPage = (url.pathname === '/fiber-dash.html' || url.pathname === '/fiber-dash');
  var isAsset = ASSET_PATHS.indexOf(url.pathname) >= 0;
  if (!isPage && !isAsset) return;

  if (isPage) {
    /* الشبكة الأول، ولو مفيش نت نرجع للكاش */
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put('./fiber-dash.html', copy); }); }
        return res;
      }).catch(function () {
        return caches.match('./fiber-dash.html').then(function (hit) {
          return hit || new Response('محتاج نت أول مرة', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      });
    })
  );
});
