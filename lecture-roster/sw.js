/* 강의 명부 — 오프라인·설치용 서비스 워커
   ────────────────────────────────────────────────────────────────
   · 범위는 이 폴더(lecture-roster/) 안만. 루트 /Church/sw.js, /Church/store/sw.js 와 겹치지 않는다.
   · 화면(HTML)은 네트워크 우선 — 새 화면·수정이 옛것으로 보이지 않게.
   · 글꼴·아이콘은 담아 둔 것 먼저(있으면 바로, 뒤에서 새것으로 바꿔 둠).
   · Apps Script 요청(다른 출처)은 손대지 않는다.
   · 내용을 바꾸면 아래 VERSION 을 올리면 옛 캐시가 지워집니다.
   ──────────────────────────────────────────────────────────────── */
var VERSION = 'lecture-roster-v2';

var SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './fonts/Pretendard.woff2',
  './fonts/Hahmlet-700.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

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
      return Promise.all(keys.filter(function (k) {
        return k.indexOf('lecture-roster-') === 0 && k !== VERSION;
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

  var scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;

  /* 화면 이동 — 네트워크 우선, 끊기면 담아 둔 화면 */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* 글꼴·아이콘·매니페스트 — 담아 둔 것 먼저, 뒤에서 새것으로 */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
