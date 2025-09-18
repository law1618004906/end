// Service Worker للـ PWA
// Safer SW: explicitly do NOT intercept or cache any Next.js runtime or build
// assets under `/_next/` and do NOT cache authentication endpoints under
// `/api/auth`. This prevents serving stale or corrupted chunks after deploys.
const CACHE_NAME = 'electoral-system-v1.25';
const STATIC_CACHE = 'static-cache-v1.25';
const DYNAMIC_CACHE = 'dynamic-cache-v1.25';
const CURRENT_CACHES = [CACHE_NAME, STATIC_CACHE, DYNAMIC_CACHE];

// الملفات المهمة للـ cache (محدودة)
const STATIC_FILES = [
  '/',
  '/individuals',
  '/leaders',
  '/reports',
  '/profile',
  '/login',
  '/logo.svg',
  '/logo-official.png',
  '/offline.html'
];

// تثبيت Service Worker
self.addEventListener('install', (event) => {
  console.log('Service Worker: Installing...');

  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(STATIC_FILES))
      .then(() => self.skipWaiting())
  );
});

// تفعيل Service Worker
self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activating...');

  // Purge old caches
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (!CURRENT_CACHES.includes(cacheName)) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
          return null;
        })
      );
    }).then(() => self.clients.claim())
  );
});

// التعامل مع الطلبات
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only care about http/https
  if (!request.url.startsWith('http')) return;

  // Don't interfere with Next.js Flight requests
  const acceptHeader = request.headers.get('accept') || '';
  if (acceptHeader.includes('text/x-component')) return;

  // IMPORTANT: Do not intercept any `/_next/` paths at all (runtime chunks,
  // build files, images emitted by Next). Always go to the network so the
  // browser receives the exact file the server intends to serve.
  if (url.pathname.startsWith('/_next/')) {
    event.respondWith(
      fetch(request).catch(() => {
        // Fail rather than serve stale assets
        return new Response('Service Worker: network failure for _next asset', { status: 504 });
      })
    );
    return;
  }

  // Do not cache or intercept authentication endpoints — always forward to server
  if (url.pathname.startsWith('/api/auth')) {
    event.respondWith(fetch(request));
    return;
  }

  // API: network-first but cache successful responses for offline use (except auth)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, responseClone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Static routes we pre-cached: cache-first
  if (STATIC_FILES.includes(url.pathname)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
    return;
  }

  // For navigations and other HTML resources: do NOT intercept navigations.
  // Let the browser perform the navigation network request directly to avoid
  // breaking SSR/streaming responses on mobile browsers (Safari). This prevents
  // the SW from returning cached HTML that may be stale or incompatible.
  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(fetch(request));
    return;
  }

  // Default: try network then fallback to cache
  event.respondWith(fetch(request).catch(() => caches.match(request)));
});

// التعامل مع رسائل من التطبيق
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CACHE_CLEAR') {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => caches.delete(cacheName))
        );
      })
    );
  }
});

// Push notifications (للاستخدام المستقبلي)
self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body || 'رسالة جديدة',
      icon: '/logo-official.png',
      badge: '/logo.svg',
      dir: 'rtl',
      lang: 'ar',
      tag: 'electoral-notification',
      vibrate: [100, 50, 100],
      actions: [
        {
          action: 'view',
          title: 'عرض',
          icon: '/logo.svg'
        },
        {
          action: 'dismiss',
          title: 'إغلاق',
          icon: '/logo.svg'
        }
      ]
    };

    event.waitUntil(
      self.registration.showNotification(data.title || 'نظام إدارة البيانات الانتخابية', options)
    );
  }
});

// التعامل مع نقر الإشعار
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'view') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

console.log('Service Worker: Electoral System SW v1.25 loaded');
