/* 미운 오리 오디오북 — 서비스워커
   · 앱 화면(첫 화면·표지·아이콘)은 미리 받아 두어 오프라인에서도 목록이 뜬다.
   · 음원은 처음 들은 트랙을 받으면서 그대로 저장해, 다음부터는 데이터 없이도 들린다. */
const V = "v1";
const CORE = "mo-core-" + V;
const AUDIO = "mo-audio-" + V;
const CORE_FILES = [
  "./", "./index.html", "./manifest.json", "./cover.jpg",
  "./icon-192.png", "./icon-512.png", "./icon-512-maskable.png", "./apple-touch-icon.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CORE).then(c => c.addAll(CORE_FILES)).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(k => k !== CORE && k !== AUDIO)
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (/\.mp3$/i.test(url.pathname)) { e.respondWith(audio(req)); return; }

  if (req.mode === "navigate" || /\.html?$/i.test(url.pathname) || url.pathname.endsWith("/")) {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CORE).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then(hit => hit || caches.match("./index.html")))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CORE).then(c => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => hit))
  );
});

/* 음원: 저장된 것이 있으면 구간(206)으로 잘라 주고,
   없으면 처음부터 한 번에 받아 재생하면서 통째로 저장한다. */
async function audio(req) {
  const cache = await caches.open(AUDIO);
  const hit = await cache.match(req.url);
  if (hit) return slice(hit, req.headers.get("range"));

  const range = req.headers.get("range");
  const fromStart = !range || /^bytes=0-/.test(range);
  if (!fromStart) return fetch(req);   // 중간부터 찾는 요청은 그대로 네트워크로

  try {
    const res = await fetch(req.url, { cache: "no-cache" });
    if (res.status === 200) {
      const copy = res.clone();
      cache.put(req.url, copy).catch(() => {});
    }
    return res;
  } catch (err) {
    const again = await cache.match(req.url);
    if (again) return slice(again, range);
    return new Response("", { status: 503, statusText: "offline" });
  }
}

async function slice(hit, range) {
  if (!range) return hit;
  try {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    if (!m) return hit;
    const blob = await hit.blob();
    const size = blob.size;
    let start = m[1] ? parseInt(m[1], 10) : 0;
    let end = m[2] ? parseInt(m[2], 10) : size - 1;
    if (start >= size) return new Response("", { status: 416, headers: { "Content-Range": "bytes */" + size } });
    end = Math.min(end, size - 1);
    return new Response(blob.slice(start, end + 1), {
      status: 206, statusText: "Partial Content",
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(end - start + 1),
        "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Accept-Ranges": "bytes"
      }
    });
  } catch (e) {
    return hit;
  }
}
