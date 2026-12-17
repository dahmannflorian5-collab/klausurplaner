// Road to Abitur: zuerst Netz, sonst der zuletzt gespeicherte Stand (Oberfläche und Aufgabentexte).
const CACHE = 'abitur-shell-v1';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'vendor/supabase.js', 'data/faecher.json', 'data/wirtschaft.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || /\.pdf$/.test(u.pathname)) return; // Supabase und PDFs nie zwischenspeichern
  e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return res; })
    .catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
});
