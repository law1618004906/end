// Service Worker للـ PWA
const CACHE_NAME = 'electoral-system-v1.19.1';
const STATIC_CACHE = 'static-cache-v1';
const DYNAMIC_CACHE = 'dynamic-cache-v1';

// الملفات المهمة للـ cache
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
    Promise.all([
      caches.open(STATIC_CACHE).then((cache) => {
        console.log('Service Worker: Caching static files');
        return cache.addAll(STATIC_FILES);
      }),
      self.skipWaiting()
    ])
  );
});

// تفعيل Service Worker
self.addEventListener('activate', (event) => {
  console.log('Service Worker: Activating...');
  
  event.waitUntil(
    Promise.all([
      // تنظيف الـ cache القديم
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('Service Worker: Deleting old cache', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),
      self.clients.claim()
    ])
  );
});

// التعامل مع الطلبات
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // تجاهل الطلبات غير HTTP/HTTPS
  if (!request.url.startsWith('http')) {
    return;
  }

  // IMPORTANT: Do not intercept Next.js RSC requests (Flight) — these use Accept: text/x-component
  // If we intercept and return cached HTML for the same pathname, the client will receive HTML
  // instead of the Flight payload and Next client-side navigation will fail with TypeError.
  const acceptHeader = request.headers.get('accept') || '';
  if (acceptHeader.includes('text/x-component')) {
    // Let the request go to the network / server directly (don't call respondWith)
    return;
  }

  // تجاهل API calls للبيانات الحية
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // حفظ نسخة من البيانات للاستخدام offline
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(DYNAMIC_CACHE).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          // في حالة عدم توفر الإنترنت، إرجاع البيانات المحفوظة
          return caches.match(request);
        })
    );
    return;
  }

  // للملفات الثابتة
  if (STATIC_FILES.includes(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        return cachedResponse || fetch(request);
      })
    );
    return;
  }

  // للصفحات الأخرى - استراتيجية Network First
  event.respondWith(
    fetch(request)
      .then((response) => {
        // حفظ الاستجابة في الـ cache
        if (response.ok) {
          const responseClone = response.clone();
          caches.open(DYNAMIC_CACHE).then((cache) => {
            cache.put(request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // البحث في الـ cache
        return caches.match(request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          
          // إذا كانت صفحة HTML، إرجاع الصفحة الرئيسية
          if (request.mode === 'navigate') {
            return caches.match('/');
          }
          
          // للملفات الأخرى، إرجاع offline page
          return caches.match('/offline.html');
        });
      })
  );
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

console.log('Service Worker: Electoral System SW loaded');
