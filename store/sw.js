/* 목회도구 스토어 — 오프라인·설치용 서비스 워커
   ────────────────────────────────────────────────────────────────
   · 화면(HTML)은 네트워크 우선 — 가격·재고 같은 내용이 옛것으로 보이지 않게.
   · CSS·JS·이미지·아이콘은 캐시 우선(있으면 바로, 뒤에서 새것으로 채움).
   · 관리자 화면(admin-*.html)은 절대 캐시하지 않습니다 — 항상 네트워크에서 새로 받습니다.
   · 내용을 바꾸면 아래 VERSION 을 올리면 옛 캐시가 지워집니다.
   ──────────────────────────────────────────────────────────────── */
var VERSION = 'store-v1.0.37';

var SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/css/store.css',
  'assets/css/store-gold.css',
  'assets/css/books.css',
  'assets/css/store-play.css',
  'assets/css/store-landscape.css',
  'assets/css/pay-qr.css',
  'assets/js/store-home.js',
  'btlbanner.html',
  'assets/img/btl-banner-full.jpg',
  'assets/img/btl-banner-top.jpg',
  'assets/img/btl-banner-body.jpg',
  'assets/img/apps/07-btlbanner.jpg',
  'assets/js/physical-admin.js',
  'assets/js/mosaic-ad.js',
  'assets/js/app-detail.js',
  'assets/js/vendor/qrcode.js',
  'assets/js/pay-qr.js',
  'assets/js/pay-nicepay.js',
  'assets/js/pay-portone.js',
  'pg-config.js',
  'assets/js/buy-sheet.js',
  'assets/img/apps/01-roulette.svg',
  'assets/img/apps/02-snote.svg',
  'assets/img/apps/03-goldenbell.svg',
  'assets/img/apps/04-bible2027.svg',
  'assets/img/apps/05-directory.svg',
  'assets/img/apps/06-mosaic.svg',
  'assets/js/store.js',
  'assets/js/books.js',
  'assets/js/catalog.js',
  'assets/js/config.js',
  'assets/js/order-lock.js',
  'assets/js/admin-gate.js',
  'assets/js/admin-auth.js',
  'assets/img/favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

var ADMIN_RE = /\/admin-[^/]*\.html(\?|#|$)/;

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(self.registration.scope.replace(location.origin, '')) !== 0) return;

  /* 관리자 화면은 캐시를 거치지 않습니다 (민감한 화면이 옛 캐시로 뜨면 안 됨) */
  if (ADMIN_RE.test(url.pathname)) return;

  /* 화면 이동 — 네트워크 우선, 끊기면 캐시 */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('index.html');
        });
      })
    );
    return;
  }

  /* 그 밖의 파일 — 캐시 우선, 뒤에서 새것으로 바꿔 둡니다 */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
