/* StageCue Pro: service worker sederhana agar aplikasi tetap terbuka saat offline.
   Strategi: NETWORK-FIRST. Saat online selalu mengambil versi terbaru (tidak pernah terjebak versi lama);
   cache hanya dipakai bila jaringan gagal. Hanya GET same-origin; YouTube/Google Drive tidak disentuh. */
const CACHE = 'stagecue-shell-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.add('./')).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./')))
  );
});
