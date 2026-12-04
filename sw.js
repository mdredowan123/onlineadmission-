/* ONLINE ADMISSION — Service Worker (PWA)
   নীতি: HTML/নেভিগেশন সবসময় NETWORK-FIRST (GitHub-এ নতুন deploy সঙ্গে সঙ্গে আসবে),
   আইকন/manifest cache-first, আর cross-origin (Supabase API) কখনোই ধরা হয় না। */
var CACHE = "oa-pwa-v1";
var SHELL = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* Cross-origin (Supabase REST/Auth ইত্যাদি) — একদম হাত দেব না */
  if (url.origin !== self.location.origin) return;

  var isStatic = url.pathname === "/manifest.webmanifest" || /\/icon-[^/]+\.png$/.test(url.pathname);

  if (isStatic) {
    /* আইকন ও manifest: cache-first */
    event.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
          return res;
        });
      })
    );
    return;
  }

  /* বাকি সব same-origin (নেভিগেশন, HTML, assets): NETWORK-FIRST, অফলাইনে cache fallback */
  event.respondWith(
    fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === "navigate") return caches.match("/index.html");
        return new Response("", { status: 504, statusText: "Offline" });
      });
    })
  );
});
