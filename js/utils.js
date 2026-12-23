// GymBoard — Funzioni di base: dialoghi di conferma, icone, date, navigazione, messaggi
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

function confirmDel(title,msg,cb,btnLabel){
  // Salva i modal aperti PRIMA di aprire la confirm (per ripristinarli se si annulla)
  const _prevOpenModals=[...document.querySelectorAll('.mo.open')].map(function(m){return m.id;});
  // Chiude tutti i modal aperti così mo-confirm è sempre visibile in cima
  _moChiudiSotto();
  document.getElementById('confirm-title').textContent=title;
  document.getElementById('confirm-msg').textContent=msg;
  var _okBtn=document.getElementById('confirm-ok');
  if(_okBtn){
    _okBtn.textContent=btnLabel||'Elimina';
    _okBtn.classList.toggle('destructive',!btnLabel||/^(Elimina|Conferma|Svuota|Ripristina|Esci|Togli)$/.test(btnLabel));   // in rosso: azioni che tolgono o sostituiscono dati
  }
  document.getElementById('confirm-ok').onclick=function(){closeMo();cb();};
  document.getElementById('confirm-cancel').onclick=function(){
    document.getElementById('mo-confirm').classList.remove('open');
    // Ripristina i modal che erano aperti prima della confirm
    _prevOpenModals.forEach(function(mid){
      if(mid!=='mo-confirm'){var el=document.getElementById(mid);if(el)el.classList.add('open');}
    });
  };
  openMo('mo-confirm');
}
// ── Dimensione del testo scelta sull'iPhone (Impostazioni dell'iPhone › Schermo e luminosita' › Dimensioni testo, v65) ──
// Safari la dice con il carattere di sistema "-apple-system-body": 17 px = normale, di piu' = testo piu' grande. I testi fino a
// 20 px crescono con lei (--ts, vedi css/01); mai piu' piccoli di adesso, e fino a TS_MAX perche' le righe ci stiano ancora
// (meno sugli schermi stretti). Dove non c'e' (Android, computer) resta 1.
var _ts=1,TS_MAX=1.35,TS_MAX_STRETTO=1.2;
function _tsIphone(){
  if(!(window.CSS&&CSS.supports&&CSS.supports('font','-apple-system-body')))return 17;
  var s=document.createElement('span');s.style.cssText='font:-apple-system-body;position:absolute;visibility:hidden;';s.textContent='A';
  document.body.appendChild(s);var n=parseFloat(getComputedStyle(s).fontSize);document.body.removeChild(s);
  return n||17;
}
// true se e' cambiata (all'apertura e tornando nell'app)
function _testoIphone(){
  var n=Math.round(Math.max(1,Math.min(window.innerWidth<370?TS_MAX_STRETTO:TS_MAX,_tsIphone()/17))*100)/100;
  if(n===_ts)return false;
  _ts=n;document.documentElement.style.setProperty('--ts',n);return true;
}
// ══════════════════════════════════════════
// ICONE (tratti semplici, stile SF Symbols) + ESCAPE TESTO
// ══════════════════════════════════════════
var _IC={
  home:'<path d="M3.5 10.5 12 3.8l8.5 6.7"/><path d="M5.5 9v10.2c0 .7.6 1.3 1.3 1.3H10v-5.5h4v5.5h3.2c.7 0 1.3-.6 1.3-1.3V9"/>',
  list:'<rect x="5" y="3.8" width="14" height="17" rx="2.6"/><path d="M9 9h6M9 13h6M9 17h3.5"/>',
  cal:'<rect x="3.8" y="5" width="16.4" height="15.2" rx="2.6"/><path d="M3.8 10h16.4M8.2 3v4M15.8 3v4"/>',
  chart:'<path d="M5 20v-6.5M12 20V5M19 20v-10"/>',
  gear:'<path d="M4 7h9.5M17.5 7H20M4 17h3M11 17h9"/><circle cx="15.5" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  play:'<path d="M8 5.6v12.8a.9.9 0 0 0 1.4.8l10-6.4a.9.9 0 0 0 0-1.5l-10-6.4a.9.9 0 0 0-1.4.7z" fill="currentColor" stroke="none"/>',
  chev:'<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  search:'<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.6 4.6"/>',
  info:'<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.2"/><circle cx="12" cy="7.9" r=".4" fill="currentColor"/>',
  back:'<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  user:'<circle cx="12" cy="8.3" r="3.8"/><path d="M4.8 19.6c1.1-3.4 3.9-5.1 7.2-5.1s6.1 1.7 7.2 5.1"/>',
  bell:'<path d="M6.4 16.6V11a5.6 5.6 0 0 1 11.2 0v5.6l1.6 1.9H4.8z"/><path d="M10 20.6a2.2 2.2 0 0 0 4 0"/>',
  sun:'<circle cx="12" cy="12" r="3.9"/><path d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.8 5.8l1.5 1.5M16.7 16.7l1.5 1.5M5.8 18.2l1.5-1.5M16.7 7.3l1.5-1.5"/>',
  backup:'<path d="M12 4v10M8.2 10.4 12 14.2l3.8-3.8"/><path d="M4.6 14.6v3.3c0 .9.7 1.6 1.6 1.6h11.6c.9 0 1.6-.7 1.6-1.6v-3.3"/>',
  chevdown:'<path d="m5.5 9 6.5 6.5L18.5 9"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  pencil:'<path d="M14.5 5.5 18.5 9.5M4.5 19.5l1-4.2L16 4.8a1.9 1.9 0 0 1 2.7 0l.5.5a1.9 1.9 0 0 1 0 2.7L8.7 18.5z"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  skip:'<path d="M5.5 6.2v11.6l8.5-5.8z" fill="currentColor" stroke="none"/><path d="M17.5 6v12"/>',
  expand:'<path d="M14.5 4.5h5v5M9.5 19.5h-5v-5M19.5 4.5l-6 6M4.5 19.5l6-6"/>',
  timer:'<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.8l2.4 1.6M10 3h4"/>',
  bolt:'<path d="M13.5 3 5.5 13.5h6l-1 7.5 8-10.5h-6z"/>',
  scale:'<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M8.6 10.6a3.4 3.4 0 0 1 6.8 0"/><path d="m12 10.6 1.3-1.8"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  flame:'<path d="M12 3.2c.6 3.3 4.8 5 4.8 10.1a4.8 4.8 0 0 1-9.6 0c0-2.5 1.4-4 2.5-5.1.3 1.7 1 2.7 2.1 3.1-.2-3 .9-5.6.2-8.1z"/>',
  down:'<path d="M12 5v14M6.5 13.5 12 19l5.5-5.5"/>',
  up:'<path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/>',
  trofeo:'<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6.2H5.2v1.3a3 3 0 0 0 2.6 3M16.5 6.2h2.3v1.3a3 3 0 0 1-2.6 3M12 14v3.6M8.6 20.2h6.8"/>',
  ciclo:'<path d="M4.6 11.2A7.5 7.5 0 0 1 17.6 7l1.9 2"/><path d="M19.5 4.5V9H15"/><path d="M19.4 12.8A7.5 7.5 0 0 1 6.4 17l-1.9-2"/><path d="M4.5 19.5V15H9"/>',
  cuore:'<path d="M12 19.6s-7.6-4.6-7.6-10A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.6 2.5c0 5.4-7.6 10-7.6 10z"/>',
  stretch:'<circle cx="12" cy="5.4" r="1.9"/><path d="M5.8 3.4 9.4 9.6h5.2l3.6-6.2M12 9.6v5M12 14.6l-3.6 6M12 14.6l3.6 6"/>',
  trash:'<path d="M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.9 12.2c.1.7.6 1.3 1.4 1.3h5.8c.8 0 1.3-.6 1.4-1.3L17.2 7"/>'
};
// Foto profilo: solo immagini salvate dall'app (data URL JPEG/PNG/WebP, dimensione limitata)
function fotoOk(f){return typeof f==='string'&&f.length<600000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(f);}
// Avatar: la foto se c'e', altrimenti le iniziali del nome (o la sagoma), come sull'iPhone
function renderAvatar(el,foto,nome){
  if(!el)return;
  el.textContent='';el.classList.toggle('has-foto',fotoOk(foto));
  if(fotoOk(foto)){var im=document.createElement('img');im.alt='';im.src=foto;el.appendChild(im);return;}
  var p=String(nome||'').trim().split(/\s+/).filter(Boolean);
  var ini=p.length?(p[0].charAt(0)+(p.length>1?p[p.length-1].charAt(0):'')).toUpperCase():'';
  if(ini)el.textContent=ini;else el.innerHTML=ic('user');
}
// ── Tempo a minuti e secondi, come il Timer dell'iPhone ──
// Il valore e' in una "pillola" (es. 1:30, 45 s, 2 min); toccandola si apre un foglio con due rotelle (minuti e secondi).
function fmtMinSec(sec){sec=Math.max(0,Math.round(+sec||0));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
// Durata scritta in un solo modo in tutta l'app: "30 s", "45 s", "1 min", "1:30", "2 min", "7:35"
// (i conti alla rovescia restano "02:30", come un orologio)
function fmtDur(sec){sec=Math.max(0,Math.round(+sec||0));var m=Math.floor(sec/60),s=sec%60;return !m?s+' s':!s?m+' min':m+':'+String(s).padStart(2,'0');}
function _minSecLbl(sec){var m=Math.floor(sec/60),s=sec%60;return (m?m+(m===1?' minuto':' minuti'):'')+(m&&s?' e ':'')+(s||!m?s+(s===1?' secondo':' secondi'):'');}
// onch: nome di una funzione da chiamare quando il valore cambia (senza parentesi)
function minSecHTML(id,sec,onch,lbl){
  sec=Math.max(0,Math.round(+sec||0));
  return '<button type="button" class="ms-btn" id="'+esc(id)+'" data-sec="'+sec+'" data-lbl="'+esc(lbl||'Tempo')+'"'+(onch?' data-onch="'+esc(onch)+'"':'')+
    ' onclick="msApri(this)" aria-label="'+esc(lbl||'Tempo')+': '+_minSecLbl(sec)+'">'+fmtDur(sec)+'</button>';
}
function minSecVal(id){var b=document.getElementById(id);return b?(parseInt(b.dataset.sec,10)||0):0;}
var TP_H=34,TP_MAXM=15;   // altezza di una riga della rotella; minuti massimi
var _tp=null;             // pillola che ha aperto le rotelle
function msApri(btn){
  _tp=btn;
  var el=document.getElementById('tpick');
  if(!el){
    el=document.createElement('div');el.id='tpick';el.className='tp';
    el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','tp-t');
    var col=function(id,n,u,lbl){var h='';for(var i=0;i<n;i++)h+='<div class="tp-i" data-v="'+i+'">'+i+'</div>';
      return '<div class="tp-col tp-c-'+id+'"><div class="tp-w" id="'+id+'" tabindex="0" role="spinbutton" aria-label="'+lbl+'" aria-valuemin="0" aria-valuemax="'+(n-1)+'"><div class="tp-pad"></div>'+h+'<div class="tp-pad"></div></div>'+
        '<input class="tp-in" id="'+id+'-in" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" aria-label="Scrivi i '+lbl.toLowerCase()+'"/>'+
        '<span class="tp-u" aria-hidden="true">'+u+'</span></div>';};
    el.innerHTML='<div class="tp-bg" data-tp="no"></div><div class="tp-sh">'+
      '<div class="sh-h"><button class="sh-l" type="button" data-tp="no">Annulla</button><div class="sh-t" id="tp-t"></div><button class="sh-r" type="button" data-tp="ok">Fine</button></div>'+
      '<div class="tp-body"><div class="tp-band" aria-hidden="true"></div>'+col('tp-m',TP_MAXM+1,'min','Minuti')+col('tp-s',60,'s','Secondi')+'</div>'+
      '<div class="tp-hint">Tocca il numero al centro per scriverlo</div></div>';
    document.body.appendChild(el);
    el.addEventListener('click',function(e){
      var a=e.target.closest('[data-tp]');if(a){if(a.dataset.tp==='ok')_tpOk();else _tpChiudi();return;}
      var it=e.target.closest('.tp-i');
      if(it){if(it.classList.contains('sel'))_tpScrivi(it.parentNode);else _tpVai(it.parentNode,+it.dataset.v,true);}
    });
    // scrittura a mano: solo cifre; dai minuti si passa da soli ai secondi
    ['tp-m','tp-s'].forEach(function(id){
      var inp=document.getElementById(id+'-in'),w=document.getElementById(id);
      inp.addEventListener('input',function(){
        inp.value=inp.value.replace(/\D/g,'').slice(0,2);var v=inp.value;
        if(id==='tp-m'&&(v.length===2||(v.length===1&&+v>1)))_tpScrivi(document.getElementById('tp-s'));
        else if(id==='tp-s'&&v.length===2)inp.blur();
      });
      inp.addEventListener('keydown',function(e){
        if(e.key==='Enter'){e.preventDefault();if(id==='tp-m')_tpScrivi(document.getElementById('tp-s'));else inp.blur();}
      });
      inp.addEventListener('blur',function(){_tpFissa(w);});
    });
    // con la tastiera aperta il foglio sta sopra la tastiera: _moTastiera (posizione, mai transform: vedi li')
    ['tp-m','tp-s'].forEach(function(id){
      var w=document.getElementById(id),raf=0;
      w.addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(function(){raf=0;_tpDisegna(w);});},{passive:true});
      w.addEventListener('keydown',function(e){
        var v=_tpVal(w);
        if(e.key==='ArrowUp'){e.preventDefault();_tpVai(w,v-1,true);}
        else if(e.key==='ArrowDown'){e.preventDefault();_tpVai(w,v+1,true);}
      });
    });
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&el.classList.contains('open')){e.stopPropagation();_tpChiudi();}},true);
  }
  // data-solos: solo la rotella dei secondi (es. la notifica di prova)
  var solos=btn.dataset.solos==='1',sec=parseInt(btn.dataset.sec,10)||0,m=solos?0:Math.min(TP_MAXM,Math.floor(sec/60)),s=sec%60;
  el.classList.toggle('solos',solos);
  document.getElementById('tp-t').textContent=btn.dataset.lbl||'Tempo';
  el.classList.add('open');
  var ae=document.activeElement;if(ae&&ae.blur&&ae!==document.body)ae.blur();
  requestAnimationFrame(function(){
    _tpVai(document.getElementById('tp-m'),m,false);_tpVai(document.getElementById('tp-s'),s,false);
    var w=document.getElementById(solos?'tp-s':'tp-m');if(w)w.focus({preventScroll:true});
  });
}
function _tpVal(w){return Math.max(0,Math.min(w.querySelectorAll('.tp-i').length-1,Math.round(w.scrollTop/TP_H)));}
function _tpVai(w,v,anim){
  var n=w.querySelectorAll('.tp-i').length;v=Math.max(0,Math.min(n-1,v));
  if(anim&&w.scrollTo)w.scrollTo({top:v*TP_H,behavior:'smooth'});else w.scrollTop=v*TP_H;
  _tpDisegna(w);
}
// effetto rotella: le righe lontane dal centro si inclinano e sbiadiscono
function _tpDisegna(w){
  var st=w.scrollTop,items=w.querySelectorAll('.tp-i'),v=_tpVal(w);
  items.forEach(function(it,i){
    var d=i-st/TP_H,ad=Math.min(Math.abs(d),4);
    it.style.transform='rotateX('+(-Math.max(-75,Math.min(75,d*21)))+'deg)';
    it.style.opacity=String(Math.max(0.18,1-ad*0.27));
    it.classList.toggle('sel',i===v);
  });
  if(w.getAttribute('aria-valuenow')!==String(v)){
    w.setAttribute('aria-valuenow',v);w.setAttribute('aria-valuetext',v+(w.id==='tp-m'?' minuti':' secondi'));
  }
}
// Tocco sul numero al centro: si scrive a mano (tastiera numerica); il numero diventa arancione
function _tpScrivi(w){
  var col=w.parentNode,inp=document.getElementById(w.id+'-in');if(!inp)return;
  // l'altra rotella, se si stava scrivendo li', tiene il numero scritto
  document.querySelectorAll('#tpick .tp-col.edit').forEach(function(c){if(c!==col)_tpFissa(c.querySelector('.tp-w'));});
  inp.value='';inp.placeholder=String(_tpVal(w));col.classList.add('edit');inp.focus();
}
// Fine della scrittura: il numero scritto (entro i limiti) diventa il valore della rotella
function _tpFissa(w){
  var col=w.parentNode,inp=document.getElementById(w.id+'-in');
  if(!col.classList.contains('edit'))return;
  col.classList.remove('edit');
  if(inp.value!==''){var max=w.querySelectorAll('.tp-i').length-1;_tpVai(w,Math.min(max,parseInt(inp.value,10)||0),false);}
  inp.value='';
}
function _tpChiudi(){
  var el=document.getElementById('tpick');if(el)el.classList.remove('open');
  document.querySelectorAll('#tpick .tp-col.edit').forEach(function(c){c.classList.remove('edit');});
  var sh=el&&el.querySelector('.tp-sh');if(sh)sh.style.transform='';
  if(_tp&&_tp.focus)_tp.focus({preventScroll:true});
  _tp=null;
}
function _tpOk(){
  if(!_tp)return _tpChiudi();
  ['tp-m','tp-s'].forEach(function(id){_tpFissa(document.getElementById(id));});   // numero scritto e non ancora confermato
  var m=_tpVal(document.getElementById('tp-m')),s=_tpVal(document.getElementById('tp-s')),sec=m*60+s,b=_tp;
  b.dataset.sec=sec;
  // data-zero: testo al posto di "0 s" (es. "Senza tempo"); data-fisso: pulsante con un testo suo (es. "Invia una notifica di prova"), che non diventa il tempo scelto
  if(b.dataset.fisso!=='1'){var bv=b.querySelector('.ms-v');(bv||b).textContent=!sec&&b.dataset.zero?b.dataset.zero:fmtDur(sec);b.setAttribute('aria-label',(b.dataset.lbl||'Tempo')+': '+_minSecLbl(sec));}
  _tpChiudi();
  var f=b.dataset.onch;if(f&&typeof window[f]==='function')window[f]();
}
function ic(n){return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+(_IC[n]||'')+'</svg>';}
function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
// Testo dentro un onclick="f('...')": protetto prima come stringa JavaScript, poi come attributo HTML
// (apostrofi, virgolette, barre, a capo e < > non possono uscire dalla stringa)
function jsArg(v){return esc(String(v==null?'':v).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/[\r\n\u2028\u2029]/g,' '));}
// Numeri con la virgola (pesi): campi di testo con la tastiera decimale, non type="number". In Chromium (Android, computer)
// un campo numerico perde la virgola a seconda della lingua del sistema: "80,5" diventava 805. Si accettano virgola e
// punto; nel campo solo cifre e un separatore, al massimo due decimali (data-dec: lo fa da sola avvio.js a ogni tasto).
function _numIn(el){var v=String(el.value).replace(/[^\d.,]/g,''),i=v.search(/[.,]/);if(i>=0)v=v.slice(0,i+1)+v.slice(i+1).replace(/[.,]/g,'').slice(0,2);v=v.slice(0,8);if(v!==el.value)el.value=v;return v;}
function _intIn(el){var v=String(el.value).replace(/(\d)[.,]\d+/g,'$1').replace(/[.,]/g,'');if(v!==el.value)el.value=v;return v;}
// testo -> numero (NaN se vuoto o non valido)
function _numVal(v){var t=String(v==null?'':v).trim().replace(',','.');return /^\d*\.?\d+$|^\d+\.$/.test(t)?parseFloat(t):NaN;}
// numero -> testo del campo, con la virgola (62.5 -> "62,5"; vuoto resta vuoto)
function _kgIn(v){return v===''||v==null?'':String(v).replace('.',',');}
// fino a due decimali, come si scrivono (81,25 resta 81,25: dischi da 1,25 kg); 62.50 -> "62,5"
function fmtKg(v){var n=+v;if(!isFinite(n))return '';return (Math.round(n*100)/100).toString().replace('.',',');}
// peso corporeo, IMC e numeri calcolati: un decimale, come una bilancia (104,95 -> 105)
function fmtKg1(v){var n=+v;if(!isFinite(n))return '';return (Math.round(n*10)/10).toString().replace('.',',');}
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
// ── Submit lock globale (anti-double-submit) ──
var _submitLock=false;
function _lockSubmit(btn){
  if(_submitLock)return false;
  _submitLock=true;
  if(btn){btn.disabled=true;btn._origTxt=btn.textContent;btn.textContent='...';}
  setTimeout(function(){
    _submitLock=false;
    if(btn&&btn._origTxt!==undefined){btn.disabled=false;btn.textContent=btn._origTxt;}
  },700);
  return true;
}
// il pulsante torna subito com'era (campo mancante, o si salva un altro esercizio)
function _sbloccaSalva(btn){_submitLock=false;if(btn){btn.disabled=false;btn.textContent=btn._origTxt||'Salva';}}
// Chiave composita esercizio (nome + presa opzionale)
function esKey(nome,presa){return (nome||'').trim().toLowerCase()+(presa?'|'+(presa||'').trim().toLowerCase():'');}
function esLabel(nome,presa){return (nome||'').trim()+(presa?' ('+(presa||'').trim()+')':'');}
// Data locale YYYY-MM-DD (toISOString usa UTC: dopo mezzanotte darebbe il giorno prima)
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
const today=()=>ymd(new Date());
const fmtSec=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
function fmtData(d){
  try{const dd=new Date(d+'T12:00:00');const g=['Dom','Lun','Mar','Mer','Gio','Ven','Sab'];const m=['Gen','Feb','Mar','Apr','Mag','Giu','Lug','Ago','Set','Ott','Nov','Dic'];return g[dd.getDay()]+' '+dd.getDate()+' '+m[dd.getMonth()];}catch(e){return d;}
}
function relDate(ds){
  var a=new Date(ds+'T12:00:00');var b=new Date();b.setHours(12,0,0,0);
  var diff=Math.round((b-a)/86400000);
  if(diff<=0)return 'oggi';if(diff===1)return 'ieri';if(diff<7)return diff+' giorni fa';
  if(diff<14)return 'una settimana fa';if(diff<30)return Math.floor(diff/7)+' settimane fa';
  if(diff<365){var m=Math.floor(diff/30);return m===1?'un mese fa':m+' mesi fa';}
  var y=Math.floor(diff/365);return y===1?'un anno fa':y+' anni fa';
}
// ── Tipi di esercizio nella scheda ──
// Un giorno contiene esercizi normali, cardio ({tipo:'cardio', minuti, parametri:[{nome,unita,valore}]}) e circuiti
// ({tipo:'circuito', giri, pausaEs, pausaGiro, esercizi:[{id,nome,presa,modo:'rip'|'tempo',rep,sec}]}).
// esPiatti: tutti gli esercizi del giorno in un solo elenco (quelli dei circuiti al loro posto, cardio compresi).
function esPiatti(g){
  var o=[];
  ((g&&g.esercizi)||[]).forEach(function(e){
    if(!e)return;
    if(e.tipo==='circuito')(e.esercizi||[]).forEach(function(m){if(m)o.push(m);});else o.push(e);
  });
  return o;
}
function isCardio(e){return !!e&&e.tipo==='cardio';}
// Parametri del cardio pronti da scegliere (nome e sigla); se ne possono aggiungere di propri
var CARDIO_PARAM=[['Velocit\u00e0','km/h'],['Pendenza','%'],['Livello',''],['Resistenza',''],['Ritmo','RPM'],['Distanza','km'],['Calorie','kcal'],['Frequenza cardiaca','bpm'],['Potenza','W']];
// "Velocita' 10 km/h" (testo semplice: va protetto con esc() prima di metterlo nella pagina)
function fmtParam(p,v){return String(p.nome||'')+'\u00a0'+String(v)+(p.unita?'\u00a0'+String(p.unita):'');}
// Riassunto del cardio: "20 min · Velocita' 10 km/h · Pendenza 5 %"
function cardioRiassunto(min,par){
  var t=[];if(+min>0)t.push((+min)+'\u00a0min');
  (par||[]).forEach(function(p){if(p&&p.nome&&String(p.valore==null?'':p.valore).trim()!=='')t.push(fmtParam(p,p.valore));});
  return t.join(' \u00B7 ');
}
function getScheda(o){
  o=o||S;
  if(!o.programmi||!o.programmi.length)return o.scheda||[];
  var _p=o.programmi.find(p=>p.id===o.programmaAttivoId);
  return (_p&&_p.scheda)||o.scheda||[];
}
function setScheda(val){
  if(S.programmi&&S.programmi.length){
    var _p=S.programmi.find(p=>p.id===S.programmaAttivoId);
    if(_p){_p.scheda=val;S.scheda=val;}
  }else{S.scheda=val;}
}
function giornoById(id){return getScheda().find(g=>g.id===id)||null;}
// Solo per mostrare lo storico: cerca il giorno anche negli altri programmi
function giornoAnyById(id){
  var g=giornoById(id);if(g)return g;
  for(var i=0;i<(S.programmi||[]).length;i++){var f=(S.programmi[i].scheda||[]).find(x=>x.id===id);if(f)return f;}
  return null;
}
// Sessioni dalla piu' recente: ordinate una sola volta e riusate finche' i dati non cambiano
// (save() incrementa _dataVer). Array in sola lettura: non modificarlo.
var _dataVer=0,_sortCache={ref:null,len:-1,ver:-1,arr:[]};
function _sessByDateDesc(){
  var c=_sortCache;
  if(c.ref!==S.sessioni||c.len!==S.sessioni.length||c.ver!==_dataVer){
    c.arr=_perDataDesc(S.sessioni);
    c.ref=S.sessioni;c.len=S.sessioni.length;c.ver=_dataVer;
  }
  return c.arr;
}
// Dalla piu' recente; nello stesso giorno l'ultima salvata prima (ora del salvataggio `ora`; senza, la posizione nell'elenco).
// Date AAAA-MM-GG: confronto diretto, piu' veloce.
function _perDataDesc(list){
  return list.map(function(s,i){return {s:s,i:i};}).filter(function(x){return x.s&&x.s.data;})
    .sort(function(a,b){return a.s.data<b.s.data?1:a.s.data>b.s.data?-1:(+a.s.ora&&+b.s.ora&&a.s.ora!==b.s.ora)?b.s.ora-a.s.ora:b.i-a.i;}).map(function(x){return x.s;});
}
// Massimale stimato di una serie (Epley); con 1 ripetizione e' il peso stesso; oltre 15 ripetizioni non e' affidabile: 0
function rmStima(peso,rep){
  var p=+peso,r=parseFloat(String(rep));
  if(!(p>0)||!(r>=1)||r>15)return 0;
  return r===1?p:p*(1+r/30);
}
// Volume (kg x ripetizioni) di un esercizio: serie fatte, non di riscaldamento, piu' i loro drop fatti.
// Unico calcolo per Storico, Progressi, Calendario e riepilogo: stesso numero ovunque.
function esVolume(e){
  var v=0;
  (e.serie||[]).forEach(function(s){
    if(!s.completata||s.warmup)return;
    if(+s.peso>0)v+=(+s.peso)*(parseFloat(s.rep)||0);   // i drop contano anche se la serie principale e' senza peso
    (s.drops||[]).forEach(function(d){if(d.completata&&+d.peso>0)v+=(+d.peso)*(parseFloat(d.rep)||0);});
  });
  return v;
}
function sessVolume(sess){return (sess.esercizi||[]).reduce(function(a,e){return a+esVolume(e);},0);}
function lastSessForGiorno(gId){
  return _sessByDateDesc().find(s=>s.schedaId===gId)||null;
}
// ── Programmi: da quali programmi prendere record, "Ultima volta" e grafici (foglio del programma) ──
// storico: 'proprio' (o assente, programmi di prima) = solo questo programma; 'condiviso' = tutti i programmi,
// anche quelli futuri e gli allenamenti di programmi eliminati; 'scelti' = questo + quelli in fonti[] (id).
// Un allenamento appartiene al programma salvato con lui (programmaId, dalla v45) o, se manca, a quello che contiene
// il suo giorno; quelli di giorni o programmi eliminati prima della v45 non appartengono a nessuno (solo "tutti").
function _progAttivo(){return (S.programmi||[]).find(function(p){return p.id===S.programmaAttivoId;})||null;}
function _progMappaGiorni(){var m={};(S.programmi||[]).forEach(function(p){(p.scheda||[]).forEach(function(g){if(g&&g.id&&!m[g.id])m[g.id]=p.id;});});return m;}
function _progDiSess(sess,mg){return (sess&&(sess.programmaId||(mg||_progMappaGiorni())[sess.schedaId]))||'';}
// programmi scelti ancora esistenti (un programma eliminato non conta piu', anche se era stato scelto)
function _progScelti(prog){
  var ok={};(S.programmi||[]).forEach(function(p){ok[p.id]=1;});
  return (Array.isArray(prog&&prog.fonti)?prog.fonti:[]).filter(function(id,i,a){return ok[id]&&id!==prog.id&&a.indexOf(id)===i;});
}
// null = tutti i programmi; altrimenti { id programma: 1 }
function _progFonti(prog){
  if(!prog||prog.storico==='condiviso')return null;
  var m={};m[prog.id]=1;
  if(prog.storico==='scelti')_progScelti(prog).forEach(function(id){m[id]=1;});
  return m;
}
// Allenamenti per Progressi (carichi, massimale, volume): quelli dei programmi scelti nel programma in uso.
// Con un solo programma tutti (anche quelli di giorni eliminati), come prima della v45.
function _sessProgressi(){
  if((S.programmi||[]).length<2)return S.sessioni;
  var f=_progFonti(_progAttivo());if(!f)return S.sessioni;
  var mg=_progMappaGiorni();
  return S.sessioni.filter(function(s){return f[_progDiSess(s,mg)];});
}
// ── Storico di un esercizio (dal piu' recente), secondo il programma in uso ──
// Programma "tutti" (condiviso) o "scelti": lo stesso esercizio (nome e presa) fatto in quei programmi.
// "Solo questo" (anche i programmi di prima, senza scelta): solo i suoi allenamenti, con l'esercizio della scheda
// (stesso codice) o, se non c'e', con lo stesso nome e presa.
// unione = true: anche in "Solo questo" lo stesso esercizio (codice, o nome e presa) di tutti i giorni del programma
// (per l'ultima volta con lo stesso schema, vedi _ultimaDi)
function esHistory(esId,nome,presa,unione){
  var prog=_progAttivo(),fonti=_progFonti(prog);
  var shared=!fonti||prog.storico==='scelti'||!!unione;
  var own=prog?fonti:null,mg=own?_progMappaGiorni():null;
  var key=esKey(nome,presa||''),byId=[],byName=[];
  _sessByDateDesc().forEach(function(sess){
    if(own&&!own[_progDiSess(sess,mg)])return;
    var list=sess.esercizi||[];
    // stesso esercizio piu' volte nello stesso allenamento: conta quello con serie fatte (non uno rimasto vuoto)
    var scegli=function(f){var m=list.filter(f);return m.find(function(x){return (x.serie||[]).some(function(z){return z.completata;});})||m[0]||null;};
    var ex=esId?scegli(function(x){return x.esercizioId===esId;}):null;
    if(ex){byId.push({sess:sess,ex:ex});if(shared)byName.push({sess:sess,ex:ex});return;}
    ex=scegli(function(x){return esKey(x.nome,x.presa||'')===key;});
    if(ex)byName.push({sess:sess,ex:ex});
  });
  return shared?byName:(byId.length?byId:byName);
}
// ── Schema di un esercizio: serie × ripetizioni previste (target) ──
// "Ultima volta" si confronta con l'ultima volta fatto con lo stesso schema, in qualsiasi giorno; schemi diversi
// (4 × 8 e 3 × 12) restano storie separate. Chiave: "4|8", "3|10,8,6"; ripetizioni per serie tutte uguali = come
// uniformi; spazi e trattini lunghi non contano ("8 – 10" = "8-10"). '' = schema sconosciuto.
function _schemaRip(t){
  var n=parseInt(t&&t.serie,10);if(!(n>0))return null;
  var r=t.repMode==='per_serie'?String(t.rep==null?'':t.rep).split(','):[String(t.rep==null?'':t.rep)];
  r=r.map(function(x){return x.replace(/\s+/g,'').replace(/[\u2013\u2014]/g,'-').toLowerCase();});
  if(t.repMode==='per_serie'){while(r.length<n)r.push(r[r.length-1]);r=r.slice(0,n);}
  if(r.every(function(x){return x===r[0];}))r=[r[0]];
  return {n:n,r:r};
}
function _schemaKey(t){var x=_schemaRip(t);return x?x.n+'|'+x.r.join(','):'';}
// "4 × 8", "3 × 10, 8, 6", "4 serie" (ripetizioni non scritte)
function _schemaTesto(t){
  var x=_schemaRip(t);if(!x)return '';
  var r=x.r.map(function(v){return v.replace(/-/g,'\u2013');}).join(', ');
  return r?x.n+' \u00D7 '+r:x.n+' serie';
}
// Dallo storico, solo le volte con lo stesso schema (con serie)
function _stessoSchema(hist,t){
  var k=_schemaKey(t);if(!k)return [];
  return hist.filter(function(h){return (h.ex.serie||[]).length&&_schemaKey(h.ex.target)===k;});
}
// Lo stesso esercizio (nome e presa) in tutti i programmi, dal piu' recente: per "Ultima volta" in un programma
// in cui non e' mai stato fatto (vedi startSession)
function esHistoryAltri(nome,presa){
  var key=esKey(nome,presa||''),r=[];
  _sessByDateDesc().forEach(function(sess){
    var m=(sess.esercizi||[]).filter(function(x){return x&&esKey(x.nome,x.presa||'')===key;});
    var ex=m.find(function(x){return (x.serie||[]).some(function(z){return z&&z.completata;});})||m[0];
    if(ex)r.push({sess:sess,ex:ex});
  });
  return r;
}
// nome del programma che contiene un giorno ('' se non c'e' piu')
function _progDi(gId){var p=(S.programmi||[]).find(function(p){return (p.scheda||[]).some(function(g){return g.id===gId;});});return p?p.nome||'':'';}
// Ultima prestazione: serie e data dell'allenamento piu' recente (con serie) nello storico
function lastEsPerf(hist){
  for(var i=0;i<hist.length;i++){var ex=hist[i].ex;if(ex.serie&&ex.serie.length)return {serie:ex.serie,data:hist[i].sess.data,schedaId:hist[i].sess.schedaId};}
  return null;
}
// Peso piu' alto mai fatto (serie normali fatte) nello storico
function esRecordKg(hist){
  var m=0;
  hist.forEach(function(h){(h.ex.serie||[]).forEach(function(z){if(z.completata!==false&&!z.warmup&&+z.peso>m)m=+z.peso;});});
  return m;
}
function streakCount(){
  // Streak di settimane consecutive con almeno N giorni di allenamento
  var minDays=(S.settings&&S.settings.streakMinDays)||3;
  var streak=0;
  var now=new Date();now.setHours(0,0,0,0);
  var dow=now.getDay();var daysToMon=(dow===0)?6:dow-1;
  var monDate=new Date(now);monDate.setDate(now.getDate()-daysToMon);
  // fino al primo allenamento salvato (prima si fermava a 104 settimane)
  var _primo=S.sessioni.reduce(function(m,s){return s.data&&s.data<m?s.data:m;},ymd(now));
  for(var w=0;;w++){
    var ws=new Date(monDate);ws.setDate(monDate.getDate()-w*7);
    var we=new Date(ws);we.setDate(ws.getDate()+6);we.setHours(23,59,59,999);
    var wsStr=ymd(ws);var weStr=ymd(we);
    if(weStr<_primo)break;
    var days=new Set(S.sessioni.filter(function(s){return s.data>=wsStr&&s.data<=weStr;}).map(function(s){return s.data;}));
    if(days.size>=minDays){streak++;}
    else if(w===0){continue;} // settimana corrente non ancora completa: salta
    else{break;}
  }
  return streak;
}
// NAVIGAZIONE
// ══════════════════════════════════════════
let curPage='home';
// Ogni pagina ricorda dove era stata lasciata (le pagine condividono lo scorrimento della finestra)
var _pgScroll={};
// Barra in basso: ogni voce e' larga quanto la sua scritta (piu' lo stesso margine), quindi la pillola sotto
// la pagina aperta prende posizione e larghezza dalla voce vera
function _navPill(tab){
  var bar=document.querySelector('.bn-items');if(!bar)return;
  if(tab)bar.dataset.tab=tab;else tab=bar.dataset.tab||'home';
  var it=[...bar.querySelectorAll('.bn-item')].find(n=>n.dataset.pg===tab);if(!it)return;
  bar.style.setProperty('--pl',it.offsetLeft+'px');bar.style.setProperty('--pw',it.offsetWidth+'px');
}
function go(pg){
  var prev=curPage;
  if(pg!==prev)_pgScroll[prev]=window.scrollY;
  curPage=pg;
  // Peso corporeo: pagina interna, aperta dalla Home o da Progressi; nella barra resta evidenziata quella di partenza
  if(pg==='peso'&&prev!=='peso')_pesoFrom=prev==='home'?'home':'progressi';
  var tab=pg==='peso'?_pesoFrom:pg;
  if(pg!=='home'&&typeof homeEdit==='function')homeEdit(false);   // lasciando la Home si esce dalla modifica dei widget
  document.querySelectorAll('.pg').forEach(p=>p.classList.remove('on'));
  const el=document.getElementById('pg-'+pg);
  if(el)el.classList.add('on');
  document.querySelectorAll('[data-pg]').forEach(n=>n.classList.toggle('on',n.dataset.pg===tab));
  // la pillola della barra in basso scorre sotto la voce della pagina aperta
  _navPill(tab);
  if(pg==='home')renderHome();
  else if(pg==='scheda')renderScheda();
  else if(pg==='storico')renderStorico();
  else if(pg==='progressi')renderProgressi();
  else if(pg==='peso')renderPesoPage();
  if(pg!==prev)window.scrollTo(0,pg==='peso'?0:(_pgScroll[pg]||0));
  else window.scrollTo({top:0,behavior:'smooth'}); // tocco sulla pagina gia' aperta: torna in cima, come su iPhone
}
// Campo visibile in cui si scrive con la tastiera (non interruttori, cursori, pulsanti)
function _isTyping(el){
  return !!el&&(el.tagName==='TEXTAREA'||(el.tagName==='INPUT'&&!/^(checkbox|radio|range|button|submit|reset|file|color|image)$/i.test(el.type)))
    &&el.getClientRects().length>0;
}
// Barra in basso nascosta mentre la tastiera e' aperta (ricontrollata dopo ogni tocco: un campo
// tolto dalla pagina mentre era attivo non avvisa quando perde la tastiera)
function _kbCheck(){
  setTimeout(function(){document.body.classList.toggle('kb-on',_isTyping(document.activeElement));},60);
}
// Fogli (Impostazioni, esercizio, circuito...): si chiudono anche trascinandoli verso il basso, come sull'iPhone.
// Si parte dalla barra in alto del foglio, oppure da qualunque punto se il foglio e' all'inizio; si decide al primo
// movimento (verso il basso = trascina il foglio, altrimenti scorre). Oltre una soglia, o con uno scatto, si chiude.
// Non per gli avvisi (conferme e scelte) ne' toccando i simboli per spostare (≡) e i menu.
function _initSheetPull(){
  var p=null;
  var fine=function(chiudi){
    var mb=p.mb,mo=mb.closest('.mo');p=null;
    // Impostazioni, dentro una sezione: trascinare giu' torna indietro di una pagina (le Impostazioni restano aperte)
    var sub=chiudi&&mo&&mo.id==='mo-settings'&&mo.classList.contains('set-sub');
    if(sub){_sdBlockClick=Date.now()+400;setPnl(_setSu());chiudi=false;}
    if(chiudi&&!(mo&&_moModificato(mo.id))){mb.style.transition='';mb.style.transform='';if(mo)mo.classList.remove('mo-dentro');_sdBlockClick=Date.now()+400;closeMo();return;}
    mb.style.transition='transform .32s cubic-bezier(.32,.72,0,1)';mb.style.transform='';
    setTimeout(function(){mb.style.transition='';},340);
    // modifiche non salvate: il foglio torna su e si chiede (come sull'iPhone)
    if(chiudi){_sdBlockClick=Date.now()+400;_moChiediIgnora(mo.id);}
  };
  document.addEventListener('touchstart',function(e){
    p=null;
    if(e.touches.length!==1)return;
    var mb=e.target.closest('.mo.open .mb2');
    if(!mb||mb.closest('.mo-alert')||e.target.closest('.grip,.hw-grip,select,input[type=range]'))return;
    var head=!!e.target.closest('.sh-h');
    if(!head&&mb.scrollTop>0)return;
    var t=e.touches[0];
    p={mb:mb,x:t.clientX,y:t.clientY,head:head,on:false,dy:0,pts:[]};
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(!p)return;
    if(e.touches.length!==1||(typeof _rd!=='undefined'&&_rd)||(_sd&&_sd.on)){   // un widget o un esercizio che si sta spostando
      if(p.on)fine(false);else p=null;return;}
    var t=e.touches[0],dx=t.clientX-p.x,dy=t.clientY-p.y;
    if(!p.on){
      if(!dx&&!dy)return;
      if(dy>0&&dy>=Math.abs(dx)&&(p.head||p.mb.scrollTop<=0)){p.on=true;p.mb.style.transition='none';var ae=document.activeElement;if(ae&&ae.blur&&p.mb.contains(ae))ae.blur();}
      else{p=null;return;}
    }
    e.preventDefault();
    p.dy=Math.max(0,dy);p.mb.style.transform='translateY('+p.dy+'px)';
    p.pts.push([Date.now(),t.clientY]);if(p.pts.length>5)p.pts.shift();
  },{passive:false});
  var su=function(){
    if(!p)return;if(!p.on){p=null;return;}
    var a=p.pts[0],b=p.pts[p.pts.length-1],v=a&&b&&b[0]>a[0]?(b[1]-a[1])/(b[0]-a[0]):0;   // px/ms verso il basso
    fine(p.dy>Math.min(140,p.mb.offsetHeight*.25)||(p.dy>40&&v>.5));
  };
  document.addEventListener('touchend',su,{passive:true});
  document.addEventListener('touchcancel',function(){if(p&&p.on)fine(false);p=null;},{passive:true});
}
function openMo(id){
  hideUndo();
  var el=document.getElementById(id);if(!el)return;
  // dal foglio di un giorno, un esercizio (o cardio, stretching, circuito) entra da destra nello stesso foglio, come le
  // pagine delle Impostazioni: prima si mette a destra senza movimento, poi si apre
  var dentro=!!_gio&&id!=='mo-giorno'&&!el.classList.contains('mo-alert'),mb=el.querySelector('.mb2');
  if(mb&&!el.classList.contains('open')&&el.classList.contains('mo-dentro')!==dentro){
    mb.style.transition='none';el.classList.toggle('mo-dentro',dentro);void mb.offsetWidth;mb.style.transition='';
  }
  el.classList.add('open');_moTastiera();
}
// Prima di un avviso si chiudono i fogli aperti (quello di un giorno resta sotto)
function _moChiudiSotto(){document.querySelectorAll('.mo.open').forEach(function(m){if(!(_gio&&m.id==='mo-giorno'))m.classList.remove('open');});}
// Tastiera aperta (iPhone): per mostrare il campo Safari sposta la parte visibile della pagina, e i fogli e l'allenamento,
// attaccati allo schermo intero, finivano con la testata (Annulla, titolo, Salva; barra del recupero) sotto la barra di
// stato. Con la tastiera aperta il velo dei fogli aperti e la pagina dell'allenamento coprono solo la parte visibile, sopra
// la tastiera; il contenuto scorre al loro interno. Il campo attivo resta dov'era sullo schermo, e comunque visibile.
function _moTastiera(){
  var vv=window.visualViewport;if(!vv)return;
  var kb=vv.scale<1.05&&window.innerHeight-vv.height>120;   // sotto i 120 px: barre del browser, non la tastiera
  var ae=document.activeElement,ss=document.getElementById('pg-session');
  // messaggi (.notif) e "Annulla" (.undo): sopra la tastiera, non dietro (v66). --kb = quanto schermo copre in basso
  document.documentElement.style.setProperty('--kb',(kb?Math.max(0,Math.round(window.innerHeight-vv.offsetTop-vv.height)):0)+'px');
  var nt=document.getElementById('notif'),msg=kb&&nt&&nt.classList.contains('show')?nt.offsetHeight+14:0;   // il messaggio non copre il campo
  // anche i pannelli dal basso (.tp: rotelle, + e −). Mai alzarli con transform: l'iPhone non sposta il cursore con il
  // campo e lo disegnava dove il campo era prima (sotto il riquadro, v52); qui cambiano posizione e altezza, come i fogli
  var els=[].slice.call(document.querySelectorAll('.mo,.tp'));if(ss)els.push(ss);
  els.forEach(function(m){
    var su=kb&&(m===ss?m.classList.contains('on')&&!document.body.classList.contains('sess-pull'):m.classList.contains('open'));
    if(!su&&!m.classList.contains('kb-vv'))return;
    var sc=m===ss?m:m.querySelector('.mb2'),dentro=sc&&ae&&ae!==sc&&sc.contains(ae)&&_isTyping(ae),y0=dentro?ae.getBoundingClientRect().top:0;
    if(su){m.classList.add('kb-vv');m.style.top=Math.max(0,vv.offsetTop)+'px';m.style.height=vv.height+'px';}
    else{m.classList.remove('kb-vv');m.style.top='';m.style.height='';}
    if(!dentro||!su)return;
    var a=ae.getBoundingClientRect();sc.scrollTop+=a.top-y0;           // il campo non salta
    a=ae.getBoundingClientRect();
    var b=sc.getBoundingClientRect(),hd=sc.querySelector('.sh-h,.s-top'),fn=sc.querySelector('.es-altro:not([hidden])'),alto=hd?hd.getBoundingClientRect().bottom+8:b.top+8;
    var giu=b.bottom-12-Math.max(msg,fn?fn.offsetHeight:0);            // sopra il messaggio e il pulsante in fondo al foglio
    if(a.bottom>giu)sc.scrollTop+=a.bottom-giu;
    else if(a.top<alto)sc.scrollTop-=alto-a.top;
    // pillola "Ultima volta" del campo dei kg: sopra il campo, sotto se in alto c'e' la barra del recupero (come _kgSugMostra)
    var sug=m===ss&&m.querySelector('.kg-sug');
    if(sug&&hd)sug.classList.toggle('sotto',ae.getBoundingClientRect().top-48<hd.getBoundingClientRect().bottom);
  });
}
function _initMoTastiera(){
  var vv=window.visualViewport;if(!vv)return;
  var raf=0,f=function(){if(!raf)raf=requestAnimationFrame(function(){raf=0;_moTastiera();});};
  vv.addEventListener('resize',f);vv.addEventListener('scroll',f);
  document.addEventListener('focusin',function(){setTimeout(_moTastiera,320);});
}
// Fogli che si salvano con "Salva" (Impostazioni, esercizio, giorno, cardio, circuito): chiusi col dito o toccando
// fuori con modifiche non salvate, prima si chiede "Ignora modifiche" / "Continua a modificare" (come sull'iPhone).
// L'impronta dei campi si prende all'apertura (_moSegna, a foglio riempito) e si confronta alla chiusura.
// "Annulla" chiude senza chiedere: e' una scelta esplicita.
var _moImp={};
function _moSegna(id){_moImp[id]=_moImpronta(id);}
function _moImpronta(id){
  var mo=document.getElementById(id);if(!mo)return '';
  var p=[];
  mo.querySelectorAll('input,select,textarea,.ms-btn,.co.sel,.ci-m').forEach(function(el){
    if(el.type==='file'||el.closest('[data-nomod]'))return;
    if(el.classList.contains('ms-btn'))p.push(el.id+'='+el.dataset.sec);
    else if(el.classList.contains('co'))p.push('colore='+el.dataset.c);
    else if(el.classList.contains('ci-m'))p.push('riga='+el.dataset.id);
    else p.push((el.id||el.getAttribute('aria-label')||el.className)+'='+(el.type==='checkbox'||el.type==='radio'?el.checked:el.value));
  });
  // Impostazioni: foto ed elenchi di esercizi e prese restano a parte fino a Salva
  if(id==='mo-settings'&&S.settings)p.push(_tempFoto===(fotoOk(S.settings.foto)?S.settings.foto:''),
    _tempEsDb===null||JSON.stringify(_tempEsDb)===JSON.stringify(S.esDb||[]),
    _tempPresaDb===null||JSON.stringify(_tempPresaDb)===JSON.stringify(S.presaDb||[]));
  return p.join('\n');
}
function _moModificato(id){return (!!_moImp[id]&&_moImpronta(id)!==_moImp[id])||(id==='mo-giorno'&&_gioCambiato());}
// chiusura col dito o toccando fuori
function _moChiudiFuori(m){
  if(m.classList.contains('mo-alert')&&!m.classList.contains('mo-su')){_alertAnnulla(m);return;}
  if(m.classList.contains('mo-su')){m.classList.remove('open','mo-su');return;}   // fuori dalla domanda = continua a modificare
  if(_moModificato(m.id))_moChiediIgnora(m.id);else closeMo();
}
// Fuori da un avviso (o Esc) = il suo pulsante "Annulla" (o l'unico pulsante, es. OK): si torna al foglio di prima con quello
// che era scritto. Prima si chiudeva tutto e le modifiche andavano perse senza dirlo (v64)
function _alertAnnulla(m){
  var b=m.querySelector('button.cancel'),tutti=m.querySelectorAll('button');
  if(b)b.click();else if(tutti.length===1)tutti[0].click();
}
// la domanda compare sopra il foglio, che resta aperto con tutto com'era
// poi: cosa fare dopo "Ignora modifiche" (es. un collegamento della Guida che porta a un'altra pagina)
function _moChiediIgnora(id,poi){
  var ch=document.getElementById('mo-choice');if(!ch)return;
  document.getElementById('choice-title').textContent='Ignorare le modifiche?';
  document.getElementById('choice-msg').textContent=id!=='mo-giorno'?'Non le hai ancora salvate.':_gio&&_gio.nuovo?'Il giorno e i suoi esercizi non vengono salvati.':'Il giorno torna com’era prima di aprirlo.';
  var acts=document.getElementById('choice-acts');acts.innerHTML='';
  [{label:'Ignora modifiche',kind:'destructive',fn:function(){ch.classList.remove('mo-su');if(id==='mo-giorno'){ch.classList.remove('open');_gioIgnora();if(_gio)return;}else closeMo();if(poi)poi();}},
   {label:'Continua a modificare',kind:'cancel',fn:function(){ch.classList.remove('open','mo-su');}}].forEach(function(b){
    var el=document.createElement('button');el.type='button';el.textContent=b.label;el.className=b.kind;el.onclick=b.fn;acts.appendChild(el);
  });
  var ae=document.activeElement;if(ae&&ae.blur&&ae.closest&&ae.closest('#'+id))ae.blur();
  ch.classList.add('mo-su');openMo('mo-choice');
}
function closeMo(){
  // Reset modalità sessione se era aperto in quel contesto
  var _sei=document.getElementById('es-sess-ei');if(_sei)_sei.value='';
  var _spw=document.getElementById('es-save-plan-wrap');if(_spw)_spw.style.display='none';
  // sopra il foglio di un giorno si chiude solo quello che c'e' sopra, e si torna al giorno
  var _ap=[].slice.call(document.querySelectorAll('.mo.open')),_sopra=!!_gio&&_ap.some(function(m){return m.id!=='mo-giorno';});
  _ap.forEach(function(m){if(!_sopra||m.id!=='mo-giorno')m.classList.remove('open');});
  if(_gio&&!_sopra)_gioChiuso();
  // il campo attivo nel foglio chiuso lascia la tastiera; la barra in basso torna visibile
  var _ae=document.activeElement;if(_ae&&_ae.closest&&_ae.closest('.mo')&&_ae.blur)_ae.blur();
  _kbCheck();
  // velo trasparente per 220 ms: il tocco che chiude il foglio non arriva alla pagina sotto
  var _sh=document.createElement('div');
  _sh.style.cssText='position:fixed;inset:0;z-index:9998;pointer-events:all;background:transparent;';
  document.body.appendChild(_sh);
  setTimeout(function(){if(_sh&&_sh.parentNode)_sh.parentNode.removeChild(_sh);},220);
}
function ping(msg,type){
  const n=document.getElementById('notif');
  if(!n)return;
  // salvataggio appena fallito (memoria piena...): un messaggio di riuscita subito dopo sarebbe falso e coprirebbe l'errore
  if(type!=='err'&&typeof _saveErrAt!=='undefined'&&Date.now()-_saveErrAt<2800)return;
  n.textContent=msg;n.className='notif'+(type?' '+type:'');
  n.classList.add('show');clearTimeout(n._t);_moTastiera();
  n._t=setTimeout(()=>n.classList.remove('show'),2800);
}
// Righe di numeri (.stats, .sum-stats): ogni numero resta su una riga (unita' compresa); se uno non ci sta, tutta
// la riga rimpicciolisce un po', come le etichette di iOS. Solo le righe visibili (le altre si rifanno quando si vedono).
function _statsAdatta(){
  document.querySelectorAll('.stats,.sum-stats').forEach(function(r){
    if(!r.offsetWidth)return;
    var vs=[].slice.call(r.querySelectorAll('.stat-v'));if(!vs.length)return;
    vs.forEach(function(v){v.style.fontSize='';});
    var f=parseFloat(getComputedStyle(vs[0]).fontSize);
    var esce=function(){return vs.some(function(v){return v.scrollWidth>v.clientWidth+1;});};
    while(f>17&&esce()){f--;vs.forEach(function(v){v.style.fontSize=f+'px';});}
  });
}
function renderAll(){
  if(typeof _livApplica==='function')_livApplica();
  if(curPage==='home')renderHome();
  else if(curPage==='scheda')renderScheda();
  else if(curPage==='storico')renderStorico();
  else if(curPage==='progressi')renderProgressi();
  else if(curPage==='peso')renderPesoPage();
}
// Avviso stile iOS con piu' scelte: btns=[{label,kind:'destructive'|'cancel'|'',fn}]
function askChoice(title,msg,btns){
  _moChiudiSotto();
  document.getElementById('mo-choice').classList.remove('mo-su');
  document.getElementById('choice-title').textContent=title;
  document.getElementById('choice-msg').textContent=msg;
  var acts=document.getElementById('choice-acts');acts.innerHTML='';
  btns.forEach(function(b){
    var el=document.createElement('button');el.type='button';el.textContent=b.label;
    if(b.kind)el.className=b.kind;
    el.onclick=function(){closeMo();if(b.fn)b.fn();};
    acts.appendChild(el);
  });
  openMo('mo-choice');

}
