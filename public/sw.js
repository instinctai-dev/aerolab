const VERSION = 'aerolab-v4';
const CORE = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/scene.js', './js/parts.js', './js/tour.js', './js/i18n.js', './js/surfaces.js', './js/controls.js',
  './vendor/three.module.js',
  './vendor/jsm/controls/OrbitControls.js',
  './vendor/jsm/loaders/GLTFLoader.js',
  './vendor/jsm/utils/BufferGeometryUtils.js',
  './vendor/jsm/libs/meshopt_decoder.module.js',
  './vendor/jsm/environments/RoomEnvironment.js',
  './fonts/el-messiri-arabic.woff2', './fonts/el-messiri-latin.woff2',
  './assets/aircraft.glb',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
