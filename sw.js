// GymBoard service worker: rende l'app disponibile anche senza connessione.
// AGGIORNAMENTI: quando cambi un file in css/ o js/, aumenta lo stesso numero sia qui (V) sia
// nei ?v= di Palestra.html. Cosi' il telefono scarica tutti i file nuovi insieme e non mescola versioni.
var V = '68';
var VERSION = 'gymboard-v' + V;
var CSS_FILES = ['01-tema', '02-layout', '03-allenamento', '04-pagine', '05-timer', '06-fogli', '07-dettagli'];
var JS_FILES = ['utils', 'dati', 'peso', 'home', 'scheda', 'scheda-giorno', 'scheda-esercizio', 'storico', 'progressi', 'allenamento', 'allenamento-cambi', 'allenamento-gesti', 'serie-rapide', 'da-tenere', 'fine-allenamento', 'circuiti', 'stretching', 'recupero', 'notifiche', 'impostazioni', 'backup', 'benvenuto', 'guida', 'account', 'profili', 'comandi', 'avvio'];
var APP_FILES = [
  './Palestra.html',
  './manifest.webmanifest',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './js/lib/chart-4.5.1.umd.min.js' // grafici (Chart.js, versione nel nome: non serve ?v=)
].concat(CSS_FILES.map(function (f) { return './css/' + f + '.css?v=' + V; }))
 .concat(JS_FILES.map(function (f) { return './js/' + f + '.js?v=' + V; }));

// Aggiornamento tutto o niente: i file dell'app devono arrivare TUTTI. Se ne manca anche uno (rete che cade a meta'),
// l'aggiornamento non va avanti, la versione completa gia' in uso resta (con la sua cache) e si riprova alla
// prossima apertura.
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    // cache:'reload' = sempre dal server, mai dalla cache HTTP del browser (GitHub Pages la tiene 10 minuti: senza,
    // un aggiornamento appena pubblicato potrebbe salvare la pagina VECCHIA sotto la versione nuova)
    return c.addAll(APP_FILES.map(function (u) { return new Request(u, { cache: 'reload' }); })).then(function () {
      // la pagina scaricata deve essere di QUESTA versione (subito dopo una pubblicazione il server puo' dare ancora
      // la pagina vecchia insieme ai file nuovi): con file di versioni diverse, offline l'app non partirebbe
      return c.match('./Palestra.html').then(function (r) { return r ? r.text() : ''; }).then(function (t) {
        var v = (t.match(/\?v=\d+/g) || []).filter(function (x) { return x !== '?v=' + V; });
        if (!t || v.length || t.indexOf('?v=' + V) < 0) throw new Error('pagina di un\'altra versione: aggiornamento rimandato');
      });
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

// Solo la cache (apertura immediata, anche offline): i file cambiano SOLO con un aggiornamento completo (install qui
// sopra), mai uno alla volta in background. Fino alla v63 i file css e js si rinfrescavano da soli: se l'aggiornamento
// falliva, il server dava i file nuovi sotto i nomi vecchi (non guarda ?v=) e la pagina vecchia girava con il codice nuovo.
// Dalla rete solo cio' che in cache non c'e' (prima apertura).
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // server e ntfy.sh: mai in cache
  var pagina = req.mode === 'navigate';
  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(pagina ? './Palestra.html' : req, { ignoreSearch: pagina });
  }).then(function (cached) { return cached || fetch(req); }));
});

// ── Notifiche di GymBoard (fine recupero), inviate dal server in cartella server/ ──
// Ogni messaggio ricevuto va mostrato (iPhone lo richiede): titolo e testo arrivano dal server.
// Il nome dell'esercizio non passa dal server (v64): GymBoard lo lascia sul telefono con l'ora di fine
// (_avvisoTesto in recupero.js, cache 'gb-avviso') e qui si aggiunge al testo, se l'ora e' quella (v65: fino a due avvisi,
// i due lati di uno stretching). I testi generici sono scritti uguali in recupero.js (_avvisoOra).
var GENERICI = ['Recupero finito. Tocca alla prossima serie.', 'Tempo finito.', 'Cambia lato.'];
function testoAvviso(d) {
  if (GENERICI.indexOf(d.body) < 0 || !d.at) return Promise.resolve(d.body);
  return caches.open('gb-avviso').then(function (c) {
    return Promise.all(['./avviso', './avviso2'].map(function (k) { return c.match(k).then(function (r) { return r ? r.json() : null; }); }));
  }).then(function (l) {
    var x = l.filter(function (v) { return v && v.testo && Math.abs(v.at - d.at) < 5000; })
      .sort(function (p, q) { return Math.abs(p.at - d.at) - Math.abs(q.at - d.at); })[0];
    return x ? x.testo : d.body;
  }).catch(function () { return d.body; });
}
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  // promemoria del backup: notifica a parte (non sostituisce quella del recupero) e il tocco apre la sezione Backup
  var backup = d.tag === 'gymboard-backup';
  e.waitUntil(testoAvviso(d).then(function (testo) {
    return self.registration.showNotification(d.title || 'GymBoard', {
      body: testo || 'Recupero finito.',
      icon: './icons/icon-192.png',
      badge: './icons/icon-192.png',
      tag: backup ? 'gymboard-backup' : 'gymboard-timer', // una sola notifica di recupero alla volta
      renotify: true,
      data: { url: backup ? './Palestra.html#backup' : './Palestra.html' }
    });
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
