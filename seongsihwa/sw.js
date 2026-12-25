/* 한국성시화운동협의회 회계 — 서비스워커
   · 화면(index.html)·아이콘·암호화된 초기자료(data.enc.json)를 미리 받아 두어
     인터넷이 없어도 잠금 화면과 장부가 그대로 열린다.
   · 장부 원본은 브라우저 저장소(localStorage)에 있으므로 여기서는 파일만 다룬다.
   · 파일을 새로 올리면 아래 V 를 올려 캐시를 갈아끼운다. */
const V = "v4";
const CORE = "ssh-core-" + V;
const CORE_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./data.enc.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-512-maskable.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CORE)
      .then(c => c.addAll(CORE_FILES))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CORE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 화면은 새 것을 먼저 받고, 실패하면 저장해 둔 화면으로 연다
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CORE).then(c => c.put("./index.html", copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("./index.html").then(r => r || caches.match("./")))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CORE).then(c => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => new Response("", { status: 504, statusText: "offline" }));
    })
  );
});
