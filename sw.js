/* オフラインでも起動できるようにする仕組み（Service Worker）
   ・ネットにつながるときは最新版を取得して保存（更新がすぐ反映される）
   ・つながらないときは保存しておいたものを使う
   ※ 同じ Organization（同じオリジン）の別アプリとキャッシュ置き場を共有しているため、
     このアプリが読み書き・削除するのは「oekaki-」で始まるキャッシュだけにする。 */
const PREFIX = 'oekaki-';
const CACHE = PREFIX + 'v14';
const FILES = ['./', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
/* 古いキャッシュの削除は「oekaki-」で始まる、このアプリの古い版だけに限定する。
   別アプリのキャッシュ（他の接頭辞のもの）には触れない。 */
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
/* オフライン時は、このアプリのキャッシュの中だけから探す（別アプリのキャッシュを返さない） */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.open(CACHE).then(c => c.match(e.request).then(r => r || c.match('./index.html'))))
  );
});
