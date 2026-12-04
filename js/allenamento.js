// GymBoard — Allenamento: sessione, serie, timer di recupero, notifiche ntfy, schermo intero, suono, salvataggio automatico
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, impostazioni, avvio.

// ══════════════════════════════════════════
// SESSIONE ATTIVA
// ══════════════════════════════════════════
let _sess=null,_sessInterval=null,_sessSec=0;
var _sessStartTime=0,_restEndTime=0;
let _restInterval=null,_restSec=0,_restTotal=0,_restRunning=false,_lastPreset=0;
var _exTimers={};
var _activeExTimerKey=null;
var _newPRs=[];
 // PR record globale: popolato da endSession, letto da saveSession


function _stopSessionTicker(){
  try{
    if(_sessInterval){clearInterval(_sessInterval);_sessInterval=null;}
  }catch(e){}
}
function _syncSessionTimerUI(){
  try{
    if(!_sess||!_sessStartTime)return;
    _sessSec=Math.max(0,Math.floor((Date.now()-_sessStartTime)/1000));
    var el=document.getElementById('sess-timer');
    if(el)el.textContent=fmtSec(_sessSec);
    _renderMini();
  }catch(e){}
}
function _startSessionTicker(){
  _stopSessionTicker();
  _syncSessionTimerUI();
  _sessInterval=setInterval(_syncSessionTimerUI,1000);
}
// Ripetizioni previste per una serie: "8-10" -> {min:8,max:10}; "10" -> {min:10,max:10}; non numerico (es. "max") -> null
function _repRange(t){
  var m=/^\s*(\d+)(?:\s*[-\u2013\u2014]\s*(\d+))?\s*$/.exec(String(t==null?'':t));
  if(!m||+m[1]<1)return null;
  var a=+m[1],b=m[2]?+m[2]:a;return {min:Math.min(a,b),max:Math.max(a,b)};
}
// Com'e' andata l'ultima volta rispetto alle ripetizioni previste (mai cambi automatici del carico):
// 'max' = tutte le serie previste fatte con il massimo delle ripetizioni (es. 4x8-10 fatto 10-10-10-10);
// 'min' = tutte almeno al minimo (es. 8-8-8-8); '' = no (es. 8-8-8-7) o non valutabile.
// Vale con ripetizioni diverse per serie (es. 10, 8, 6, 4); le serie con obiettivo non numerico non si valutano.
function _canIncrease(e,lastPerf){
  if(!lastPerf)return '';
  var n=parseInt(e.serie,10)||0;if(n<1)return '';
  var perSerie=e.repMode==='per_serie',parts=String(e.rep||'').split(',');
  var done=(lastPerf.serie||[]).filter(function(s){return s&&s.completata!==false&&!s.warmup;});
  if(done.length<n)return '';
  var valutate=0,alMax=true;
  for(var i=0;i<n;i++){
    var t=perSerie?(parts[i]!==undefined?parts[i]:parts[parts.length-1]):e.rep;
    var rg=_repRange(t);if(!rg)continue;
    var r=parseFloat(done[i].rep);if(!isFinite(r)||r<rg.min)return '';
    if(r<rg.max)alMax=false;
    valutate++;
  }
  return valutate?(alMax?'max':'min'):'';
}
function startSession(gId){
  try{
    // un allenamento alla volta: se ce n'e' gia' uno (ridotto), si riapre quello
    if(_sess){restoreSession();ping('Hai gi\u00e0 un allenamento in corso: finiscilo o esci prima di iniziarne un altro');return;}
    const g=giornoById(gId);if(!g)return ping('Errore: giorno non trovato, riapri il modale','err');
    _sessSec=0;
    clearInterval(_restInterval);_restInterval=null;
    Object.values(_exTimers).forEach(function(t){clearInterval(t.interval);});
    _restSec=_lastPreset;_restTotal=_lastPreset;_restRunning=false;_exTimers={};_activeExTimerKey=null;
    const esercizi=[];_giriAperti={};if(_tempo){clearInterval(_tempo.iv);_tempo=null;}
    // un esercizio con i pesi (anche dentro un circuito: circ = dati del circuito, serie = giri)
    var _unEs=function(e,circ){
      const _hist=esHistory(e.id,e.nome,e.presa);
      const _lastPerf=lastEsPerf(_hist);
      const lastSerie=_lastPerf?_lastPerf.serie:[];
      const series=[];
      for(var i=0;i<(e.serie||4);i++){
        var _dsCfg=e.dropsetConfig&&e.dropsetConfig[i];
        var _dsEnabled=e.dropset&&(_dsCfg?_dsCfg.enabled:(e.dropsetSerie==='all'||(Array.isArray(e.dropsetSerie)&&e.dropsetSerie.indexOf(i)>=0)));
        var _dsCnt=_dsCfg?_dsCfg.count:(e.dropsetCount||2);
        var _drops=_dsEnabled?Array.from({length:_dsCnt},function(){return {peso:'',rep:'',completata:false};}):[]; 
        series.push({rep:'',peso:'',completata:false,warmup:false,drops:_drops});
      }
      var _lastEsData=_hist.length?_hist[0].ex:null;
      // pesi dell'ultima volta utile, serie di lavoro nella loro posizione (una serie non fatta resta vuota):
      // per la pillola sul campo kg vuoto
      var _lastPesi=[];
      _hist.some(function(h){var w=_pesiLavoro(h.ex.serie);if(!w.some(function(x){return x;}))return false;_lastPesi=w;return true;});
      var _wuSeries=[];
      if(e.warmupEnabled&&e.warmupCount>0){
        for(var wi=0;wi<e.warmupCount;wi++){_wuSeries.push({peso:'',rep:'',completata:false});}
      }
      var _lastWuData=_lastEsData&&_lastEsData.warmupSerie?_lastEsData.warmupSerie.filter(function(w){return w.completata&&(+w.peso>0||+w.rep>0);}):[];
      esercizi.push({
        esercizioId:e.id,nome:e.nome,presa:e.presa||'',
        target:{serie:e.serie,rep:e.rep,repMode:e.repMode||'uniform'},
        lastSerie:lastSerie,lastData:_lastPerf?_lastPerf.data:'',lastPesi:_lastPesi,serie:series,
        recordKg:Math.max(esRecordKg(_hist),(S.pr&&S.pr[e.id]&&+S.pr[e.id].peso)||0),
        canIncrease:_canIncrease(e,_lastPerf),nota:e.note||'',recupero:e.recupero||0,corpoLibero:!!e.corpoLibero,
        supersetGroup:e.supersetGroup||'',
        contrPeak:e.contrPeak||false,
        contrPeakConfig:e.contrPeakConfig||null,
        contrPeakSec:e.contrPeakSec||2,
        contrSerie:e.contrSerie||'all',
        lastContrPeak:(_lastEsData&&_lastEsData.contrPeak)||false,
        lastContrPeakSec:(_lastEsData&&_lastEsData.contrPeakSec)||0,
        dropset:e.dropset||false,dropsetConfig:e.dropsetConfig||null,dropsetCount:e.dropsetCount||2,
        warmupEnabled:e.warmupEnabled||false,warmupRep:e.warmupRep||'',warmupRecupero:e.warmupRecupero||45,
        warmupPreRest:e.warmupPreRest||90,warmupSerie:_wuSeries,lastWarmupSerie:_lastWuData
      });
      if(circ){var x=esercizi[esercizi.length-1];x.circuito=circ;x.modo=e.modo==='tempo'?'tempo':'rip';x.secPrevisti=+e.sec||0;x.serieGiro=Math.max(1,+e.serieGiro||1);x.pausaDopo=e.pausaDopo;x.canIncrease='';x.recupero=0;}
    };
    (g.esercizi||[]).forEach(function(e){
      if(!e)return;
      if(e.tipo==='circuito'){
        var c={id:e.id,nome:e.nome||'Circuito',giri:Math.max(1,Math.min(20,+e.giri||1)),pausaEs:+e.pausaEs||0,pausaUguale:e.pausaUguale!==false,pausaGiro:+e.pausaGiro||0};
        (e.esercizi||[]).forEach(function(m){
          // ogni esercizio del circuito: serieGiro serie a ogni giro (di base 1)
          var n=Math.max(1,Math.min(10,+m.serie||1));
          _unEs({id:m.id,nome:m.nome,presa:m.presa||'',serie:c.giri*n,serieGiro:n,pausaDopo:c.pausaUguale?c.pausaEs:Math.max(0,+m.pausa||0),rep:m.modo==='tempo'?'':(m.rep||''),repMode:'uniform',recupero:0,note:m.note||'',modo:m.modo,sec:m.sec},c);
        });
      } else if(isCardio(e))esercizi.push(_cardioSess(e));
      else _unEs(e,null);
    });
    _sess={schedaId:gId,data:today(),esercizi:esercizi};
    // esercizi apribili (Impostazioni › Allenamento): all'inizio e' aperto solo il primo (o tutto il suo superset)
    if(S.settings.esChiudibili!==false&&esercizi.length){esercizi.forEach(function(x){x.chiuso=true;});_apriGruppo(0);}
    var _sn=document.getElementById('session-note');if(_sn)_sn.value='';
    closeMo();
    document.getElementById('pg-session').classList.add('on');
    renderSessionPage();
    _stopSessionTicker();
    _sessStartTime=Date.now();
    _startSessionTicker();
    startAutoSave();
  }catch(err){console.error('startSession:',err);ping('Errore avvio sessione','err');}
}
// ── Helpers HTML ──
// Confronto con la stessa serie dell'ultima volta: conta prima il peso; a parita' di peso (o senza peso,
// a corpo libero) contano le ripetizioni. 1 = meglio, -1 = peggio, 0 = tutto uguale, null = non confrontabile.
function _cmpLast(s,last){
  if(!s||!last)return null;
  var p=+s.peso>0?+s.peso:0,lp=+last.peso>0?+last.peso:0;
  if(p>0&&lp>0&&p!==lp)return p>lp?1:-1;
  if((p>0)!==(lp>0))return null; // uno con peso e l'altro senza: non si confrontano
  var r=parseFloat(s.rep),lr=parseFloat(last.rep);
  if(!isFinite(r)||!isFinite(lr))return null;
  return r>lr?1:r<lr?-1:0;
}
// Ripetizioni: solo numeri (tastiera numerica su iPhone; eventuali altri caratteri vengono tolti)
function _digits(el){var v=String(el.value).replace(/[^0-9]/g,'');if(v!==el.value)el.value=v;return v;}
// Peso dell'ultima volta come suggerimento nel campo vuoto (al posto di "kg")
// (a corpo libero: "+kg", si scrive solo il peso aggiunto)
function _lastKg(last,cl){return last&&+last.peso>0?(cl?'+':'')+fmtKg(last.peso):(cl?'+kg':'kg');}
// peso di una serie fatta, da mostrare: a corpo libero "+10" (aggiunto) oppure niente
function _kgTesto(peso,cl){return +peso>0?(cl?'+':'')+fmtKg(peso):'';}
function _esCl(ei){var e=_sess&&_sess.esercizi[ei];return !!(e&&e.corpoLibero);}
function setRowHTML(ei,si,s,lastS,targetRep,etich){
  var done=!!s.completata,_cl=_esCl(ei);
  var diff='',cmp=(s.peso!==''||s.rep!=='')?_cmpLast(s,lastS):null;
  if(cmp===1)diff='<span class="up" aria-label="meglio dell’ultima volta">▲</span>';
  else if(cmp===-1)diff='<span class="dn" aria-label="meno dell’ultima volta">▼</span>';
  else if(cmp===0)diff='<span class="eq" aria-label="uguale all’ultima volta">=</span>';
  var _cpActive=false,_cpSec=2;
  if(_sess&&_sess.esercizi[ei]&&_sess.esercizi[ei].contrPeak){
    var _esCP=_sess.esercizi[ei];
    var _cfg=_esCP.contrPeakConfig&&_esCP.contrPeakConfig[si];
    if(_cfg){_cpActive=_cfg.enabled!=null?_cfg.enabled:!!_cfg.attiva;_cpSec=(s.contrPeakSecOverride!=null)?s.contrPeakSecOverride:(_cfg.secs||_cfg.sec||2);}
    else{
      var _cpApply=(_esCP.contrSerie==='all')||(Array.isArray(_esCP.contrSerie)&&_esCP.contrSerie.indexOf(si+1)>=0);
      if(_cpApply){_cpActive=true;_cpSec=(s.contrPeakSecOverride!=null)?s.contrPeakSecOverride:_esCP.contrPeakSec;}
    }
  }
  var h='';
  if(_cpActive&&!done)h+='<div class="cp-hint">'+ic('timer')+'Contrazione di picco '+esc(_cpSec)+' s</div>';
  h+='<div class="set-row-swipe'+(done?' done':'')+(s.warmup?' wu':'')+'" data-ei="'+ei+'" data-si="'+si+'" id="set-row-'+ei+'-'+si+'">'+
    '<div class="set-n'+(done?' done':'')+'">'+(etich||(si+1))+diff+'</div>'+
    '<input type="number" class="set-inp'+(_cpActive&&!done?' cp':'')+'" data-kg data-ei="'+ei+'" data-si="'+si+'" value="'+esc(s.peso)+'" placeholder="'+esc(_lastKg(lastS,_cl))+'" min="0" step="0.5" inputmode="decimal" aria-label="'+(_cl?'Peso aggiunto':'Peso')+' serie '+(si+1)+(lastS&&+lastS.peso>0?', l\u2019ultima volta '+esc(fmtKg(lastS.peso))+' kg':'')+'" '+
      'oninput="updSet('+ei+','+si+',\'peso\',this.value)"'+(done?' disabled':'')+'/>'+
    '<input type="text" class="set-inp" value="'+esc(s.rep)+'" placeholder="'+esc(targetRep||'rip.')+'" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Ripetizioni serie '+(si+1)+'" '+
      'oninput="updSet('+ei+','+si+',\'rep\',_digits(this))"'+(done?' disabled':'')+'/>'+
    '<button class="set-w'+(s.warmup?' on':'')+'" id="wb-'+ei+'-'+si+'" onclick="toggleWarmup('+ei+','+si+')" aria-pressed="'+(s.warmup?'true':'false')+'" aria-label="Serie di riscaldamento"'+(done?' disabled':'')+'>W</button>'+
    '<button class="set-chk'+(done?' on':'')+'" data-a="toggle-set" data-ei="'+ei+'" data-si="'+si+'" aria-pressed="'+(done?'true':'false')+'" aria-label="Serie '+(si+1)+(done?' fatta':' da fare')+'">'+ic('check')+'</button>'+
  '</div>';
  if(s.drops&&s.drops.length){
    s.drops.forEach(function(d,di){
      var dDone=!!d.completata,dDis=(dDone||!done);
      h+='<div class="drop-row" id="drop-row-'+ei+'-'+si+'-'+di+'">'+
        '<div class="drop-n" aria-label="Drop '+(di+1)+'">↓'+(di+1)+'</div>'+
        '<input type="number" class="set-inp" value="'+esc(d.peso)+'" placeholder="'+esc(_lastKg(lastS&&lastS.drops&&lastS.drops[di],_cl))+'" min="0" step="0.5" inputmode="decimal" aria-label="Peso drop '+(di+1)+'"'+(dDis?' disabled':'')+' oninput="updDrop('+ei+','+si+','+di+',\'peso\',this.value)"/>'+
        '<input type="text" class="set-inp" value="'+esc(d.rep)+'" placeholder="rip." inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Ripetizioni drop '+(di+1)+'"'+(dDis?' disabled':'')+' oninput="updDrop('+ei+','+si+','+di+',\'rep\',_digits(this))"/>'+
        '<div></div>'+
        '<button class="set-chk'+(dDone?' on':'')+(!done?' off':'')+'" data-a="toggle-drop" data-ei="'+ei+'" data-si="'+si+'" data-di="'+di+'" aria-label="Drop '+(di+1)+(dDone?' fatto':' da fare')+'">'+ic('check')+'</button>'+
      '</div>';
    });
  }
  return h;
}
function warmupRowHTML(ei,wi,w,lastW){
  var done=!!w.completata,_cl=_esCl(ei);
  return '<div class="wu-row" id="wu-row-'+ei+'-'+wi+'">'+
    '<div class="set-n'+(done?' done':'')+'" style="font-size:13px">W'+(wi+1)+'</div>'+
    '<input type="number" class="set-inp" value="'+esc(w.peso)+'" placeholder="'+esc(_lastKg(lastW,_cl))+'" min="0" step="0.5" inputmode="decimal" aria-label="Peso riscaldamento '+(wi+1)+'"'+(done?' disabled':'')+' oninput="updWarmup('+ei+','+wi+',\'peso\',this.value)"/>'+
    '<input type="text" class="set-inp" value="'+esc(w.rep)+'" placeholder="'+esc((_sess&&_sess.esercizi[ei]&&_sess.esercizi[ei].warmupRep)||'rip.')+'" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Ripetizioni riscaldamento '+(wi+1)+'"'+(done?' disabled':'')+' oninput="updWarmup('+ei+','+wi+',\'rep\',_digits(this))"/>'+
    '<button class="set-chk'+(done?' on':'')+'" data-a="toggle-warmup" data-ei="'+ei+'" data-wi="'+wi+'" aria-label="Riscaldamento '+(wi+1)+(done?' fatto':' da fare')+'">'+ic('check')+'</button>'+
  '</div>';
}
function exerciseHTML(e,ei){
  var done=e.serie.filter(function(s){return s.completata;}).length;
  var tot=e.serie.length;
  var allDone=done===tot&&tot>0;
  var pct=tot>0?Math.round((done/tot)*100):0;
  var _ssP=e.supersetGroup?_sess.esercizi.find(function(x,xi){return xi!==ei&&x.supersetGroup===e.supersetGroup;}):null;
  var html=_ssP?'<div class="ss-tag">'+ic('link')+'Superset con '+esc(_ssP.nome)+'</div>':'';
  // esercizio apribile/chiudibile (Impostazioni › Allenamento): chiuso resta l'intestazione con lo stato delle serie
  var chiudi=!S.settings||S.settings.esChiudibili!==false,ch=chiudi&&!!e.chiuso;
  html+='<div class="ex-card'+(ch?' chiuso':'')+'" id="sess-es-'+ei+'">';
  // Intestazione
  // record: calcolato all'avvio secondo lo storico del programma (allenamenti ripresi da versioni vecchie: quello salvato)
  var _rec=e.recordKg>0?e.recordKg:(S.pr&&e.esercizioId&&S.pr[e.esercizioId]?+S.pr[e.esercizioId].peso||0:0);
  var _tRepStr=(e.target.repMode==='per_serie'&&e.target.rep&&String(e.target.rep).indexOf(',')>=0)?String(e.target.rep).split(',').join(', '):e.target.rep;
  // stato delle serie, sempre chiaro anche a esercizio chiuso: completato, serie mancanti, da fare
  var stato=allDone?'<span class="ex-st ok">'+ic('check')+'Completato</span>':
    done>0?'<span class="ex-st part">'+done+' di '+tot+' serie fatte</span>':'<span class="ex-st todo">Da fare</span>';
  html+='<div class="ex-head"><div class="ex-hw'+(chiudi?' ex-tg':'')+'"'+(chiudi?' role="button" tabindex="0" data-a="toggle-es" data-ei="'+ei+'" aria-expanded="'+(!ch)+'" aria-label="'+esc(e.nome)+(ch?', chiuso: tocca per aprire':', tocca per chiudere')+'"':'')+'>'+
    '<div class="ex-title">'+(chiudi?'<span class="ex-chev" aria-hidden="true">'+ic('chevdown')+'</span>':'')+(allDone&&!ch?'<span class="ok">'+ic('check')+'</span> ':'')+esc(e.nome)+(e.presa?'<span class="pill">'+esc(e.presa)+'</span>':'')+'</div>'+
    (ch?'<div class="ex-sub">'+stato+'<span>'+esc(e.target.serie)+' × '+esc(_tRepStr)+'</span></div>':
    '<div class="ex-sub"><span>'+esc(e.target.serie)+' × '+esc(_tRepStr)+'</span>'+(done>0?'<span><b>'+done+' di '+tot+'</b> fatte</span>':'')+
      (_rec>0?'<span>Record '+_kgTesto(_rec,e.corpoLibero)+' kg</span>':'')+'</div>');
  var pills='';
  if(e.contrPeak)pills+='<span class="pill gn">'+ic('timer')+'Contrazione '+esc(e.contrPeakSec||2)+' s</span>';
  if(e.dropset)pills+='<span class="pill ind">'+ic('down')+'Dropset</span>';
  if(e.corpoLibero)pills+='<span class="pill">Corpo libero</span>';
  if(pills)html+='<div class="pills">'+pills+'</div>';
  html+='</div><button class="icon-btn" data-a="sess-edit-es" data-ei="'+ei+'" aria-label="Modifica '+esc(e.nome)+'">'+ic('pencil')+'</button></div>';
  html+='<div class="ex-prog" aria-hidden="true"><div style="width:'+pct+'%"></div></div>';
  // Ultima volta
  var _last=(e.lastSerie||[]).filter(function(s){return s&&(+s.peso>0||+s.rep>0);});
  // Ultima volta: una casella grande per serie, leggibile al volo tra una serie e l'altra
  if(_last.length){
    html+='<div class="ultima"><div class="ultima-h">Ultima volta'+(e.lastData?'<span> \u00B7 '+relDate(e.lastData)+'</span>':'')+'</div>'+
      '<div class="ultima-v">'+_last.map(function(s){return '<span class="ultima-c">'+(e.corpoLibero&&!(s.peso>0)?esc(s.rep||'\u2013')+'<i> rip.</i>':(s.peso>0?_kgTesto(s.peso,e.corpoLibero):'\u2013')+'<i> \u00D7 </i>'+esc(s.rep||'\u2013'))+'</span>';}).join('')+'</div>'+
      (e.lastContrPeak?'<div class="ultima-n">Con contrazione di picco di '+esc(e.lastContrPeakSec)+' s</div>':'')+'</div>';
  } else {
    html+='<div class="ultima ultima-prima">Prima volta con questo esercizio</div>';
  }
  // com'e' andata l'ultima volta: solo un'indicazione, il carico lo decide l'utente
  if(e.canIncrease==='max'){
    html+='<div class="can-inc" role="note"><span class="ci-ic" aria-hidden="true">'+ic('check')+'</span><span><b>Obiettivo raggiunto</b>'+
      '<span class="ci-s">L\u2019ultima volta tutte le ripetizioni previste: valuta un aumento</span></span></div>';
  } else if(e.canIncrease==='min'){
    html+='<div class="can-inc min" role="note"><span class="ci-ic" aria-hidden="true">'+ic('check')+'</span><span><b>Minimo raggiunto</b>'+
      '<span class="ci-s">L\u2019ultima volta tutte le serie almeno al minimo delle ripetizioni</span></span></div>';
  }
  // Riscaldamento
  if(e.warmupSerie&&e.warmupSerie.length>0){
    html+='<div class="wu-box"><div class="wu-h"><span class="wu-t">Riscaldamento</span>';
    if(e.lastWarmupSerie&&e.lastWarmupSerie.length>0){
      html+='<span class="wu-last">Ultima volta '+e.lastWarmupSerie.map(function(w){return (w.peso?_kgTesto(w.peso,e.corpoLibero):'')+'×'+esc(w.rep);}).join(' ')+'</span>';
    }
    html+='</div>';
    e.warmupSerie.forEach(function(w,wi){html+=warmupRowHTML(ei,wi,w,(e.lastWarmupSerie||[])[wi]);});
    html+='</div>';
  }
  html+='<div class="set-hdr" aria-hidden="true"><span>Serie</span><span>'+(e.corpoLibero?'+kg':'kg')+'</span><span>Rip.</span><span id="hdr-w-'+ei+'">W</span><span></span></div>';
  e.serie.forEach(function(s,si){
    var _tRArr=(e.target&&e.target.repMode==='per_serie'&&e.target.rep)?String(e.target.rep).split(','):null;
    var _tRThis=_tRArr?(_tRArr[si]||e.target.rep||'')+'':String((e.target&&e.target.rep)||'')+'';
    html+=setRowHTML(ei,si,s,(e.lastSerie&&e.lastSerie[si])||null,_tRThis.trim());
  });
  html+='<button class="add-set" data-a="add-set" data-ei="'+ei+'">'+ic('plus')+'Aggiungi serie</button>';
  // Timer di recupero dell'esercizio
  var _et=_exTimers[ei]||{sec:_lastPreset,total:_lastPreset,running:false};
  var _etDone=_et.sec===0,_etRun=_et.running;
  var _etPct=_et.total>0?Math.round((_et.sec/_et.total)*100):100;
  html+='<div class="ex-timer'+(_etDone?' done':_etRun?' run':'')+'" id="ex-timer-'+ei+'">'+
    '<span class="ext-ic">'+ic('timer')+'</span>'+
    '<span class="ext-num" id="ext-num-'+ei+'">'+(_etDone?'Vai':fmtSec(_et.sec))+'</span>'+
    '<div class="ext-track"><div class="ext-fill" id="ext-prog-'+ei+'" style="width:'+_etPct+'%"></div></div>'+
    '<button class="ext-btn" data-a="ex-timer-minus" data-ei="'+ei+'" aria-label="Meno 15 secondi">−15</button>'+
    '<button class="ext-btn" data-a="ex-timer-plus" data-ei="'+ei+'" aria-label="Più 15 secondi">+15</button>'+
    '<button class="ext-btn main" data-a="ex-timer-toggle" data-ei="'+ei+'">'+(_etDone?'Reimposta':_etRun?'Pausa':((_et.sec<_et.total||_activeExTimerKey===ei)?'Riprendi':'Avvia'))+'</button>'+
  '</div>';
  html+='<textarea class="ex-notes" rows="1" placeholder="Aggiungi una nota" aria-label="Note su '+esc(e.nome)+'" oninput="updEsNote('+ei+',this.value)">'+esc(e.nota||'')+'</textarea>';
  html+='</div>';
  return html;
}
// ══════════════════════════════════════════
// CARDIO E CIRCUITI NELL'ALLENAMENTO
// ══════════════════════════════════════════
// Cardio: minuti e parametri da fare (dalla scheda); si scrivono solo i valori diversi, poi "Fatto".
// Impostazioni › Allenamento › "Cardio con minuti e parametri" spento: solo "Fatto".
function _cardioSess(e){
  var h=esHistory(e.id,e.nome,''),ult=null;
  for(var i=0;i<h.length;i++){if(isCardio(h[i].ex)&&h[i].ex.completata){ult={data:h[i].sess.data,testo:_cardioTesto(h[i].ex)};break;}}
  return {esercizioId:e.id,nome:e.nome,presa:'',tipo:'cardio',minutiPrevisti:+e.minuti||0,minuti:'',
    parametri:(e.parametri||[]).map(function(p){return {nome:String(p.nome||''),unita:String(p.unita||''),previsto:p.valore==null?'':String(p.valore),valore:''};}),
    completata:false,serie:[],nota:e.note||'',ultima:ult};
}
// Fatto: i valori scritti, oppure quelli della scheda se lasciati vuoti
function _cardioTesto(e){
  var min=(e.minuti!==''&&e.minuti!=null)?+e.minuti:(+e.minutiPrevisti||0);
  return cardioRiassunto(min,(e.parametri||[]).map(function(p){return {nome:p.nome,unita:p.unita,valore:(p.valore!==''&&p.valore!=null)?p.valore:p.previsto};}));
}
function cardioHTML(e,ei){
  var chiudi=S.settings.esChiudibili!==false,ch=chiudi&&!!e.chiuso,fatto=!!e.completata,conPar=S.settings.cardioParametri!==false;
  var piano=cardioRiassunto(e.minutiPrevisti,(e.parametri||[]).map(function(p){return {nome:p.nome,unita:p.unita,valore:p.previsto};}));
  var stato=fatto?'<span class="ex-st ok">'+ic('check')+'Fatto</span>':'<span class="ex-st todo">Da fare</span>';
  var h='<div class="ex-card cardio'+(ch?' chiuso':'')+'" id="sess-es-'+ei+'">'+
    '<div class="ex-head"><div class="ex-hw'+(chiudi?' ex-tg':'')+'"'+(chiudi?' role="button" tabindex="0" data-a="toggle-es" data-ei="'+ei+'" aria-expanded="'+(!ch)+'" aria-label="'+esc(e.nome)+(ch?', chiuso: tocca per aprire':', tocca per chiudere')+'"':'')+'>'+
      '<div class="ex-title">'+(chiudi?'<span class="ex-chev" aria-hidden="true">'+ic('chevdown')+'</span>':'')+(fatto&&!ch?'<span class="ok">'+ic('check')+'</span> ':'')+esc(e.nome)+
        '<span class="pill cd">'+ic('cuore')+'Cardio</span></div>'+
      '<div class="ex-sub">'+(ch?stato:'')+(piano?'<span>'+esc(piano)+'</span>':'')+'</div></div></div>';
  if(e.ultima)h+='<div class="ultima"><div class="ultima-h">Ultima volta<span> · '+relDate(e.ultima.data)+'</span></div><div class="cd-ult">'+esc(e.ultima.testo||'Fatto')+'</div></div>';
  if(conPar){
    var dis=fatto?' disabled':'';
    h+='<div class="cells cd-in">'+
      '<label class="cell cell-in"><span class="cell-t">Minuti</span><span class="cell-fw"><input class="cell-fi num" type="number" inputmode="numeric" min="0" max="600" value="'+esc(e.minuti)+'" placeholder="'+esc(e.minutiPrevisti||'0')+'" oninput="updCardio('+ei+',-1,this.value)" aria-label="Minuti fatti"'+dis+'/><span class="cell-u">min</span></span></label>'+
      (e.parametri||[]).map(function(p,k){
        return '<label class="cell cell-in"><span class="cell-t">'+esc(p.nome)+'</span><span class="cell-fw"><input class="cell-fi num" type="text" inputmode="decimal" maxlength="12" value="'+esc(p.valore)+'" placeholder="'+esc(p.previsto||'–')+'" oninput="updCardio('+ei+','+k+',this.value)" aria-label="'+esc(p.nome)+(p.unita?' in '+esc(p.unita):'')+'"'+dis+'/>'+
          (p.unita?'<span class="cell-u">'+esc(p.unita)+'</span>':'')+'</span></label>';}).join('')+
      '</div>'+(fatto?'':'<div class="cd-hint">In grigio i valori della scheda: se li hai fatti così, non serve scriverli.</div>');
  }
  h+='<button class="cd-fatto'+(fatto?' on':'')+'" type="button" data-a="toggle-cardio" data-ei="'+ei+'" aria-pressed="'+fatto+'">'+ic('check')+(fatto?'Fatto':'Segna come fatto')+'</button>'+
    '<textarea class="ex-notes" rows="1" placeholder="Aggiungi una nota" aria-label="Note su '+esc(e.nome)+'" oninput="updEsNote('+ei+',this.value)">'+esc(e.nota||'')+'</textarea></div>';
  return h;
}
function updCardio(ei,k,v){
  var e=_sess&&_sess.esercizi[ei];if(!e)return;v=String(v==null?'':v).trim();
  if(k<0)e.minuti=v===''?'':String(Math.max(0,Math.min(600,Math.round(+v||0))));else if(e.parametri&&e.parametri[k])e.parametri[k].valore=v.slice(0,12);
}
function toggleCardio(ei){
  var e=_sess&&_sess.esercizi[ei];if(!e||!isCardio(e))return;
  e.completata=!e.completata;if(navigator.vibrate)navigator.vibrate(30);
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;
  quickSaveSession();renderSessionPage();if(sc)sc.scrollTop=sy;
  if(e.completata)_autoChiudi(e);
}

// Circuito: gli esercizi si fanno un giro alla volta, nell'ordine; ogni esercizio ha una serie per giro.
// Finita una serie parte la pausa tra gli esercizi; finito il giro, la pausa di fine giro.
var _giriAperti={},_tempo=null;
function _circRange(ei){
  var L=_sess.esercizi,c=L[ei]&&L[ei].circuito;if(!c)return null;
  var a=ei,b=ei;
  while(a>0&&L[a-1].circuito&&L[a-1].circuito.id===c.id)a--;
  while(b<L.length-1&&L[b+1].circuito&&L[b+1].circuito.id===c.id)b++;
  return {a:a,b:b+1,c:c};
}
// serie a ogni giro di un esercizio del circuito (es. squat 3x3: 3); la serie si e' del giro floor(si/n)
function _nGiro(e){return Math.max(1,+e.serieGiro||1);}
function _circGiri(r){var n=0;for(var i=r.a;i<r.b;i++){var e=_sess.esercizi[i];n=Math.max(n,Math.ceil(e.serie.length/_nGiro(e)));}return n;}
// prossima serie da fare: nel primo giro non finito, esercizio dopo esercizio, serie dopo serie
function _circProssima(r){
  var gg=_circGiri(r);
  for(var g=0;g<gg;g++)for(var i=r.a;i<r.b;i++){var e=_sess.esercizi[i],n=_nGiro(e);
    for(var j=0;j<n;j++){var s=e.serie[g*n+j];if(s&&!s.completata)return {ei:i,si:g*n+j,g:g};}}
  return null;
}
function _giroFatto(r,g){
  for(var i=r.a;i<r.b;i++){var e=_sess.esercizi[i],n=_nGiro(e);for(var j=0;j<n;j++){var s=e.serie[g*n+j];if(s&&!s.completata)return false;}}
  return true;
}
function circuitoHTML(r){
  var L=_sess.esercizi,c=r.c,chiudi=S.settings.esChiudibili!==false,ch=chiudi&&!!L[r.a].chiuso,giri=_circGiri(r),nx=_circProssima(r),tot=0,fatte=0;
  for(var i=r.a;i<r.b;i++){tot+=L[i].serie.length;fatte+=L[i].serie.filter(function(s){return s.completata;}).length;}
  var stato=!nx?'<span class="ex-st ok">'+ic('check')+'Completato</span>':fatte?'<span class="ex-st part">Giro '+(nx.g+1)+' di '+giri+'</span>':'<span class="ex-st todo">Da fare</span>';
  var h='<div class="ex-card circ'+(ch?' chiuso':'')+'" id="sess-circ-'+r.a+'">'+
    '<div class="ex-head"><div class="ex-hw'+(chiudi?' ex-tg':'')+'"'+(chiudi?' role="button" tabindex="0" data-a="toggle-es" data-ei="'+r.a+'" aria-expanded="'+(!ch)+'" aria-label="'+esc(c.nome)+(ch?', chiuso: tocca per aprire':', tocca per chiudere')+'"':'')+'>'+
      '<div class="ex-title">'+(chiudi?'<span class="ex-chev" aria-hidden="true">'+ic('chevdown')+'</span>':'')+'<span class="circ-ic" aria-hidden="true">'+ic('ciclo')+'</span>'+esc(c.nome||'Circuito')+'</div>'+
      '<div class="ex-sub">'+(ch||fatte?stato:'')+'<span>'+esc(_circInfo({giri:giri,pausaEs:c.pausaEs,pausaUguale:c.pausaUguale,pausaGiro:c.pausaGiro}))+'</span></div></div></div>'+
    '<div class="ex-prog" aria-hidden="true"><div style="width:'+(tot?Math.round(fatte/tot*100):0)+'%"></div></div>';
  for(var si=0;si<giri;si++){
    var fatto=_giroFatto(r,si),key=c.id+':'+si,ora=!!nx&&nx.g===si;
    var aperto=_giriAperti[key]!==undefined?_giriAperti[key]:ora;
    h+='<button class="ci-gh'+(aperto?' aperto':'')+'" type="button" data-a="ci-giro" data-id="'+esc(key)+'" aria-expanded="'+aperto+'">'+
      '<span class="ci-gh-t">Giro '+(si+1)+'</span>'+
      (fatto?'<span class="ci-gh-s ok">'+ic('check')+'Fatto</span>':ora?'<span class="ci-gh-s ora">Adesso</span>':'')+
      '<span class="ci-gh-c" aria-hidden="true">'+ic('chevdown')+'</span></button>';
    if(!aperto)continue;
    h+='<div class="ci-giro">';
    for(var k=r.a;k<r.b;k++){
      var e=L[k],n=_nGiro(e),tempo=e.modo==='tempo',righe='';
      for(var j=0;j<n;j++){
        var q=si*n+j,s=e.serie[q];if(!s)continue;
        var et=n>1?j+1:k-r.a+1;   // piu' serie: il numero della serie; una sola: il posto nel circuito
        righe+=tempo?_tempoRigaHTML(k,q,s,e,et):setRowHTML(k,q,s,(e.lastSerie&&e.lastSerie[q])||null,String((e.target&&e.target.rep)||'').trim(),et);
      }
      if(!righe)continue;
      var qui=!!nx&&nx.ei===k&&nx.g===si;
      h+='<div class="ci-es'+(qui?' ora':'')+'"><div class="ci-es-t"><span class="ci-es-n">'+esc(esLabel(e.nome,e.presa||''))+'</span>'+
        '<span class="ci-es-p">'+(n>1?n+' \u00D7 ':'')+(tempo?(+e.secPrevisti||0)+' s':esc((e.target&&e.target.rep)||'')+' rip.')+'</span></div>'+righe+'</div>';
    }
    h+='</div>';
  }
  return h+'<button class="add-set" data-a="ci-add-giro" data-ei="'+r.a+'">'+ic('plus')+'Aggiungi giro</button></div>';
}
// Serie a tempo: peso (facoltativo), secondi, conto alla rovescia, spunta
function _tempoRigaHTML(ei,si,s,e,etich){
  var done=!!s.completata,run=!!_tempo&&_tempo.ei===ei&&_tempo.si===si,last=(e.lastSerie&&e.lastSerie[si])||null,dis=done?' disabled':'';
  return '<div class="set-row-swipe ci-tempo'+(done?' done':'')+'" data-ei="'+ei+'" data-si="'+si+'" id="set-row-'+ei+'-'+si+'">'+
    '<div class="set-n'+(done?' done':'')+'">'+etich+'</div>'+
    '<input type="number" class="set-inp" data-kg data-ei="'+ei+'" data-si="'+si+'" value="'+esc(s.peso)+'" placeholder="'+esc(_lastKg(last))+'" min="0" step="0.5" inputmode="decimal" aria-label="Peso, '+esc(e.nome)+', giro '+(Math.floor(si/_nGiro(e))+1)+'" oninput="updSet('+ei+','+si+',\'peso\',this.value)"'+dis+'/>'+
    '<input type="text" class="set-inp" value="'+esc(s.sec==null?'':s.sec)+'" placeholder="'+(+e.secPrevisti||0)+' s" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Secondi, '+esc(e.nome)+', giro '+(Math.floor(si/_nGiro(e))+1)+'" oninput="updSet('+ei+','+si+',\'sec\',_digits(this))"'+dis+'/>'+
    '<button class="set-w ci-play'+(run?' run':'')+'" type="button" id="ci-play-'+ei+'-'+si+'" data-a="ci-tempo" data-ei="'+ei+'" data-si="'+si+'" aria-label="'+(run?'Ferma il tempo':'Avvia '+(+e.secPrevisti||0)+' secondi')+'"'+dis+'>'+(run?fmtMinSec(Math.max(0,Math.ceil((_tempo.end-Date.now())/1000))):ic('play'))+'</button>'+
    '<button class="set-chk'+(done?' on':'')+'" data-a="toggle-set" data-ei="'+ei+'" data-si="'+si+'" aria-pressed="'+(done?'true':'false')+'" aria-label="'+esc(e.nome)+', giro '+(Math.floor(si/_nGiro(e))+1)+(done?' fatto':' da fare')+'">'+ic('check')+'</button>'+
  '</div>';
}
function ciGiro(key){
  var p=key.lastIndexOf(':'),cid=key.slice(0,p),si=+key.slice(p+1),ei=_sess.esercizi.findIndex(function(e){return e.circuito&&e.circuito.id===cid;});
  if(ei<0)return;var r=_circRange(ei),nx=_circProssima(r);
  var aperto=_giriAperti[key]!==undefined?_giriAperti[key]:(!!nx&&nx.g===si);
  _giriAperti[key]=!aperto;
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;renderSessionPage();if(sc)sc.scrollTop=sy;
}
function ciAggiungiGiro(ei){
  var r=_circRange(ei);if(!r)return;var g=_circGiri(r);
  for(var i=r.a;i<r.b;i++){var e=_sess.esercizi[i];while(e.serie.length<(g+1)*_nGiro(e))e.serie.push({rep:'',peso:'',completata:false,warmup:false,drops:[]});e.chiuso=false;}
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;quickSaveSession();renderSessionPage();if(sc)sc.scrollTop=sy;
}
// Dopo una serie del circuito: pausa tra gli esercizi, o di fine giro; a circuito finito come dopo l'ultima serie
function _circDopo(ei,si){
  var r=_circRange(ei);if(!r)return;
  var c=r.c,nx=_circProssima(r),sec;
  // pausa dopo questo esercizio (uguale per tutti o sua), oppure quella di fine giro
  var pe=_sess.esercizi[ei].pausaDopo;
  if(nx)sec=_giroFatto(r,Math.floor(si/_nGiro(_sess.esercizi[ei])))?c.pausaGiro:(pe!=null?+pe:c.pausaEs);
  else{if(S.settings&&S.settings.autoTimerLastEx===false){_fermaTimer();return;}sec=c.pausaGiro||_lastPreset;}
  if(+sec>0)startExTimer(ei,+sec);else _fermaTimer();
  if(nx){var row=document.getElementById('set-row-'+nx.ei+'-'+nx.si);if(row){var b=row.getBoundingClientRect();if(b.top<160||b.bottom>window.innerHeight-20)row.scrollIntoView({block:'center',behavior:'smooth'});}}
}
// Esercizio a tempo: tocco = conto alla rovescia (la pausa in corso si ferma); di nuovo = ferma e tiene il tempo fatto.
// Allo zero: bip, e i secondi vanno nel campo; la serie si segna con la spunta.
function ciTempo(ei,si){
  var e=_sess&&_sess.esercizi[ei],s=e&&e.serie[si];if(!s||s.completata)return;
  if(_tempo&&_tempo.ei===ei&&_tempo.si===si)return _tempoFine(true);
  if(_tempo)_tempoFine(true);
  _fermaTimer();
  var tot=Math.max(1,+e.secPrevisti||+s.sec||30);
  _tempo={ei:ei,si:si,tot:tot,start:Date.now(),end:Date.now()+tot*1000,iv:0};
  _tempo.iv=setInterval(_tempoTick,250);_tempoTick();
  if(typeof _acquireWakeLock==='function')_acquireWakeLock();
}
function _tempoTick(){
  var t=_tempo;if(!t)return;
  var rest=Math.max(0,Math.ceil((t.end-Date.now())/1000)),b=document.getElementById('ci-play-'+t.ei+'-'+t.si);
  if(b){b.classList.add('run');b.textContent=fmtMinSec(rest);}
  if(rest<=0)_tempoFine(false);
}
function _tempoFine(fermato){
  var t=_tempo;if(!t)return;clearInterval(t.iv);_tempo=null;
  var e=_sess&&_sess.esercizi[t.ei],s=e&&e.serie[t.si];
  if(s&&!s.completata)s.sec=String(fermato?Math.min(t.tot,Math.round((Date.now()-t.start)/1000)):t.tot);
  if(!fermato){try{playBeep();}catch(x){}if(navigator.vibrate)navigator.vibrate([200,100,200]);}
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;quickSaveSession();renderSessionPage();if(sc)sc.scrollTop=sy;
  var ck=document.querySelector('#set-row-'+t.ei+'-'+t.si+' .set-chk');if(ck&&!fermato)ck.classList.add('pronto');
}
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
// PER-EXERCISE TIMER
// ══════════════════════════════════════════
// Posizione attuale di un timer (gli esercizi si possono riordinare mentre il recupero scorre)
function _exKeyOf(t){for(var k in _exTimers){if(_exTimers[k]===t)return +k;}return -1;}
function startExTimer(ei,secOverride){
  if(!_sess)return;
  var _exRec=secOverride||((_sess&&_sess.esercizi[ei]&&_sess.esercizi[ei].recupero>0)?_sess.esercizi[ei].recupero:_lastPreset);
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
  if(!_exTimers[ei])_exTimers[ei]={sec:_lastPreset,total:_lastPreset,running:false,interval:null,endTime:0};
  var t=_exTimers[ei];
  if(t.sec===0){
    // Reset: riporta valori di default
    clearInterval(t.interval);t.interval=null;
    t.sec=_lastPreset;t.total=_lastPreset;t.running=false;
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
  if(!_exTimers[ei])_exTimers[ei]={sec:_lastPreset,total:_lastPreset,running:false,interval:null,endTime:0};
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
function toggleWarmup(ei,si){
  if(!_sess)return;
  var s=_sess.esercizi[ei]&&_sess.esercizi[ei].serie[si];
  if(!s||s.completata)return;
  s.warmup=!s.warmup;quickSaveSession();
  var row=document.getElementById('set-row-'+ei+'-'+si);
  if(row)row.classList.toggle('wu',s.warmup);
  var wb=document.getElementById('wb-'+ei+'-'+si);
  if(wb){wb.classList.toggle('on',s.warmup);wb.setAttribute('aria-pressed',s.warmup?'true':'false');}
}
// Esercizio finito: tutte le serie fatte, e anche i loro drop (un drop ancora da fare non va nascosto)
function _esFinito(e){
  if(isCardio(e))return !!e.completata;
  return !!e&&e.serie.length>0&&e.serie.every(function(s){return s.completata&&(s.drops||[]).every(function(d){return d.completata;});});
}
// Esercizi dello stesso superset (sempre aperti insieme); un esercizio da solo e' un gruppo di uno
function _gruppoEs(ei){
  var e=_sess.esercizi[ei];if(!e)return [];
  if(e.circuito){var r=_circRange(ei),o=[];for(var i=r.a;i<r.b;i++)o.push(i);return o;}   // un circuito si apre e chiude tutto insieme
  if(!e.supersetGroup)return [ei];
  var g=[];_sess.esercizi.forEach(function(x,i){if(x.supersetGroup===e.supersetGroup)g.push(i);});return g;
}
function _apriGruppo(ei){_gruppoEs(ei).forEach(function(i){_sess.esercizi[i].chiuso=false;});}
// Dopo un esercizio finito (e chiuso da solo) si apre il prossimo da fare, se non ce n'e' gia' uno aperto.
// Impostazioni › Allenamento: "il successivo" (quelli lasciati indietro restano chiusi) o "il primo da finire".
function _apriProssimo(ei){
  var L=_sess.esercizi;
  if(L.some(function(x){return !x.chiuso&&!_esFinito(x);}))return -1;
  var primo=S.settings.esApriDopo==='primo',t=-1;
  for(var i=primo?0:ei+1;i<L.length;i++){if(!_esFinito(L[i])){t=i;break;}}
  if(t>=0)_apriGruppo(t);
  return t;
}
// Impostazioni › Allenamento › "Chiudi gli esercizi completati": l'esercizio appena finito si chiude da solo
// dopo un attimo (si vede la spunta); non se nel frattempo si sta scrivendo o se e' stato riaperto/cambiato.
function _autoChiudi(e){
  if(!S.settings||S.settings.esChiudibili===false||S.settings.esChiudiAuto===false)return;
  if(!_esFinito(e)||e.chiuso)return;
  // circuito: si chiude quando sono finiti tutti i suoi esercizi
  var tutti=function(){var i=_sess.esercizi.indexOf(e);return i<0?[]:e.circuito?_gruppoEs(i):[i];};
  if(!tutti().every(function(i){return _esFinito(_sess.esercizi[i]);}))return;
  setTimeout(function(){
    if(!_sess||_sess.esercizi.indexOf(e)<0||!_esFinito(e)||e.chiuso)return;
    var g=tutti();if(!g.every(function(i){return _esFinito(_sess.esercizi[i]);}))return;
    var ae=document.activeElement;
    if(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA')&&ae.closest&&ae.closest('#pg-session'))return;
    g.forEach(function(i){_sess.esercizi[i].chiuso=true;});
    var nx=_apriProssimo(g[g.length-1]);
    var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;
    quickSaveSession();renderSessionPage();
    if(sc)sc.scrollTop=sy;
    if(nx>=0)_gruppoEs(nx).forEach(function(i){var c=document.getElementById('sess-es-'+i);if(c)c.classList.add('apre');});
  },650);
}
// Apre o chiude un esercizio dell'allenamento (lo stato resta anche se l'app si chiude a meta')
function toggleEs(ei){
  if(!_sess||!_sess.esercizi[ei])return;
  // si apre o chiude solo questo (gli altri restano come sono); aprendo un esercizio di un superset si apre tutto il superset
  var e=_sess.esercizi[ei],apri=!!e.chiuso,g=apri?_gruppoEs(ei).filter(function(i){return _sess.esercizi[i].chiuso;}):[ei];
  if(apri)_apriGruppo(ei);else (e.circuito?_gruppoEs(ei):[ei]).forEach(function(i){_sess.esercizi[i].chiuso=true;});
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;
  quickSaveSession();renderSessionPage();
  if(sc)sc.scrollTop=sy;
  if(apri)g.forEach(function(i){var c=document.getElementById('sess-es-'+i);if(c)c.classList.add('apre');});
}
function renderSessionPage(){
  try{
    _kgSugVia();
    if(!_sess)return;
    var g=giornoAnyById(_sess.schedaId);
    var totEs=_sess.esercizi.length;
    var doneEs=_sess.esercizi.filter(_esFinito).length;
    var headerHTML='<div class="s-top"><div class="s-nav">'+
      '<div class="s-nav-l"><button class="icon-btn s-min" data-a="sess-min" aria-label="Riduci l\u2019allenamento: torni all\u2019app e continua">'+ic('chevdown')+'</button>'+
      '<button class="btn-tx" data-a="cancel-session">Esci</button></div>'+
      '<div class="s-nav-c"><div class="s-nav-t">'+esc((g&&g.nome)||'Allenamento')+'</div>'+
        '<div class="s-nav-s"><span id="sess-timer">'+fmtSec(_sessSec)+'</span><span>'+doneEs+' di '+totEs+' esercizi</span></div></div>'+
      '<button class="btn-tx strong" data-a="end-session">Fine</button>'+
    '</div>'+restBarHTML()+'</div>';
    var esHTML='<div class="s-body">';
    // circuito: un blocco con tutti i suoi esercizi; cardio: la sua scheda; gli altri come sempre
    for(var ei=0;ei<_sess.esercizi.length;){
      var e=_sess.esercizi[ei],r=e.circuito?_circRange(ei):null;
      if(r){esHTML+=circuitoHTML(r);ei=r.b;continue;}
      esHTML+=isCardio(e)?cardioHTML(e,ei):exerciseHTML(e,ei);ei++;
    }
    esHTML+='<div class="s-actions">'+
      '<button class="btn bg2 btn-lg" onclick="openFlyExercise()">'+ic('plus')+'Aggiungi esercizio</button>'+
      '<button class="btn bp btn-lg" data-a="end-session">Termina allenamento</button></div>';
    esHTML+='</div>';
    var content=document.getElementById('session-content');
    if(content)content.innerHTML=headerHTML+esHTML;
    _initSessionDrag();
  }catch(err){console.error('renderSessionPage:',err);}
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
// ── Allenamento ridotto: si torna all'app senza interromperlo (timer e notifiche continuano);
//    la capsula sopra la barra in basso lo riapre ──
function minimizeSession(){
  if(!_sess)return;
  closeTimerFullscreen();
  document.getElementById('pg-session').classList.remove('on');
  renderAll();
  _renderMini();
}
function restoreSession(){
  if(!_sess)return;
  closeMo();
  document.getElementById('pg-session').classList.add('on');
  _renderMini();
}
function _renderMini(){
  var el=document.getElementById('sess-mini');if(!el)return;
  var pgs=document.getElementById('pg-session');
  var show=!!_sess&&!!pgs&&!pgs.classList.contains('on');
  el.classList.toggle('on',show);
  if(!show){if(el.innerHTML)el.innerHTML='';return;}
  var g=giornoAnyById(_sess.schedaId);
  var rest=(_restRunning&&_restSec>0)?'<span class="sm-rest">Recupero '+fmtSec(_restSec)+'</span>':'';
  el.innerHTML='<span class="sm-dot" aria-hidden="true"></span>'+
    '<span class="sm-main"><span class="sm-t">'+esc((g&&g.nome)||'Allenamento')+'</span>'+
    '<span class="sm-s">'+fmtSec(_sessSec)+rest+'</span></span>'+
    '<span class="sm-go">Riprendi</span>';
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
function restPreset(sec){
  _lastPreset=sec;_restSec=sec;_restTotal=sec;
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
// ══ FULLSCREEN TIMER (REST + PER-ESERCIZIO) ══
var _restFullscreenEl=null;
var _fsMode=null;
 // 'rest' | 'ex'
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
function updSet(ei,si,field,val){
  try{if(_sess&&_sess.esercizi[ei])_sess.esercizi[ei].serie[si][field]=(field==='peso'?(parseFloat(String(val).replace(',','.'))||0):val);}catch(e){}
}
// ── Peso dell'ultima volta, su richiesta: toccando il campo kg vuoto di una serie di lavoro da fare compare
// una pillola "Ultima volta 57,5 kg"; un tocco la scrive (solo il peso di quella serie: niente ripetizioni,
// riscaldamento o drop, nessuna serie segnata, nessun timer) e la pillola diventa "Annulla" per qualche secondo.
// Le serie corrispondono per posizione tra le serie di lavoro: una serie aggiunta oltre quelle dell'ultima volta resta vuota.
// Pesi delle serie di lavoro (riscaldamento escluso) nella loro posizione; null se la serie non e' stata fatta o senza peso
function _pesiLavoro(serie){
  return (serie||[]).filter(function(z){return z&&!z.warmup;}).map(function(z){return z.completata!==false&&+z.peso>0?+z.peso:null;});
}
function _kgUltimo(ei,si){
  var e=_sess&&_sess.esercizi[ei],s=e&&e.serie[si];
  if(!s||s.warmup||s.completata)return 0;
  var lp=e.lastPesi||_pesiLavoro(e.lastSerie);   // allenamenti iniziati con versioni precedenti: dalle serie dell'ultima volta
  var k=0;for(var i=0;i<si;i++){if(!e.serie[i].warmup)k++;}
  return +lp[k]>0?+lp[k]:0;
}
var _kgSug=null;
function _kgSugVia(){if(!_kgSug)return;clearTimeout(_kgSug.timer);if(_kgSug.el.parentNode)_kgSug.el.parentNode.removeChild(_kgSug.el);_kgSug=null;}
function _kgSugMostra(inp){
  _kgSugVia();
  if(!_sess||inp.value!==''||inp.disabled)return;
  var ei=+inp.dataset.ei,si=+inp.dataset.si,kg=_kgUltimo(ei,si);if(!kg)return;
  var b=document.createElement('button');
  var _cl=!!_sess.esercizi[ei].corpoLibero;
  b.type='button';b.className='kg-sug';b.innerHTML='<span>Ultima volta</span>'+(_cl?'+':'')+fmtKg(kg)+' kg';
  b.setAttribute('aria-label','Scrivi il peso dell\u2019ultima volta: '+fmtKg(kg)+' kg');
  b.style.left=inp.offsetLeft+'px';
  // sopra il campo; sotto se in alto c'e' la barra del recupero
  var top=document.querySelector('#pg-session .s-top'),lim=top?top.getBoundingClientRect().bottom:0;
  if(inp.getBoundingClientRect().top-48<lim)b.classList.add('sotto');
  // il tocco non toglie la tastiera al campo
  b.addEventListener('pointerdown',function(ev){ev.preventDefault();});
  b.addEventListener('mousedown',function(ev){ev.preventDefault();});
  b.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();_kgSugTocco();});
  inp.parentNode.appendChild(b);
  _kgSug={el:b,inp:inp,ei:ei,si:si,kg:kg,scritto:false,timer:0};
}
function _kgSugTocco(){
  var k=_kgSug;if(!k||!_sess||!_sess.esercizi[k.ei])return;
  var s=_sess.esercizi[k.ei].serie[k.si];
  if(!k.scritto){
    if(k.inp.value!==''||!s||s.completata)return _kgSugVia();
    k.inp.value=String(k.kg);updSet(k.ei,k.si,'peso',k.kg);
    k.inp.classList.remove('kg-ok');void k.inp.offsetWidth;k.inp.classList.add('kg-ok');
    k.scritto=true;k.el.classList.add('ann');k.el.textContent='Annulla';
    k.el.setAttribute('aria-label','Annulla: togli il peso appena scritto');
    k.timer=setTimeout(_kgSugVia,4000);
    quickSaveSession();
  } else {
    // si toglie solo il valore appena scritto (se nel frattempo non e' stato cambiato)
    var inp=k.inp;
    if(s&&!s.completata&&inp.value===String(k.kg)){inp.value='';s.peso='';quickSaveSession();}
    _kgSugMostra(inp);
  }
}
// "Aggiungi serie": si sceglie se e' una serie normale o di riscaldamento (che va sopra la prima serie)
function addSet(ei){
  if(!_sess)return;
  const e=_sess.esercizi[ei];if(!e)return;
  askChoice('Aggiungi una serie',e.nome||'',[
    {label:'Serie',kind:'',fn:function(){_aggiungiSerie(ei,false);}},
    {label:'Serie di riscaldamento',kind:'',fn:function(){_aggiungiSerie(ei,true);}},
    {label:'Annulla',kind:'cancel',fn:null}]);
}
function _aggiungiSerie(ei,riscaldamento){
  if(!_sess)return;
  const e=_sess.esercizi[ei];if(!e)return;
  if(riscaldamento){
    if(!e.warmupSerie)e.warmupSerie=[];
    e.warmupSerie.push({peso:'',rep:'',completata:false});   // valori da scrivere: i suggerimenti sono in grigio
    e.warmupEnabled=true;
  } else {
    e.serie.push({rep:'',peso:'',completata:false,warmup:false,drops:[]});
  }
  if(e.chiuso)e.chiuso=false;   // serie nuova da fare: l'esercizio si riapre
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;
  quickSaveSession();
  renderSessionPage();
  if(sc)sc.scrollTop=sy;
}
// Esercizio della scheda che corrisponde a un esercizio dell'allenamento (per id, oppure per nome e presa)
function _esInScheda(g,e){
  var l=esPiatti(g),n=(e.nome||'').trim().toLowerCase();
  return l.find(function(x){return x.id===e.esercizioId;})||
    l.find(function(x){return (x.nome||'').trim().toLowerCase()===n&&(x.presa||'')===(e.presa||'');})||null;
}
// Cosa e' cambiato durante l'allenamento rispetto alla scheda: esercizi nuovi, numero di serie,
// riscaldamento, ripetizioni, recupero. Ogni voce si puo' tenere nella scheda dal riepilogo finale.
var _aggCorrenti=[];
function _aggiunte(){
  var g=_sess&&giornoById(_sess.schedaId);if(!g)return [];
  var out=[];
  var rec=function(v){v=+v||0;return v?fmtSecRec(v):'predefinito';};
  var rip=function(r){return String(r||'').split(',').map(function(x){return x.trim();}).join(', ')||'–';};
  _sess.esercizi.forEach(function(e,ei){
    if(isCardio(e)||e.circuito)return;   // cardio e circuiti si cambiano nella scheda
    var p=_esInScheda(g,e),ns=e.serie.length,nw=(e.warmupSerie||[]).length;
    if(!p){out.push({tipo:'es',ei:ei,txt:e.nome,sub:'Esercizio nuovo, '+ns+' serie'+(nw?' e '+nw+' di riscaldamento':'')});return;}
    var ps=+p.serie||0,pw=p.warmupEnabled?(+p.warmupCount||0):0;
    if(ns!==ps)out.push({tipo:'serie',ei:ei,txt:e.nome,sub:'Serie: '+ps+' → '+ns});
    if(nw!==pw)out.push({tipo:'wu',ei:ei,txt:e.nome,sub:'Riscaldamento: '+pw+' → '+nw+(nw===1?' serie':' serie')});
    var tr=e.target&&e.target.rep!=null?String(e.target.rep).trim():'';
    if(tr&&tr!==String(p.rep||'').trim())out.push({tipo:'rep',ei:ei,txt:e.nome,sub:'Ripetizioni: '+rip(p.rep)+' → '+rip(tr)});
    if((+e.recupero||0)!==(+p.recupero||0))out.push({tipo:'rec',ei:ei,txt:e.nome,sub:'Recupero: '+rec(p.recupero)+' → '+rec(e.recupero)});
  });
  return out;
}
// Porta nella scheda le voci attivate nel riepilogo; restituisce quante
function _applicaAggiunte(){
  var g=_sess&&giornoById(_sess.schedaId),n=0;if(!g)return 0;
  _aggCorrenti.forEach(function(a,i){
    var cb=document.getElementById('agg-'+i);if(!cb||!cb.checked)return;
    var e=_sess.esercizi[a.ei];if(!e)return;
    var p=_esInScheda(g,e),w=e.warmupSerie||[];
    if(a.tipo==='es'){
      if(p)return;
      g.esercizi.push({id:e.esercizioId||uid(),nome:e.nome,presa:e.presa||'',serie:e.serie.length,corpoLibero:!!e.corpoLibero,
        rep:(e.target&&e.target.rep)||'',repMode:(e.target&&e.target.repMode)||'uniform',recupero:e.recupero||0,note:'',obiettivo:e.obiettivo||0,
        contrPeak:!!e.contrPeak,contrPeakSec:e.contrPeakSec||2,contrPeakConfig:e.contrPeakConfig||null,
        warmupEnabled:w.length>0,warmupCount:w.length,warmupRep:(w[0]&&w[0].rep)||'10',warmupRecupero:e.warmupRecupero||45,warmupPreRest:e.warmupPreRest||90,
        dropset:!!e.dropset,dropsetConfig:e.dropsetConfig||null});
    } else if(!p)return;
    else if(a.tipo==='serie'){
      p.serie=e.serie.length;
      // ripetizioni diverse per serie: l'elenco segue il nuovo numero di serie (la serie nuova prende quelle dell'ultima)
      if(p.repMode==='per_serie'&&String(p.rep).indexOf(',')>=0){var r=String(p.rep).split(',');while(r.length<p.serie)r.push(r[r.length-1]);p.rep=r.slice(0,p.serie).join(',');}
    } else if(a.tipo==='wu'){
      p.warmupEnabled=w.length>0;p.warmupCount=w.length;if(w.length&&!p.warmupRep)p.warmupRep=(w[0]&&w[0].rep)||'10';
    } else if(a.tipo==='rep'){
      p.rep=e.target.rep;p.repMode=e.target.repMode||p.repMode;
    } else if(a.tipo==='rec'){
      p.recupero=+e.recupero||0;
    }
    n++;
  });
  return n;
}
// Serie (o drop, o riscaldamento) segnata senza aver scritto peso o ripetizioni: restano 0 e 0.
// I numeri in grigio (ultima volta, ripetizioni previste) sono solo suggerimenti e non vengono mai copiati.
function _zeroSeVuota(x){
  if(x.peso===''||x.peso===null||x.peso===undefined)x.peso=0;
  if(x.rep===''||x.rep===null||x.rep===undefined)x.rep='0';
}
function toggleSet(ei,si,force){
  ei=parseInt(ei,10);si=parseInt(si,10);
  if(!_sess)return;
  const s=_sess.esercizi[ei]&&_sess.esercizi[ei].serie[si];
  if(!s)return;
  // avviso se manca il peso su una serie normale (si puo' segnare lo stesso); non nei circuiti (si va veloci)
  // ne' negli esercizi a corpo libero (il peso e' solo quello aggiunto, facoltativo)
  if(!force&&!s.completata&&!s.warmup&&!_sess.esercizi[ei].circuito&&!_sess.esercizi[ei].corpoLibero&&(s.peso===''||s.peso===null||s.peso===undefined||+s.peso<=0)){
    askChoice('Manca il peso','La serie '+(si+1)+' di '+(_sess.esercizi[ei].nome||'questo esercizio')+' non ha il peso. Vuoi segnarla come fatta lo stesso?',
      [{label:'Segna come fatta',kind:'',fn:function(){toggleSet(ei,si,true);}},
       {label:'Annulla',kind:'cancel',fn:null}]);
    return;
  }
  s.completata=!s.completata;
  if(s.completata){_zeroSeVuota(s);if(_sess.esercizi[ei].modo==='tempo'&&(s.sec===''||s.sec==null))s.sec='0';}
  if(s.completata&&_tempo&&_tempo.ei===ei&&_tempo.si===si){clearInterval(_tempo.iv);_tempo=null;}
  // Se la serie viene DE-completata, resetta anche i drops
  if(!s.completata&&s.drops&&s.drops.length>0){
    s.drops.forEach(function(d){d.completata=false;});
  }
  if(navigator.vibrate)navigator.vibrate(30);
  quickSaveSession();
  const _sc=document.getElementById('pg-session');
  const _sy=_sc?_sc.scrollTop:0;
  renderSessionPage();
  if(_sc)_sc.scrollTop=_sy;
  if(s.completata)_autoChiudi(_sess.esercizi[ei]);
  if(s.completata&&_sess.esercizi[ei].circuito)_circDopo(ei,si);
  else if(s.completata){
    var _rec=(_sess.esercizi[ei]&&_sess.esercizi[ei].recupero>0)?_sess.esercizi[ei].recupero:_lastPreset;
    var _shouldExTimer=true;
    // SUPERSET: avvia il timer per-esercizio solo quando tutti hanno completato la stessa serie
    var _sGrp=_sess.esercizi[ei]&&_sess.esercizi[ei].supersetGroup;
    if(_sGrp){
      var _gIdx=[];
      _sess.esercizi.forEach(function(e,i2){if(e.supersetGroup===_sGrp)_gIdx.push(i2);});
      if(_gIdx.length>1){
        var _cnts=_gIdx.map(function(i2){return _sess.esercizi[i2].serie.filter(function(s){return s.completata;}).length;});
        var _minC=Math.min.apply(null,_cnts),_maxC=Math.max.apply(null,_cnts);
        if(_minC!==_maxC)_shouldExTimer=false;
        else _rec=Math.max.apply(null,_gIdx.map(function(i2){return(_sess.esercizi[i2].recupero>0)?_sess.esercizi[i2].recupero:_lastPreset;}));
      }
    }
    // Se la serie ha drops NON ancora completati → NON avviare timer (partirà dall'ultimo drop)
    if(_shouldExTimer&&s.drops&&s.drops.length>0){
      var _allDropsDone=s.drops.every(function(d){return d.completata;});
      if(!_allDropsDone)_shouldExTimer=false;
    }
    // Timer grande (rest bar) NON parte in automatico — solo manuale
    // Timer per-esercizio parte in automatico
    if(_shouldExTimer){
      // "Recupero anche dopo l'ultima serie" (Impostazioni › Allenamento), con ultima serie = quella che finisce
      // l'esercizio, in qualunque ordine si segnino le serie:
      // - attivo: il recupero dell'esercizio riparte da capo (gli altri timer si fermano);
      // - spento: nessun recupero, e si ferma anche quello eventualmente ancora in corso.
      if(_esFinito(_sess.esercizi[ei])&&S.settings&&S.settings.autoTimerLastEx===false)_fermaTimer();
      else startExTimer(ei,_rec);
    }
  }
}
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
  const nCardio=_sess.esercizi.filter(function(e){return isCardio(e)&&e.completata;}).length;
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
    var cs=e.serie.filter(function(s){return s.completata&&s.peso>0&&!s.warmup;});
    if(!cs.length)return;
    var curMax=Math.max.apply(null,cs.map(function(s){return parseFloat(String(s.peso).replace(',','.'))||0;}));
    var storedPR=S.pr&&S.pr[e.esercizioId]?S.pr[e.esercizioId].peso:null;
    var _hist=esHistory(e.esercizioId,e.nome,e.presa),_histMax=esRecordKg(_hist);
    var isPR=curMax>0&&curMax>_histMax&&(storedPR===null||curMax>storedPR);
    if(isPR)_newPRs.push({id:e.esercizioId,nome:e.nome,peso:curMax});
    var prevMax=_prevMax(_hist);
    var tr;
    if(prevMax===null)tr='<span class="trend eq">Prima volta</span>';
    else{var df=+(curMax-prevMax).toFixed(1);
      tr=df>0?'<span class="trend up">+'+fmtKg(df)+' kg</span>':df<0?'<span class="trend dn">−'+fmtKg(-df)+' kg</span>':'<span class="trend eq">Come l’ultima volta</span>';}
    var sub=fmtKg(curMax)+' kg il peso massimo';
    var _objKg=e.obiettivo&&+e.obiettivo>0?+e.obiettivo:null;
    if(_objKg&&curMax>0){var _pct=Math.round((curMax/_objKg)*100);sub+=_pct>=100?', obiettivo raggiunto':', '+_pct+'% dell’obiettivo di '+fmtKg(_objKg)+' kg';}
    esRiep+='<div class="cell"><div class="cell-l"><div class="cell-t">'+esc(e.nome)+(isPR&&prevMax!==null?'<span class="pill or">Record</span>':'')+'</div><div class="cell-s">'+sub+'</div></div>'+tr+'</div>';
  });
  var _volTxt=totVol>=1000?fmtKg(Math.round(totVol/100)/10)+' t':Math.round(totVol)+' kg';
  const el=document.getElementById('session-end-summary');
  if(el)el.innerHTML=
    '<div class="sum-stats">'+
      '<div class="stat"><div class="stat-v">'+_sess.durata+'</div><div class="stat-l">Minuti</div></div>'+
      '<div class="stat"><div class="stat-v">'+totEs+'</div><div class="stat-l">Esercizi</div></div>'+
      '<div class="stat"><div class="stat-v">'+totSerie+'</div><div class="stat-l">Serie</div></div>'+
      (totVol>0?'<div class="stat"><div class="stat-v" style="white-space:nowrap">'+_volTxt.replace(/ (kg|t)$/,'<span class="stat-u"> $1</span>')+'</div><div class="stat-l">Volume</div></div>':'')+
    '</div>'+
    (esRiep?'<div class="set-h">Rispetto all’ultima volta</div><div class="cells">'+esRiep+'</div>':'')+_aggiunteHTML();
  // nessuna serie fatta: prima di salvare si chiede conferma
  if(totSerie===0&&!nCardio){
    confirmDel(
      'Sessione vuota',
      'Non hai completato nessuna serie. Vuoi salvare comunque?',
      function(){openMo('mo-session-end');},
      'Salva comunque'
    );
  } else {
    openMo('mo-session-end');
  }
}
// Riepilogo: le modifiche dell'allenamento, ognuna con l'interruttore per tenerla nella scheda (spento di base)
function _aggiunteHTML(){
  _aggCorrenti=_aggiunte();if(!_aggCorrenti.length)return '';
  var g=giornoById(_sess.schedaId);
  return '<div class="set-h">Da tenere nella scheda</div><div class="cells">'+_aggCorrenti.map(function(a,i){
    return '<div class="cell"><div class="cell-l"><div class="cell-t">'+esc(a.txt)+'</div><div class="cell-s">'+esc(a.sub)+'</div></div>'+
      '<label class="sw"><input type="checkbox" id="agg-'+i+'" aria-label="Tieni nella scheda: '+esc(a.txt)+', '+esc(a.sub)+'"/><span class="sw-track"></span><span class="sw-thumb"></span></label></div>';
  }).join('')+'</div><div class="hint">Durante l\u2019allenamento hai cambiato queste cose rispetto alla scheda. Attiva quelle da tenere in '+esc((g&&g.nome)||'questo giorno')+' per le prossime volte.</div>';
}
function saveSession(){
  if(!_sess)return;
  var _nAgg=_applicaAggiunte();   // aggiunte da tenere nella scheda (scelte nel riepilogo)
  closeTimerFullscreen();_releaseWakeLock();
  clearAutoSave();_ntfyCancel();
  _sess.id=uid();
  const noteEl=document.getElementById('session-note');
  _sess.note=(noteEl&&noteEl.value.trim())||'';
  if(typeof _newPRs!=='undefined'){_newPRs.forEach(function(pr){if(!S.pr)S.pr={};S.pr[pr.id]={peso:pr.peso,data:today()};});}
  var _prMsg=typeof _newPRs!=='undefined'&&_newPRs.length?(_newPRs.length===1?', 1 nuovo record':', '+_newPRs.length+' nuovi record'):'';_newPRs=[];
  _sess.esercizi.forEach(function(e){delete e.chiuso;delete e.ultima;});   // aperto/chiuso e "ultima volta" servono solo durante l'allenamento
  if(_tempo){clearInterval(_tempo.iv);_tempo=null;}_giriAperti={};
  S.sessioni.push(_sess);
  save();closeMo();
  document.getElementById('pg-session').classList.remove('on');
  _stopSessionTicker();
  clearInterval(_restInterval);_restInterval=null;
  _restRunning=false;_restSec=_lastPreset;
  Object.values(_exTimers).forEach(function(t){clearInterval(t.interval);});_exTimers={};
  _activeExTimerKey=null;_restTotal=_lastPreset;
  _sess=null;_sessSec=0;_sessStartTime=0;_renderMini();
  renderAll();ping('Allenamento salvato'+_prMsg+(_nAgg?', scheda aggiornata':''));
  _pgScroll.storico=0; // l'allenamento appena salvato e' in cima allo Storico
  if(curPage==='storico')window.scrollTo(0,0);
  go('storico');
}
function cancelSession(){
  confirmDel('Esci senza salvare','I dati di questa sessione andranno persi.',function(){
    closeTimerFullscreen();_releaseWakeLock();
    clearAutoSave();_ntfyCancel();
    _stopSessionTicker();
    clearInterval(_restInterval);_restInterval=null;
    Object.values(_exTimers).forEach(function(t){clearInterval(t.interval);});_exTimers={};
    _activeExTimerKey=null;
    _restRunning=false;_restSec=_lastPreset;_restTotal=_lastPreset;
    _newPRs=[];
    document.getElementById('pg-session').classList.remove('on');
    if(_tempo){clearInterval(_tempo.iv);_tempo=null;}_giriAperti={};
    _sess=null;_sessSec=0;_renderMini();
    renderAll();
  });
}
// ══ AUDIO BEEP ══
// ══ GESTIONE AUDIO OTTIMIZZATA PER SCHERMO ACCESO ══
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
// ══ NOTA ESERCIZIO ══
function updWarmup(ei,wi,field,val){
  if(!_sess||!_sess.esercizi[ei])return;
  var _e=_sess.esercizi[ei];
  if(!_e.warmupSerie||!_e.warmupSerie[wi])return;
  _e.warmupSerie[wi][field]=(field==='peso'?(parseFloat(String(val).replace(',','.'))||0):val);
}
function toggleWarmupSet(ei,wi){
  if(!_sess||!_sess.esercizi[ei])return;
  var _e=_sess.esercizi[ei];
  if(!_e.warmupSerie||!_e.warmupSerie[wi])return;
  var _w=_e.warmupSerie[wi];
  var _wasCompleted=_w.completata;
  _w.completata=!_wasCompleted;
  if(_w.completata)_zeroSeVuota(_w);
  if(navigator.vibrate)navigator.vibrate(20);
  quickSaveSession();
  // Aggiorna sempre UI preservando scroll
  var _sc=document.getElementById('pg-session');
  var _sy=_sc?_sc.scrollTop:0;
  renderSessionPage();
  if(_sc)_sc.scrollTop=_sy;
  // Avvia timer solo se si sta COMPLETANDO (non de-completando)
  if(!_wasCompleted){
    var _isLastWu=_e.warmupSerie.every(function(w){return w.completata;});
    var _timerSec=_isLastWu?(_e.warmupPreRest||90):(_e.warmupRecupero||45);
    if(_isLastWu){
      ping('Riscaldamento finito: '+_timerSec+' s di recupero');
    }
    startExTimer(ei,_timerSec);
  }
}
function updDrop(ei,si,di,field,val){
  if(!_sess||!_sess.esercizi[ei])return;
  var _s=_sess.esercizi[ei].serie[si];
  if(!_s||!_s.drops||!_s.drops[di])return;
  _s.drops[di][field]=(field==='peso'?(parseFloat(String(val).replace(',','.'))||0):val);
}
function toggleDrop(ei,si,di){
  if(!_sess||!_sess.esercizi[ei])return;
  var _s=_sess.esercizi[ei].serie[si];
  if(!_s||!_s.drops||!_s.drops[di])return;
  // Impedisci toggle se la serie principale non è completata
  if(!_s.completata)return;
  var _wasCompleted=_s.drops[di].completata;
  _s.drops[di].completata=!_wasCompleted;
  if(!_wasCompleted)_zeroSeVuota(_s.drops[di]);
  quickSaveSession();
  var _allDropsDone=_s.drops.every(function(d){return d.completata;});
  var _sc2=document.getElementById('pg-session');
  var _sy2=_sc2?_sc2.scrollTop:0;
  renderSessionPage();
  if(_sc2)_sc2.scrollTop=_sy2;
  if(!_wasCompleted)_autoChiudi(_sess.esercizi[ei]);
  // Avvia timer solo se si è COMPLETATO l'ultimo drop (non se si sta de-completando)
  if(!_wasCompleted&&_allDropsDone){
    // stessa regola delle serie: drop che finisce l'esercizio e recupero dopo l'ultima serie spento = nessun timer
    var _autoDropOk=true;
    if(S.settings&&S.settings.autoTimerLastEx===false&&_esFinito(_sess.esercizi[ei])){_autoDropOk=false;_fermaTimer();}
    if(_autoDropOk){
      // dopo il dropset: il recupero dell'esercizio (o quello predefinito)
      var _dropRec=(_sess.esercizi[ei]&&_sess.esercizi[ei].recupero>0)?_sess.esercizi[ei].recupero:_lastPreset;
      startExTimer(ei,_dropRec);
      ping('Dropset finito: recupero avviato');
    }
  }
}
function updEsNote(ei,val){if(_sess&&_sess.esercizi[ei])_sess.esercizi[ei].nota=val;}
// ══ AGGIUNGI ESERCIZIO AL VOLO ══
function openFlyExercise(){
  if(!_sess)return;
  // Apre il modale esercizio in modalità "nuovo esercizio per sessione attiva"
  var gId=_sess.schedaId||'';
  openEsercizio(gId,'');
  // Titolo dedicato
  var titEl=document.getElementById('es-mo-title');
  if(titEl)titEl.textContent='Aggiungi all\u2019allenamento';
  // Segna come "nuovo esercizio sessione" con valore speciale -2
  var sessEiEl=document.getElementById('es-sess-ei');
  if(sessEiEl)sessEiEl.value='-2';
  // Nascondi pulsante Elimina
  var delBtn=document.getElementById('es-del-btn');
  if(delBtn)delBtn.style.display='none';
  // Mostra "Salva nel piano"
  var planWrap=document.getElementById('es-save-plan-wrap');
  if(planWrap)planWrap.style.display='';
  var planCb=document.getElementById('es-save-to-plan');
  if(planCb)planCb.checked=false;
  // Popola superset con esercizi della sessione corrente (per indice)
  var ssSel=document.getElementById('es-superset');
  if(ssSel&&_sess.esercizi){
    ssSel.innerHTML='<option value="">Nessuno</option>';
    _sess.esercizi.forEach(function(x,xi){
      var o=document.createElement('option');
      o.value=String(xi);
      o.textContent=x.nome;
      ssSel.appendChild(o);
    });
  }
  // Apri impostazioni avanzate subito
  var advSec=document.getElementById('es-adv-section');
  if(advSec)advSec.style.display='block';
  var advArrow=document.getElementById('es-adv-arrow');
  if(advArrow)advArrow.textContent='▲';
  var advBtn=document.getElementById('es-adv-toggle');
  if(advBtn)advBtn.style.background='rgba(249,115,22,.1)';
  // Valori default: 4 serie, 8-10 rep, recupero default
  var sEl=document.getElementById('es-serie'); if(sEl)sEl.value='4';
  var rEl=document.getElementById('es-rep'); if(rEl)rEl.value='8-10';
  _setRecSel('');
}
function openSessEditEs(ei){
  if(!_sess||!_sess.esercizi[ei])return;
  var e=_sess.esercizi[ei];
  // Riutilizza openEsercizio come base, poi sovrascrive i campi speciali
  // Prima imposta giorno-id e id vuoto per entrare in modalità "nuovo esercizio" della scheda
  var gId=_sess.schedaId||'';
  openEsercizio(gId,'');  // apre il modale base vuoto
  // Ora popola manualmente tutti i campi dal esercizio di sessione
  var nEl=document.getElementById('es-nome'); if(nEl)nEl.value=e.nome||'';
  var sEl=document.getElementById('es-serie'); if(sEl)sEl.value=(e.target&&e.target.serie)||4;
  _setRecSel(e.recupero||0);
  var presaEl=document.getElementById('es-presa'); if(presaEl)presaEl.value=e.presa||'';
  var obEl=document.getElementById('es-obiettivo'); if(obEl)obEl.value=e.obiettivo||'';
  var noEl=document.getElementById('es-note'); if(noEl)noEl.value=e.nota||'';
  var clEl=document.getElementById('es-corpo'); if(clEl)clEl.checked=!!e.corpoLibero;
  // rep mode
  var repModeEl=document.getElementById('es-rep-mode');
  var repMode=(e.target&&e.target.repMode)||'uniform';
  var repVal=(e.target&&e.target.rep)||'8-10';
  if(repModeEl)repModeEl.value=repMode;
  var rutTog=document.getElementById('es-rep-uniform-toggle');
  var unifWrap=document.getElementById('es-rep-uniform-wrap');
  var perWrap=document.getElementById('es-rep-per-serie-wrap');
  var isPerSerie=(repMode==='per_serie');
  if(rutTog)rutTog.checked=!isPerSerie;
  if(unifWrap)unifWrap.style.display=isPerSerie?'none':'';
  var rEl=document.getElementById('es-rep'); if(rEl&&!isPerSerie)rEl.value=repVal;
  if(perWrap){
    perWrap.style.display=isPerSerie?'flex':'none';
    if(isPerSerie){
      renderRepInputs();
      var repParts=repVal.split(',').map(function(s){return s.trim();});
      perWrap.querySelectorAll('input[data-si]').forEach(function(inp){
        var idx2=parseInt(inp.dataset.si);
        if(repParts[idx2]!==undefined)inp.value=repParts[idx2];
      });
    }
  }
  // Contrazione di picco (stesso formato {enabled,secs} usato da scheda e sessione)
  var cpCb=document.getElementById('es-contr-peak');
  if(cpCb){
    cpCb.checked=!!e.contrPeak;
    var cperDiv=document.getElementById('es-contr-per-serie');
    if(cperDiv)cperDiv.innerHTML='';
    togglePeakUI(cpCb);
    if(e.contrPeak&&cperDiv){
      cperDiv.querySelectorAll('.per-serie-row').forEach(function(row,si){
        var cfg=e.contrPeakConfig&&e.contrPeakConfig[si];
        var en=cfg?(cfg.enabled!=null?cfg.enabled:!!cfg.attiva):true;
        var sec=cfg?(cfg.secs||cfg.sec||2):(e.contrPeakSec||2);
        var cb=row.querySelector('input[type=checkbox]');if(cb)cb.checked=en;
        var inp=row.querySelector('input[type=number]');if(inp)inp.value=sec;
      });
    }
  }
  // Riscaldamento
  var wuCb=document.getElementById('es-warmup');
  if(wuCb){
    var _wuOnS=!!(e.warmupEnabled||(e.warmupSerie&&e.warmupSerie.length));
    wuCb.checked=_wuOnS;
    toggleWarmupUI(wuCb);
    var _wuArr=e.warmupSerie||[];
    var wuCount=document.getElementById('es-warmup-count'); if(wuCount)wuCount.value=String(_wuArr.length||e.warmupCount||2);
    var wuRep=document.getElementById('es-warmup-rep'); if(wuRep)wuRep.value=e.warmupRep||(_wuArr[0]&&_wuArr[0].rep)||'10';
    var wuRec=document.getElementById('es-warmup-recupero'); if(wuRec)wuRec.value=String(e.warmupRecupero||45);
    var wuPre=document.getElementById('es-warmup-pre-rest'); if(wuPre)wuPre.value=String(e.warmupPreRest||90);
  }
  // Dropset
  var dsCb=document.getElementById('es-dropset');
  if(dsCb){
    dsCb.checked=!!e.dropset;
    var dsConf=document.getElementById('es-dropset-config');
    if(dsConf)dsConf.innerHTML='';
    toggleDropsetUI(dsCb);
    if(e.dropset&&dsConf){
      dsConf.querySelectorAll('.per-serie-row').forEach(function(row,si){
        var cfg=e.dropsetConfig&&e.dropsetConfig[si];
        var ser=e.serie&&e.serie[si];
        var en=cfg?cfg.enabled:!!(ser&&ser.drops&&ser.drops.length);
        var cnt=cfg?(cfg.count||2):((ser&&ser.drops&&ser.drops.length)||e.dropsetCount||2);
        var cb=row.querySelector('input[type=checkbox]');if(cb)cb.checked=en;
        var sel=row.querySelector('select');if(sel)sel.value=String(cnt);
      });
    }
  }
  // Superset — popola la select con gli altri esercizi della sessione
  var ssSel=document.getElementById('es-superset');
  if(ssSel&&_sess){
    ssSel.innerHTML='<option value="">Nessuno</option>';
    _sess.esercizi.forEach(function(x,xi){
      if(xi!==ei){
        var o=document.createElement('option');
        o.value=xi;
        o.textContent=x.nome;
        if(e.supersetGroup&&x.supersetGroup===e.supersetGroup)o.selected=true;
        ssSel.appendChild(o);
      }
    });
  }
  // Imposta titolo modale
  var titEl=document.getElementById('es-mo-title'); if(titEl)titEl.textContent='Modifica esercizio';
  // Imposta campo sessione
  var sessEiEl=document.getElementById('es-sess-ei'); if(sessEiEl)sessEiEl.value=String(ei);
  // Nascondi pulsante elimina (gestito diversamente in sessione)
  var delBtn=document.getElementById('es-del-btn'); if(delBtn)delBtn.style.display='none';
  // Mostra toggle "Salva anche nel piano"
  var planWrap=document.getElementById('es-save-plan-wrap'); if(planWrap)planWrap.style.display='';
  var planCb=document.getElementById('es-save-to-plan'); if(planCb)planCb.checked=false;
  // Mostra advanced section
  var advSec=document.getElementById('es-adv-section'); if(advSec)advSec.style.display='';
  var advArrow=document.getElementById('es-adv-arrow'); if(advArrow)advArrow.textContent='▲';
}
// ══ AUTO-SAVE ══
var _autoSaveInterval=null;
function quickSaveSession(){
  if(!_sess)return;
  try{localStorage.setItem('gymboard-active',JSON.stringify({sess:_sess,sessSec:_sessSec,sessStartTime:_sessStartTime,savedAt:Date.now()}));}catch(e){}
}
function startAutoSave(){
  clearInterval(_autoSaveInterval);
  quickSaveSession();
  _autoSaveInterval=setInterval(quickSaveSession,15000);
}
function clearAutoSave(){
  clearInterval(_autoSaveInterval);_autoSaveInterval=null;
  try{localStorage.removeItem('gymboard-active');}catch(e){}
}
// ══ RECOVERY SESSIONE INTERROTTA ══
function _checkRecovery(){
  try{
    if(_sess)return; // un allenamento e' gia' in corso
    var raw=localStorage.getItem('gymboard-active');
    if(!raw)return;
    var rec=JSON.parse(raw);
    var minAgo=Math.round((Date.now()-rec.savedAt)/60000);
    if(!rec.sess||minAgo>=180)return;
    var g=giornoAnyById(rec.sess.schedaId);
    var nomeG=(g&&g.nome)||'Sessione';
    var col=(g&&g.colore)||'#FF9F0A';
    var d=document.createElement('div');
    d.id='recovery-banner';
    d.className='rec-banner';
    d.setAttribute('role','alertdialog');d.setAttribute('aria-label','Allenamento interrotto');
    d.innerHTML=
      '<div class="rec-t"><span class="row-dot" style="background:'+esc(col)+'"></span>Allenamento interrotto</div>'+
      '<div class="rec-s">'+esc(nomeG)+', salvato '+(minAgo<1?'meno di un minuto fa':minAgo===1?'un minuto fa':minAgo+' minuti fa')+'. Vuoi riprenderlo da dove eri rimasto?</div>'+
      '<div class="rec-a"><button id="rec-no" class="btn bg2">Ignora</button><button id="rec-yes" class="btn bp">Riprendi</button></div>';
    document.body.appendChild(d);
    document.getElementById('rec-yes').onclick=function(){
      _sess=rec.sess;
      // usa l'ora di inizio reale: il tempo passato ad app chiusa conta nella durata
      _sessStartTime=rec.sessStartTime||(Date.now()-(rec.sessSec*1000));
      _sessSec=Math.max(0,Math.floor((Date.now()-_sessStartTime)/1000));
      document.getElementById('pg-session').classList.add('on');
      renderSessionPage();
      _startSessionTicker();
      startAutoSave();
      if(d.parentNode)d.parentNode.removeChild(d);
    };
    document.getElementById('rec-no').onclick=function(){
      clearAutoSave();
      localStorage.removeItem('gymboard-active');
      if(d.parentNode)d.parentNode.removeChild(d);
    };
  }catch(e){console.error('recovery error',e);}
}
// ══════════════════════════════════════════
// DRAG & DROP ESERCIZI IN SESSIONE
// ══════════════════════════════════════════
var _dragState=null;
function _initSessionDrag(){
  var pg=document.getElementById('pg-session');
  if(!pg||pg._dragInit)return;
  pg._dragInit=true;

  pg.addEventListener('touchstart',function(e){
    var card=e.target.closest('[id^="sess-es-"]');
    if(!card||e.target.closest('button,input,textarea,select'))return;
    var t=e.touches[0];
    _dragState={
      card:card,dragging:false,
      startX:t.clientX,startY:t.clientY,
      currentEi:-1,ghost:null,
      holdTimer:setTimeout(function(){_startDrag(card,t.clientX,t.clientY);},400)
    };
  },{passive:true});

  pg.addEventListener('touchmove',function(e){
    if(!_dragState)return;
    var t=e.touches[0];
    if(!_dragState.dragging){
      if(Math.abs(t.clientX-_dragState.startX)>8||Math.abs(t.clientY-_dragState.startY)>8){
        clearTimeout(_dragState.holdTimer);_dragState=null;
      }
      return;
    }
    e.preventDefault();
    _moveDrag(t.clientX,t.clientY);
  },{passive:false});

  pg.addEventListener('touchend',function(){
    if(!_dragState)return;
    clearTimeout(_dragState.holdTimer);
    if(_dragState.dragging)_endDrag();
    _dragState=null;
  },{passive:true});

  pg.addEventListener('touchcancel',function(){
    if(!_dragState)return;
    clearTimeout(_dragState.holdTimer);
    _cleanDrag();_dragState=null;
  },{passive:true});
  _initSessionPull(pg);
}
// Trascinando verso il basso dall'inizio della pagina l'allenamento si riduce, come il timer a schermo intero
// (stesse soglie); sotto si vede la Home. Se la pagina non e' all'inizio, il dito la fa scorrere come sempre.
function _initSessionPull(pg){
  var p=null;
  pg.addEventListener('touchstart',function(e){
    p=null;
    if(e.touches.length!==1||pg.scrollTop>0||e.target.closest('input,textarea,select'))return;
    p={x:e.touches[0].clientX,y:e.touches[0].clientY,dy:0,on:false,pts:[]};
  },{passive:true});
  pg.addEventListener('touchmove',function(e){
    if(!p)return;
    if((_dragState&&_dragState.dragging)||e.touches.length!==1){_pullAnnulla();return;}
    var t=e.touches[0];
    if(!p.on){
      var dx=t.clientX-p.x,dy0=t.clientY-p.y;
      if(!dx&&!dy0)return;
      // si decide al primo movimento: se aspettasse qualche pixel, l'iPhone avrebbe gia' iniziato il suo
      // scorrimento (l'elastico in cima) e non lascerebbe piu' il gesto all'app
      if(!(dy0>0&&dy0>=Math.abs(dx)&&pg.scrollTop<=0)){p=null;return;}
      p.on=true;
      document.body.classList.add('sess-pull');pg.style.transition='none';
    }
    e.preventDefault();
    // se poi il dito va chiaramente di lato (scorrimento su una serie), la pagina torna al suo posto
    var sx=Math.abs(t.clientX-p.x);
    if(sx>24&&sx>(t.clientY-p.y)*1.5){_pullAnnulla();return;}
    p.dy=Math.max(0,t.clientY-p.y);
    var now=Date.now();p.pts.push({dy:p.dy,t:now});
    while(p.pts.length>2&&now-p.pts[0].t>100)p.pts.shift();
    pg.style.transform=p.dy?'translateY('+p.dy+'px)':'';
  },{passive:false});
  var fine=function(){
    if(!p)return;
    if(!p.on){p=null;return;}
    var dy=p.dy,q=p.pts,v=q.length>1?(q[q.length-1].dy-q[0].dy)/Math.max(1,q[q.length-1].t-q[0].t):0;p=null;
    if(dy>8)_sdBlockClick=Date.now()+400;   // il dito che si alza non preme pulsanti
    if(dy>Math.min(140,window.innerHeight*.18)||(dy>40&&v>.5)){
      pg.style.transition='transform .28s cubic-bezier(.32,.72,0,1)';pg.style.transform='translateY(100%)';
      setTimeout(function(){minimizeSession();pg.style.transition='';pg.style.transform='';document.body.classList.remove('sess-pull');},280);
    } else {
      pg.style.transition='transform .3s cubic-bezier(.32,.72,0,1)';pg.style.transform='';
      setTimeout(function(){if(!p){pg.style.transition='';document.body.classList.remove('sess-pull');}},300);
    }
  };
  var _pullAnnulla=function(){
    if(p&&p.on){pg.style.transition='transform .3s cubic-bezier(.32,.72,0,1)';pg.style.transform='';setTimeout(function(){if(!p)document.body.classList.remove('sess-pull');},300);}
    p=null;
  };
  pg.addEventListener('touchend',fine,{passive:true});
  pg.addEventListener('touchcancel',_pullAnnulla,{passive:true});
}
function _startDrag(card,x,y){
  if(!_dragState)return;
  _dragState.dragging=true;
  _dragState.originalEi=parseInt(card.id.replace('sess-es-',''));
  _dragState.currentEi=_dragState.originalEi;
  if(navigator.vibrate)navigator.vibrate(40);
  // Opacità card originale
  card.style.opacity='0.35';
  card.style.transform='scale(0.97)';
  card.style.transition='none';
  // Ghost
  var rect=card.getBoundingClientRect();
  var ghost=card.cloneNode(true);
  ghost.id='drag-ghost';
  ghost.style.cssText='position:fixed;z-index:9999;width:'+rect.width+'px;top:'+(y-rect.height/2)+'px;left:'+rect.left+'px;opacity:.92;transform:scale(1.04) rotate(1deg);border-radius:16px;pointer-events:none;box-shadow:0 24px 64px rgba(0,0,0,.85);transition:none;';
  document.body.appendChild(ghost);
  _dragState.ghost=ghost;
  _dragState.offsetY=y-rect.top;
}
function _moveDrag(x,y){
  if(!_dragState||!_dragState.ghost)return;
  _dragState.ghost.style.top=(y-_dragState.offsetY)+'px';
  // Trova card sotto il dito
  var cards=document.querySelectorAll('[id^="sess-es-"]');
  cards.forEach(function(c){
    c.style.outline='';c.style.borderColor='';
    var r=c.getBoundingClientRect();
    if(y>=r.top&&y<=r.bottom){
      var ei=parseInt(c.id.replace('sess-es-',''));
      if(ei!==_dragState.originalEi){
        c.style.outline='2px solid var(--or)';
        _dragState.currentEi=ei;
      }
    }
  });
}
function _cleanDrag(){
  if(_dragState&&_dragState.ghost&&_dragState.ghost.parentNode)
    _dragState.ghost.parentNode.removeChild(_dragState.ghost);
  if(_dragState&&_dragState.card){
    _dragState.card.style.opacity='';
    _dragState.card.style.transform='';
  }
  document.querySelectorAll('[id^="sess-es-"]').forEach(function(c){c.style.outline='';});
}
function _endDrag(){
  _cleanDrag();
  _sdBlockClick=Date.now()+700;   // il dito che si alza dopo il trascinamento non deve aprire o chiudere l'esercizio
  var fromEi=_dragState.originalEi;
  var toEi=_dragState.currentEi;
  if(toEi>=0&&toEi!==fromEi&&_sess){
    var arr=_sess.esercizi;
    var item=arr.splice(fromEi,1)[0];
    arr.splice(toEi,0,item);
    // sposta con l'esercizio anche il suo timer di recupero
    var ord=arr.map(function(_,i){return i;});ord.splice(toEi,0,ord.splice(fromEi,1)[0]);
    var nt={};ord.forEach(function(oldI,newI){if(_exTimers[oldI])nt[newI]=_exTimers[oldI];});
    _exTimers=nt;
    if(_activeExTimerKey!==null){var na=ord.indexOf(_activeExTimerKey);_activeExTimerKey=na<0?null:na;}
    if(_fsMode==='ex'&&_fsEi>=0){var nf=ord.indexOf(_fsEi);_fsEi=nf<0?-1:nf;}
    var sc=document.getElementById('pg-session');
    var sy=sc?sc.scrollTop:0;
    quickSaveSession();
    renderSessionPage();
    if(sc)sc.scrollTop=sy;
    ping('Ordine aggiornato');
  }
}
function filterEsDb(inp){
  var drop=document.getElementById('es-db-drop');
  if(!inp||!drop)return;
  var raw=(inp.value||'').trim();
  // A18: mostra autocomplete solo dopo >=1 carattere
  if(!raw){drop.style.display='none';return;}
  var q=raw.toLowerCase();
  var db=(S.esDb||[]).slice().sort(function(a,b){return a.localeCompare(b);});
  var matches=db.filter(function(n){return n.toLowerCase().indexOf(q)>=0;});
  var htm=matches.map(function(n){
    return '<div class="esdb-opt" onmousedown="pickEsDb(\''+jsArg(n)+'\')">'+esc(n)+'</div>';
  }).join('');
  // A05: opzione "+ Aggiungi [nome]" se non c'è corrispondenza esatta
  var exactMatch=db.some(function(n){return n.toLowerCase()===q;});
  if(exactMatch&&matches.length===1){drop.style.display='none';return;}
  if(!exactMatch){
    htm+='<div class="esdb-opt-add" onmousedown="pickEsDb(\''+jsArg(raw)+'\',true)">Aggiungi \u201C'+esc(raw)+'\u201D all\u2019elenco</div>';
  }
  if(!htm){drop.style.display='none';return;}
  drop.innerHTML=htm;
  drop.style.display='block';
}
function hideEsDbDrop(){
  var d=document.getElementById('es-db-drop');if(d)d.style.display='none';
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
