const VERSION = "gj-v3";
const PAGES = `${VERSION}-pages`;
const STATIC = `${VERSION}-static`;
const IMAGES = `${VERSION}-images`;
const OFFLINE_URLS = ["/offline", "/en/offline"];
const PRIVATE = /^\/(?:en\/)?(?:account|dashboard|admin|login|register|auth|api)(?:\/|$)/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGES).then((c) => c.addAll([...OFFLINE_URLS, "/icons/icon-192.png"])).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function networkFirstPage(request, url) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(request);
    if (res.ok && !PRIVATE.test(url.pathname)) {
      cache.put(request, res.clone()).then(() => trim(PAGES, 60));
    }
    return res;
  } catch {
    const cached = await cache.match(request, { ignoreVary: true });
    if (cached) return cached;
    const offline = url.pathname === "/en" || url.pathname.startsWith("/en/") ? "/en/offline" : "/offline";
    return (await cache.match(offline)) || new Response("Offline", { status: 503 });
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request, cacheName, max) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const fresh = fetch(request)
    .then((res) => {
      if (res.ok || res.type === "opaque") cache.put(request, res.clone()).then(() => trim(cacheName, max));
      return res;
    })
    .catch(() => hit);
  return hit || fresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === "navigate") {
      event.respondWith(networkFirstPage(request, url));
    } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
      event.respondWith(cacheFirst(request, STATIC));
    } else if (url.pathname.startsWith("/_next/image")) {
      event.respondWith(staleWhileRevalidate(request, IMAGES, 120));
    }
    return;
  }

  if (request.destination === "image" || url.pathname.startsWith("/storage/v1/object/public/")) {
    event.respondWith(staleWhileRevalidate(request, IMAGES, 120));
  }
});
