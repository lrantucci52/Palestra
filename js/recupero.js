// GymBoard — Recupero: barra e timer degli esercizi, schermo intero, suono, schermo acceso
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
      '<button type="button" class="rest-t" id="rest-ms" data-sec="'+T+'" data-lbl="Recupero" data-onch="restMinSec" data-a="rotelle" aria-label="'+lt+'"><span class="ms-v">'+fmtDur(T)+'</span>'+chev+'</button>':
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
      (minsec?'<button type="button" class="rest-ms" id="rest-ms" data-sec="'+base+'" data-lbl="Recupero" data-onch="restMinSec" data-a="rotelle" aria-label="Recupero: '+_minSecLbl(base)+'. Tocca per cambiarlo">'+
        ic('timer')+'<span class="rest-ms-l">Recupero</span><span class="ms-v">'+fmtDur(base)+'</span><span class="rest-ms-c" aria-hidden="true">'+ic('chevdown')+'</span></button>':
      _presetsHTML(base))+
      '<button type="button" class="rest-adj sm" data-a="rest-skip" aria-label="Salta il recupero">'+ic('skip')+'<span class="rest-tx">Salta</span></button>'+
      '<button type="button" class="rest-adj sm" data-a="rest-schermo" aria-label="Timer a schermo intero">'+ic('expand')+'<span class="rest-tx">Schermo intero</span></button>'+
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
// Timer a schermo intero: −15, Pausa, +15 (del recupero o del timer dell'esercizio)
function _fsTempo(d){if(_fsMode==='ex')adjustExTimer(_fsEi,d);else restAdjust(d);}
function _fsPausa(){if(_fsMode==='ex')stopExTimer(_fsEi);else restToggle();}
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
  var ov=document.createElement('div');
  ov.id='rest-fs-overlay';
  ov.className='fs-ov';
  ov.innerHTML=
    '<button class="fs-close" data-a="fs-riduci" aria-label="Riduci il timer">'+ic('chevdown')+'</button>'+
    '<div class="fs-title">'+esc(title)+'</div>'+
    '<div id="rest-fs-num" class="fs-num" role="timer">'+fmtSec(Math.max(0,curSec))+'</div>'+
    '<div class="fs-track"><div id="rest-fs-prog" class="fs-fill" style="width:'+pct+'%"></div></div>'+
    '<div class="fs-ctrl">'+
      '<button class="fs-adj" data-a="fs-meno" aria-label="Meno 15 secondi">−15</button>'+
      '<button class="fs-tog" data-a="fs-pausa" id="rest-fs-toggle">'+(isRun?'Pausa':'Avvia')+'</button>'+
      '<button class="fs-adj" data-a="fs-piu" aria-label="Più 15 secondi">+15</button>'+
    '</div>'+
    '<button class="fs-skip" data-a="rest-skip">Salta il recupero</button>';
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
