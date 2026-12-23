// GymBoard — Avvio: collegamento degli eventi e avvio dell'app (eseguito per ultimo, quando tutte le funzioni esistono)
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// Verifica disponibilità localStorage all'avvio
(function(){
  try{localStorage.setItem('__test__','1');localStorage.removeItem('__test__');}
  catch(e){
    // tema e installazione si avviano piu' sotto comunque: qui basta l'avviso
    document.addEventListener('DOMContentLoaded',function(){
      ping('Memoria non disponibile: i dati non verranno salvati','err');
    });
  }
})();
_testoIphone();
load();
migrateEsDb();
_lastPreset=S.settings&&S.settings.restTimer?S.settings.restTimer:90;
_restTotal=_lastPreset;
_restSec=_lastPreset;
// ══════════════════════════════════════════
// CLICK HANDLER — unico punto di controllo
// ══════════════════════════════════════════
document.addEventListener('click',function(e){
  try{
    // Home in modifica (i widget tremano): un tocco fuori dai widget e dai comandi esce, come sull'iPhone
    if(document.body.classList.contains('home-edit')&&curPage==='home'&&!e.target.closest('.wg,.mo,.bot-nav,#home-fine,#home-piede')){homeEdit(false);return;}
    // Navigazione — qualunque elemento con data-pg
    var nav=e.target.closest('[data-pg]');
    if(nav&&!e.target.closest('[data-a]')){go(nav.dataset.pg);return;}
    // Color picker
    var co=e.target.closest('.co');
    if(co&&co.closest('#g-cpc')){
      document.querySelectorAll('#g-cpc .co').forEach(function(c){c.classList.toggle('sel',c===co);c.setAttribute('aria-checked',c===co?'true':'false');});
      return;
    }
    // Azioni
    var btn=e.target.closest('[data-a]');if(!btn)return;
    var a=btn.dataset.a;
    var id=btn.dataset.id||'';
    if(navigator.vibrate)navigator.vibrate(6);
    if(a==='open-giorno'){openGiorno(id);}
    else if(a==='save-giorno'){saveGiorno();}
    else if(a==='del-giorno'){delGiorno(id);}
    else if(a==='gio-annulla'){gioAnnulla();}
    else if(a==='gio-campi'){gioCampi(true);}
    else if(a==='toggle-es'){toggleEs(+btn.dataset.ei);}
    else if(a==='open-esercizio'){openEsercizio(btn.dataset.gid||'',id);}
    else if(a==='add-es'){aggiungiEs(btn.dataset.tipo||'');}
    else if(a==='add-scheda'){aggiungiScheda();}
    else if(a==='toggle-cardio'){toggleCardio(+btn.dataset.ei);}
    else if(a==='toggle-stretch'){toggleStretch(+btn.dataset.ei);}
    else if(a==='st-voce'){stVoce(+btn.dataset.ei,+btn.dataset.vi);}
    else if(a==='st-tempo'){stTempo(+btn.dataset.ei,+btn.dataset.vi);}
    else if(a==='ult-copia'){_ultCopia(+btn.dataset.ei,+btn.dataset.li);}
    else if(a==='ci-giro'){ciGiro(id);}
    else if(a==='ci-tempo'){ciTempo(+btn.dataset.ei,+btn.dataset.si);}
    else if(a==='ci-add-giro'){ciAggiungiGiro(+btn.dataset.ei);}
    else if(a==='open-cardio'){openCardio(btn.dataset.gid||'',id);}
    else if(a==='open-stretch'){openStretch(btn.dataset.gid||'',id);}
    else if(a==='open-circuito'){openCircuito(btn.dataset.gid||'',id);}
    else if(a==='save-cardio'){saveCardio();}
    else if(a==='save-stretch'){saveStretch();}
    else if(a==='save-circuito'){saveCircuito();}
    else if(a==='del-cardio'){delCardio();}
    else if(a==='del-stretch'){delStretch();}
    else if(a==='del-circuito'){delCircuito();}
    else if(a==='save-esercizio'){saveEsercizio();}
    else if(a==='save-altro'){salvaAltro();}
    else if(a==='del-esercizio'){var _sei=document.getElementById('es-sess-ei');if(_sess&&_sei&&_sei.value!==''&&+_sei.value>=0)togliEs(+_sei.value);else delEsercizio(id);}
    else if(a==='togli-es'){togliEs(+btn.dataset.ei);}
    else if(a==='start-session'){startSession(id);}
    else if(a==='toggle-set'){if(!_autoAppena('s:'+btn.dataset.ei+':'+btn.dataset.si))toggleSet(+btn.dataset.ei,+btn.dataset.si);}
    else if(a==='toggle-drop'){if(!_autoAppena('d:'+btn.dataset.ei+':'+btn.dataset.si+':'+btn.dataset.di))toggleDrop(+btn.dataset.ei,+btn.dataset.si,+btn.dataset.di);}
    else if(a==='toggle-warmup'){if(!_autoAppena('w:'+btn.dataset.ei+':'+btn.dataset.wi))toggleWarmupSet(+btn.dataset.ei,+btn.dataset.wi);}
    else if(a==='add-set'){addSet(+btn.dataset.ei);}
    else if(a==='end-session'){endSession();}
    else if(a==='cancel-session'){cancelSession();}
    else if(a==='save-session'){var _ssBtn=btn;if(!_lockSubmit(_ssBtn))return;saveSession();}
    else if(a==='rest-toggle'){restToggle();}
    else if(a==='rest-skip'){restSkip();}
    else if(a==='rest-preset'){restPreset(+btn.dataset.sec);}
    else if(a==='rest-plus'){restAdjust(+15);}
    else if(a==='rest-minus'){restAdjust(-15);}
    else if(a==='rest-tempo'){restTempo();}
    else if(a==='es-nota'){esNota(+btn.dataset.ei);}
    else if(a==='ci-info'){ciInfo(btn);}
    else if(a==='open-storico-detail'){openStoricoDetail(id);}
    else if(a==='del-sessione'){delSessione(id);}
    else if(a==='sd-modifica'){sdModifica();}
    else if(a==='sd-annulla'){openStoricoDetail(_sdId);}
    else if(a==='sd-salva'){sdSalva();}
    else if(a==='sd-aggiungi'){sdAggiungi(+btn.dataset.ei);}
    else if(a==='sd-togli'){sdTogli(btn);}
    else if(a==='close-mo'){closeMo();}
    else if(a==='open-settings'){openSettings();renderEsDb();renderPresaDb();}
    else if(a==='save-settings'){saveSettings();}
    else if(a==='export-data'){exportData();}
    else if(a==='open-programmi'){openProgrammi();}
    else if(a==='switch-programma'){switchProgramma(id);}
    else if(a==='edit-programma'){closeMo();setTimeout(()=>openEditProgramma(id),50);}
    else if(a==='add-programma'){closeMo();setTimeout(()=>openEditProgramma(''),50);}
    else if(a==='save-programma'){saveProgramma();}
    else if(a==='del-programma'){delProgramma();}
    else if(a==='export-csv'){exportCSV();}
    else if(a==='import-data'){document.getElementById('import-file-input').click();}
    else if(a==='sess-edit-es'){openSessEditEs(+btn.dataset.ei);}
    else if(a==='sess-min'){_sessScendi();}
    else if(a==='sess-max'){restoreSession();}
    else if(a==='peso-back'){go(_pesoFrom);}
    else if(a==='set-pnl'){setPnl(id);}
    else if(a==='set-back'){setPnl(_setSu());}
    else if(a==='inf'){infApri(id,btn);}
    else if(a==='open-settings-profilo'){openSettings('profilo');}
    else if(a==='home-avatar'){if(_profTutti().length>1&&!_sess&&!_profBozza())psMostra(true);else openSettings('profilo');}
    else if(a==='home-vai'){homeVai(id);}
    else if(a==='home-widget'){openHomeWidget();}
    else if(a==='home-fine'){homeEdit(false);}
    else if(a==='home-w-togli'){homeWTogli(id);}
    else if(a==='bk-prima'){_primaChiedi();}
    else if(a==='bk-pw'){_bkPwApri('nuova');}
    else if(a==='azzera'){azzeraChiedi();}
  }catch(err){console.error('click handler error:',err);}
});
// Tab progressi
document.addEventListener('click',function(e){
  var tab=e.target.closest('.p-tab');
  if(!tab)return;
  var pg=tab.closest('.pg');if(!pg)return;
  pg.querySelectorAll('.p-tab').forEach(function(t){t.classList.remove('on');t.setAttribute('aria-selected','false');});
  pg.querySelectorAll('.p-pnl').forEach(function(p){p.classList.remove('on');});
  tab.classList.add('on');tab.setAttribute('aria-selected','true');
  var pnl=document.getElementById('pnl-'+tab.dataset.ptab);
  if(pnl)pnl.classList.add('on');
  // Lazy render analytics tabs
  if(tab.dataset.ptab==='volume')renderVolume();
  else if(tab.dataset.ptab==='frequenza')renderFrequenza();
  else if(tab.dataset.ptab==='1rm'){var rs=document.getElementById('rm-sel');if(rs&&rs.value)render1RM(rs.value);}
  else if(tab.dataset.ptab==='heatmap')renderCalendario();
});
// Chiudi modal cliccando fuori (con modifiche non salvate prima si chiede)
document.querySelectorAll('.mo').forEach(function(m){
  m.addEventListener('click',function(e){if(e.target===m)_moChiudiFuori(m);});
});
// ══════════════════════════════════════════
// INIT
// ══════════════════════════════════════════
try{renderHome();}catch(e){console.error('init error:',e);}
try{_navPill('home');}catch(e){}
try{_initHomeTouch();}catch(e){console.error('home touch init:',e);}
try{_initSheetPull();}catch(e){console.error('sheet pull init:',e);}
try{_initMoTastiera();}catch(e){console.error('mo tastiera init:',e);}
try{_initSetBordo();}catch(e){console.error('set bordo init:',e);}
try{_bkInit();}catch(e){console.error('backup init:',e);}
try{_syInit();}catch(e){console.error('account init:',e);}
window.addEventListener('resize',function(){_navPill();_statsAdatta();});
// una riga di numeri nuova (pagina, foglio, widget) si adatta appena compare
try{new MutationObserver(function(ms){
  for(var i=0;i<ms.length;i++)for(var j=0,ns=ms[i].addedNodes;j<ns.length;j++){var n=ns[j];
    if(n.nodeType===1&&(n.matches('.stats,.sum-stats')||n.querySelector('.stats,.sum-stats'))){_statsAdatta();return;}}
}).observe(document.body,{childList:true,subtree:true});_statsAdatta();}catch(e){}
// Applica il tema salvato e il manifest PWA all'avvio
try{_initTheme();}catch(e){console.error('theme init:',e);}
try{_initPWA();}catch(e){console.error('pwa init:',e);}
try{_pushRefresh();}catch(e){console.error('push init:',e);}
try{bvMostra();}catch(e){console.error('benvenuto:',e);}
try{psMostra();}catch(e){console.error('profili:',e);}
try{nvMostra();}catch(e){console.error('novita:',e);}
try{_initAutoSpunta();}catch(e){console.error('spunta automatica:',e);}
try{_initPiuMeno();}catch(e){console.error('pulsanti + e -:',e);}
// campi dei pesi (data-dec): solo cifre e una virgola, prima dei loro oninput (fase di cattura)
document.addEventListener('input',function(e){var t=e.target;if(t&&t.hasAttribute&&t.hasAttribute('data-dec'))_numIn(t);},true);
// minuti e ripetizioni dello stretching (data-int): la virgola e il punto non si scrivono (incollato "8,5" diventa 8)
document.addEventListener('input',function(e){var t=e.target;if(t&&t.hasAttribute&&t.hasAttribute('data-int'))_intIn(t);},true);
// serie e ripetizioni previste, giri e secondi (data-num, v66): solo cifre, con la tastiera dei numeri
document.addEventListener('input',function(e){var t=e.target;if(t&&t.hasAttribute&&t.hasAttribute('data-num'))_digits(t);},true);
// niente zoom (iPhone): pizzico con due dita (gesture* di Safari) e doppio tocco veloce fermati in tutta l'app;
// il doppio tocco lo ferma gia' il CSS (touch-action: manipulation), questo e' per Safari che a volte lo ignora
['gesturestart','gesturechange','gestureend'].forEach(function(t){document.addEventListener(t,function(e){e.preventDefault();},{passive:false});});
document.addEventListener('dblclick',function(e){e.preventDefault();},{passive:false});
// Sfondo fermo (v52): su iPhone il dito su un foglio, un pannello, un avviso o una barra fissa senza niente da scorrere
// faceva scorrere la pagina dietro (Impostazioni aperte sull'elenco delle categorie). Al primo movimento (dopo iOS non
// lo restituisce): se tra il dito e lo strato in primo piano nessuna parte scorre in quella direzione, il movimento si
// ferma. Le parti che scorrono hanno overscroll-behavior: arrivate in fondo non passano il gesto alla pagina.
// (overflow:hidden sul body non basta: nell'app installata dalla Home iOS lo ignora, WebKit bug 259568)
var SOPRA='.mo.open,.tp.open,.bv,.fs-ov,#pg-session.on,.bot-nav,.sess-mini,.undo,.notif,.rec-banner,.home-fine';
(function(){
  var x0=0,y0=0,ferma=null;
  var scorre=function(el,su,vert){
    for(var p=el;p&&p.nodeType===1;p=p===su?null:p.parentElement){
      var c=getComputedStyle(p);
      if(vert?/(auto|scroll)/.test(c.overflowY)&&p.scrollHeight>p.clientHeight+1:/(auto|scroll)/.test(c.overflowX)&&p.scrollWidth>p.clientWidth+1)return true;
    }
    return false;
  };
  document.addEventListener('touchstart',function(e){
    ferma=null;if(e.touches.length===1){x0=e.touches[0].clientX;y0=e.touches[0].clientY;}
  },{passive:true,capture:true});
  document.addEventListener('touchmove',function(e){
    if(e.touches.length!==1)return;
    if(ferma===null){
      var t=e.touches[0],dx=t.clientX-x0,dy=t.clientY-y0;if(!dx&&!dy)return;
      var el=e.target&&e.target.nodeType===1?e.target:e.target&&e.target.parentElement,su=el&&el.closest(SOPRA);
      // nel campo in cui si sta scrivendo il dito sposta il cursore o seleziona, sul cursore del volume lo trascina:
      // si lascia fare all'iPhone (fermato, il cursore del volume non si muoverebbe)
      ferma=!!su&&!(el===document.activeElement&&_isTyping(el))&&!(el.type==='range')&&!scorre(el,su,Math.abs(dy)>=Math.abs(dx));
    }
    if(ferma&&e.cancelable)e.preventDefault();
  },{passive:false});
})();
// ── Keyboard shortcuts ──
document.addEventListener('keydown',function(e){
  // Righe e voci "a pulsante": Invio/Spazio come un tocco
  if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.getAttribute&&/^(button|radio)$/.test(e.target.getAttribute('role')||'')){e.preventDefault();e.target.click();return;}
  // Tab con un foglio aperto (anche rotelle e pannello + e −): si resta nel foglio (non si finisce sui comandi della pagina o di un altro foglio sotto)
  if(e.key==='Tab'){
    var _top=document.querySelector('.tp.open')||document.querySelector('.mo.mo-su.open')||[].slice.call(document.querySelectorAll('.mo.open')).pop();
    if(_top){
      var _f=[].slice.call(_top.querySelectorAll('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])')).filter(function(x){return !x.disabled&&x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden';});
      if(_f.length){
        var _i=_f.indexOf(document.activeElement);
        if(e.shiftKey&&_i<=0){e.preventDefault();_f[_f.length-1].focus();}
        else if(!e.shiftKey&&(_i<0||_i===_f.length-1)){e.preventDefault();_f[0].focus();}
      }
      return;
    }
  }
  // Esc chiude sempre il foglio aperto, anche mentre si scrive in un campo
  // (sulla domanda "Ignorare le modifiche?" Esc vale "Continua a modificare")
  if(e.key==='Escape'){
    var _su=document.querySelector('.mo.mo-su.open');if(_su){e.preventDefault();_su.classList.remove('open','mo-su');return;}
    var _mo=[].slice.call(document.querySelectorAll('.mo.open')).pop();if(_mo){e.preventDefault();if(_mo.classList.contains('mo-alert'))_alertAnnulla(_mo);else if(_mo.id==='mo-giorno')gioAnnulla();else closeMo();return;}
  }
  // nei campi e sui pulsanti (es. Fine) Invio e Spazio fanno la loro cosa normale
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT'||e.target.tagName==='BUTTON')return;
  // Esc senza modal aperto
  if(e.key==='Escape'){if(document.body.classList.contains('home-edit'))homeEdit(false);else closeMo();return;}
  // Space = play/pause rest timer (solo in sessione)
  if(e.key===' '&&document.getElementById('pg-session').classList.contains('on')){
    e.preventDefault();restToggle();return;
  }
  // Enter = completa prima serie non completata
  if(e.key==='Enter'&&document.getElementById('pg-session').classList.contains('on')){
    e.preventDefault();
    // la prima serie da fare tra quelle visibili (non negli esercizi chiusi)
    var firstBtn=[...document.querySelectorAll('#pg-session [data-a="toggle-set"]:not(.on)')].find(function(b){return b.offsetParent!==null;});
    if(firstBtn){firstBtn.click();}
  }
});
document.addEventListener('touchstart', _unlockAudioElement, {once: true, passive: true});
document.addEventListener('click', _unlockAudioElement, {once: true, passive: true});
// ══ VISIBILITYCHANGE ══
var _giornoVisto=today();
document.addEventListener('visibilitychange',function(){
  if(document.hidden){
    // App va in background → salva subito e assicura la notifica di fine recupero
    quickSaveSession();
    _ntfySync();
    return;
  }
  // ── App torna in primo piano ──
  // giorno cambiato mentre era chiusa (es. aperta la mattina dopo): data, "oggi/ieri" e settimana si ridisegnano
  if(today()!==_giornoVisto){_giornoVisto=today();try{renderAll();}catch(x){}}
  // dimensione del testo dell'iPhone cambiata intanto: le scritte seguono da sole, i grafici si ridisegnano
  if(_testoIphone()&&!_sess&&!document.querySelector('.mo.open')){try{renderAll();}catch(x){}}
  // Aggiorna session timer display subito (sync)
  if(_sess&&_sessStartTime>0){
    _sessSec=Math.floor((Date.now()-_sessStartTime)/1000);
    var _ste=document.getElementById('sess-timer');
    if(_ste)_ste.textContent=fmtSec(_sessSec);
  }
  // Recuperi finiti mentre l'app era in background (l'iPhone ferma i timer interni):
  // stessa chiusura che a schermo acceso, con un solo suono e una sola vibrazione
  var _now=Date.now(),_active=null;
  Object.keys(_exTimers).forEach(function(k){
    var _t=_exTimers[k];
    if(!_t||!_t.running)return;
    _t.sec=Math.max(0,Math.round((_t.endTime-_now)/1000));
    if(_t.sec<=0)_exFinish(_t,+k,true);
    else _active=_t;
  });
  if(_active){
    _restSec=_active.sec;_restRunning=true;_restEndTime=_active.endTime;
    updateRestBar();
  } else if(_restRunning&&_restEndTime>0){
    _restSec=Math.max(0,Math.round((_restEndTime-_now)/1000));
    if(_restSec<=0)_restFinish();else updateRestBar();
  }
});
// Tastiera: barra in basso nascosta mentre si scrive in un campo
// GymBoard aperta in due finestre (o schede): quando l'altra salva, qui si rileggono i dati,
// cosi' il prossimo salvataggio di questa finestra non cancella quello che l'altra ha appena scritto
window.addEventListener('storage',function(e){
  // l'altra finestra ha cambiato profilo: anche qui (con un allenamento in corso non si puo': la bozza lo impedisce)
  // (i fogli aperti si chiudono: mostrano i dati dell'altro profilo, e salvandoli finirebbero in questo)
  if(e.key===PROF_KEY){var _pc=S===R?PROF_PRINC:(R.profili.filter(function(p){return p.dati===S;})[0]||{}).id;if(_pc===_profAttivo())return;
    if(!_sess){try{_gio=null;for(var i=0;i<4&&document.querySelector('.mo.open');i++)closeMo();if(typeof psChiudi==='function')psChiudi();load();_dataVer++;renderAll();}catch(x){}}return;}
  if(e.key!==KEY)return;
  // l'altra finestra ha cancellato tutti i dati (Impostazioni › Backup): si riparte da capo anche qui,
  // altrimenti il prossimo salvataggio di questa finestra rimetterebbe i dati vecchi
  if(e.newValue==null){if(!_azzerato){_sess=null;_azzerato=true;location.reload();}return;}
  // _dataVer: chi aveva letto i dati prima (sincronizzazione in corso, Impostazioni aperte) sa che sono cambiati
  // giorno aperto: "Annulla" non puo' piu' rimettere tutti i dati di prima (ci sono quelli dell'altra finestra)
  try{load();_dataVer++;if(_gio)_gio.prima=null;renderAll();}catch(x){}
});
document.addEventListener('focusin',function(e){if(_isTyping(e.target))document.body.classList.add('kb-on');});
document.addEventListener('focusout',_kbCheck);
// Allenamento: pillola col peso dell'ultima volta sul campo kg vuoto (scompare scrivendo o lasciando il campo)
document.addEventListener('focusin',function(e){if(e.target.matches&&e.target.matches('#pg-session input[data-kg]'))_kgSugMostra(e.target);});
document.addEventListener('focusout',function(e){if(_kgSug&&e.target===_kgSug.inp)_kgSugVia();});
document.addEventListener('input',function(e){if(_kgSug&&e.target===_kgSug.inp)_kgSugVia();});
document.addEventListener('click',_kbCheck);
// torna la connessione: ripete subito l'eventuale richiesta a ntfy non arrivata
window.addEventListener('online',function(){_ntfyRetry();});
// pagehide: più affidabile di beforeunload su iOS
window.addEventListener('pagehide',function(){quickSaveSession();});
// Lancia dopo che la pagina è visibile
setTimeout(_checkRecovery,800);
// Listener input file
document.addEventListener('DOMContentLoaded',function(){
  var inp=document.getElementById('import-file-input');
  if(inp)inp.addEventListener('change',function(){
    if(this.files&&this.files[0])importData(this.files[0]);
    this.value='';
  });
});
// dopo un trascinamento il dito che si alza non deve aprire l'esercizio
document.addEventListener('click',function(e){
  if(Date.now()<_sdBlockClick){e.stopPropagation();e.preventDefault();}
},true);
// ══ SWIPE SERIE (destra = completa) ══
(function(){
  var _sx=0,_sy=0,_el=null,_locked=false;
  document.addEventListener('touchstart',function(e){
    var row=e.target.closest('.set-row-swipe');
    if(!row){_el=null;return;}
    _sx=e.touches[0].clientX;_sy=e.touches[0].clientY;
    _el=row;_locked=false;
    row.classList.add('swiping');
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(!_el)return;
    var dx=e.touches[0].clientX-_sx;
    var dy=e.touches[0].clientY-_sy;
    if(!_locked){
      if(Math.abs(dy)>Math.abs(dx)){_el.style.transform='';_el.classList.remove('swiping');_el=null;return;}
      _locked=true;
    }
    if(dx>0)_el.style.transform='translateX('+Math.min(dx,90)+'px)';
  },{passive:true});
  document.addEventListener('touchend',function(e){
    if(!_el)return;
    var dx=e.changedTouches[0].clientX-_sx;
    var row=_el;_el=null;
    row.classList.remove('swiping');
    // solo per segnare una serie da fare: una serie gia' fatta non si toglie con un dito che scorre (si toglie con la spunta)
    if(dx>60&&!row.classList.contains('done')){
      var ei=parseInt(row.dataset.ei),si=parseInt(row.dataset.si);
      row.classList.add('swipe-done');
      setTimeout(function(){row.classList.remove('swipe-done');row.style.transform='';},300);
      toggleSet(ei,si);
    } else {
      row.style.transform='';
    }
  },{passive:true});
})();
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='visible'){
    var timerOn=_restRunning||!!_tempo||Object.keys(_exTimers||{}).some(function(k){return _exTimers[k]&&_exTimers[k].running;});
    if(timerOn)_acquireWakeLock();
  }
});
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();_deferredInstall=e;
  var btn=document.getElementById('btn-install-pwa-wrap');
  if(btn)btn.style.display='block';
});
window.addEventListener('appinstalled',function(){
  _deferredInstall=null;
  var btn=document.getElementById('btn-install-pwa-wrap');
  if(btn)btn.style.display='none';
  ping('GymBoard installata','ok');
});
