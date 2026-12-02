// GymBoard service worker: rende l'app disponibile anche senza connessione.
// AGGIORNAMENTI: quando cambi un file in css/ o js/, aumenta lo stesso numero sia qui (V) sia
// nei ?v= di Palestra.html. Cosi' il telefono scarica tutti i file nuovi insieme e non mescola versioni.
var V = '10';
var VERSION = 'gymboard-v' + V;
var CSS_FILES = ['01-tema', '02-layout', '03-allenamento', '04-pagine', '05-timer', '06-fogli', '07-dettagli'];
var JS_FILES = ['utils', 'dati', 'home', 'scheda', 'storico', 'progressi', 'allenamento', 'impostazioni', 'avvio'];
var APP_FILES = [
  './Palestra.html',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  'https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js'
].concat(CSS_FILES.map(function (f) { return './css/' + f + '.css?v=' + V; }))
 .concat(JS_FILES.map(function (f) { return './js/' + f + '.js?v=' + V; }));

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(function (c) {
    // add singolarmente: se un file fallisce gli altri vengono comunque salvati
    return Promise.all(APP_FILES.map(function (u) { return c.add(u).catch(function () {}); }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Prima la cache (apertura immediata, anche offline), poi aggiorna in background:
// le modifiche pubblicate compaiono dalla riapertura successiva.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;
  var isChart = url.href.indexOf('cdn.jsdelivr.net/npm/chart.js') >= 0;
  var isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !isChart && !isFont) return; // es. ntfy.sh: mai in cache
  var key = (req.mode === 'navigate') ? './Palestra.html' : req;
  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(key, { ignoreSearch: req.mode === 'navigate' }).then(function (cached) {
      var net = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
        return res;
      }).catch(function () { return cached; });
      return cached || net;
    });
  }));
});
