
const CACHE_NAME = "mental-math-v1";

const FILES = [
  "./",
  "./index.html",
  "./style.css?v=2",
  "./script.js?v=2",
  "./manifest.json"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key =>
            key.startsWith("mental-math-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (
    event.request.method !== "GET" ||
    new URL(event.request.url).origin !==
      self.location.origin
  ) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();

          event.waitUntil(
            caches.open(CACHE_NAME)
              .then(cache =>
                cache.put(event.request, copy)
              )
          );
        }

        return response;
      })
      .catch(async () => {
        const cached = await caches.match(
          event.request
        );

        if (cached) return cached;

        if (event.request.mode === "navigate") {
          const page = await caches.match(
            "./index.html"
          );

          if (page) return page;
        }

        return Response.error();
      })
  );
});
