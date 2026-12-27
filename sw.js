// Cache-first Service Worker for Sathi Own Ears (strict offline verification, scoped cache prefix)
const CACHE_PREFIX = "sathi-own-ears-";
const CACHE_NAME = "sathi-own-ears-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./ATTRIBUTION.md",
  "./app.css",
  "./app.js",
  "./mic.js",
  "./asr-worker.js",
  "./sherpa-onnx-asr.js",
  "./sherpa-onnx-wasm-main-asr.js",
  "./sherpa-onnx-wasm-main-asr.wasm",
  "./sherpa-onnx-wasm-main-asr.data",
  "./samples/clips.json",
  "./samples/ne_mixed.wav",
  "./samples/ne_pure.wav",
  "./samples/en.wav",
  "./samples/hi.wav",
  "./samples/ja.wav",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Strictly require every advertised offline asset to cache cleanly;
      // if any asset fails, install fails so UI never falsely claims "Ready offline".
      await cache.addAll(CORE_ASSETS);
      await self.skipWaiting();
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(event.request);
      })
    )
  );
});
