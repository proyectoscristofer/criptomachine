/* Service worker — HTML/JS desde red; medios del juego sin caché envenenada */

const CACHE = 'mcm-pwa-v6';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(['/icons/pwa-192.png', '/icons/pwa-512.png'])
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isNavigation(request) {
  return (
    request.mode === 'navigate' ||
    (request.method === 'GET' && request.headers.get('accept')?.includes('text/html'))
  );
}

function isManifest(request) {
  const url = new URL(request.url);
  return url.pathname.endsWith('manifest.webmanifest') || url.pathname.endsWith('manifest.json');
}

function isAppBundle(request) {
  const path = new URL(request.url).pathname;
  return path.startsWith('/assets/') || path === '/index.html';
}

/** Sprites, cajas, intro, etc. — siempre red primero (evita HTML/503 cacheados tras deploys) */
function isGameMediaAsset(request) {
  const path = new URL(request.url).pathname;
  return (
    path.startsWith('/machines/') ||
    path.startsWith('/box/') ||
    path.startsWith('/fragments/') ||
    path.startsWith('/bulletin/') ||
    path.startsWith('/loading/') ||
    path.startsWith('/intro/') ||
    path.startsWith('/flags/') ||
    path.startsWith('/sounds/')
  );
}

function networkFirst(request) {
  return fetch(request).catch(() => caches.match(request));
}

function isCacheableAssetResponse(request, response) {
  if (!response || !response.ok) return false;
  const type = response.headers.get('content-type') || '';
  if (type.includes('text/html')) return false;
  const path = new URL(request.url).pathname;
  if (/\.(png|jpe?g|webp|gif|svg|avif|mp4|webm|weba|mp3|wav|woff2?)$/i.test(path)) {
    return type.startsWith('image/') || type.startsWith('video/') || type.startsWith('audio/');
  }
  return true;
}

async function cacheFirstValidated(request) {
  const cached = await caches.match(request);
  if (cached) {
    const type = cached.headers.get('content-type') || '';
    if (!type.includes('text/html')) return cached;
  }

  const response = await fetch(request);
  if (isCacheableAssetResponse(request, response)) {
    const copy = response.clone();
    void caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  if (
    isNavigation(event.request) ||
    isManifest(event.request) ||
    isAppBundle(event.request) ||
    isGameMediaAsset(event.request)
  ) {
    event.respondWith(networkFirst(event.request));
    return;
  }

  event.respondWith(cacheFirstValidated(event.request));
});

self.addEventListener('push', (event) => {
  let title = 'Meta Crypto Machine';
  let body = '';
  let data = {};
  try {
    const payload = event.data ? event.data.json() : {};
    title = payload.notification?.title || payload.title || title;
    body = payload.notification?.body || payload.body || '';
    data = payload.data || payload || {};
  } catch {
    body = event.data ? event.data.text() : '';
  }
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/icons/pwa-192.png',
      badge: '/icons/favicon-32.png',
      data,
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client && typeof client.navigate === 'function') {
            return client.navigate(targetUrl);
          }
          return undefined;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
