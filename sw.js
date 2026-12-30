
const PREFIX = 'canva-study-' + encodeURIComponent(new URL(self.registration.scope).pathname) + '-';
const CACHE = PREFIX + '3b54d9592406';
const base = self.registration.scope;
const shell = ['index.html','lo-trinh.html','tien-do.html','du-an.html',
  'assets/site.css','assets/site.js','assets/index.js','manifest.webmanifest',
  'assets/icon-192.png','assets/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(shell.map(p => new URL(p,base).href))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(base)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(r);
      if (res.ok) await cache.put(r, res.clone());
      return res;
    } catch (_) {
      const hit = await cache.match(r);
      if (hit) return hit;
      if (r.mode === 'navigate') {
        return new Response('<!doctype html><html lang="vi"><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>Ngoại tuyến</title><body style="font:18px system-ui;padding:24px"><h1>Chưa lưu bài này</h1><p>Kết nối mạng để mở bài lần đầu. Các bài đã mở có thể đọc lại khi ngoại tuyến.</p><a href="' + base + 'index.html">Về trang chủ</a></body></html>', {headers:{'Content-Type':'text/html; charset=utf-8'}});
      }
      return Response.error();
    }
  })());
});
