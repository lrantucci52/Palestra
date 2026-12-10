// GymBoard service worker: rende l'app disponibile anche senza connessione.
// AGGIORNAMENTI: quando cambi un file in css/ o js/, aumenta lo stesso numero sia qui (V) sia
// nei ?v= di Palestra.html. Cosi' il telefono scarica tutti i file nuovi insieme e non mescola versioni.
var V = '61';
var VERSION = 'gymboard-v' + V;
var CSS_FILES = ['01-tema', '02-layout', '03-allenamento', '04-pagine', '05-timer', '06-fogli', '07-dettagli'];
var JS_FILES = ['utils', 'dati', 'home', 'scheda', 'scheda-esercizio', 'storico', 'progressi', 'allenamento', 'serie-rapide', 'fine-allenamento', 'circuiti', 'stretching', 'recupero', 'impostazioni', 'backup', 'benvenuto', 'guida', 'account', 'profili', 'avvio'];
var APP_FILES = [
  './Palestra.html',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  // versione fissa (quella provata), verificata dal browser con l'impronta in Palestra.html
  'https://cdn.jsdelivr.net/npm/chart.js@4.5.1/dist/chart.umd.min.js'
].concat(CSS_FILES.map(function (f) { return './css/' + f + '.css?v=' + V; }))
 .concat(JS_FILES.map(function (f) { return './js/' + f + '.js?v=' + V; }));

// Aggiornamento tutto o niente: i file dell'app devono arrivare TUTTI. Se ne manca anche uno (rete che cade a meta'),
// l'aggiornamento non va avanti, la versione completa gia' in uso resta (con la sua cache) e si riprova alla
// prossima apertura. Chart.js (versione fissa): se non si scarica si prende dalla cache della versione precedente.
function _daCacheVecchia(c, u) {
  return caches.keys().then(function (keys) {
    return keys.filter(function (k) { return k !== VERSION; }).reduce(function (p, k) {
      return p.then(function (r) { return r || caches.open(k).then(function (o) { return o.match(u); }); });
    }, Promise.resolve(null));
  }).then(function (r) { return r ? c.put(u, r) : null; });
}
self.addEventListener('install', function (e) {
  var locali = APP_FILES.filter(function (u) { return u.indexOf('./') === 0; });
  var esterni = APP_FILES.filter(function (u) { return u.indexOf('./') !== 0; });
  e.waitUntil(caches.open(VERSION).then(function (c) {
    // cache:'reload' = sempre dal server, mai dalla cache HTTP del browser (GitHub Pages la tiene 10 minuti: senza,
    // un aggiornamento appena pubblicato potrebbe salvare la pagina VECCHIA sotto la versione nuova)
    return c.addAll(locali.map(function (u) { return new Request(u, { cache: 'reload' }); })).then(function () {
      // la pagina scaricata deve essere di QUESTA versione (subito dopo una pubblicazione il server puo' dare ancora
      // la pagina vecchia insieme ai file nuovi): con file di versioni diverse, offline l'app non partirebbe
      return c.match('./Palestra.html').then(function (r) { return r ? r.text() : ''; }).then(function (t) {
        var v = (t.match(/\?v=\d+/g) || []).filter(function (x) { return x !== '?v=' + V; });
        if (!t || v.length || t.indexOf('?v=' + V) < 0) throw new Error('pagina di un\'altra versione: aggiornamento rimandato');
      });
    }).then(function () {
      return Promise.all(esterni.map(function (u) { return c.add(u).catch(function () { return _daCacheVecchia(c, u); }); }));
    });
  }).then(function () { return self.skipWaiting(); }, function (err) {
    return caches.delete(VERSION).then(function () { throw err; });   // niente cache a meta'
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    // solo le cache di GymBoard: altre app sullo stesso dominio (lrantucci52.github.io) hanno le loro
    return Promise.all(keys.filter(function (k) { return k !== VERSION && k.indexOf('gymboard-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Prima la cache (apertura immediata, anche offline). La pagina (Palestra.html) cambia SOLO con un aggiornamento
// completo (install qui sopra): mai in background, altrimenti una pagina nuova citerebbe file nuovi non ancora in cache.
// Gli altri file (icone, Chart.js...) si rinfrescano in background.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;
  var isChart = url.href.indexOf('cdn.jsdelivr.net/npm/chart.js') >= 0;
  if (!sameOrigin && !isChart) return; // es. ntfy.sh: mai in cache
  var key = (req.mode === 'navigate') ? './Palestra.html' : req;
  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(key, { ignoreSearch: req.mode === 'navigate' }).then(function (cached) {
      var net = fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque') && !(cached && req.mode === 'navigate')) cache.put(key, res.clone());
        return res;
      }).catch(function () { return cached; });
      return cached || net;
    });
  }));
});

// ── Notifiche di GymBoard (fine recupero), inviate dal server in cartella server/ ──
// Ogni messaggio ricevuto va mostrato (iPhone lo richiede): titolo e testo arrivano dal server.
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  // promemoria del backup: notifica a parte (non sostituisce quella del recupero) e il tocco apre la sezione Backup
  var backup = d.tag === 'gymboard-backup';
  e.waitUntil(self.registration.showNotification(d.title || 'GymBoard', {
    body: d.body || 'Recupero finito.',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: backup ? 'gymboard-backup' : 'gymboard-timer', // una sola notifica di recupero alla volta
    renotify: true,
    data: { url: backup ? './Palestra.html#backup' : './Palestra.html' }
  }));
});

// Tocco sulla notifica: torna a GymBoard (o la apre)
// (promemoria del backup: GymBoard aperta riceve un messaggio, altrimenti si apre con #backup)
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './Palestra.html';
  var backup = url.indexOf('#backup') >= 0;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if ('focus' in list[i]) {
        if (backup) list[i].postMessage({ gymboard: 'apri-backup' });
        return list[i].focus();
      }
    }
    return self.clients.openWindow ? self.clients.openWindow(url) : null;
  }));
});
