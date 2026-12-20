// Service worker of the dashboard: shows new-order notifications (Web Push) and opens the order when tapped.
// No caching: the dashboard always loads fresh data.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

/** Only paths inside this dashboard may be opened from a notification. */
const safePath = (u) => (typeof u === "string" && u.startsWith("/") && !u.startsWith("//") && !u.includes("\\") ? u : "/");

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" && data.title ? data.title.slice(0, 120) : "Store";
  // An open dashboard refreshes its bell at once (it no longer asks the server every few seconds).
  const tellOpenPages = self.clients
    .matchAll({ type: "window", includeUncontrolled: true })
    .then((wins) => wins.forEach((w) => w.postMessage({ type: "new-order" })))
    .catch(() => {});
  event.waitUntil(Promise.all([tellOpenPages, self.registration.showNotification(title, {
      body: typeof data.body === "string" ? data.body.slice(0, 240) : "",
      tag: typeof data.tag === "string" ? data.tag.slice(0, 64) : undefined,
      renotify: Boolean(data.tag),
      icon: "/icon-default.svg",
      data: { url: safePath(data.url) },
    })]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(safePath(event.notification.data && event.notification.data.url), self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (new URL(w.url).origin === self.location.origin && "focus" in w) {
          return w.focus().then((f) => (f && "navigate" in f ? f.navigate(url) : undefined));
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
