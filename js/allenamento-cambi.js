// GymBoard — Allenamento in corso: esercizi, cardio e stretching aggiunti o tolti, matita dell'esercizio
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══ AGGIUNGI ESERCIZIO AL VOLO ══
// "Aggiungi esercizio" in fondo all'allenamento: come nella Scheda, un esercizio con i pesi, un cardio o uno stretching
// (il circuito no: si prepara nella Scheda). Quello che si aggiunge vale per questo allenamento; "Tieni nella scheda"
// (agg.tieni) e' la scelta di partenza della sua voce in "Da tenere nella scheda", nel riepilogo finale.
function aggiungiInSess(){
  if(!_sess)return;
  askChoice('Aggiungi all\u2019allenamento','',[
    {label:'Esercizio',kind:'',fn:function(){openFlyExercise();}},
    {label:'Cardio',kind:'',fn:function(){_flyAltro('cd');}},
    {label:'Stretching',kind:'',fn:function(){_flyAltro('st');}},
    {label:'Annulla',kind:'cancel',fn:null}]);
}
// Cardio o stretching: lo stesso foglio della Scheda, con "Tieni nella scheda" (spento) al posto di Elimina
function _flyAltro(t){
  if(!_sess)return;
  var gId=_sess.schedaId||'';
  if(t==='cd')openCardio(gId,'');else openStretch(gId,'');
  // titolo come nella Scheda ("Nuovo cardio", "Nuovo stretching"): "Aggiungi stretching" a 320 px non ci sta
  document.getElementById(t+'-sess').value='1';
  document.getElementById(t+'-tieni').checked=false;
  document.getElementById(t+'-tieni-wrap').hidden=false;
  _moSegna(t==='cd'?'mo-cardio':'mo-stretch');
}
// Salva del foglio cardio o stretching aperto da _flyAltro: obj e' quello che andrebbe nella scheda (si tiene per il
// riepilogo finale); in allenamento diventa come quelli della scheda
function _flySalva(t,obj){
  if(!_sess)return;
  var e=t==='cd'?_cardioSess(obj):_stretchSess(obj),cb=document.getElementById(t+'-tieni');
  e.agg={tieni:!!(cb&&cb.checked),piano:obj};
  _sess.esercizi.push(e);
  if(_imp('esChiudibili')!==false){e.chiuso=false;if(_unoAllaVolta())_apriSolo(_sess.esercizi.length-1);}
  quickSaveSession();
  closeMo();renderSessionPage();
  var sc=document.getElementById('pg-session');if(sc)setTimeout(function(){sc.scrollTop=sc.scrollHeight;},80);
  ping(e.nome+' aggiunto');
}
// Indici degli esercizi cambiati (tolto o rimesso): timer di recupero, schermo intero e conto alla rovescia li seguono.
// ord[nuovo] = vecchio indice (-1 = esercizio rimesso)
function _sessRimappa(ord){
  var nt={};ord.forEach(function(o,n){if(o>=0&&_exTimers[o])nt[n]=_exTimers[o];});_exTimers=nt;
  if(_activeExTimerKey!==null){var na=ord.indexOf(_activeExTimerKey);_activeExTimerKey=na<0?null:na;}
  if(_fsMode==='ex'&&_fsEi>=0){var nf=ord.indexOf(_fsEi);_fsEi=nf<0?-1:nf;}
  if(_tempo){var ntp=ord.indexOf(_tempo.ei);if(ntp<0)_tempoVia();else _tempo.ei=ntp;}
}
// "Togli dall'allenamento" (v65: di ogni esercizio, anche della scheda). Gli esercizi con i pesi lo hanno nel foglio della
// matita; cardio, stretching e circuiti (interi) in fondo alla loro scheda
function _togliHTML(ei){return '<button class="btn-tx-del" type="button" data-a="togli-es" data-ei="'+ei+'">Togli dall\u2019allenamento</button>';}
// Vale per questo allenamento: la scheda non cambia, ma nel riepilogo finale si chiede se toglierlo anche li' (_sess.tolti,
// voce "tolto" di _aggiunte). Con qualcosa gia' segnato si chiede prima; poi "Annulla" lo rimette dov'era.
function togliEs(ei){
  var sess=_sess,e=sess&&sess.esercizi[ei];if(!e)return;
  var r=e.circuito?_circRange(ei):null,via=r?sess.esercizi.slice(r.a,r.b):[e],nv=via.length,nome=r?r.c.nome||'Circuito':e.nome;
  var segnate=function(l){return (l||[]).some(function(x){return x.completata;});};
  var fatto=via.some(function(x){return isCardio(x)?!!x.completata:isStretch(x)?_stFatto(x):segnate(x.serie)||segnate(x.warmupSerie);});
  var ridisegna=function(){var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;quickSaveSession();renderSessionPage();if(sc)sc.scrollTop=sy;};
  var togli=function(){
    var L=sess.esercizi,i=_sess===sess?L.indexOf(via[0]):-1;if(i<0)return;
    if(_activeExTimerKey!==null&&via.indexOf(L[_activeExTimerKey])>=0)_fermaTimer();
    var gr=e.supersetGroup||'',soci=gr?L.filter(function(x){return x!==e&&x.supersetGroup===gr;}):[];
    L.splice(i,nv);
    _sessRimappa(L.map(function(_,n){return n<i?n:n+nv;}));
    if(soci.length===1)soci[0].supersetGroup='';   // il compagno rimasto da solo non e' piu' in superset
    if(via.indexOf(_esUltimo)>=0)_esUltimo=null;
    var tolto=e.agg?null:{id:r?r.c.id:e.esercizioId,nome:nome,tipo:r?'circuito':e.tipo||''};
    if(tolto){if(!sess.tolti)sess.tolti=[];sess.tolti.push(tolto);}
    if(!via[0].chiuso)_apriProssimo(i-1);   // era quello aperto: si apre il prossimo, come dopo uno finito
    closeMo();ridisegna();
    showUndo('\u201C'+nome+'\u201D tolto dall\u2019allenamento',function(){
      if(_sess!==sess||L.indexOf(e)>=0)return false;
      var j=Math.min(i,L.length);
      L.splice.apply(L,[j,0].concat(via));
      _sessRimappa(L.map(function(_,n){return n<j?n:n<j+nv?-1:n-nv;}));
      if(tolto)sess.tolti.splice(sess.tolti.indexOf(tolto),1);
      if(soci.length===1&&L.indexOf(soci[0])>=0&&!soci[0].supersetGroup)soci[0].supersetGroup=gr;
      else if(soci.length!==1&&!soci.some(function(x){return L.indexOf(x)>=0&&x.supersetGroup===gr;}))e.supersetGroup='';
      if(_unoAllaVolta()&&!via[0].chiuso)_apriSolo(j);
      ridisegna();
    });
  };
  if(fatto)confirmDel('Togliere \u201C'+nome+'\u201D?','Quello che hai gi\u00e0 segnato in questo '+(r?'circuito':'esercizio')+' andr\u00e0 perso.',togli,'Togli');
  else togli();
}
// Riga "Tieni nella scheda" del foglio esercizio: per un esercizio aggiunto (si decide nel riepilogo finale) oppure
// "Salva anche nella scheda" per uno della scheda (la modifica si scrive subito)
function _esPianoRiga(p){   // {aggiunto, on}
  var t=document.getElementById('es-plan-t'),s=document.getElementById('es-plan-s'),cb=document.getElementById('es-save-to-plan');
  if(t)t.textContent=p.aggiunto?'Tieni nella scheda':'Salva anche nella scheda';
  if(s)s.textContent=p.aggiunto?'A fine allenamento puoi ancora cambiare idea':'Se lo lasci spento, te lo chiede a fine allenamento';
  if(cb){cb.checked=!!p.on;cb.setAttribute('aria-label',p.aggiunto?'Tieni nella scheda':'Salva anche nella scheda');}
  var w=document.getElementById('es-save-plan-wrap');if(w)w.style.display='';
}
// Compagni possibili per il superset: gli esercizi di questo allenamento, per posizione (cardio, stretching e circuiti no)
function _ssVoci(e){
  return _sess.esercizi.map(function(x,i){return {v:i,t:x.nome,on:!!(e&&e.supersetGroup)&&x.supersetGroup===e.supersetGroup,no:x===e||x.tipo||x.circuito};})
    .filter(function(o){return !o.no;});
}
function openFlyExercise(){
  if(!_sess)return;
  _esApri({titolo:'Aggiungi esercizio',es:{},gId:_sess.schedaId||'',ei:-2,superset:_ssVoci(),piano:{aggiunto:true}});
  setTimeout(function(){document.getElementById('es-nome').focus();},80);
}
// Matita di un esercizio in allenamento
function openSessEditEs(ei){
  var ae=document.activeElement;if(ae&&_isTyping(ae))ae.blur();   // un campo dell'allenamento con la tastiera aperta si lascia
  var e=_sess&&_sess.esercizi[ei];if(!e)return;
  _esApri({titolo:'Modifica esercizio',es:_esDaSess(e),gId:_sess.schedaId||'',ei:ei,superset:_ssVoci(e),avanzate:true,
    elimina:'Togli dall\u2019allenamento',   // la scheda non cambia: se toglierlo anche li' si chiede alla fine
    // aggiunto: "Tieni nella scheda" con la scelta fatta aggiungendolo; della scheda: "Salva anche nella scheda" (spento)
    piano:{aggiunto:!!e.agg,on:!!(e.agg&&e.agg.tieni)}});
}
// L'esercizio di questo allenamento con i campi della scheda: serie, riscaldamento e drop veri (anche quelli aggiunti)
function _esDaSess(e){
  var t=e.target||{},lav=(e.serie||[]).filter(function(s){return !s.warmup;}),wu=e.warmupSerie||[];
  return Object.assign({},e,{note:e.nota,serie:lav.length||t.serie,rep:t.rep,repMode:t.repMode,
    warmupEnabled:!!(e.warmupEnabled||wu.length),warmupCount:wu.length||e.warmupCount,warmupRep:e.warmupRep||(wu[0]&&wu[0].rep),
    dropsetConfig:lav.map(function(s,i){
      var n=(s.drops||[]).length;return (e.dropsetConfig&&e.dropsetConfig[i])||{enabled:!!n,count:n||e.dropsetCount||2};})});
}
