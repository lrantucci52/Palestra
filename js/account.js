// GymBoard — Account e sincronizzazione (facoltativi): stessi dati su piu' dispositivi, cifrati sul telefono.
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).
//
// Come funziona
// - Il telefono resta la fonte principale: l'app lavora sempre sui dati locali, senza rete non cambia nulla.
// - Dalla password (PBKDF2, SY_GIRI giri, sale casuale dell'account) si ricavano due chiavi (HKDF): "accesso" (va al
//   server, che ne tiene solo l'impronta) e "dati" (AES-GCM 256, non lascia mai il telefono). Il server vede solo una
//   busta cifrata: niente scheda, pesi o nomi.
// - Sincronizzazione: si legge la versione del server; se e' cambiata si scarica, si decifra e si UNISCE con i dati
//   locali (unione a tre vie con la "base" = ultima versione comune, tenuta sul telefono); poi si rimanda il risultato
//   con scrittura condizionata (se nel frattempo un altro dispositivo ha scritto: 409, si riunisce e si riprova).
// - Regole di unione (_syUnisci): allenamenti per id, pesate per giorno, programmi per id, impostazioni per voce,
//   record per esercizio, elenchi esercizi/prese per nome. Cambiato da una parte sola: vince quella; cambiato da tutte e
//   due: vince il dispositivo modificato piu' di recente (st.mod contro quando della busta). Cancellato da una parte e
//   non toccato dall'altra: si cancella. Le impostazioni del solo dispositivo (SY_LOCALI) non si sincronizzano.
// - Mai durante un allenamento in corso o con un foglio aperto (si riprova dopo): l'app non deve cambiare sotto le dita.
// Memoria: 'gymboard-sync' = {u, a, k (chiavi in base64), ver (versione del server gia' unita), ultimo (ora
// dell'ultima sincronizzazione riuscita), mod (ora dell'ultima modifica locale), err}; 'gymboard-sync-base' = base.
var SY_KEY='gymboard-sync',SY_BASE='gymboard-sync-base',SY_GIRI=600000,SY_ATTESA=4000,SY_OGNI=5*60*1000;
// impostazioni che valgono solo per questo dispositivo (notifiche, suono, promemoria del backup, benvenuto)
var SY_LOCALI=PROF_LOCALI;
var _syT=0,_syInCorso=false,_syAncora=false,_syApplico=false,_syModo='',_syUltimaProva=0;
function _syLeggi(){try{var s=JSON.parse(localStorage.getItem(SY_KEY)||'null');return s&&typeof s==='object'?s:{};}catch(e){return {};}}
function _syScrivi(s){if(_azzerato)return false;try{localStorage.setItem(SY_KEY,JSON.stringify(s));return true;}catch(e){return false;}}
function _syAttivo(){var s=_syLeggi();return !!(s.u&&s.a&&s.k);}
function _syOk(){return !!(window.crypto&&crypto.subtle&&window.TextEncoder&&window.fetch);}

// ── Server ──
function _syPost(op,body){
  var ctl=window.AbortController?new AbortController():null,t=ctl?setTimeout(function(){ctl.abort();},25000):0;
  return fetch(PUSH_SERVER+'/sync/'+op,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),signal:ctl?ctl.signal:undefined})
    .then(function(r){clearTimeout(t);return r.json().catch(function(){return {};}).then(function(j){return {s:r.status,j:j||{}};});},
      function(e){clearTimeout(t);throw e;});
}

// ── Cifratura ──
async function _syDeriva(pw,sale,giri){
  var k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  var m=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:_unb64(sale),iterations:giri},k,256);
  var h=await crypto.subtle.importKey('raw',m,'HKDF',false,['deriveBits']);
  var una=function(info){return crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(0),info:new TextEncoder().encode(info)},h,256);};
  return {a:_b64(await una('gymboard-accesso')),k:_b64(await una('gymboard-dati'))};
}
// compressione (gzip, dove c'e'): 5-10 volte meno da mandare e da conservare
async function _syComprimi(testo,giu){
  var b=giu?testo:new TextEncoder().encode(testo);
  var cs=new (giu?DecompressionStream:CompressionStream)('gzip');
  var out=await new Response(new Blob([b]).stream().pipeThrough(cs)).arrayBuffer();
  return giu?new TextDecoder().decode(out):new Uint8Array(out);
}
function _syZipOk(){return typeof CompressionStream==='function'&&typeof DecompressionStream==='function';}
async function _syCifra(obj,k){
  var z=_syZipOk(),testo=JSON.stringify(obj),dati=z?await _syComprimi(testo):new TextEncoder().encode(testo);
  var iv=crypto.getRandomValues(new Uint8Array(12));
  var key=await crypto.subtle.importKey('raw',_unb64(k),'AES-GCM',false,['encrypt']);
  var c=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,dati);
  return JSON.stringify({v:1,z:z?1:0,iv:_b64(iv),d:_b64(c)});
}
async function _syDecifra(busta,k){
  var f=JSON.parse(busta);
  var key=await crypto.subtle.importKey('raw',_unb64(k),'AES-GCM',false,['decrypt']);
  var p=await crypto.subtle.decrypt({name:'AES-GCM',iv:_unb64(f.iv)},key,_unb64(f.d));
  var o=JSON.parse(f.z?await _syComprimi(new Uint8Array(p),true):new TextDecoder().decode(p));
  if(!o||typeof o!=='object'||!o.S||typeof o.S!=='object')throw new Error('busta');
  return o;
}

// ── Dati: fotografia da sincronizzare, confronto, unione ──
// tutti i profili (R): il principale in cima, come prima dei profili, e gli altri in o.profili
function _sySnap(){
  var o=JSON.parse(JSON.stringify(R));
  _profTutti(o).forEach(function(p){var d=p.dati;delete d.scheda;   // scheda = copia del programma attivo
    if(d.settings)SY_LOCALI.forEach(function(k){delete d.settings[k];});});
  return o;
}
// testo con le chiavi in ordine: due oggetti uguali danno lo stesso testo
function _syCanon(v){
  if(v===undefined)return '~';
  if(v===null||typeof v!=='object')return JSON.stringify(v);
  if(Array.isArray(v))return '['+v.map(_syCanon).join(',')+']';
  return '{'+Object.keys(v).sort().filter(function(k){return v[k]!==undefined;}).map(function(k){return JSON.stringify(k)+':'+_syCanon(v[k]);}).join(',')+'}';
}
// una voce: b = base (ultima versione comune), l = locale, r = server; loc = in caso di doppia modifica vince il locale
function _sy3(b,l,r,loc){
  var sl=_syCanon(l),sr=_syCanon(r);
  if(sl===sr)return l;
  var sb=_syCanon(b);
  if(sl===sb)return r;
  if(sr===sb)return l;
  return loc?l:r;
}
// stessa voce cambiata su tutti e due i dispositivi (es. lo stesso allenamento: qui il peso corretto, li' la nota):
// si uniscono campo per campo (anche dentro esercizi e serie, se gli elenchi hanno la stessa lunghezza); stesso campo
// cambiato da tutti e due: vince il piu' recente (loc)
function _sy3Prof(b,l,r,loc){
  var obj=function(x){return !!x&&typeof x==='object'&&!Array.isArray(x);};
  if(obj(b)&&obj(l)&&obj(r)){
    var o={};
    Object.keys(Object.assign({},b,l,r)).forEach(function(k){var v=_sy3Prof(b[k],l[k],r[k],loc);if(v!==undefined)o[k]=v;});
    return o;
  }
  if(Array.isArray(b)&&Array.isArray(l)&&Array.isArray(r)&&b.length===l.length&&l.length===r.length)
    return l.map(function(x,i){return _sy3Prof(b[i],x,r[i],loc);});
  return _sy3(b,l,r,loc);
}
// record (S.pr) degli esercizi i cui allenamenti sono cambiati unendo: dal peso piu' alto negli allenamenti uniti
// (un record e' un dato derivato: corretto 800 -> 80 qui e 700 -> 90 altrove, resta 90, non 700)
function _syPrRicalcola(o,b,l,r){
  var mappa=function(a){var m={};(Array.isArray(a)?a:[]).forEach(function(x){if(x&&x.id)m[x.id]=x;});return m;};
  var mb=mappa(b&&b.sessioni),ml=mappa(l&&l.sessioni),mr=mappa(r&&r.sessioni),ids={};
  var segna=function(s){(s&&s.esercizi||[]).forEach(function(e){if(e&&e.esercizioId)ids[e.esercizioId]=1;});};
  Object.keys(Object.assign({},mb,ml,mr)).forEach(function(k){
    var cl=_syCanon(ml[k]);if(cl===_syCanon(mr[k])&&cl===_syCanon(mb[k]))return;
    segna(mb[k]);segna(ml[k]);segna(mr[k]);
  });
  if(!Object.keys(ids).length)return;
  if(!o.pr||typeof o.pr!=='object')o.pr={};
  Object.keys(ids).forEach(function(id){
    var mx=0,dt='';
    (o.sessioni||[]).forEach(function(s){(s&&s.esercizi||[]).forEach(function(e){if(!e||e.esercizioId!==id)return;
      (e.serie||[]).forEach(function(z){if(z&&z.completata&&!z.warmup&&+z.peso>mx){mx=+z.peso;dt=s.data||'';}});});});
    if(!(mx>0))delete o.pr[id];else if(!o.pr[id]||+o.pr[id].peso!==mx)o.pr[id]={peso:mx,data:dt};
  });
}
// elenchi con una chiave (allenamenti: id; pesate: data; programmi: id; nomi: in minuscolo). Ordine: quello del
// server, poi le voci nuove di questo dispositivo
// L'ordine segue chi l'ha cambiato (es. giorni riordinati su un solo dispositivo); cambiato da tutti e due: come per le voci.
function _syElenco(b,l,r,chiave,loc,scegli){
  var mappa=function(a){var m={};(Array.isArray(a)?a:[]).forEach(function(x){var k=chiave(x);if(k!=null&&k!=='')m[k]=x;});return m;};
  var chiavi=function(a){var o=[];(Array.isArray(a)?a:[]).forEach(function(x){var k=chiave(x);if(k!=null&&k!=='')o.push(String(k));});return o;};
  var mb=mappa(b),ml=mappa(l),mr=mappa(r),ordine=[],visto={};
  var kb=chiavi(b).join('\n'),kl=chiavi(l),kr=chiavi(r);
  var primo=kl.join('\n')===kb?r:kr.join('\n')===kb?l:loc?l:r;
  [primo,r,l,b].forEach(function(a){(Array.isArray(a)?a:[]).forEach(function(x){var k=chiave(x);if(k!=null&&k!==''&&!visto[k]){visto[k]=1;ordine.push(k);}});});
  var out=[];
  ordine.forEach(function(k){
    var v=scegli?scegli(mb[k],ml[k],mr[k]):_sy3(mb[k],ml[k],mr[k],loc);
    if(Array.isArray(v))v.forEach(function(x){out.push(x);});else if(v!==undefined)out.push(v);
  });
  return out;
}
function _syMappa(b,l,r,loc,salta){
  var o={},ok=function(x){return x&&typeof x==='object'&&!Array.isArray(x)?x:{};};
  b=ok(b);l=ok(l);r=ok(r);
  Object.keys(Object.assign({},b,l,r)).forEach(function(k){if(salta&&salta.indexOf(k)>=0)return;var v=_sy3(b[k],l[k],r[k],loc);if(v!==undefined)o[k]=v;});
  return o;
}
// base = null: prima unione (accesso da un dispositivo che ha gia' dei dati, o dopo un ripristino): niente si cancella.
// modo: 'accesso' = in caso di differenze vince l'account, ma un programma con giorni non si perde mai (se diverso da
// quello dell'account con lo stesso codice si tiene come copia); 'ripristino' = vincono i dati di questo dispositivo.
function _syUnisci(b,l,r,loc,modo){
  b=b||{};l=l||{};r=r||{};
  var nb=!b||!Object.keys(b).length;
  if(nb)loc=modo==='ripristino';
  var o=_syMappa(b,l,r,loc,['sessioni','peso','programmi','settings','pr','esDb','presaDb','programmaAttivoId','profili']);
  var id=function(x){return x&&typeof x==='object'?x.id:null;};
  o.sessioni=_syElenco(b.sessioni,l.sessioni,r.sessioni,id,loc,nb?null:function(vb,vl,vr){return _sy3Prof(vb,vl,vr,loc);});
  o.peso=_syElenco(b.peso,l.peso,r.peso,function(x){return x&&x.data;},loc)
    .sort(function(x,y){return x.data<y.data?-1:x.data>y.data?1:0;});
  var giorni=function(p){return p&&Array.isArray(p.scheda)?p.scheda.length:0;};
  // stesso programma cambiato su due dispositivi: si uniscono i giorni (e in ogni giorno gli esercizi) per codice,
  // cosi' un giorno rinominato qui e un altro giorno cambiato altrove restano tutti e due; stessa voce cambiata
  // da tutti e due: vince la modifica piu' recente (loc)
  var obj=function(x){return !!x&&typeof x==='object'&&!Array.isArray(x);};
  var voce=function(sotto,figli){return function(vb,vl,vr){
    if(!obj(vl)||!obj(vr)||_syCanon(vl)===_syCanon(vr))return _sy3(vb,vl,vr,loc);
    vb=obj(vb)?vb:{};
    var v=_syMappa(vb,vl,vr,loc,[sotto]);
    var conId=function(a){return a==null||Array.isArray(a)&&a.every(function(x){return obj(x)&&x.id!=null&&x.id!=='';});};
    if(Array.isArray(vl[sotto])&&Array.isArray(vr[sotto])&&conId(vb[sotto])&&conId(vl[sotto])&&conId(vr[sotto]))
      v[sotto]=_syElenco(vb[sotto],vl[sotto],vr[sotto],id,loc,figli);
    else{var x=_sy3(vb[sotto],vl[sotto],vr[sotto],loc);if(x!==undefined)v[sotto]=x;}
    return v;
  };};
  var esercizio=function(eb,el,er){return _sy3(eb,el,er,loc);};
  o.programmi=_syElenco(b.programmi,l.programmi,r.programmi,id,loc,nb&&modo==='accesso'?function(pb,pl,pr){
    if(!pl||!pr||_syCanon(pl)===_syCanon(pr))return pr||pl;
    if(!giorni(pl))return pr;
    if(!giorni(pr))return pl;
    var copia=_syCopiaProg(pl);copia.nome=(pl.nome||'Programma')+' (questo dispositivo)';
    return [pr,copia];
  }:nb?null:voce('scheda',voce('esercizi',esercizio)));
  if(!o.programmi.length)o.programmi=(l.programmi&&l.programmi.length?l.programmi:r.programmi)||[];
  var att=_sy3(b.programmaAttivoId,l.programmaAttivoId,r.programmaAttivoId,loc);
  o.programmaAttivoId=o.programmi.some(function(p){return p&&p.id===att;})?att:(o.programmi[0]&&o.programmi[0].id);
  o.settings=_syMappa(b.settings,l.settings,r.settings,loc,SY_LOCALI);
  o.pr=_syMappa(b.pr,l.pr,r.pr,loc);
  if(!nb)_syPrRicalcola(o,b,l,r);
  var nome=function(x){return typeof x==='string'?x.trim().toLowerCase():null;};
  o.esDb=_syElenco(b.esDb,l.esDb,r.esDb,nome,loc);
  o.presaDb=_syElenco(b.presaDb,l.presaDb,r.presaDb,nome,loc);
  // altri profili (v57): per codice; lo stesso profilo cambiato da tutti e due si unisce con le stesse regole, dentro
  // (un dispositivo ancora alla v56 non li conosce: li rimanda com'erano, e qui restano)
  if(Array.isArray(b.profili)||Array.isArray(l.profili)||Array.isArray(r.profili)){
    var pid=function(x){return obj(x)&&obj(x.dati)?x.id:null;};
    o.profili=_syElenco(b.profili,l.profili,r.profili,pid,loc,function(pb,pl,pr){
      if(!pl||!pr)return _sy3(pb,pl,pr,loc);
      if(_syCanon(pl)===_syCanon(pr))return pl;
      return {id:pl.id,dati:_syUnisci(pb&&pb.dati,pl.dati,pr.dati,loc,modo)};
    });
  }
  return o;
}
// ci sono dati veri su questo dispositivo? (allenamenti, pesate o almeno un giorno nella scheda)
function _syHaDati(o){
  var ha=function(o){return !!(o&&((o.sessioni||[]).length||(o.peso||[]).length||(o.programmi||[]).some(function(p){return p&&p.scheda&&p.scheda.length;})));};
  return !!o&&_profTutti(o).some(function(p){return ha(p.dati);});
}

// ── Base (ultima versione comune): compressa, sul telefono ──
async function _syBaseLeggi(){
  try{
    var t=localStorage.getItem(SY_BASE);if(!t)return null;
    if(t.charAt(0)==='z')return JSON.parse(await _syComprimi(_unb64(t.slice(2)),true));
    return JSON.parse(t.slice(2));
  }catch(e){return null;}
}
async function _syBaseScrivi(o,ancora){
  try{
    var t=JSON.stringify(o);
    t=_syZipOk()?'z:'+_b64(await _syComprimi(t)):'j:'+t;
    if(_azzerato||ancora&&!ancora())return false;
    localStorage.setItem(SY_BASE,t);return true;
  }catch(e){try{localStorage.removeItem(SY_BASE);}catch(x){}return false;}   // memoria piena: la prossima unione non cancella nulla
}

// ── Applicare i dati uniti: le impostazioni del solo dispositivo restano quelle di qui ──
function _syApplica(o){
  var n=JSON.parse(JSON.stringify(o)),qui=R.settings||{},prima=JSON.stringify(R);
  n.settings=n.settings&&typeof n.settings==='object'?n.settings:{};
  SY_LOCALI.forEach(function(k){if(Object.prototype.hasOwnProperty.call(qui,k))n.settings[k]=qui[k];else delete n.settings[k];});
  var id=_profAttivo(),via=id!==PROF_PRINC&&!_profDati(id,n);
  if(via&&_sess)return false;   // mai sotto un allenamento in corso (_syOccupato lo esclude gia')
  _profRadice(n);
  _syApplico=true;var ok=save();_syApplico=false;
  if(!ok){if(via)_profStatoScrivi(Object.assign(_profStato(),{id:id}));_profRadice(JSON.parse(prima));return false;}
  if(via)try{ping('Il profilo in uso \u00e8 stato eliminato su un altro dispositivo','yw');}catch(e){}
  try{load();migrateEsDb();}catch(e){}
  // recupero predefinito arrivato da un altro dispositivo: vale subito (mai durante un allenamento, _syOccupato)
  try{_lastPreset=S.settings.restTimer||90;if(_restState()==='idle'){_restSec=_lastPreset;_restTotal=_lastPreset;}}catch(e){}
  try{renderAll();}catch(e){}
  return true;
}
// non si cambiano i dati sotto le dita: allenamento in corso o un foglio aperto (Impostazioni e foglio dell'account solo
// se lo si chiede: Sincronizza adesso, accesso, cambio password)
function _syOccupato(manuale){
  if(typeof _sess!=='undefined'&&_sess)return true;
  if(document.body.classList.contains('bv-on'))return true;
  return [].some.call(document.querySelectorAll('.mo.open'),function(m){return !(manuale&&(m.id==='mo-settings'||m.id==='mo-acc'));});
}

// ── Sincronizzazione ──
// opz.manuale = toccato "Sincronizza adesso"; risultato: 'ok' | 'occupato' | 'rete' | 'accesso' | 'attesa' | 'memoria' | 'errore'
async function _sySinc(opz){
  opz=opz||{};
  if(!_syAttivo()||!_syOk()||_azzerato)return 'no';
  // la password e' cambiata altrove: riprovare da soli non serve (e ogni prova conta come accesso sbagliato, v64):
  // si riparte con "Accedi di nuovo" o "Sincronizza adesso"
  if(!opz.manuale&&_syLeggi().err==='accesso')return 'accesso';
  if(_syInCorso){_syAncora=true;return 'occupato';}
  _syInCorso=true;_syUltimaProva=Date.now();_syUI(true);
  var esito;
  try{esito=await _syGiro(opz);}
  catch(e){esito=e&&e.name==='TypeError'||e&&e.name==='AbortError'?'rete':'errore';if(esito==='errore')console.error('sincronizzazione:',e);}
  _syInCorso=false;
  var st=_syLeggi();
  if(st.u){
    if(esito==='ok'){st.ultimo=Date.now();delete st.err;}
    else if(esito!=='occupato'&&esito!=='cambiato')st.err=esito;
    _syScrivi(st);
  }
  _syUI();
  if(esito==='occupato'||esito==='cambiato')_syPianifica(30000);
  if(_syAncora){_syAncora=false;_syPianifica(1500);}
  return esito;
}
async function _syGiro(opz){
  // uscito dall'account (o entrato in un altro) mentre si aspettava il server, anche da un'altra finestra: ci si ferma
  // senza applicare nulla e senza riscrivere la base
  var s0=_syLeggi(),stesso=function(){var x=_syLeggi();return !!x.u&&x.u===s0.u&&x.a===s0.a;};
  for(var giro=0;giro<4;giro++){
    if(_syOccupato(opz.manuale))return 'occupato';
    var st=_syLeggi(),ver0=_dataVer;
    var r=await _syPost('leggi',{u:st.u,a:st.a,ver:typeof st.ver==='number'?st.ver:-1});
    if(!stesso())return 'uscito';
    if(r.s===401)return 'accesso';
    if(r.s===429)return 'attesa';
    if(r.s===503)return 'server';
    if(r.s!==200)return 'errore';
    var loc=_sySnap(),base=await _syBaseLeggi(),unito=loc,remoto=null,rq=0;
    if(r.j.ver!==st.ver||!base){
      if(typeof r.j.dati!=='string'){st.ver=-1;_syScrivi(st);continue;}   // serve la busta: la si richiede
      var busta=await _syDecifra(r.j.dati,st.k);
      if(!stesso())return 'uscito';
      remoto=busta.S;rq=+busta.quando||0;
      var modo=st.modo||'';
      unito=_syUnisci(base,loc,remoto,(+st.mod||0)>(+busta.quando||0),modo);
    }else{
      remoto=base;   // il server ha ancora la versione gia' unita
    }
    // nel frattempo l'utente ha salvato qualcosa: si ricomincia con i dati nuovi
    if(_dataVer!==ver0)continue;
    if(_syOccupato(opz.manuale))return 'occupato';
    if(!stesso())return 'uscito';
    var cl=_syCanon(loc),cu=_syCanon(unito);
    if(cu!==cl){
      if(!_syApplica(unito))return 'memoria';
      if(opz.manuale&&document.getElementById('mo-settings').classList.contains('open'))_syRiapriImp();
    }
    var ver=r.j.ver;
    if(cu!==_syCanon(remoto)){
      var w=await _syPost('scrivi',{u:st.u,a:st.a,base:ver,dati:await _syCifra({v:1,quando:Math.max(+st.mod||0,rq)||Date.now(),S:unito},st.k)});
      if(!stesso())return 'uscito';
      if(w.s===409){st=_syLeggi();st.ver=-1;_syScrivi(st);continue;}   // un altro dispositivo ha appena scritto: si riunisce
      if(w.s===401)return 'accesso';
      if(w.s===413)return 'grande';
      if(w.s===429)return 'attesa';
      if(w.s!==200)return w.s===503?'server':'errore';
      ver=w.j.ver;
    }
    st=_syLeggi();st.ver=ver;delete st.modo;_syScrivi(st);
    await _syBaseScrivi(unito,stesso);
    return 'ok';
  }
  return 'cambiato';
}
function _syPianifica(ms){
  if(!_syAttivo())return;
  clearTimeout(_syT);_syT=setTimeout(function(){_sySinc();},ms);
}
// dopo ogni salvataggio (da dati.js): si annota l'ora della modifica e si sincronizza poco dopo
function _syDopoSalva(){
  if(_syApplico||!_syAttivo())return;
  var st=_syLeggi();st.mod=Date.now();_syScrivi(st);
  _syPianifica(SY_ATTESA);
}
// backup ripristinato: la prossima unione non cancella nulla nel cloud e in caso di differenze vincono i dati ripristinati
function _syDopoRipristino(){
  if(!_syAttivo())return;
  try{localStorage.removeItem(SY_BASE);}catch(e){}
  var st=_syLeggi();st.modo='ripristino';st.ver=-1;_syScrivi(st);
  _syPianifica(1500);
}
function _syRiapriImp(){
  // Impostazioni aperte: i campi si riempiono di nuovo con i valori appena arrivati (Salva non rimette quelli vecchi)
  var pnl=document.querySelector('#mo-settings .set-pnl.on'),id=pnl&&pnl.id.replace(/^set-p-/,'');
  try{openSettings(id&&id!=='set-main'?id:'');}catch(e){}
}

// ── Account: crea, accedi, cambia password, esci, elimina ──
function _syNomeOk(u){return /^[a-z0-9._-]{3,32}$/.test(u);}
// parametri della password ricevuti dal server: stessi limiti del server (SYNC_GIRI_MIN/MAX, sale da 16 a 64 caratteri)
function _syKdfOk(sale,giri){
  if(typeof sale!=='string'||sale.length<16||sale.length>64||!(giri>=100000&&giri<=5000000))return false;
  try{return _unb64(sale).length>=8;}catch(e){return false;}
}
async function _syCrea(u,pw,invito){
  var sale=_b64(crypto.getRandomValues(new Uint8Array(16)));
  var ch=await _syDeriva(pw,sale,SY_GIRI),snap=_sySnap(),now=Date.now();
  var r=await _syPost('crea',{u:u,a:ch.a,sale:sale,giri:SY_GIRI,invito:invito||undefined,dati:await _syCifra({v:1,quando:now,S:snap},ch.k)});
  // il server puo' chiedere un codice di invito (facoltativo, vedi README): il campo compare solo allora
  if(r.s===403&&r.j.error==='invito'){document.getElementById('acc-inv-wrap').style.display='';return invito?'Codice di invito sbagliato':'Per creare un account serve un codice di invito: chiedilo a chi ti ha dato GymBoard';}
  if(r.s===429)return r.j.error==='troppi_account'?'Da questa rete sono stati creati troppi account: riprova domani':'Troppi tentativi: riprova tra qualche minuto';
  if(r.s===409)return 'Questo nome utente è già usato: scegline un altro';
  if(r.s===413)return 'I dati sono troppo grandi per il cloud';
  if(r.s===503)return 'Il server degli account non è ancora attivo';
  if(r.s===400&&r.j.error==='bad_user')return 'Nome utente non valido';
  if(r.s===403&&r.j.error==='pieno')return 'Il server non accetta altri account';
  if(r.s!==200)return 'Account non creato: riprova più tardi';
  if(!_syScrivi({u:u,a:ch.a,k:ch.k,ver:r.j.ver,ultimo:Date.now(),mod:now}))return 'Memoria del telefono piena: account non salvato su questo dispositivo';
  await _syBaseScrivi(snap);
  return '';
}
// accesso: chiavi ricavate, verifica sul server; poi la prima unione (chiede se su questo dispositivo ci sono gia' dati)
async function _syAccedi(u,pw){
  var r0=await _syPost('sale',{u:u});
  if(r0.s===503)return {err:'Il server degli account non è ancora attivo'};
  if(r0.s===429)return {err:'Troppi tentativi: riprova tra qualche minuto'};
  if(r0.s!==200)return {err:r0.s===400?'Nome utente non valido':'Accesso non riuscito: riprova più tardi'};
  // giri e sale solo entro i limiti del server: un server alterato non deve poter indebolire la protezione della password
  var giri=r0.j.giri==null?SY_GIRI:Math.round(+r0.j.giri);
  if(!_syKdfOk(r0.j.sale,giri))return {err:'Accesso non riuscito: riprova più tardi'};
  var ch=await _syDeriva(pw,r0.j.sale,giri);
  var r=await _syPost('leggi',{u:u,a:ch.a,ver:-1});
  if(r.s===401)return {err:'Nome utente o password sbagliati'};
  if(r.s===429)return {err:'Troppi tentativi: riprova tra qualche minuto'};
  if(r.s!==200||typeof r.j.dati!=='string')return {err:'Accesso non riuscito: riprova più tardi'};
  var busta;
  try{busta=await _syDecifra(r.j.dati,ch.k);}catch(e){return {err:'I dati dell’account non si leggono'};}
  return {ch:ch,busta:busta};
}
function _syInizia(u,ch,modo){
  var prima=_syLeggi();
  // stesso account di prima (es. password cambiata altrove): la base resta, l'unione e' completa
  if(prima.u!==u)try{localStorage.removeItem(SY_BASE);}catch(e){}
  return _syScrivi({u:u,a:ch.a,k:ch.k,ver:-1,mod:prima.u===u?prima.mod:0,modo:modo});
}

// ── Interfaccia: Impostazioni › Account e foglio mo-acc ──
function _syQuando(ts){
  var d=new Date(ts),oggi=new Date(),ieri=new Date(Date.now()-864e5);
  var hh=d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');
  if(d.toDateString()===oggi.toDateString())return 'Oggi alle '+hh;
  if(d.toDateString()===ieri.toDateString())return 'Ieri alle '+hh;
  return _bkData(ts);
}
var SY_ERRORI={rete:'Nessuna connessione: si sincronizza appena torna la rete',accesso:'La password è cambiata su un altro dispositivo: accedi di nuovo',
  attesa:'Troppi tentativi: la sincronizzazione riprende tra qualche minuto',server:'Il server degli account non risponde',memoria:'Memoria del telefono piena: dati non aggiornati',grande:'I dati sono troppo grandi per il cloud',
  errore:'Sincronizzazione non riuscita: si riprova più tardi'};
function _syUI(inCorso){
  var p=document.getElementById('set-p-account');if(!p)return;
  var st=_syLeggi(),on=!!(st.u&&st.a&&st.k);
  document.getElementById('acc-off').hidden=on;document.getElementById('acc-on').hidden=!on;
  if(!on)return;
  document.getElementById('acc-u-v').textContent=st.u;
  document.getElementById('acc-sinc-v').textContent=inCorso||_syInCorso?'In corso…':st.ultimo?_syQuando(st.ultimo):'Mai';
  var e=document.getElementById('acc-err'),m=st.err&&SY_ERRORI[st.err]||'';
  e.hidden=!m;e.textContent=m;
  document.getElementById('acc-rientra').hidden=st.err!=='accesso';
  document.getElementById('acc-sinc-btn').disabled=!!(inCorso||_syInCorso);
}
function syApri(modo){
  if(!_syOk()){askChoice('Account non disponibile','Questo browser non permette di cifrare i dati.',[{label:'OK',kind:'',fn:null}]);return;}
  _syModo=modo;
  // cambio password ed eliminazione chiedono la password di adesso (v64): chi trova il telefono sbloccato non puo' farli
  var st=_syLeggi(),cambia=modo==='password',crea=modo==='crea',elimina=modo==='elimina';
  document.getElementById('acc-title').textContent=crea?'Crea un account':cambia?'Cambia password':elimina?'Elimina account':'Accedi';
  var bOk=document.getElementById('acc-ok');bOk.textContent=crea?'Crea':cambia?'Salva':elimina?'Elimina':'Accedi';bOk.classList.toggle('rd',elimina);
  document.getElementById('acc-u-wrap').style.display=cambia||elimina?'none':'';
  document.getElementById('acc-p0-wrap').style.display=cambia?'':'none';
  document.getElementById('acc-inv-wrap').style.display='none';
  document.getElementById('acc-p2-wrap').style.display=crea||cambia?'':'none';
  document.getElementById('acc-p1-l').textContent=cambia?'Nuova password':elimina?'Password attuale':'Password';
  var u=document.getElementById('acc-u');u.value=modo==='accedi'&&st.u?st.u:'';
  document.getElementById('acc-p0').value='';document.getElementById('acc-inv').value='';
  ['acc-p1','acc-p2'].forEach(function(id){var i=document.getElementById(id);i.value='';i.autocomplete=crea||cambia?'new-password':'current-password';});
  document.getElementById('acc-hint').textContent=crea?'Nome utente: da 3 a 32 tra lettere minuscole, numeri, punto, trattino. Password: almeno '+PW_MIN+' caratteri. Non serve l’email. Nell’account vanno i dati che hai su questo telefono. La password non lascia mai il telefono e i dati partono già protetti: nemmeno chi gestisce GymBoard può leggerli. Se la dimentichi, i dati nel cloud non si possono recuperare: restano quelli sui tuoi dispositivi e nei backup.':
    cambia?'Gli altri dispositivi ti chiederanno di accedere con la nuova password. Se non ricordi quella attuale: esci e crea un account nuovo, i dati restano su questo dispositivo.':
    elimina?'I dati nel cloud vengono cancellati per sempre. Su questo dispositivo restano, e anche su quelli dove hai già sincronizzato.':'Usa il nome utente e la password scelti quando hai creato l’account.';
  _syErr('');
  // sopra le Impostazioni (o il benvenuto): chiuso, si torna dove si era
  _syPrima=[].slice.call(document.querySelectorAll('.mo.open')).map(function(m){return m.id;});
  document.querySelectorAll('.mo.open').forEach(function(m){m.classList.remove('open');});
  openMo('mo-acc');
}
var _syPrima=[];
function syChiudi(){
  document.getElementById('mo-acc').classList.remove('open');
  ['acc-p0','acc-p1','acc-p2'].forEach(function(id){document.getElementById(id).value='';});   // le password non restano nel foglio
  var ae=document.activeElement;if(ae&&ae.blur)ae.blur();_kbCheck();
  _syPrima.forEach(function(id){var el=document.getElementById(id);if(el&&id!=='mo-acc')el.classList.add('open');});
  _syPrima=[];_syUI();
}
function _syErr(t){document.getElementById('acc-err-f').textContent=t;}
function _syAttendi(si){var b=document.getElementById('acc-ok');b.disabled=si;document.getElementById('mo-acc').classList.toggle('acc-attesa',si);}
async function syConferma(){
  var btn=document.getElementById('acc-ok');if(btn.disabled)return;
  var u=document.getElementById('acc-u').value.trim().toLowerCase(),p1=document.getElementById('acc-p1').value,p2=document.getElementById('acc-p2').value;
  var modo=_syModo;
  if(modo!=='password'&&modo!=='elimina'&&!_syNomeOk(u)){_syErr(u?'Nome utente: da 3 a 32 tra lettere minuscole, numeri, punto, trattino':'Scrivi il nome utente');return;}
  var p0=document.getElementById('acc-p0').value;
  if((modo==='accedi'||modo==='elimina')&&!p1){_syErr('Scrivi la password');return;}
  if(modo==='password'&&!p0){_syErr('Scrivi la password attuale');return;}
  if(modo==='crea'||modo==='password'){
    var debole=_pwDebole(p1,modo==='crea'?u:_syLeggi().u);if(debole){_syErr(debole);return;}
    if(p1!==p2){_syErr('Le due password non coincidono');return;}
  }
  _syErr('');_syAttendi(true);
  try{
    if(modo==='crea'){
      var e=await _syCrea(u,p1,document.getElementById('acc-inv').value.trim());_syAttendi(false);
      if(e){_syErr(e);return;}
      syChiudi();ping('Account creato');_syBkSpegni();_syFineBenvenuto('crea');
    }else if(modo==='elimina'){
      var e3=await _syPwAttuale(p1)||await _syEliminaOra();_syAttendi(false);
      if(e3)_syErr(e3);
    }else if(modo==='password'){
      var e2=await _syPwAttuale(p0)||await _syCambiaPw(p1);_syAttendi(false);
      if(e2){_syErr(e2);return;}
      syChiudi();ping('Password cambiata');
    }else{
      var a=await _syAccedi(u,p1);_syAttendi(false);
      if(a.err){_syErr(a.err);return;}
      var loc=_sySnap();
      if(_syHaDati(loc)&&_syHaDati(a.busta.S)&&_syLeggi().u!==u){
        // su questo dispositivo ci sono gia' dati: foglio "Unisci i dati", una scelta per ogni tipo (unApri)
        document.getElementById('mo-acc').classList.remove('open');_syPrima=[];
        unApri(u,a,loc);
        return;
      }
      syChiudi();_syDopoAccesso(u,a,'accesso');
    }
  }catch(x){
    _syAttendi(false);
    _syErr(x&&(x.name==='TypeError'||x.name==='AbortError')?'Nessuna connessione: riprova quando c’è rete':'Operazione non riuscita: riprova');
  }
}
// modo 'scelte': unito = dati gia' uniti con le scelte del foglio "Unisci i dati". Si applicano qui e la base diventa
// quella dell'account: la prima sincronizzazione manda le differenze (anche cio' che si e' scelto di togliere).
async function _syDopoAccesso(u,a,modo,unito){
  if(modo==='scelte'){
    var prima=JSON.stringify(R);
    if(!_syApplica(unito)){ping('Memoria piena: dati non uniti','err');return;}
    if(!_syScrivi({u:u,a:a.ch.a,k:a.ch.k,ver:-1,mod:Date.now()})){
      try{_profRadice(JSON.parse(prima));save();renderAll();}catch(e){}
      ping('Memoria del telefono piena','err');return;}
    await _syBaseScrivi(a.busta.S);
  }else if(!_syInizia(u,a.ch,modo)){ping('Memoria del telefono piena','err');return;}
  _syBkSpegni();_syFineBenvenuto();
  var r=await _sySinc({manuale:true});
  ping(r==='ok'?'Accesso fatto: dati sincronizzati':'Accesso fatto',r==='ok'||r==='occupato'||r==='rete'?'':'yw');
}
// Con l'account il promemoria del backup parte spento (i dati sono gia' sul server): si riaccende da Impostazioni › Backup;
// la riga del backup in Home non compare piu' (_bkHome)
function _syBkSpegni(){
  if(S.settings&&S.settings.backupNotifica===true){S.settings.backupNotifica=false;save();}
  var c=document.getElementById('set-bk-notifica');if(c)c.checked=false;
  try{_bkAggiorna();}catch(e){}
}
// Creato o fatto l'accesso dal benvenuto: con l'accesso il benvenuto si chiude (le impostazioni sono quelle
// dell'account); creato l'account (ultima pagina), il benvenuto resta e la pagina dice "Account creato".
// Dalla schermata delle novita': si chiude.
function _syFineBenvenuto(modo){
  if(_nvAperta()){nvChiudi();try{renderAll();}catch(e){}return;}
  if(!document.body.classList.contains('bv-on'))return;
  if(modo==='crea'){try{_bvAccUI();}catch(e){}return;}
  if(S.settings){delete S.settings.benvenuto;save();}
  try{renderAll();}catch(e){}
  _bvChiudi();
}
// la password di adesso e' giusta? Le chiavi ricavate devono essere quelle di questo dispositivo ('' = giusta)
async function _syPwAttuale(pw){
  var st=_syLeggi(),r=await _syPost('sale',{u:st.u}),giri=r.j.giri==null?SY_GIRI:Math.round(+r.j.giri);
  if(r.s===429)return 'Troppi tentativi: riprova tra qualche minuto';
  if(r.s!==200||!_syKdfOk(r.j.sale,giri))return 'Operazione non riuscita: riprova più tardi';
  var ch=await _syDeriva(pw,r.j.sale,giri);
  // sbagliata, oppure cambiata su un altro dispositivo (allora il sale e' nuovo e le chiavi di qui non valgono piu')
  return ch.a===st.a?'':st.err==='accesso'?'La password è cambiata su un altro dispositivo: prima accedi di nuovo':'Password attuale sbagliata';
}
async function _syCambiaPw(pw){
  var r0=await _sySinc({manuale:true});
  if(r0!=='ok')return r0==='rete'?'Nessuna connessione: riprova quando c’è rete':'Prima va completata la sincronizzazione: riprova';
  var st=_syLeggi(),sale=_b64(crypto.getRandomValues(new Uint8Array(16)));
  var ch=await _syDeriva(pw,sale,SY_GIRI),base=await _syBaseLeggi();
  if(!base)return 'Operazione non riuscita: riprova';
  var r=await _syPost('password',{u:st.u,a:st.a,a2:ch.a,sale:sale,giri:SY_GIRI,base:st.ver,dati:await _syCifra({v:1,quando:+st.mod||Date.now(),S:base},ch.k)});
  if(r.s===409)return 'Dati appena cambiati su un altro dispositivo: riprova';
  if(r.s!==200)return 'Password non cambiata: riprova più tardi';
  st=_syLeggi();st.a=ch.a;st.k=ch.k;st.ver=r.j.ver;delete st.err;
  if(!_syScrivi(st))return 'Memoria del telefono piena';
  return '';
}
function sySincAdesso(){
  _sySinc({manuale:true}).then(function(r){if(r==='ok')ping('Sincronizzato');});
}
function syEsci(){
  askChoice('Uscire dall’account?','I dati restano su questo dispositivo e nel cloud, ma non verranno più sincronizzati da qui.',[
    {label:'Esci',kind:'destructive',fn:function(){_syTogli();ping('Uscito dall’account');setTimeout(function(){openSettings('account');},60);}},
    {label:'Annulla',kind:'cancel',fn:function(){openMo('mo-settings');}}]);
}
function _syTogli(){clearTimeout(_syT);try{localStorage.removeItem(SY_KEY);localStorage.removeItem(SY_BASE);}catch(e){}_syUI();try{_bkAggiorna();}catch(e){}}
function syElimina(){syApri('elimina');}
async function _syEliminaOra(){
  var st=_syLeggi(),r=await _syPost('elimina',{u:st.u,a:st.a});
  if(r.s===429)return 'Troppi tentativi: riprova tra qualche minuto';
  if(r.s!==200&&r.s!==401)return 'Account non eliminato: riprova più tardi';
  syChiudi();_syTogli();
  // 401: account gia' eliminato o password cambiata altrove (il server non dice quale): da qui si esce e lo si dice
  ping(r.s===200?'Account eliminato':'Account già eliminato o password cambiata altrove: questo dispositivo è uscito',r.s===200?'':'yw');
  return '';
}
// ── Primo accesso con dati gia' presenti: "Unisci i dati" ──
// Per ogni tipo (programmi, allenamenti, pesate) si sceglie: Tutti e due (di base) / Solo di qui / Solo dell'account;
// per le impostazioni: dell'account (di base) o di qui. Record: il peso piu' alto tra i dati tenuti. Nomi di esercizi e
// prese: sempre tutti. Prima di unire il foglio dice quanti ne restano e cosa si toglie (dall'account o da qui).
var UN_TIPI=[{k:'prog',t:'Programmi e schede'},{k:'sess',t:'Allenamenti'},{k:'peso',t:'Pesate'}];
var _unCtx=null;
function _unObj(x){return !!x&&typeof x==='object'&&!Array.isArray(x);}
function _unConGiorni(p){return _unObj(p)&&Array.isArray(p.scheda)&&p.scheda.length>0;}
// copia di un programma con codici nuovi (programma, giorni, esercizi): i due non si confondono
function _syCopiaProg(p,mappa){
  var c=JSON.parse(JSON.stringify(p));c.id=uid();
  (c.scheda||[]).forEach(function(g){
    if(!_unObj(g))return;var ng=uid();if(mappa)mappa.g[g.id]=ng;g.id=ng;
    (g.esercizi||[]).forEach(function(e){
      if(!_unObj(e))return;var ne=uid();if(mappa)mappa.e[e.id]=ne;e.id=ne;
      (Array.isArray(e.esercizi)?e.esercizi:[]).forEach(function(x){if(_unObj(x))x.id=uid();});
    });
  });
  return c;
}
function _unNomeLibero(nome,usati){
  var n=nome,i=2,low=function(x){return String(x||'').trim().toLowerCase();};
  if(!usati.some(function(x){return low(x)===low(n);}))return n;
  n=nome+' (questo dispositivo)';
  while(usati.some(function(x){return low(x)===low(n);}))n=nome+' (questo dispositivo '+(i++)+')';
  return n;
}
function _syUnisciScelte(l,r,sc){
  l=l||{};r=r||{};
  var lp=(l.programmi||[]).filter(_unObj),rp=(r.programmi||[]).filter(_unObj),clone=function(x){return JSON.parse(JSON.stringify(x));};
  var nuovoId={},mappa={g:{},e:{}},copiati={};
  // programmi
  var progs;
  if(sc.prog==='qui')progs=clone(lp.length?lp:rp);
  else if(sc.prog==='account')progs=clone(rp.length?rp:lp);
  else{
    progs=clone(rp);
    lp.forEach(function(p){
      var i=progs.findIndex(function(x){return x.id===p.id;});
      if(i>=0){
        if(_syCanon(progs[i])===_syCanon(p)||!_unConGiorni(p))return;
        if(!_unConGiorni(progs[i])){progs[i]=clone(p);return;}
        var c=_syCopiaProg(p,mappa);nuovoId[p.id]=c.id;copiati[p.id]=1;
        c.nome=_unNomeLibero(p.nome||'Programma',progs.map(function(x){return x.nome;}));progs.push(c);return;
      }
      if(!_unConGiorni(p)&&progs.length)return;   // programma vuoto (es. quello di partenza): non serve
      var q=clone(p);q.nome=_unNomeLibero(p.nome||'Programma',progs.map(function(x){return x.nome;}));progs.push(q);
    });
  }
  if(!progs.length)progs=[{id:uid(),nome:'Programma 1',scheda:[]}];
  // allenamenti: lo stesso (stesso codice) una volta sola, quello dell'account
  var sid=function(x){return _unObj(x)?x.id:null;},inR={};(r.sessioni||[]).forEach(function(x){var k=sid(x);if(k)inR[k]=1;});
  var sess=sc.sess==='qui'?clone(l.sessioni||[]):sc.sess==='account'?clone(r.sessioni||[]):
    _syElenco(null,clone(l.sessioni||[]),clone(r.sessioni||[]),sid,false,function(b,x,y){return y||x;});
  // allenamenti fatti qui con un programma copiato: restano della copia (giorno, esercizi, programma)
  var mg={};lp.forEach(function(p){(p.scheda||[]).forEach(function(g){if(_unObj(g))mg[g.id]=p.id;});});
  sess.forEach(function(s){
    if(!_unObj(s)||inR[s.id])return;
    var pid=s.programmaId||mg[s.schedaId];if(!pid||!copiati[pid])return;
    if(mappa.g[s.schedaId])s.schedaId=mappa.g[s.schedaId];
    (s.esercizi||[]).forEach(function(e){if(_unObj(e)&&mappa.e[e.esercizioId])e.esercizioId=mappa.e[e.esercizioId];});
    s.programmaId=nuovoId[pid];
  });
  // pesate: per giorno; lo stesso giorno in tutti e due = quella dell'account
  var pd=function(x){return _unObj(x)?x.data:null;};
  var peso=(sc.peso==='qui'?clone(l.peso||[]):sc.peso==='account'?clone(r.peso||[]):
    _syElenco(null,clone(l.peso||[]),clone(r.peso||[]),pd,false,function(b,x,y){return y||x;}))
    .sort(function(x,y){return x.data<y.data?-1:x.data>y.data?1:0;});
  // impostazioni (e il resto) dal lato scelto
  var imp=sc.imp==='qui'?l:r,o=clone(imp);
  o.programmi=progs;o.sessioni=sess;o.peso=peso;
  o.settings=clone(_unObj(imp.settings)?imp.settings:{});
  // record: il peso piu' alto tra i dati tenuti (allenamenti)
  var prL=_unObj(l.pr)?l.pr:{},prR=_unObj(r.pr)?r.pr:{},pr={};
  var fonti=sc.sess==='qui'?[prL]:sc.sess==='account'?[prR]:[prR,prL];
  fonti.forEach(function(m){Object.keys(m).forEach(function(k){var v=m[k];
    if(_unObj(v)&&+v.peso>0&&(!pr[k]||+v.peso>+pr[k].peso))pr[k]=clone(v);});});
  // un record di un esercizio copiato vale anche per la copia
  Object.keys(mappa.e).forEach(function(k){if(prL[k]&&_unObj(prL[k]))pr[mappa.e[k]]=clone(prL[k]);});
  o.pr=pr;
  var nome=function(x){return typeof x==='string'?x.trim().toLowerCase():null;};
  o.esDb=_syElenco(null,l.esDb,r.esDb,nome,false,function(b,x,y){return y||x;});
  o.presaDb=_syElenco(null,l.presaDb,r.presaDb,nome,false,function(b,x,y){return y||x;});
  // programma in uso: quello di qui (o la sua copia), se c'e'; altrimenti quello dell'account
  var att=nuovoId[l.programmaAttivoId]||l.programmaAttivoId,has=function(id){return progs.some(function(p){return p.id===id;});};
  o.programmaAttivoId=has(att)?att:has(r.programmaAttivoId)?r.programmaAttivoId:progs[0].id;
  delete o.scheda;
  // altri profili (v57): tutti e due i lati; lo stesso profilo (stesso codice) si unisce senza togliere nulla
  var pid=function(x){return _unObj(x)&&_unObj(x.dati)?x.id:null;};
  if(Array.isArray(l.profili)||Array.isArray(r.profili))
    o.profili=_syElenco(null,clone(l.profili||[]),clone(r.profili||[]),pid,false,function(b,x,y){
      return x&&y?{id:y.id,dati:_syUnisci(null,x.dati,y.dati,false,'accesso')}:(y||x);});
  _unCopie=nuovoId;
  return o;
}
var _unCopie={};   // ultima unione: programma di qui -> sua copia
// quanti di qui, quanti dell'account, quanti uguali (stesso codice; programmi: anche uguali dentro)
function _unConta(l,r){
  var ids=function(a,f){var m={};(Array.isArray(a)?a:[]).forEach(function(x){var k=f(x);if(k)m[k]=x;});return m;};
  var c=function(a,b,f,uguale){var ma=ids(a,f),mb=ids(b,f),n=0;Object.keys(ma).forEach(function(k){if(mb[k]&&(!uguale||_syCanon(ma[k])===_syCanon(mb[k])))n++;});return {qui:Object.keys(ma).length,acc:Object.keys(mb).length,uguali:n};};
  var pid=function(x){return _unConGiorni(x)?x.id:null;};
  return {prog:c(l.programmi,r.programmi,pid,true),sess:c(l.sessioni,r.sessioni,function(x){return _unObj(x)?x.id:null;}),
    peso:c(l.peso,r.peso,function(x){return _unObj(x)?x.data:null;}),imp:_syCanon(_unImp(l.settings))!==_syCanon(_unImp(r.settings))};
}
function _unImp(st){var o=_unObj(st)?JSON.parse(JSON.stringify(st)):{};SY_LOCALI.forEach(function(k){delete o[k];});return o;}
// cosa si toglie: dall'account (anche dagli altri dispositivi) e da questo dispositivo
function _unTolti(l,r,o){
  var conta=function(a,b,f){var m={};(Array.isArray(b)?b:[]).forEach(function(x){var k=f(x);if(k)m[k]=1;});
    return (Array.isArray(a)?a:[]).filter(function(x){var k=f(x);return k&&!m[k];}).length;};
  var sid=function(x){return _unObj(x)?x.id:null;},pd=function(x){return _unObj(x)?x.data:null;};
  // programmi: si conta solo un programma con giorni che sparisce (uno tenuto come copia resta)
  var resta=function(p){return o.programmi.some(function(q){return q.id===p.id||q.id===_unCopie[p.id];});};
  var pt=function(a){return (a||[]).filter(function(p){return _unConGiorni(p)&&!resta(p);}).length;};
  return {acc:{prog:pt(r.programmi),sess:conta(r.sessioni,o.sessioni,sid),peso:conta(r.peso,o.peso,pd)},
    qui:{prog:pt(l.programmi),sess:conta(l.sessioni,o.sessioni,sid),peso:conta(l.peso,o.peso,pd)}};
}
function _unN(n,uno,tanti){return n+' '+(n===1?uno:tanti);}
function _unElenco(t){
  var p=[];if(t.prog)p.push(_unN(t.prog,'programma','programmi'));if(t.sess)p.push(_unN(t.sess,'allenamento','allenamenti'));
  if(t.peso)p.push(_unN(t.peso,'pesata','pesate'));
  return p.length>1?p.slice(0,-1).join(', ')+' e '+p[p.length-1]:p[0]||'';
}
function unApri(u,a,loc){
  _unCtx={u:u,a:a,l:loc,r:a.busta.S};
  ['acc-p1','acc-p2'].forEach(function(id){var i=document.getElementById(id);if(i)i.value='';});   // la password non resta nel foglio
  var c=_unConta(loc,a.busta.S),h='';
  UN_TIPI.forEach(function(x){
    var n=c[x.k];if(!n.qui&&!n.acc)return;
    var sub='Qui '+n.qui+' · Account '+n.acc+(n.uguali?' · '+n.uguali+(n.uguali===1?' uguale':' uguali'):'');
    var scelta=n.qui&&n.acc&&!(n.uguali===n.qui&&n.uguali===n.acc);
    h+='<label class="cell cell-in un-r"><span class="cell-l"><span class="cell-t">'+x.t+'</span><span class="cell-s">'+sub+'</span></span>'+
      (scelta?'<span class="cell-selw"><select class="cell-sel" id="un-'+x.k+'" onchange="_unAggiorna()" aria-label="'+x.t+': cosa tenere">'+
        '<option value="entrambi">Tutti e due</option><option value="qui">Solo di qui</option><option value="account">Solo dell’account</option></select></span>':
        '<span class="cell-v">Si tengono tutti</span>')+'</label>';
  });
  // altri profili (v57): si tengono tutti (le righe sopra sono del profilo principale)
  var np=function(x){return Array.isArray(x&&x.profili)?x.profili.length:0;},pq=np(loc),pa=np(a.busta.S);
  if(pq||pa)h+='<div class="cell cell-in un-r"><span class="cell-l"><span class="cell-t">Altri profili</span><span class="cell-s">Qui '+pq+' · Account '+pa+
    '</span></span><span class="cell-v">Si tengono tutti</span></div>';
  if(c.imp)h+='<label class="cell cell-in un-r"><span class="cell-l"><span class="cell-t">Impostazioni</span><span class="cell-s">Non si possono unire: scegli quali tenere</span></span>'+
    '<span class="cell-selw"><select class="cell-sel" id="un-imp" onchange="_unAggiorna()" aria-label="Impostazioni: quali tenere">'+
    '<option value="account">Dell’account</option><option value="qui">Di qui</option></select></span></label>';
  document.getElementById('un-righe').innerHTML=h;
  _unAggiorna();
  openMo('mo-unisci');
}
function _unScelte(){
  var v=function(id,d){var e=document.getElementById(id);return e?e.value:d;};
  return {prog:v('un-prog','entrambi'),sess:v('un-sess','entrambi'),peso:v('un-peso','entrambi'),imp:v('un-imp','account')};
}
function _unAggiorna(){
  if(!_unCtx)return;
  var o=_syUnisciScelte(_unCtx.l,_unCtx.r,_unScelte()),t=_unTolti(_unCtx.l,_unCtx.r,o);
  var nP=o.programmi.filter(_unConGiorni).length,sc=_unScelte();
  // stesso giorno con due pesate diverse: vale quella dell'account (con "Tutti e due")
  var pr={};(_unCtx.r.peso||[]).forEach(function(x){if(_unObj(x))pr[x.data]=+x.kg;});
  var nD=sc.peso!=='entrambi'?0:(_unCtx.l.peso||[]).filter(function(x){return _unObj(x)&&x.data in pr&&pr[x.data]!==+x.kg;}).length;
  document.getElementById('un-dopo').textContent='Dopo l’unione: '+_unN(nP,'programma','programmi')+', '+_unN(o.sessioni.length,'allenamento','allenamenti')+' e '+
    _unN(o.peso.length,'pesata','pesate')+'. Lo stesso allenamento non si raddoppia mai. Record: per ogni esercizio vale il peso più alto.'+
    (nD?(nD===1?' Un giorno ha due pesate diverse: vale quella dell’account.':' '+nD+' giorni hanno due pesate diverse: vale quella dell’account.'):'');
  var w=[],ea=_unElenco(t.acc),eq=_unElenco(t.qui);
  if(ea)w.push('Da togliere dall’account: '+ea+' (anche dagli altri tuoi dispositivi).');
  if(eq)w.push('Da togliere da questo dispositivo: '+eq+'.');
  var el=document.getElementById('un-tolti');el.hidden=!w.length;el.textContent=w.join(' ');
  _unCtx.o=o;_unCtx.tolti=w.join(' ');
}
function unAnnulla(){_unCtx=null;closeMo();ping('Accesso annullato: nulla è cambiato');}
function unConferma(){
  if(!_unCtx)return;
  // dati di questo dispositivo cambiati mentre il foglio era aperto (es. un'altra finestra): si ricalcola tutto e si
  // fa ricontrollare, altrimenti l'unione userebbe la fotografia vecchia e toglierebbe le cose nuove
  var ora=_sySnap();
  if(_syCanon(ora)!==_syCanon(_unCtx.l)){
    var sc=_unScelte();unApri(_unCtx.u,_unCtx.a,ora);
    Object.keys(sc).forEach(function(k){var e=document.getElementById('un-'+k);if(e&&[].some.call(e.options,function(o){return o.value===sc[k];}))e.value=sc[k];});
    _unAggiorna();ping('I dati di questo dispositivo sono cambiati: controlla di nuovo e conferma','yw');return;
  }
  var c=_unCtx;_unAggiorna();
  var vai=function(){_unCtx=null;closeMo();_syDopoAccesso(c.u,c.a,'scelte',c.o);};
  if(!c.tolti)return vai();
  askChoice('Togliere questi dati?',c.tolti+' Se vuoi tenerne una copia, prima salva un backup da Impostazioni › Backup.',[
    {label:'Togli e unisci',kind:'destructive',fn:function(){_unCtx=c;vai();}},
    {label:'Annulla',kind:'cancel',fn:function(){_unCtx=c;openMo('mo-unisci');}}]);
}
// ── Novita' (v57: profili e livelli): una volta, a chi usava gia' GymBoard (non ai nuovi: c'e' il benvenuto) ──
// Si mostra all'apertura se non e' gia' stata vista su questo dispositivo ('gymboard-novita' < NV_VER), senza un
// allenamento da riprendere (allora alla prossima apertura) e non aperta dalla notifica del backup.
// "Continua" chiude; "Crea un profilo" chiude e apre il foglio del nuovo profilo. Vista = non torna.
// (v45-v56: la stessa schermata presentava l'account facoltativo.) Per una novita' futura: nuovo testo e NV_VER piu' alto.
var NV_KEY='gymboard-novita',NV_VER=57;
function _nvVista(){try{localStorage.setItem(NV_KEY,String(NV_VER));}catch(e){}}
function nvMostra(){
  var el=document.getElementById('novita');if(!el)return;
  var v=0;try{v=+localStorage.getItem(NV_KEY)||0;}catch(e){return;}
  if(v>=NV_VER)return;
  if(S.settings&&S.settings.benvenuto===true){_nvVista();return;}
  try{if(localStorage.getItem('gymboard-active'))return;}catch(e){return;}
  if(location.hash==='#backup')return;
  if(_psAperta())return;   // prima si sceglie chi si allena: la volta dopo
  el.hidden=false;document.body.classList.add('bv-on');
  requestAnimationFrame(function(){el.classList.add('on');var t=document.getElementById('nv-t');if(t)t.focus({preventScroll:true});});
}
function _nvAperta(){var el=document.getElementById('novita');return !!el&&!el.hidden;}
function nvChiudi(){
  _nvVista();
  var el=document.getElementById('novita');if(!el||el.hidden)return;
  el.classList.remove('on');document.body.classList.remove('bv-on');
  setTimeout(function(){el.hidden=true;},300);
  _syPianifica(800);
}
// ── Avvio: sincronizza all'apertura, al ritorno nell'app, al ritorno della rete e ogni 5 minuti con l'app aperta ──
function _syInit(){
  if(_syAttivo())_syPianifica(2500);
  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='visible'&&Date.now()-_syUltimaProva>60000)_syPianifica(800);
  });
  window.addEventListener('online',function(){_syPianifica(1500);});
  setInterval(function(){if(document.visibilityState==='visible'&&Date.now()-_syUltimaProva>=SY_OGNI-1000)_syPianifica(100);},60000);
  // un'altra finestra ha cambiato l'account (accesso, uscita)
  window.addEventListener('storage',function(e){if(e.key===SY_KEY)_syUI();});
}
