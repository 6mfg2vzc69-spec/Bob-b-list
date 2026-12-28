
const CACHE_NAME = "bobs-list-v2026.12.28-6";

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
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key =>
            key.startsWith("bobs-list-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // HTML navigation: network first, cached fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put("./", copy));
          }
          return response;
        })
        .catch(async () => {
          return await caches.match("./");
        })
    );
    return;
  }

  // Static assets: cache first, network fallback.
  event.respondWith(
    caches.match(request)
      .then(cached => cached || fetch(request))
  );
});
