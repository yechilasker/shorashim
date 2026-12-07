// שומר את האפליקציה במכשיר כדי שתיפתח גם בלי אינטרנט. הנתונים עצמם נשמרים בדפדפן.
const CACHE = 'shorashim-1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  // בקשות לשרת השיתוף והמשחקים לא נשמרות
  if (e.request.method !== 'GET' || (url.origin !== location.origin && !font)) return;
  const page = e.request.mode === 'navigate';
  // קישורים אישיים (?tree=...) נשמרים תחת אותו עמוד, בלי הקוד שבכתובת
  const key = page ? 'index.html' : e.request;
  const fromNet = () => fetch(e.request).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
    return r;
  });
  // פונטים: קודם מהמכשיר. האפליקציה: קודם מהרשת כדי לקבל עדכונים, ובלי רשת מהמכשיר.
  e.respondWith(font
    ? caches.match(key).then(hit => hit || fromNet())
    : fromNet().catch(() => caches.match(key)));
});
