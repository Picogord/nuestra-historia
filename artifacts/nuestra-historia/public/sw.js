const CACHE_NAME = "nuestra-historia-v1";

// Instalación del Service Worker
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

// Activación
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Recibir notificaciones push
self.addEventListener("push", (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      body: event.data ? event.data.text() : "Hay novedades en Nuestra Historia."
    };
  }

  const title = data.title || "Nuestra Historia";

  const options = {
    body: data.body || "Hay una nueva actualización familiar.",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: {
      url: data.url || "/actualizaciones"
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Abrir las actualizaciones al pulsar la notificación
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || "/actualizaciones",
    self.location.origin
  );

  if (targetUrl.origin !== self.location.origin) {
    return;
  }

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(targetUrl.href);
          return client.focus();
        }
      }

      return self.clients.openWindow(targetUrl.href);
    })
  );
});
