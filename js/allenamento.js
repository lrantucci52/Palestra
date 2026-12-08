// GymBoard — Allenamento: sessione, serie, riscaldamento e drop, fine allenamento, esercizi aggiunti, salvataggio automatico
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, circuiti, recupero, impostazioni, avvio.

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
// "Ultima volta" di un esercizio all'inizio dell'allenamento (o aggiunto durante): storico di questo programma (record,
// "Obiettivo raggiunto"); per "Ultima volta" e i numeri in grigio, se qui l'esercizio non e' mai stato fatto, quello degli
// altri programmi (stesso nome e presa): solo la prima volta
function _ultimaDi(id,nome,presa){
  var histP=esHistory(id,nome,presa),altri=histP.length?null:esHistoryAltri(nome,presa),hist=altri&&altri.length?altri:histP;
  var lastEs=hist.length?hist[0].ex:null,lastPesi=[];
  // pesi dell'ultima volta utile, serie di lavoro nella loro posizione (una serie non fatta resta vuota): per la pillola
  // sul campo kg vuoto
  hist.some(function(h){var w=_pesiLavoro(h.ex.serie);if(!w.some(function(x){return x;}))return false;lastPesi=w;return true;});
  return {histP:histP,hist:hist,altri:altri,lastPerf:lastEsPerf(hist),lastEs:lastEs,lastPesi:lastPesi,
    lastWu:lastEs&&lastEs.warmupSerie?lastEs.warmupSerie.filter(function(w){return w.completata&&(+w.peso>0||+w.rep>0);}):[]};
}
function startSession(gId,_nuovo){
  try{
    // un allenamento alla volta: se ce n'e' gia' uno (ridotto), si riapre quello
    if(_sess){restoreSession();ping('Hai gi\u00e0 un allenamento in corso: finiscilo o esci prima di iniziarne un altro');return;}
    // allenamento interrotto non ancora ripreso: iniziarne un altro lo cancellerebbe, quindi si chiede
    if(!_nuovo&&_bozzaSalvata()){
      askChoice('Allenamento non finito','Hai un allenamento interrotto. Se ne inizi un altro, quello verr\u00e0 eliminato.',[
        {label:'Riprendi quello',kind:'',fn:function(){_checkRecovery();var y=document.getElementById('rec-yes');if(y)y.click();}},
        {label:'Elimina e inizia',kind:'destructive',fn:function(){
          clearAutoSave();var b=document.getElementById('recovery-banner');if(b&&b.parentNode)b.parentNode.removeChild(b);startSession(gId,true);}},
        {label:'Annulla',kind:'cancel',fn:null}]);
      return;
    }
    const g=giornoById(gId);if(!g)return ping('Giorno non trovato: chiudi e riapri il foglio','err');
    _sessSec=0;
    clearInterval(_restInterval);_restInterval=null;
    Object.values(_exTimers).forEach(function(t){clearInterval(t.interval);});
    _restSec=_lastPreset;_restTotal=_lastPreset;_restRunning=false;_exTimers={};_activeExTimerKey=null;
    _restFinito=false;_restAperta=false;_restBase=0;_esUltimo=null;
    const esercizi=[];_giriAperti={};if(_tempo){clearInterval(_tempo.iv);_tempo=null;}
    // un esercizio con i pesi (anche dentro un circuito: circ = dati del circuito, serie = giri)
    var _unEs=function(e,circ){
      // storico di questo programma (record, "Obiettivo raggiunto"); per "Ultima volta" e i numeri in grigio, se qui
      // l'esercizio non e' mai stato fatto, quello degli altri programmi (stesso nome e presa): solo la prima volta
      const u=_ultimaDi(e.id,e.nome,e.presa),_histP=u.histP,_hist=u.hist,_altri=u.altri,_lastPerf=u.lastPerf;
      const lastSerie=_lastPerf?_lastPerf.serie:[];
      const series=[];
      for(var i=0;i<(e.serie||4);i++){
        var _dsCfg=e.dropsetConfig&&e.dropsetConfig[i];
        var _dsEnabled=e.dropset&&(_dsCfg?_dsCfg.enabled:(e.dropsetSerie==='all'||(Array.isArray(e.dropsetSerie)&&e.dropsetSerie.indexOf(i)>=0)));
        var _dsCnt=_dsCfg?_dsCfg.count:(e.dropsetCount||2);
        var _drops=_dsEnabled?Array.from({length:_dsCnt},function(){return {peso:'',rep:'',completata:false};}):[]; 
        series.push({rep:'',peso:'',completata:false,warmup:false,drops:_drops});
      }
      var _lastEsData=u.lastEs,_lastPesi=u.lastPesi,_lastWuData=u.lastWu;
      var _wuSeries=[];
      if(e.warmupEnabled&&e.warmupCount>0){
        for(var wi=0;wi<e.warmupCount;wi++){_wuSeries.push({peso:'',rep:'',completata:false});}
      }
      esercizi.push({
        esercizioId:e.id,nome:e.nome,presa:e.presa||'',
        target:{serie:e.serie,rep:e.rep,repMode:e.repMode||'uniform'},
        lastSerie:lastSerie,lastData:_lastPerf?_lastPerf.data:'',lastPesi:_lastPesi,serie:series,
        lastProg:_hist===_altri&&_lastPerf?_progDi(_lastPerf.schedaId):'',
        recordKg:Math.max(esRecordKg(_histP),(S.pr&&S.pr[e.id]&&+S.pr[e.id].peso)||0),
        canIncrease:_hist===_histP?_canIncrease(e,_lastPerf):'',nota:e.note||'',recupero:e.recupero||0,corpoLibero:!!e.corpoLibero,
        obiettivo:+e.obiettivo||0,   // obiettivo di peso della scheda: riepilogo finale e foglio dell'esercizio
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
    _sess={id:uid(),schedaId:gId,data:today(),esercizi:esercizi};   // id fisso: la stessa bozza non si salva due volte
    // esercizi apribili (Impostazioni › Allenamento): all'inizio e' aperto solo il primo (o tutto il suo superset)
    if(_imp('esChiudibili')!==false&&esercizi.length){esercizi.forEach(function(x){x.chiuso=true;});_apriGruppo(0);}
    var _sn=document.getElementById('session-note');if(_sn)_sn.value='';
    closeMo();
    var _pgs=document.getElementById('pg-session');_pgs.classList.add('on');
    renderSessionPage();
    if(!_movRidotto())_sessScorri(_pgs,'translateY(100%)','',380,null);   // sale dal basso, come riaprendolo dalla capsula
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
// solo il primo numero intero: "8.5" incollato resta 8 (non 85), "12 rip" = 12
function _digits(el){var m=String(el.value).match(/[0-9]+/),v=m?m[0]:'';if(v!==el.value)el.value=v;return v;}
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
    '<input type="text" class="set-inp'+(_cpActive&&!done?' cp':'')+'" data-kg data-dec data-ei="'+ei+'" data-si="'+si+'" value="'+esc(_kgIn(s.peso))+'" placeholder="'+esc(_lastKg(lastS,_cl))+'" inputmode="decimal" autocomplete="off"'+_pmAttr(ei,'s')+' aria-label="'+(_cl?'Peso aggiunto':'Peso')+' serie '+(si+1)+(lastS&&+lastS.peso>0?', l\u2019ultima volta '+esc(fmtKg(lastS.peso))+' kg':'')+'" '+
      'oninput="updSet('+ei+','+si+',\'peso\',this.value)"'+(done?' disabled':'')+'/>'+
    '<input type="text" class="set-inp" value="'+esc(s.rep)+'" placeholder="'+esc(targetRep||'rip.')+'" inputmode="numeric" pattern="[0-9]*" autocomplete="off"'+_pmAttr(ei,'s')+' aria-label="Ripetizioni serie '+(si+1)+'" '+
      'oninput="updSet('+ei+','+si+',\'rep\',_digits(this))"'+(done?' disabled':'')+'/>'+
    // nei circuiti la colonna resta (gli esercizi a tempo ci hanno il pulsante del conto alla rovescia)
    (_sess&&_sess.esercizi[ei]&&_sess.esercizi[ei].circuito?'<span aria-hidden="true"></span>':'')+
    '<button class="set-chk'+(done?' on':'')+'" data-a="toggle-set" data-ei="'+ei+'" data-si="'+si+'" aria-pressed="'+(done?'true':'false')+'" aria-label="Serie '+(si+1)+(done?' fatta':' da fare')+'">'+ic('check')+'</button>'+
  '</div>';
  if(s.drops&&s.drops.length){
    s.drops.forEach(function(d,di){
      var dDone=!!d.completata,dDis=(dDone||!done);
      h+='<div class="drop-row" id="drop-row-'+ei+'-'+si+'-'+di+'">'+
        '<div class="drop-n" aria-label="Drop '+(di+1)+'">↓'+(di+1)+'</div>'+
        '<input type="text" class="set-inp" data-dec value="'+esc(_kgIn(d.peso))+'" placeholder="'+esc(_lastKg(lastS&&lastS.drops&&lastS.drops[di],_cl))+'" inputmode="decimal" autocomplete="off"'+(dDis?'':_pmAttr(ei,'d'))+' aria-label="Peso drop '+(di+1)+'"'+(dDis?' disabled':'')+' oninput="updDrop('+ei+','+si+','+di+',\'peso\',this.value)"/>'+
        '<input type="text" class="set-inp" value="'+esc(d.rep)+'" placeholder="rip." inputmode="numeric" pattern="[0-9]*" autocomplete="off"'+(dDis?'':_pmAttr(ei,'d'))+' aria-label="Ripetizioni drop '+(di+1)+'"'+(dDis?' disabled':'')+' oninput="updDrop('+ei+','+si+','+di+',\'rep\',_digits(this))"/>'+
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
    '<input type="text" class="set-inp" data-dec value="'+esc(_kgIn(w.peso))+'" placeholder="'+esc(_lastKg(lastW,_cl))+'" inputmode="decimal" autocomplete="off"'+(done?'':_pmAttr(ei,'w'))+' aria-label="Peso riscaldamento '+(wi+1)+'"'+(done?' disabled':'')+' oninput="updWarmup('+ei+','+wi+',\'peso\',this.value)"/>'+
    '<input type="text" class="set-inp" value="'+esc(w.rep)+'" placeholder="'+esc((_sess&&_sess.esercizi[ei]&&_sess.esercizi[ei].warmupRep)||'rip.')+'" inputmode="numeric" pattern="[0-9]*" autocomplete="off"'+(done?'':_pmAttr(ei,'w'))+' aria-label="Ripetizioni riscaldamento '+(wi+1)+'"'+(done?' disabled':'')+' oninput="updWarmup('+ei+','+wi+',\'rep\',_digits(this))"/>'+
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
  var chiudi=_imp('esChiudibili')!==false,ch=chiudi&&!!e.chiuso;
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
  // con "Copia dall'ultima volta" ogni riquadro e' un pulsante che scrive quei numeri nella serie nella stessa posizione
  var _lastI=[],_cp=_copiaOn();(e.lastSerie||[]).forEach(function(s,li){if(s&&(+s.peso>0||+s.rep>0))_lastI.push(li);});
  // Ultima volta: un riquadro per serie (100 × 8), che va a capo se le serie sono tante
  // "Minimo raggiunto": un'etichetta piccola, la spiegazione al tocco (mai cambi del carico: lo decide l'utente)
  var _min=e.canIncrease==='min'?'<div class="ci-min"><button type="button" class="ci-pill" data-a="ci-info" aria-expanded="false" aria-controls="ci-s-'+ei+'">'+
      '<span class="ci-ic" aria-hidden="true">'+ic('check')+'</span>Minimo raggiunto<span class="ci-i" aria-hidden="true">'+ic('info')+'</span></button>'+
      '<div class="ci-s" id="ci-s-'+ei+'" hidden>L\u2019ultima volta tutte le serie almeno al minimo delle ripetizioni</div></div>':'';
  if(_last.length){
    html+='<div class="ultima"><div class="ultima-h">Ultima volta'+(e.lastData?'<span> \u00B7 '+relDate(e.lastData)+'</span>':'')+
      (e.lastProg?'<span> \u00B7 '+esc(e.lastProg)+'</span>':'')+'</div>'+
      '<div class="ultima-v">'+_lastI.map(function(li){var s=e.lastSerie[li];
        var t=e.corpoLibero&&!(s.peso>0)?esc(s.rep||'\u2013')+'<i> rip.</i>':(s.peso>0?_kgTesto(s.peso,e.corpoLibero):'\u2013')+'<i> \u00D7 </i>'+esc(s.rep||'\u2013');
        return _cp?'<button type="button" class="ultima-c" data-a="ult-copia" data-ei="'+ei+'" data-li="'+li+'" aria-label="Copia nella serie '+(li+1)+': '+(s.peso>0?esc(_kgTesto(s.peso,e.corpoLibero))+' kg per ':'')+esc(s.rep||'0')+' ripetizioni">'+t+'</button>':'<span class="ultima-c">'+t+'</span>';}).join('')+'</div>'+
      (e.lastContrPeak?'<div class="ultima-n">Con contrazione di picco di '+esc(e.lastContrPeakSec)+' s</div>':'')+_min+'</div>';
  } else {
    html+='<div class="ultima ultima-prima">Prima volta con questo esercizio</div>'+_min;
  }
  // obiettivo raggiunto l'ultima volta: invito a valutare un aumento (solo un'indicazione, il carico lo decide l'utente)
  if(e.canIncrease==='max'){
    html+='<div class="can-inc" role="note"><span class="ci-ic" aria-hidden="true">'+ic('check')+'</span><span><b>Obiettivo raggiunto</b>'+
      '<span class="ci-s">L\u2019ultima volta tutte le ripetizioni previste: valuta un aumento</span></span></div>';
  }
  // Riscaldamento
  if(e.warmupSerie&&e.warmupSerie.length>0){
    html+='<div class="wu-box"><div class="wu-h"><span class="wu-t">Riscaldamento</span>';
    if(e.lastWarmupSerie&&e.lastWarmupSerie.length>0){
      html+='<span class="wu-last">Ultima volta '+e.lastWarmupSerie.map(function(w){return (+w.peso>0?_kgTesto(w.peso,e.corpoLibero):'')+'×'+esc(+w.rep>0?w.rep:'\u2013');}).join(' ')+'</span>';
    }
    html+='</div>';
    e.warmupSerie.forEach(function(w,wi){html+=warmupRowHTML(ei,wi,w,(e.lastWarmupSerie||[])[wi]);});
    html+='</div>';
  }
  html+='<div class="set-hdr" aria-hidden="true"><span>Serie</span><span>'+(e.corpoLibero?'+kg':'kg')+'</span><span>Rip.</span><span></span></div>';
  e.serie.forEach(function(s,si){
    var _tRArr=(e.target&&e.target.repMode==='per_serie'&&e.target.rep)?String(e.target.rep).split(','):null;
    var _tRThis=_tRArr?(_tRArr[si]||e.target.rep||'')+'':String((e.target&&e.target.rep)||'')+'';
    html+=setRowHTML(ei,si,s,(e.lastSerie&&e.lastSerie[si])||null,_tRThis.trim());
  });
  // in fondo: "Aggiungi serie" e "Nota" (chiusa finche' non si scrive; una nota gia' scritta, o della scheda, resta aperta)
  var _nota=e.nota||'';
  html+='<div class="ex-piede'+(_nota?' con-nota':'')+'">'+
    '<button class="add-set" data-a="add-set" data-ei="'+ei+'">'+ic('plus')+'Aggiungi serie</button>'+
    (_nota?'':'<button class="add-set ex-nota-btn" data-a="es-nota" data-ei="'+ei+'" aria-label="Aggiungi una nota a '+esc(e.nome)+'">'+ic('pencil')+'Nota</button>')+
  '</div>';
  if(_nota)html+=_notaHTML(e,ei);
  html+='</div>';
  return html;
}
function _notaHTML(e,ei){
  return '<textarea class="ex-notes" id="ex-nota-'+ei+'" rows="1" placeholder="Aggiungi una nota" aria-label="Note su '+esc(e.nome)+'" oninput="updEsNote('+ei+',this.value)">'+esc(e.nota||'')+'</textarea>';
}
// "Nota": si apre il campo della nota, pronto per scrivere
function esNota(ei){
  var e=_sess&&_sess.esercizi[ei],c=document.getElementById('sess-es-'+ei);if(!e||!c)return;
  var p=c.querySelector('.ex-piede'),b=p&&p.querySelector('.ex-nota-btn');if(!p)return;
  if(b)b.parentNode.removeChild(b);
  p.classList.add('con-nota');
  var t=document.getElementById('ex-nota-'+ei);
  if(!t){p.insertAdjacentHTML('afterend',_notaHTML(e,ei));t=document.getElementById('ex-nota-'+ei);}
  if(t)t.focus();
}
// "Minimo raggiunto": la spiegazione si apre e si chiude al tocco
function ciInfo(btn){
  var d=btn&&btn.parentNode&&btn.parentNode.querySelector('.ci-s');if(!d)return;
  var on=d.hidden;d.hidden=!on;btn.setAttribute('aria-expanded',on);
}
// ══ APERTURA DEGLI ESERCIZI, PAGINA DELL'ALLENAMENTO ══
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
// Recupero dopo aver segnato la serie si dell'esercizio ei (o l'ultimo drop di quella serie). Una sola regola per
// serie, drop e superset: il recupero parte quando il GIRO e' completo, cioe' la stessa serie di lavoro (stessa
// posizione) e' fatta, drop compresi, in tutti gli esercizi del gruppo, in qualunque ordine siano state segnate.
// Dura quanto il recupero piu' lungo del gruppo. Restituisce i secondi, oppure null se il giro non e' ancora finito.
function _recuperoDopo(ei,si){
  var e=_sess.esercizi[ei],s=e&&e.serie[si];if(!s)return null;
  var fatta=function(x){return !!x&&x.completata&&(x.drops||[]).every(function(d){return d.completata;});};
  var rec=function(x){return x.recupero>0?x.recupero:_lastPreset;};
  if(!fatta(s))return null;
  if(s.warmup)return rec(e);   // serie di riscaldamento: il recupero del suo esercizio
  var lav=function(x){return x.serie.filter(function(z){return !z.warmup;});};
  var k=lav(e).indexOf(s),gr=e.supersetGroup?_gruppoEs(ei):[ei];
  for(var j=0;j<gr.length;j++){var l=lav(_sess.esercizi[gr[j]]);if(k<l.length&&!fatta(l[k]))return null;}
  return Math.max.apply(null,gr.map(function(i){return rec(_sess.esercizi[i]);}));
}
// Avvia il recupero dopo una serie o un drop (se il giro e' completo). "Recupero anche dopo l'ultima serie"
// (Impostazioni › Allenamento) spento: quando tutto il gruppo e' finito nessun recupero, e si ferma quello in corso.
function _avviaRecuperoDopo(ei,si){
  var sec=_recuperoDopo(ei,si);if(sec==null)return false;
  var e=_sess.esercizi[ei],gr=e.supersetGroup?_gruppoEs(ei):[ei];
  if(_imp('autoTimerLastEx')===false&&gr.every(function(i){return _esFinito(_sess.esercizi[i]);})){_fermaTimer();return false;}
  startExTimer(ei,sec,'lav');return true;
}
function _apriGruppo(ei){_gruppoEs(ei).forEach(function(i){_sess.esercizi[i].chiuso=false;});}
// Impostazioni › Allenamento › "Un esercizio aperto alla volta" (acceso di base, con gli esercizi da aprire e chiudere):
// aprendone uno si chiudono tutti gli altri; un superset o un circuito conta come un esercizio solo (si apre tutto insieme)
function _unoAllaVolta(){return _imp('esChiudibili')!==false&&_imp('esUnoAllaVolta')!==false;}
function _apriSolo(ei){
  if(!_unoAllaVolta()){_apriGruppo(ei);return;}
  var g=_gruppoEs(ei);
  _sess.esercizi.forEach(function(x,i){x.chiuso=g.indexOf(i)<0;});
}
// Dopo un esercizio finito (e chiuso da solo) si apre il prossimo da fare, se non ce n'e' gia' uno aperto.
// Impostazioni › Allenamento: "il successivo" (quelli lasciati indietro restano chiusi) o "il primo da finire".
function _apriProssimo(ei){
  var L=_sess.esercizi;
  if(L.some(function(x){return !x.chiuso&&!_esFinito(x);}))return -1;
  var primo=_imp('esApriDopo')==='primo',t=-1;
  for(var i=primo?0:ei+1;i<L.length;i++){if(!_esFinito(L[i])){t=i;break;}}
  if(t>=0)_apriSolo(t);
  return t;
}
// Impostazioni › Allenamento › "Chiudi gli esercizi completati": l'esercizio appena finito si chiude da solo
// dopo un attimo (si vede la spunta); non se nel frattempo si sta scrivendo o se e' stato riaperto/cambiato.
function _autoChiudi(e){
  if(_imp('esChiudibili')===false||_imp('esChiudiAuto')===false)return;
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
  // aprendo un esercizio di un superset si apre tutto il superset; con "Un esercizio aperto alla volta" gli altri si
  // chiudono, altrimenti restano come sono. Chiudendo si chiude solo questo (un circuito tutto insieme)
  var e=_sess.esercizi[ei],apri=!!e.chiuso,g=apri?_gruppoEs(ei).filter(function(i){return _sess.esercizi[i].chiuso;}):[ei];
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0,c0=document.getElementById('sess-es-'+ei),y0=c0?c0.getBoundingClientRect().top:null;
  if(apri){_apriSolo(ei);_esUltimo=e;}else (e.circuito?_gruppoEs(ei):[ei]).forEach(function(i){_sess.esercizi[i].chiuso=true;});
  quickSaveSession();renderSessionPage();
  if(sc){
    sc.scrollTop=sy;
    // se sopra si e' chiuso un esercizio, quello toccato resta sotto il dito (non sale insieme alla pagina)
    var c1=document.getElementById('sess-es-'+ei);
    if(c1&&y0!=null)sc.scrollTop+=c1.getBoundingClientRect().top-y0;
  }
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
        '<div class="s-nav-s"><span id="sess-timer">'+fmtSec(_sessSec)+'</span><span>'+doneEs+' di '+totEs+(totEs===1?' esercizio':' esercizi')+'</span></div></div>'+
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
  var pg=document.getElementById('pg-session'),gia=pg.classList.contains('on');
  pg.classList.add('on');
  _renderMini();
  // riaprendo l'allenamento ridotto sale dal basso, come scende trascinandolo giu' (sotto, fino alla fine, si vede la Home)
  if(!gia&&!_movRidotto())_sessScorri(pg,'translateY(100%)','',380,null);
}
// La freccina in alto riduce l'allenamento facendolo scendere, come trascinandolo giu'
function _sessScendi(){
  var pg=document.getElementById('pg-session');
  if(!_sess||!pg||!pg.classList.contains('on')||_movRidotto()){minimizeSession();return;}
  _sessScorri(pg,null,'translateY(100%)',300,minimizeSession);
}
// Allenamento che sale o scende (da -> a); durante il movimento e' un foglio con sotto la Home (body.sess-pull).
// Un nuovo trascinamento o un altro movimento ferma quello in corso (_sessAnimT)
var _sessAnimT=0;
function _movRidotto(){return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}
function _sessScorri(pg,da,a,ms,poi){
  clearTimeout(_sessAnimT);
  document.body.classList.add('sess-pull');
  if(da!=null){pg.style.transition='none';pg.style.transform=da;void pg.offsetHeight;}
  pg.style.transition='transform '+(ms/1000)+'s cubic-bezier(.32,.72,0,1)';pg.style.transform=a;
  _sessAnimT=setTimeout(function(){
    _sessAnimT=0;if(poi)poi();
    pg.style.transition='';pg.style.transform='';document.body.classList.remove('sess-pull');
  },ms);
}
function _renderMini(){
  var el=document.getElementById('sess-mini');if(!el)return;
  var pgs=document.getElementById('pg-session');
  var show=!!_sess&&!!pgs&&!pgs.classList.contains('on');
  el.classList.toggle('on',show);
  if(!show){if(el.innerHTML)el.innerHTML='';return;}
  var g=giornoAnyById(_sess.schedaId);
  // la capsula si disegna una volta e poi cambiano solo i testi (ogni secondo): rifatta da capo, un tocco iniziato
  // prima del secondo dopo finiva su un pezzo tolto (tocco perso, dito che faceva scorrere la pagina) e il punto verde
  // ripartiva da capo
  if(!el.querySelector('.sm-tm'))el.innerHTML='<span class="sm-dot" aria-hidden="true"></span>'+
    '<span class="sm-main"><span class="sm-t"></span><span class="sm-s"><span class="sm-tm"></span><span class="sm-rest" hidden></span></span></span>'+
    '<span class="sm-go">Riprendi</span>';
  var testo=function(sel,t){var x=el.querySelector(sel);if(x.textContent!==t)x.textContent=t;};
  var r=el.querySelector('.sm-rest'),inR=_restRunning&&_restSec>0;
  testo('.sm-t',(g&&g.nome)||'Allenamento');testo('.sm-tm',fmtSec(_sessSec));
  if(r.hidden===inR)r.hidden=!inR;if(inR)testo('.sm-rest','Recupero '+fmtSec(_restSec));
}
// ══ SERIE: VALORI, PESO DELL'ULTIMA VOLTA, AGGIUNTA, SEGNATA ══
// peso scritto in un campo: virgola o punto; mai negativo (un "-5" vale 0); campo svuotato = vuoto (non 0: ridisegnando
// la pagina tornano il numero in grigio dell'ultima volta e la pillola "Ultima volta")
function _kgVal(v){var t=String(v==null?'':v).trim();if(t==='')return '';var n=_numVal(t);return n>0?n:0;}
function updSet(ei,si,field,val){
  try{if(_sess&&_sess.esercizi[ei])_sess.esercizi[ei].serie[si][field]=(field==='peso'?_kgVal(val):val);}catch(e){}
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
    k.inp.value=_kgIn(k.kg);updSet(k.ei,k.si,'peso',k.kg);
    k.inp.classList.remove('kg-ok');void k.inp.offsetWidth;k.inp.classList.add('kg-ok');
    k.scritto=true;k.el.classList.add('ann');k.el.textContent='Annulla';
    k.el.setAttribute('aria-label','Annulla: togli il peso appena scritto');
    k.timer=setTimeout(_kgSugVia,4000);
    quickSaveSession();
  } else {
    // si toglie solo il valore appena scritto (se nel frattempo non e' stato cambiato)
    var inp=k.inp;
    if(s&&!s.completata&&inp.value===_kgIn(k.kg)){inp.value='';s.peso='';quickSaveSession();}
    _kgSugMostra(inp);
  }
}
// ── Inserimento rapido delle serie (Impostazioni › Allenamento › Serie, entrambe spente di base) ──
// "Copia dall'ultima volta" (serieCopia): un riquadro di "Ultima volta" e' un pulsante; il tocco scrive peso e
// ripetizioni di quella serie dell'ultima volta nella serie nella stessa posizione (quella che li ha in grigio),
// se non e' gia' fatta; la serie non si segna da sola; "Annulla" rimette i numeri di prima.
// "Pulsanti + e −" (seriePiuMeno): toccando peso o ripetizioni di una serie, di un riscaldamento o di un drop da fare
// si apre un pannello (non la tastiera) con − e +: il peso cambia del passo scelto (seriePasso, di base 1 kg), le
// ripetizioni di 1; un tocco sul numero lo fa scrivere con la tastiera numerica; "Fine" scrive i numeri e segna la
// serie come fatta (con la spunta di sempre: recupero, chiusura dell'esercizio, avviso "Manca il peso").
// Con "Tasto ,5" (serieMezzo) sotto il peso c'e' ",5": aggiunge mezzo chilo (82 -> 82,5) e, toccato di nuovo, lo toglie;
// il mezzo chilo resta passando da un peso all'altro con + e − (82,5 -> 83,5).
// Non nei circuiti, negli esercizi a tempo e nel cardio. Il pannello parte dai numeri gia' scritti, altrimenti da quelli
// dell'ultima volta (o dalle ripetizioni previste): sono un punto di partenza, si scrivono solo con "Fine".
function _copiaOn(){return !!(_imp('serieCopia')===true);}
function _pmOn(ei){var e=_sess&&_sess.esercizi[ei];return !!(_imp('seriePiuMeno')===true&&e&&!e.circuito&&e.modo!=='tempo'&&!isCardio(e));}
function _mezzoOn(){return !!(_imp('serieMezzo')===true);}
// Impostazioni › Allenamento › Serie › "Modifica il numero" (interruttore): 'modifica' = il numero resta scritto, con il cursore in
// fondo (si aggiunge ",5" o si cancella una cifra); altrimenti (di base) la tastiera parte vuota e si scrive da capo
function _pmMod(){return !!(_imp('serieScrivi')==='modifica');}
function _pmTesto(c){return c==='kg'?(_pm.kg>0?_pmKgTxt(_pm.kg):''):(_pm.rep>0?String(_pm.rep):'');}
// campo in scrittura con il numero attuale e il cursore in fondo (solo con "Modifica il numero")
function _pmRiempi(inp,c){
  if(!_pmMod()||!_pm)return;
  inp.value=_pmTesto(c);
  try{inp.setSelectionRange(inp.value.length,inp.value.length);}catch(e){}
  _pmEco(c);
}
function _pmPasso(){var p=+_imp('seriePasso');return p>0&&p<=100?p:1;}
// attributi di un campo con il pannello al posto della tastiera
function _pmAttr(ei,t){return _pmOn(ei)?' readonly data-pm="'+t+'" aria-haspopup="dialog"':'';}
function _ultCopia(ei,li){
  var e=_sess&&_sess.esercizi[ei];if(!e)return;
  var l=(e.lastSerie||[])[li],s=e.serie[li];if(!l)return;
  if(!s)return ping('Oggi la serie '+(li+1)+' non c’è','err');
  if(s.completata)return ping('La serie '+(li+1)+' è già fatta','err');
  var prima={peso:s.peso,rep:s.rep},kg=+l.peso>0?+l.peso:'',rep=+l.rep>0?String(parseInt(l.rep,10)):'';
  s.peso=kg;s.rep=rep;
  _autoTogli('set-row-'+ei+'-'+li);
  quickSaveSession();_ridisegnaFermo();
  document.querySelectorAll('#set-row-'+ei+'-'+li+' .set-inp').forEach(function(x){x.classList.remove('kg-ok');void x.offsetWidth;x.classList.add('kg-ok');});
  showUndo('Serie '+(li+1)+' come l’ultima volta',function(){
    // si rimettono i numeri di prima solo se la serie e' ancora com'era dopo il tocco (non fatta, non cambiata)
    var e2=_sess&&_sess.esercizi[ei],s2=e2===e&&e2.serie[li];
    if(!s2||s2.completata||s2.peso!==kg||s2.rep!==rep){ping('La serie '+(li+1)+' \u00e8 cambiata nel frattempo: resta com\u2019\u00e8','err');return false;}
    s2.peso=prima.peso;s2.rep=prima.rep;quickSaveSession();_ridisegnaFermo();
  });
}
// ridisegna l'allenamento senza farlo scorrere
function _ridisegnaFermo(){var sc=document.getElementById('pg-session'),y=sc?sc.scrollTop:0;renderSessionPage();if(sc)sc.scrollTop=y;}
// ── pannello + e − ──
var _pm=null;   // {t:'s'|'w'|'d', ei, i, di, kg, rep, cl, el (campo toccato)}
function _pmNum(v){return Math.round((+v||0)*1000)/1000;}
function _pmKgTxt(v){var n=_pmNum(v);return String(n).replace('.',',');}
function _pmVoce(p){
  var e=_sess&&_sess.esercizi[p.ei];if(!e)return null;
  if(p.t==='w')return (e.warmupSerie||[])[p.i]||null;
  var s=e.serie[p.i];if(!s)return null;
  return p.t==='d'?((s.drops||[])[p.di]||null):s;
}
function _pmUltima(e,p){
  if(p.t==='w')return (e.lastWarmupSerie||[])[p.i]||null;
  var l=(e.lastSerie||[])[p.i];if(!l)return null;
  return p.t==='d'?((l.drops||[])[p.di]||null):l;
}
function _pmApri(inp){
  if(!_sess||!inp||inp.disabled)return;
  var t=inp.dataset.pm,row=inp.closest('.set-row-swipe, .wu-row, .drop-row');if(!row)return;
  var m=/^(?:set|wu|drop)-row-(\d+)-(\d+)(?:-(\d+))?$/.exec(row.id);if(!m)return;
  var p={t:t,ei:+m[1],i:+m[2],di:m[3]!=null?+m[3]:null,el:inp};
  if(!_pmOn(p.ei))return;
  var e=_sess.esercizi[p.ei],x=_pmVoce(p);if(!x||x.completata)return;
  if(t==='d'&&!e.serie[p.i].completata)return;
  var l=_pmUltima(e,p),cl=!!e.corpoLibero;
  var prev=t==='w'?e.warmupRep:t==='s'?(function(){var tr=e.target&&e.target.rep,a=e.target&&e.target.repMode==='per_serie'&&tr?String(tr).split(','):null;return a?(a[p.i]||tr):tr;})():'';
  var prevN=parseInt(String(prev||'').replace(/^\D+/,''),10);
  p.kg=x.peso!==''&&x.peso!=null?_pmNum(x.peso):l&&+l.peso>0?_pmNum(l.peso):0;
  p.rep=x.rep!==''&&x.rep!=null?(parseInt(x.rep,10)||0):l&&+l.rep>0?parseInt(l.rep,10):prevN>0?prevN:0;
  p.cl=cl;_pm=p;hideUndo();   // come i fogli: l'avviso con Annulla non resta sopra il pannello
  var el=_pmEl();
  var n=t==='w'?'Riscaldamento '+(p.i+1):t==='d'?'Drop '+(p.di+1):'Serie '+(p.i+1);
  document.getElementById('pm-t').textContent=n;
  var sub=esc(e.nome||'')+(t==='d'?' · serie '+(p.i+1):'');
  if(l&&(+l.peso>0||+l.rep>0))sub+=' · Ultima volta '+(+l.peso>0?_kgTesto(l.peso,cl)+' × ':'')+esc(+l.rep>0?String(parseInt(l.rep,10)):'–')+(+l.peso>0?'':' rip.');
  document.getElementById('pm-sub').innerHTML=sub;
  document.getElementById('pm-kg-l').textContent=cl?'Peso aggiunto':'Peso';
  document.getElementById('pm-kg-s').textContent='± '+_pmKgTxt(_pmPasso())+' kg';
  document.getElementById('pm-mezzo').hidden=!_mezzoOn();
  _pmDisegna();
  var ae=document.activeElement;if(ae&&ae.blur&&ae!==document.body)ae.blur();
  // si apre gia' pronto a scrivere il numero toccato (peso o ripetizioni), con la tastiera: sull'iPhone la tastiera si
  // apre solo se il campo prende il fuoco in questo stesso tocco. Il pannello compare gia' al suo posto (senza salire dal
  // basso): un campo che si muove mentre la tastiera si apre confonde Safari.
  var sh=el.querySelector('.tp-sh');sh.style.transition='none';
  el.classList.add('open');void sh.offsetHeight;
  _pmScrivi(inp.hasAttribute('data-dec')?'kg':'rep');
  requestAnimationFrame(function(){sh.style.transition='';});
}
function _pmDisegna(){
  if(!_pm)return;
  var kv=document.getElementById('pm-kg-v'),rv=document.getElementById('pm-rep-v');
  kv.innerHTML=(_pm.cl&&_pm.kg>0?'+':'')+_pmKgTxt(_pm.kg)+'<i>kg</i>';
  rv.textContent=String(_pm.rep);
  // numero lungo (102,5 kg; +102,5 a corpo libero; schermo stretto): si rimpicciolisce finche' ci sta
  [kv,rv].forEach(function(n){n.style.fontSize='';for(var f=parseFloat(getComputedStyle(n).fontSize);n.scrollWidth>n.clientWidth&&f>16;)n.style.fontSize=(f-=2)+'px';});
  kv.setAttribute('aria-label',(_pm.cl?'Peso aggiunto ':'Peso ')+_pmKgTxt(_pm.kg)+' kg: tocca per scriverlo');
  rv.setAttribute('aria-label','Ripetizioni '+_pm.rep+': tocca per scriverle');
  document.getElementById('pm-kg-m').disabled=_pm.kg<=0;
  document.getElementById('pm-rep-m').disabled=_pm.rep<=0;
  document.getElementById('pm-mezzo').setAttribute('aria-pressed',_pmHaMezzo(_pm.kg)?'true':'false');
  document.getElementById('pm-kg-in').placeholder=_pmKgTxt(_pm.kg);document.getElementById('pm-rep-in').placeholder=String(_pm.rep);_pmEco('kg');_pmEco('rep');
}
// − e + (e ",5"): con un numero in scrittura la tastiera resta aperta (il pannello non si sposta sotto il dito):
// il numero scritto vale, poi il passo; il campo resta pronto, con il nuovo numero in grigio
function _pmCambia(c,d){
  if(!_pm)return;
  _pmFissa(null,true);
  if(c==='kg')_pm.kg=Math.max(0,_pmNum(_pm.kg+d*_pmPasso()));
  else _pm.rep=Math.max(0,Math.min(999,_pm.rep+d));
  _pmDisegna();_pmRiempiAperti();
}
function _pmHaMezzo(v){return Math.abs(_pmNum(v-Math.floor(v))-0.5)<1e-9;}
// ",5": mezzo chilo in piu', o in meno se c'e' gia' (82 <-> 82,5; 81,25 -> 81,5)
function _pmMezzo(){
  if(!_pm)return;
  _pmFissa(null,true);
  var f=Math.floor(_pm.kg);_pm.kg=_pmHaMezzo(_pm.kg)?f:_pmNum(f+0.5);
  _pmDisegna();_pmRiempiAperti();
}
// tocco sul numero: si scrive con la tastiera numerica (il numero di prima resta in grigio finche' non si scrive)
function _pmScrivi(c){
  if(!_pm)return;
  _pmFissa();
  var box=document.getElementById('pm-'+c),inp=document.getElementById('pm-'+c+'-in');
  inp.value='';inp.placeholder=c==='kg'?_pmKgTxt(_pm.kg):String(_pm.rep);
  box.classList.add('edit');inp.focus();_pmRiempi(inp,c);_pmEco(c);_pmAvVedi();
}
// Il numero in scrittura e il cursore si disegnano qui (pm-eco); il campo vero resta sotto, con testo e cursore invisibili.
// Sull'iPhone il pannello si sposta sopra la tastiera dopo che il campo ha preso il fuoco, e Safari disegnava il suo
// cursore dove il campo era prima (sotto il riquadro, foto di Rantu sulla v53): questo cursore segue sempre il riquadro.
function _pmEco(c){
  var inp=document.getElementById('pm-'+c+'-in'),eco=document.getElementById('pm-'+c+'-eco');if(!inp||!eco)return;
  var v=inp.value,p=inp.selectionStart==null?v.length:Math.min(inp.selectionStart,v.length),s=eco.children;
  eco.classList.toggle('vuoto',v==='');
  s[0].textContent=v.slice(0,p);s[2].textContent=v===''?inp.placeholder:v.slice(p);
  // il cursore ricomincia a lampeggiare a ogni tasto, come quello dell'iPhone
  var k=s[1];k.style.animation='none';void k.offsetWidth;k.style.animation='';
}
// pulsante grande sotto i numeri, con la tastiera aperta: dal peso alle ripetizioni (la tastiera resta), poi segna la serie
function _pmAvVedi(){
  var b=document.getElementById('pm-av');if(!b)return;
  var k=document.getElementById('pm-kg'),r=document.getElementById('pm-rep');
  var c=k&&k.classList.contains('edit')?'kg':r&&r.classList.contains('edit')?'rep':'';
  b.hidden=!c;if(c)b.textContent=c==='kg'?'Avanti: ripetizioni':'Segna la serie';
}
function _pmAvanti(){
  if(!_pm)return;
  var r=document.getElementById('pm-rep');
  if(r&&r.classList.contains('edit'))_pmOk();else _pmScrivi('rep');
}
// Campo lasciato. Con ✓ sopra la tastiera dell'iPhone (o Invio): dal peso si passa alle ripetizioni, dalle ripetizioni
// la serie si segna come con Fine. Non vale se il campo si lascia toccando il pannello, passando a un altro campo o
// cambiando app. Se l'iPhone non riapre la tastiera sulle ripetizioni, il campo si lascia e resta il pannello.
var _pmTocco=0,_pmZitto=false,_pmFin=0;
window.addEventListener('blur',function(){_pmFin=Date.now();});
function _pmLascia(c,ev){
  var box=document.getElementById('pm-'+c),pk=document.getElementById('pmpick');
  var ok=!!_pm&&!_pmZitto&&!ev.relatedTarget&&Date.now()-_pmTocco>400&&document.visibilityState==='visible'&&
    !!pk&&pk.classList.contains('open')&&!!box&&box.classList.contains('edit');
  if(!ok){setTimeout(function(){_pmFissa(c);},0);return;}
  // la serie si segna solo se intanto non si e' lasciata la finestra o l'app (il campo si lascia anche cosi')
  if(c==='rep'){setTimeout(function(){if(Date.now()-_pmFin<300||document.visibilityState!=='visible')_pmFissa('rep');else _pmOk();},60);return;}
  var vv=window.visualViewport,kb=!!vv&&window.innerHeight-vv.height>120;
  _pmScrivi('rep');
  if(kb)setTimeout(function(){
    var r=document.getElementById('pm-rep-in');
    if(_pm&&r&&document.activeElement===r&&window.innerHeight-vv.height<=120){_pmZitto=true;r.blur();_pmZitto=false;}
  },900);
}
// fine della scrittura: il numero scritto diventa il valore (vuoto = resta quello di prima)
// solo = solo quel campo, e solo se non ha di nuovo il fuoco (campo lasciato: intanto se ne puo' scrivere un altro);
// resta = il campo resta in scrittura (tastiera aperta), vuoto, con il numero nuovo in grigio
function _pmFissa(solo,resta){
  if(!_pm)return;
  ['kg','rep'].forEach(function(c){
    var box=document.getElementById('pm-'+c),inp=document.getElementById('pm-'+c+'-in');
    if(solo&&(c!==solo||inp===document.activeElement))return;
    if(!box||!box.classList.contains('edit'))return;
    if(!resta)box.classList.remove('edit');
    var v=inp.value.trim();inp.value='';_pmEco(c);
    // vuoto = resta il numero di prima; con "Modifica il numero" il numero era gia' scritto: cancellato tutto vale 0
    if(v===''){if(_pmMod()){if(c==='kg')_pm.kg=0;else _pm.rep=0;}return;}
    if(c==='kg'){var k=_numVal(v);if(isFinite(k))_pm.kg=Math.max(0,Math.min(9999,_pmNum(k)));}   // solo ",": resta quello di prima
    else _pm.rep=Math.min(999,parseInt(v,10)||0);
  });
  _pmDisegna();_pmAvVedi();
}
// dopo + / − / ,5 con la tastiera aperta: il campo in scrittura mostra il numero nuovo, pronto da modificare
function _pmRiempiAperti(){['kg','rep'].forEach(function(c){var box=document.getElementById('pm-'+c);if(box&&box.classList.contains('edit'))_pmRiempi(document.getElementById('pm-'+c+'-in'),c);});}
function _pmChiudi(){
  var el=document.getElementById('pmpick');if(el){el.classList.remove('open');var sh=el.querySelector('.tp-sh');if(sh)sh.style.transform='';}
  document.querySelectorAll('#pmpick .pm-v.edit').forEach(function(b){b.classList.remove('edit');});_pmAvVedi();
  var ae=document.activeElement;if(ae&&ae.closest&&ae.closest('#pmpick'))ae.blur();
  _pm=null;
}
// Fine: i numeri nella serie, poi la spunta di sempre
function _pmOk(){
  if(!_pm)return _pmChiudi();
  _pmFissa();
  var p=_pm,e=_sess&&_sess.esercizi[p.ei],x=_pmVoce(p);
  _pmChiudi();
  if(!e||!x||x.completata)return;
  // uno zero resta un campo vuoto: segnata, la serie vale 0 come sempre (_zeroSeVuota); con "Manca il peso" e Annulla
  // il campo del peso resta vuoto, non "0"
  x.peso=p.kg>0?p.kg:'';x.rep=p.rep>0?String(p.rep):'';
  if(p.t==='w')toggleWarmupSet(p.ei,p.i);
  else if(p.t==='d')toggleDrop(p.ei,p.i,p.di);
  else toggleSet(p.ei,p.i);
  // "Manca il peso" con Annulla: i numeri restano scritti, la serie da fare
  if(!x.completata){quickSaveSession();_ridisegnaFermo();}
}
function _pmEl(){
  var el=document.getElementById('pmpick');if(el)return el;
  el=document.createElement('div');el.id='pmpick';el.className='tp pm';
  el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','pm-t');
  var riga=function(c,lbl,aiuto,inm){
    return '<div class="pm-row"><div class="pm-l"><span id="pm-'+c+'-l">'+lbl+'</span><small id="pm-'+c+'-s">'+aiuto+'</small>'+
      (c==='kg'?'<button type="button" class="pm-mezzo" id="pm-mezzo" data-pm-mezzo="1" aria-pressed="false" aria-label="Mezzo chilo" hidden>,5</button>':'')+'</div>'+
      '<button type="button" class="pm-b" id="pm-'+c+'-m" data-pm-c="'+c+'" data-pm-d="-1" aria-label="'+lbl+': meno">−</button>'+
      '<div class="pm-v" id="pm-'+c+'"><button type="button" class="pm-n" id="pm-'+c+'-v" data-pm-w="'+c+'"></button>'+
      '<input class="pm-in" id="pm-'+c+'-in" type="text" inputmode="'+inm+'"'+(inm==='numeric'?' pattern="[0-9]*"':'')+' autocomplete="off" aria-label="Scrivi '+(c==='kg'?'il peso':'le ripetizioni')+'"/>'+
      '<div class="pm-eco" id="pm-'+c+'-eco" aria-hidden="true"><span></span><i class="pm-car"></i><span></span></div></div>'+
      '<button type="button" class="pm-b" id="pm-'+c+'-p" data-pm-c="'+c+'" data-pm-d="1" aria-label="'+lbl+': pi\u00f9">+</button></div>';};
  el.innerHTML='<div class="tp-bg" data-pm-x="no"></div><div class="tp-sh">'+
    '<div class="sh-h"><button class="sh-l" type="button" data-pm-x="no">Annulla</button><div class="sh-t" id="pm-t"></div><button class="sh-r" id="pm-ok" type="button" data-pm-x="ok">Fine</button></div>'+
    '<div class="pm-sub" id="pm-sub"></div>'+
    riga('kg','Peso','','decimal')+riga('rep','Ripetizioni','± 1','numeric')+
    '<button type="button" class="pm-av" id="pm-av" data-pm-av="1" hidden></button>'+
    '<div class="tp-hint">Tocca un numero per scriverlo. Fine segna la serie come fatta</div></div>';
  document.body.appendChild(el);
  el.addEventListener('click',function(ev){
    var x=ev.target.closest('[data-pm-x]');if(x){if(x.dataset.pmX==='ok')_pmOk();else _pmChiudi();return;}
    var b=ev.target.closest('[data-pm-c]');if(b){_pmCambia(b.dataset.pmC,+b.dataset.pmD);return;}
    if(ev.target.closest('[data-pm-mezzo]')){_pmMezzo();return;}
    if(ev.target.closest('[data-pm-av]')){_pmAvanti();return;}
    var w=ev.target.closest('[data-pm-w]');if(w)_pmScrivi(w.dataset.pmW);
  });
  ['kg','rep'].forEach(function(c){
    var inp=document.getElementById('pm-'+c+'-in');
    inp.addEventListener('input',function(){
      // solo numeri (nel peso anche una virgola o un punto, con due decimali al massimo)
      var v=inp.value;
      if(c==='rep')v=v.replace(/\D/g,'').slice(0,3);
      else{_numIn(inp);_pmEco(c);return;}
      if(v!==inp.value)inp.value=v;
      _pmEco(c);
    });
    ['focus','keyup','select'].forEach(function(t){inp.addEventListener(t,function(){_pmEco(c);});});
    // il cursore disegnato si vede solo con il campo attivo (classe, non :focus: vale anche a finestra non attiva)
    inp.addEventListener('focus',function(){inp.parentNode.classList.add('fz');});
    inp.addEventListener('blur',function(){inp.parentNode.classList.remove('fz');});
    inp.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();inp.blur();}});
    inp.addEventListener('blur',function(ev){_pmLascia(c,ev);});
  });
  document.addEventListener('selectionchange',function(){var a=document.activeElement;if(a&&(a.id==='pm-kg-in'||a.id==='pm-rep-in'))_pmEco(a.id==='pm-kg-in'?'kg':'rep');});
  // un tocco nel pannello (+, −, Fine, Annulla, fuori): il campo lasciato non vale come ✓ della tastiera
  ['touchstart','touchend','mousedown'].forEach(function(t){el.addEventListener(t,function(){_pmTocco=Date.now();},{capture:true,passive:true});});
  // con un numero in scrittura, i pulsanti del pannello non tolgono il fuoco al campo: la tastiera resta aperta
  el.addEventListener('mousedown',function(ev){if(ev.target.closest('button')&&el.querySelector('.pm-v.edit'))ev.preventDefault();});
  // con la tastiera aperta il pannello sta sopra la tastiera: _moTastiera (utils.js)
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&el.classList.contains('open')){ev.stopPropagation();_pmChiudi();}},true);
  return el;
}
// campi con il pannello: niente tastiera (readonly) ne' fuoco; il tocco (o Invio/spazio) apre il pannello
function _initPiuMeno(){
  var su=function(ev){var t=ev.target;return t&&t.matches&&t.matches('#pg-session .set-inp[data-pm]')?t:null;};
  document.addEventListener('mousedown',function(ev){if(su(ev))ev.preventDefault();},true);
  document.addEventListener('click',function(ev){var t=su(ev);if(t){ev.preventDefault();_pmApri(t);}},true);
  document.addEventListener('keydown',function(ev){var t=su(ev);if(t&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();_pmApri(t);}},true);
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
  if(e.chiuso){if(_unoAllaVolta())_apriSolo(ei);else e.chiuso=false;}   // serie nuova da fare: l'esercizio si riapre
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
  var rec=function(v){v=+v||0;return v?fmtDur(v):'predefinito';};
  var rip=function(r){return String(r||'').split(',').map(function(x){return x.trim();}).join(', ')||'–';};
  _sess.esercizi.forEach(function(e,ei){
    if(isCardio(e)||e.circuito)return;   // cardio e circuiti si cambiano nella scheda
    var p=_esInScheda(g,e),ns=e.serie.length,nw=(e.warmupSerie||[]).length;
    if(!p){out.push({tipo:'es',ei:ei,txt:e.nome,sub:'Esercizio nuovo, '+ns+' serie'+(nw?' e '+nw+' di riscaldamento':'')});return;}
    var ps=+p.serie||0,pw=p.warmupEnabled?(+p.warmupCount||0):0;
    if(ns!==ps)out.push({tipo:'serie',ei:ei,txt:e.nome,sub:'Serie: '+ps+' → '+ns});
    if(nw!==pw)out.push({tipo:'wu',ei:ei,txt:e.nome,sub:'Riscaldamento: '+pw+' → '+nw+' serie'});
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
        warmupEnabled:w.length>0,warmupCount:w.length,warmupRep:(w[0]&&+w[0].rep>0?String(w[0].rep):'10'),warmupRecupero:e.warmupRecupero||45,warmupPreRest:e.warmupPreRest||90,
        dropset:!!e.dropset,dropsetConfig:e.dropsetConfig||null});
    } else if(!p)return;
    else if(a.tipo==='serie'){
      p.serie=e.serie.length;
      // ripetizioni diverse per serie: l'elenco segue il nuovo numero di serie (la serie nuova prende quelle dell'ultima)
      if(p.repMode==='per_serie'&&String(p.rep).indexOf(',')>=0){var r=String(p.rep).split(',');while(r.length<p.serie)r.push(r[r.length-1]);p.rep=r.slice(0,p.serie).join(',');}
    } else if(a.tipo==='wu'){
      p.warmupEnabled=w.length>0;p.warmupCount=w.length;if(w.length&&!p.warmupRep)p.warmupRep=(w[0]&&+w[0].rep>0?String(w[0].rep):'10');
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
  _autoTogli('set-row-'+ei+'-'+si);   // toccata a mano: la spunta automatica non torna su questa serie da sola
  // avviso se manca il peso su una serie normale (si puo' segnare lo stesso); non nei circuiti (si va veloci)
  // ne' negli esercizi a corpo libero (il peso e' solo quello aggiunto, facoltativo)
  if(!force&&!s.completata&&!s.warmup&&!_sess.esercizi[ei].circuito&&!_sess.esercizi[ei].corpoLibero&&(s.peso===''||s.peso===null||s.peso===undefined||+s.peso<=0)){
    askChoice('Manca il peso','La serie '+(si+1)+' di '+(_sess.esercizi[ei].nome||'questo esercizio')+' non ha il peso. Vuoi segnarla come fatta lo stesso?',
      [{label:'Segna come fatta',kind:'',fn:function(){toggleSet(ei,si,true);}},
       {label:'Annulla',kind:'cancel',fn:null}]);
    return;
  }
  s.completata=!s.completata;_esUltimo=_sess.esercizi[ei];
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
  // recupero dell'esercizio (parte da solo quando il giro e' completo; se la serie ha drop, dopo l'ultimo drop)
  else if(s.completata)_avviaRecuperoDopo(ei,si);
}
// ── Spunta automatica (Impostazioni › Allenamento, spenta di base: autoSpunta===true) ──
// Una serie (o riscaldamento, o drop) si segna da sola quando ha peso e ripetizioni E la tastiera si chiude: finche'
// si passa da un campo all'altro si aspetta (scrivendo "10" non scatta all'"1"). A corpo libero bastano le ripetizioni
// (il peso e' facoltativo). Esercizi a tempo e cardio: mai. Mai valori scritti al posto dell'utente.
var _autoPend={},_autoFatte={};
function _autoOn(){return !!(S.settings&&S.settings.autoSpunta===true);}
// campo cambiato (evento change: alla fine della scrittura) -> riga da controllare alla chiusura della tastiera
function _autoSegna(el){
  if(!_autoOn()||!_sess||!el||!el.closest)return;
  var r=el.closest('.set-row-swipe, .wu-row, .drop-row');if(r&&r.id)_autoPend[r.id]=1;
}
// serie segnata o tolta (a mano o da sola): non resta in attesa. Senza questo, una serie toccata a mano con la
// tastiera ancora aperta restava "da controllare" e, tolta la spunta piu' tardi, si risegnava da sola
function _autoTogli(id){delete _autoPend[id];}
function _autoPronta(x,cl){return !!x&&!x.completata&&(cl||+x.peso>0)&&parseFloat(x.rep)>0;}
function _autoControlla(){
  var ae=document.activeElement;
  if(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'))return;   // tastiera ancora aperta su un altro campo: si aspetta
  var ids=Object.keys(_autoPend);_autoPend={};
  if(!_autoOn()||!_sess)return;
  ids.forEach(function(id){
    var m=/^(set|wu|drop)-row-(\d+)-(\d+)(?:-(\d+))?$/.exec(id);if(!m)return;
    var ei=+m[2],a=+m[3],e=_sess&&_sess.esercizi[ei];if(!e||isCardio(e)||e.modo==='tempo')return;
    var cl=!!e.corpoLibero;
    if(m[1]==='set'){if(_autoPronta(e.serie[a],cl)){_autoFatte['s:'+ei+':'+a]=Date.now();toggleSet(ei,a);}}
    else if(m[1]==='wu'){if(_autoPronta(e.warmupSerie&&e.warmupSerie[a],cl)){_autoFatte['w:'+ei+':'+a]=Date.now();toggleWarmupSet(ei,a);}}
    else{var s=e.serie[a];if(s&&s.completata&&_autoPronta(s.drops&&s.drops[+m[4]],cl)){_autoFatte['d:'+ei+':'+a+':'+m[4]]=Date.now();toggleDrop(ei,a,+m[4]);}}
  });
}
// tocco sulla spunta subito dopo la spunta automatica della stessa serie (il tocco stesso ha chiuso la tastiera):
// la serie resta segnata, il tocco non la toglie
function _autoAppena(k){var t=_autoFatte[k];delete _autoFatte[k];return !!t&&Date.now()-t<1000;}
function _initAutoSpunta(){
  document.addEventListener('change',function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('set-inp')&&t.closest('#pg-session'))_autoSegna(t);},true);
  // si scrive in una serie: quell'esercizio e' quello in corso, e la barra ferma mostra il suo recupero
  document.addEventListener('focusin',function(e){
    var t=e.target,c=_sess&&t&&t.classList&&t.classList.contains('set-inp')&&t.closest('.ex-card'),m=c&&/^sess-es-(\d+)$/.exec(c.id);
    var r=!m&&c&&t.closest('.set-row-swipe'),ei=m?+m[1]:r?+r.dataset.ei:-1;
    if(ei>=0&&_sess.esercizi[ei]&&_esUltimo!==_sess.esercizi[ei]){_esUltimo=_sess.esercizi[ei];updateRestBar();}
  },true);
  document.addEventListener('focusout',function(e){
    var t=e.target;if(!t||!t.closest||!t.closest('#pg-session'))return;
    setTimeout(_autoControlla,60);
  },true);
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
    var prevMax=_prevMax(_hist);
    // nuovo = batte un peso gia' fatto (come la pillola "Record" qui sotto); la prima volta il record si salva ma non si annuncia
    if(isPR)_newPRs.push({id:e.esercizioId,nome:e.nome,peso:curMax,nuovo:prevMax!==null});
    var tr;
    if(prevMax===null)tr='<span class="trend eq">Prima volta</span>';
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
  _newPRs=[];
  closeTimerFullscreen();_releaseWakeLock();
  clearAutoSave();_ntfyCancel();
  if(_tempo){clearInterval(_tempo.iv);_tempo=null;}_giriAperti={};
  closeMo();
  document.getElementById('pg-session').classList.remove('on');
  _stopSessionTicker();
  clearInterval(_restInterval);_restInterval=null;
  _restRunning=false;_restSec=_lastPreset;
  Object.values(_exTimers).forEach(function(t){clearInterval(t.interval);});_exTimers={};
  _activeExTimerKey=null;_restTotal=_lastPreset;_restFinito=false;_restAperta=false;_restBase=0;_esUltimo=null;
  _sess=null;_sessSec=0;_sessStartTime=0;_renderMini();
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
  if(typeof _newPRs!=='undefined'){_newPRs.forEach(function(pr){if(!S.pr)S.pr={};S.pr[pr.id]={peso:pr.peso,data:today()};});}
  var _nPR=typeof _newPRs!=='undefined'?_newPRs.filter(function(p){return p.nuovo!==false;}).length:0;
  var _prMsg=_nPR?(_nPR===1?', 1 nuovo record':', '+_nPR+' nuovi record'):'';
  rec.esercizi.forEach(function(e){delete e.chiuso;delete e.ultima;delete e.lastProg;});   // aperto/chiuso e "ultima volta" servono solo durante l'allenamento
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
    closeTimerFullscreen();_releaseWakeLock();
    clearAutoSave();_ntfyCancel();
    _stopSessionTicker();
    clearInterval(_restInterval);_restInterval=null;
    Object.values(_exTimers).forEach(function(t){clearInterval(t.interval);});_exTimers={};
    _activeExTimerKey=null;
    _restRunning=false;_restSec=_lastPreset;_restTotal=_lastPreset;_restFinito=false;_restAperta=false;_restBase=0;_esUltimo=null;
    _newPRs=[];
    document.getElementById('pg-session').classList.remove('on');
    if(_tempo){clearInterval(_tempo.iv);_tempo=null;}_giriAperti={};
    _sess=null;_sessSec=0;_renderMini();
    renderAll();
  },'Esci');
}
// ══ RISCALDAMENTO, DROP E NOTA DELL'ESERCIZIO ══
function updWarmup(ei,wi,field,val){
  if(!_sess||!_sess.esercizi[ei])return;
  var _e=_sess.esercizi[ei];
  if(!_e.warmupSerie||!_e.warmupSerie[wi])return;
  _e.warmupSerie[wi][field]=(field==='peso'?_kgVal(val):val);
}
function toggleWarmupSet(ei,wi){
  if(!_sess||!_sess.esercizi[ei])return;
  var _e=_sess.esercizi[ei];
  if(!_e.warmupSerie||!_e.warmupSerie[wi])return;
  _autoTogli('wu-row-'+ei+'-'+wi);
  var _w=_e.warmupSerie[wi];
  var _wasCompleted=_w.completata;
  _esUltimo=_e;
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
  // (nessun messaggio: il recupero si vede nella barra in alto)
  if(!_wasCompleted){
    var _isLastWu=_e.warmupSerie.every(function(w){return w.completata;});
    startExTimer(ei,_isLastWu?(_e.warmupPreRest||90):(_e.warmupRecupero||45),_isLastWu?'wupre':'wu');
  }
}
function updDrop(ei,si,di,field,val){
  if(!_sess||!_sess.esercizi[ei])return;
  var _s=_sess.esercizi[ei].serie[si];
  if(!_s||!_s.drops||!_s.drops[di])return;
  _s.drops[di][field]=(field==='peso'?_kgVal(val):val);
}
function toggleDrop(ei,si,di){
  if(!_sess||!_sess.esercizi[ei])return;
  var _s=_sess.esercizi[ei].serie[si];
  if(!_s||!_s.drops||!_s.drops[di])return;
  _autoTogli('drop-row-'+ei+'-'+si+'-'+di);
  // Impedisci toggle se la serie principale non è completata
  if(!_s.completata)return;
  _esUltimo=_sess.esercizi[ei];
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
  // ultimo drop fatto: stessa regola delle serie (anche nei superset); nessun messaggio, il recupero si vede nella barra
  if(!_wasCompleted&&_allDropsDone)_avviaRecuperoDopo(ei,si);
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
  if(titEl)titEl.textContent='Aggiungi esercizio';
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
  // Opzioni avanzate chiuse, come per un esercizio nuovo nella Scheda (si aprono con "Opzioni avanzate")
  // Valori di base: 4 serie, 8-10 ripetizioni, recupero come nelle impostazioni
  var sEl=document.getElementById('es-serie'); if(sEl)sEl.value='4';
  var rEl=document.getElementById('es-rep'); if(rEl)rEl.value='8-10';
  _setRecSel(0);
  _moSegna('mo-esercizio');   // impronta dei campi con i valori di partenza dell'aggiunta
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
  // serie vere di questo allenamento (anche quelle aggiunte), non quelle previste dalla scheda
  var _nLav=(e.serie||[]).filter(function(s){return !s.warmup;}).length;
  var sEl=document.getElementById('es-serie'); if(sEl)sEl.value=_nLav||(e.target&&e.target.serie)||4;
  _setRecSel(e.recupero||0);
  var presaEl=document.getElementById('es-presa'); if(presaEl)presaEl.value=e.presa||'';
  var obEl=document.getElementById('es-obiettivo'); if(obEl)obEl.value=_kgIn(e.obiettivo||'');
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
      if(xi!==ei&&!x.tipo&&!x.circuito){   // cardio ed esercizi dei circuiti non vanno in superset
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
  _moSegna('mo-esercizio');   // impronta dei campi con i valori di questo allenamento
}
// ══ AUTO-SAVE ══
var _autoSaveInterval=null;
var _bozzaAvvisata=false;   // bozza dell'allenamento non salvata (memoria piena): avviso una volta sola
function quickSaveSession(){
  if(!_sess)return;
  // recupero in corso: si riprende da dove era (se l'allenamento si riapre prima della fine)
  var _at=_activeExTimerKey!==null?_exTimers[_activeExTimerKey]:null;
  var rest=_restRunning&&_restEndTime>Date.now()?{ei:_activeExTimerKey,end:_restEndTime,tot:_restTotal,tipo:_at?_at.tipo:''}:null;
  try{localStorage.setItem('gymboard-active',JSON.stringify({sess:_sess,sessSec:_sessSec,sessStartTime:_sessStartTime,savedAt:Date.now(),rest:rest,prof:_profAttivo()}));_bozzaAvvisata=false;}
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
      _riprendiRecupero(rec.rest);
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
      clearTimeout(_sessAnimT);_sessAnimT=0;   // se stava ancora salendo, il movimento si ferma e la pagina segue il dito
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
    if(_tempo){var ntp=ord.indexOf(_tempo.ei);if(ntp<0){clearInterval(_tempo.iv);_tempo=null;}else _tempo.ei=ntp;}   // esercizio a tempo del circuito in corso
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
