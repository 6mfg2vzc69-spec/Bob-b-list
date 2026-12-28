const CACHE_NAME = "bobs-list-v2026.12.28-3";
const ASSETS = [
  "./",
  "./styles.css",
  "./data.js",
  "./app.js",
  "./manifest.json",
  "./apple-touch-icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((asset) =>
          fetch(new Request(asset, { cache: "reload" })).then((res) => {
            if (!res.ok) throw new Error(`Failed to precache ${asset}`);
            return cache.put(asset, res);
          })
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith("bobs-list-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const cacheKey = event.request.mode === "navigate" ? "./" : url.pathname;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(cacheKey).then((cached) => cached || fetch(event.request))
    )
  );
});