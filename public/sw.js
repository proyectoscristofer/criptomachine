/* Service worker — actualizaciones automáticas (HTML/JS siempre desde red) */

const CACHE = 'mcm-pwa-v5';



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



function networkFirst(request) {

  return fetch(request).catch(() => caches.match(request));

}



self.addEventListener('fetch', (event) => {

  if (event.request.method !== 'GET') return;



  if (isNavigation(event.request) || isManifest(event.request) || isAppBundle(event.request)) {

    event.respondWith(networkFirst(event.request));

    return;

  }



  event.respondWith(

    caches.match(event.request).then((cached) => cached || fetch(event.request))

  );

});


