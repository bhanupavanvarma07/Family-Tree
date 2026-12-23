const CACHE_PREFIX = 'familytree-pwa-';
const CACHE_NAME = `${CACHE_PREFIX}v4`;
const APP_SHELL = ['/index.html', '/manifest.webmanifest', '/icon.svg', '/theme-init.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Strictly never cache cross-origin, API, socket.io, or auth responses
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/auth') ||
    url.pathname.startsWith('/socket.io') ||
    url.pathname === '/sw.js'
  ) {
    return;
  }

  // Always Network-First for HTML navigations so deploys never serve stale index.html -> old chunk hashes
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('/index.html').then((r) => r || caches.match('/')))
    );
    return;
  }

  // Cache-first ONLY for immutable Vite hashed build bundles (/assets/*)
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first for non-hashed public files (manifest, icons, robots, etc.)
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(request))
  );
});

// Handle incoming background Web Push notifications (even when PWA/tab is closed)
self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const title = payload.title || 'F@milyTree Chat';
  const options = {
    body: payload.body || 'New family message received',
    icon: payload.icon || '/icon.svg',
    badge: payload.badge || '/icon.svg',
    tag: payload.tag || 'familytree-chat',
    renotify: true,
    vibrate: [160, 80, 160],
    data: {
      url: payload?.data?.url || '/tree',
      conversationId: payload?.data?.conversationId || null,
      familyId: payload?.data?.familyId || null,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle notification click: focus existing window or open /tree (with ?chat=... deep link)
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/tree';
  const conversationId = event.notification?.data?.conversationId || null;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsArr) => {
      for (const client of clientsArr) {
        if ('focus' in client) {
          if (conversationId && client.url.includes('/tree')) {
            client.postMessage({
              type: 'OPEN_CHAT_CONVERSATION',
              conversationId,
              url: targetUrl,
            });
          } else {
            client.navigate?.(targetUrl).catch(() => {});
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
