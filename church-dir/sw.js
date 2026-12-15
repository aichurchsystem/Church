/**
 * sw.js — 오프라인에서도 인명부가 열리게 하는 서비스 워커.
 * 앱 껍데기와 자료 파일을 미리 담아 두고, 인터넷이 없으면 담아 둔 것을 준다.
 */

const CACHE_PREFIX = 'app-directory-';
/* 2026.12.15 — 발급본(v26) 다시 빌드: 확정 디자인 + 세 번 터치 초기화.
   판이 바뀌면 아래 숫자를 올려 예전 캐시가 남지 않게 한다. */
const VERSION = CACHE_PREFIX + 'v4';

const SHELL = [
  './',
  './index.html',
  './css/style.css',
  './css/church.css',
  './js/data.js',
  './js/app.js',
  './js/admin.js',
  './js/store.js',
  './js/xlsx.js',
  './manifest.webmanifest',
  './assets/demo-cover.jpg',
  './assets/demo-mark.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf(CACHE_PREFIX) === 0 && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  /* 문서는 네트워크 먼저, 없으면 담아 둔 것 */
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  /* 나머지는 담아 둔 것 먼저 */
  event.respondWith(
    caches.match(request).then((hit) => hit || fetch(request).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
      return res;
    }))
  );
});
