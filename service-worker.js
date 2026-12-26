const CACHE_NAME = "mitsubishi-home-shell-v4";
const BASE_URL = new URL("./", self.location.href);
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./service-worker.js",
  "./assets/house-floorplan-pdf-clean.png",
  "./assets/mitsubishi-home.svg",
  "./assets/apple-touch-icon.png",
  "./assets/mitsubishi-home-192.png",
  "./assets/mitsubishi-home-512.png"
].map(path => new URL(path, BASE_URL).href);

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith("mitsubishi-home-shell-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    const indexUrl = new URL("./index.html", BASE_URL).href;
    event.respondWith(
      fetch(request).then(response => {
        if (!response.ok) return response;
        return caches.open(CACHE_NAME)
          .then(cache => cache.put(indexUrl, response.clone())
            .then(() => response, error => {
              console.error("Nie udało się zaktualizować kopii offline:", error);
              return response;
            }));
      }).catch(() => caches.match(indexUrl).then(cached => cached || Response.error()))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (!response.ok) return response;
        event.waitUntil(
          caches.open(CACHE_NAME).then(cache => cache.put(request.url, response.clone()))
        );
        return response;
      }).catch(() => Response.error());
    })
  );
});
