// FitPlanner Service Worker：快取介面檔案，斷網也能打開。
// 資料本來就存在 localStorage，不經過這裡。
// 改了 HTML、CSS、JS 之後，把 VERSION 加一，舊快取會在下次開啟時清掉。
const VERSION = 'fp-v17';
const FONTS = 'fp-fonts';
const SHELL = [
  './',
  './index.html',
  './ont.css',
  './moves.js',
  './ont.js',
  './tokens.css',
  './boot.js',
  '../base.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload'：略過瀏覽器自己的 HTTP 快取（GitHub Pages 會快取 10 分鐘），確保存進來的是最新版
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts：先用快取，沒有才上網抓，抓到就存起來
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin !== location.origin) return;

  // 自己的檔案：有網路就拿最新的並更新快取，斷網就用快取
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      // no-cache：每次都向伺服器確認有沒有新版（沒變只回 304，很快），一推上去就生效
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      const hit = await cache.match(req, { ignoreSearch: true })
        || (req.mode === 'navigate' && await cache.match('./index.html'));
      if (hit) return hit;
      throw new Error('offline');
    }
  })());
});
