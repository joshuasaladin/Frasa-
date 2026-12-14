// Frasa catalog service worker: lets the installed app open quickly and keep
// working without signal, showing the products and photos already viewed.
// Always tries the network first, so prices and stock are current whenever
// there is a connection; the saved copy is only used when offline.
const CACHE = "frasa-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/login", "/assets/frasa-logo.png"]).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname === "/logout") {          // signing out also clears the saved copy
    e.respondWith(caches.delete(CACHE).then(() => fetch(req)));
    return;
  }
  if (url.pathname.startsWith("/api/admin") || url.pathname === "/login") return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      // Keep only real, signed-in answers (not sign-in redirects or errors).
      if (res.ok && !res.redirected && res.type === "basic") {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: url.pathname.startsWith("/img/") });
      if (hit) return hit;
      if (req.mode === "navigate") {
        const home = await caches.match("/") || await caches.match("/index.html");
        if (home) return home;
      }
      throw err;
    }
  })());
});
