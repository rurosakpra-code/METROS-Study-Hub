const CACHE_NAME = "metros-study-hub-v56";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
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
  "https://cdn.jsdelivr.net/npm/chart.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => Promise.all([
      ...APP_SHELL.map(path =>
        cache.add(path).catch(error => {
          console.warn("Could not cache app-shell asset:", path, error);
        })
      ),
      ...EXTERNAL_APP_ASSETS.map(async url => {
        try {
          const request = new Request(url, { mode: "cors" });
          const response = await fetch(request);
          if (response.ok) await cache.put(request, response);
        } catch (error) {
          console.warn("Could not cache external app-shell asset:", url, error);
        }
      })
    ]))
  );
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
  if (EXTERNAL_APP_ASSETS.includes(request.url)) {
    event.respondWith(caches.open(CACHE_NAME).then(async cache => {
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        const cached = await cache.match(request);
        if (cached) return cached;
        throw error;
      }
    }));
    return;
  }
  if (new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
      return response;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  event.respondWith(fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match(request)));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const data = event.notification?.data || {};
  const targetUrl = data.url || "./";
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
