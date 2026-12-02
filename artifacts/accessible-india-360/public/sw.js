const CACHE_NAME = "namaku-shell-v1";
const scopeUrl = new URL("./", self.registration.scope);
const apiPrefix = new URL("api/", scopeUrl).pathname;
const clerkPrefixes = [
  new URL("__clerk/", scopeUrl).pathname,
  new URL("clerk/", scopeUrl).pathname,
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const response = await fetch(scopeUrl.href, { cache: "reload" });
    if (!response.ok) throw new Error("Could not cache the app shell");
    await cache.put(scopeUrl.href, response.clone());

    const html = await response.text();
    const assetPaths = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
      .map((match) => new URL(match[1], scopeUrl).href)
      .filter((url) => {
        const parsed = new URL(url);
        return parsed.origin === self.location.origin &&
          parsed.pathname.startsWith(scopeUrl.pathname) &&
          parsed.pathname.includes("/assets/");
      });

    await Promise.all(assetPaths.map(async (url) => {
      try {
        const asset = await fetch(url, { cache: "reload" });
        if (asset.ok) await cache.put(url, asset);
      } catch {
        // A single optional asset must not prevent installation.
      }
    }));
    await cache.addAll([
      "pwa-icon-192.png",
      "pwa-icon-512.png",
      "logo.svg",
      "prajaahita-logo.png",
    ].map((asset) => new URL(asset, scopeUrl).href));
  })());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith("namaku-shell-") && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scopeUrl.pathname)) return;
  if (url.pathname.startsWith(apiPrefix) || clerkPrefixes.some((prefix) => url.pathname.startsWith(prefix))) return;
  if (url.pathname.includes("/api/storage/")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        return (await caches.match(scopeUrl.href)) ||
          new Response("You are offline. Reconnect to load this page.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
      }
    })());
    return;
  }

  if (!["script", "style", "image", "font"].includes(request.destination)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") await cache.put(request, response.clone());
      return response;
    } catch {
      return new Response("", { status: 503, statusText: "Offline" });
    }
  })());
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data?.text() ?? "" };
  }
  const notification = payload && typeof payload === "object" ? payload : {};
  const title = typeof notification.title === "string" ? notification.title : "Namaku Chalikkam";
  const body = typeof notification.body === "string" ? notification.body : "You have a new update.";
  const target = typeof notification.url === "string" ? notification.url : "./";
  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: new URL("pwa-icon-192.png", scopeUrl).href,
    badge: new URL("pwa-icon-192.png", scopeUrl).href,
    data: { url: target },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawTarget = event.notification.data?.url;
  let target = new URL("./", scopeUrl);
  if (typeof rawTarget === "string") {
    try {
      const candidate = new URL(rawTarget, scopeUrl);
      if (candidate.origin === self.location.origin && candidate.pathname.startsWith(scopeUrl.pathname)) {
        target = candidate;
      }
    } catch {
      target = new URL("./", scopeUrl);
    }
  }
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) {
        await client.focus();
        if ("navigate" in client && client.url !== target.href) await client.navigate(target.href);
        return;
      }
    }
    await self.clients.openWindow(target.href);
  })());
});
