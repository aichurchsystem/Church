/**
 * sw.js — 오프라인에서도 인명부가 열리게 하는 서비스 워커.
 * 앱 껍데기와 자료 파일을 미리 담아 두고, 사진은 따로 담아 두었다가 나중에 오래된 것부터 지운다.
 */

const VERSION = 'directory-v6';
const PHOTO_CACHE = 'directory-photos-v1';
const PHOTO_LIMIT = 400;

const SHELL = [
  './',
  './index.html',
  './get.html',
  './css/style.css',
  './js/app.js',
  './js/admin.js',
  './js/search.js',
  './js/storage.js',
  './js/csv.js',
  './js/xlsx.js',
  './js/offline.js',
  './js/util.js',
  './data/orgs/f042006b52521952.json',
  './manifest.webmanifest',
  './assets/emblem-white.png',
  './assets/emblem-navy.png',
  './assets/emblem-color.png',
  './assets/fonts/fonts.css',
  './assets/fonts/pretendard-subset.woff2',
  './assets/fonts/noto-serif-kr-600.woff2',
  './assets/fonts/noto-serif-kr-700.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== VERSION && k !== PHOTO_CACHE).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

/** 사진 캐시가 너무 커지지 않게 오래된 것부터 지운다. */
async function trimPhotos(cache) {
  const keys = await cache.keys();
  if (keys.length <= PHOTO_LIMIT) return;
  const extra = keys.length - PHOTO_LIMIT;
  for (let i = 0; i < extra; i += 1) await cache.delete(keys[i]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 사진 — 한 번 받으면 기기에 남겨 두고, 오프라인에서도 보이게 한다.
  if (url.origin === self.location.origin && url.pathname.includes('/data/photos/')) {
    event.respondWith(
      caches.open(PHOTO_CACHE).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        try {
          const res = await fetch(request);
          if (res && res.status === 200) {
            await cache.put(request, res.clone());
            trimPhotos(cache);
          }
          return res;
        } catch {
          return hit || Response.error();
        }
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) {
    // 글꼴 CDN 등 — 한 번 받아 두고 캐시에서 쓴다.
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request)
            .then((res) => {
              const copy = res.clone();
              caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
              return res;
            })
            .catch(() => hit)
      )
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      const network = fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
