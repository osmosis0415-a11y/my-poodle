// Change the number whenever you update the app, so phones fetch the new files.
const V = 'poodle-1';
const SHELL = ['./', 'index.html', 'config.js', 'three.min.js', 'supabase.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('poodle-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !font) || u.pathname.endsWith('/admin.html')) return;
  const save = r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; };
  // Pages and settings: newest first, saved copy when offline. Everything else: saved copy first.
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/config.js')) e.respondWith(fetch(e.request).then(save).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
  else e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(save)));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({type: 'window'}).then(c => c[0] ? c[0].focus() : self.clients.openWindow('./'))); });
