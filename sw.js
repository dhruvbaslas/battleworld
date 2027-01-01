const CACHE = 'battleworld-v2.3.0';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './styles/main.css',
  './core/state.js',
  './core/api.js',
  './core/economy.js',
  './core/webPush.js',
  './data/domains.js',
  './data/story.js',
  './data/guide.js',
  './data/relics.js',
  './data/quizzes.js',
  './data/releases.json',
  './engine/audio.js',
  './engine/fxPool.js',
  './engine/globe.js',
  './engine/app.js',
  './ui/investigationSheet.js',
  './ui/updates.js',
  './ui/warRoom.js',
  './ui/warArena.js',
  './ui/siegeArena.js',
  './ui/warVictoryCard.js',
  './ui/onboarding.js',
  './ui/play.js',
  './ui/explore.js',
  './ui/passport.js'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Strictly bypass API, WebSocket & Admin routes (network-only!)
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/ws/') ||
    url.pathname.startsWith('/admin')
  ) {
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res && res.ok && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

// Phase 2 Web Push ready handlers (guaranteed visible notification fallback)
self.addEventListener('push', e => {
  let payload = {};
  try { payload = e.data ? e.data.json() : {}; } catch { payload = { body: e.data ? e.data.text() : '' }; }
  const title = payload.title || 'Battleworld Dispatch';
  const body = payload.body || 'New Battleworld Dispatch';
  const url = payload.url || '/';
  e.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: './icon.svg',
      badge: './icon.svg',
      tag: payload.tag || 'bw-dispatch',
      data: { url }
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const targetUrl = e.notification.data?.url || '/';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
