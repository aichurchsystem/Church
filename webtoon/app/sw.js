const CACHE = "wt-app-v111";
const CORE = ["./", "./index.html", "./manifest.json", "./cover.jpg",
  "./icon-192.png", "./icon-512.png", "./icon-512-maskable.png", "./apple-touch-icon.png"];
// 회차 그림(ep01~ep51, 186장·약 400MB)은 install 때 미리 받지 않는다 —
// 처음 본 회차만 아래 fetch 핸들러가 캐시에 넣어 오프라인에서도 열린다.

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // 제62화부터의 그림은 두 번째 창고(Church-webtoon2)에서 온다 — 한 번 본 회차는 그것도 오프라인으로.
  const IMG2_HOST = location.host === "aichurchsystem.github.io" && /^\/Church-webtoon2\//.test(url.pathname);
  if (url.origin !== location.origin && !(url.host === "aichurchsystem.github.io" && IMG2_HOST)) return;

  // 그림은 캐시 먼저(한 번 본 회차는 오프라인에서도 열림), 없으면 받아서 저장
  if (/\.(jpg|jpeg|png|webp)$/i.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }).catch(() => hit))
    );
    return;
  }

  // 문서는 네트워크 먼저, 실패하면 캐시
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(hit => hit || caches.match("./index.html")))
  );
});
