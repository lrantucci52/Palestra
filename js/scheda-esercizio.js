// GymBoard — Scheda: foglio dell'esercizio (apertura, salvataggio, opzioni avanzate, presa, ripetizioni per serie)
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// CRUD SCHEDA — ESERCIZI
// ══════════════════════════════════════════
// ── Serie e ripetizioni nel foglio (v66) ──
// Un esercizio nuovo parte con serie e ripetizioni vuote e da scrivere (niente numeri di partenza), con la tastiera dei soli
// numeri (data-num). Le ripetizioni sono un numero oppure, con l'interruttore "Intervallo di ripetizioni" (es-rep-int), un
// minimo e un massimo, anche serie per serie. Nei dati restano com'erano: "10", "8-10", per serie "10,8,6" o "8-10,6-8".
function _repPezzi(t){
  var s=String(t==null?'':t).trim(),m=/^(\d+)\s*[-\u2013\u2014]\s*(\d+)$/.exec(s);
  return m?[m[1],m[2]]:[s,''];
}
function _repInt(){var c=document.getElementById('es-rep-int');return !!(c&&c.checked);}
// Riempie i campi dalle ripetizioni salvate (mode: uniform | per_serie); le righe serie per serie vogliono gia' scritte le serie
function _repScrivi(mode,rep){
  var perSerie=mode==='per_serie',parti=(perSerie?String(rep||'').split(','):[rep]).map(_repPezzi),D=function(id){return document.getElementById(id);};
  var int=parti.some(function(p){return p[1]!=='';});
  D('es-rep-mode').value=perSerie?'per_serie':'uniform';
  D('es-rep-uniform-toggle').checked=!perSerie;
  D('es-rep-int').checked=int;
  D('es-rep').value=perSerie?'':parti[0][0];D('es-rep-max').value=perSerie?'':parti[0][1];
  D('es-rep-per-serie-wrap').innerHTML='';
  _repVis();
  if(perSerie){
    renderRepInputs();
    // serie in piu' (aggiunte in allenamento): come l'ultima, la regola di _schemaRip. Con almeno un intervallo, un numero
    // solo e' un intervallo con minimo e massimo uguali
    document.querySelectorAll('#es-rep-per-serie-wrap input[data-si]').forEach(function(a){
      var p=parti[Math.min(+a.dataset.si,parti.length-1)];
      a.value=p[0];_repSx(a).value=p[1]||(int&&/^\d+$/.test(p[0])?p[0]:'');
    });
  }
}
// Numero o intervallo, uguali per tutte le serie o serie per serie: quali campi si vedono
function _repVis(){
  var int=_repInt(),perSerie=document.getElementById('es-rep-mode').value==='per_serie',mx=document.getElementById('es-rep-max'),r=document.getElementById('es-rep');
  document.getElementById('es-rep-uniform-wrap').style.display=perSerie?'none':'';
  document.getElementById('es-rep-per-serie-wrap').style.display=perSerie?'flex':'none';
  document.querySelectorAll('#es-rep-campi,#es-rep-per-serie-wrap').forEach(function(w){w.classList.toggle('int',int);});
  r.placeholder=int?'Min':'Es. 10';r.setAttribute('aria-label',int?'Ripetizioni, minimo':'Ripetizioni');mx.placeholder='Max';
  document.querySelectorAll('#es-rep-per-serie-wrap input[data-si]').forEach(function(x){x.placeholder=int?'Min':'Es. 10';x.setAttribute('aria-label','Serie '+(+x.dataset.si+1)+(int?', minimo':', ripetizioni'));});
}
// Un campo -> testo da salvare: '' = vuoto o zero; un testo di prima (es. "max", "12-15") lasciato com'era resta
function _repUno(el){var v=el.value.trim();return /^\d+$/.test(v)?(+v>0?String(+v):''):v;}
// Un campo o, con l'intervallo, la coppia minimo e massimo; '' = manca un numero. Uguali = un numero solo; scritti al
// contrario si scambiano
function _repTesto(a,b){
  var x=_repUno(a),y=_repUno(b);
  if(!_repInt()||(x&&!/^\d+$/.test(x)))return x;
  return !x||!y?'':x===y?x:Math.min(+x,+y)+'-'+Math.max(+x,+y);
}
// Ripetizioni scritte nel foglio, come si salvano
function _repLeggi(){
  if(document.getElementById('es-rep-mode').value!=='per_serie')return _repTesto(document.getElementById('es-rep'),document.getElementById('es-rep-max'));
  return Array.prototype.map.call(document.querySelectorAll('#es-rep-per-serie-wrap input[data-si]'),function(a){return _repTesto(a,_repSx(a));}).join(',');
}
function _repSx(a){return document.querySelector('#es-rep-per-serie-wrap input[data-sx="'+a.dataset.si+'"]');}
// Prima di salvare: serie e ripetizioni ci sono tutte? Altrimenti lo dice, sul primo campo da scrivere
function _esNumeriOk(){
  var D=function(id){return document.getElementById(id);},int=_repInt(),vuoto=function(a,b){return int&&+a.value>0?b:a;};
  if(!_esSerieOk())return _esManca(D('es-serie'),D('es-serie').value.trim()===''&&!D('es-serie').validity.badInput?'Scrivi quante serie':'Le serie vanno da 1 a '+ES_SERIE_MAX);
  if(D('es-rep-mode').value==='per_serie'){
    var riga=Array.prototype.find.call(document.querySelectorAll('#es-rep-per-serie-wrap input[data-si]'),function(a){return !_repTesto(a,_repSx(a));});
    if(riga){
      if(getComputedStyle(D('es-adv-section')).display==='none')toggleEsAdv();
      return _esManca(vuoto(riga,_repSx(riga)),int?'Scrivi minimo e massimo di ogni serie':'Scrivi le ripetizioni di ogni serie');
    }
  } else if(!_repTesto(D('es-rep'),D('es-rep-max')))return _esManca(vuoto(D('es-rep'),D('es-rep-max')),int?'Scrivi il minimo e il massimo delle ripetizioni':'Scrivi le ripetizioni');
  if(D('es-warmup').checked&&!_repUno(D('es-warmup-rep'))){
    if(getComputedStyle(D('es-adv-section')).display==='none')toggleEsAdv();
    return _esManca(D('es-warmup-rep'),'Scrivi le ripetizioni del riscaldamento');
  }
  return true;
}
function _esManca(el,msg){
  el.classList.add('err');el.focus();setTimeout(function(){el.classList.remove('err');},1600);
  ping(msg,'err');return false;
}
function openEsercizio(gId,esId){
  const g=giornoById(gId);
  const es=esId&&g?g.esercizi.find(function(e){return e.id===esId;}):null;
  var titEl=document.getElementById('es-mo-title');
  if(titEl)titEl.textContent=esId?'Modifica esercizio':'Nuovo esercizio';
  var nEl=document.getElementById('es-nome');if(nEl)nEl.value=(es&&es.nome)||'';
  var sEl=document.getElementById('es-serie');if(sEl)sEl.value=(es&&es.serie)||'';
  _recScrivi(es?es.recupero:null);
  var _presaEl=document.getElementById('es-presa');
  if(_presaEl)_presaEl.value=(es&&es.presa)||'';
  _repScrivi(es?es.repMode:'uniform',es?es.rep:'');
  var obEl=document.getElementById('es-obiettivo');if(obEl)obEl.value=_kgIn((es&&es.obiettivo)||'');
  var _clEl=document.getElementById('es-corpo');if(_clEl)_clEl.checked=!!(es&&es.corpoLibero);
  _esPassoMostra(es&&es.passo);
  var noEl=document.getElementById('es-note');if(noEl)noEl.value=(es&&es.note)||'';
  var _ssSel=document.getElementById('es-superset');
  if(_ssSel&&g){
    var _ssCurPart=(es&&es.supersetGroup)?g.esercizi.find(function(x){return x.id!==esId&&x.supersetGroup===es.supersetGroup;})||null:null;
    _ssSel.innerHTML='<option value="">Nessuno</option>';
    g.esercizi.forEach(function(x){
      if(x.id!==esId&&!x.tipo){var o=document.createElement('option');o.value=x.id;o.textContent=x.nome;if(_ssCurPart&&_ssCurPart.id===x.id)o.selected=true;_ssSel.appendChild(o);}
    });
  }
  var idEl=document.getElementById('es-id');if(idEl)idEl.value=esId||'';
  var gidEl=document.getElementById('es-giorno-id');if(gidEl)gidEl.value=gId;
  // ── Contrazione di picco ──
  var _cpCb=document.getElementById('es-contr-peak');
  if(_cpCb){
    var _cpOn=!!(es&&es.contrPeak);
    _cpCb.checked=_cpOn;
    var _cpPerDiv=document.getElementById('es-contr-per-serie');
    if(_cpPerDiv){
      _cpPerDiv.style.display=_cpOn?'flex':'none';
      if(_cpOn){
        var _cpNs=+(es&&es.serie)||4;
        var _cpHtml='';
        for(var _ci=0;_ci<_cpNs;_ci++){
          var _ccfg=es.contrPeakConfig&&es.contrPeakConfig[_ci];
          var _cen=_ccfg?_ccfg.enabled:(!es.contrSerie||es.contrSerie==='all'||(Array.isArray(es.contrSerie)&&es.contrSerie.indexOf(_ci+1)>=0));
          var _csec=_ccfg?_ccfg.secs:(es.contrPeakSec||2);
          _cpHtml+='<div class="per-serie-row" data-si="'+_ci+'">';
          _cpHtml+='<span class="per-serie-num">S'+(_ci+1)+'</span>';
          _cpHtml+='<label class="per-serie-toggle"><input type="checkbox"'+(_cen?' checked':'')+'>'+
            '<span class="per-serie-track"></span><span class="per-serie-thumb"></span></label>';
          _cpHtml+='<input type="number" min="1" max="30" step="1" value="'+esc(_csec)+'" '+
            'class="ps-num" inputmode="numeric" aria-label="Secondi"/>';
          _cpHtml+='<span style="font-size:calc(.65rem*var(--ts));color:var(--mu2)">s</span>';
          _cpHtml+='</div>';
        }
        _cpPerDiv.innerHTML=_cpHtml;
      }
    }
  }
  // ── Riscaldamento ──
  var _wuCb=document.getElementById('es-warmup');
  if(_wuCb){
    var _wuOn=!!(es&&es.warmupEnabled);
    _wuCb.checked=_wuOn;
    var _wuCfg=document.getElementById('es-warmup-config');
    if(_wuCfg)_wuCfg.style.display=_wuOn?'flex':'none';
    var _wuCount=document.getElementById('es-warmup-count');if(_wuCount)_wuCount.value=String((es&&es.warmupCount)||2);
    var _wuRep=document.getElementById('es-warmup-rep');if(_wuRep)_wuRep.value=_wuOn?es.warmupRep||'':'';
    _setRecSel((es&&es.warmupRecupero)||45,'es-warmup-recupero');
    _setRecSel((es&&es.warmupPreRest)||90,'es-warmup-pre-rest');
  }
  // ── Dropset ──
  var _dsCb=document.getElementById('es-dropset');
  if(_dsCb){
    var _dsOn=!!(es&&es.dropset);
    _dsCb.checked=_dsOn;
    var _dsCfgDiv=document.getElementById('es-dropset-config');
    if(_dsCfgDiv){
      _dsCfgDiv.style.display=_dsOn?'flex':'none';
      if(_dsOn){
        var _dsNs=+(es&&es.serie)||4;
        var _dsHtml='';
        for(var _ddi=0;_ddi<_dsNs;_ddi++){
          var _ddcfg=es.dropsetConfig&&es.dropsetConfig[_ddi];
          var _dden=_ddcfg?_ddcfg.enabled:(!es.dropsetSerie||es.dropsetSerie==='all'||(Array.isArray(es.dropsetSerie)&&es.dropsetSerie.indexOf(_ddi)>=0));
          var _ddcnt=_ddcfg?_ddcfg.count:(es.dropsetCount||2);
          _dsHtml+='<div class="per-serie-row" data-si="'+_ddi+'">';
          _dsHtml+='<span class="per-serie-num">S'+(_ddi+1)+'</span>';
          _dsHtml+='<label class="per-serie-toggle"><input type="checkbox"'+(_dden?' checked':'')+'>'+
            '<span class="per-serie-track"></span><span class="per-serie-thumb"></span></label>';
          _dsHtml+='<select style="background:rgba(255,255,255,.06);border:1px solid var(--bd2);border-radius:9px;color:var(--tx);font-size:calc(.82rem*var(--ts));padding:5px 8px;outline:none;">';
          for(var _dd=1;_dd<=5;_dd++) _dsHtml+='<option value="'+_dd+'"'+(_dd===_ddcnt?' selected':'')+'>'+_dd+' drop</option>';
          _dsHtml+='</select></div>';
        }
        _dsCfgDiv.innerHTML=_dsHtml;
      }
    }
  }
  var del=document.getElementById('es-del-btn');
  if(del){del.style.display=esId?'':'none';del.dataset.id=esId||'';del.textContent='Elimina esercizio';}
  var _hasAdv=!!((es&&es.presa)||(es&&es.obiettivo)||(es&&es.note)||(es&&es.contrPeak)||
    (es&&es.supersetGroup)||(es&&es.repMode==='per_serie')||(es&&es.dropset)||(es&&es.warmupEnabled));
  var _advSec=document.getElementById('es-adv-section');
  var _advArrow=document.getElementById('es-adv-arrow');
  var _advBtn=document.getElementById('es-adv-toggle');
  if(_advSec)_advSec.style.display=_hasAdv?'block':'none';
  if(_advArrow)_advArrow.textContent=_hasAdv?'\u25b2':'\u25bc';
  if(_advBtn)_advBtn.style.background=_hasAdv?'rgba(249,115,22,.1)':'rgba(255,255,255,.04)';
  var _altro=!!_gio&&!esId;
  document.getElementById('es-altro').hidden=!_altro;document.getElementById('mo-esercizio').classList.toggle('con-altro',_altro);
  openMo('mo-esercizio');_moSegna('mo-esercizio');
  if(!esId)setTimeout(function(){var el=document.getElementById('es-nome');if(el)el.focus();},80);
}
// Recupero dell'esercizio (v66): nel foglio e nella Scheda si legge sempre il tempo vero, mai "Come nelle impostazioni".
// Nei dati 0 = quello predefinito delle Impostazioni: lasciato com'e' (o rimesso uguale) lo segue anche se poi cambia.
// v = null: esercizio nuovo.
function _recPred(){return +(S.settings&&S.settings.restTimer)||90;}
function _recScrivi(v){
  var sel=document.getElementById('es-recupero'),n=+v||0,qui=n||_recPred();
  _setRecSel(qui);
  sel.dataset.prima=v==null?'':String(n);sel.dataset.v0=String(qui);
}
function _recLeggi(){
  var sel=document.getElementById('es-recupero'),v=+sel.value;
  if(sel.dataset.prima!==''&&sel.value===sel.dataset.v0)return +sel.dataset.prima;   // non toccato
  return v===_recPred()?0:v;
}
// Un tempo fuori elenco si aggiunge al suo posto, in ordine di durata (anche per i due recuperi del riscaldamento, v64:
// 1:15 scelto nella barra tornava 45 s)
function _setRecSel(v,id){
  var sel=document.getElementById(id||'es-recupero');if(!sel)return;
  v=String(+v||0);
  if(!Array.prototype.some.call(sel.options,function(o){return o.value===v;})){
    var o=document.createElement('option');o.value=v;o.textContent=fmtDur(+v);
    sel.insertBefore(o,Array.prototype.find.call(sel.options,function(x){return +x.value>+v;})||null);
  }
  sel.value=v;
}
// "A corpo libero": il peso e' facoltativo (solo quello aggiunto); niente avviso "Manca il peso"
var _togliFatteOk=false;   // l'utente ha confermato di togliere serie gia' fatte
function _esCorpo(){var c=document.getElementById('es-corpo');return !!(c&&c.checked);}
// Passo del peso di questo esercizio (solo con Impostazioni › Allenamento › Inserimento rapido › Passo per ogni esercizio): campo vuoto = 0 =
// quello delle Impostazioni (scritto in grigio). Nascosto, il campo tiene il valore salvato: salvando non si perde.
function _esPassoMostra(v){
  var r=document.getElementById('es-passo-row'),i=document.getElementById('es-passo');
  if(i){i.value=+v>0?_kgIn(+v):'';i.placeholder=_pmKgTxt(_passoBase())+' kg';}
  if(r)r.style.display=_passoEsOn()?'':'none';
}
function _esPasso(){var i=document.getElementById('es-passo'),n=_numVal((i&&i.value)||'');return n>0&&n<=100?Math.round(n*1000)/1000:0;}
function _esPassoFissa(el){var v=String(el.value).trim();if(v!==''&&!_esPasso())el.value='';}
// Numero di serie: intero da 1 a ES_SERIE_MAX; 0 = vuoto o non valido (es. 44 scritto al posto di 4)
var ES_SERIE_MAX=30;
function _esSerieOk(){var v=String((document.getElementById('es-serie')||{}).value||'').trim();if(v==='')return 0;var n=+v;return n>=1&&n<=ES_SERIE_MAX&&n===Math.round(n)?n:0;}
// per i campi serie per serie: quante righe disegnare mentre si scrive (0 = serie non ancora scritte)
function _esSerieRighe(){return Math.min(ES_SERIE_MAX,Math.max(0,parseInt((document.getElementById('es-serie')||{}).value)||0));}
// Senza serie scritte: le righe che ci sono restano (si sta riscrivendo il numero), altrimenti si dice cosa manca
function _esSenzaSerie(w){if(_esSerieRighe())return false;if(!w.querySelector('input,select'))w.innerHTML='<div class="hint per-vuoto">Scrivi prima quante serie</div>';return true;}
// "Salva e aggiungi un altro" (esercizio nuovo, dal foglio di un giorno)
function salvaAltro(){saveEsercizio(true);}
function saveEsercizio(altro){
  // senza nome lo dicono i casi qui sotto, prima dei numeri
  if(document.getElementById('es-nome').value.trim()&&!_esNumeriOk())return;
  var _sbtn=document.querySelector('[data-a="save-esercizio"]');
  if(!_lockSubmit(_sbtn))return;
  // ── MODALITÀ SESSIONE ──
  var _sessEiEl=document.getElementById('es-sess-ei');
  var _sessEiVal=_sessEiEl&&_sessEiEl.value!==''?parseInt(_sessEiEl.value):-1;
  if(_sessEiVal===-2&&_sess){
    // ── Aggiungi NUOVO esercizio alla sessione attiva ──
    var _fNEl=document.getElementById('es-nome');var _fNome=(_fNEl&&_fNEl.value.trim())||'';
    if(!_fNome){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Inserisci il nome','err');}
    var _fSerie=_esSerieOk();
    var _fRec=_recLeggi();
    var _fPresaEl=document.getElementById('es-presa');var _fPresa=(_fPresaEl&&_fPresaEl.value.trim())||'';
    var _fObEl=document.getElementById('es-obiettivo');var _fOb=_numVal((_fObEl&&_fObEl.value)||'')||0;
    var _fCl=_esCorpo(),_fPasso=_esPasso();
    var _fNoEl=document.getElementById('es-note');var _fNota=(_fNoEl&&_fNoEl.value.trim())||'';
    var _fRepModeEl=document.getElementById('es-rep-mode');var _fRepMode=(_fRepModeEl&&_fRepModeEl.value)||'uniform';
    var _fRep=_repLeggi();
    // Superset (per indice)
    var _fSsSel=document.getElementById('es-superset');
    var _fSsIdx=(_fSsSel&&_fSsSel.value!=='')?parseInt(_fSsSel.value):-1;
    var _fSsGroup='';
    if(_fSsIdx>=0&&_sess.esercizi[_fSsIdx]){
      // gruppo nuovo (mai uno gia' usato): il vecchio compagno di quell'esercizio, rimasto solo, non e' piu' in superset
      var _fVecchio=_sess.esercizi[_fSsIdx].supersetGroup||'';
      _fSsGroup='ss_'+uid();
      _sess.esercizi[_fSsIdx].supersetGroup=_fSsGroup;
      if(_fVecchio){var _fRest=_sess.esercizi.filter(function(x){return x.supersetGroup===_fVecchio;});if(_fRest.length===1)_fRest[0].supersetGroup='';}
    }
    // Contrazione di picco
    var _fCpCb=document.getElementById('es-contr-peak');var _fCp=!!(_fCpCb&&_fCpCb.checked);
    var _fCpConf=[];var _fCpSec=2;
    if(_fCp){
      var _fCpDiv=document.getElementById('es-contr-per-serie');
      if(_fCpDiv)_fCpDiv.querySelectorAll('.per-serie-row').forEach(function(row){
        var cb=row.querySelector('input[type=checkbox]');var inp=row.querySelector('input[type=number]');
        _fCpConf.push({enabled:cb&&cb.checked,secs:parseFloat(inp&&inp.value)||2});
      });
      if(!_fCpConf.length)for(var _fci=0;_fci<_fSerie;_fci++)_fCpConf.push({enabled:true,secs:2});
      _fCpSec=_fCpConf.length?(_fCpConf[0].secs||2):2;
    }
    // Warmup
    var _fWuCb=document.getElementById('es-warmup');var _fWu=!!(_fWuCb&&_fWuCb.checked);
    var _fWuCount=parseInt((document.getElementById('es-warmup-count')||{}).value||2);
    var _fWuRep=(document.getElementById('es-warmup-rep')||{}).value||'10';
    var _fWuRec=+(+(document.getElementById('es-warmup-recupero')||{}).value||45);
    var _fWuPre=+(+(document.getElementById('es-warmup-pre-rest')||{}).value||90);
    var _fWuSeries=[];
    if(_fWu){for(var _fwi=0;_fwi<_fWuCount;_fwi++)_fWuSeries.push({peso:'',rep:'',completata:false});}
    // Dropset
    var _fDsCb=document.getElementById('es-dropset');var _fDs=!!(_fDsCb&&_fDsCb.checked);
    var _fDsConf=[];
    if(_fDs){
      var _fDsDiv=document.getElementById('es-dropset-config');
      if(_fDsDiv)_fDsDiv.querySelectorAll('.per-serie-row').forEach(function(row){
        var cb=row.querySelector('input[type=checkbox]');var sel=row.querySelector('select');
        _fDsConf.push({enabled:cb&&cb.checked,count:sel?+sel.value||2:2});
      });
      if(!_fDsConf.length)for(var _fdi=0;_fdi<_fSerie;_fdi++)_fDsConf.push({enabled:true,count:2});
    }
    // Costruisci serie
    var _fSeries=[];
    for(var _fi=0;_fi<_fSerie;_fi++){
      var _fDsCfgI=_fDs&&_fDsConf[_fi];
      var _fDrops=_fDsCfgI&&_fDsCfgI.enabled?Array.from({length:_fDsCfgI.count||2},function(){return {peso:'',rep:'',completata:false};}):[]; 
      _fSeries.push({rep:'',peso:'',completata:false,warmup:false,drops:_fDrops});
    }
    // gia' fatto in passato (stesso nome e presa): "Ultima volta", numeri in grigio e record come per gli esercizi della
    // scheda; nello storico di questo programma prende anche il suo codice (record e grafici restano uniti)
    var _fU=_ultimaDi('',_fNome,_fPresa,{serie:_fSerie,rep:_fRep,repMode:_fRepMode}),_fLp=_fU.lastPerf,_fId=(_fU.histP[0]&&_fU.histP[0].ex.esercizioId)||uid();
    var _fNewEx={
      esercizioId:_fId,nome:_fNome,presa:_fPresa,recupero:_fRec,obiettivo:_fOb,nota:_fNota,corpoLibero:_fCl,passo:_fPasso,
      supersetGroup:_fSsGroup,contrPeak:_fCp,contrPeakSec:_fCpSec,contrPeakConfig:_fCpConf,
      contrSerie:'all',lastContrPeak:!!(_fU.lastEs&&_fU.lastEs.contrPeak),lastContrPeakSec:(_fU.lastEs&&_fU.lastEs.contrPeakSec)||0,
      warmupEnabled:_fWu,warmupCount:_fWuCount,warmupRep:_fWuRep,warmupRecupero:_fWuRec,warmupPreRest:_fWuPre,
      warmupSerie:_fWuSeries,lastWarmupSerie:_fU.lastWu,
      dropset:_fDs,dropsetConfig:_fDsConf,dropsetCount:_fDs&&_fDsConf.length?(_fDsConf[0].count||2):2,
      target:{serie:_fSerie,rep:_fRep,repMode:_fRepMode},serie:_fSeries,
      lastSerie:_fLp?_fLp.serie:[],lastData:_fLp?_fLp.data:'',lastPesi:_fU.lastPesi,lastSchema:_fU.schemaDiverso,
      lastProg:_fU.hist===_fU.altri&&_fLp?_progDi(_fLp.schedaId):'',
      // "Obiettivo/Minimo raggiunto" come per gli esercizi della scheda (stesso schema, storico di questo programma)
      canIncrease:_fU.hist===_fU.histP&&!_fU.schemaDiverso?_canIncrease({serie:_fSerie,rep:_fRep,repMode:_fRepMode},_fLp):'',
      recordKg:Math.max(esRecordKg(_fU.histP),(S.pr&&S.pr[_fId]&&+S.pr[_fId].peso)||0)
    };
    _sess.esercizi.push(_fNewEx);
    if(_unoAllaVolta())_apriSolo(_sess.esercizi.length-1);   // un esercizio aperto alla volta: si apre quello nuovo
    // Aggiungi a esDb se non presente
    if(!S.esDb)S.esDb=[];
    var _fNorm=_fNome.toLowerCase().trim();
    if(!S.esDb.some(function(n){return n.toLowerCase()===_fNorm;}))S.esDb.push(_fNome.trim());
    // "Tieni nella scheda": la scelta di partenza della sua voce nel riepilogo finale (li' si puo' ancora cambiare);
    // la scheda cambia solo salvando l'allenamento con la voce accesa
    var _fPlanCb=document.getElementById('es-save-to-plan');
    _fNewEx.agg={tieni:!!(_fPlanCb&&_fPlanCb.checked),nota:_fNota,warmupRep:_fWuRep};
    quickSaveSession();
    var _fPlanWrap=document.getElementById('es-save-plan-wrap');if(_fPlanWrap)_fPlanWrap.style.display='none';
    var _fSessEiEl=document.getElementById('es-sess-ei');if(_fSessEiEl)_fSessEiEl.value='';
    _submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}
    closeMo();
    renderSessionPage();
    var sc=document.getElementById('pg-session');if(sc)setTimeout(function(){sc.scrollTop=sc.scrollHeight;},80);
    ping(_fNome+' aggiunto');
    return;
  }
  if(_sessEiVal>=0&&_sess&&_sess.esercizi[_sessEiVal]){
    var _sEi=_sessEiVal;
    var _sNEl=document.getElementById('es-nome');var _sNome=(_sNEl&&_sNEl.value.trim())||'';
    if(!_sNome){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Inserisci il nome','err');}
    var _sSerie=_esSerieOk();
    // Meno serie: si tolgono prima quelle ancora da fare (dalla fine); se servirebbe togliere serie gia' fatte,
    // prima si chiede, dicendo esattamente quali
    var _sCur=_sess.esercizi[_sEi],_lav=[],_togli=[];
    _sCur.serie.forEach(function(x,i){if(!x.warmup)_lav.push(i);});
    if(_sSerie<_lav.length){
      var _da=_lav.length-_sSerie,_k;
      for(_k=_lav.length-1;_k>=0&&_togli.length<_da;_k--)if(!_sCur.serie[_lav[_k]].completata)_togli.push(_lav[_k]);
      for(_k=_lav.length-1;_k>=0&&_togli.length<_da;_k--)if(_togli.indexOf(_lav[_k])<0)_togli.push(_lav[_k]);
    }
    var _fatte=_togli.filter(function(i){return _sCur.serie[i].completata;});
    if(_fatte.length&&!_togliFatteOk){
      _submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}
      var _desc=_fatte.sort(function(a,b){return a-b;}).map(function(i){var x=_sCur.serie[i];
        return (_lav.indexOf(i)+1)+' ('+(+x.peso>0?fmtKg(x.peso)+' kg':'0 kg')+' \u00D7 '+(x.rep||0)+')';});
      askChoice(_fatte.length===1?'Togliere una serie gi\u00e0 fatta?':'Togliere '+_fatte.length+' serie gi\u00e0 fatte?',
        'Passando a '+_sSerie+' serie '+(_fatte.length===1?'si perde la serie '+_desc[0]:'si perdono le serie '+_desc.slice(0,-1).join(', ')+' e '+_desc[_desc.length-1])+'.',[
        // chiudendo l'avviso il foglio dimentica che l'esercizio e' dell'allenamento: si rimette prima di salvare
        {label:'Togli',kind:'destructive',fn:function(){document.getElementById('es-sess-ei').value=String(_sEi);_togliFatteOk=true;saveEsercizio();}},
        {label:'Annulla',kind:'cancel',fn:function(){document.getElementById('es-sess-ei').value=String(_sEi);
          var w=document.getElementById('es-save-plan-wrap');if(w)w.style.display='';openMo('mo-esercizio');}}]);
      return;
    }
    _togliFatteOk=false;
    var _sRec=_recLeggi();
    var _sPresaEl=document.getElementById('es-presa');var _sPresa=(_sPresaEl&&_sPresaEl.value.trim())||'';
    var _sObEl=document.getElementById('es-obiettivo');var _sOb=_numVal((_sObEl&&_sObEl.value)||'')||0;
    var _sCl=_esCorpo(),_sPasso=_esPasso();
    var _sNoEl=document.getElementById('es-note');var _sNota=(_sNoEl&&_sNoEl.value.trim())||'';
    var _sRepModeEl=document.getElementById('es-rep-mode');var _sRepMode=(_sRepModeEl&&_sRepModeEl.value)||'uniform';
    var _sRep=_repLeggi();
    // Superset in sessione (per indice)
    var _sSsSel=document.getElementById('es-superset');
    var _sSsPartnerIdx=(_sSsSel&&_sSsSel.value!=='')?parseInt(_sSsSel.value):-1;
    var _sSsGroup='',_sVecchioGr=_sess.esercizi[_sEi].supersetGroup||'';
    if(_sSsPartnerIdx>=0&&_sess.esercizi[_sSsPartnerIdx]&&_sSsPartnerIdx!==_sEi){
      var _sPart=_sess.esercizi[_sSsPartnerIdx];
      // stesso gruppo se erano gia' insieme, altrimenti un gruppo nuovo (mai uno gia' usato da altri esercizi)
      _sSsGroup=(_sVecchioGr&&_sPart.supersetGroup===_sVecchioGr)?_sVecchioGr:'ss_'+uid();
      _sPart.supersetGroup=_sSsGroup;
    }
    // il vecchio compagno, se non e' piu' in superset con questo esercizio, resta da solo (niente gruppo di uno)
    if(_sVecchioGr&&_sVecchioGr!==_sSsGroup)_sess.esercizi.forEach(function(x,i){if(i!==_sEi&&x.supersetGroup===_sVecchioGr)x.supersetGroup='';});
    // Contrazione di picco
    var _sCpCb=document.getElementById('es-contr-peak');var _sCp=!!(_sCpCb&&_sCpCb.checked);
    var _sCpConf=[];var _sCpSec=2;
    if(_sCp){
      var _sCpDiv=document.getElementById('es-contr-per-serie');
      if(_sCpDiv)_sCpDiv.querySelectorAll('.per-serie-row').forEach(function(row){
        var cb=row.querySelector('input[type=checkbox]');var inp=row.querySelector('input[type=number]');
        _sCpConf.push({enabled:cb?cb.checked:true,secs:parseFloat(inp&&inp.value)||2});
      });
      if(!_sCpConf.length)for(var _sci=0;_sci<_sSerie;_sci++)_sCpConf.push({enabled:true,secs:2});
      var _sCpFirst=_sCpConf.find(function(c){return c.enabled;})||_sCpConf[0];
      _sCpSec=(_sCpFirst&&_sCpFirst.secs)||2;
    }
    // Riscaldamento
    var _sWuCb=document.getElementById('es-warmup');var _sWu=!!(_sWuCb&&_sWuCb.checked);
    var _sWuCount=parseInt((document.getElementById('es-warmup-count')||{}).value)||2;
    var _sWuRep=((document.getElementById('es-warmup-rep')||{}).value||'').trim()||'10';
    var _sWuRec=+((document.getElementById('es-warmup-recupero')||{}).value)||45;
    var _sWuPre=+((document.getElementById('es-warmup-pre-rest')||{}).value)||90;
    // Dropset
    var _sDsCb=document.getElementById('es-dropset');var _sDs=!!(_sDsCb&&_sDsCb.checked);
    var _sDsConf=[];
    if(_sDs){
      var _sDsDiv=document.getElementById('es-dropset-config');
      if(_sDsDiv)_sDsDiv.querySelectorAll('.per-serie-row').forEach(function(row){
        var cb=row.querySelector('input[type=checkbox]');var sel=row.querySelector('select');
        _sDsConf.push({enabled:cb?cb.checked:true,count:sel?+sel.value||2:2});
      });
      if(!_sDsConf.length)for(var _sdi=0;_sdi<_sSerie;_sdi++)_sDsConf.push({enabled:true,count:2});
    }
    // Aggiorna esercizio in sessione
    var _sEs=_sess.esercizi[_sEi];
    var _sNomePrima=_sEs.nome,_sPresaPrima=_sEs.presa||'';
    _sEs.nome=_sNome;_sEs.recupero=_sRec;_sEs.presa=_sPresa;_sEs.obiettivo=_sOb;_sEs.nota=_sNota;_sEs.corpoLibero=_sCl;_sEs.passo=_sPasso;
    _sEs.supersetGroup=_sSsGroup;_sEs.mat=true;   // toccato con la matita: nel riepilogo si chiede cosa tenere (_aggModifiche)
    _sEs.contrPeak=_sCp;_sEs.contrPeakSec=_sCpSec;_sEs.contrPeakConfig=_sCpConf;
    _sEs.warmupEnabled=_sWu;_sEs.warmupCount=_sWuCount;_sEs.warmupRep=_sWuRep;
    _sEs.warmupRecupero=_sWuRec;_sEs.warmupPreRest=_sWuPre;
    delete _sEs.warmup;delete _sEs.warmupConfig;
    var _sWuArr=_sEs.warmupSerie||[];
    if(_sWu){
      _sWuArr=_sWuArr.slice(0,_sWuCount);
      while(_sWuArr.length<_sWuCount)_sWuArr.push({peso:'',rep:'',completata:false});
    } else {
      _sWuArr=_sWuArr.filter(function(w){return w.completata;}); // conserva solo quelli gia' fatti
    }
    _sEs.warmupSerie=_sWuArr;
    _sEs.dropset=_sDs;_sEs.dropsetConfig=_sDsConf;
    _sEs.dropsetCount=_sDs&&_sDsConf.length?(_sDsConf[0].count||2):2;
    var _sSchemaPrima=_schemaKey(_sEs.target);
    _sEs.target={serie:_sSerie,rep:_sRep,repMode:_sRepMode};
    if(_schemaKey(_sEs.target)!==_sSchemaPrima)_ultimaRifai(_sEs);   // ultima volta con lo stesso schema (v63)
    // Adatta serie array se cambia il numero
    if(_sSerie>_lav.length){
      for(var _si=_lav.length;_si<_sSerie;_si++)_sEs.serie.push({rep:'',peso:'',completata:false,warmup:false,drops:[]});
    } else if(_togli.length){
      _togli.sort(function(a,b){return b-a;}).forEach(function(i){_sEs.serie.splice(i,1);});
    }
    // Applica i drop alle serie non ancora completate
    _sEs.serie.forEach(function(ser,i){
      if(ser.completata)return;
      var cfg=_sDs&&_sDsConf[i];
      var n=(cfg&&cfg.enabled)?(cfg.count||2):0;
      var cur=ser.drops||[];
      cur=cur.slice(0,n);
      while(cur.length<n)cur.push({peso:'',rep:'',completata:false});
      ser.drops=cur;
    });
    // Esercizio aggiunto in questo allenamento: "Tieni nella scheda" cambia solo la scelta del riepilogo finale.
    // Della scheda: "Salva anche nella scheda" acceso scrive subito la modifica nella scheda.
    var _sPlanCb=document.getElementById('es-save-to-plan');
    if(_sEs.agg){_sEs.agg.tieni=!!(_sPlanCb&&_sPlanCb.checked);_sEs.agg.nota=_sNota;_sEs.agg.warmupRep=_sWuRep;}
    else if(_sPlanCb&&_sPlanCb.checked){
      var _sGiorno=giornoById(_sess.schedaId);
      if(_sGiorno){
        var _sExIdx=_sGiorno.esercizi.findIndex(function(x){return x.id===_sEs.esercizioId;});
        if(_sExIdx<0)_sExIdx=_sGiorno.esercizi.findIndex(function(x){return !x.tipo&&esKey(x.nome,x.presa||'')===esKey(_sNomePrima,_sPresaPrima);});
        if(_sExIdx>=0){
          var _ex=_sGiorno.esercizi[_sExIdx];
          _ex.nome=_sNome;
          // superset anche nella scheda: compagno ritrovato per codice; senza compagno il gruppo si scioglie
          var _pPart=_sSsGroup?_esInScheda(_sGiorno,_sess.esercizi[_sSsPartnerIdx]):null;
          var _pVecchio=_ex.supersetGroup||'',_pGr=_pPart&&_pPart!==_ex?[_ex.id,_pPart.id].sort().join('_ss_'):'';
          _ex.supersetGroup=_pGr;if(_pPart&&_pGr)_pPart.supersetGroup=_pGr;
          if(_pVecchio&&_pVecchio!==_pGr)_sGiorno.esercizi.forEach(function(x){if(x!==_ex&&x.supersetGroup===_pVecchio)x.supersetGroup='';});
          _ex.serie=_sSerie;_ex.rep=_sRep;_ex.repMode=_sRepMode;_ex.recupero=_sRec;_ex.presa=_sPresa;_ex.note=_sNota;_ex.obiettivo=_sOb;_ex.corpoLibero=_sCl;_ex.passo=_sPasso;
          _ex.contrPeak=_sCp;_ex.contrPeakSec=_sCpSec;_ex.contrPeakConfig=_sCpConf;
          _ex.warmupEnabled=_sWu;_ex.warmupCount=_sWuCount;_ex.warmupRep=_sWuRep;_ex.warmupRecupero=_sWuRec;_ex.warmupPreRest=_sWuPre;
          _ex.dropset=_sDs;_ex.dropsetConfig=_sDsConf;
          delete _ex.warmup;delete _ex.warmupConfig;
        }
        salvaSicuro();
      }
    }
    quickSaveSession();
    // Pulizia modale
    var _sPlanWrap=document.getElementById('es-save-plan-wrap');if(_sPlanWrap)_sPlanWrap.style.display='none';
    var _sSessEiEl2=document.getElementById('es-sess-ei');if(_sSessEiEl2)_sSessEiEl2.value='';
    _submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}
    closeMo();
    renderSessionPage();
    ping('Esercizio salvato');
    return;
  }
  // ── MODALITÀ NORMALE (scheda) ──
  const nEl=document.getElementById('es-nome');
  const nome=(nEl&&nEl.value.trim())||'';
  if(!nome){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Inserisci il nome dell’esercizio','err');}
  const gidEl=document.getElementById('es-giorno-id');
  const gId=(gidEl&&gidEl.value)||'';
  const g=giornoById(gId);if(!g)return ping('Giorno non trovato: chiudi e riapri il foglio','err');
  const idEl=document.getElementById('es-id');
  const id=(idEl&&idEl.value)||uid();
  const sEl=document.getElementById('es-serie');
  const noEl=document.getElementById('es-note');
  var _ssSaveEl=document.getElementById('es-superset');
  var _ssPartnerId=(_ssSaveEl&&_ssSaveEl.value)||'';
  var _ssGroup=_ssPartnerId?[id,_ssPartnerId].sort().join('_ss_'):'';
  const recVal=_recLeggi();
  var _obEl=document.getElementById('es-obiettivo');
  var _obVal=_numVal(_obEl&&_obEl.value)||0;
  var _cpSave=document.getElementById('es-contr-peak');
  var _repModeEl2=document.getElementById('es-rep-mode');
  var _repModeVal=(_repModeEl2&&_repModeEl2.value)||'uniform';
  var _repFinal=_repLeggi();
  var _contrPeakConfig=[];
  var _contrPerDiv=document.getElementById('es-contr-per-serie');
  if(_cpSave&&_cpSave.checked&&_contrPerDiv){
    _contrPerDiv.querySelectorAll('.per-serie-row').forEach(function(row){
      var cb=row.querySelector('input[type=checkbox]');
      var inp=row.querySelector('input[type=number]');
      _contrPeakConfig.push({enabled:cb?cb.checked:true,secs:inp?+inp.value||2:2});
    });
    if(!_contrPeakConfig.length){
      var _nSdef=parseInt((sEl||{}).value)||4;
      for(var _di=0;_di<_nSdef;_di++)_contrPeakConfig.push({enabled:true,secs:2});
    }
  }
  var _presaSaveEl=document.getElementById('es-presa');
  var _presaVal=(_presaSaveEl&&_presaSaveEl.value.trim())||'';
  var _wuSaveEl=document.getElementById('es-warmup');
  var _wuOnSave=!!(_wuSaveEl&&_wuSaveEl.checked);
  var _wuCountEl=document.getElementById('es-warmup-count');
  var _wuRepEl=document.getElementById('es-warmup-rep');
  var _wuRecEl=document.getElementById('es-warmup-recupero');
  var _wuPreEl=document.getElementById('es-warmup-pre-rest');
  var _dsSaveEl=document.getElementById('es-dropset');
  var _dsOn=!!(_dsSaveEl&&_dsSaveEl.checked);
  var _dropsetConfig=[];
  var _dsConfigDiv=document.getElementById('es-dropset-config');
  if(_dsOn&&_dsConfigDiv){
    _dsConfigDiv.querySelectorAll('.per-serie-row').forEach(function(row){
      var cb=row.querySelector('input[type=checkbox]');
      var sel=row.querySelector('select');
      _dropsetConfig.push({enabled:cb?cb.checked:true,count:sel?+sel.value||2:2});
    });
    if(!_dropsetConfig.length){
      var _nSds=parseInt((sEl||{}).value)||4;
      for(var _dj=0;_dj<_nSds;_dj++)_dropsetConfig.push({enabled:true,count:2});
    }
  }
  const obj={id:id,nome:nome,presa:_presaVal,serie:_esSerieOk(),rep:_repFinal,repMode:_repModeVal,corpoLibero:_esCorpo(),passo:_esPasso(),
    note:(noEl&&noEl.value.trim())||'',recupero:recVal,supersetGroup:_ssGroup,obiettivo:_obVal,
    contrPeak:!!(_cpSave&&_cpSave.checked),contrPeakConfig:_contrPeakConfig,
    contrPeakSec:(function(){var _f=_contrPeakConfig.find(function(c){return c.enabled;})||_contrPeakConfig[0];return (_f&&_f.secs)||2;})(),
    dropset:_dsOn,dropsetConfig:_dropsetConfig,
    warmupEnabled:_wuOnSave,warmupCount:+((_wuCountEl&&_wuCountEl.value)||2),
    warmupRep:(_wuRepEl&&_wuRepEl.value.trim())||'10',
    warmupRecupero:+((_wuRecEl&&_wuRecEl.value)||45),
    warmupPreRest:+((_wuPreEl&&_wuPreEl.value)||90)};
  const idx=g.esercizi.findIndex(function(e){return e.id===id;});
  if(_presaVal){
    if(!S.presaDb)S.presaDb=[];
    var _pNorm=_presaVal.toLowerCase();
    if(!S.presaDb.some(function(p){return p.toLowerCase()===_pNorm;}))S.presaDb.push(_presaVal);
  }
  var _oldEsNome=idx>=0?(g.esercizi[idx].nome||''):'';
  var _oldPresa=idx>=0?(g.esercizi[idx].presa||''):'';
  var _oldKey=esKey(_oldEsNome,_oldPresa);
  var _newKey=esKey(nome,_presaVal);
  // Allenamenti di QUESTO esercizio: stesso codice (o, per i dati vecchi senza codice, stesso nome e presa).
  // Mai quelli di un altro esercizio con lo stesso nome (es. in un altro programma).
  function _suoi(e){return e.esercizioId?e.esercizioId===id:esKey(e.nome,e.presa||'')===_oldKey;}
  function _contaSuoi(){var n=0;S.sessioni.forEach(function(sess){(sess.esercizi||[]).forEach(function(e){if(!e.tipo&&_suoi(e))n++;});});return n;}
  // Correzione: gli allenamenti passati prendono il nome e la presa nuovi
  function _doMerge(){
    var _mergedCount=0;
    S.sessioni.forEach(function(sess){
      if(sess.esercizi)sess.esercizi.forEach(function(e){
        if(!e.tipo&&_suoi(e)){e.nome=nome;e.presa=_presaVal;e.esercizioId=id;_mergedCount++;}
      });
    });
    const _dbIdx=S.esDb?S.esDb.findIndex(function(n){return n.toLowerCase()===_oldEsNome.trim().toLowerCase();}):-1;
    if(_dbIdx>=0)S.esDb[_dbIdx]=nome;
    else if(!S.esDb.some(function(n){return n.toLowerCase()===nome.trim().toLowerCase();}))S.esDb.push(nome.trim());
    if(_mergedCount>0)ping('Storico aggiornato: '+_mergedCount+(_mergedCount===1?' voce':' voci'));
  }
  function _finalizeSave(){
    // posizione cercata ora: l'unione puo' aver tolto un esercizio piu' in alto nello stesso giorno
    var i=g.esercizi.findIndex(function(e){return e.id===obj.id||e.id===id;});
    if(i>=0)g.esercizi[i]=obj;else g.esercizi.push(obj);
    g.esercizi.forEach(function(x){
      if(x===obj)return;
      if(x.id===_ssPartnerId){x.supersetGroup=_ssGroup;}
      else if(!_ssPartnerId&&x.supersetGroup&&x.supersetGroup===obj.supersetGroup){x.supersetGroup='';}
    });
    // superset rimasto con un solo esercizio (il compagno e' stato unito o tolto): non e' piu' un superset
    g.esercizi.forEach(function(x){if(x.supersetGroup&&!g.esercizi.some(function(y){return y!==x&&y.supersetGroup===x.supersetGroup;}))x.supersetGroup='';});
    if(!S.esDb)S.esDb=[];
    var _nNorm=nome.trim().toLowerCase();
    if(!S.esDb.some(function(n){return n.toLowerCase()===_nNorm;}))S.esDb.push(nome.trim());
    if(!salvaSicuro())return;
    if(altro){   // il foglio resta aperto, vuoto, con il cursore sul nome (subito, cosi' la tastiera non si chiude)
      _sbloccaSalva(_sbtn);renderAll();openEsercizio(gId,'');
      document.querySelector('#mo-esercizio .mb2').scrollTop=0;document.getElementById('es-nome').focus();
      return ping('“'+esLabel(nome,_presaVal)+'” aggiunto');
    }
    _gioTorna();renderAll();ping('Esercizio salvato');
  }
  if(idx>=0&&_oldKey!==_newKey){
    var _conflictId=null;
    S.programmi.forEach(function(p){p.scheda.forEach(function(gg){gg.esercizi.forEach(function(x){
      if(x.id!==id&&!x.tipo&&esKey(x.nome,x.presa||'')===_newKey)_conflictId=x.id;   // solo esercizi con i pesi (non cardio o circuiti)
    });});});
    if(_conflictId){
      confirmDel('Unire gli esercizi?','\u201C'+esLabel(nome,_presaVal)+'\u201D esiste gi\u00e0. Vuoi unire anche i loro allenamenti?',function(){
        _doMerge();
        S.sessioni.forEach(function(sess){
          if(sess.esercizi)sess.esercizi.forEach(function(e){
            if(e.esercizioId===_conflictId){e.nome=nome;e.presa=_presaVal;e.esercizioId=id;}
          });
        });
        if(S.pr&&S.pr[_conflictId]){var a=S.pr[_conflictId],b=S.pr[id];if(!b||+a.peso>+b.peso)S.pr[id]=a;delete S.pr[_conflictId];}
        // nello stesso giorno il doppione sparisce (resta quello modificato); negli altri giorni resta, ora con lo stesso codice
        S.programmi.forEach(function(p){p.scheda.forEach(function(gg){
          if(gg===g)gg.esercizi=gg.esercizi.filter(function(x){return x.id!==_conflictId;});
          else gg.esercizi.forEach(function(x){if(x.id===_conflictId)x.id=id;});
        });});
        ping('Esercizi uniti');
        _finalizeSave();
      },'Unisci');
      return;
    }
    var _n=_contaSuoi();
    if(_n>0){
      // nome o presa cambiati: correzione (lo storico segue) o esercizio diverso da ora in poi (lo storico resta com'era)?
      askChoice('Anche gli allenamenti passati?','\u201C'+esLabel(_oldEsNome,_oldPresa)+'\u201D diventa \u201C'+esLabel(nome,_presaVal)+'\u201D. '+
        (_n===1?'L\u2019allenamento gi\u00e0 fatto cambia':'Gli '+_n+' allenamenti gi\u00e0 fatti cambiano')+' nome anche loro?',[
        {label:'S\u00ec, correggi anche quelli',kind:'',fn:function(){_doMerge();_finalizeSave();}},
        {label:'No, \u00e8 un esercizio nuovo',kind:'',fn:function(){obj.id=uid();_finalizeSave();}},
        {label:'Annulla',kind:'cancel',fn:function(){openMo('mo-esercizio');}}]);
      return;
    }
    _doMerge();
  }
  _finalizeSave();
}
function delEsercizio(esId){
  const gidEl=document.getElementById('es-giorno-id');
  const gId=(gidEl&&gidEl.value)||'';
  const g=giornoById(gId);if(!g)return ping('Giorno non trovato: chiudi e riapri il foglio','err');
  // Salva copia profonda + posizione originale
  var _esIdx=g.esercizi.findIndex(function(e){return e.id===esId;});
  if(_esIdx<0)return;
  var _esBackup=JSON.parse(JSON.stringify(g.esercizi[_esIdx]));
  var _gIdBackup=gId;
  // Elimina subito (senza conferma)
  g.esercizi.splice(_esIdx,1);
  if(!salvaSicuro())return;
  closeMo();renderAll();
  // Offri undo
  showUndo('Esercizio \u201C'+_esBackup.nome+'\u201D eliminato',function(){
    var _gr=giornoAnyById(_gIdBackup);   // anche se nel frattempo si e' scelto un altro programma
    if(_gr&&!_gr.esercizi.some(function(e){return e.id===_esBackup.id;})){
      _gr.esercizi.splice(Math.min(_esIdx,_gr.esercizi.length),0,_esBackup);
      if(salvaSicuro())renderAll();
    }
  });
}
// ── Sezione Avanzata toggle ──
function toggleEsAdv(){
  var sec=document.getElementById('es-adv-section');
  var arrow=document.getElementById('es-adv-arrow');
  var btn=document.getElementById('es-adv-toggle');
  if(!sec)return;
  var open=getComputedStyle(sec).display==='none';
  sec.style.display=open?'block':'none';
  if(arrow)arrow.textContent=open?'▲':'▼';
  if(btn)btn.classList.toggle('on',open);
}
// ── Autocomplete Presa ──
function filterPresaDb(inp){
  if(!inp)return;
  var q=(inp.value||'').trim().toLowerCase();
  var drop=document.getElementById('es-presa-drop');
  if(!drop)return;
  var db=S.presaDb||[];
  var matches=q?db.filter(function(p){return p.toLowerCase().includes(q);}):db;
  if(!matches.length){drop.style.display='none';return;}
  drop.innerHTML=matches.map(function(p){
    return '<div class="esdb-opt" onmousedown="pickPresa(\''+jsArg(p)+'\')">'+esc(p)+'</div>';
  }).join('');
  drop.style.display='block';
}
function hidePresaDrop(){
  var d=document.getElementById('es-presa-drop');if(d)d.style.display='none';
}
function pickPresa(val){
  var inp=document.getElementById('es-presa');
  if(inp)inp.value=val;
  hidePresaDrop();
}
function pickEsDb(nome,addToDb){
  var inp=document.getElementById('es-nome');
  if(inp)inp.value=nome;
  hideEsDbDrop();
  if(addToDb){
    if(!S.esDb)S.esDb=[];
    var norm=nome.trim().toLowerCase();
    if(!S.esDb.some(function(n){return n.toLowerCase()===norm;})){
      S.esDb.push(nome.trim());
      if(S.esDbHidden)S.esDbHidden=S.esDbHidden.filter(function(k){return k!==norm;});
      save();
    }
    ping(nome+' aggiunto all\u2019elenco','ok');
  }
}
// ══════════════════════════════════════════
// NUOVE FUNZIONI — Reps per serie + Contrazione per serie
// ══════════════════════════════════════════

function toggleRepMode(toggle){
  document.getElementById('es-rep-mode').value=toggle.checked?'uniform':'per_serie';
  _repVis();
  if(!toggle.checked)renderRepInputs();
}
// Una riga per serie (minimo e massimo con l'intervallo); una riga nuova parte dalle ripetizioni scritte sopra, se ci sono
function renderRepInputs(){
  var wrap=document.getElementById('es-rep-per-serie-wrap');
  if(document.getElementById('es-rep-mode').value!=='per_serie'||_esSenzaSerie(wrap))return;
  var prima={},v=function(id){return document.getElementById(id).value;};
  wrap.querySelectorAll('input[data-si]').forEach(function(a){prima[a.dataset.si]=[a.value,_repSx(a).value];});
  var h='',campo='type="text" class="fi" data-num inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="3"';
  for(var i=0;i<_esSerieRighe();i++){
    var p=prima[i]||[v('es-rep'),v('es-rep-max')];
    h+='<div class="rep-riga"><span class="rep-l">Serie '+(i+1)+'</span><div class="rep-campi"><input '+campo+' data-si="'+i+'" value="'+esc(p[0])+'"/>'+
      '<span class="rep-a" aria-hidden="true">\u2013</span><input '+campo+' data-sx="'+i+'" value="'+esc(p[1])+'" placeholder="Max" aria-label="Serie '+(i+1)+', massimo"/></div></div>';
  }
  wrap.innerHTML=h;_repVis();
}
function toggleWarmupUI(cb){
  var on=cb&&cb.checked;
  var cfg=document.getElementById('es-warmup-config');
  if(cfg)cfg.style.display=on?'flex':'none';
}
function toggleDropsetUI(cb){
  var on=cb&&cb.checked;
  var cfg=document.getElementById('es-dropset-config');
  if(cfg)cfg.style.display=on?'flex':'none';
  if(on)renderDropsetPerSerie();
}
function renderDropsetPerSerie(){
  var container=document.getElementById('es-dropset-config');
  if(!container||_esSenzaSerie(container))return;
  var nSerie=_esSerieRighe();
  var existing=[];
  container.querySelectorAll('.per-serie-row').forEach(function(row,i){
    var cb=row.querySelector('input[type=checkbox]');
    var sel=row.querySelector('select');
    existing[i]={enabled:cb?cb.checked:true,count:sel?+sel.value||2:2};
  });
  var html='';
  for(var i=0;i<nSerie;i++){
    var cfg=existing[i]||{enabled:true,count:2};
    html+='<div class="per-serie-row" data-si="'+i+'">';
    html+='<span class="per-serie-num">S'+(i+1)+'</span>';
    html+='<label class="per-serie-toggle">';
    html+='<input type="checkbox"'+(cfg.enabled?' checked':'')+'>'+
      '<span class="per-serie-track"></span><span class="per-serie-thumb"></span>';
    html+='</label>';
    html+='<select style="background:rgba(255,255,255,.06);border:1px solid var(--bd2);border-radius:9px;color:var(--tx);font-size:calc(.82rem*var(--ts));padding:5px 8px;outline:none;">';
    for(var d=1;d<=5;d++) html+='<option value="'+d+'"'+(d===cfg.count?' selected':'')+'>'+d+' drop</option>';
    html+='</select>';
    html+='</div>';
  }
  container.innerHTML=html;
}
function togglePeakUI(cb){
  var on=cb&&cb.checked;
  var perDiv=document.getElementById('es-contr-per-serie');
  if(perDiv)perDiv.style.display=on?'flex':'none';
  if(on)renderContrPerSerie();
}
function renderContrPerSerie(){
  var container=document.getElementById('es-contr-per-serie');
  if(!container||_esSenzaSerie(container))return;
  var nSerie=_esSerieRighe();
  var existing=[];
  container.querySelectorAll('.per-serie-row').forEach(function(row,i){
    var cb=row.querySelector('input[type=checkbox]');
    var inp=row.querySelector('input[type=number]');
    existing[i]={enabled:cb?cb.checked:true,secs:inp?+inp.value||2:2};
  });
  var html='';
  for(var i=0;i<nSerie;i++){
    var cfg=existing[i]||{enabled:true,secs:2};
    html+='<div class="per-serie-row" data-si="'+i+'">';
    html+='<span class="per-serie-num">S'+(i+1)+'</span>';
    html+='<label class="per-serie-toggle">';
    html+='<input type="checkbox"'+(cfg.enabled?' checked':'')+'>'+
      '<span class="per-serie-track"></span><span class="per-serie-thumb"></span>';
    html+='</label>';
    html+='<input type="number" min="1" max="30" step="1" value="'+esc(cfg.secs)+'" '+
      'class="ps-num" inputmode="numeric" aria-label="Secondi"/>';
    html+='<span style="font-size:calc(.65rem*var(--ts));color:var(--mu2)">s</span>';
    html+='</div>';
  }
  container.innerHTML=html;
}
function onSerieChange(){
  var modeEl=document.getElementById('es-rep-mode');
  if(modeEl&&modeEl.value==='per_serie')renderRepInputs();
  var cpCb=document.getElementById('es-contr-peak');
  if(cpCb&&cpCb.checked)renderContrPerSerie();
  var dsCb=document.getElementById('es-dropset');
  if(dsCb&&dsCb.checked)renderDropsetPerSerie();
}
