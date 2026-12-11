/* 미운 오리 오디오북 — 서비스워커
   · 앱 화면(첫 화면·표지·아이콘)은 미리 받아 두어 오프라인에서도 목록이 뜬다.
   · 음원은 그대로 네트워크로 흘려보낸다(재생이 막히지 않게).
   · 앱에서 '오프라인 저장'을 누르면 그 음원이 이 캐시에 들어오고,
     그다음부터는 데이터 없이도 재생된다. */
const V = "v2";
const CORE = "mo-core-" + V;
const AUDIO = "mo-audio-v1";          // 음원 캐시는 앱 버전이 바뀌어도 그대로 둔다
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

/* 저장된 음원이면 구간(206)으로 잘라 주고, 아니면 네트워크로 그대로 넘긴다. */
async function audio(req) {
  let hit = null;
  try { hit = await (await caches.open(AUDIO)).match(req.url); } catch (e) {}
  if (!hit) return fetch(req);
  return slice(hit, req.headers.get("range"));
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
