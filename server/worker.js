// GymBoard push — server delle notifiche di fine recupero (Cloudflare Workers, piano gratuito).
//
// Come funziona:
// - GymBoard (sull'iPhone) chiede POST /schedule con la sua iscrizione alle notifiche e l'ora di fine recupero;
// - ogni iPhone ha un suo "timer" (Durable Object) che all'ora esatta manda la notifica tramite Apple (Web Push);
// - POST /cancel annulla la notifica in attesa (pausa, salta, fine allenamento, fine recupero con l'app aperta);
// - POST /status restituisce l'esito dell'ultimo invio (per la prova dalle Impostazioni);
// - promemoria del backup (slot "backup", facoltativo): alle 9 del giorno scelto (ora del telefono, calcolata da GymBoard);
//   testo fisso scritto qui, un tocco apre GymBoard nella sezione Backup.
// Il server conosce solo l'indirizzo anonimo di notifica del telefono e l'ora: nessun dato degli allenamenti.
//
// Segreti (non nel codice): VAPID_JWK (chiave privata di firma, JSON) e VAPID_PUBLIC (chiave pubblica, base64url).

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
    const path = new URL(req.url).pathname;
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
    // /schedule: sostituisce l'eventuale notifica in attesa
    const at = Math.max(Date.now(), Number(d.at));
    const backup = d.slot === 'backup';
    await st.put('job', {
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
