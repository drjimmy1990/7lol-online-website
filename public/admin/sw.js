// Call notifications on Mohamed's devices: show them, and open the admin on a tap.
// Nothing else on purpose: no fetch handler and no cache, so the site loads the same with or without it.

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const tag = typeof data.tag === "string" && data.tag ? data.tag : undefined;
  // an incoming call stays on screen until tapped, and vibrates; the rest go away on their own
  const ringing = data.requireInteraction === true;
  event.waitUntil(
    self.registration.showNotification(data.title || "حلول أونلاين", {
      body: data.body || "",
      tag,
      data: { url: typeof data.url === "string" ? data.url : "/admin?tab=calls" },
      // renotify needs a tag; every call has one
      renotify: Boolean(tag),
      requireInteraction: ringing,
      ...(ringing ? { vibrate: [400, 200, 400, 200, 400] } : {}),
      icon: "/icon.png",
      lang: "ar",
      dir: "rtl",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/admin?tab=calls", self.location.origin);
  // only the site's own pages
  if (target.origin !== self.location.origin) return;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const admin = windows.find((w) => new URL(w.url).pathname.startsWith("/admin"));
      if (!admin) return self.clients.openWindow(target.href);
      await admin.focus();
      try {
        // works when this worker controls the page
        await admin.navigate(target.href);
      } catch {
        // /admin sits outside the /admin/ scope, so the page moves itself (calls panel listens)
        admin.postMessage({ type: "open-call", url: target.pathname + target.search });
      }
    })(),
  );
});
