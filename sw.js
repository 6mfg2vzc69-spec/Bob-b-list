const CACHE_NAME = "bobs-list-v2026.12.29-4";

// Core shell — install must succeed even if a non-critical asset fails.
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./data.js",
  "./app.js",
  "./manifest.json"
];

const ICON_ASSETS = [
  "./apple-touch-icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Core assets: fail install if these cannot be cached.
      await cache.addAll(CORE_ASSETS);
      // Icons: best-effort; missing icons must not abort install.
      await Promise.all(
        ICON_ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn("[sw] optional asset failed:", url, err);
          })
        )
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("bobs-list-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

async function offlineShell() {
  return (
    (await caches.match("./index.html")) ||
    (await caches.match("./")) ||
    (await caches.match("/index.html")) ||
    Response.error()
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // HTML navigation: network first, then any matching cache entry, then shell.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            // Store under both the request URL and the canonical shell keys.
            cache.put(request, response.clone());
            cache.put("./", response.clone());
            cache.put("./index.html", response.clone());
          }
          return response;
        } catch (_) {
          return (
            (await caches.match(request)) ||
            (await offlineShell())
          );
        }
      })()
    );
    return;
  }

  // Static assets: cache first, network fallback, then nothing.
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        // Last resort for document-like requests only.
        if (request.destination === "document") {
          return offlineShell();
        }
        return Response.error();
      }
    })()
  );
});
