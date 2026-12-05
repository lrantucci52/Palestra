// GymBoard — Recupero: barra e timer degli esercizi, notifiche (GymBoard o ntfy), schermo intero, suono, schermo acceso
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, circuiti, recupero, impostazioni, avvio.

// ══════════════════════════════════════════
// BARRA DEL RECUPERO
// ══════════════════════════════════════════
function _restState(){
  if(_restSec<=0)return 'done';
  if(_restRunning)return 'running';
  // fermo a meta': recupero dell'esercizio in pausa, oppure barra con tempo gia' consumato
  if(_activeExTimerKey!==null&&_exTimers[_activeExTimerKey])return 'paused';
  return _restSec>=_restTotal?'idle':'paused';
}
function _restLabel(st){return st==='done'?'Reimposta':st==='running'?'Pausa':st==='paused'?'Riprendi':'Avvia';}
function restBarHTML(){
  var state=_restState();
  var pct=_restTotal>0?Math.round((_restSec/_restTotal)*100):0;
  var presets=[30,45,60,90,120,180],labels=['30s','45s','60s','90s','2m','3m'];
  var ph='';
  presets.forEach(function(sec,i){ph+='<button class="rest-preset-btn'+(_lastPreset===sec?' sel':'')+'" data-a="rest-preset" data-sec="'+sec+'" aria-label="Recupero '+labels[i]+'">'+labels[i]+'</button>';});
  // Impostazioni › Allenamento: pulsanti veloci (predefinito) oppure minuti e secondi scelti a piacere
  var minsec=S.settings&&S.settings.restBar==='minsec';
  return '<div class="rest-bar '+state+'" id="rest-bar">'+
    '<div class="rest-main">'+
      '<div class="rest-num '+state+'" id="rest-num" role="timer" aria-label="Recupero">'+fmtSec(Math.max(0,_restSec))+'</div>'+
      '<div class="rest-actions">'+
        '<button class="rest-adj" data-a="rest-minus" aria-label="Meno 15 secondi">−15</button>'+
        '<button class="rest-toggle-btn '+state+'" data-a="rest-toggle">'+_restLabel(state)+'</button>'+
        '<button class="rest-adj" data-a="rest-plus" aria-label="Più 15 secondi">+15</button>'+
      '</div>'+
    '</div>'+
    '<div class="rest-row2">'+
      // un solo pulsante largo come la fila dei tempi: tocco = rotelle dei minuti e secondi
      (minsec?'<button type="button" class="rest-ms" id="rest-ms" data-sec="'+_lastPreset+'" data-lbl="Recupero" data-onch="restMinSec" onclick="msApri(this)" aria-label="Recupero: '+_minSecLbl(_lastPreset)+'. Tocca per cambiarlo">'+
        ic('timer')+'<span class="rest-ms-l">Recupero</span><span class="ms-v">'+fmtMinSec(_lastPreset)+'</span><span class="rest-ms-c" aria-hidden="true">'+ic('chevdown')+'</span></button>':
      '<div class="rest-presets" role="group" aria-label="Durata recupero">'+ph+'</div>')+
      '<button class="rest-adj sm" data-a="rest-skip" aria-label="Salta il recupero">'+ic('skip')+'</button>'+
      '<button class="rest-adj sm" onclick="toggleRestFullscreen()" aria-label="Timer a schermo intero">'+ic('expand')+'</button>'+
    '</div>'+
    '<div class="rest-prog-track"><div class="rest-prog-fill" id="rest-prog" style="width:'+pct+'%;background:'+(state==='running'?'var(--or)':state==='done'?'var(--gn)':'var(--mu)')+'"></div></div>'+
  '</div>';
}
// ══════════════════════════════════════════
// TIMER DI RECUPERO DI OGNI ESERCIZIO
// ══════════════════════════════════════════
// Posizione attuale di un timer (gli esercizi si possono riordinare mentre il recupero scorre)
function _exKeyOf(t){for(var k in _exTimers){if(_exTimers[k]===t)return +k;}return -1;}
// recupero di un esercizio dell'allenamento: il suo (Scheda), altrimenti quello generale
function _recEs(ei){var e=_sess&&_sess.esercizi[ei];return e&&e.recupero>0?e.recupero:_lastPreset;}
function startExTimer(ei,secOverride){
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
  t.sec=_exRec;t.total=_exRec;
  t.endTime=Date.now()+(t.sec*1000);t.running=true;
  _activeExTimerKey=ei;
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
  updateExTimerDisplay(ei);
}
function _exTick(t){
  var ei=_exKeyOf(t);
  if(ei<0){clearInterval(t.interval);t.interval=null;return;} // timer non piu' in uso
  t.sec=Math.max(0,Math.round((t.endTime-Date.now())/1000));
  updateExTimerDisplay(ei);
  _restSec=t.sec;_restRunning=t.running;
  updateRestBar();
  _updateRestFullscreen();
  if(t.sec<=0)_exFinish(t,ei,false);
}
// Fine del recupero di un esercizio (a schermo acceso o al ritorno nell'app: stesso comportamento)
function _exFinish(t,ei,announce){
  t.sec=0;t.running=false;clearInterval(t.interval);t.interval=null;
  if(_activeExTimerKey===ei)_activeExTimerKey=null;
  _ntfyEnded();
  _restSec=0;_restRunning=false;updateRestBar();
  if(_fsMode==='ex'&&_fsEi===ei)closeTimerFullscreen();
  _releaseWakeLock();
  _timerEndBeep();if(navigator.vibrate)navigator.vibrate([100,50,100,50,200]);
  updateExTimerDisplay(ei);
  if(announce)ping('Recupero finito');
}
// Ferma ogni recupero (dell'esercizio o della barra) e lo riporta a riposo, senza "Vai" ne' bip;
// annulla anche la notifica di fine recupero gia' programmata
function _fermaTimer(){
  Object.keys(_exTimers).forEach(function(k){
    var t=_exTimers[k];if(!t)return;
    clearInterval(t.interval);t.interval=null;t.running=false;t.sec=t.total;
    updateExTimerDisplay(+k);
  });
  clearInterval(_restInterval);_restInterval=null;
  _activeExTimerKey=null;_restRunning=false;_restSec=_lastPreset;_restTotal=_lastPreset;
  _releaseWakeLock();closeTimerFullscreen();
  updateRestBar();
}
function stopExTimer(ei){
  if(!_exTimers[ei])_exTimers[ei]={sec:_recEs(ei),total:_recEs(ei),running:false,interval:null,endTime:0};
  var t=_exTimers[ei];
  if(t.sec===0){
    // Reset: riporta al recupero dell'esercizio (come quando parte da solo dopo una serie)
    clearInterval(t.interval);t.interval=null;
    t.sec=_recEs(ei);t.total=t.sec;t.running=false;
    _activeExTimerKey=null;
    _restSec=_lastPreset;_restTotal=_lastPreset;_restRunning=false;
    updateRestBar();
  } else if(t.running){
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
  updateExTimerDisplay(ei);
  _updateRestFullscreen();
}
function adjustExTimer(ei,delta){
  if(!_exTimers[ei])_exTimers[ei]={sec:_recEs(ei),total:_recEs(ei),running:false,interval:null,endTime:0};
  var t=_exTimers[ei];
  t.sec=Math.max(10,t.sec+delta);
  if(t.running)t.endTime=Date.now()+(t.sec*1000);
  // La barra in alto segue il recupero in corso: si aggiorna solo se e' questo (o se non ce n'e' un altro)
  if(_activeExTimerKey===null||_activeExTimerKey===ei){
    _restSec=t.sec;_restTotal=Math.max(_restTotal,t.sec);
    if(t.running)_restEndTime=t.endTime;
    updateRestBar();
  }
  updateExTimerDisplay(ei);
  _updateRestFullscreen();
}
function updateExTimerDisplay(ei){
  var el=document.getElementById('ex-timer-'+ei);if(!el)return;
  var t=_exTimers[ei];if(!t)return;
  var done=t.sec===0,run=t.running;
  el.classList.toggle('done',done);el.classList.toggle('run',!done&&run);
  var numEl=document.getElementById('ext-num-'+ei);
  var progEl=document.getElementById('ext-prog-'+ei);
  var btn=el.querySelector('[data-a="ex-timer-toggle"]');
  if(numEl)numEl.textContent=done?'Vai':fmtSec(t.sec);
  if(progEl)progEl.style.width=(t.total>0?Math.round((t.sec/t.total)*100):100)+'%';
  if(btn)btn.textContent=done?'Reimposta':run?'Pausa':((t.sec<t.total||_activeExTimerKey===+ei)?'Riprendi':'Avvia');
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
var _ntfy={pending:false,quiet:false,end:0,at:0,topic:'',sub:null,lastEnd:0,lastQuiet:false,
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
function _notifMode(){return (S.settings&&S.settings.notifMode==='gymboard')?'gymboard':'ntfy';}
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
      if(prio===5&&_ntfy.warned&&_ntfy.warned===_ntfy.end){_ntfy.warned=0;ping('Notifica di fine recupero programmata','ok');}
      return;
    }
    _ntfy.failed=true;_ntfy.failedAt=Date.now();
    if(prio===5&&_ntfy.warned!==_ntfy.end){_ntfy.warned=_ntfy.end;ping('Notifica di fine recupero non programmata: riprovo appena torna la connessione','err');}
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
function _ntfySchedule(endMs){
  var topic=_notifTarget();if(!topic)return;
  if(_ntfy.pending&&_ntfy.topic!==topic)_ntfyCancel(); // canale cambiato: l'avviso sul vecchio non deve suonare
  var push=topic.indexOf('push:')===0;
  if(push)_ntfy.sub=_pushSub(); // annullamenti e nuovi tentativi usano la stessa iscrizione
  var nome=(_activeExTimerKey!==null&&_sess&&_sess.esercizi[_activeExTimerKey])?_sess.esercizi[_activeExTimerKey].nome:'';
  var msg=nome?'Recupero finito. Prossima serie: '+nome+'.':'Recupero finito. Tocca alla prossima serie.';
  // GymBoard: ora esatta (al millesimo); ntfy: secondi interi, 5 s prima (invia a scatti di 10 s)
  _ntfy.at=_ntfyPublish(topic,push?endMs/1000:Math.ceil(endMs/1000)-NTFY_EARLY,5,msg,'loud');
  _ntfy.pending=true;_ntfy.quiet=false;_ntfy.end=endMs;_ntfy.topic=topic;_ntfy.lastEnd=endMs;_ntfy.lastQuiet=false;
}
// l'app e' aperta a fine recupero: suona il bip interno, l'avviso arriva silenzioso
function _ntfyQuiet(){
  if(!_ntfy.pending||_ntfy.quiet)return;
  _ntfyPublish(_ntfy.topic,_ntfy.at,1,'Recupero finito.','quiet');
  _ntfy.quiet=true;_ntfy.lastQuiet=true;
}
// Il recupero e' finito da solo: l'avviso programmato e' quello giusto e non va annullato
// (il contatore arriva a 0 fino a mezzo secondo prima dell'ora esatta, per l'arrotondamento)
function _ntfyEnded(){_ntfy.pending=false;_ntfy.quiet=false;}
// il recupero si e' fermato (pausa, skip, fine allenamento): l'avviso non deve suonare
function _ntfyCancel(){
  if(!_ntfy.pending)return;
  if(!_ntfy.quiet)_ntfyPublish(_ntfy.topic,0,1,'Recupero interrotto.','stop');
  _ntfy.pending=false;_ntfy.quiet=false;_ntfy.end=0;_ntfy.lastEnd=0;
}
function _ntfySync(){
  try{
    var now=Date.now();
    if(_ntfy.pending&&_ntfy.end<=now){_ntfy.pending=false;_ntfy.quiet=false;} // ora di fine passata: consegnato
    // richiesta non arrivata: si ripete ogni 10 s, e subito se l'app sta andando in background
    if(_ntfy.failed&&(document.visibilityState!=='visible'||now-_ntfy.failedAt>=10000))_ntfyRetry();
    var topic=_notifTarget();
    var end=(topic&&_sess&&_restRunning&&_restEndTime>now)?_restEndTime:0;
    if(!end){if(_ntfy.pending)_ntfyCancel();return;}
    var same=_ntfy.pending&&Math.abs(_ntfy.end-end)<1500&&_ntfy.topic===topic;
    var visible=document.visibilityState==='visible';
    // ultimi secondi con l'app aperta: basta il bip; l'avviso in attesa (anche se per un'ora diversa) diventa silenzioso
    var quietMs=topic.indexOf('push:')===0?PUSH_QUIET_MS:NTFY_QUIET_MS;
    if(visible&&end-now<=quietMs){if(_ntfy.pending)_ntfyQuiet();return;}
    if(!same||_ntfy.quiet)_ntfySchedule(end); // nuovo recupero, tempo cambiato, o app chiusa dopo il silenziamento
  }catch(e){console.warn('ntfy sync:',e);}
}
// Bip di fine recupero: non suona se per questo recupero e' in arrivo la notifica con suono
// (suona invece se quella notifica non e' riuscita ad arrivare a ntfy)
function _timerEndBeep(){
  var notifOk=!(_ntfy.failed&&_ntfy.req&&_ntfy.req.kind==='loud');
  if(_notifTarget()&&_ntfy.lastEnd&&_restEndTime&&Math.abs(_ntfy.lastEnd-_restEndTime)<1500&&!_ntfy.lastQuiet&&notifOk)return;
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
    .then(function(r){ping(r.ok?'Prova inviata: controlla l\'app ntfy':'Errore ntfy ('+r.status+')',r.ok?'ok':'err');})
    .catch(function(){ping('Impossibile contattare ntfy.sh (sei online?)','err');});
}
// ══ RECUPERO GENERALE (barra in alto) ══
function updateRestBar(){
  _ntfySync();
  _renderMini();
  try{
    var bar=document.getElementById('rest-bar');
    if(!bar)return;
    var state=_restState();
    bar.className='rest-bar '+state;
    var numEl=document.getElementById('rest-num');
    if(numEl){numEl.textContent=fmtSec(Math.max(0,_restSec));numEl.className='rest-num '+state;}
    var pct=_restTotal>0?Math.max(0,Math.round((_restSec/_restTotal)*100)):0;
    var prog=document.getElementById('rest-prog');
    if(prog){prog.style.width=pct+'%';prog.style.background=state==='running'?'var(--or)':state==='done'?'var(--gn)':'var(--mu)';}
    var togBtn=bar.querySelector('[data-a="rest-toggle"]');
    if(togBtn){togBtn.textContent=_restLabel(state);togBtn.className='rest-toggle-btn '+state;}
    bar.querySelectorAll('.rest-preset-btn').forEach(function(b){b.classList.toggle('sel',+b.dataset.sec===_lastPreset);});
    _updateRestFullscreen();
  }catch(err){}
}
function restToggle(){
  // Se c'è un ex timer attivo (running o in pausa), delega a lui
  if(_activeExTimerKey!==null&&_exTimers[_activeExTimerKey]){
    stopExTimer(_activeExTimerKey);
    return;
  }
  if(_restSec<=0){
    // Reset
    _restSec=_lastPreset;_restRunning=false;
    clearInterval(_restInterval);_restInterval=null;
    updateRestBar();return;
  }
  _restRunning=!_restRunning;
  if(_restRunning){
    _restEndTime=Date.now()+(_restSec*1000);
    _acquireWakeLock(); // WakeLock: schermo acceso durante rest
    // Auto-fullscreen se impostazione attiva (mode rest)
    if(S.settings&&S.settings.fullscreenOnRest){
      setTimeout(function(){
        if(!document.getElementById('rest-fs-overlay'))openTimerFullscreen('rest',-1);
      },120);
    }
    _restStartInterval();
  } else {
    clearInterval(_restInterval);_restInterval=null;
  }
  updateRestBar();
}
// Tempo scelto nella barra (30s, 1m... o minuti e secondi). Con un recupero in corso o in pausa vale per QUEL
// recupero, che riparte dal tempo scelto (come +15/-15); senza recupero in corso prepara il prossimo.
function restPreset(sec){
  _lastPreset=sec;
  var k=_activeExTimerKey,t=k!==null?_exTimers[k]:null;
  if(t){
    t.sec=sec;t.total=sec;
    if(t.running){t.endTime=Date.now()+sec*1000;_restEndTime=t.endTime;}
    _restSec=sec;_restTotal=sec;_restRunning=t.running;
    updateExTimerDisplay(k);updateRestBar();_updateRestFullscreen();
    return;
  }
  // recupero libero in corso: continua, con il nuovo tempo (come per quello di un esercizio)
  if(_restRunning){_restSec=sec;_restTotal=sec;_restEndTime=Date.now()+sec*1000;updateRestBar();return;}
  _restSec=sec;_restTotal=sec;
  clearInterval(_restInterval);_restInterval=null;_restRunning=false;
  updateRestBar();
}
// Durata scelta con minuti e secondi nella barra (almeno 5 secondi)
function restMinSec(){
  var v=minSecVal('rest-ms');
  if(v<5){v=5;var b=document.getElementById('rest-ms');if(b){b.dataset.sec='5';var bv=b.querySelector('.ms-v');(bv||b).textContent=fmtMinSec(5);}}
  restPreset(v);
}
function restAdjust(delta){
  // Delega all'ex timer attivo (running o paused) se esiste
  if(_activeExTimerKey!==null&&_exTimers[_activeExTimerKey]){
    adjustExTimer(_activeExTimerKey,delta);return;
  }
  _restSec=Math.max(5,_restSec+delta);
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
  _restSec=0;_restRunning=false;
  clearInterval(_restInterval);_restInterval=null;
  if(_fsMode==='rest'||_fsMode===null)closeTimerFullscreen();
  updateRestBar();
  _releaseWakeLock();
  _timerEndBeep();
  if(navigator.vibrate)navigator.vibrate([100,50,100,50,200]);
  var bar=document.getElementById('rest-bar');
  if(bar){bar.classList.add('flash');setTimeout(function(){bar.classList.remove('flash');},900);}
  ping('Recupero finito');
}
function fmtSecRec(sec){
  if(!sec||sec==='')return '';
  var m=Math.floor(sec/60),s=sec%60;
  return m? m+(s?'\u003A'+s.toString().padStart(2,'0'):' min') : sec+'s';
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
    updateExTimerDisplay(_activeExTimerKey);
    _activeExTimerKey=null;
  }
  _releaseWakeLock();
  _restRunning=false;_restSec=0;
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
  if(tb)tb.textContent=isRun?'Pausa':(curSec<=0?'Fatto':((curSec<curTotal||(isEx?_activeExTimerKey===_fsEi:_restState()==='paused'))?'Riprendi':'Avvia'));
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
  if(!('wakeLock' in navigator))return;
  navigator.wakeLock.request('screen')
    .then(function(wl){
      _wakeLock=wl;
      _wakeLock.addEventListener('release',function(){_wakeLock=null;});
    })
    .catch(function(){});
}
function _releaseWakeLock(){
  if(_wakeLock){_wakeLock.release().catch(function(){});_wakeLock=null;}
}
