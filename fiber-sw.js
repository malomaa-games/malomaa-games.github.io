/* كاش بسيط لصفحتي تركيب الفايبر (الفني والمكتب) عشان يفتحوا من غير نت بعد أول فتح.
   بيمسك ملفات التطبيق بس (الصفحات + المانيفست + الأيقونات).
   أي طلب تاني — فايربيز، تسجيل الدخول، جوجل — بيسيبه للشبكة ومبيلمسوش. */
var CACHE = 'fiber-v3';
var ASSETS = [
  './fiber.html', './fiber.webmanifest', './fiber-icon-192.png', './fiber-icon-512.png',
  './fiber-dash.html', './fiber-dash.webmanifest',
  './fiber-dash-icon-192.png', './fiber-dash-icon-512.png'
];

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
        return k.indexOf('fiber-') === 0 && k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* تحويل مسارات الصفحات لاسم ثابت في الكاش */
function pageKey(path) {
  if (path === '/fiber.html' || path === '/fiber' || path === '/fiber/' || path === '/fiber/index.html') return './fiber.html';
  if (path === '/fiber-dash.html' || path === '/fiber-dash') return './fiber-dash.html';
  return null;
}
var ASSET_PATHS = ['/fiber.webmanifest', '/fiber-icon-192.png', '/fiber-icon-512.png', '/fiber-dash.webmanifest', '/fiber-dash-icon-192.png', '/fiber-dash-icon-512.png'];

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;   /* فايربيز/جوجل/الـauth مش من شغلنا */

  var key = pageKey(url.pathname);
  var isAsset = ASSET_PATHS.indexOf(url.pathname) >= 0;
  if (!key && !isAsset) return;                       /* باقي الموقع زي ما هو */

  if (key) {
    /* الصفحة: الشبكة الأول (عشان التحديثات توصل)، ولو مفيش نت نرجع للكاش */
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(key, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(key).then(function (hit) {
          return hit || new Response('محتاج نت أول مرة', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        });
      })
    );
    return;
  }

  /* الأيقونات والمانيفست: من الكاش الأول */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
