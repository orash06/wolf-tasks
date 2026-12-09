const CACHE_NAME = "wolf-tasks-v22-1";

const APP_FILES = [
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key =>
            key.startsWith("wolf-tasks-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {

  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.href.startsWith(self.registration.scope)
  ) {
    return;
  }

  if (request.mode === "navigate") {

    event.respondWith(
      fetch(request)
        .catch(async () => {

          const cache = await caches.open(CACHE_NAME);

          return (
            await cache.match("./index.html")
          ) || new Response(
            "WOLF Tasks: барнома ҳоло офлайн дастрас нест.",
            {
              status: 503,
              headers: {
                "Content-Type":
                  "text/plain; charset=utf-8"
              }
            }
          );

        })
    );

    return;
  }

  const appURLs = APP_FILES.map(
    path => new URL(
      path,
      self.registration.scope
    ).href
  );

  if (appURLs.includes(url.href)) {

    event.respondWith(
      caches.open(CACHE_NAME)
        .then(async cache => {

          const cached = await cache.match(request);

          if (cached) {
            return cached;
          }

          const response = await fetch(request);

          if (response.ok) {
            await cache.put(
              request,
              response.clone()
            );
          }

          return response;

        })
    );

  }

});

self.addEventListener(
  "notificationclick",
  event => {

    event.notification.close();

    event.waitUntil(
      self.clients.matchAll({
        type: "window",
        includeUncontrolled: true
      }).then(clients => {

        for (const client of clients) {

          if (
            client.url.startsWith(
              self.registration.scope
            ) &&
            "focus" in client
          ) {
            return client.focus();
          }

        }

        return self.clients.openWindow(
          new URL(
            "./index.html",
            self.registration.scope
          ).href
        );

      })
    );

  }
);