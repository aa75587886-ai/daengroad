// 댕로드 기본 오프라인 캐시 SW (즉시 업데이트 적용용 최소 수정본)

// [변경] 배포 때마다 버전 올려서 캐시 강제 갱신
const CACHE_NAME = "daengroad-v2025-09-26-01";

const ASSETS = [
  "/", "/index.html", "/login.html",
  "/manifest.webmanifest",
  "/assets/logo.png",
  "/assets/daengroad-icon-192.png",
  "/assets/daengroad-icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      // [변경] HTTP 캐시 우회(최신 파일 강제 받기)
      .then((cache) => cache.addAll(ASSETS.map(u => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// [추가] 페이지가 'SKIP_WAITING' 메시지를 보내면 즉시 새 SW로 교체
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const accept = req.headers.get("accept") || "";
  const isHTML = accept.includes("text/html");

  // [변경] HTML은 네트워크 우선 → 실패 시 캐시 (배포 직후 최신 반영)
  if (isHTML) {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // 그 외 정적 리소스는 캐시 우선 → 없으면 네트워크
  e.respondWith(
    caches.match(req).then((cached) =>
      cached || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        return res;
      })
    )
  );
});
