self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL("/", self.location.origin);
  target.hash = event.notification.data?.route || "notifications";
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    const page = windows.find(client => new URL(client.url).pathname === "/");
    if (page) {
      const navigated = await page.navigate(target.href);
      if (navigated) return navigated.focus();
    }
    return self.clients.openWindow(target.href);
  })());
});
