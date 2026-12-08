// GymBoard — Benvenuto: schermata della prima apertura (installazione, livello, recupero, serie, settimana, dati)
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// BENVENUTO — solo alla prima apertura (S.settings.benvenuto, messo da load() quando non c'e' nessun dato).
// Prima di tutto, solo se aperta dal browser (non dall'icona sulla Home): come installarla (passi per iPhone o
// Android, scelti con un controllo a due voci: all'inizio quello del telefono, dal computer iPhone). Non si salta: "Ho capito"
// si attiva dopo 6 secondi (BV_ATTESA). Poi pagina 0: come funziona; 1: il livello (Principiante o Avanzato, v57: nessuno gia'
// scelto, si sceglie per forza: senza, "Continua" resta spento e "Salta" porta qui); 2: il recupero (tempo, timer in alto o a
// tutto schermo); 3: le serie (spunta a mano o da sola; esercizi uno alla volta o tutti aperti, solo in Avanzato);
// 4: la tua settimana (obiettivo settimanale); 5: i tuoi dati (senza account restano solo qui; con l'account anche online:
// "Crea un account", facoltativo, anche dopo).
// Solo domande a cui si risponde senza conoscere l'app: il resto ha gia' valori di base sensati (Impostazioni).
// "Salta" (in alto, in ogni pagina dopo la scelta del livello) chiude subito: tiene le scelte gia' fatte nelle pagine viste, il resto resta di base
// (i campi partono dai valori di base); "Crea la tua scheda" (ultima pagina) salva e apre il foglio del primo giorno.
// ══════════════════════════════════════════
var _bvN=0,_bvG=3,_bvFsOn=false,_bvSpOn=false,_bvUno=true,_bvLiv='',_bvAtt=null,BV_PAGINE=6,BV_ATTESA=6;
// app aperta dall'icona della schermata Home (iPhone: navigator.standalone; altri: display-mode)
function _bvInstallata(){try{return window.navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches;}catch(e){return false;}}
// sistema del telefono, per i passi dell'installazione: 'ios', 'and' (Android) o '' (computer: si parte da iPhone)
function _bvOs(){
  var ua=navigator.userAgent||'';
  if(/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1))return 'ios';
  return /Android/i.test(ua)?'and':'';
}
function bvMostra(){
  var el=document.getElementById('benvenuto');if(!el||!S.settings||S.settings.benvenuto!==true)return;
  var st=S.settings;
  document.getElementById('bv-rest-w').innerHTML=minSecHTML('bv-rest',st.restTimer||90,'','Recupero');
  _bvFs(st.fullscreenOnRest===true);
  _bvEs(st.esChiudibili!==false&&st.esChiudiAuto!==false);
  _bvSp(st.autoSpunta===true);
  _bvSett(st.streakMinDays||3);
  _bvLivScegli('');
  el.hidden=false;document.body.classList.add('bv-on');
  try{_nvVista();}catch(e){}   // l'account lo spiega gia' il benvenuto: niente schermata delle novita'
  if(_bvInstallata())bvVai(0);else _bvInst();
  requestAnimationFrame(function(){el.classList.add('on');});
}
// pagina "Installa": senza Salta, Indietro e pallini; il pulsante conta i secondi e poi diventa "Ho capito"
function _bvInst(){
  _bvN=-1;
  var el=document.getElementById('benvenuto'),b=document.getElementById('bv-avanti'),t=BV_ATTESA;
  el.classList.add('inst');
  _bvOsScegli(_bvOs()||'ios');
  document.querySelectorAll('#benvenuto .bv-pg').forEach(function(p){p.classList.toggle('on',p.dataset.n==='-1');});
  var conta=function(){
    if(t>0){b.disabled=true;b.textContent='Ho capito ('+t+')';t--;_bvAtt=setTimeout(conta,1000);}
    else{b.disabled=false;b.textContent='Ho capito';_bvAtt=null;}
  };
  clearTimeout(_bvAtt);conta();
  var h=document.getElementById('bv-ti');if(h)h.focus({preventScroll:true});
}
// iPhone o Android (controllo a due voci della pagina Installa): si vedono solo i passi di quel telefono
function _bvOsScegli(os){
  os=os==='and'?'and':'ios';
  var el=document.getElementById('benvenuto');el.classList.toggle('os-ios',os==='ios');el.classList.toggle('os-and',os==='and');
  document.querySelectorAll('#benvenuto .bv-seg .vol-btn').forEach(function(b){var on=b.dataset.os===os;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false');});
}
function bvVai(n){
  _bvN=Math.max(0,Math.min(BV_PAGINE-1,n));
  clearTimeout(_bvAtt);_bvAtt=null;
  var el=document.getElementById('benvenuto');el.classList.remove('inst');
  document.getElementById('bv-avanti').disabled=_bvN===1&&!_bvLiv;
  document.getElementById('bv-salta').style.visibility=_bvN===1&&!_bvLiv?'hidden':'';
  document.querySelectorAll('#benvenuto .bv-pg').forEach(function(p){p.classList.toggle('on',+p.dataset.n===_bvN);});
  document.querySelectorAll('#benvenuto .bv-dots i').forEach(function(d,i){d.classList.toggle('on',i===_bvN);});
  document.getElementById('bv-avanti').textContent=_bvN===BV_PAGINE-1?'Crea la tua scheda':'Continua';
  document.getElementById('bv-ind').style.visibility=_bvN?'':'hidden';
  _bvAccUI();
  var sc=document.querySelector('#benvenuto .bv-sc');if(sc)sc.scrollTop=0;
  var t=document.querySelector('#benvenuto .bv-pg.on .bv-t');if(t)t.focus({preventScroll:true});
}
function bvAvanti(){
  if(_bvN<0){if(!_bvAtt)bvVai(0);return;}
  if(_bvN<BV_PAGINE-1)return bvVai(_bvN+1);
  bvFine();go('scheda');setTimeout(function(){openGiorno('');},320);
}
function _bvFs(on){
  _bvFsOn=!!on;
  document.querySelectorAll('#benvenuto .bv-fsopt').forEach(function(b){var y=(b.dataset.fs==='1')===_bvFsOn;b.classList.toggle('on',y);b.setAttribute('aria-checked',y?'true':'false');});
}
// "Si segnano da sole" = spunta automatica (autoSpunta)
function _bvSp(on){
  _bvSpOn=!!on;
  document.querySelectorAll('#benvenuto .bv-spopt').forEach(function(b){var y=(b.dataset.sp==='1')===_bvSpOn;b.classList.toggle('on',y);b.setAttribute('aria-checked',y?'true':'false');});
}
// "Uno alla volta" = esercizi da aprire e chiudere + chiusura automatica; "Tutti aperti" = non si chiudono
function _bvEs(uno){
  _bvUno=!!uno;
  document.querySelectorAll('#benvenuto .bv-esopt').forEach(function(b){var y=(b.dataset.es==='1')===_bvUno;b.classList.toggle('on',y);b.setAttribute('aria-checked',y?'true':'false');});
}
// livello del profilo: nessuno all'inizio; in Principiante la domanda sugli esercizi non c'e' (valgono quelli di base)
function _bvLivScegli(v){
  _bvLiv=v==='principiante'||v==='avanzato'?v:'';
  document.querySelectorAll('#benvenuto .bv-livopt').forEach(function(b){var on=b.dataset.liv===_bvLiv;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false');});
  document.querySelectorAll('#benvenuto .bv-es-av').forEach(function(x){x.hidden=_bvLiv==='principiante';});
  if(_bvN===1){document.getElementById('bv-avanti').disabled=!_bvLiv;document.getElementById('bv-salta').style.visibility=_bvLiv?'':'hidden';}
}
// allenamenti a settimana: elenco con la spunta, come nelle scelte dell'iPhone
function _bvSett(n){
  _bvG=n>=1&&n<=5?n:3;
  document.querySelectorAll('#benvenuto .bv-gopt').forEach(function(b){var on=+b.dataset.v===_bvG;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false');});
}
// ultima pagina: "Crea un account", oppure (creato) "Account creato: nome"
function _bvAccUI(){
  var on=typeof _syAttivo==='function'&&_syAttivo(),b=document.getElementById('bv-acc-crea'),k=document.getElementById('bv-acc-ok'),h=document.querySelector('#benvenuto .bv-acc-h');
  if(!b||!k)return;
  b.hidden=on;k.hidden=!on;if(h)h.hidden=on;
  k.innerHTML=on?ic('check')+'<span>Account creato: <b>'+esc(_syLeggi().u)+'</b></span>':'';
}
// "Crea la tua scheda" e "Salta" salvano allo stesso modo: le scelte non toccate hanno i valori di base
function bvFine(){
  if(!_bvLiv){bvVai(1);return;}   // il livello si sceglie sempre
  var st=S.settings;
  st.livello=_bvLiv;
  var r=minSecVal('bv-rest');if(r>0&&r<=3600){st.restTimer=r;_lastPreset=r;_restSec=r;_restTotal=r;}
  st.fullscreenOnRest=_bvFsOn;
  st.autoSpunta=_bvSpOn;
  if(_bvLiv==='avanzato'){st.esChiudibili=_bvUno;if(_bvUno)st.esChiudiAuto=true;}
  st.streakMinDays=_bvG;
  delete st.benvenuto;save();
  try{renderAll();}catch(e){}
  _bvChiudi();
}
function _bvChiudi(){
  var el=document.getElementById('benvenuto');clearTimeout(_bvAtt);_bvAtt=null;
  if(el){el.classList.remove('on');document.body.classList.remove('bv-on');setTimeout(function(){el.hidden=true;},300);}
}
// "Hai gia' un backup? Ripristinalo" (pagina Come funziona): per chi cambia telefono o ha cancellato i dati.
// Ripristinato il backup, il benvenuto si chiude da solo (_bkRipristina) e restano le impostazioni del backup.
function bvRipristina(){var i=document.getElementById('import-file-input');if(i)i.click();}
