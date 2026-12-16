/* كاش بسيط لصفحة تركيب الفايبر عشان تشتغل من غير نت بعد أول فتح.
   بيمسك ملفات التطبيق بس، وأي حاجة تانية بيسيبها للشبكة زي ما هي. */
var CACHE = 'fiber-v1';
var ASSETS = ['./fiber.html', './fiber.webmanifest', './fiber-icon-512.png'];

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

function pageKey(path) {
  if (path === '/fiber.html' || path === '/fiber' || path === '/fiber/' || path === '/fiber/index.html') return './fiber.html';
  return null;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;   // الشبكة الخارجية بتاعة المكتب مش من شغلنا

  var path = url.pathname;
  var key = pageKey(path);
  var isAsset = path === '/fiber.webmanifest' || path === '/fiber-icon-512.png';
  if (!key && !isAsset) return;                       // باقي الموقع زي ما هو

  if (key) {
    // الصفحة: نجيب من الشبكة الأول (عشان التحديثات توصل)، ولو مفيش نت نرجع للكاش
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

  // الأيقونة والمانيفست: من الكاش الأول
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
