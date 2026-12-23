// GymBoard — Allenamento: sessione, schede degli esercizi, apertura uno alla volta, serie, riscaldamento e drop
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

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
// "Minimo raggiunto" e "Obiettivo raggiunto" si vedono (Impostazioni › Allenamento, attivo di base, v66)
function _commentiOn(){return !(S.settings&&S.settings.commentiRip===false);}
// "Ultima volta" di un esercizio all'inizio dell'allenamento (o aggiunto durante): storico di questo programma (record,
// "Obiettivo raggiunto"); per "Ultima volta" e i numeri in grigio, se qui l'esercizio non e' mai stato fatto, quello degli
// altri programmi (stesso nome e presa): solo la prima volta.
// schema (target: serie × ripetizioni previste, v63): l'ultima volta e' quella con lo stesso schema, anche in un altro
// giorno (stesso esercizio: codice, o nome e presa); se non c'e', la piu' recente comunque, con il suo schema
// (schemaDiverso: "con 4 × 8") e senza "Obiettivo/Minimo raggiunto" (le ripetizioni previste erano altre).
function _ultimaDi(id,nome,presa,schema){
  var histP=esHistory(id,nome,presa),altri=histP.length?null:esHistoryAltri(nome,presa),hist=altri&&altri.length?altri:histP;
  var tutti=hist===histP&&histP.length?esHistory(id,nome,presa,true):hist;
  var uguali=_stessoSchema(tutti,schema),rif=uguali.length?uguali:(_schemaKey(schema)?tutti:hist);
  var lastH=null;rif.some(function(h){if(h.ex.serie&&h.ex.serie.length){lastH=h;return true;}return false;});
  var lastEs=lastH?lastH.ex:(rif.length?rif[0].ex:null),lastPesi=[];
  // pesi dell'ultima volta utile, serie di lavoro nella loro posizione (una serie non fatta resta vuota): per la pillola
  // sul campo kg vuoto
  rif.some(function(h){var w=_pesiLavoro(h.ex.serie);if(!w.some(function(x){return x;}))return false;lastPesi=w;return true;});
  var diverso=!uguali.length&&lastH&&_schemaKey(schema)?_schemaTesto(lastH.ex.target):'';
  return {histP:histP,hist:hist,altri:altri,lastEs:lastEs,lastPesi:lastPesi,stesso:!!uguali.length,schemaDiverso:diverso,
    lastPerf:lastH?{serie:lastH.ex.serie,data:lastH.sess.data,schedaId:lastH.sess.schedaId}:null,
    lastWu:lastEs&&lastEs.warmupSerie?lastEs.warmupSerie.filter(function(w){return w.completata&&(+w.peso>0||+w.rep>0);}):[]};
}
// Schema cambiato durante l'allenamento (matita): "Ultima volta", numeri in grigio e "Obiettivo raggiunto" secondo il
// nuovo schema (record e codice dell'esercizio non cambiano)
function _ultimaRifai(es){
  if(!es||isCardio(es)||isStretch(es)||es.circuito)return;
  var t=es.target||{},u=_ultimaDi(es.esercizioId,es.nome,es.presa,t),lp=u.lastPerf;
  es.lastSerie=lp?lp.serie:[];es.lastData=lp?lp.data:'';es.lastPesi=u.lastPesi;es.lastSchema=u.schemaDiverso;
  es.lastProg=u.hist===u.altri&&lp?_progDi(lp.schedaId):'';
  es.lastWarmupSerie=u.lastWu;es.lastContrPeak=!!(u.lastEs&&u.lastEs.contrPeak);es.lastContrPeakSec=(u.lastEs&&u.lastEs.contrPeakSec)||0;
  es.canIncrease=u.hist===u.histP&&!u.schemaDiverso?_canIncrease({serie:t.serie,rep:t.rep,repMode:t.repMode},lp):'';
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
    // un tempo scelto nella barra senza un esercizio in corso vale per quell'allenamento (v66: restava anche nei prossimi)
    _lastPreset=_recPred();
    _restSec=_lastPreset;_restTotal=_lastPreset;_restRunning=false;_exTimers={};_activeExTimerKey=null;
    _restFinito=false;_restAperta=false;_restBase=0;_esUltimo=null;
    const esercizi=[];_giriAperti={};_tempoVia();
    // un esercizio con i pesi (anche dentro un circuito: circ = dati del circuito, serie = giri)
    var _unEs=function(e,circ){
      // storico di questo programma (record, "Obiettivo raggiunto"); per "Ultima volta" e i numeri in grigio, se qui
      // l'esercizio non e' mai stato fatto, quello degli altri programmi (stesso nome e presa): solo la prima volta
      const u=_ultimaDi(e.id,e.nome,e.presa,{serie:e.serie,rep:e.rep,repMode:e.repMode||'uniform'}),_histP=u.histP,_hist=u.hist,_altri=u.altri,_lastPerf=u.lastPerf;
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
        lastSerie:lastSerie,lastData:_lastPerf?_lastPerf.data:'',lastPesi:_lastPesi,lastSchema:u.schemaDiverso,serie:series,
        lastProg:_hist===_altri&&_lastPerf?_progDi(_lastPerf.schedaId):'',
        recordKg:Math.max(esRecordKg(_histP),(S.pr&&S.pr[e.id]&&+S.pr[e.id].peso)||0),
        canIncrease:_hist===_histP&&!u.schemaDiverso?_canIncrease(e,_lastPerf):'',nota:e.note||'',recupero:e.recupero||0,corpoLibero:!!e.corpoLibero,passo:+e.passo||0,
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
        warmupPreRest:e.warmupPreRest||90,warmupSerie:_wuSeries,lastWarmupSerie:_lastWuData,
        da:circ?null:_esStato(e)   // com'era all'inizio: nel riepilogo si chiede cio' che cambia (_aggModifiche)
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
      else if(isStretch(e))esercizi.push(_stretchSess(e));
      else _unEs(e,null);
    });
    _sess={id:uid(),schedaId:gId,data:today(),esercizi:esercizi,da:_giornoStato(g)};   // id fisso: la stessa bozza non si salva due volte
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
      'data-ev="input:serie-peso"'+(done?' disabled':'')+'/>'+
    '<input type="text" class="set-inp" value="'+esc(s.rep)+'" placeholder="'+esc(targetRep||'rip.')+'" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-ei="'+ei+'" data-si="'+si+'"'+_pmAttr(ei,'s')+' aria-label="Ripetizioni serie '+(si+1)+'" '+
      'data-ev="input:serie-rip"'+(done?' disabled':'')+'/>'+
    // nei circuiti la colonna resta (gli esercizi a tempo ci hanno il pulsante del conto alla rovescia)
    (_sess&&_sess.esercizi[ei]&&_sess.esercizi[ei].circuito?'<span aria-hidden="true"></span>':'')+
    '<button class="set-chk'+(done?' on':'')+'" data-a="toggle-set" data-ei="'+ei+'" data-si="'+si+'" aria-pressed="'+(done?'true':'false')+'" aria-label="Serie '+(si+1)+(done?' fatta':' da fare')+'">'+ic('check')+'</button>'+
  '</div>';
  if(s.drops&&s.drops.length){
    s.drops.forEach(function(d,di){
      var dDone=!!d.completata,dDis=(dDone||!done);
      h+='<div class="drop-row" id="drop-row-'+ei+'-'+si+'-'+di+'">'+
        '<div class="drop-n" aria-label="Drop '+(di+1)+'">↓'+(di+1)+'</div>'+
        '<input type="text" class="set-inp" data-dec value="'+esc(_kgIn(d.peso))+'" placeholder="'+esc(_lastKg(lastS&&lastS.drops&&lastS.drops[di],_cl))+'" inputmode="decimal" autocomplete="off"'+(dDis?'':_pmAttr(ei,'d'))+' aria-label="Peso drop '+(di+1)+'"'+(dDis?' disabled':'')+' data-ei="'+ei+'" data-si="'+si+'" data-di="'+di+'" data-ev="input:drop-peso"/>'+
        '<input type="text" class="set-inp" value="'+esc(d.rep)+'" placeholder="rip." inputmode="numeric" pattern="[0-9]*" autocomplete="off"'+(dDis?'':_pmAttr(ei,'d'))+' aria-label="Ripetizioni drop '+(di+1)+'"'+(dDis?' disabled':'')+' data-ei="'+ei+'" data-si="'+si+'" data-di="'+di+'" data-ev="input:drop-rip"/>'+
        '<button class="set-chk'+(dDone?' on':'')+(!done?' off':'')+'" data-a="toggle-drop" data-ei="'+ei+'" data-si="'+si+'" data-di="'+di+'" aria-label="Drop '+(di+1)+(dDone?' fatto':' da fare')+'">'+ic('check')+'</button>'+
      '</div>';
    });
  }
  return h;
}
function warmupRowHTML(ei,wi,w,lastW){
  var done=!!w.completata,_cl=_esCl(ei);
  return '<div class="wu-row" id="wu-row-'+ei+'-'+wi+'">'+
    '<div class="set-n'+(done?' done':'')+'" style="font-size:calc(13px*var(--ts))">W'+(wi+1)+'</div>'+
    '<input type="text" class="set-inp" data-dec value="'+esc(_kgIn(w.peso))+'" placeholder="'+esc(_lastKg(lastW,_cl))+'" inputmode="decimal" autocomplete="off"'+(done?'':_pmAttr(ei,'w'))+' aria-label="Peso riscaldamento '+(wi+1)+'"'+(done?' disabled':'')+' data-ei="'+ei+'" data-wi="'+wi+'" data-ev="input:risc-peso"/>'+
    '<input type="text" class="set-inp" value="'+esc(w.rep)+'" placeholder="'+esc((_sess&&_sess.esercizi[ei]&&_sess.esercizi[ei].warmupRep)||'rip.')+'" inputmode="numeric" pattern="[0-9]*" autocomplete="off"'+(done?'':_pmAttr(ei,'w'))+' aria-label="Ripetizioni riscaldamento '+(wi+1)+'"'+(done?' disabled':'')+' data-ei="'+ei+'" data-wi="'+wi+'" data-ev="input:risc-rip"/>'+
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
  var _min=e.canIncrease==='min'&&_commentiOn()?'<div class="ci-min"><button type="button" class="ci-pill" data-a="ci-info" aria-expanded="false" aria-controls="ci-s-'+ei+'">'+
      '<span class="ci-ic" aria-hidden="true">'+ic('check')+'</span>Minimo raggiunto<span class="ci-i" aria-hidden="true">'+ic('info')+'</span></button>'+
      '<div class="ci-s" id="ci-s-'+ei+'" hidden>L\u2019ultima volta tutte le serie almeno al minimo delle ripetizioni</div></div>':'';
  if(_last.length){
    html+='<div class="ultima"><div class="ultima-h">Ultima volta'+(e.lastData?'<span> \u00B7 '+relDate(e.lastData)+'</span>':'')+
      (e.lastProg?'<span> \u00B7 '+esc(e.lastProg)+'</span>':'')+(e.lastSchema?'<span> \u00B7 con '+esc(e.lastSchema)+'</span>':'')+'</div>'+
      '<div class="ultima-v">'+_lastI.map(function(li){var s=e.lastSerie[li];
        var t=e.corpoLibero&&!(s.peso>0)?esc(s.rep||'\u2013')+'<i> rip.</i>':(s.peso>0?_kgTesto(s.peso,e.corpoLibero):'\u2013')+'<i> \u00D7 </i>'+esc(s.rep||'\u2013');
        return _cp?'<button type="button" class="ultima-c" data-a="ult-copia" data-ei="'+ei+'" data-li="'+li+'" aria-label="Copia nella serie '+(li+1)+': '+(s.peso>0?esc(_kgTesto(s.peso,e.corpoLibero))+' kg per ':'')+esc(s.rep||'0')+' ripetizioni">'+t+'</button>':'<span class="ultima-c">'+t+'</span>';}).join('')+'</div>'+
      (e.lastContrPeak?'<div class="ultima-n">Con contrazione di picco di '+esc(e.lastContrPeakSec)+' s</div>':'')+_min+'</div>';
  } else {
    html+='<div class="ultima ultima-prima">Prima volta con questo esercizio</div>'+_min;
  }
  // obiettivo raggiunto l'ultima volta: invito a valutare un aumento (solo un'indicazione, il carico lo decide l'utente)
  if(e.canIncrease==='max'&&_commentiOn()){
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
  return '<textarea class="ex-notes" id="ex-nota-'+ei+'" rows="1" placeholder="Aggiungi una nota" aria-label="Note su '+esc(e.nome)+'" data-ei="'+ei+'" data-ev="input:nota-es">'+esc(e.nota||'')+'</textarea>';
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
  if(isCardio(e)||isStretch(e))return !!e.completata;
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
  if(!fatta(s))return null;
  if(s.warmup)return _recEs(ei);   // serie di riscaldamento: il recupero del suo esercizio
  var lav=function(x){return x.serie.filter(function(z){return !z.warmup;});};
  var k=lav(e).indexOf(s),gr=e.supersetGroup?_gruppoEs(ei):[ei];
  for(var j=0;j<gr.length;j++){var l=lav(_sess.esercizi[gr[j]]);if(k<l.length&&!fatta(l[k]))return null;}
  return Math.max.apply(null,gr.map(_recEs));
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
    // circuito: un blocco con tutti i suoi esercizi; cardio e stretching: la loro scheda; gli altri come sempre
    for(var ei=0;ei<_sess.esercizi.length;){
      var e=_sess.esercizi[ei],r=e.circuito?_circRange(ei):null;
      if(r){esHTML+=circuitoHTML(r);ei=r.b;continue;}
      esHTML+=isCardio(e)?cardioHTML(e,ei):isStretch(e)?stretchHTML(e,ei):exerciseHTML(e,ei);ei++;
    }
    esHTML+='<div class="s-actions">'+
      '<button class="btn bg2 btn-lg" data-a="add-in-sess">'+ic('plus')+'Aggiungi esercizio</button>'+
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
  if(s.completata&&_tempo&&_tempo.ei===ei&&_tempo.si===si)_tempoVia();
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
