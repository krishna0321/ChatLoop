// Cache only the build manifest. No Firebase responses, action links or private messages.
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(version).then((cache) => cache.addAll(files))),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('chatloop-') && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin || event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.open(version).then((c) => c.match('/index.html'))),
    );
  } else if (files.includes(url.pathname) && !url.search)
    event.respondWith(
      caches.open(version).then(async (c) => (await c.match(event.request)) || fetch(event.request)),
    );
});
self.addEventListener('push', (e) => {
  if (e.data?.json()?.data?.event !== 'message') return;
  e.waitUntil(
    self.registration.showNotification('ChatLoop', {
      body: 'You have a new message.',
      tag: 'chatloop-message',
    }),
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow('/app/chats'));
});
