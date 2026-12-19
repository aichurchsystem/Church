/* 둘로스 목회 비서(그냥 판) — 서비스 워커. 앱 껍데기(HTML·CSS·JS·글꼴·이미지·아이콘)를 오프라인용으로 캐시한다.
   범위(scope)는 이 sw.js 가 놓인 폴더(/free/ 또는 /Church/doulos-preview/free/) · 캐시 이름은 'doulos-free-shell-…' 로 에이전트판(/agent/)과 부딪히지 않는다.
   /api/* 와 /mcp, /sites/* 는 캐시하지 않고 항상 서버로 보낸다.
   새 버전이 나오면 앱의 '지금 갱신' 배너가 캐시를 지우고 새로고침한다. */
const VERSION = '1.1.0';
const EDITION = 'free';
const CACHE = 'doulos-' + EDITION + '-shell-v' + VERSION;
const SW_PATH = self.location.pathname;
const SHELL = [
  './',
  'index.html',
  'shared.css',
  'app.css',
  'app.js',
  'manifest.webmanifest',
  'fonts/PretendardVariable.woff2',
  'fonts/CormorantGaramond-latin.woff2',
  'img/study-light.jpg',
  'img/newsletter.jpg',
  'img/website.jpg',
  'icons/icon-192.png',
  'icons/favicon-64.png',
  'img/mascot/avatar.png',
  'img/mascot/avatar-hi.png',
  'img/mascot/avatar-work.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('doulos-' + EDITION + '-shell-')).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 서버가 답해야 하는 길은 그대로 통과
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/mcp') || url.pathname.startsWith('/sites/')) return;

  // 페이지 이동: 네트워크 먼저, 실패하면 캐시된 index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put('index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // 정적 파일: 캐시 먼저, 없으면 네트워크
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && url.pathname !== SW_PATH) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
