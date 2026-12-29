// Bump VERSION here and ?v= in index.html whenever any asset (incl. data.js) changes.
const CACHE_NAME = "bobs-list-v2026.12.29-4";
const VERSION = "4";

// Core shell — install must succeed even if a non-critical asset fails.
const CORE_ASSETS = [
  "./",
  "./index.html",
  `./styles.css?v=${VERSION}`,
  `./data.js?v=${VERSION}`,
  `./app.js?v=${VERSION}`,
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
      // cache: "reload" skips the HTTP cache, so no stale files get precached.
      await cache.addAll(CORE_ASSETS.map((url) => new Request(url, { cache: "reload" })));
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
  const cache = await caches.open(CACHE_NAME);
  return (
    (await cache.match("./index.html")) ||
    (await cache.match("./")) ||
    Response.error()
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation: network first, precached shell offline. The shell is never
  // overwritten at runtime, so offline HTML always matches its assets.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(offlineShell));
    return;
  }

  // Static assets: cache first, network fallback, then nothing.
  event.respondWith(
    (async () => {
      const current = await caches.open(CACHE_NAME);
      const cached = await current.match(request);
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
