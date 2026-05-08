// Service Worker para modo offline
const CACHE_NAME = 'migadata-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/produccion.html',
  '/compras.html',
  '/reportes.html',
  '/merma.html',
  '/inventarios.html',
  '/css/styles.css',
  '/js/db.js',
  '/js/sync.js',
  '/js/tpv.js',
  '/js/costeo.js',
  '/js/produccion.js',
  '/js/reportes.js',
  '/js/compras.js',
  '/js/merma.js',
  '/js/inventarios.js',
  '/js/utils.js'
];

// Instalación del Service Worker
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando Service Worker...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Cacheando archivos de la aplicación');
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .then(() => self.skipWaiting())
  );
});

// Activación del Service Worker
self.addEventListener('activate', (event) => {
  console.log('[SW] Activando Service Worker...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[SW] Eliminando caché antigua:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Estrategia de caché: Network First, fallback to Cache
self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Si la respuesta es válida, la guardamos en caché
        if (response && response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Si falla la red, intentamos servir desde caché
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // Si no está en caché, retornamos una respuesta de error
          return new Response('Offline - Recurso no disponible', {
            status: 503,
            statusText: 'Service Unavailable'
          });
        });
      })
  );
});

// Sincronización en segundo plano
self.addEventListener('sync', (event) => {
  console.log('[SW] Evento de sincronización:', event.tag);
  
  if (event.tag === 'sync-ventas') {
    event.waitUntil(syncVentas());
  }
  
  if (event.tag === 'sync-produccion') {
    event.waitUntil(syncProduccion());
  }
});

// Función para sincronizar ventas pendientes
async function syncVentas() {
  console.log('[SW] Sincronizando ventas pendientes...');
  // Esta función se comunicará con el módulo de sincronización
  const clients = await self.clients.matchAll();
  clients.forEach(client => {
    client.postMessage({
      type: 'SYNC_VENTAS',
      message: 'Iniciando sincronización de ventas'
    });
  });
}

// Función para sincronizar producción pendiente
async function syncProduccion() {
  console.log('[SW] Sincronizando producción pendiente...');
  const clients = await self.clients.matchAll();
  clients.forEach(client => {
    client.postMessage({
      type: 'SYNC_PRODUCCION',
      message: 'Iniciando sincronización de producción'
    });
  });
}

// Manejo de mensajes desde la aplicación
self.addEventListener('message', (event) => {
  console.log('[SW] Mensaje recibido:', event.data);
  
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data.type === 'CHECK_UPDATES') {
    event.waitUntil(
      self.registration.update()
    );
  }
});
