/* ONLINE ADMISSION — Service Worker (PWA)
   নীতি: HTML/নেভিগেশন সবসময় NETWORK-FIRST (GitHub-এ নতুন deploy সঙ্গে সঙ্গে আসবে),
   আইকন/manifest cache-first, cross-origin (Supabase API) কখনোই ধরা হয় না।
   একমাত্র ব্যতিক্রম: গেমসের উচ্চারণ অডিও (translate.google.com/translate_tts) —
   একবার বাজলে ক্যাশে জমা থাকে, পরে অফলাইনেও বাজে ও আবার ডেটা লাগে না। */
var CACHE = "oa-pwa-v1";
var TTS_CACHE = "oa-tts-v1";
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
        return (k === CACHE || k === TTS_CACHE) ? null : caches.delete(k);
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

  /* গেমসের উচ্চারণ অডিও: cache-first (opaque MP3), না থাকলে এনে ক্যাশে রেখে বাজানো */
  if (url.origin === "https://translate.google.com" && url.pathname === "/translate_tts") {
    event.respondWith(
      caches.open(TTS_CACHE).then(function (cache) {
        return cache.match(req.url).then(function (hit) {
          if (hit) return hit;
          return fetch(req.url, { mode: "no-cors" }).then(function (res) {
            var copy = res.clone();
            cache.put(req.url, copy).then(function () {
              /* ক্যাশ বেশি বড় হলে পুরোনোগুলো ছেঁটে ফেলা (সর্বোচ্চ ৪০০টি উচ্চারণ) */
              return cache.keys();
            }).then(function (keys) {
              if (keys && keys.length > 400) {
                return Promise.all(keys.slice(0, keys.length - 400).map(function (k) { return cache.delete(k); }));
              }
            }).catch(function () {});
            return res;
          });
        });
      })
    );
    return;
  }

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
