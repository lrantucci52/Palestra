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
// ── Apertura del foglio ──
// Un foglio solo per la Scheda (nuovo o da modificare) e per l'allenamento in corso (matita, "Aggiungi esercizio"): chi apre
// prepara l'esercizio com'e' nella scheda e _esApri riempie tutti i campi.
function openEsercizio(gId,esId){
  var g=giornoById(gId),es=esId&&g?g.esercizi.find(function(e){return e.id===esId;}):null,x=es||{};
  var altri=(g?g.esercizi:[]).filter(function(e){return e.id!==esId&&!e.tipo;});
  var socio=x.supersetGroup?altri.find(function(e){return e.supersetGroup===x.supersetGroup;}):null;
  _esApri({titolo:esId?'Modifica esercizio':'Nuovo esercizio',es:x,id:esId,gId:gId,
    superset:altri.map(function(e){return {v:e.id,t:e.nome,on:e===socio};}),
    avanzate:!!(x.presa||x.obiettivo||x.note||x.contrPeak||x.supersetGroup||x.repMode==='per_serie'||x.dropset||x.warmupEnabled),
    elimina:esId?'Elimina esercizio':'',altro:!!_gio&&!esId});
  if(!esId)setTimeout(function(){document.getElementById('es-nome').focus();},80);
}
// f: titolo, es (campi come nella scheda; {} = nuovo), id e gId (Scheda) oppure ei (allenamento: la posizione, -2 = da
// aggiungere), superset [{v,t,on}], avanzate (aperte), elimina (testo del pulsante), piano (riga
// "Tieni nella scheda", _esPianoRiga), altro ("Salva e aggiungi un altro")
function _esApri(f){
  var D=function(id){return document.getElementById(id);},es=f.es;
  D('es-mo-title').textContent=f.titolo;
  D('es-id').value=f.id||'';D('es-giorno-id').value=f.gId;
  D('es-nome').value=es.nome||'';D('es-presa').value=es.presa||'';D('es-serie').value=es.serie||'';D('es-note').value=es.note||'';
  D('es-obiettivo').value=_kgIn(es.obiettivo||'');D('es-corpo').checked=!!es.corpoLibero;
  _repScrivi(es.repMode,es.rep);_recScrivi(es.recupero);_esPassoMostra(es.passo);
  D('es-superset').innerHTML='<option value="">Nessuno</option>'+f.superset.map(function(o){
    return '<option value="'+esc(o.v)+'"'+(o.on?' selected':'')+'>'+esc(o.t)+'</option>';}).join('');
  // Contrazione di picco e drop: una riga per serie. I dati di prima avevano un valore solo e l'elenco delle serie
  // (contrSerie da 1, dropsetSerie da 0; 'all' o niente = tutte)
  var n=_esSerieRighe(),inElenco=function(l,k){return !l||l==='all'||(Array.isArray(l)&&l.indexOf(k)>=0);};
  var righe=function(conf,riga){return Array.from({length:n},function(_,i){return riga((conf||[])[i],i);});};
  D('es-contr-peak').checked=!!es.contrPeak;D('es-contr-per-serie').innerHTML='';
  D('es-contr-per-serie').style.display=es.contrPeak?'flex':'none';
  if(es.contrPeak)renderContrPerSerie(righe(es.contrPeakConfig,function(c,i){
    return {enabled:c?(c.enabled!=null?c.enabled:!!c.attiva):inElenco(es.contrSerie,i+1),secs:c?c.secs||c.sec||2:es.contrPeakSec||2};}));
  D('es-dropset').checked=!!es.dropset;D('es-dropset-config').innerHTML='';
  D('es-dropset-config').style.display=es.dropset?'flex':'none';
  if(es.dropset)renderDropsetPerSerie(righe(es.dropsetConfig,function(c,i){
    return {enabled:c?c.enabled:inElenco(es.dropsetSerie,i),count:c?c.count||2:es.dropsetCount||2};}));
  D('es-warmup').checked=!!es.warmupEnabled;toggleWarmupUI(D('es-warmup'));
  D('es-warmup-count').value=String(es.warmupCount||2);D('es-warmup-rep').value=es.warmupEnabled?es.warmupRep||'':'';
  _setRecSel(es.warmupRecupero||45,'es-warmup-recupero');_setRecSel(es.warmupPreRest||90,'es-warmup-pre-rest');
  _esAvanzate(f.avanzate);
  var del=D('es-del-btn');del.style.display=f.elimina?'':'none';del.dataset.id=f.id||'';del.textContent=f.elimina||'';
  D('es-altro').hidden=!f.altro;D('mo-esercizio').classList.toggle('con-altro',!!f.altro);
  openMo('mo-esercizio');
  D('es-sess-ei').value=f.ei==null?'':String(f.ei);
  if(f.piano)_esPianoRiga(f.piano);
  _moSegna('mo-esercizio');   // impronta dei campi appena riempiti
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
  // senza nome lo dice la riga sotto, prima dei numeri
  if(document.getElementById('es-nome').value.trim()&&!_esNumeriOk())return;
  var btn=document.querySelector('[data-a="save-esercizio"]');
  if(!_lockSubmit(btn))return;
  var c=_esCampi(),ei=document.getElementById('es-sess-ei').value;
  if(!c.nome){_sbloccaSalva(btn);return ping('Inserisci il nome dell’esercizio','err');}
  if(_sess&&ei==='-2')return _esSalvaAggiunto(c,btn);
  if(_sess&&ei!==''&&_sess.esercizi[+ei])return _esSalvaSess(c,+ei,btn);
  _esSalvaScheda(c,btn,altro);
}
// Tutto quello che c'e' scritto nel foglio. superset = valore del menu (codice nella Scheda, posizione in allenamento)
function _esCampi(){
  var D=function(id){return document.getElementById(id);},v=function(id){return D(id).value.trim();};
  var righe=function(on,id,riga,vuota,n){
    var l=on?Array.prototype.map.call(D(id).querySelectorAll('.per-serie-row'),riga):[];
    return on&&!l.length?Array.from({length:n},function(){return Object.assign({},vuota);}):l;
  };
  var c={nome:v('es-nome'),presa:v('es-presa'),serie:_esSerieOk(),rep:_repLeggi(),repMode:v('es-rep-mode')||'uniform',recupero:_recLeggi(),
    obiettivo:_numVal(v('es-obiettivo'))||0,note:v('es-note'),corpoLibero:_esCorpo(),passo:_esPasso(),superset:v('es-superset'),
    contrPeak:D('es-contr-peak').checked,dropset:D('es-dropset').checked,warmupEnabled:D('es-warmup').checked,
    warmupCount:+v('es-warmup-count')||2,warmupRep:v('es-warmup-rep')||'10',
    warmupRecupero:+v('es-warmup-recupero')||45,warmupPreRest:+v('es-warmup-pre-rest')||90};
  c.contrPeakConfig=righe(c.contrPeak,'es-contr-per-serie',_leggiContr,{enabled:true,secs:2},c.serie);
  c.contrPeakSec=((c.contrPeakConfig.find(function(x){return x.enabled;})||c.contrPeakConfig[0])||{}).secs||2;
  c.dropsetConfig=righe(c.dropset,'es-dropset-config',_leggiDrop,{enabled:true,count:2},c.serie);
  return c;
}
// I campi come si scrivono nella scheda (senza codice e superset) e nell'allenamento
var ES_CAMPI=['nome','presa','recupero','obiettivo','corpoLibero','passo','contrPeak','contrPeakSec','contrPeakConfig',
  'warmupEnabled','warmupCount','warmupRep','warmupRecupero','warmupPreRest','dropset','dropsetConfig'];
function _esPerScheda(c){
  var o={};ES_CAMPI.concat('serie','rep','repMode','note').forEach(function(k){o[k]=c[k];});return o;
}
function _esPerSess(c){
  var o={};ES_CAMPI.forEach(function(k){o[k]=c[k];});
  o.nota=c.note;o.dropsetCount=c.dropset&&c.dropsetConfig.length?c.dropsetConfig[0].count:2;
  o.target={serie:c.serie,rep:c.rep,repMode:c.repMode};
  return o;
}
function _esVuote(n){return Array.from({length:Math.max(0,n)},function(){return {peso:'',rep:'',completata:false};});}
// Un esercizio nuovo entra nell'elenco dei nomi (quello che si propone scrivendo)
function _esInElenco(nome){
  if(!S.esDb)S.esDb=[];
  if(!S.esDb.some(function(n){return n.toLowerCase()===nome.toLowerCase();}))S.esDb.push(nome);
}
// Chi resta da solo in un superset non e' piu' in superset
function _ssSoli(l){
  l.forEach(function(x){if(x.supersetGroup&&!l.some(function(y){return y!==x&&y.supersetGroup===x.supersetGroup;}))x.supersetGroup='';});
}
// Superset scelto in allenamento (compagno per posizione): lo stesso gruppo se erano gia' insieme, altrimenti uno nuovo
// (mai uno gia' usato da altri esercizi)
function _ssInSess(e,pos){
  var p=pos!==''?_sess.esercizi[+pos]:null,prima=e.supersetGroup||'';
  if(p===e)p=null;
  e.supersetGroup=!p?'':prima&&p.supersetGroup===prima?prima:'ss_'+uid();
  if(p)p.supersetGroup=e.supersetGroup;
  _ssSoli(_sess.esercizi);
  return p;
}
// Allenamento: esercizio aggiunto
function _esSalvaAggiunto(c,btn){
  // gia' fatto in passato (stesso nome e presa): "Ultima volta", numeri in grigio e record come per gli esercizi della
  // scheda; nello storico di questo programma prende anche il suo codice (record e grafici restano uniti)
  var t={serie:c.serie,rep:c.rep,repMode:c.repMode},u=_ultimaDi('',c.nome,c.presa,t),lp=u.lastPerf,id=(u.histP[0]&&u.histP[0].ex.esercizioId)||uid();
  var e=Object.assign(_esPerSess(c),{
    esercizioId:id,supersetGroup:'',contrSerie:'all',lastContrPeak:!!(u.lastEs&&u.lastEs.contrPeak),lastContrPeakSec:(u.lastEs&&u.lastEs.contrPeakSec)||0,
    warmupSerie:c.warmupEnabled?_esVuote(c.warmupCount):[],lastWarmupSerie:u.lastWu,
    serie:_esVuote(c.serie).map(function(s,i){
      var d=c.dropset&&c.dropsetConfig[i];
      s.warmup=false;s.drops=d&&d.enabled?_esVuote(d.count):[];return s;
    }),
    lastSerie:lp?lp.serie:[],lastData:lp?lp.data:'',lastPesi:u.lastPesi,lastSchema:u.schemaDiverso,
    lastProg:u.hist===u.altri&&lp?_progDi(lp.schedaId):'',
    // "Obiettivo/Minimo raggiunto" come per gli esercizi della scheda (stesso schema, storico di questo programma)
    canIncrease:u.hist===u.histP&&!u.schemaDiverso?_canIncrease(t,lp):'',
    recordKg:Math.max(esRecordKg(u.histP),(S.pr&&S.pr[id]&&+S.pr[id].peso)||0),
    // "Tieni nella scheda": la scelta di partenza della sua voce nel riepilogo finale (li' si puo' ancora cambiare);
    // la scheda cambia solo salvando l'allenamento con la voce accesa
    agg:{tieni:document.getElementById('es-save-to-plan').checked,nota:c.note,warmupRep:c.warmupRep}
  });
  _sess.esercizi.push(e);
  _ssInSess(e,c.superset);
  if(_unoAllaVolta())_apriSolo(_sess.esercizi.length-1);   // un esercizio aperto alla volta: si apre quello nuovo
  _esInElenco(c.nome);
  quickSaveSession();
  _sbloccaSalva(btn);closeMo();renderSessionPage();
  setTimeout(function(){var sc=document.getElementById('pg-session');sc.scrollTop=sc.scrollHeight;},80);
  ping(c.nome+' aggiunto');
}
// Allenamento: esercizio cambiato con la matita. togliFatte = ha confermato di togliere serie gia' fatte
function _esSalvaSess(c,ei,btn,togliFatte){
  var e=_sess.esercizi[ei],lav=[],togli=[],k;
  e.serie.forEach(function(x,i){if(!x.warmup)lav.push(i);});
  // Meno serie: si tolgono prima quelle ancora da fare (dalla fine); se servirebbe togliere serie gia' fatte,
  // prima si chiede, dicendo esattamente quali
  var via=lav.length-c.serie;
  for(k=lav.length-1;k>=0&&togli.length<via;k--)if(!e.serie[lav[k]].completata)togli.push(lav[k]);
  for(k=lav.length-1;k>=0&&togli.length<via;k--)if(togli.indexOf(lav[k])<0)togli.push(lav[k]);
  var fatte=togli.filter(function(i){return e.serie[i].completata;}).sort(function(a,b){return a-b;});
  if(fatte.length&&!togliFatte){
    _sbloccaSalva(btn);
    var desc=fatte.map(function(i){var x=e.serie[i];return (lav.indexOf(i)+1)+' ('+(+x.peso>0?fmtKg(x.peso)+' kg':'0 kg')+' \u00D7 '+(x.rep||0)+')';});
    askChoice(fatte.length===1?'Togliere una serie gi\u00e0 fatta?':'Togliere '+fatte.length+' serie gi\u00e0 fatte?',
      'Passando a '+c.serie+' serie '+(fatte.length===1?'si perde la serie '+desc[0]:'si perdono le serie '+desc.slice(0,-1).join(', ')+' e '+desc[desc.length-1])+'.',[
      {label:'Togli',kind:'destructive',fn:function(){_esSalvaSess(c,ei,btn,true);}},
      // chiudendo l'avviso il foglio dimentica che l'esercizio e' dell'allenamento: si rimette
      {label:'Annulla',kind:'cancel',fn:function(){
        document.getElementById('es-sess-ei').value=String(ei);document.getElementById('es-save-plan-wrap').style.display='';openMo('mo-esercizio');}}]);
    return;
  }
  var nomePrima=e.nome,presaPrima=e.presa||'',schemaPrima=_schemaKey(e.target);
  Object.assign(e,_esPerSess(c));
  e.mat=true;   // toccato con la matita: nel riepilogo si chiede cosa tenere (_aggModifiche)
  delete e.warmup;delete e.warmupConfig;
  var socio=_ssInSess(e,c.superset);
  if(_schemaKey(e.target)!==schemaPrima)_ultimaRifai(e);   // ultima volta con lo stesso schema (v63)
  // riscaldamento spento: restano solo le serie gia' fatte
  var wu=e.warmupSerie||[];
  e.warmupSerie=c.warmupEnabled?wu.slice(0,c.warmupCount).concat(_esVuote(c.warmupCount-wu.length)):wu.filter(function(w){return w.completata;});
  togli.sort(function(a,b){return b-a;}).forEach(function(i){e.serie.splice(i,1);});
  _esVuote(c.serie-lav.length).forEach(function(s){s.warmup=false;s.drops=[];e.serie.push(s);});
  // drop: solo sulle serie ancora da fare
  e.serie.forEach(function(s,i){
    if(s.completata)return;
    var d=c.dropset&&c.dropsetConfig[i],n=d&&d.enabled?d.count:0,ora=(s.drops||[]).slice(0,n);
    s.drops=ora.concat(_esVuote(n-ora.length));
  });
  // Aggiunto in questo allenamento: "Tieni nella scheda" cambia solo la scelta del riepilogo finale.
  // Della scheda: "Salva anche nella scheda" acceso scrive subito la modifica nella scheda
  var tieni=document.getElementById('es-save-to-plan').checked;
  if(e.agg){e.agg.tieni=tieni;e.agg.nota=c.note;e.agg.warmupRep=c.warmupRep;}
  else if(tieni)_esAncheScheda(c,e,socio,esKey(nomePrima,presaPrima));
  quickSaveSession();
  _sbloccaSalva(btn);closeMo();renderSessionPage();
  ping('Esercizio salvato');
}
// "Salva anche nella scheda": l'esercizio del giorno si cerca per codice o, nei dati di prima, per nome e presa
function _esAncheScheda(c,e,socio,chiave){
  var g=giornoById(_sess.schedaId);if(!g)return;
  var x=g.esercizi.find(function(o){return o.id===e.esercizioId;})||g.esercizi.find(function(o){return !o.tipo&&esKey(o.nome,o.presa||'')===chiave;});
  if(x){
    Object.assign(x,_esPerScheda(c));
    delete x.warmup;delete x.warmupConfig;
    // superset anche nella scheda: compagno ritrovato per codice; senza compagno il gruppo si scioglie
    var p=socio?_esInScheda(g,socio):null;if(p===x)p=null;
    x.supersetGroup=p?[x.id,p.id].sort().join('_ss_'):'';
    if(p)p.supersetGroup=x.supersetGroup;
    _ssSoli(g.esercizi);
  }
  salvaSicuro();
}
// Scheda: esercizio nuovo o modificato
function _esSalvaScheda(c,btn,altro){
  var gId=document.getElementById('es-giorno-id').value,g=giornoById(gId);
  if(!g)return ping('Giorno non trovato: chiudi e riapri il foglio','err');
  var id=document.getElementById('es-id').value||uid(),prima=g.esercizi.find(function(e){return e.id===id;});
  var obj=Object.assign({id:id},_esPerScheda(c));
  obj.supersetGroup=c.superset?[id,c.superset].sort().join('_ss_'):'';
  if(c.presa){
    if(!S.presaDb)S.presaDb=[];
    if(!S.presaDb.some(function(p){return p.toLowerCase()===c.presa.toLowerCase();}))S.presaDb.push(c.presa);
  }
  var scrivi=function(){
    // posizione cercata ora: l'unione puo' aver tolto un esercizio piu' in alto nello stesso giorno
    var i=g.esercizi.findIndex(function(e){return e.id===obj.id||e.id===id;});
    if(i>=0)g.esercizi[i]=obj;else g.esercizi.push(obj);
    var socio=c.superset&&g.esercizi.find(function(x){return x.id===c.superset&&x!==obj;});
    if(socio)socio.supersetGroup=obj.supersetGroup;
    _ssSoli(g.esercizi);
    _esInElenco(c.nome);
    if(!salvaSicuro())return;
    if(altro){   // il foglio resta aperto, vuoto, con il cursore sul nome (subito, cosi' la tastiera non si chiude)
      _sbloccaSalva(btn);renderAll();openEsercizio(gId,'');
      document.querySelector('#mo-esercizio .mb2').scrollTop=0;document.getElementById('es-nome').focus();
      return ping('“'+esLabel(c.nome,c.presa)+'” aggiunto');
    }
    _gioTorna();renderAll();ping('Esercizio salvato');
  };
  if(!prima||esKey(prima.nome||'',prima.presa||'')===esKey(c.nome,c.presa))return scrivi();
  _esNomeCambiato(prima,obj,g,scrivi);
}
// Nome o presa cambiati nella Scheda: se c'e' gia' un esercizio cosi' si propone di unirli, altrimenti si chiede se gli
// allenamenti passati seguono il nome nuovo (correzione) o restano com'erano (da ora e' un altro esercizio)
function _esNomeCambiato(prima,obj,g,scrivi){
  var id=obj.id,nomePrima=prima.nome||'',presaPrima=prima.presa||'',kPrima=esKey(nomePrima,presaPrima),kOra=esKey(obj.nome,obj.presa);
  // Allenamenti di QUESTO esercizio: stesso codice (o, per i dati vecchi senza codice, stesso nome e presa).
  // Mai quelli di un altro esercizio con lo stesso nome (es. in un altro programma).
  var suoi=function(){
    var l=[];S.sessioni.forEach(function(s){(s.esercizi||[]).forEach(function(e){
      if(!e.tipo&&(e.esercizioId?e.esercizioId===id:esKey(e.nome,e.presa||'')===kPrima))l.push(e);});});
    return l;
  };
  var prendi=function(e){e.nome=obj.nome;e.presa=obj.presa;e.esercizioId=id;};
  var correggi=function(){
    var l=suoi();l.forEach(prendi);
    var i=(S.esDb||[]).findIndex(function(n){return n.toLowerCase()===nomePrima.trim().toLowerCase();});
    if(i>=0)S.esDb[i]=obj.nome;else _esInElenco(obj.nome);
    if(l.length)ping('Storico aggiornato: '+l.length+(l.length===1?' voce':' voci'));
  };
  var doppio=null;
  S.programmi.forEach(function(p){p.scheda.forEach(function(gg){gg.esercizi.forEach(function(x){
    if(x.id!==id&&!x.tipo&&esKey(x.nome,x.presa||'')===kOra)doppio=x.id;   // solo esercizi con i pesi (non cardio o circuiti)
  });});});
  if(doppio)return confirmDel('Unire gli esercizi?','\u201C'+esLabel(obj.nome,obj.presa)+'\u201D esiste gi\u00e0. Vuoi unire anche i loro allenamenti?',function(){
    correggi();
    S.sessioni.forEach(function(s){(s.esercizi||[]).forEach(function(e){if(e.esercizioId===doppio)prendi(e);});});
    if(S.pr&&S.pr[doppio]){var a=S.pr[doppio],b=S.pr[id];if(!b||+a.peso>+b.peso)S.pr[id]=a;delete S.pr[doppio];}
    // nello stesso giorno il doppione sparisce (resta quello modificato); negli altri giorni resta, ora con lo stesso codice
    S.programmi.forEach(function(p){p.scheda.forEach(function(gg){
      if(gg===g)gg.esercizi=gg.esercizi.filter(function(x){return x.id!==doppio;});
      else gg.esercizi.forEach(function(x){if(x.id===doppio)x.id=id;});
    });});
    ping('Esercizi uniti');
    scrivi();
  },'Unisci');
  var n=suoi().length;
  if(!n){correggi();return scrivi();}
  askChoice('Anche gli allenamenti passati?','\u201C'+esLabel(nomePrima,presaPrima)+'\u201D diventa \u201C'+esLabel(obj.nome,obj.presa)+'\u201D. '+
    (n===1?'L\u2019allenamento gi\u00e0 fatto cambia':'Gli '+n+' allenamenti gi\u00e0 fatti cambiano')+' nome anche loro?',[
    {label:'S\u00ec, correggi anche quelli',kind:'',fn:function(){correggi();scrivi();}},
    {label:'No, \u00e8 un esercizio nuovo',kind:'',fn:function(){obj.id=uid();scrivi();}},
    {label:'Annulla',kind:'cancel',fn:function(){openMo('mo-esercizio');}}]);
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
function _esAvanzate(on){
  document.getElementById('es-adv-section').style.display=on?'block':'none';
  document.getElementById('es-adv-arrow').textContent=on?'\u25b2':'\u25bc';
}
function toggleEsAdv(){_esAvanzate(document.getElementById('es-adv-section').style.display==='none');}
// ── Autocomplete nome dell'esercizio ──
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
    return '<div class="esdb-opt" data-v="'+esc(n)+'" data-ev="mousedown:es-scegli">'+esc(n)+'</div>';
  }).join('');
  // A05: opzione "+ Aggiungi [nome]" se non c'è corrispondenza esatta
  var exactMatch=db.some(function(n){return n.toLowerCase()===q;});
  if(exactMatch&&matches.length===1){drop.style.display='none';return;}
  if(!exactMatch){
    htm+='<div class="esdb-opt-add" data-v="'+esc(raw)+'" data-nuovo="1" data-ev="mousedown:es-scegli">Aggiungi \u201C'+esc(raw)+'\u201D all\u2019elenco</div>';
  }
  if(!htm){drop.style.display='none';return;}
  drop.innerHTML=htm;
  drop.style.display='block';
}
function hideEsDbDrop(){
  var d=document.getElementById('es-db-drop');if(d)d.style.display='none';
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
    return '<div class="esdb-opt" data-v="'+esc(p)+'" data-ev="mousedown:presa-scegli">'+esc(p)+'</div>';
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
  document.getElementById('es-dropset-config').style.display=cb.checked?'flex':'none';
  if(cb.checked)renderDropsetPerSerie();
}
function togglePeakUI(cb){
  document.getElementById('es-contr-per-serie').style.display=cb.checked?'flex':'none';
  if(cb.checked)renderContrPerSerie();
}
// Contrazione di picco e drop: una riga per serie, con il suo interruttore e il suo valore
function _leggiContr(r){return {enabled:r.querySelector('input[type=checkbox]').checked,secs:+r.querySelector('input[type=number]').value||2};}
function _leggiDrop(r){return {enabled:r.querySelector('input[type=checkbox]').checked,count:+r.querySelector('select').value||2};}
function renderContrPerSerie(da){
  _esPerSerie('es-contr-per-serie',da,_leggiContr,function(c){
    return '<input type="number" min="1" max="30" step="1" value="'+esc(c?c.secs:2)+'" class="ps-num" inputmode="numeric" aria-label="Secondi"/>'+
      '<span style="font-size:calc(.65rem*var(--ts));color:var(--mu2)">s</span>';
  });
}
function renderDropsetPerSerie(da){
  _esPerSerie('es-dropset-config',da,_leggiDrop,function(c){
    var n=c?c.count:2;
    return '<select style="background:rgba(255,255,255,.06);border:1px solid var(--bd2);border-radius:9px;color:var(--tx);font-size:calc(.82rem*var(--ts));padding:5px 8px;outline:none;">'+
      [1,2,3,4,5].map(function(d){return '<option value="'+d+'"'+(d===n?' selected':'')+'>'+d+' drop</option>';}).join('')+'</select>';
  });
}
// da = i valori da scrivere (all'apertura); senza, le righe che ci sono restano com'erano e quelle nuove partono accese
function _esPerSerie(id,da,leggi,campo){
  var w=document.getElementById(id);if(_esSenzaSerie(w))return;
  da=da||Array.prototype.map.call(w.querySelectorAll('.per-serie-row'),leggi);
  var h='';
  for(var i=0;i<_esSerieRighe();i++){
    var c=da[i];
    h+='<div class="per-serie-row" data-si="'+i+'"><span class="per-serie-num">S'+(i+1)+'</span>'+
      '<label class="per-serie-toggle"><input type="checkbox"'+(!c||c.enabled?' checked':'')+'><span class="per-serie-track"></span><span class="per-serie-thumb"></span></label>'+
      campo(c)+'</div>';
  }
  w.innerHTML=h;
}
function onSerieChange(){
  var modeEl=document.getElementById('es-rep-mode');
  if(modeEl&&modeEl.value==='per_serie')renderRepInputs();
  var cpCb=document.getElementById('es-contr-peak');
  if(cpCb&&cpCb.checked)renderContrPerSerie();
  var dsCb=document.getElementById('es-dropset');
  if(dsCb&&dsCb.checked)renderDropsetPerSerie();
}
