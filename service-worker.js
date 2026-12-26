const CACHE_NAME = "mitsubishi-home-shell-v2";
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

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (!response.ok) return response;
        const cacheKey = request.mode === "navigate"
          ? new URL("./index.html", BASE_URL).href
          : request.url;
        event.waitUntil(
          caches.open(CACHE_NAME).then(cache => cache.put(cacheKey, response.clone()))
        );
        return response;
      }).catch(() => request.mode === "navigate"
        ? caches.match(new URL("./index.html", BASE_URL).href)
        : Response.error());
    })
  );
});
