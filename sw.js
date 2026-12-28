// GYMOPS servis çalışanı (16 Aralık 2026): uygulama kabuğu telefonda/bilgisayarda çevrimdışı da açılsın.
// Sayfa ve kendi dosyaları: önce ağ, olmazsa son kopya. CDN kütüphaneleri (sabit sürümlü): önce kopya.
// Veritabanı/yapay zekâ istekleri (Supabase) buradan GEÇMEZ; veri kopyası çalışma katmanında (IndexedDB) tutulur.
const KABUK = 'gymops-kabuk-v1', CDN = 'gymops-cdn-v1';
self.addEventListener('install', e => { e.waitUntil(caches.open(KABUK).then(c => c.addAll(['./', './index.html', './supabase.js', './manifest.webmanifest', './logo/icon-180.png', './logo/icon-512.png']).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => ![KABUK, CDN].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === self.location.origin) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const k = res.clone(); caches.open(KABUK).then(c => c.put(r, k)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
  } else if (/^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)$/.test(u.host)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const k = res.clone(); caches.open(CDN).then(c => c.put(r, k)); } return res; })));
  }
});
// Bildirim (16 Aralık 2026): işçi bilgisayarının gönderdiği özet; dokununca ilgili organizasyon açılır.
self.addEventListener('push', e => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch (x) { m = { title: 'GYMOPS', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(m.title || 'GYMOPS', { body: m.body || '', tag: m.tag || 'gymops', icon: './logo/icon-180.png', badge: './logo/icon-180.png', data: { url: m.url || '#panel' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const hedef = new URL('./' + ((e.notification.data && e.notification.data.url) || ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => {
    const c = L.find(x => x.url.startsWith(self.registration.scope));
    if (c) return c.navigate(hedef).then(x => (x || c).focus()).catch(() => c.focus());
    return self.clients.openWindow(hedef);
  }));
});
