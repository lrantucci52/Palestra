// GymBoard — Scheda: il foglio di un giorno (nome, colore e i suoi esercizi), con Annulla e Salva
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// Un giorno si apre da solo in un foglio (v67): li' si vedono e si cambiano solo i suoi esercizi, poi Salva.
// Dentro, i fogli di esercizio, cardio, stretching e circuito entrano da destra (.mo-dentro, openMo) e closeMo torna al giorno.
// Ogni esercizio salvato si scrive subito nella memoria: se l'iPhone chiude l'app a meta' non si perde nulla. "Annulla" rimette
// tutti i dati com'erano all'apertura del giorno (anche lo storico, se si e' corretto un nome o unito due esercizi).
// _gio = giorno aperto: {id, nuovo, g0: il giorno all'apertura, prima: tutti i dati all'apertura (testo in memoria)}
var _gio=null;
function openGiorno(id){
  var g=id?giornoById(id):null;if(id&&!g)return;
  // prima=null (memoria vuota o illeggibile): Annulla rimette solo il giorno
  var prima=null;try{prima=localStorage.getItem(KEY);}catch(e){}
  _gio={id:id||uid(),nuovo:!id,g0:g?JSON.stringify(g):'',prima:prima};
  document.getElementById('giorno-mo-title').textContent=id?'Giorno':'Nuovo giorno';
  document.getElementById('g-nome').value=(g&&g.nome)||'';
  document.getElementById('g-desc').value=(g&&g.desc)||'';
  document.getElementById('g-id').value=id||'';
  var del=document.getElementById('g-del-btn');del.style.display=id?'':'none';del.dataset.id=id||'';
  var col=((g&&g.colore)||_gioColore(id)).replace('#','').toLowerCase();
  document.querySelectorAll('#g-cpc .co').forEach(function(c){var on=c.dataset.c.replace('#','').toLowerCase()===col;c.classList.toggle('sel',on);c.setAttribute('aria-checked',on?'true':'false');});
  gioCampi(!id);
  _gioDisegna();
  document.querySelector('#mo-giorno .mb2').scrollTop=0;
  openMo('mo-giorno');_moSegna('mo-giorno');
  // il nome si scrive subito solo per un giorno nuovo (aprendone uno, niente cornice arancione ne' tastiera)
  if(!id)setTimeout(function(){document.getElementById('g-nome').focus();},80);
}
// Colore di un giorno nuovo: il primo che nessun altro giorno usa, cosi' i giorni si distinguono da soli (tutti usati: arancione)
function _gioColore(id){
  var usati=getScheda().map(function(g){return String(g.colore||'').toLowerCase();});
  var c=id?null:[].find.call(document.querySelectorAll('#g-cpc .co'),function(x){return usati.indexOf(x.dataset.c.toLowerCase())<0;});
  return c?c.dataset.c:'#f97316';
}
// Giorno gia' fatto: in alto nome e descrizione, la matita apre i campi (nome, descrizione, colore)
function gioCampi(on){
  document.getElementById('gio-campi').hidden=!on;document.getElementById('gio-id').hidden=on;
}
// Il giorno aperto. Nuovo: entra nella scheda (in memoria) quando ci si aggiunge il primo esercizio
function _gioGiorno(crea){
  var g=giornoById(_gio.id)||giornoAnyById(_gio.id);
  if(!g&&crea&&_gio.nuovo){g=_gioLeggi();g.nome=g.nome||'Nuovo giorno';g.esercizi=[];getScheda().push(g);}
  return g;
}
function _gioLeggi(){
  var sel=document.querySelector('#g-cpc .co.sel');
  return {id:_gio.id,nome:document.getElementById('g-nome').value.trim(),colore:(sel&&sel.dataset.c)||'#f97316',
    desc:document.getElementById('g-desc').value.trim()};
}
function _gioDisegna(){
  // un foglio aperto sopra (memoria piena, si riprova): il giorno nuovo deve esserci ancora
  var g=_gioGiorno(!!document.querySelector('.mo-dentro.open'));
  // eliminato intanto in un'altra finestra
  if(!g&&!_gio.nuovo){_gio=null;closeMo();ping('Questo giorno non c’è più: è stato eliminato','err');return;}
  var es=(g&&g.esercizi)||[],gid=esc(_gio.id),c=_gioLeggi();
  document.getElementById('gio-id').innerHTML='<span class="row-dot" style="background:'+esc(c.colore)+'"></span>'+
    '<span class="gio-id-m"><span class="gio-id-t">'+esc(c.nome)+'</span>'+(c.desc?'<span class="gio-id-s">'+esc(c.desc)+'</span>':'')+'</span>'+
    '<span class="icon-btn" aria-hidden="true">'+ic('pencil')+'</span>';
  var l=document.getElementById('gio-list');
  l.innerHTML=(g?_righeEsercizi(g):'')+'<div class="row add-row" role="button" tabindex="0" data-a="add-es" data-gid="'+gid+'">'+ic('plus')+'Aggiungi esercizio</div>';
  _initSchedaDrag(l);
  document.getElementById('gio-hint').textContent=es.length>1?'Tocca un esercizio per modificarlo. Trascina ≡ per cambiare l’ordine.':
    es.length?'Tocca un esercizio per modificarlo.':'Aggiungi gli esercizi nell’ordine in cui li fai.';
}
// Dal foglio del giorno: esercizio (subito, senza altre domande), cardio, stretching o circuito
function aggiungiEs(tipo){
  if(!_gio||!_gioGiorno(true))return;
  (tipo==='cardio'?openCardio:tipo==='stretching'?openStretch:tipo==='circuito'?openCircuito:openEsercizio)(_gio.id,'');
}
// Qualcosa cambiato negli esercizi del giorno da quando e' aperto (nome, colore e descrizione: _moImpronta)
function _gioCambiato(){
  if(!_gio)return false;
  var g=_gioGiorno();
  return _gio.nuovo?!!(g&&g.esercizi.length):JSON.stringify(g)!==_gio.g0;
}
// "Annulla": con esercizi aggiunti, tolti o cambiati prima si chiede (sono piu' di un campo scritto)
function gioAnnulla(){if(_gioCambiato())_moChiediIgnora('mo-giorno');else closeMo();}
// Salvato un esercizio: si chiude il suo foglio. Dopo una domanda ("Anche gli allenamenti passati?") e' gia' chiuso, e un
// closeMo in piu' chiuderebbe il giorno
function _gioTorna(){if(!_gio||document.querySelector('.mo-dentro.open'))closeMo();}
// Tutto com'era all'apertura del giorno
function _gioIgnora(){
  var c=_gio,ok=false;if(!c)return;
  hideUndo();
  if(c.prima!=null){try{localStorage.setItem(KEY,c.prima);load();ok=save();}catch(e){}}
  if(!ok){   // i dati sono cambiati anche da un'altra finestra, o la memoria e' piena: si rimette solo il giorno
    var s=getScheda(),i=s.findIndex(function(g){return g.id===c.id;});
    if(i>=0)s.splice.apply(s,c.nuovo?[i,1]:[i,1,JSON.parse(c.g0)]);
    if(!salvaSicuro())return;
  }
  _gio=null;closeMo();renderAll();
}
// Il foglio del giorno si e' chiuso senza Salva: un giorno nuovo rimasto senza esercizi non resta nella scheda
function _gioChiuso(){
  var c=_gio,g=c&&giornoById(c.id);_gio=null;
  if(!c||!c.nuovo||!g||g.esercizi.length)return;
  setScheda(getScheda().filter(function(x){return x!==g;}));
  if((localStorage.getItem(KEY)||'').indexOf(c.id)>=0)save();
  renderAll();
}
function saveGiorno(){
  var btn=document.querySelector('[data-a="save-giorno"]');
  if(!_gio||!_lockSubmit(btn))return;
  var c=_gioLeggi(),nuovo=_gio.nuovo,g=_gioGiorno(true);
  if(!c.nome){
    _sbloccaSalva(btn);gioCampi(true);
    var n=document.getElementById('g-nome');n.classList.add('err');n.focus();setTimeout(function(){n.classList.remove('err');},1600);
    return ping('Scrivi il nome del giorno','err');
  }
  Object.assign(g,c);
  if(!salvaSicuro())return;   // memoria piena: il foglio resta aperto con i campi scritti
  _gio=null;closeMo();renderAll();ping('Giorno salvato');
  // giorno nuovo: in fondo alla scheda, lo si porta in vista
  if(nuovo){var d=document.querySelector('#scheda-list .day[data-id="'+c.id+'"]');if(d)d.scrollIntoView({block:'center',behavior:'smooth'});}
}
function delGiorno(id){
  var _g0=giornoById(id);if(!_g0)return;
  var _nSess=S.sessioni.filter(function(s){return s.schedaId===id;}).length;
  var doDel=function(withHist){
    var _scheda=getScheda();
    var _gIdx=_scheda.findIndex(function(g){return g.id===id;});
    if(_gIdx<0)return;
    var _gBackup=JSON.parse(JSON.stringify(_scheda[_gIdx]));
    var _sessBackup=withHist?S.sessioni.filter(function(s){return s.schedaId===id;}).map(function(s){return JSON.parse(JSON.stringify(s));}):[];
    var _prPrima=JSON.stringify(S.pr||{}),_pId=S.programmaAttivoId,_ordine=S.sessioni.map(function(x){return x.id;});
    setScheda(_scheda.filter(function(g){return g.id!==id;}));
    // storico tenuto: i suoi allenamenti restano di questo programma (record e grafici "da questo programma")
    if(!withHist)S.sessioni.forEach(function(s){if(s.schedaId===id&&!s.programmaId)s.programmaId=_pId;});
    if(withHist){S.sessioni=S.sessioni.filter(function(s){return s.schedaId!==id;});_prDopoTolti(_sessBackup);}
    if(!salvaSicuro())return;   // memoria piena: il giorno resta (nulla e' stato tolto)
    _gio=null;closeMo();renderAll();
    showUndo('“'+(_gBackup.nome||'Giorno')+'” eliminato'+(withHist?' con il suo storico':''),function(){
      // nel programma da cui e' stato tolto (anche se nel frattempo se ne e' scelto un altro)
      var _p=(S.programmi||[]).find(function(p){return p.id===_pId;});
      if(_p&&!(_p.scheda||[]).some(function(g){return g.id===_gBackup.id;})){
        _p.scheda=_p.scheda||[];_p.scheda.splice(Math.min(_gIdx,_p.scheda.length),0,_gBackup);S.scheda=getScheda();
      }
      _sessBackup.forEach(function(sv){
        if(!S.sessioni.find(function(x){return x.id===sv.id;}))S.sessioni.push(sv);
      });
      // ordine di prima (conta tra due allenamenti dello stesso giorno); quelli nuovi restano in fondo
      if(_sessBackup.length){var _pos={};_ordine.forEach(function(x,i){_pos[x]=i;});var _n=_ordine.length;
        S.sessioni=S.sessioni.map(function(x,i){return {x:x,k:_pos[x.id]!=null?_pos[x.id]:_n+i};}).sort(function(a,b){return a.k-b.k;}).map(function(o){return o.x;});}
      if(withHist)S.pr=JSON.parse(_prPrima);
      if(salvaSicuro())renderAll();
    });
  };
  if(_nSess>0){
    askChoice('Eliminare “'+_g0.nome+'”?',
      'Il giorno e i suoi esercizi spariscono dalla scheda. '+(_nSess===1?'Hai un allenamento salvato':'Hai '+_nSess+' allenamenti salvati')+' di questo giorno: puoi tenerli nello storico oppure eliminarli.',
      [{label:'Elimina solo il giorno',kind:'destructive',fn:function(){doDel(false);}},
       {label:'Elimina giorno e storico',kind:'destructive',fn:function(){doDel(true);}},
       {label:'Annulla',kind:'cancel',fn:null}]);
  } else {
    confirmDel('Eliminare “'+_g0.nome+'”?','Il giorno e i suoi esercizi spariscono dalla scheda.',function(){doDel(false);});
  }
}
