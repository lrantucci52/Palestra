// GymBoard — Notifiche di fine recupero e dei conti alla rovescia: GymBoard (Web Push) oppure app ntfy; scelta, attivazione e prova
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// NOTIFICA FINE RECUPERO (ntfy) — suona anche a telefono bloccato
// ══════════════════════════════════════════
// iPhone congela le app web a schermo bloccato: il timer interno non puo' suonare.
// Quando parte un recupero, GymBoard chiede al servizio gratuito ntfy.sh di inviare
// una notifica con suono all'app ntfy sul telefono alla fine del recupero.
// Se il timer viene messo in pausa, saltato o cambiato, la notifica viene resa silenziosa o riprogrammata.
var NTFY_SERVER='https://ntfy.sh';
// Come funziona (iPhone congela le app web appena vanno in background, quindi ogni richiesta
// deve partire mentre GymBoard e' aperta):
// - quando parte un recupero si programma subito su ntfy un avviso con suono per l'ora di fine;
// - se il recupero cambia (+15, -15, nuovo recupero) l'avviso viene SOSTITUITO (stesso identificativo
//   fisso): la sostituzione non lascia tracce;
// - non si cancella mai (le cancellazioni restano salvate su ntfy e l'app iPhone le mostra come notifiche
//   in piu'): quando l'avviso non serve piu' (pausa, skip, fine allenamento, fine recupero con l'app
//   aperta) lo si sostituisce con una versione silenziosa (priorita' 1: niente suono ne' banner);
// - l'avviso con suono ha priorita' 5 (massima): suona anche a telefono bloccato e con Full Immersion;
// - se una richiesta non arriva (connessione assente) la si ripete da sola: appena torna la rete,
//   ogni 10 s, e comunque quando si blocca il telefono o si cambia app.
var NTFY_SID='gymboard-timer';
// ntfy.sh invia gli avvisi programmati a scatti di 10 s (misurato: arrivano da 1 a 9 s dopo l'ora chiesta):
// chiedendolo 5 s prima arriva tra 5 s prima e 5 s dopo la fine del recupero.
var NTFY_EARLY=5;
// con l'app aperta l'avviso diventa silenzioso prima che ntfy possa inviarlo (al piu' 5 s prima della fine)
var NTFY_QUIET_MS=8000;
var _ntfy={pending:false,quiet:false,end:0,at:0,topic:'',cosa:'Recupero',sub:null,lastEnd:0,lastQuiet:false,
  gen:0,req:null,failed:false,failedAt:0,warned:0};
var _ntfyQ=Promise.resolve();
 // richieste in fila, nell'ordine in cui partono
function _ntfyTopic(){return ((S.settings&&S.settings.ntfyTopic)||'').trim();}
// ── Notifiche di GymBoard (Web Push) ──
// Il server (cartella server/, Cloudflare) riceve l'ora di fine recupero e manda la notifica all'iPhone in quel
// momento, tramite Apple. Le funzioni _ntfy* qui sotto gestiscono entrambi i canali con la stessa logica:
// programmare all'inizio del recupero, spostare con +15/-15, annullare con pausa/salta/app aperta.
var PUSH_SERVER='https://gymboard-push.lrantucci52.workers.dev';
var PUSH_KEY='BJjdeDd81MYKG922zMgoKz_qWwqN03Tpk_aM_64Uus_drbwNSu0HMGbl0D4FgbRaicKFsrny133TWvL4TFKVysg'; // chiave pubblica del server
var PUSH_QUIET_MS=3000; // con l'app aperta: annullata negli ultimi 3 s (il server consegna all'ora esatta)
// Chi manda l'avviso: di base GymBoard (v65). ntfy solo se scelto e usato davvero: c'e' il suo canale, oppure le notifiche di
// GymBoard sono attive ma si e' passati a ntfy (senza canale = nessun avviso, voluto)
function _notifMode(){
  var s=S.settings||{};
  if(s.notifMode==='gymboard')return 'gymboard';
  return _ntfyTopic()||(s.notifMode==='ntfy'&&_pushSub())?'ntfy':'gymboard';
}
// Iscrizione alle notifiche di QUESTO iPhone (non va nei backup: vale solo per il telefono che l'ha creata)
function _pushSub(){
  try{var s=JSON.parse(localStorage.getItem('gymboard-push')||'null');return (s&&s.endpoint&&s.keys&&s.keys.p256dh&&s.keys.auth)?s:null;}catch(e){return null;}
}
// Destinatario dell'avviso di fine recupero: 'push:<iPhone>' oppure 'ntfy:<canale>' ('' = nessuno).
// Se e' scelta GymBoard ma su questo iPhone non e' attiva, si usa ntfy (se c'e' un canale) come riserva.
function _notifTarget(){
  if(_notifMode()==='gymboard'){var sb=_pushSub();if(sb)return 'push:'+sb.endpoint;}
  var t=_ntfyTopic();return t?'ntfy:'+t:'';
}
// Richiesta a ntfy con nuovi tentativi: ntfy.sh risponde 429 se arrivano troppe richieste dallo stesso
// indirizzo, e in palestra la connessione puo' cadere per un attimo. Risponde true se e' arrivata.
// stale(): vero se nel frattempo e' partita una richiesta piu' recente; allora questa non serve piu'
// e smette subito (anche i tentativi), senza tenere in coda quella nuova.
var _NTFY_STALE={stale:true};
function _ntfyReq(url,opts,stale){
  var tries=0;
  var once=function(){
    if(stale&&stale())throw _NTFY_STALE;
    tries++;
    return fetch(url,Object.assign({keepalive:true},opts||{})).then(function(r){
      if(r.ok)return r;
      if((r.status===429||r.status>=500)&&tries<4)return new Promise(function(res){setTimeout(res,2500*tries);}).then(once);
      throw new Error('HTTP '+r.status);
    },function(e){
      if(tries<4)return new Promise(function(res){setTimeout(res,2500*tries);}).then(once);
      throw e;
    });
  };
  _ntfyQ=_ntfyQ.then(once).then(function(){return true;},function(e){if(e!==_NTFY_STALE)console.warn('ntfy:',e);return false;});
  return _ntfyQ;
}
// Pubblica (o sostituisce) l'avviso programmato. target: 'ntfy:<canale>' o 'push:<iPhone>' (vedi _notifTarget).
// ntfy accetta ritardi di almeno 10 secondi; il server di GymBoard consegna all'ora esatta.
// Conta solo l'esito dell'ultima richiesta: se non arriva, _ntfyRetry la ripete.
// kind: 'loud' (avviso con suono), 'quiet' (reso silenzioso / annullato), 'stop' (recupero fermato)
function _ntfyPublish(target,atSec,prio,msg,kind){
  var push=target.indexOf('push:')===0,name=target.slice(5),nowS=Math.ceil(Date.now()/1000);
  var at=push?Math.max(atSec,Date.now()/1000):Math.max(atSec,nowS+10);
  var gen=++_ntfy.gen;
  _ntfy.req={topic:target,at:atSec,prio:prio,msg:msg,kind:kind};_ntfy.failed=false;
  var url,opts;
  if(push){
    // text/plain: richiesta "semplice" (niente controllo preliminare), parte subito anche mentre l'app va in background
    url=PUSH_SERVER+(kind==='loud'?'/schedule':'/cancel');
    opts={method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body:JSON.stringify(kind==='loud'?{sub:_ntfy.sub,at:Math.round(at*1000),title:'GymBoard',body:msg}:{sub:_ntfy.sub})};
  } else {
    url=NTFY_SERVER+'/'+encodeURIComponent(name)+'/'+NTFY_SID+'?delay='+at+'&title='+encodeURIComponent('GymBoard')+'&priority='+prio;
    opts={method:'POST',body:msg};
  }
  _ntfyReq(url,opts,function(){return gen!==_ntfy.gen;}).then(function(ok){
    if(gen!==_ntfy.gen)return; // gia' sostituita da una richiesta piu' recente
    if(ok){
      if(prio===5&&_ntfy.warned&&_ntfy.warned===_ntfy.end){_ntfy.warned=0;ping('Notifica di fine '+_ntfy.cosa.toLowerCase()+' programmata','ok');}
      return;
    }
    _ntfy.failed=true;_ntfy.failedAt=Date.now();
    if(prio===5&&_ntfy.warned!==_ntfy.end){_ntfy.warned=_ntfy.end;ping('Notifica di fine '+_ntfy.cosa.toLowerCase()+' non programmata: riprovo appena torna la connessione','err');}
  });
  return at;
}
// Ripete l'ultima richiesta non arrivata, solo se serve ancora:
// avviso con suono o silenziamento finche' il recupero non e' finito; "recupero fermato" per 3 minuti.
function _ntfyRetry(){
  if(!_ntfy.failed||!_ntfy.req)return;
  var q=_ntfy.req,live=_ntfy.pending&&_ntfy.end>Date.now();
  if(q.kind==='stop'?Date.now()-_ntfy.failedAt>180000:!live){_ntfy.failed=false;return;}
  _ntfyPublish(q.topic,q.at,q.prio,q.msg,q.kind);
}
// Testo con il nome dell'esercizio per la notifica di GymBoard: resta sul telefono, lo legge sw.js quando arriva l'avviso
// ('gb-avviso' e non 'gymboard-...': quelle cache le cancella l'aggiornamento)
// (due = secondo avviso, quello del secondo lato di uno stretching)
function _avvisoTesto(at,testo,due){
  if(!window.caches)return;
  var k=due?'./avviso2':'./avviso';
  caches.open('gb-avviso').then(function(c){return testo?c.put(k,new Response(JSON.stringify({at:at,testo:testo}))):c.delete(k);}).catch(function(){});
}
// Cosa sta scorrendo e quando finisce: il recupero, oppure (v65) il conto alla rovescia di un esercizio a tempo o di uno
// stretching; se ce n'e' piu' d'uno, quello che finisce prima. msg = testo generico, l'unico che va al server (sw.js lo
// riconosce: e' scritto uguale li'), mio = con il nome dell'esercizio; dopo = fine del secondo lato
function _avvisoOra(now){
  if(!_sess)return null;
  var a=null,t=_tempo,n;
  if(_restRunning&&_restEndTime>now){
    n=_activeExTimerKey!==null&&_sess.esercizi[_activeExTimerKey]?_sess.esercizi[_activeExTimerKey].nome:'';
    a={cosa:'Recupero',end:_restEndTime,msg:'Recupero finito. Tocca alla prossima serie.',mio:n?'Recupero finito. Prossima serie: '+n+'.':''};
  }
  if(t&&t.end>now&&(!a||t.end<a.end)){
    n=_tempoNome(t);
    var fine={msg:'Tempo finito.',mio:n?'Tempo finito: '+n+'.':''};
    a=t.st&&t.lato<t.lati?{cosa:'Tempo',end:t.end,msg:'Cambia lato.',mio:n?'Cambia lato: '+n+'.':'',dopo:t.end+t.tot*1000,poi:fine}:
      Object.assign({cosa:'Tempo',end:t.end},fine);
  }
  return a;
}
function _ntfySchedule(a){
  var endMs=a.end,topic=_notifTarget();if(!topic)return;
  if(_ntfy.pending&&_ntfy.topic!==topic)_ntfyCancel(); // canale cambiato: l'avviso sul vecchio non deve suonare
  var push=topic.indexOf('push:')===0;
  if(push)_ntfy.sub=_pushSub(); // annullamenti e nuovi tentativi usano la stessa iscrizione
  var msg=a.msg,mio=a.mio;_ntfy.cosa=a.cosa;
  // server di GymBoard: riceve solo il testo generico, il nome dell'esercizio resta sul telefono (lo aggiunge sw.js);
  // ntfy non ha una parte sul telefono che lo aggiunga: il nome sta nel messaggio (detto nella Guida)
  if(push)_avvisoTesto(Math.round(endMs),mio);else msg=mio||msg;
  // GymBoard: ora esatta (al millesimo); ntfy: secondi interi, 5 s prima (invia a scatti di 10 s)
  _ntfy.at=_ntfyPublish(topic,push?endMs/1000:Math.ceil(endMs/1000)-NTFY_EARLY,5,msg,'loud');
  _ntfy.pending=true;_ntfy.quiet=false;_ntfy.end=endMs;_ntfy.topic=topic;_ntfy.lastEnd=endMs;_ntfy.lastQuiet=false;
}
// l'app e' aperta a fine recupero: suona il bip interno, l'avviso arriva silenzioso
function _ntfyQuiet(){
  if(!_ntfy.pending||_ntfy.quiet)return;
  _ntfyPublish(_ntfy.topic,_ntfy.at,1,_ntfy.cosa+' finito.','quiet');
  _ntfy.quiet=true;_ntfy.lastQuiet=true;
}
// Il recupero e' finito da solo: l'avviso programmato e' quello giusto e non va annullato
// (il contatore arriva a 0 fino a mezzo secondo prima dell'ora esatta, per l'arrotondamento)
function _ntfyEnded(){_ntfy.pending=false;_ntfy.quiet=false;}
// il recupero si e' fermato (pausa, skip, fine allenamento): l'avviso non deve suonare
function _ntfyCancel(){
  _ntfyDopo('',null);
  if(!_ntfy.pending)return;
  if(!_ntfy.quiet)_ntfyPublish(_ntfy.topic,0,1,_ntfy.cosa+' interrotto.','stop');
  _ntfy.pending=false;_ntfy.quiet=false;_ntfy.end=0;_ntfy.lastEnd=0;
}
// Stretching per lato: la fine del secondo lato e' un secondo avviso, programmato insieme al primo (a telefono bloccato
// l'app e' ferma e non potrebbe farlo dopo). Il server tiene una notifica per tipo: questa usa quello della prova.
// Solo con le notifiche di GymBoard; con ntfy arriva "Cambia lato".
var _ntfy2={end:0,sub:null,arriva:0};   // arriva = ora di fine confermata dal server
function _ntfyDopo(topic,a){
  var now=Date.now(),end=a&&a.dopo&&topic.indexOf('push:')===0?a.dopo:0;
  if(_ntfy2.end&&_ntfy2.end<=now)_ntfy2.end=0;   // ora passata: consegnato
  if(Math.abs(end-_ntfy2.end)<1500)return;
  var sub=end?_pushSub():_ntfy2.sub,corpo=end?{sub:sub,slot:'test',at:Math.round(end),title:'GymBoard',body:a.poi.msg}:{sub:sub,slot:'test'};
  _ntfy2={end:end,sub:sub,arriva:0};
  if(end)_avvisoTesto(Math.round(end),a.poi.mio,true);
  _ntfyReq(PUSH_SERVER+(end?'/schedule':'/cancel'),{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(corpo)},
    function(){return _ntfy2.end!==end;}).then(function(ok){if(ok&&end&&_ntfy2.sub===sub)_ntfy2.arriva=end;});
}
function _ntfySync(){
  try{
    var now=Date.now();
    if(_ntfy.pending&&_ntfy.end<=now){_ntfy.pending=false;_ntfy.quiet=false;} // ora di fine passata: consegnato
    // richiesta non arrivata: si ripete ogni 10 s, e subito se l'app sta andando in background
    if(_ntfy.failed&&(document.visibilityState!=='visible'||now-_ntfy.failedAt>=10000))_ntfyRetry();
    var topic=_notifTarget(),a=topic?_avvisoOra(now):null;
    _ntfyDopo(topic,a);
    if(!a){if(_ntfy.pending)_ntfyCancel();return;}
    var end=a.end;
    var same=_ntfy.pending&&Math.abs(_ntfy.end-end)<1500&&_ntfy.topic===topic;
    var visible=document.visibilityState==='visible';
    // ultimi secondi con l'app aperta: basta il bip; l'avviso in attesa (anche se per un'ora diversa) diventa silenzioso
    var quietMs=topic.indexOf('push:')===0?PUSH_QUIET_MS:NTFY_QUIET_MS;
    if(visible&&end-now<=quietMs){if(_ntfy.pending)_ntfyQuiet();return;}
    if(!same||_ntfy.quiet)_ntfySchedule(a); // nuovo recupero, tempo cambiato, o app chiusa dopo il silenziamento
  }catch(e){console.warn('ntfy sync:',e);}
}
// Bip di fine recupero (o, con fine, del conto alla rovescia finito a quell'ora): non suona se per quell'ora e' in arrivo
// la notifica con suono (suona invece se quella notifica non e' riuscita a partire)
function _timerEndBeep(fine){
  var t=fine||_restEndTime,notifOk=!(_ntfy.failed&&_ntfy.req&&_ntfy.req.kind==='loud');
  if(_notifTarget()&&t&&_ntfy.lastEnd&&Math.abs(_ntfy.lastEnd-t)<1500&&!_ntfy.lastQuiet&&notifOk)return;
  if(t&&_ntfy2.arriva&&Math.abs(_ntfy2.arriva-t)<1500)return;
  playBeep();
}
function ntfyGenTopic(){
  var inp=document.getElementById('set-ntfy-topic');if(!inp)return;
  var a=new Uint8Array(9);crypto.getRandomValues(a);
  inp.value='gymboard-'+Array.from(a,function(b){return (b%36).toString(36);}).join('');
}
// Copia il nome del canale, da incollare nell'app ntfy
function ntfyCopia(){
  var inp=document.getElementById('set-ntfy-topic');
  var t=((inp&&inp.value)||'').trim();
  if(!t)return ping('Prima premi Genera per creare il canale','err');
  var ok=function(){ping('Canale copiato: incollalo nell\u2019app ntfy','ok');};
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,function(){inp.select();ping('Tieni premuto sul nome e scegli Copia','err');});}
  else{inp.select();ping('Tieni premuto sul nome e scegli Copia','err');}
}
function ntfyTest(){
  var inp=document.getElementById('set-ntfy-topic');
  var topic=((inp&&inp.value)||'').trim();
  if(!topic)return ping('Inserisci prima il canale','err');
  fetch(NTFY_SERVER+'/'+encodeURIComponent(topic)+'?title='+encodeURIComponent('GymBoard')+'&priority=5',
    {method:'POST',body:'Notifica di prova ricevuta: il recupero suoner\u00e0 anche a telefono bloccato.'})
    .then(function(r){ping(r.ok?'Prova inviata: controlla l’app ntfy':'Errore ntfy ('+r.status+')',r.ok?'ok':'err');})
    .catch(function(){ping('Impossibile contattare ntfy.sh (sei online?)','err');});
}
// ── Notifiche di fine recupero: GymBoard (Web Push) oppure app ntfy ──
// La scelta vale con Salva; l'attivazione (permesso dell'iPhone) avviene subito, al tocco.
function setNotifOpt(mode){
  mode=mode==='gymboard'?'gymboard':'ntfy';
  var h=document.getElementById('set-notif-mode');if(h)h.value=mode;
  document.querySelectorAll('[data-notif-opt]').forEach(function(b){var on=b.dataset.notifOpt===mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
  var g=document.getElementById('notif-gymboard'),n=document.getElementById('notif-ntfy');
  if(g)g.style.display=mode==='gymboard'?'':'none';
  if(n)n.style.display=mode==='ntfy'?'':'none';
  _renderPushState();
}
// Su iPhone le notifiche delle app web esistono solo nell'app aperta dall'icona della schermata Home (iOS 16.4+)
function _pushSupported(){
  return location.protocol==='https:'&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
}
function _pushActive(){return !!_pushSub()&&_pushSupported()&&Notification.permission==='granted';}
function _renderPushState(){
  var st=document.getElementById('push-state'),en=document.getElementById('push-enable'),te=document.getElementById('push-test');
  if(!st)return;
  var msg,active=false;
  if(!_pushSupported())msg='Disponibili solo aprendo GymBoard dall\u2019icona nella schermata Home (iPhone con iOS 16.4 o successivo).';
  else if(Notification.permission==='denied')msg='Notifiche bloccate: riattivale in Impostazioni dell\u2019iPhone \u203A Notifiche \u203A GymBoard.';
  else if(_pushActive()){msg='Attive su questo iPhone.';active=true;}
  else msg='Non ancora attive su questo iPhone.';
  st.textContent=msg;st.classList.toggle('ok',active);
  if(en)en.style.display=active||!_pushSupported()?'none':'';
  if(te)te.style.display=active?'':'none';
}
function _b64uBytes(s){
  s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';
  var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;
}
function _pushSave(sub){
  try{localStorage.setItem('gymboard-push',JSON.stringify(sub));}catch(e){}
}
function pushEnable(){
  if(!_pushSupported())return ping('Apri GymBoard dall\u2019icona nella schermata Home per attivare le notifiche','err');
  var key=_b64uBytes(PUSH_KEY);
  // il permesso va chiesto subito, dentro il tocco (iPhone lo richiede)
  Notification.requestPermission().then(function(p){
    if(p!=='granted')throw new Error('denied');
    return navigator.serviceWorker.ready;
  }).then(function(reg){
    return reg.pushManager.getSubscription().then(function(old){
      // un'iscrizione fatta con un'altra chiave del server va rifatta
      var k=old&&old.options&&old.options.applicationServerKey;
      var same=!!k&&new Uint8Array(k).join()===key.join();
      if(old&&same)return old;
      return (old?old.unsubscribe():Promise.resolve()).then(function(){
        return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      });
    });
  }).then(function(sub){
    _pushSave(sub.toJSON());_renderPushState();_bkUI();_bkPush();
    ping('Notifiche di GymBoard attive','ok');
  }).catch(function(e){
    _renderPushState();
    ping(e&&e.message==='denied'?'Permesso non dato: puoi darlo in Impostazioni dell\u2019iPhone \u203A Notifiche \u203A GymBoard':'Attivazione non riuscita: '+((e&&e.message)||e),'err');
  });
}
// Prova: si sceglie con la rotella dei secondi dopo quanto arriva (di base 10 s, il tempo di bloccare il telefono);
// poi si controlla l'esito presso il server
function pushTest(btn){
  if(!_pushSub())return ping('Attiva prima le notifiche','err');
  msApri(btn);
}
function pushTestInvia(){
  var sub=_pushSub();if(!sub)return ping('Attiva prima le notifiche','err');
  var sec=Math.max(0,Math.min(59,minSecVal('push-test')));
  fetch(PUSH_SERVER+'/schedule',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
    body:JSON.stringify({sub:sub,slot:'test',at:Date.now()+sec*1000,title:'GymBoard',body:'Notifica di prova: a fine recupero suoner\u00e0 cos\u00ec, anche a telefono bloccato.'})})
    .then(function(r){
      if(!r.ok)throw new Error('HTTP '+r.status);
      ping(sec?'Arriva tra '+fmtDur(sec)+': blocca pure il telefono':'Notifica inviata','ok');
      setTimeout(function(){_pushCheckTest(sub);},sec*1000+6000);
    })
    .catch(function(){ping('Server delle notifiche non raggiungibile (sei online?)','err');});
}
function _pushCheckTest(sub){
  fetch(PUSH_SERVER+'/status',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({sub:sub,slot:'test'})})
    .then(function(r){return r.json();})
    .then(function(d){
      var l=d&&d.last;if(!l||(l.status>=200&&l.status<300))return;
      if(l.status===404||l.status===410){try{localStorage.removeItem('gymboard-push');}catch(e){}_renderPushState();
        return ping('Iscrizione alle notifiche scaduta: tocca di nuovo “Attiva notifiche”','err');}
      ping('La prova non \u00e8 stata consegnata ('+(l.status||'nessuna risposta')+(l.reason?': '+l.reason.slice(0,80):'')+')','err');
    }).catch(function(){});
}
// All'apertura: l'iscrizione puo' essere cambiata o revocata dall'iPhone, si riallinea la copia salvata
function _pushRefresh(){
  if(!_pushSupported()||!_pushSub())return;
  navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription();}).then(function(s){
    if(s)_pushSave(s.toJSON());
    else{try{localStorage.removeItem('gymboard-push');}catch(e){}}
  }).catch(function(){});
}
