// Service worker da Central Nivo: guarda o app para abrir sem internet
// e recebe as notificações do Firebase com o app fechado.
const V = 'central-v11';
const ARQ = ['./', './index.html', './manifest.webmanifest', './icone-192.png', './icone-512.png', './badge.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(ARQ)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// Ao tocar na notificação, abre a ficha do cliente
self.addEventListener('notificationclick', e => {
  const d = (e.notification.data && (e.notification.data.FCM_MSG ? e.notification.data.FCM_MSG.data : e.notification.data)) || {};
  const link = d.link || './';
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (w.url.indexOf('/central/') >= 0 && 'focus' in w) { w.navigate(link); return w.focus(); }
    return self.clients.openWindow(link);
  }));
});

// Firebase (só quando a página passou a configuração)
try {
  const cfg = JSON.parse(new URL(location.href).searchParams.get('c') || 'null');
  if (cfg) {
    importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
    firebase.initializeApp(cfg);
    const m = firebase.messaging();
    m.onBackgroundMessage(p => {
      if (p.notification) return; // o Firebase já mostra sozinho
      const d = p.data || {};
      return self.registration.showNotification(d.titulo || 'Central Nivo', { body: d.texto || '', icon: './icone-192.png', badge: './badge.png', tag: d.sid || 'nivo', data: d });
    });
  }
} catch (err) { }
