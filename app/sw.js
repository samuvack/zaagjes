// Offline cache: na één keer openen werkt de app ook zonder bereik op het strand.
const CACHE = 'zaagjes-v5';
const FILES = ['./', 'index.html', 'app.js', 'detector.js', 'embedder.js', 'classifier.js', 'lib/tf.min.js',
  'models/seeds.json', 'models/mnv2/model.json', 'models/mnv2/group1-shard1of3.bin', 'models/mnv2/group1-shard2of3.bin',
  'models/mnv2/group1-shard3of3.bin', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// netwerk eerst (zodat updates doorkomen), cache als terugval
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
