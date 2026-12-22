const CACHE_NAME = "metros-study-hub-v100";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./anatomy-explorer.js",
  "./anatomy-explorer.css",
  "./anatomyParts.json",
  "./guide-tour.js",
  "./shopCatalog.js",
  "./ethora-config.js",
  "./ethora-widget.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./notification-badge.png",
  "./icon-512.png",
  "./icon-512-maskable.png",
  "./icon-1024.png"
];
const EXTERNAL_APP_ASSETS = [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
  "https://cdn.jsdelivr.net/npm/chart.js",
  "https://cdn.jsdelivr.net/npm/driver.js@latest/dist/driver.css",
  "https://cdn.jsdelivr.net/npm/driver.js@latest/dist/driver.js.iife.js"
];

function fetchWithTimeout(request, timeoutMs = 8000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(new Request(request, { signal: controller.signal })).finally(() => clearTimeout(timeout));
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const previousCaches = await Promise.all(
      (await caches.keys()).filter(key => key !== CACHE_NAME).map(key => caches.open(key))
    );
    const assets = [
      ...APP_SHELL.map(path => ({ key: path, request: path })),
      ...EXTERNAL_APP_ASSETS.map(url => ({ key: new Request(url, { mode: "cors" }), request: new Request(url, { mode: "cors" }) }))
    ];
    await Promise.all(assets.map(async asset => {
      for (const previousCache of previousCaches) {
        const previousResponse = await previousCache.match(asset.key);
        if (previousResponse) {
          await cache.put(asset.key, previousResponse);
          break;
        }
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const request = new Request(asset.request, { signal: controller.signal, cache: "reload" });
        const response = await fetch(request);
        if (response.ok) await cache.put(asset.key, response);
      } catch (error) {
        console.warn("Could not update app-shell asset:", asset.request, error);
      } finally {
        clearTimeout(timeout);
      }
    }));
  })());
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
  )));
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const isExternalAppAsset = EXTERNAL_APP_ASSETS.includes(request.url);
  if (!isExternalAppAsset && new URL(request.url).origin !== self.location.origin) return;
  const cacheKey = request.mode === "navigate" ? "./index.html" : request;
  const cachePromise = caches.open(CACHE_NAME);
  const refresh = cachePromise.then(cache => fetchWithTimeout(request).then(response => {
    if (response.ok) return cache.put(cacheKey, response.clone()).then(() => response);
    return response;
  }));
  event.waitUntil(refresh.then(() => undefined).catch(error => {
    console.warn("Could not refresh cached app asset:", request.url, error);
  }));
  event.respondWith(cachePromise.then(async cache => {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
    try {
      return await refresh;
    } catch (error) {
      const fallback = await cache.match(cacheKey);
      if (fallback) return fallback;
      throw error;
    }
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const data = event.notification?.data || {};
  const targetUrl = data.page === "classes" ? "./?open=classes" : data.url || "./";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async clients => {
    for (const client of clients) {
      if (new URL(client.url).origin === self.location.origin) {
        if (data.page === "classes" || data.page === "notifications") {
          await client.focus();
          client.postMessage({
            type: data.page === "classes" ? "MEDSTUDY_NAVIGATE_TO_PAGE" : "MEDSTUDY_OPEN_NOTIFICATIONS",
            page: data.page
          });
          return;
        }
        const navigatedClient = await client.navigate(targetUrl);
        return navigatedClient?.focus();
      }
    }
    return self.clients.openWindow(new URL(targetUrl, self.registration.scope).href);
  }));
});

self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_error) {
    payload = { title: "METROS Study Hub", body: "You have a new study notification.", url: "./" };
  }
  const title = typeof payload.title === "string" ? payload.title : "METROS Study Hub";
  const body = typeof payload.body === "string" ? payload.body : "You have a new study notification.";
  const url = typeof payload.url === "string" ? payload.url : "./";
  const data = { url };
  if (payload.page === "classes") data.page = "classes";
  if (payload.page === "notifications") data.page = "notifications";
  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: "./icon-192.png",
    badge: "./notification-badge.png",
    data,
    tag: typeof payload.tag === "string" ? payload.tag : "metros-study-notification"
  }));
});

self.addEventListener("pushsubscriptionchange", event => {
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => {
      clients.forEach(client => client.postMessage({ type: "MEDSTUDY_PUSH_SUBSCRIPTION_CHANGED" }));
    })
  );
});
