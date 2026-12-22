// GymBoard — Inserimento rapido delle serie: Copia dall'ultima volta, pannello + e −, spunta automatica
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ── Inserimento rapido delle serie (Impostazioni › Allenamento › Inserimento rapido, entrambe spente di base) ──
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
function _pmOn(ei){var e=_sess&&_sess.esercizi[ei];return !!(_imp('seriePiuMeno')===true&&e&&!e.circuito&&e.modo!=='tempo'&&!isCardio(e)&&!isStretch(e));}
function _mezzoOn(){return !!(_imp('serieMezzo')===true);}
// Impostazioni › Allenamento › Inserimento rapido › "Modifica il numero" (interruttore): 'modifica' = il numero resta scritto, con il cursore in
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
// passo del peso delle Impostazioni (di base 1 kg)
function _passoBase(){var p=+_imp('seriePasso');return p>0&&p<=100?p:1;}
// "Passo per esercizio" (seriePassoEs, con i Pulsanti + e −): ogni esercizio della scheda puo' avere il suo passo (campo
// "Passo del peso" nel foglio dell'esercizio, copiato nell'allenamento come `passo`); senza, vale quello delle Impostazioni
function _passoEsOn(){return !!(_imp('seriePiuMeno')===true&&_imp('seriePassoEs')===true);}
function _pmPasso(){
  var e=_pm&&_sess&&_sess.esercizi[_pm.ei],q=e&&_passoEsOn()?+e.passo:0;
  return q>0&&q<=100?q:_passoBase();
}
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
// Con "Tasto Segna la serie" (serieSegna), scrivendo il peso accanto ad Avanti c'e' anche "Segna la serie": segna subito con i
// numeri che si vedono (scritti o in grigio), come Fine
function _pmSegnaOn(){return !!(_imp('serieSegna')===true);}
function _pmAvVedi(){
  var b=document.getElementById('pm-av'),sg=document.getElementById('pm-sg');if(!b)return;
  var k=document.getElementById('pm-kg'),r=document.getElementById('pm-rep');
  var c=k&&k.classList.contains('edit')?'kg':r&&r.classList.contains('edit')?'rep':'';
  var due=c==='kg'&&_pmSegnaOn();
  b.hidden=!c;b.classList.toggle('pm-av2',due);
  if(c)b.innerHTML=due?'Ripetizioni'+ic('chev'):c==='kg'?'Avanti: ripetizioni':'Segna la serie';
  b.setAttribute('aria-label',due?'Avanti: ripetizioni':b.textContent);
  if(sg)sg.hidden=!due;
  var w=document.getElementById('pm-avs');if(w)w.hidden=!c;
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
    '<div class="pm-avs" id="pm-avs" hidden><button type="button" class="pm-av" id="pm-av" data-pm-av="1" hidden></button>'+
    '<button type="button" class="pm-av" id="pm-sg" data-pm-x="ok" hidden>Segna la serie</button></div>'+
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
// Cosa e' cambiato durante l'allenamento rispetto alla scheda: ogni modifica si chiede (v64), perche' solo chi si allena sa
// se vale anche per le prossime volte. Esercizi aggiunti (anche cardio e stretching), numero di serie, riscaldamento,
// ripetizioni, recupero, tutto cio' che si cambia con la matita e la nota (_aggModifiche), giri e pause dei circuiti
// (_circModifiche), superset (_ssVoce), ordine (_ordVoce). Ogni voce si puo' tenere nella scheda dal riepilogo finale.
// Accesa di base: un aggiunto con "Tieni nella scheda" (agg.tieni); le altre spente. Le scelte fatte nel riepilogo
// restano (agg.tieni, _sess.aggOn) anche tornando all'allenamento o chiudendo l'app.
var _aggCorrenti=[];
function _aggiunte(){
  var g=_sess&&giornoById(_sess.schedaId);if(!g)return [];
  var out=[],on=_sess.aggOn||{};
  var rec=function(v){return +v||_recPred();};   // 0 = il recupero predefinito, scritto con il suo tempo (come nella Scheda)
  var rip=function(r){return String(r||'').split(',').map(function(x){return x.trim();}).join(', ')||'–';};
  var voce=function(tipo,ei,e,sub){var k=tipo+':'+(e.esercizioId||'')+':'+e.nome;out.push({tipo:tipo,ei:ei,k:k,txt:e.nome,sub:sub,on:!!on[k]});};
  _sess.esercizi.forEach(function(e,ei){
    if(e.agg){   // aggiunto durante l'allenamento: una voce sola, con quello che e' adesso
      var sub=isCardio(e)?'Cardio aggiunto':isStretch(e)?'Stretching aggiunto':'Esercizio aggiunto';
      var det=isCardio(e)?cardioRiassunto(e.minutiPrevisti,(e.parametri||[]).map(function(p){return {nome:p.nome,unita:p.unita,valore:p.previsto};})):
        isStretch(e)?stRiassunto(e.minutiPrevisti,_stVoci(e)):_aggSerieTxt(e)+_aggSsTxt(g,e);
      out.push({tipo:'es',ei:ei,txt:e.nome,sub:sub+(det?', '+det:''),on:!!e.agg.tieni});
      // nota scritta sotto l'esercizio, diversa da quella del foglio: si chiede a parte (vale se si tiene l'esercizio)
      if(!e.tipo&&_testo(e.nota)!==_testo(e.agg.nota))voce('nota',ei,e,_notaVoce(e));
      return;
    }
    if(e.circuito){if(!ei||!_sess.esercizi[ei-1].circuito||_sess.esercizi[ei-1].circuito.id!==e.circuito.id)_circModifiche(g,ei,voce);return;}
    if(isCardio(e)||isStretch(e))return;   // cardio e stretching: quello che si scrive e' il risultato, non una modifica
    var p=_esInScheda(g,e),ns=e.serie.length,nw=(e.warmupSerie||[]).length;
    if(!p){voce('es',ei,e,'Esercizio aggiunto, '+_aggSerieTxt(e));return;}   // allenamenti interrotti di prima della v63
    var ps=+p.serie||0,pw=p.warmupEnabled?(+p.warmupCount||0):0;
    if(ns!==ps)voce('serie',ei,e,'Serie: '+ps+' → '+ns);
    if(nw!==pw)voce('wu',ei,e,'Riscaldamento: '+pw+' → '+nw+' serie');
    var tr=e.target&&e.target.rep!=null?String(e.target.rep).trim():'';
    if(tr&&tr!==String(p.rep||'').trim())voce('rep',ei,e,'Ripetizioni: '+rip(p.rep)+' → '+rip(tr));
    if(rec(e.recupero)!==rec(p.recupero))voce('rec',ei,e,'Recupero: '+fmtDur(rec(p.recupero))+' → '+fmtDur(rec(e.recupero)));
    _aggModifiche(e,p,nw&&pw,function(tipo,sub){voce(tipo,ei,e,sub);});
  });
  // tolti dall'allenamento (togliEs): si chiede se toglierli anche dalla scheda; non quelli gia' tolti da li' nel frattempo
  (_sess.tolti||[]).forEach(function(t){
    if(!g.esercizi.some(function(x){return x.id===t.id;}))return;
    var k='tolto:'+t.id,cosa=t.tipo==='circuito'?'Circuito':t.tipo==='cardio'?'Cardio':t.tipo==='stretching'?'Stretching':'Esercizio';
    out.push({tipo:'tolto',ei:-1,id:t.id,k:k,txt:t.nome,sub:cosa+' tolto: attiva per toglierlo anche dalla scheda',on:!!on[k]});
  });
  // del giorno intero, in fondo: superset e ordine (l'ordine per ultimo: si applica dopo gli esercizi aggiunti)
  var giorno=function(tipo,txt,sub){if(sub)out.push({tipo:tipo,ei:-1,k:tipo,txt:txt,sub:sub,on:!!on[tipo]});};
  giorno('ss','Superset',_ssVoce(g));giorno('ordine','Ordine degli esercizi',_ordVoce(g));
  return out;
}
// ── Modifiche di un esercizio della scheda (v64) ──
// Com'e' un esercizio, della scheda o dell'allenamento (campi con gli stessi nomi; la nota si chiama note o nota).
// All'inizio dell'allenamento ognuno tiene il suo stato (e.da): nel riepilogo si chiede solo cio' che e' diverso da
// allora E dalla scheda di adesso, cosi' non si chiede quello che e' stato cambiato nella Scheda nel frattempo.
function _testo(x){return String(x==null?'':x).trim();}
function _esStato(x){
  return {nome:_testo(x.nome),presa:_testo(x.presa),ob:+x.obiettivo||0,nota:_testo(x.nota!=null?x.nota:x.note),cl:!!x.corpoLibero,passo:+x.passo||0,
    wr:_testo(x.warmupRep)||'10',wrec:+x.warmupRecupero||45,wpre:+x.warmupPreRest||90,cp:_cpSerie(x),ds:_dsSerie(x)};
}
// Contrazione di picco: secondi per ogni serie (0 = no); drop: quanti per ogni serie. Spenti = elenco vuoto
function _perSerie(x,conf,val,fisso){
  var c=Array.isArray(conf)&&conf.length?conf:null,out=[],n=c?c.length:Array.isArray(x.serie)?x.serie.length:+x.serie||4;
  for(var i=0;i<n;i++)out.push(c?val(c[i]||{}):fisso(i));
  return out.some(function(v){return v;})?out:[];
}
function _cpSerie(x){
  var s=+x.contrPeakSec||2;
  return x.contrPeak?_perSerie(x,x.contrPeakConfig,function(c){return (c.enabled!=null?c.enabled:c.attiva)?+c.secs||+c.sec||2:0;},
    function(i){return !Array.isArray(x.contrSerie)||x.contrSerie.indexOf(i+1)>=0?s:0;}):[];
}
function _dsSerie(x){
  return x.dropset?_perSerie(x,x.dropsetConfig,function(c){return c.enabled?+c.count||2:0;},
    function(i){return x.dropsetSerie==='all'||(Array.isArray(x.dropsetSerie)&&x.dropsetSerie.indexOf(i)>=0)?+x.dropsetCount||2:0;}):[];
}
// uguali serie per serie; le serie in piu' (numero di serie cambiato, voce a parte) sono uguali se continuano l'ultima
function _serieUguali(ora,prima){
  if(!ora.length||!prima.length)return ora.length===prima.length;
  return ora.every(function(v,i){return v===(i<prima.length?prima[i]:prima[prima.length-1]);});
}
// "2 drop in ogni serie", "2 drop nelle serie 3 e 4", "serie 3 (1 drop), serie 4 (2 drop)"
function _perSerieTxt(v,u,no){
  var on=[];v.forEach(function(x,i){if(x)on.push(i);});
  if(!on.length)return no;
  if(!on.every(function(i){return v[i]===v[on[0]];}))return on.map(function(i){return 'serie '+(i+1)+' ('+u(v[i])+')';}).join(', ');
  return u(v[on[0]])+(on.length===v.length?' in ogni serie':(on.length===1?' nella serie ':' nelle serie ')+_elencoE(on.map(function(i){return i+1;})));
}
function _elencoE(l){return l.length>1?l.slice(0,-1).join(', ')+' e '+l[l.length-1]:String(l[0]);}
function _notaVoce(e){var n=_testo(e.nota);return n?'Nota: “'+(n.length>80?n.slice(0,79).trim()+'…':n)+'”':'Nota tolta';}
// wu: riscaldamento sia nella scheda sia nell'allenamento (se no basta la voce del riscaldamento)
function _aggModifiche(e,p,wu,voce){
  if(!e.da)return;   // allenamenti iniziati prima della v64
  var o=_esStato(e),s=_esStato(p),kg=function(v,no){return v?fmtKg(v)+' kg':no;};
  var mod=function(k){return o[k]!==e.da[k]&&o[k]!==s[k];};
  if(e.mat){   // solo con la matita
    if(mod('nome'))voce('nome','Nome: '+s.nome+' → '+o.nome);
    if(mod('presa'))voce('presa','Presa: '+(s.presa||'nessuna')+' → '+(o.presa||'nessuna'));
    if(mod('ob'))voce('ob','Obiettivo: '+kg(s.ob,'nessuno')+' → '+kg(o.ob,'nessuno'));
    if(mod('passo'))voce('passo','Passo del peso: '+kg(s.passo,'predefinito')+' → '+kg(o.passo,'predefinito'));
    if(mod('cl'))voce('cl',o.cl?'Ora a corpo libero':'Non più a corpo libero');
    if(!_serieUguali(o.cp,e.da.cp)&&!_serieUguali(o.cp,s.cp))voce('cp','Contrazione di picco: '+_perSerieTxt(o.cp,function(v){return v+' s';},'spenta'));
    if(!_serieUguali(o.ds,e.da.ds)&&!_serieUguali(o.ds,s.ds))voce('ds','Dropset: '+_perSerieTxt(o.ds,function(v){return v+' drop';},'spento'));
    if(wu&&mod('wr'))voce('wr','Riscaldamento: '+s.wr+' → '+o.wr+' ripetizioni');
  }
  if(wu&&mod('wrec'))voce('wrec','Recupero nel riscaldamento: '+fmtDur(s.wrec)+' → '+fmtDur(o.wrec));
  if(wu&&mod('wpre'))voce('wpre','Recupero dopo il riscaldamento: '+fmtDur(s.wpre)+' → '+fmtDur(o.wpre));
  if(mod('nota'))voce('nota',_notaVoce(e));
}
// Tiene una di queste modifiche nell'esercizio della scheda
function _applicaModifica(tipo,e,p){
  if(tipo==='nome'){
    p.nome=e.nome;if(!S.esDb)S.esDb=[];
    if(!S.esDb.some(function(n){return n.toLowerCase()===e.nome.toLowerCase();}))S.esDb.push(e.nome);
  }
  else if(tipo==='presa'){
    p.presa=e.presa||'';if(!S.presaDb)S.presaDb=[];
    if(p.presa&&!S.presaDb.some(function(n){return n.toLowerCase()===p.presa.toLowerCase();}))S.presaDb.push(p.presa);
  }
  else if(tipo==='ob')p.obiettivo=+e.obiettivo||0;
  else if(tipo==='passo')p.passo=+e.passo||0;
  else if(tipo==='cl')p.corpoLibero=!!e.corpoLibero;
  else if(tipo==='cp'){p.contrPeak=!!e.contrPeak;p.contrPeakSec=e.contrPeakSec||2;p.contrPeakConfig=_copia(e.contrPeakConfig);}
  else if(tipo==='ds'){p.dropset=!!e.dropset;p.dropsetConfig=_copia(e.dropsetConfig);p.dropsetCount=e.dropsetCount||2;}
  else if(tipo==='wr')p.warmupRep=e.warmupRep;
  else if(tipo==='wrec')p.warmupRecupero=+e.warmupRecupero;
  else if(tipo==='wpre')p.warmupPreRest=+e.warmupPreRest;
  else if(tipo==='nota')p.note=_testo(e.nota);
}
function _copia(x){return x==null?null:JSON.parse(JSON.stringify(x));}
// ── Giorno: circuiti, superset, ordine (v64) ──
// Stato all'inizio dell'allenamento: superset (codici degli esercizi insieme) e circuiti (giri e pause)
function _giornoStato(g){
  var c={};(g.esercizi||[]).forEach(function(x){if(x&&x.tipo==='circuito')c[x.id]=_circStato(x);});
  return {ss:_ssGruppi(g.esercizi||[]).map(_ssChiave),circ:c};
}
function _circStato(c){
  var pe=+c.pausaEs||0,ug=c.pausaUguale!==false,es={};
  if(!ug)(c.esercizi||[]).forEach(function(m){es[m.id]=Math.max(0,+m.pausa||0);});
  return {giri:Math.max(1,Math.min(20,+c.giri||1)),pe:pe,pg:+c.pausaGiro||0,es:es};
}
// Circuito come e' adesso nell'allenamento (ei = il suo primo esercizio)
function _circStatoOra(ei){
  var r=_circRange(ei),es={};
  if(r.c.pausaUguale===false)for(var i=r.a;i<r.b;i++)es[_sess.esercizi[i].esercizioId]=Math.max(0,+_sess.esercizi[i].pausaDopo||0);
  return {giri:Math.min(20,_circGiri(r)),pe:+r.c.pausaEs||0,pg:+r.c.pausaGiro||0,es:es};
}
function _circModifiche(g,ei,voce){
  var c=_sess.esercizi[ei].circuito,p=g.esercizi.find(function(x){return x.id===c.id;}),da=_sess.da&&_sess.da.circ[c.id];if(!p||!da)return;
  var o=_circStatoOra(ei),s=_circStato(p),t=function(v){return v?fmtDur(v):'nessuna';},e={esercizioId:c.id,nome:c.nome||'Circuito'};
  var mod=function(k){return o[k]!==da[k]&&o[k]!==s[k];};
  if(mod('giri'))voce('giri',ei,e,'Giri: '+s.giri+' → '+o.giri);
  if(mod('pe')&&c.pausaUguale!==false)voce('pe',ei,e,'Pausa tra gli esercizi: '+t(s.pe)+' → '+t(o.pe));
  var pd=(p.esercizi||[]).filter(function(m){return _circPausaMod(m,o,da,s);}).map(function(m){return m.nome+' '+t(s.es[m.id])+' → '+t(o.es[m.id]);});
  if(pd.length)voce('pd',ei,e,'Pausa dopo: '+pd.join(', '));
  if(mod('pg'))voce('pg',ei,e,'Pausa a fine giro: '+t(s.pg)+' → '+t(o.pg));
}
function _circPausaMod(m,o,da,s){return o.es[m.id]!=null&&s.es[m.id]!=null&&o.es[m.id]!==da.es[m.id]&&o.es[m.id]!==s.es[m.id];}
function _applicaCircuito(tipo,ei,g){
  var c=_sess.esercizi[ei].circuito,p=g.esercizi.find(function(x){return x.id===c.id;});if(!p)return;
  var o=_circStatoOra(ei),s=_circStato(p),da=_sess.da.circ[c.id];
  if(tipo==='giri')p.giri=o.giri;
  else if(tipo==='pe')p.pausaEs=o.pe;
  else if(tipo==='pg')p.pausaGiro=o.pg;
  else (p.esercizi||[]).forEach(function(m){if(_circPausaMod(m,o,da,s))m.pausa=o.es[m.id];});
}
// Superset: gruppi di esercizi della scheda che stanno insieme (nella scheda, o adesso nell'allenamento)
function _ssGruppi(l,gruppo){
  var per={},ord=[];
  l.forEach(function(x){var k=x&&!x.tipo&&(gruppo?gruppo(x):x.supersetGroup);if(!k)return;if(!per[k]){per[k]=[];ord.push(k);}per[k].push(x);});
  return ord.map(function(k){return per[k];}).filter(function(v){return v.length>1;});
}
function _ssChiave(v){return v.map(function(x){return x.id;}).sort().join('+');}
// cosa cambia nei superset della scheda: { nuovi, tolti } (gruppi di esercizi della scheda), o null se niente.
// Gli esercizi aggiunti in allenamento hanno la loro voce ("in superset con ...")
function _ssCambi(g){
  if(!_sess.da)return null;
  var di=[],gr=[];
  _sess.esercizi.forEach(function(e){if(e.agg||e.tipo||e.circuito)return;var p=_esInScheda(g,e);if(p&&g.esercizi.indexOf(p)>=0){di.push(p);gr.push(e.supersetGroup||'');}});
  var ora=_ssGruppi(di,function(x){return gr[di.indexOf(x)];}),adesso=ora.map(_ssChiave),scheda=_ssGruppi(g.esercizi);
  // un esercizio tolto dall'allenamento non cambia il superset degli altri: si confronta senza di lui (la sua voce e' "tolto")
  var via=(_sess.tolti||[]).map(function(t){return t.id;}),resta=function(id){return via.indexOf(id)<0;};
  var da=_sess.da.ss.map(function(k){return k.split('+').filter(resta);}).filter(function(l){return l.length>1;}).map(function(l){return l.join('+');});
  scheda=scheda.map(function(v){return v.filter(function(x){return resta(x.id);});}).filter(function(v){return v.length>1;});
  if(adesso.slice().sort().join()===da.sort().join())return null;   // non toccati in questo allenamento
  var c={nuovi:ora.filter(function(v){return !scheda.some(function(w){return _ssChiave(w)===_ssChiave(v);});}),
    tolti:scheda.filter(function(w){return adesso.indexOf(_ssChiave(w))<0&&w.every(function(x){return di.indexOf(x)>=0;});})};
  return c.nuovi.length||c.tolti.length?c:null;
}
function _ssVoce(g){
  var c=_ssCambi(g);if(!c)return '';
  var n=function(v){return v.map(function(x){return x.nome;});};
  return c.nuovi.map(function(v){var l=n(v);return l[0]+' in superset con '+_elencoE(l.slice(1));})
    .concat(c.tolti.map(function(v){return _elencoE(n(v))+' non più in superset';})).join('; ');
}
function _applicaSs(g){
  var c=_ssCambi(g);if(!c)return false;
  c.tolti.forEach(function(v){v.forEach(function(x){x.supersetGroup='';});});
  c.nuovi.forEach(function(v){var k='ss_'+uid();v.forEach(function(x){x.supersetGroup=k;});});
  g.esercizi.forEach(function(x){if(x.supersetGroup&&!g.esercizi.some(function(y){return y!==x&&y.supersetGroup===x.supersetGroup;}))x.supersetGroup='';});
  return true;
}
// Ordine: esercizi, cardio, stretching e circuiti del giorno (un circuito = uno) come sono adesso nell'allenamento.
// obj(e) = l'oggetto della scheda di un aggiunto (o l'aggiunto stesso, per la voce del riepilogo); vuoto = si salta
function _ordOra(g,obj){
  var out=[];
  _sess.esercizi.forEach(function(e){
    var o=e.agg?obj(e):e.circuito||e.tipo?g.esercizi.find(function(x){return x.id===(e.circuito?e.circuito.id:e.esercizioId);}):_esInScheda(g,e);
    if(o&&out.indexOf(o)<0&&(e.agg||g.esercizi.indexOf(o)>=0))out.push(o);
  });
  return out;
}
// "Croci, Panca Piana, poi come prima", "Dopo Panca Piana: Squat, Croci": solo la parte che cambia
function _ordVoce(g){
  if(!_sess.riord)return '';
  var ora=_ordOra(g,function(e){return e;}),agg=ora.filter(function(o){return o.agg;});
  var prima=g.esercizi.filter(function(x){return ora.indexOf(x)>=0;}).concat(agg);   // senza tenerlo: gli aggiunti in fondo
  var a=ora.findIndex(function(o,i){return o!==prima[i];});if(a<0)return '';
  var b=ora.length-1;while(ora[b]===prima[b])b--;
  var n=ora.map(function(o){return o.nome||(o.tipo==='circuito'?'Circuito':isStretch(o)?ST_NOME:'Esercizio');});
  return (a?'Dopo '+n[a-1]+': ':'')+n.slice(a,b+1).join(', ')+(b<ora.length-1?', poi come prima':'');
}
// Il giorno prende l'ordine dell'allenamento; cio' che nell'allenamento non c'e' resta al suo posto
function _applicaOrdine(g,messi){
  var ora=_ordOra(g,function(e){var m=messi.find(function(x){return x.e===e;});return m&&m.o;}),i=0,prima=g.esercizi.slice();
  g.esercizi=g.esercizi.map(function(x){return ora.indexOf(x)>=0?ora[i++]:x;});
  return g.esercizi.some(function(x,k){return x!==prima[k];});
}
// "4 serie e 2 di riscaldamento"
function _aggSerieTxt(e){var nw=(e.warmupSerie||[]).length;return e.serie.length+' serie'+(nw?' e '+nw+' di riscaldamento':'');}
// ", in superset con Panca": solo se il superset restera' nella scheda con un esercizio della scheda (_aggSuperset)
function _aggSsTxt(g,e){
  if(!e.supersetGroup)return '';
  var n=_sess.esercizi.filter(function(x){return x!==e&&!x.agg&&!x.tipo&&!x.circuito&&x.supersetGroup===e.supersetGroup&&_aggSocioLibero(g,x);}).map(function(x){return x.nome;});
  return n.length?', in superset con '+n.join(' e '):'';
}
// Interruttore del riepilogo toccato: la scelta si ricorda (anche con "Tieni tutte")
function _aggCambia(i){
  var a=_aggCorrenti[i],cb=document.getElementById('agg-'+i);if(!a||!cb||!_sess)return;
  var e=_sess.esercizi[a.ei];
  if(e&&e.agg&&a.tipo==='es')e.agg.tieni=cb.checked;else if(a.k){if(!_sess.aggOn)_sess.aggOn={};if(cb.checked)_sess.aggOn[a.k]=true;else delete _sess.aggOn[a.k];}
  a.on=cb.checked;_aggTutteUI();quickSaveSession();
}
// "Tieni tutte" (prima riga, con due o piu' voci): accesa le accende tutte, spenta le spegne tutte; si accende da sola
// quando sono accese tutte
function aggTutte(on){
  _aggCorrenti.forEach(function(a,i){var cb=document.getElementById('agg-'+i);if(cb&&cb.checked!==!!on){cb.checked=!!on;_aggCambia(i);}});
  _aggTutteUI();
}
function _aggTutteUI(){
  var b=document.getElementById('tieni-tutte');if(!b)return;
  b.checked=_aggCorrenti.length>0&&_aggCorrenti.every(function(a){return a.on;});
}
// Porta nella scheda le voci attivate nel riepilogo; restituisce quante
function _applicaAggiunte(){
  // tenuti = esercizi aggiunti e tenuti; messi = anche cardio e stretching (per l'ordine)
  var g=_sess&&giornoById(_sess.schedaId),n=0,tenuti=[],messi=[],ordine=false;if(!g)return 0;
  var scelta=function(i){var cb=document.getElementById('agg-'+i);return !!(cb&&cb.checked);};
  // prima quelli tolti: lo stesso esercizio tolto e poi aggiunto di nuovo prende il suo codice (lo storico resta collegato)
  _aggCorrenti.forEach(function(a,i){
    if(a.tipo!=='tolto'||!scelta(i))return;
    var k=g.esercizi.findIndex(function(x){return x.id===a.id;});if(k<0)return;
    var gr=g.esercizi.splice(k,1)[0].supersetGroup,soci=gr?g.esercizi.filter(function(x){return x.supersetGroup===gr;}):[];
    if(soci.length===1)soci[0].supersetGroup='';
    n++;
  });
  _aggCorrenti.forEach(function(a,i){
    if(a.tipo==='tolto'||!scelta(i))return;
    if(a.tipo==='ss'){if(_applicaSs(g))n++;return;}
    if(a.tipo==='ordine'){ordine=true;return;}
    var e=_sess.esercizi[a.ei];if(!e)return;
    if(e.circuito){_applicaCircuito(a.tipo,a.ei,g);n++;return;}
    if(e.agg&&a.tipo==='nota'){var mn=tenuti.find(function(x){return x.e===e;});if(mn)mn.o.note=_testo(e.nota);return;}   // con il suo esercizio
    if(e.agg){
      // aggiunto: in fondo al giorno, con lo stesso codice (lo storico resta collegato) se il giorno non lo ha gia'
      var id=e.esercizioId&&!esPiatti(g).some(function(x){return x.id===e.esercizioId;})?e.esercizioId:uid();
      if(e.agg.piano){var o=JSON.parse(JSON.stringify(e.agg.piano));o.id=id;g.esercizi.push(o);messi.push({e:e,o:o});n++;return;}   // cardio, stretching
      var es=_aggInScheda(e,id,e.agg);g.esercizi.push(es);tenuti.push({e:e,o:es});messi.push({e:e,o:es});n++;return;
    }
    var p=_esInScheda(g,e),w=e.warmupSerie||[];
    if(a.tipo==='es'){
      if(p)return;
      g.esercizi.push(_aggInScheda(e,e.esercizioId||uid(),null));
    } else if(!p)return;
    else if(a.tipo==='serie'){
      p.serie=e.serie.length;
      // ripetizioni diverse per serie: l'elenco segue il nuovo numero di serie (la serie nuova prende quelle dell'ultima)
      if(p.repMode==='per_serie'&&String(p.rep).indexOf(',')>=0){var r=String(p.rep).split(',');while(r.length<p.serie)r.push(r[r.length-1]);p.rep=r.slice(0,p.serie).join(',');}
      // drop e contrazione delle serie in piu' (messe con la matita), se continuano quelli della scheda
      [['dropsetConfig',_dsSerie],['contrPeakConfig',_cpSerie]].forEach(function(c){var pc=p[c[0]],ec=e[c[0]];
        if(e.mat&&Array.isArray(pc)&&pc.length&&Array.isArray(ec)&&_serieUguali(c[1](e),c[1](p)))for(var k=pc.length;k<ec.length;k++)pc.push(_copia(ec[k]));});
    } else if(a.tipo==='wu'){
      if(!p.warmupEnabled&&e.mat){p.warmupRep=e.warmupRep;p.warmupRecupero=+e.warmupRecupero||45;p.warmupPreRest=+e.warmupPreRest||90;}   // riscaldamento nuovo: con i suoi tempi
      p.warmupEnabled=w.length>0;p.warmupCount=w.length;if(w.length&&!p.warmupRep)p.warmupRep=(w[0]&&+w[0].rep>0?String(w[0].rep):'10');
    } else if(a.tipo==='rep'){
      p.rep=e.target.rep;p.repMode=e.target.repMode||p.repMode;
    } else if(a.tipo==='rec'){
      p.recupero=+e.recupero||0;
    } else _applicaModifica(a.tipo,e,p);
    n++;
  });
  _aggSuperset(g,tenuti);
  if(ordine&&_applicaOrdine(g,messi))n++;
  return n;
}
// Superset scelto aggiungendo l'esercizio: resta nella scheda se c'e' anche il compagno, aggiunto e tenuto oppure della
// scheda e li' non gia' in un altro superset (un superset della scheda non si rompe mai da qui)
function _aggSuperset(g,tenuti){
  tenuti.forEach(function(t){
    var gr=t.e.supersetGroup;if(!gr||t.o.supersetGroup)return;
    var soci=[];
    _sess.esercizi.forEach(function(x){
      if(x===t.e||x.supersetGroup!==gr||x.tipo||x.circuito)return;
      var tt=tenuti.find(function(y){return y.e===x;});
      if(tt){if(!tt.o.supersetGroup)soci.push(tt.o);}
      else if(!x.agg){var p=_aggSocioLibero(g,x);if(p&&soci.indexOf(p)<0)soci.push(p);}
    });
    if(!soci.length)return;
    var ng='ss_'+uid();
    [t.o].concat(soci).forEach(function(o){o.supersetGroup=ng;});
  });
}
// L'esercizio della scheda che corrisponde a x, se non e' gia' in un superset della scheda (null altrimenti)
function _aggSocioLibero(g,x){
  var p=_esInScheda(g,x);if(!p||g.esercizi.indexOf(p)<0)return null;
  var gr=p.supersetGroup;
  if(gr&&g.esercizi.some(function(z){return z!==p&&z.supersetGroup===gr;}))return null;
  return p;
}
// Esercizio con i pesi dell'allenamento -> esercizio della scheda (com'e' adesso: serie, riscaldamento, drop, ...)
function _aggInScheda(e,id,agg){
  var w=e.warmupSerie||[],ns=e.serie.length,rep=(e.target&&e.target.rep)||'',mode=(e.target&&e.target.repMode)||'uniform';
  if(mode==='per_serie'&&rep.indexOf(',')>=0){var r=rep.split(',');while(r.length<ns)r.push(r[r.length-1]);rep=r.slice(0,ns).join(',');}
  var wr=(agg&&agg.warmupRep)||e.warmupRep||(w[0]&&+w[0].rep>0?String(w[0].rep):'10');
  return {id:id,nome:e.nome,presa:e.presa||'',serie:ns,corpoLibero:!!e.corpoLibero,passo:+e.passo||0,
    rep:rep,repMode:mode,recupero:+e.recupero||0,note:agg?String(agg.nota||''):'',obiettivo:+e.obiettivo||0,
    contrPeak:!!e.contrPeak,contrPeakSec:e.contrPeakSec||2,contrPeakConfig:e.contrPeakConfig||null,
    warmupEnabled:w.length>0,warmupCount:w.length,warmupRep:String(wr),warmupRecupero:e.warmupRecupero||45,warmupPreRest:e.warmupPreRest||90,
    dropset:!!e.dropset,dropsetConfig:e.dropsetConfig||null};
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
    var ei=+m[2],a=+m[3],e=_sess&&_sess.esercizi[ei];if(!e||isCardio(e)||isStretch(e)||e.modo==='tempo')return;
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
