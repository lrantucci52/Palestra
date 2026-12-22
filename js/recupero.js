// GymBoard — Recupero: barra e timer degli esercizi, notifiche (GymBoard o ntfy), schermo intero, suono, schermo acceso
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// BARRA DEL RECUPERO
// ══════════════════════════════════════════
// Ferma: una riga sola ("Recupero", il tempo che partira' davvero dopo la prossima serie, "Avvia"); toccando il tempo
// compaiono i tempi veloci (o, con "Minuti e secondi", le rotelle). In corso o in pausa: tempo grande, −15, Pausa/Riprendi,
// +15, poi tempi veloci, salta e schermo intero; sotto i 360 px una riga sola, e gli altri comandi toccando il tempo.
var _restFinito=false;   // l'ultimo recupero e' finito da solo: la barra ferma dice "Recupero finito" (fino al prossimo)
var _restAperta=false;   // tempi veloci aperti nella barra (ferma, o in corso sotto i 360 px)
var _restBase=0;         // durata scelta del recupero in corso (all'avvio o con i tempi veloci; +15/−15 non la cambiano)
var REST_PRESET=[30,45,60,90,120,180];
function _restState(){
  if(_restSec<=0)return 'idle';   // finito o saltato: la barra torna ferma, pronta per il prossimo
  if(_restRunning)return 'running';
  // fermo a meta': recupero dell'esercizio in pausa, oppure recupero libero con tempo gia' consumato
  if(_activeExTimerKey!==null&&_exTimers[_activeExTimerKey])return 'paused';
  return _restSec>=_restTotal?'idle':'paused';
}
function _restLabel(st){return st==='running'?'Pausa':st==='paused'?'Riprendi':'Avvia';}
function _restStretta(){return !!(window.matchMedia&&window.matchMedia('(max-width:360px)').matches);}
// forma della barra: quando cambia la barra si ridisegna tutta, altrimenti si aggiornano solo i numeri
function _restKey(st,minsec,stretta){
  return st==='idle'?'f'+(_restAperta?'a':'')+(_restFinito?'v':'')+(minsec?'m':''):'c'+(stretta?'s'+(_restAperta?'a':''):'')+(minsec?'m':'');
}
function _presetsHTML(sel){
  return '<div class="rest-presets" role="group" aria-label="Durata del recupero">'+REST_PRESET.map(function(sec){
    return '<button type="button" class="rest-preset-btn'+(sec===sel?' sel':'')+'" data-a="rest-preset" data-sec="'+sec+'" aria-pressed="'+(sec===sel)+'" aria-label="Recupero '+_minSecLbl(sec)+'">'+fmtDur(sec)+'</button>';
  }).join('')+'</div>';
}
function restBarHTML(){
  var st=_restState(),minsec=!!(_imp('restBar')==='minsec'),stretta=_restStretta();
  var k=_restKey(st,minsec,stretta),chev='<span class="rest-c" aria-hidden="true">'+ic('chevdown')+'</span>';
  if(st==='idle'){
    var T=_prossimoRec().sec,lt='Recupero: '+_minSecLbl(T)+'. Tocca per cambiarlo';
    // "Minuti e secondi" (Impostazioni › Allenamento): il tempo apre subito le rotelle; altrimenti i tempi veloci
    var tempo=minsec?
      '<button type="button" class="rest-t" id="rest-ms" data-sec="'+T+'" data-lbl="Recupero" data-onch="restMinSec" onclick="msApri(this)" aria-label="'+lt+'"><span class="ms-v">'+fmtDur(T)+'</span>'+chev+'</button>':
      '<button type="button" class="rest-t" id="rest-t" data-a="rest-tempo" data-sec="'+T+'" aria-expanded="'+_restAperta+'" aria-label="'+lt+'"><span class="ms-v">'+fmtDur(T)+'</span>'+chev+'</button>';
    return '<div class="rest-bar idle'+(_restAperta?' aperta':'')+'" id="rest-bar" data-k="'+k+'">'+
      '<div class="rest-mini">'+
        (_restFinito?'<span class="rest-lbl ok">'+ic('check')+'Recupero finito</span>':'<span class="rest-lbl">'+ic('timer')+'Recupero</span>')+
        tempo+'<button type="button" class="rest-go" data-a="rest-toggle">Avvia</button>'+
      '</div>'+
      (_restAperta&&!minsec?_presetsHTML(T):'')+
    '</div>';
  }
  var base=_restBase||_restTotal,pct=_restTotal>0?Math.max(0,Math.round((_restSec/_restTotal)*100)):0;
  // sotto i 360 px il tempo si tocca: compaiono tempi veloci, salta e schermo intero
  var num=stretta?
    '<button type="button" class="rest-num '+st+'" id="rest-num" data-a="rest-tempo" aria-expanded="'+_restAperta+'" aria-label="Recupero. Tocca per i tempi veloci, salta e schermo intero">'+
      '<span id="rest-v" role="timer">'+fmtSec(Math.max(0,_restSec))+'</span>'+chev+'</button>':
    '<div class="rest-num '+st+'" id="rest-num" role="timer" aria-label="Recupero">'+fmtSec(Math.max(0,_restSec))+'</div>';
  return '<div class="rest-bar '+st+(stretta?' stretta':'')+(_restAperta?' aperta':'')+'" id="rest-bar" data-k="'+k+'">'+
    '<div class="rest-main">'+num+
      '<div class="rest-actions">'+
        '<button type="button" class="rest-adj" data-a="rest-minus" aria-label="Meno 15 secondi">−15</button>'+
        '<button type="button" class="rest-toggle-btn '+st+'" data-a="rest-toggle">'+_restLabel(st)+'</button>'+
        '<button type="button" class="rest-adj" data-a="rest-plus" aria-label="Più 15 secondi">+15</button>'+
      '</div>'+
    '</div>'+
    (!stretta||_restAperta?'<div class="rest-row2">'+
      // un solo pulsante largo come la fila dei tempi: tocco = rotelle dei minuti e secondi
      (minsec?'<button type="button" class="rest-ms" id="rest-ms" data-sec="'+base+'" data-lbl="Recupero" data-onch="restMinSec" onclick="msApri(this)" aria-label="Recupero: '+_minSecLbl(base)+'. Tocca per cambiarlo">'+
        ic('timer')+'<span class="rest-ms-l">Recupero</span><span class="ms-v">'+fmtDur(base)+'</span><span class="rest-ms-c" aria-hidden="true">'+ic('chevdown')+'</span></button>':
      _presetsHTML(base))+
      '<button type="button" class="rest-adj sm" data-a="rest-skip" aria-label="Salta il recupero">'+ic('skip')+'<span class="rest-tx">Salta</span></button>'+
      '<button type="button" class="rest-adj sm" onclick="toggleRestFullscreen()" aria-label="Timer a schermo intero">'+ic('expand')+'<span class="rest-tx">Schermo intero</span></button>'+
    '</div>':'')+
    '<div class="rest-prog-track"><div class="rest-prog-fill" id="rest-prog" style="width:'+pct+'%;background:'+(st==='running'?'var(--or)':'var(--mu)')+'"></div></div>'+
  '</div>';
}
// Ridisegna la barra (cambio di forma); il pulsante che aveva il fuoco lo riprende
function _restRidisegna(bar){
  var ae=document.activeElement,a=ae&&bar.contains(ae)?ae.getAttribute('data-a'):null;
  var tmp=document.createElement('div');tmp.innerHTML=restBarHTML();
  var nb=tmp.firstChild;bar.parentNode.replaceChild(nb,bar);
  if(a){var f=nb.querySelector('[data-a="'+a+'"]');if(f&&f.focus)f.focus({preventScroll:true});}
  return nb;
}
// Tocco sul tempo: apre o chiude i tempi veloci (barra ferma) o gli altri comandi (in corso, sotto i 360 px)
function restTempo(){
  _restAperta=!_restAperta;
  var bar=document.getElementById('rest-bar');if(bar)_restRidisegna(bar);
}
// Esercizio "in corso": quello dell'ultima serie segnata se non e' finito (e, con gli esercizi che si aprono e chiudono,
// se e' aperto); altrimenti il primo aperto da finire, poi il primo da finire. Cardio e stretching no (dopo non parte un recupero).
var _esUltimo=null;   // esercizio dell'ultima serie segnata (l'oggetto: resta giusto anche spostando gli esercizi)
function _esCorrente(){
  if(!_sess)return -1;
  var L=_sess.esercizi,chiudi=_imp('esChiudibili')!==false;
  var ok=function(x){return !!x&&!isCardio(x)&&!isStretch(x)&&!_esFinito(x);};
  var u=_esUltimo?L.indexOf(_esUltimo):-1;
  if(u>=0&&ok(L[u])&&!(chiudi&&L[u].chiuso))return u;
  var i;
  if(chiudi)for(i=0;i<L.length;i++){if(!L[i].chiuso&&ok(L[i]))return i;}
  for(i=0;i<L.length;i++){if(ok(L[i]))return i;}
  return -1;
}
// Recupero che partira' dopo la prossima serie dell'esercizio in corso: e' quello che la barra ferma mostra e avvia.
// {sec, ei, tipo}. tipo: 'lav' dopo una serie di lavoro (il piu' lungo del gruppo, come _recuperoDopo); 'wu' tra due
// serie di riscaldamento, 'wupre' dopo l'ultima; 'circ:…' pausa del circuito (vedi _circPausa); '' nessun esercizio in
// corso (il recupero generale).
function _prossimoRec(){
  var ei=_esCorrente(),e=ei>=0?_sess.esercizi[ei]:null;
  if(!e)return {sec:_lastPreset,ei:-1,tipo:''};
  if(e.circuito){
    var r=_circRange(ei),nx=r&&_circProssima(r),cp=nx&&_circPausa(r,nx);
    return cp&&cp.sec>0?{sec:cp.sec,ei:nx.ei,tipo:cp.tipo}:{sec:_lastPreset,ei:-1,tipo:''};
  }
  // riscaldamento da finire, prima delle serie di lavoro (come toggleWarmupSet)
  var wu=(e.warmupSerie||[]).filter(function(w){return !w.completata;}).length;
  if(wu&&!e.serie.some(function(s){return s.completata;}))
    return wu===1?{sec:e.warmupPreRest||90,ei:ei,tipo:'wupre'}:{sec:e.warmupRecupero||45,ei:ei,tipo:'wu'};
  return {sec:Math.max.apply(null,(e.supersetGroup?_gruppoEs(ei):[ei]).map(function(i){return _recEs(i);})),ei:ei,tipo:'lav'};
}
// Tempo scelto nella barra: vale anche per i prossimi recuperi dello stesso tipo, per tutto l'allenamento, ma solo per
// quell'esercizio (o superset, o circuito): gli altri tengono il loro (v66: prima, senza un recupero suo, cambiava quello di
// tutti). A fine allenamento si chiede se tenerlo ("Da tenere nella scheda"). Senza un esercizio in corso cambia solo il
// tempo della barra (_lastPreset).
function _applicaRec(ei,tipo,sec){
  var L=_sess&&_sess.esercizi,e=L&&ei!=null&&ei>=0?L[ei]:null;
  if(!e||!tipo){_lastPreset=sec;return;}
  if(tipo==='wu')e.warmupRecupero=sec;
  else if(tipo==='wupre')e.warmupPreRest=sec;
  else if(tipo.indexOf('circ:')===0)_circPausaCambia(ei,tipo,sec);
  else (e.supersetGroup?_gruppoEs(ei):[ei]).forEach(function(i){L[i].recupero=sec===_recPred()?0:sec;});   // 0 = il predefinito
  quickSaveSession();
}
// ══════════════════════════════════════════
// RECUPERO DI UN ESERCIZIO (si vede nella barra in alto e a schermo intero)
// ══════════════════════════════════════════
// Posizione attuale di un timer (gli esercizi si possono riordinare mentre il recupero scorre)
function _exKeyOf(t){for(var k in _exTimers){if(_exTimers[k]===t)return +k;}return -1;}
// recupero di un esercizio dell'allenamento: il suo (Scheda o scelto nella barra), altrimenti il predefinito
function _recEs(ei){var e=_sess&&_sess.esercizi[ei];return e&&e.recupero>0?e.recupero:_recPred();}
// tipo: di che recupero si tratta ('lav', 'wu', 'wupre', 'circ:…', vedi _prossimoRec): un tempo scelto nella barra mentre
// scorre vale anche per i prossimi dello stesso tipo (_applicaRec)
function startExTimer(ei,secOverride,tipo){
  if(!_sess)return;
  var _exRec=secOverride||_recEs(ei);
  // ferma tutti gli altri timer degli esercizi: vince l'ultimo avviato
  Object.keys(_exTimers).forEach(function(k){
    var _ki=parseInt(k);
    if(_ki!==ei){
      var _old=_exTimers[_ki];
      if(_old&&_old.interval){clearInterval(_old.interval);_old.interval=null;_old.running=false;}
    }
  });
  // Ferma il timer generale se in corso
  if(_restInterval){clearInterval(_restInterval);_restInterval=null;}
  if(!_exTimers[ei])_exTimers[ei]={sec:_exRec,total:_exRec,running:false,interval:null,endTime:0};
  var t=_exTimers[ei];
  clearInterval(t.interval);t.interval=null;
  // Reset sempre con il nuovo valore richiesto
  t.sec=_exRec;t.total=_exRec;t.tipo=tipo==null?'lav':tipo;
  t.endTime=Date.now()+(t.sec*1000);t.running=true;
  _activeExTimerKey=ei;_restFinito=false;_restBase=_exRec;
  _acquireWakeLock(); // WakeLock: schermo acceso durante timer
  // Sync rest bar
  _restSec=t.sec;_restTotal=t.total;_restRunning=true;_restEndTime=t.endTime;
  updateRestBar();
  // Apri fullscreen solo se l'impostazione è attiva (mode ex)
  if(S.settings&&S.settings.fullscreenOnRest){
    var _eiCap=ei;
    setTimeout(function(){
      if(!document.getElementById('rest-fs-overlay'))openTimerFullscreen('ex',_eiCap);
    },120);
  }
  t.interval=setInterval(function(){_exTick(t);},1000);
}
function _exTick(t){
  var ei=_exKeyOf(t);
  if(ei<0){clearInterval(t.interval);t.interval=null;return;} // timer non piu' in uso
  t.sec=Math.max(0,Math.round((t.endTime-Date.now())/1000));
  _restSec=t.sec;_restRunning=t.running;
  updateRestBar();
  _updateRestFullscreen();
  if(t.sec<=0)_exFinish(t,ei,false);
}
// Fine del recupero di un esercizio (a schermo acceso o al ritorno nell'app: stesso comportamento):
// la barra torna ferma con "Recupero finito" e il tempo del prossimo recupero
function _exFinish(t,ei,announce){
  t.sec=0;t.running=false;clearInterval(t.interval);t.interval=null;
  if(_activeExTimerKey===ei)_activeExTimerKey=null;
  _ntfyEnded();
  _restSec=0;_restRunning=false;_restFinito=true;updateRestBar();
  closeTimerFullscreen();
  _releaseWakeLock();
  _timerEndBeep();if(navigator.vibrate)navigator.vibrate([100,50,100,50,200]);
  _restLampo();
  if(announce)ping('Recupero finito');
}
// Barra appena tornata ferma a fine recupero: "Recupero finito" lampeggia un attimo
function _restLampo(){
  var bar=document.getElementById('rest-bar');
  if(bar){bar.classList.add('flash');setTimeout(function(){var b=document.getElementById('rest-bar');if(b)b.classList.remove('flash');},900);}
}
// Ferma ogni recupero (dell'esercizio o della barra) e lo riporta a riposo, senza "Recupero finito" ne' bip;
// annulla anche la notifica di fine recupero gia' programmata
function _fermaTimer(){
  Object.keys(_exTimers).forEach(function(k){
    var t=_exTimers[k];if(!t)return;
    clearInterval(t.interval);t.interval=null;t.running=false;t.sec=t.total;
  });
  clearInterval(_restInterval);_restInterval=null;
  _activeExTimerKey=null;_restRunning=false;_restSec=_lastPreset;_restTotal=_lastPreset;_restFinito=false;
  _releaseWakeLock();closeTimerFullscreen();
  updateRestBar();
}
// Pausa o ripresa del recupero di un esercizio (barra in alto o schermo intero); finito: riparte da capo
function stopExTimer(ei){
  var t=_exTimers[ei];
  if(!t||t.sec===0){startExTimer(ei,t&&t.total,t&&t.tipo);return;}
  if(t.running){
    // Pausa
    clearInterval(t.interval);t.interval=null;t.running=false;
    _restRunning=false;updateRestBar();
  } else {
    // Riprendi: ferma timer generale se in corso, poi sincronizza
    if(_restInterval){clearInterval(_restInterval);_restInterval=null;}
    t.endTime=Date.now()+(t.sec*1000);t.running=true;
    _activeExTimerKey=ei;_acquireWakeLock();
    _restSec=t.sec;_restTotal=t.total;_restRunning=true;_restEndTime=t.endTime;
    updateRestBar();
    if(S.settings&&S.settings.fullscreenOnRest){
      var _eiCap=ei;
      setTimeout(function(){
        if(!document.getElementById('rest-fs-overlay'))openTimerFullscreen('ex',_eiCap);
      },120);
    }
    t.interval=setInterval(function(){_exTick(t);},1000);
  }
  _updateRestFullscreen();
}
// −15 e +15 (v64). −15 con 15 secondi o meno porta il recupero a zero: finito subito, "Recupero finito" nella barra ma senza
// bip ne' vibrazione (l'hai chiuso tu); la notifica gia' programmata si annulla come con Salta
function _recAZero(){restSkip();_restFinito=true;updateRestBar();_restLampo();}
function adjustExTimer(ei,delta){
  if(!_exTimers[ei])_exTimers[ei]={sec:_recEs(ei),total:_recEs(ei),running:false,interval:null,endTime:0,tipo:'lav'};
  var t=_exTimers[ei];
  if(t.sec+delta<=0){
    if(_activeExTimerKey===null)_activeExTimerKey=ei;
    if(_activeExTimerKey===ei)return _recAZero();
  }
  t.sec=Math.max(0,t.sec+delta);
  if(t.running)t.endTime=Date.now()+(t.sec*1000);
  // La barra in alto segue il recupero in corso: si aggiorna solo se e' questo (o se non ce n'e' un altro)
  if(_activeExTimerKey===null||_activeExTimerKey===ei){
    _restSec=t.sec;_restTotal=Math.max(_restTotal,t.sec);
    if(t.running)_restEndTime=t.endTime;
    updateRestBar();
  }
  _updateRestFullscreen();
}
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
// ══ RECUPERO GENERALE (barra in alto) ══
function updateRestBar(){
  _ntfySync();
  _renderMini();
  try{
    var bar=document.getElementById('rest-bar');
    if(!bar)return;
    var st=_restState(),minsec=!!(_imp('restBar')==='minsec'),stretta=_restStretta();
    // passando da ferma a in corso (o viceversa) i tempi veloci aperti si chiudono
    if(bar.dataset.k&&bar.dataset.k.charAt(0)!==(st==='idle'?'f':'c'))_restAperta=false;
    if(bar.dataset.k!==_restKey(st,minsec,stretta))bar=_restRidisegna(bar);
    if(st==='idle'){
      // il tempo che partira' (cambia con le serie segnate, gli esercizi aperti, i tempi scelti)
      var T=_prossimoRec().sec,tb=bar.querySelector('.rest-t'),tv=tb&&tb.querySelector('.ms-v');
      if(tb&&tb.dataset.sec!==String(T)){
        tb.dataset.sec=T;if(tv)tv.textContent=fmtDur(T);
        tb.setAttribute('aria-label','Recupero: '+_minSecLbl(T)+'. Tocca per cambiarlo');
      }
      _restSel(bar,T);
    } else {
      bar.className='rest-bar '+st+(stretta?' stretta':'')+(_restAperta?' aperta':'');
      var numEl=document.getElementById('rest-num'),vEl=document.getElementById('rest-v');
      if(numEl)numEl.className='rest-num '+st;
      (vEl||numEl).textContent=fmtSec(Math.max(0,_restSec));
      var pct=_restTotal>0?Math.max(0,Math.round((_restSec/_restTotal)*100)):0;
      var prog=document.getElementById('rest-prog');
      if(prog){prog.style.width=pct+'%';prog.style.background=st==='running'?'var(--or)':'var(--mu)';}
      var togBtn=bar.querySelector('[data-a="rest-toggle"]');
      if(togBtn){togBtn.textContent=_restLabel(st);togBtn.className='rest-toggle-btn '+st;}
      var base=_restBase||_restTotal;
      _restSel(bar,base);
      var ms=document.getElementById('rest-ms');
      if(ms&&ms.dataset.sec!==String(base)){ms.dataset.sec=base;var mv=ms.querySelector('.ms-v');if(mv)mv.textContent=fmtDur(base);ms.setAttribute('aria-label','Recupero: '+_minSecLbl(base)+'. Tocca per cambiarlo');}
    }
    _updateRestFullscreen();
  }catch(err){console.error('updateRestBar:',err);}
}
// tempo veloce evidenziato: quello che partira' (barra ferma) o quello scelto per il recupero in corso
function _restSel(bar,sec){
  bar.querySelectorAll('.rest-preset-btn').forEach(function(b){var on=+b.dataset.sec===sec;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on);});
}
function restToggle(){
  // Se c'è un recupero di un esercizio in corso o in pausa: pausa o ripresa
  if(_activeExTimerKey!==null&&_exTimers[_activeExTimerKey]){
    stopExTimer(_activeExTimerKey);
    return;
  }
  // barra ferma: parte il recupero mostrato
  if(_restState()==='idle'){_avviaRecupero();return;}
  // recupero libero (senza esercizio) in corso o in pausa
  _restRunning=!_restRunning;
  if(_restRunning){
    _restEndTime=Date.now()+(_restSec*1000);
    _acquireWakeLock(); // WakeLock: schermo acceso durante rest
    _restStartInterval();
  } else {
    clearInterval(_restInterval);_restInterval=null;
  }
  updateRestBar();
}
// "Avvia" della barra ferma: parte il recupero che la barra mostra (quello dell'esercizio in corso, vedi _prossimoRec);
// senza esercizi da fare, un recupero libero con il tempo generale
function _avviaRecupero(){
  var p=_prossimoRec();
  if(p.ei>=0){startExTimer(p.ei,p.sec,p.tipo);return;}
  clearInterval(_restInterval);_restInterval=null;
  _restSec=p.sec;_restTotal=p.sec;_restBase=p.sec;_restFinito=false;
  _restRunning=true;_restEndTime=Date.now()+(p.sec*1000);
  _acquireWakeLock();
  // Auto-fullscreen se impostazione attiva (mode rest)
  if(S.settings&&S.settings.fullscreenOnRest){
    setTimeout(function(){
      if(!document.getElementById('rest-fs-overlay'))openTimerFullscreen('rest',-1);
    },120);
  }
  _restStartInterval();
  updateRestBar();
}
// Tempo scelto nella barra (tempi veloci o minuti e secondi). Con un recupero in corso o in pausa vale per QUEL
// recupero, che riparte dal tempo scelto (come +15/-15); a barra ferma vale per il prossimo. In tutti e due i casi
// resta anche per i recuperi successivi dello stesso tipo (_applicaRec).
function restPreset(sec){
  _restAperta=false;_restFinito=false;
  var k=_activeExTimerKey,t=k!==null?_exTimers[k]:null;
  if(t){
    _applicaRec(k,t.tipo,sec);
    t.sec=sec;t.total=sec;_restBase=sec;
    if(t.running){t.endTime=Date.now()+sec*1000;_restEndTime=t.endTime;}
    _restSec=sec;_restTotal=sec;_restRunning=t.running;
    updateRestBar();_updateRestFullscreen();
    return;
  }
  if(_restState()!=='idle'){
    // recupero libero in corso o in pausa: continua (o resta in pausa) con il nuovo tempo
    _lastPreset=sec;_restBase=sec;_restSec=sec;_restTotal=sec;
    if(_restRunning)_restEndTime=Date.now()+sec*1000;
    updateRestBar();return;
  }
  var p=_prossimoRec();
  _applicaRec(p.ei,p.tipo,sec);
  updateRestBar();
}
// Durata scelta con minuti e secondi nella barra (almeno 5 secondi)
function restMinSec(){
  var v=minSecVal('rest-ms');
  if(v<5){v=5;var b=document.getElementById('rest-ms');if(b){b.dataset.sec='5';var bv=b.querySelector('.ms-v');(bv||b).textContent=fmtDur(5);}}
  restPreset(v);
}
function restAdjust(delta){
  // Delega all'ex timer attivo (running o paused) se esiste
  if(_activeExTimerKey!==null&&_exTimers[_activeExTimerKey]){
    adjustExTimer(_activeExTimerKey,delta);return;
  }
  if(_restState()==='idle')return;   // barra ferma: −15 e +15 non ci sono
  if(_restSec+delta<=0)return _recAZero();
  _restSec+=delta;
  _restTotal=Math.max(_restTotal,_restSec);
  _restEndTime=Date.now()+(_restSec*1000);
  if(_restRunning)_restStartInterval(); // riparte dalla nuova ora di fine
  updateRestBar();
}
// Recupero generale (barra in alto): conteggio sull'ora di fine, cosi' resta giusto anche se il telefono rallenta
function _restStartInterval(){
  clearInterval(_restInterval);
  _restInterval=setInterval(function(){
    _restSec=Math.max(0,Math.round((_restEndTime-Date.now())/1000));
    if(_restSec<=0)_restFinish();else updateRestBar();
  },500);
}
// Fine del recupero generale (a schermo acceso o al ritorno nell'app: stesso comportamento)
function _restFinish(){
  _ntfyEnded();
  _restSec=0;_restRunning=false;_restFinito=true;
  clearInterval(_restInterval);_restInterval=null;
  closeTimerFullscreen();
  updateRestBar();
  _releaseWakeLock();
  _timerEndBeep();
  if(navigator.vibrate)navigator.vibrate([100,50,100,50,200]);
  _restLampo();
  ping('Recupero finito');
}
// ══ TIMER A SCHERMO INTERO (recupero generale o di un esercizio) ══
var _restFullscreenEl=null;
var _fsMode=null;   // 'rest' | 'ex'
var _fsEi=-1;
function closeTimerFullscreen(){
  var ov=document.getElementById('rest-fs-overlay');
  if(ov){ov.remove();_restFullscreenEl=null;document.body.style.overflow='';}
  _fsMode=null;_fsEi=-1;
}
function openTimerFullscreen(mode,ei){
  if(document.getElementById('rest-fs-overlay'))return;
  _fsMode=mode||'rest';
  _fsEi=(typeof ei!=='undefined'&&ei>=0)?ei:-1;
  var isEx=(_fsMode==='ex');
  var t=isEx&&_fsEi>=0?_exTimers[_fsEi]:null;
  var curSec=isEx&&t?t.sec:_restSec;
  var curTotal=isEx&&t?t.total:_restTotal;
  var isRun=isEx&&t?t.running:_restRunning;
  var title=isEx&&_sess&&_sess.esercizi[_fsEi]?_sess.esercizi[_fsEi].nome:'Recupero';
  var pct=curTotal>0?Math.max(0,Math.round((curSec/curTotal)*100)):0;
  var minFn=isEx?('adjustExTimer('+_fsEi+',-15)'):'restAdjust(-15)';
  var plusFn=isEx?('adjustExTimer('+_fsEi+',+15)'):'restAdjust(+15)';
  var togFn=isEx?('stopExTimer('+_fsEi+')'):'restToggle()';
  var ov=document.createElement('div');
  ov.id='rest-fs-overlay';
  ov.className='fs-ov';
  ov.innerHTML=
    '<button class="fs-close" onclick="_fsDismiss()" aria-label="Riduci il timer">'+ic('chevdown')+'</button>'+
    '<div class="fs-title">'+esc(title)+'</div>'+
    '<div id="rest-fs-num" class="fs-num" role="timer">'+fmtSec(Math.max(0,curSec))+'</div>'+
    '<div class="fs-track"><div id="rest-fs-prog" class="fs-fill" style="width:'+pct+'%"></div></div>'+
    '<div class="fs-ctrl">'+
      '<button class="fs-adj" onclick="'+minFn+'" aria-label="Meno 15 secondi">−15</button>'+
      '<button class="fs-tog" onclick="'+togFn+'" id="rest-fs-toggle">'+(isRun?'Pausa':'Avvia')+'</button>'+
      '<button class="fs-adj" onclick="'+plusFn+'" aria-label="Più 15 secondi">+15</button>'+
    '</div>'+
    '<button class="fs-skip" onclick="restSkip()">Salta il recupero</button>';
  // niente zoom nel timer a schermo intero (pizzico a due dita e doppio tocco)
  ['gesturestart','gesturechange','gestureend'].forEach(function(ev){ov.addEventListener(ev,function(e){e.preventDefault();},{passive:false});});
  ov.addEventListener('dblclick',function(e){e.preventDefault();});
  // trascinando verso il basso il timer si riduce (il recupero continua nella barra in alto)
  var drag=null,noClickUntil=0;
  ov.addEventListener('touchstart',function(e){
    drag=e.touches.length===1?{y:e.touches[0].clientY,dy:0,pts:[]}:null;
    if(drag)ov.style.transition='none';
  },{passive:true});
  ov.addEventListener('touchmove',function(e){
    e.preventDefault(); // la pagina sotto non scorre
    if(!drag||e.touches.length!==1){drag=null;ov.style.transform='';return;}
    drag.dy=Math.max(0,e.touches[0].clientY-drag.y);
    var now=Date.now();drag.pts.push({dy:drag.dy,t:now});
    while(drag.pts.length>2&&now-drag.pts[0].t>100)drag.pts.shift(); // velocita' sull'ultimo tratto (circa 0,1 s)
    ov.style.transform=drag.dy?'translateY('+drag.dy+'px)':'';
  },{passive:false});
  var release=function(){
    if(!drag)return;
    var dy=drag.dy,p=drag.pts,v=p.length>1?(p[p.length-1].dy-p[0].dy)/Math.max(1,p[p.length-1].t-p[0].t):0;drag=null;
    if(dy>8)noClickUntil=Date.now()+400; // dopo un trascinamento il dito che si alza non preme pulsanti
    if(dy>Math.min(140,window.innerHeight*.18)||(dy>40&&v>.5))_fsDismiss(); // abbastanza in basso, o lanciato verso il basso
    else if(dy){ov.style.transition='transform .3s cubic-bezier(.32,.72,0,1)';ov.style.transform='';}
  };
  ov.addEventListener('touchend',release,{passive:true});
  ov.addEventListener('touchcancel',release,{passive:true});
  ov.addEventListener('click',function(e){if(Date.now()<noClickUntil){e.stopPropagation();e.preventDefault();}},true);
  document.body.appendChild(ov);
  document.body.style.overflow='hidden';
  _restFullscreenEl=ov;
  _updateRestFullscreen();   // in pausa il pulsante dice subito “Riprendi”, come nella barra
}
// Riduce il timer a schermo intero scorrendo verso il basso (freccia o trascinamento)
function _fsDismiss(){
  var ov=_restFullscreenEl;if(!ov)return;
  var still=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(still){closeTimerFullscreen();return;}
  // chiuso subito (si puo' riaprire anche mentre scende); l'animazione finisce da sola
  _restFullscreenEl=null;_fsMode=null;_fsEi=-1;document.body.style.overflow='';
  ov.removeAttribute('id');ov.querySelectorAll('[id]').forEach(function(el){el.removeAttribute('id');});
  ov.style.pointerEvents='none';
  ov.style.transition='transform .28s cubic-bezier(.32,.72,0,1)';
  ov.style.transform='translateY(100%)';
  setTimeout(function(){if(ov.parentNode)ov.parentNode.removeChild(ov);},300);
}
function restSkip(){
  clearInterval(_restInterval);_restInterval=null;
  if(_activeExTimerKey!==null&&_exTimers[_activeExTimerKey]){
    var _skT=_exTimers[_activeExTimerKey];
    clearInterval(_skT.interval);_skT.interval=null;_skT.running=false;_skT.sec=0;
    _activeExTimerKey=null;
  }
  _releaseWakeLock();
  _restRunning=false;_restSec=0;_restFinito=false;   // saltato: la barra torna ferma, senza "Recupero finito"
  updateRestBar();
  closeTimerFullscreen();
}
function toggleRestFullscreen(){
  if(document.getElementById('rest-fs-overlay')){closeTimerFullscreen();}
  else{openTimerFullscreen('rest',-1);}
}
function _updateRestFullscreen(){
  if(!_restFullscreenEl)return;
  var isEx=(_fsMode==='ex');
  var t=isEx&&_fsEi>=0?_exTimers[_fsEi]:null;
  var curSec=isEx&&t?t.sec:_restSec;
  var curTotal=isEx&&t?t.total:_restTotal;
  var isRun=isEx&&t?t.running:_restRunning;
  var n=document.getElementById('rest-fs-num');
  if(n)n.textContent=fmtSec(Math.max(0,curSec));
  var p=document.getElementById('rest-fs-prog');
  if(p)p.style.width=(curTotal>0?Math.max(0,Math.round((curSec/curTotal)*100)):0)+'%';
  var tb=document.getElementById('rest-fs-toggle');
  // stessa logica della barra del recupero: fermo a meta' = Riprendi (anche dopo un +15)
  if(tb)tb.textContent=isRun?'Pausa':((curSec>0&&(curSec<curTotal||(isEx?_activeExTimerKey===_fsEi:_restState()==='paused')))?'Riprendi':'Avvia');
}
// ══ SUONO DI FINE RECUPERO (pensato per lo schermo acceso) ══
var _beepURL=null,_beepVol=-1;
// Volume del bip: quello indicato (anteprima nelle Impostazioni) oppure quello salvato
function _beepVolume(vol){
  var v=(typeof vol==='number'&&isFinite(vol))?vol:(S.settings&&S.settings.timerVolume!=null?+S.settings.timerVolume:1);
  return Math.max(0,Math.min(1,isFinite(v)?v:1));
}
// Il volume e' "dentro" il suono: su iPhone il volume di un audio non si puo' cambiare dal codice
// (resta sempre al massimo), quindi il bip viene generato piu' forte o piu' piano.
function _buildBeepURL(vol){
  vol=_beepVolume(vol);
  if(_beepURL&&_beepVol===vol)return _beepURL;
  var sr=44100,total=Math.floor(sr*1.65);
  var pcm=new Int16Array(total);
  [[0,0.14,880],[0.18,0.14,880],[0.36,0.14,880],[0.60,0.60,1047]].forEach(function(b){
    var s0=Math.floor(b[0]*sr),ns=Math.floor(b[1]*sr),atk=Math.floor(0.008*sr);
    for(var i=0;i<ns;i++){
      if(s0+i>=total)break;
      var env=i<atk?i/atk:Math.exp(-4.5*(i-atk)/(ns-atk||1));
      var sine=Math.sin(2*Math.PI*b[2]*i/sr);
      var v=Math.max(-1,Math.min(1,sine*3.5))*env*vol;
      pcm[s0+i]=Math.round(v*32767);
    }
  });
  var db=total*2,wav=new ArrayBuffer(44+db),dv=new DataView(wav);
  var ws=function(o,s){for(var i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i));};
  ws(0,'RIFF');dv.setUint32(4,36+db,true);ws(8,'WAVE');
  ws(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);
  dv.setUint16(22,1,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*2,true);
  dv.setUint16(32,2,true);dv.setUint16(34,16,true);
  ws(36,'data');dv.setUint32(40,db,true);
  var wb=new Uint8Array(wav),pb=new Uint8Array(pcm.buffer);
  for(var i=0;i<pb.length;i++)wb[44+i]=pb[i];
  var bin='';wb.forEach(function(b){bin+=String.fromCharCode(b);});
  _beepURL='data:audio/wav;base64,'+btoa(bin);_beepVol=vol;
  return _beepURL;
}
var _gymAudioEl=null;
function _initForegroundAudio() {
  if(!_gymAudioEl) {
    _gymAudioEl = new Audio(_buildBeepURL());
    _gymAudioEl._vol = _beepVol;
    _gymAudioEl.id = 'gymBeepAudio';
    _gymAudioEl.preload = 'auto';
    _gymAudioEl.playsInline = true;
    // Permette di mixare il beep con la musica di Spotify senza interromperla
    if(navigator.audioSession) {
      try { navigator.audioSession.type = 'ambient'; } catch(e){}
    }
    document.body.appendChild(_gymAudioEl);
  }
}
// Su iOS l'audio va "sbloccato" con un tocco dello schermo. Si sblocca facendo partire lo stesso bip
// generato a volume zero (solo silenzio: non si puo' sentire, qualunque cosa faccia iOS con volume e
// audio disattivato) e lo si ferma subito; il bip vero si carica quando deve suonare (playBeep).
var _unlockPending=false;
function _unlockAudioElement() {
  _initForegroundAudio();
  if(_gymAudioEl && _gymAudioEl.paused) {
    _unlockPending = true;
    _gymAudioEl.src = _buildBeepURL(0); _gymAudioEl._vol = 0;
    _gymAudioEl.muted = true;
    var p = _gymAudioEl.play();
    var done = function() {
      if(!_unlockPending) return; // nel frattempo e' partito un bip vero: non va fermato
      _unlockPending = false;
      _gymAudioEl.pause();
      _gymAudioEl.currentTime = 0;
      _gymAudioEl.muted = false;
    };
    if(p && typeof p.then === 'function') p.then(done, done);
    else done();
  }
  if(navigator.audioSession) {
    try { navigator.audioSession.type = 'ambient'; } catch(e){}
  }
}
// vol: volume da usare (anteprima nelle Impostazioni); senza, quello salvato
function playBeep(vol) {
  if(navigator.vibrate) navigator.vibrate([150,60,150,60,300]);
  _initForegroundAudio();

  try {
    if(navigator.audioSession) {
      try { navigator.audioSession.type = 'ambient'; } catch(e){}
    }
    _unlockPending = false;
    var v = _beepVolume(vol);
    if(_gymAudioEl._vol !== v) { _gymAudioEl.src = _buildBeepURL(v); _gymAudioEl._vol = v; }
    _gymAudioEl.muted = false;
    _gymAudioEl.volume = 1; // il volume scelto e' gia' nel suono
    _gymAudioEl.currentTime = 0;
    var p = _gymAudioEl.play();
    if(p && typeof p.catch === 'function') {
      p.catch(function(e) {
        _gymAudioEl.load();
        var retry = _gymAudioEl.play();
        if(retry && typeof retry.catch === 'function') retry.catch(function(){});
      });
    }
  } catch(e) {}
}
// ════════════════════════════════════════════════════════════════
// WAKE LOCK — schermo acceso durante il timer
// ════════════════════════════════════════════════════════════════
var _wakeLock=null;
function _acquireWakeLock(){
  if(!('wakeLock' in navigator)||_wakeLock)return;   // gia' attivo: non se ne chiede un altro
  navigator.wakeLock.request('screen')
    .then(function(wl){
      _wakeLock=wl;
      _wakeLock.addEventListener('release',function(){_wakeLock=null;});
    })
    .catch(function(){});
}
function _releaseWakeLock(){
  if(_tempo)return;   // conto alla rovescia di un circuito o di uno stretching in corso (_tempoVia)
  if(_wakeLock){_wakeLock.release().catch(function(){});_wakeLock=null;}
}
