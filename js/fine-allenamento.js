// GymBoard — Fine allenamento, salvataggio automatico della bozza e ripresa di un allenamento interrotto
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// FINE SESSIONE
// ══════════════════════════════════════════
function endSession(){
  if(!_sess)return;
  // Non fermare cronometro/timer/autosalvataggio qui: se l'utente preme "Annulla"
  // nel riepilogo, la sessione deve continuare. Lo stop avviene in saveSession/cancelSession.
  closeTimerFullscreen();
  if(_sessStartTime)_sessSec=Math.max(0,Math.floor((Date.now()-_sessStartTime)/1000));
  _sess.durata=Math.round(_sessSec/60)||1;
  const totSerie=_sess.esercizi.reduce(function(a,e){return a+e.serie.filter(function(s){return s.completata;}).length;},0);
  const nCardio=_sess.esercizi.filter(function(e){return (isCardio(e)&&e.completata)||(isStretch(e)&&_stFatto(e));}).length;   // cardio e stretching fatti
  const totEs=_sess.esercizi.filter(function(e){return e.serie.some(function(s){return s.completata;});}).length+nCardio;
  var totVol=sessVolume(_sess); // drop compresi, come in Storico e Progressi
  var esRiep='';_newPRs=[];
  // Peso massimo dell'ultima volta (storico secondo il programma in uso, come in "Ultima volta")
  function _prevMax(hist){
    for(var k=0;k<hist.length;k++){
      var pm=esRecordKg([hist[k]]);if(pm>0)return pm;
    }
    return null;
  }
  _sess.esercizi.forEach(function(e){
    if(isCardio(e)){
      if(e.completata)esRiep+='<div class="cell"><div class="cell-l"><div class="cell-t">'+esc(e.nome)+'<span class="pill cd">'+ic('cuore')+'Cardio</span></div><div class="cell-s">'+esc(_cardioTesto(e)||'Fatto')+'</div></div></div>';
      return;
    }
    if(isStretch(e)){
      if(_stFatto(e))esRiep+='<div class="cell"><div class="cell-l"><div class="cell-t st-t">'+_stIc()+esc(e.nome)+'</div><div class="cell-s">'+esc(_stTesto(e)||'Fatto')+'</div></div></div>';
      return;
    }
    var cs=e.serie.filter(function(s){return s.completata&&s.peso>0&&!s.warmup;});
    if(!cs.length)return;
    var curMax=Math.max.apply(null,cs.map(function(s){return parseFloat(String(s.peso).replace(',','.'))||0;}));
    var storedPR=S.pr&&S.pr[e.esercizioId]?S.pr[e.esercizioId].peso:null;
    var _hist=esHistory(e.esercizioId,e.nome,e.presa),_histMax=esRecordKg(_hist);
    var isPR=curMax>0&&curMax>_histMax&&(storedPR===null||curMax>storedPR);
    // rispetto all'ultima volta con lo stesso schema (serie × ripetizioni previste, come "Ultima volta"), anche in un
    // altro giorno; se non c'e', l'ultima volta comunque (come "Ultima volta": in tutti i giorni del programma)
    var _un=esHistory(e.esercizioId,e.nome,e.presa,true),_ug=_stessoSchema(_un,e.target);
    var prevMax=_prevMax(_ug.length?_ug:_schemaKey(e.target)?_un:_hist);
    if(prevMax===null)prevMax=_prevMax(_un.length?_un:_hist);
    // mai fatto con questo schema e l'ultima volta con un altro (noto): i kg non si confrontano (schemi mai mischiati)
    var _ul=!_ug.length&&_schemaKey(e.target)?_un.find(function(h){return (h.ex.serie||[]).length;}):null;
    var _nuovoSchema=!!(_ul&&_schemaKey(_ul.ex.target));
    // nuovo = batte un peso gia' fatto (come la pillola "Record" qui sotto); la prima volta il record si salva ma non si annuncia
    if(isPR)_newPRs.push({id:e.esercizioId,nome:e.nome,peso:curMax,nuovo:_prevMax(_hist)!==null});
    var tr;
    if(prevMax===null)tr='<span class="trend eq">Prima volta</span>';
    else if(_nuovoSchema)tr='<span class="trend eq">Nuovo schema</span>';
    else{var df=+(curMax-prevMax).toFixed(2);
      tr=df>0?'<span class="trend up">+'+fmtKg(df)+' kg</span>':df<0?'<span class="trend dn">−'+fmtKg(-df)+' kg</span>':'<span class="trend eq">Come l’ultima volta</span>';}
    var sub=_kgTesto(curMax,e.corpoLibero)+' kg il peso massimo';   // a corpo libero "+10 kg" (il peso aggiunto)
    var _objKg=e.obiettivo&&+e.obiettivo>0?+e.obiettivo:null;
    if(_objKg&&curMax>0){var _pct=Math.round((curMax/_objKg)*100);sub+=_pct>=100?', obiettivo raggiunto':', '+_pct+'% dell’obiettivo di '+fmtKg(_objKg)+' kg';}
    esRiep+='<div class="cell"><div class="cell-l"><div class="cell-t">'+esc(e.nome)+(isPR&&prevMax!==null?'<span class="pill or">Record</span>':'')+'</div><div class="cell-s">'+sub+'</div></div>'+tr+'</div>';
  });
  var _volTxt=totVol>=1000?fmtKg(Math.round(totVol/100)/10)+' t':Math.round(totVol)+' kg';
  const el=document.getElementById('session-end-summary');
  if(el)el.innerHTML=
    '<div class="sum-stats">'+
      '<div class="stat"><div class="stat-v">'+_sess.durata+'</div><div class="stat-l">'+(_sess.durata===1?'Minuto':'Minuti')+'</div></div>'+
      '<div class="stat"><div class="stat-v">'+totEs+'</div><div class="stat-l">'+(totEs===1?'Esercizio':'Esercizi')+'</div></div>'+
      '<div class="stat"><div class="stat-v">'+totSerie+'</div><div class="stat-l">Serie</div></div>'+
      (totVol>0?'<div class="stat"><div class="stat-v">'+_volTxt.replace(/ (kg|t)$/,'<span class="stat-u"> $1</span>')+'</div><div class="stat-l">Volume</div></div>':'')+
    '</div>'+
    (esRiep?'<div class="set-h">Rispetto all’ultima volta</div><div class="cells">'+esRiep+'</div>':'')+_aggiunteHTML();
  _aggTutteUI();
  // nessuna serie fatta: prima di salvare si chiede conferma
  // anche le sole serie di riscaldamento contano: l'allenamento non e' vuoto
  var nWu=_sess.esercizi.reduce(function(a,e){return a+(e.warmupSerie||[]).filter(function(w){return w.completata;}).length;},0);
  if(totSerie===0&&!nCardio&&!nWu){
    confirmDel(
      'Allenamento vuoto',
      'Non hai segnato nessuna serie. Vuoi salvarlo comunque?',
      function(){openMo('mo-session-end');},
      'Salva comunque'
    );
  } else {
    openMo('mo-session-end');
  }
}
// Allenamento salvato: si chiude tutto (timer, bozza, pagina)
function _chiudiSessione(){
  _newPRs=[];_tempoVia();
  closeTimerFullscreen();_releaseWakeLock();
  clearAutoSave();_ntfyCancel();_giriAperti={};
  closeMo();
  document.getElementById('pg-session').classList.remove('on');
  _stopSessionTicker();
  clearInterval(_restInterval);_restInterval=null;
  _restRunning=false;_restSec=_lastPreset;
  Object.values(_exTimers).forEach(function(t){clearInterval(t.interval);});_exTimers={};
  _activeExTimerKey=null;_restTotal=_lastPreset;_restFinito=false;_restAperta=false;_restBase=0;_esUltimo=null;
  _sess=null;_sessSec=0;_sessStartTime=0;_renderMini();
}
// Riepilogo: le modifiche dell'allenamento, ognuna con l'interruttore per tenerla nella scheda (spento di base; acceso
// per un esercizio aggiunto con "Tieni nella scheda"); con due o piu' voci, in cima, "Tieni tutte" (accesa = tutte accese)
function _aggiunteHTML(){
  _aggCorrenti=_aggiunte();if(!_aggCorrenti.length)return '';
  var g=giornoById(_sess.schedaId),n=_aggCorrenti.length;
  return '<div class="set-h" id="agg-h">Da tenere nella scheda</div>'+
    '<div class="cells" role="group" aria-labelledby="agg-h">'+
    (n>1?'<div class="cell"><div class="cell-l"><div class="cell-t">Tieni tutte</div></div>'+
      '<label class="sw"><input type="checkbox" id="tieni-tutte" data-ev="change:agg-tutte" aria-label="Tieni tutte nella scheda"/><span class="sw-track"></span><span class="sw-thumb"></span></label></div>':'')+
    _aggCorrenti.map(function(a,i){
    return '<div class="cell"><div class="cell-l"><div class="cell-t">'+esc(a.txt)+'</div><div class="cell-s">'+esc(a.sub)+'</div></div>'+
      '<label class="sw"><input type="checkbox" id="agg-'+i+'"'+(a.on?' checked':'')+' data-i="'+i+'" data-ev="change:agg-cambia" aria-label="'+(a.tipo==='tolto'?'Togli anche dalla scheda: '+esc(a.txt):'Tieni nella scheda: '+esc(a.txt)+', '+esc(a.sub))+'"/><span class="sw-track"></span><span class="sw-thumb"></span></label></div>';
  }).join('')+'</div><div class="hint">Durante l’allenamento hai cambiato queste cose rispetto alla scheda. Attiva quelle da tenere in '+esc((g&&g.nome)||'questo giorno')+' per le prossime volte.</div>';
}
function saveSession(){
  if(!_sess)return;
  // gia' salvato (es. dalla stessa bozza aperta in un'altra finestra): non si aggiunge una seconda volta
  if(_sess.id&&S.sessioni.some(function(x){return x.id===_sess.id;})){_chiudiSessione();renderAll();ping('Allenamento gi\u00e0 salvato');return;}
  // Prima si salva; solo se il salvataggio riesce si chiude l'allenamento e si cancella la bozza.
  // Se non riesce (es. memoria piena) tutto torna com'era: allenamento ancora aperto, bozza intatta, si puo' riprovare.
  var _prima={programmi:JSON.stringify(S.programmi||[]),pr:JSON.stringify(S.pr||{}),n:S.sessioni.length};
  var _nAgg=_applicaAggiunte();   // aggiunte da tenere nella scheda (scelte nel riepilogo)
  var rec=JSON.parse(JSON.stringify(_sess));
  rec.id=_sess.id||uid();
  // programma dell'allenamento (per record e grafici "da questo programma"; resta anche se il giorno si elimina)
  rec.programmaId=_progMappaGiorni()[rec.schedaId]||rec.programmaId||S.programmaAttivoId;
  const noteEl=document.getElementById('session-note');
  rec.note=(noteEl&&noteEl.value.trim())||'';
  rec.ora=Date.now();   // ora del salvataggio: ordina due allenamenti dello stesso giorno anche dopo la sincronizzazione
  if(typeof _newPRs!=='undefined'){_newPRs.forEach(function(pr){if(!S.pr)S.pr={};S.pr[pr.id]={peso:pr.peso,data:rec.data||today()};});}
  var _nPR=typeof _newPRs!=='undefined'?_newPRs.filter(function(p){return p.nuovo!==false;}).length:0;
  var _prMsg=_nPR?(_nPR===1?', 1 nuovo record':', '+_nPR+' nuovi record'):'';
  rec.esercizi.forEach(function(e){delete e.chiuso;delete e.ultima;delete e.lastProg;delete e.lastSchema;delete e.agg;delete e.da;delete e.mat;
    // copia dell'allenamento precedente, record e avvisi: servono solo adesso (v64: un terzo dello spazio di ogni allenamento)
    ['lastSerie','lastPesi','lastData','lastWarmupSerie','lastContrPeak','lastContrPeakSec','recordKg','canIncrease'].forEach(function(k){delete e[k];});
  });delete rec.aggOn;delete rec.da;delete rec.riord;delete rec.tolti;   // aperto/chiuso e "ultima volta" servono solo durante l'allenamento
  S.sessioni.push(rec);
  if(!save()){
    S.sessioni.length=_prima.n;S.programmi=JSON.parse(_prima.programmi);S.pr=JSON.parse(_prima.pr);S.scheda=getScheda();
    askChoice('Allenamento non salvato','La memoria del telefono è piena. L\u2019allenamento resta aperto: scarica un backup dalle Impostazioni, elimina qualche allenamento vecchio e riprova.',[{label:'OK',kind:'',fn:function(){openMo('mo-session-end');}}]);
    return;
  }
  _newPRs=[];
  _chiudiSessione();
  renderAll();ping('Allenamento salvato'+_prMsg+(_nAgg?', scheda aggiornata':''));
  _pgScroll.storico=0; // l'allenamento appena salvato e' in cima allo Storico
  if(curPage==='storico')window.scrollTo(0,0);
  go('storico');
}
function cancelSession(){
  confirmDel('Uscire senza salvare?','Le serie segnate in questo allenamento andranno perse.',function(){
    _tempoVia();closeTimerFullscreen();_releaseWakeLock();
    clearAutoSave();_ntfyCancel();
    _stopSessionTicker();
    clearInterval(_restInterval);_restInterval=null;
    Object.values(_exTimers).forEach(function(t){clearInterval(t.interval);});_exTimers={};
    _activeExTimerKey=null;
    _restRunning=false;_restSec=_lastPreset;_restTotal=_lastPreset;_restFinito=false;_restAperta=false;_restBase=0;_esUltimo=null;
    _newPRs=[];
    document.getElementById('pg-session').classList.remove('on');
    _giriAperti={};
    _sess=null;_sessSec=0;_renderMini();
    renderAll();
  },'Esci');
}
// ══ AUTO-SAVE ══
var _autoSaveInterval=null;
var _bozzaAvvisata=false;   // bozza dell'allenamento non salvata (memoria piena): avviso una volta sola
function quickSaveSession(){
  if(!_sess)return;
  // recupero in corso: si riprende da dove era (se l'allenamento si riapre prima della fine)
  var _at=_activeExTimerKey!==null?_exTimers[_activeExTimerKey]:null;
  var rest=_restRunning&&_restEndTime>Date.now()?{ei:_activeExTimerKey,end:_restEndTime,tot:_restTotal,tipo:_at?_at.tipo:''}:null;
  try{localStorage.setItem('gymboard-active',JSON.stringify({sess:_sess,sessSec:_sessSec,sessStartTime:_sessStartTime,savedAt:Date.now(),rest:rest,tempo:_tempo,prof:_profAttivo()}));_bozzaAvvisata=false;}
  catch(e){
    if(!_bozzaAvvisata&&document.visibilityState==='visible'){_bozzaAvvisata=true;
      ping('Memoria piena: se chiudi GymBoard questo allenamento non si riprende. Finiscilo e salvalo','err');}
  }
}
function startAutoSave(){
  clearInterval(_autoSaveInterval);
  quickSaveSession();
  _autoSaveInterval=setInterval(quickSaveSession,15000);
}
// c'e' una bozza salvata (allenamento interrotto, anche se non ancora ripreso)?
function _bozzaSalvata(){try{var r=JSON.parse(localStorage.getItem('gymboard-active')||'null');return !!(r&&r.sess&&Array.isArray(r.sess.esercizi));}catch(e){return false;}}
function clearAutoSave(){
  clearInterval(_autoSaveInterval);_autoSaveInterval=null;
  try{localStorage.removeItem('gymboard-active');}catch(e){}
}
// ══ RECOVERY SESSIONE INTERROTTA ══
// Allenamento interrotto (app chiusa senza Fine): si propone SEMPRE di riprenderlo, anche giorni dopo (non si perde
// mai da solo). Recente (meno di 3 ore): il tempo ad app chiusa conta nella durata. Vecchio: la durata riparte da
// quella salvata (le ore passate ad app chiusa non sono allenamento). Eliminarlo chiede conferma.
var REC_VECCHIO=180;   // minuti
function _checkRecovery(){
  try{
    if(_sess)return; // un allenamento e' gia' in corso
    var raw=localStorage.getItem('gymboard-active');
    if(!raw)return;
    var rec=JSON.parse(raw);
    if(!rec||!rec.sess||!Array.isArray(rec.sess.esercizi))return;
    // bozza di un altro profilo (v57; es. cambiato da un'altra finestra): si torna a quel profilo, dove era iniziata
    if(typeof rec.prof==='string'&&rec.prof!==_profAttivo()&&(rec.prof===PROF_PRINC||_profDati(rec.prof))){
      _profStatoScrivi(Object.assign(_profStato(),{id:rec.prof}));load();_dataVer++;renderAll();
    }
    var minAgo=Math.max(0,Math.round((Date.now()-(+rec.savedAt||0))/60000)),vecchio=minAgo>=REC_VECCHIO;
    var g=giornoAnyById(rec.sess.schedaId);
    var nomeG=(g&&g.nome)||'Allenamento';
    var col=(g&&g.colore)||'#FF9F0A';
    var old=document.getElementById('recovery-banner');if(old&&old.parentNode)old.parentNode.removeChild(old);
    var d=document.createElement('div');
    d.id='recovery-banner';
    d.className='rec-banner';
    d.setAttribute('role','alertdialog');d.setAttribute('aria-labelledby','rec-t');d.setAttribute('aria-describedby','rec-s');
    var quando=vecchio?(rec.sess.data?relDate(rec.sess.data):'')
      :(minAgo<1?'meno di un minuto fa':minAgo===1?'un minuto fa':minAgo+' minuti fa');
    d.innerHTML=
      '<div class="rec-t" id="rec-t"><span class="row-dot" style="background:'+esc(col)+'"></span>'+(vecchio?'Allenamento non salvato':'Allenamento interrotto')+'</div>'+
      '<div class="rec-s" id="rec-s">'+esc(nomeG)+(vecchio?(quando?' di '+esc(quando):'')+'. Riprendilo per finirlo e salvarlo, oppure eliminalo.':
        ', salvato '+quando+'. Vuoi riprenderlo da dove eri rimasto?')+'</div>'+
      '<div class="rec-a"><button id="rec-no" class="btn bg2" type="button">Elimina</button><button id="rec-yes" class="btn bp" type="button">Riprendi</button></div>';
    document.body.appendChild(d);
    var via=function(){if(d.parentNode)d.parentNode.removeChild(d);};
    document.getElementById('rec-yes').onclick=function(){
      if(_sess){via();restoreSession();return;}
      _sess=rec.sess;
      // recente: l'ora di inizio vera (il tempo ad app chiusa conta); vecchio: la durata salvata
      _sessStartTime=!vecchio&&rec.sessStartTime?rec.sessStartTime:(Date.now()-((+rec.sessSec||0)*1000));
      _sessSec=Math.max(0,Math.floor((Date.now()-_sessStartTime)/1000));
      var _sn=document.getElementById('session-note');if(_sn)_sn.value=_sess.note||'';
      var _pgs=document.getElementById('pg-session');_pgs.classList.add('on');
      renderSessionPage();
      if(!_movRidotto())_sessScorri(_pgs,'translateY(100%)','',380,null);
      _startSessionTicker();
      _riprendiRecupero(rec.rest);_riprendiTempo(rec.tempo);   // conto alla rovescia di circuiti e stretching: circuiti.js
      startAutoSave();
      via();
    };
    document.getElementById('rec-no').onclick=function(){
      d.style.display='none';
      confirmDel('Eliminare l\u2019allenamento?','Le serie segnate in questo allenamento andranno perse.',function(){
        clearAutoSave();via();
      },'Elimina');
      // Annulla (o tocco fuori): l'avviso torna
      var t=setInterval(function(){
        if(!d.parentNode){clearInterval(t);return;}
        if(!document.getElementById('mo-confirm').classList.contains('open')){d.style.display='';clearInterval(t);}
      },300);
    };
  }catch(e){console.error('recovery error',e);}
}
// Recupero che scorreva quando l'allenamento si e' chiuso: se non e' ancora finito riparte con il tempo che manca
function _riprendiRecupero(r){
  try{
    if(!r||!(+r.end>Date.now()))return;
    var rest=Math.max(1,Math.round((+r.end-Date.now())/1000)),tot=Math.max(rest,+r.tot||rest);
    if(r.ei!=null&&_sess.esercizi[r.ei]){startExTimer(+r.ei,rest,r.tipo==null?'lav':r.tipo);var t=_exTimers[+r.ei];if(t){t.total=tot;}_restTotal=tot;_restBase=tot;updateRestBar();}
    else{_restSec=rest;_restTotal=tot;_restBase=tot;_restRunning=true;_restEndTime=+r.end;_acquireWakeLock();_restStartInterval();updateRestBar();}
  }catch(e){}
}
