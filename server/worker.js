// GymBoard push — server delle notifiche di fine recupero (Cloudflare Workers, piano gratuito).
//
// Come funziona:
// - GymBoard (sull'iPhone) chiede POST /schedule con la sua iscrizione alle notifiche e l'ora di fine recupero;
// - ogni iPhone ha un suo "timer" (Durable Object) che all'ora esatta manda la notifica tramite Apple (Web Push);
// - POST /cancel annulla la notifica in attesa (pausa, salta, fine allenamento, fine recupero con l'app aperta);
// - POST /status restituisce l'esito dell'ultimo invio (per la prova dalle Impostazioni);
// - promemoria del backup (slot "backup", facoltativo): alle 9 del giorno scelto (ora del telefono, calcolata da GymBoard);
//   testo fisso scritto qui, un tocco apre GymBoard nella sezione Backup.
// Il server conosce solo l'indirizzo anonimo di notifica del telefono e l'ora. Dalla v64 dell'app nemmeno il nome
// dell'esercizio passa di qui: il testo che arriva e' sempre lo stesso, il nome lo aggiunge il telefono (sw.js).
// Account e sincronizzazione (POST /sync/...): facoltativi, vedi sotto; i dati arrivano gia' cifrati dal telefono.
//
// Segreti (non nel codice): VAPID_JWK (chiave privata di firma, JSON) e VAPID_PUBLIC (chiave pubblica, base64url).
// Database (solo per gli account): D1 collegato con il nome DB. Le tabelle si creano da sole alla prima richiesta.
// Facoltativo: variabile INVITO = codice da scrivere per creare un account (senza: chiunque abbia l'app puo' crearlo).

const ALLOWED_ORIGINS = ['https://lrantucci52.github.io'];
// Le notifiche vanno solo ai servizi push dei browser (niente indirizzi arbitrari)
const PUSH_HOSTS = ['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com'];
const PUSH_HOST_SUFFIXES = ['.push.apple.com', '.notify.windows.com'];
const CONTACT = 'https://lrantucci52.github.io/Palestra/'; // "sub" della firma VAPID (richiesto da Apple)
const MAX_AHEAD_MS = 3 * 60 * 60 * 1000; // recupero e prova: al massimo 3 ore avanti
const MAX_AHEAD_BACKUP_MS = 16 * 24 * 60 * 60 * 1000; // promemoria del backup: al massimo 16 giorni avanti
const RETRY_WINDOW_MS = 20000; // se il servizio push non risponde, si riprova solo entro 20 s dall'ora prevista
const RETRY_WINDOW_BACKUP_MS = 30 * 60 * 1000; // promemoria del backup: si riprova per mezz'ora
// Promemoria del backup: testo fisso (dal telefono arriva solo l'ora)
const BACKUP = {
  title: 'GymBoard',
  body: 'Ci sono dati nuovi da salvare: fai un backup.',
  tag: 'gymboard-backup',
  url: './Palestra.html#backup',
  ttl: 12 * 3600 // se il telefono e' spento alle 9, arriva appena si riaccende (entro 12 ore)
};

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (troppe(provenienza(req))) return json({ error: 'troppi_tentativi', riprova: 60000 }, 429, cors);
    const path = new URL(req.url).pathname;
    if (req.method === 'POST' && path.startsWith('/sync/')) return sync(path.slice(6), req, env, cors);
    if (req.method !== 'POST' || !['/schedule', '/cancel', '/status'].includes(path)) {
      return json({ error: 'not_found' }, 404, cors);
    }
    let d;
    try { d = await req.json(); } catch (e) { return json({ error: 'bad_json' }, 400, cors); }
    if (!d || !validSub(d.sub, env)) return json({ error: 'bad_subscription' }, 400, cors);
    const slot = d.slot === 'test' ? 'test' : d.slot === 'backup' ? 'backup' : 'timer';
    if (path === '/schedule') {
      const at = Number(d.at);
      const max = slot === 'backup' ? MAX_AHEAD_BACKUP_MS : MAX_AHEAD_MS;
      if (!Number.isFinite(at) || at < Date.now() - 60000 || at > Date.now() + max) return json({ error: 'bad_time' }, 400, cors);
      // promemoria del backup: fino a 4 ripetizioni settimanali gia' calcolate dal telefono (se il primo viene ignorato
      // e GymBoard non si riapre); solo orari crescenti, entro 6 settimane
      let prima = at;
      d.poi = slot === 'backup' && Array.isArray(d.poi) ? d.poi.slice(0, 4).map(Number).filter(function (t) {
        const ok = Number.isFinite(t) && t > prima && t <= Date.now() + 6 * 7 * 24 * 60 * 60 * 1000;
        if (ok) prima = t;
        return ok;
      }) : [];
    }
    d.slot = slot;
    const stub = env.TIMER.get(env.TIMER.idFromName(d.sub.endpoint + '|' + slot));
    const r = await stub.fetch('https://timer' + path, { method: 'POST', body: JSON.stringify(d) });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};

// ── Limiti per provenienza (v64) ──
// Provenienza = indirizzo di rete di chi chiama; per IPv6 le prime 4 parti (/64: un solo collegamento ne ha miliardi).
export function provenienza(req) {
  const ip = String(req.headers.get('CF-Connecting-IP') || '').toLowerCase();
  if (!ip.includes(':')) return ip;
  const [a, b] = ip.split('::'), prima = a ? a.split(':') : [], dopo = b ? b.split(':') : [];
  while (b !== undefined && prima.length + dopo.length < 8) prima.push('0');
  return prima.concat(dopo).slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}
// Freno semplice in memoria: oltre RICHIESTE_MINUTO dalla stessa provenienza si risponde 429 (l'app ne fa poche al
// minuto). Ogni copia del server conta per conto suo: ferma chi insiste, la protezione vera degli account e' piu' sotto.
const RICHIESTE_MINUTO = 120;
let conteggi = new Map(), minuto = 0;
function troppe(chi) {
  if (!chi) return false;   // provenienza sconosciuta (fuori da Cloudflare)
  const m = Math.floor(Date.now() / 60000);
  if (m !== minuto || conteggi.size > 5000) { minuto = m; conteggi = new Map(); }
  const n = (conteggi.get(chi) || 0) + 1;
  conteggi.set(chi, n);
  return n > RICHIESTE_MINUTO;
}
// Impronta con una chiave che conosce solo il server (ricavata da VAPID_JWK: nessun segreto in piu' da configurare).
let chiaveImpronte = null;
async function improntaSegreta(testo, env) {
  if (!chiaveImpronte) {
    const enc = new TextEncoder();
    const seme = await crypto.subtle.digest('SHA-256', enc.encode('gymboard-impronte|' + (env.VAPID_JWK || '')));
    chiaveImpronte = await crypto.subtle.importKey('raw', seme, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  }
  return new Uint8Array(await crypto.subtle.sign('HMAC', chiaveImpronte, new TextEncoder().encode(testo)));
}

// ══ ACCOUNT E SINCRONIZZAZIONE (facoltativi; servono il database D1 collegato come "DB") ══
// Il server conserva per ogni account una "busta chiusa": i dati di GymBoard cifrati sul telefono (AES-GCM) con una
// chiave che il server non riceve mai. Dalla password il telefono ricava due chiavi: una per i dati (resta sul telefono)
// e una di accesso, mandata a ogni richiesta; qui se ne tiene solo l'impronta (SHA-256). Il calcolo lento (PBKDF2) lo
// fa il telefono: il piano gratuito concede pochi millisecondi di calcolo per richiesta.
// Scrittura condizionata: si salva solo se la versione e' ancora quella da cui il telefono e' partito (altrimenti 409 e
// il telefono unisce i dati nuovi e riprova): nessun dispositivo sovrascrive il lavoro di un altro.
// Si tengono anche le ultime SYNC_STORIA versioni precedenti (per rimediare a un errore che si propaga ovunque).
const SYNC_MAX = 1900000;            // busta cifrata (base64): D1 accetta righe fino a 2 MB
const SYNC_STORIA = 5;               // versioni precedenti tenute per account
// Accessi sbagliati (v64): dopo 10 di fila DALLA STESSA PROVENIENZA, 15 minuti di pausa solo per lei. Prima la pausa
// valeva per l'account intero: chi conosceva un nome utente poteva tenerne fuori il proprietario. Resta un limite per
// l'account, molto piu' alto, contro chi prova da tante reti insieme.
const SYNC_ERRORI = 10, SYNC_BLOCCO_MS = 15 * 60 * 1000;
const SYNC_ERRORI_ACCOUNT = 300;
const SYNC_NUOVI_GIORNO = 5, GIORNO_MS = 24 * 60 * 60 * 1000;   // account creati al giorno dalla stessa provenienza
const SYNC_GIRI_MIN = 100000, SYNC_GIRI_MAX = 5000000;
// account al massimo (uso personale): 40 x (1 busta + 5 vecchie) x 1,9 MB = 456 MB, sotto i 500 MB del database gratuito
const SYNC_ACCOUNT_MAX = 40;
let syncPronto = false, pulizia = 0;

// Conta un tentativo per 'chi' (impronta della provenienza): 0 = si puo' andare avanti, altrimenti i millisecondi da
// aspettare. Un'unica istruzione, PRIMA del controllo: mille richieste nello stesso istante non passano il limite.
// Il conto riparte se dall'ultimo tentativo contato e' passata la finestra.
async function tentativo(db, chi, max, finestra, now) {
  const r = await db.prepare('INSERT INTO tentativi (chi, n, quando) VALUES (?, 1, ?) ON CONFLICT (chi) DO UPDATE SET n = CASE WHEN quando <= ? THEN 1 ELSE n + 1 END, quando = excluded.quando WHERE n < ? OR quando <= ? RETURNING n')
    .bind(chi, now, now - finestra, max, now - finestra).first();
  if (r) return 0;
  const x = await db.prepare('SELECT quando FROM tentativi WHERE chi = ?').bind(chi).first();
  return x ? Math.max(1000, x.quando + finestra - now) : 1000;
}

async function sync(op, req, env, cors) {
  if (!env.DB) return json({ error: 'non_configurato' }, 503, cors);
  let d;
  try { d = await req.json(); } catch (e) { return json({ error: 'bad_json' }, 400, cors); }
  if (!d || typeof d !== 'object') return json({ error: 'bad_json' }, 400, cors);
  const u = typeof d.u === 'string' ? d.u.trim().toLowerCase() : '';
  if (!/^[a-z0-9._-]{3,32}$/.test(u)) return json({ error: 'bad_user' }, 400, cors);
  if (!syncPronto) {
    await env.DB.batch([
      env.DB.prepare('CREATE TABLE IF NOT EXISTS utenti (u TEXT PRIMARY KEY, h TEXT NOT NULL, sale TEXT NOT NULL, giri INTEGER NOT NULL, ver INTEGER NOT NULL, dati TEXT NOT NULL, quando INTEGER NOT NULL, creato INTEGER NOT NULL, errori INTEGER NOT NULL DEFAULT 0, blocco INTEGER NOT NULL DEFAULT 0)'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS storia (u TEXT NOT NULL, ver INTEGER NOT NULL, dati TEXT NOT NULL, quando INTEGER NOT NULL, PRIMARY KEY (u, ver))'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS tentativi (chi TEXT PRIMARY KEY, n INTEGER NOT NULL, quando INTEGER NOT NULL)')
    ]);
    syncPronto = true;
  }
  const db = env.DB, now = Date.now();
  const r = (o, s) => json(o, s, cors);
  // chi sta provando: impronta di provenienza + scopo (mai l'indirizzo in chiaro); si tiene al massimo un giorno
  const ip = provenienza(req);
  const chi = async scopo => b64Encode((await improntaSegreta('chi|' + ip + '|' + scopo, env)).subarray(0, 16));
  if (++pulizia % 50 === 1) await db.prepare('DELETE FROM tentativi WHERE quando < ?').bind(now - GIORNO_MS).run();

  // sale e giri per ricavare le chiavi dalla password; per un nome inesistente se ne inventa uno fisso, cosi' la
  // risposta non dice quali nomi esistono (v64: ricavato con la chiave del server, fuori non si puo' ricalcolare)
  if (op === 'sale') {
    const row = await db.prepare('SELECT sale, giri FROM utenti WHERE u = ?').bind(u).first();
    if (row) return r({ sale: row.sale, giri: row.giri });
    return r({ sale: b64Encode((await improntaSegreta('sale|' + u, env)).subarray(0, 16)), giri: 600000 });
  }

  const a = chiaveOk(d.a);
  if (!a) return r({ error: 'bad_key' }, 400);
  const h = await impronta(a);
  const dati = d.dati;
  const datiOk = typeof dati === 'string' && dati.length > 0 && dati.length <= SYNC_MAX;

  if (op === 'crea') {
    // codice di invito (se configurato), prima di tutto il resto: senza, non si scopre nemmeno se un nome esiste
    if (env.INVITO) {
      const at = await tentativo(db, await chi('invito'), SYNC_ERRORI, SYNC_BLOCCO_MS, now);
      if (at) return r({ error: 'troppi_tentativi', riprova: at }, 429);
      const enc = new TextEncoder(), dato = typeof d.invito === 'string' ? d.invito.trim() : '';
      if (!uguali(await impronta(enc.encode(String(env.INVITO).trim())), await impronta(enc.encode(dato)))) return r({ error: 'invito' }, 403);
      await db.prepare('DELETE FROM tentativi WHERE chi = ?').bind(await chi('invito')).run();
    }
    const sale = typeof d.sale === 'string' && d.sale.length >= 16 && d.sale.length <= 64 ? d.sale : '';
    const giri = Math.round(Number(d.giri));
    if (!sale || !(giri >= SYNC_GIRI_MIN && giri <= SYNC_GIRI_MAX)) return r({ error: 'bad_kdf' }, 400);
    if (!datiOk) return r({ error: dati && dati.length > SYNC_MAX ? 'troppo_grande' : 'bad_data' }, dati && dati.length > SYNC_MAX ? 413 : 400);
    const nuovi = await chi('crea'), at = await tentativo(db, nuovi, SYNC_NUOVI_GIORNO, GIORNO_MS, now);
    if (at) return r({ error: 'troppi_account', riprova: at }, 429);
    // inserito solo se c'e' ancora posto (controllo e inserimento in un'unica istruzione: niente scappatoie in parallelo)
    const res = await db.prepare('INSERT OR IGNORE INTO utenti (u, h, sale, giri, ver, dati, quando, creato) SELECT ?, ?, ?, ?, 1, ?, ?, ? WHERE (SELECT COUNT(*) FROM utenti) < ?')
      .bind(u, h, sale, giri, dati, now, now, SYNC_ACCOUNT_MAX).run();
    if (!res.meta || !res.meta.changes) {
      await db.prepare('UPDATE tentativi SET n = n - 1 WHERE chi = ?').bind(nuovi).run();   // non creato: non conta
      const c = await db.prepare('SELECT u FROM utenti WHERE u = ?').bind(u).first();
      return c ? r({ error: 'nome_preso' }, 409) : r({ error: 'pieno' }, 403);
    }
    return r({ ok: true, ver: 1, quando: now });
  }

  // tutte le altre operazioni: account esistente e chiave giusta.
  // Ogni richiesta prenota un tentativo PRIMA del confronto (per provenienza e per account); con la chiave giusta i conti
  // tornano a zero. Un nome inesistente si comporta come uno esistente (401, poi pausa).
  const io = await chi('accesso|' + u), attesa = await tentativo(db, io, SYNC_ERRORI, SYNC_BLOCCO_MS, now);
  if (attesa) return r({ error: 'troppi_tentativi', riprova: attesa }, 429);
  const pren = await db.prepare('UPDATE utenti SET errori = errori + 1 WHERE u = ? AND blocco <= ? AND errori < ?')
    .bind(u, now, SYNC_ERRORI_ACCOUNT).run();
  const acc = pren.meta && pren.meta.changes ? await db.prepare('SELECT h, ver, quando FROM utenti WHERE u = ?').bind(u).first() : null;
  if (!acc) {
    const x = await db.prepare('SELECT blocco FROM utenti WHERE u = ?').bind(u).first();
    if (!x) return r({ error: 'accesso' }, 401);
    if (x.blocco <= now) await db.prepare('UPDATE utenti SET errori = 0, blocco = ? WHERE u = ? AND blocco <= ?').bind(now + SYNC_BLOCCO_MS, u, now).run();
    return r({ error: 'troppi_tentativi', riprova: Math.max(1000, (x.blocco > now ? x.blocco : now + SYNC_BLOCCO_MS) - now) }, 429);
  }
  if (!uguali(acc.h, h)) return r({ error: 'accesso' }, 401);
  await db.batch([db.prepare('DELETE FROM tentativi WHERE chi = ?').bind(io), db.prepare('UPDATE utenti SET errori = 0 WHERE u = ?').bind(u)]);

  if (op === 'leggi') {
    // i dati solo se il telefono non ha gia' questa versione
    if (Number(d.ver) === acc.ver) return r({ ver: acc.ver, quando: acc.quando });
    const row = await db.prepare('SELECT ver, quando, dati FROM utenti WHERE u = ?').bind(u).first();
    return r({ ver: row.ver, quando: row.quando, dati: row.dati });
  }
  if (op === 'scrivi' || op === 'password') {
    if (!datiOk) return r({ error: dati && dati.length > SYNC_MAX ? 'troppo_grande' : 'bad_data' }, dati && dati.length > SYNC_MAX ? 413 : 400);
    const base = Number(d.base);
    if (!Number.isInteger(base)) return r({ error: 'bad_base' }, 400);
    let upd, h2 = '';
    if (op === 'password') {
      // nuova password: nuova chiave di accesso, nuovo sale, dati cifrati di nuovo (stessa scrittura condizionata)
      const a2 = chiaveOk(d.a2), sale = typeof d.sale === 'string' && d.sale.length >= 16 && d.sale.length <= 64 ? d.sale : '';
      const giri = Math.round(Number(d.giri));
      if (!a2 || !sale || !(giri >= SYNC_GIRI_MIN && giri <= SYNC_GIRI_MAX)) return r({ error: 'bad_kdf' }, 400);
      h2 = await impronta(a2);
      upd = db.prepare('UPDATE utenti SET ver = ver + 1, dati = ?, quando = ?, h = ?, sale = ?, giri = ? WHERE u = ? AND ver = ?')
        .bind(dati, now, h2, sale, giri, u, base);
    } else {
      upd = db.prepare('UPDATE utenti SET ver = ver + 1, dati = ?, quando = ? WHERE u = ? AND ver = ?').bind(dati, now, u, base);
    }
    // in un'unica transazione: copia della versione attuale nella storia, aggiornamento, pulizia della storia.
    // Con una cifratura nuova (password) la storia vecchia non si aprirebbe piu': si toglie.
    const res = await db.batch([
      db.prepare('INSERT OR REPLACE INTO storia (u, ver, dati, quando) SELECT u, ver, dati, quando FROM utenti WHERE u = ? AND ver = ?').bind(u, base),
      upd,
      op === 'password' ? db.prepare('DELETE FROM storia WHERE u = ? AND (SELECT h FROM utenti WHERE u = ?) = ?').bind(u, u, h2)
        : db.prepare('DELETE FROM storia WHERE u = ? AND ver <= ?').bind(u, base - SYNC_STORIA)
    ]);
    if (!res[1].meta || !res[1].meta.changes) {
      const cur = await db.prepare('SELECT ver FROM utenti WHERE u = ?').bind(u).first();
      return r({ error: 'cambiato', ver: cur ? cur.ver : 0 }, 409);
    }
    return r({ ok: true, ver: base + 1, quando: now });
  }
  if (op === 'storia') {
    const rows = await db.prepare('SELECT ver, quando, length(dati) AS n FROM storia WHERE u = ? ORDER BY ver DESC').bind(u).all();
    return r({ versioni: (rows.results || []).map(x => ({ ver: x.ver, quando: x.quando, kb: Math.ceil(x.n / 1024) })) });
  }
  if (op === 'versione') {
    const row = await db.prepare('SELECT ver, quando, dati FROM storia WHERE u = ? AND ver = ?').bind(u, Math.round(Number(d.ver))).first();
    return row ? r({ ver: row.ver, quando: row.quando, dati: row.dati }) : r({ error: 'not_found' }, 404);
  }
  if (op === 'elimina') {
    await db.batch([db.prepare('DELETE FROM storia WHERE u = ?').bind(u), db.prepare('DELETE FROM utenti WHERE u = ?').bind(u)]);
    return r({ ok: true });
  }
  return r({ error: 'not_found' }, 404);
}

// chiave di accesso: 32 byte in base64
function chiaveOk(s) {
  if (typeof s !== 'string' || s.length > 64) return null;
  try { const b = b64Decode(s); return b.length === 32 ? b : null; } catch (e) { return null; }
}
async function impronta(bytes) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(h, x => x.toString(16).padStart(2, '0')).join('');
}
// confronto a tempo costante
function uguali(x, y) {
  if (typeof x !== 'string' || x.length !== y.length) return false;
  let o = 0;
  for (let i = 0; i < x.length; i++) o |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return o === 0;
}
function b64Decode(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64Encode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

// Un timer per iPhone (e uno separato per le prove e uno per il promemoria del backup)
export class Timer {
  constructor(state, env) { this.state = state; this.env = env; }

  async fetch(req) {
    const path = new URL(req.url).pathname;
    const d = await req.json();
    const st = this.state.storage;
    if (path === '/status') return json({ ok: true, job: (await st.get('job')) ? true : false, last: (await st.get('last')) || null });
    if (path === '/cancel') {
      await st.deleteAlarm();
      await st.delete('job');
      return json({ ok: true });
    }
    // ogni programmazione ha il suo codice (id): un invio ancora in corso non tocca quella nuova (vedi alarm)
    // /schedule: sostituisce l'eventuale notifica in attesa
    const at = Math.max(Date.now(), Number(d.at));
    const backup = d.slot === 'backup';
    await st.put('job', {
      id: crypto.randomUUID(),
      sub: { endpoint: d.sub.endpoint, keys: { p256dh: d.sub.keys.p256dh, auth: d.sub.keys.auth } },
      title: backup ? BACKUP.title : String(d.title || 'GymBoard').slice(0, 80),
      body: backup ? BACKUP.body : String(d.body || 'Recupero finito.').slice(0, 240),
      at, backup, poi: backup && Array.isArray(d.poi) ? d.poi : []
    });
    await st.setAlarm(at);
    return json({ ok: true, at });
  }

  async alarm() {
    const st = this.state.storage;
    const job = await st.get('job');
    if (!job) return;
    let status = 0, reason = '';
    try {
      const msg = { title: job.title, body: job.body, at: job.at };
      if (job.backup) { msg.tag = BACKUP.tag; msg.url = BACKUP.url; }
      const res = await sendPush(job.sub, JSON.stringify(msg), this.env, job.backup ? { ttl: BACKUP.ttl, urgency: 'normal' } : null);
      status = res.status;
      if (!res.ok) reason = (await res.text()).slice(0, 300);
    } catch (e) { reason = String(e && e.message || e).slice(0, 300); }
    await st.put('last', { status, reason, at: job.at, sentAt: Date.now() });
    // durante l'invio e' arrivata una nuova programmazione o un annullamento: non si tocca nulla (si cancellerebbe il
    // recupero nuovo o si riprogrammerebbe un promemoria annullato)
    const ora = await st.get('job');
    if (!ora || ora.id !== job.id) return;
    const temporary = status === 0 || status === 429 || status >= 500;
    if (temporary && Date.now() - job.at < (job.backup ? RETRY_WINDOW_BACKUP_MS : RETRY_WINDOW_MS)) throw new Error('push non riuscita (' + status + '), nuovo tentativo');
    // promemoria del backup ignorato: la settimana dopo si ripete (iscrizione scaduta, 404/410: basta)
    const poi = (job.poi || []).filter(function (t) { return t > Date.now(); });
    if (job.backup && poi.length && status !== 404 && status !== 410) {
      job.at = poi.shift(); job.poi = poi;
      await st.put('job', job);
      await st.setAlarm(job.at);
      return;
    }
    await st.delete('job');
  }
}

function validSub(sub, env) {
  if (!sub || typeof sub.endpoint !== 'string' || !sub.keys) return false;
  let u;
  try { u = new URL(sub.endpoint); } catch (e) { return false; }
  if (u.protocol !== 'https:') return false;
  const host = u.hostname;
  const testHost = env.TEST_PUSH_HOST || '';
  const okHost = PUSH_HOSTS.includes(host) || PUSH_HOST_SUFFIXES.some(s => host.endsWith(s)) || (testHost && host === testHost);
  if (!okHost) return false;
  try {
    return b64uDecode(sub.keys.p256dh).length === 65 && b64uDecode(sub.keys.auth).length === 16;
  } catch (e) { return false; }
}

// ── Web Push: firma VAPID (RFC 8292) e cifratura aes128gcm (RFC 8291) ──
let vapidKey = null, jwtCache = {};

export async function sendPush(sub, payload, env, opts) {
  const endpoint = new URL(sub.endpoint);
  const body = await encrypt(sub, new TextEncoder().encode(payload));
  const jwt = await vapidJwt(endpoint.origin, env);
  return fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      'TTL': String((opts && opts.ttl) || 120),
      'Urgency': (opts && opts.urgency) || 'high',
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      'Authorization': 'vapid t=' + jwt + ', k=' + env.VAPID_PUBLIC
    },
    body
  });
}

async function vapidJwt(aud, env) {
  const now = Math.floor(Date.now() / 1000);
  const c = jwtCache[aud];
  if (c && c.exp - now > 3600) return c.jwt; // riusata finche' mancano piu' di 1 ora alla scadenza
  if (!vapidKey) {
    vapidKey = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  }
  const exp = now + 12 * 3600;
  const enc = o => b64uEncode(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud, exp, sub: CONTACT });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, vapidKey, new TextEncoder().encode(unsigned));
  const jwt = unsigned + '.' + b64uEncode(new Uint8Array(sig));
  jwtCache[aud] = { jwt, exp };
  return jwt;
}

export async function encrypt(sub, plaintext) {
  const uaPublic = b64uDecode(sub.keys.p256dh);
  const authSecret = b64uDecode(sub.keys.auth);
  const asKeys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asKeys.privateKey, 256));
  const keyInfo = concat(new TextEncoder().encode('WebPush: info\0'), uaPublic, asPublic);
  const ikm = await hkdf(authSecret, ecdhSecret, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, new TextEncoder().encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, new TextEncoder().encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const record = concat(plaintext, new Uint8Array([2])); // 0x02 = ultimo (e unico) blocco
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, record));
  const header = new Uint8Array(16 + 4 + 1 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concat(header, cipher);
}

async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}

function concat(...arrs) {
  const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
}

function b64uDecode(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function b64uEncode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function json(o, status, headers) {
  return new Response(JSON.stringify(o), { status: status || 200, headers: { 'Content-Type': 'application/json', ...(headers || {}) } });
}
