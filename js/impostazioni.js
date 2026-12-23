// GymBoard — Impostazioni: preferenze, notifiche, elenchi esercizi e prese, tema, installazione
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// SETTINGS
// ══════════════════════════════════════════
// ── Impostazioni a categorie (come sull'iPhone): pagina principale con le categorie, ognuna con la sua pagina.
// I valori restano nei campi mentre si passa da una pagina all'altra: Salva li salva tutti, Annulla li scarta tutti.
var SET_PNL={profilo:'Profilo',home:'Home',allenamento:'Allenamento',scheda:'Scheda e settimana',notifiche:'Suono e notifiche',aspetto:'Aspetto',esercizi:'Esercizi e prese',account:'Account',backup:'Backup',guida:'Guida',profili:'Profili',
  'al-recupero':'Recupero','al-serie':'Inserimento rapido','al-esercizi':'Apertura esercizi'};
// pagine dentro una categoria: da li' si torna alla categoria, non all'elenco (indietro, gesto dal bordo, foglio tirato giu', Salva)
var SET_SU={'al-recupero':'allenamento','al-serie':'allenamento','al-esercizi':'allenamento'};
function _setQui(){var p=document.querySelector('#mo-settings .set-pnl.on');return p&&p.id!=='set-main'?p.id.slice(6):'';}
function _setSu(){return SET_SU[_setQui()]||'';}   // la pagina sopra a quella aperta ('' = l'elenco)
// fermo = senza l'animazione di entrata (la pagina e' gia' al suo posto: gesto dal bordo appena finito)
function setPnl(id,fermo){
  if(id&&!SET_PNL[id])id='';
  var torna=!id||SET_SU[_setQui()]===id;   // si torna indietro: la pagina entra da sinistra
  document.querySelectorAll('#mo-settings .set-pnl').forEach(function(p){
    var on=p.id===(id?'set-p-'+id:'set-main');
    // senza animazione solo questa volta: nascosta o riaperta normalmente, la pagina torna ad animarsi
    if(on&&fermo)p.style.animation='none';else if(!on||!p.classList.contains('on'))p.style.animation='';
    p.classList.toggle('on',on);
  });
  var mo=document.getElementById('mo-settings');if(mo){mo.classList.toggle('set-sub',!!id);mo.classList.toggle('set-torna',torna);}
  var l=document.getElementById('set-sh-l'),t=document.getElementById('set-sh-t');
  if(l){
    var su=SET_SU[id];
    if(id){l.dataset.a='set-back';l.innerHTML=ic('back')+'<span>'+(su?SET_PNL[su]:'Impostazioni')+'</span>';l.setAttribute('aria-label',su?'Torna a '+SET_PNL[su]:'Torna alle Impostazioni');}
    else{l.dataset.a='close-mo';l.textContent='Annulla';l.removeAttribute('aria-label');}
  }
  if(t)t.textContent=id?SET_PNL[id]:'Impostazioni';
  // Account, Guida e Profili: niente da salvare (Salva non serve e confonderebbe)
  var nos=id==='account'||id==='guida'||id==='profili';
  var sv=mo&&mo.querySelector('.sh-r');if(sv){sv.style.visibility=nos?'hidden':'';sv.disabled=nos;}
  if(!id)_setRiepilogo();
  var ae=document.activeElement;if(ae&&ae.closest&&ae.closest('#mo-settings .set-pnl')&&ae.blur)ae.blur();
  var mb=mo&&mo.querySelector('.mb2');if(mb)mb.scrollTop=0;
  if(id==='backup')_bkPreparaPoi();
  if(id==='account')_syUI();
  if(id==='profili')_profListaUI();
  if(id==='guida'&&typeof _gdEntra==='function')_gdEntra();
}
// Dentro una sezione, il gesto dal bordo sinistro verso destra torna all'elenco (o alla categoria sopra), come su iPhone: la
// sezione segue il dito e sotto rientra l'elenco (piu' lento, un po' scurito); lasciata oltre un terzo (o con uno scatto) torna indietro,
// altrimenti rientra. Si decide al primo movimento (verso destra e piu' di lato che in verticale).
var SET_BORDO=28;
function _initSetBordo(){
  var g=null,ridotto=function(){return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);};
  var posa=function(c,dx){
    var q=Math.min(1,dx/c.w);
    c.pnl.style.transform=dx?'translateX('+dx+'px)':'';
    c.main.style.transform='translateX('+(-30*(1-q))+'%)';c.main.style.opacity=String(.55+.45*q);
  };
  var pulisci=function(c){
    c.pnl.classList.remove('sw-cur');c.main.classList.remove('sw-sotto');
    [c.pnl,c.main].forEach(function(p){p.style.transition='';p.style.transform='';p.style.opacity='';p.style.top='';p.style.minHeight='';});
    c.pnl.style.animation='';
  };
  var fine=function(c,indietro){
    _sdBlockClick=Date.now()+400;
    if(ridotto()){pulisci(c);if(indietro)setPnl(_setSu(),true);return;}
    var tr='transform .24s cubic-bezier(.2,.8,.2,1),opacity .24s';c.pnl.style.transition=tr;c.main.style.transition=tr;
    posa(c,indietro?c.w:0);
    setTimeout(function(){pulisci(c);if(indietro)setPnl(_setSu(),true);},indietro?240:250);
  };
  document.addEventListener('touchstart',function(e){
    g=null;
    var mo=document.getElementById('mo-settings');
    if(e.touches.length!==1||!mo||!mo.classList.contains('open')||!mo.classList.contains('set-sub'))return;
    var mb=mo.querySelector('.mb2'),pnl=mo.querySelector('.set-pnl.on'),su=_setSu(),main=document.getElementById(su?'set-p-'+su:'set-main'),t=e.touches[0];
    if(!mb||!pnl||!main||pnl===main||!mb.contains(e.target)||e.target.closest('input[type=range]'))return;
    var r=mb.getBoundingClientRect();if(t.clientX-r.left>SET_BORDO)return;
    g={x:t.clientX,y:t.clientY,on:false,dx:0,w:r.width,mb:mb,pnl:pnl,main:main,pts:[]};
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(!g)return;
    var t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
    if(e.touches.length!==1){var c0=g;g=null;if(c0.on)fine(c0,false);return;}
    if(!g.on){
      if(!dx&&!dy)return;
      if(!(dx>0&&dx>Math.abs(dy))){g=null;return;}
      g.on=true;
      var ae=document.activeElement;if(ae&&ae.blur&&g.pnl.contains(ae))ae.blur();
      // l'elenco sotto la sezione, alla stessa altezza; la sezione lo copre tutto finche' non si sposta
      g.main.classList.add('sw-sotto');g.main.style.top=g.pnl.offsetTop+'px';
      g.pnl.classList.add('sw-cur');g.pnl.style.animation='none';g.pnl.style.transition='none';g.main.style.transition='none';
      g.pnl.style.minHeight=Math.max(g.main.offsetHeight,g.mb.scrollTop+g.mb.clientHeight-g.pnl.offsetTop)+'px';
    }
    e.preventDefault();
    g.dx=Math.max(0,dx);posa(g,g.dx);
    g.pts.push([Date.now(),t.clientX]);if(g.pts.length>5)g.pts.shift();
  },{passive:false});
  document.addEventListener('touchend',function(){
    if(!g)return;var c=g;g=null;if(!c.on)return;
    var a=c.pts[0],b=c.pts[c.pts.length-1],v=a&&b&&b[0]>a[0]?(b[1]-a[1])/(b[0]-a[0]):0;   // px/ms verso destra
    fine(c,c.dx>c.w/3||(c.dx>30&&v>.4));
  },{passive:true});
  document.addEventListener('touchcancel',function(){var c=g;g=null;if(c&&c.on)fine(c,false);},{passive:true});
}
// Elenco delle categorie: solo i nomi (nessun valore accanto, che farebbe pensare che dentro ci sia solo quello);
// in cima il profilo con nome e foto (letti dai campi: si aggiornano anche prima di Salva)
function _setRiepilogo(){
  var n=document.getElementById('set-nome'),nm=n?n.value.trim():'';
  var pn=document.getElementById('set-prof-n');if(pn)pn.textContent=nm||'Profilo';
  renderAvatar(document.getElementById('set-avatar-main'),_tempFoto,nm);
}
// Foto profilo in modifica: diventa quella dell'app solo con Salva (Annulla la scarta)
var _tempFoto='';
function _setFotoUI(){
  var n=document.getElementById('set-nome');
  renderAvatar(document.getElementById('set-avatar'),_tempFoto,n?n.value:'');
  var b=document.getElementById('set-foto-btn');if(b)b.textContent=_tempFoto?'Cambia foto':'Aggiungi foto';
  var d=document.getElementById('set-foto-del');if(d)d.style.display=_tempFoto?'':'none';
}
// Foto scelta (galleria o fotocamera): ritagliata al centro in un quadrato di 320 px e salvata come JPEG leggero
function setFotoScelta(inp){
  var f=inp.files&&inp.files[0];inp.value='';
  if(!f)return;
  if(!/^image\//.test(f.type))return ping('Scegli un\u2019immagine','err');
  var url=URL.createObjectURL(f),img=new Image();
  img.onload=function(){
    try{
      var w=img.naturalWidth,h=img.naturalHeight,s=Math.min(w,h),N=Math.min(320,s);
      var c=document.createElement('canvas');c.width=N;c.height=N;
      var ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,N,N);
      ctx.drawImage(img,(w-s)/2,(h-s)/2,s,s,0,0,N,N);
      var d=c.toDataURL('image/jpeg',0.85);
      if(!fotoOk(d))throw new Error('foto non valida');
      _tempFoto=d;_setFotoUI();
    }catch(e){ping('Non riesco a usare questa immagine','err');}
    URL.revokeObjectURL(url);
  };
  img.onerror=function(){URL.revokeObjectURL(url);ping('Non riesco a leggere questa immagine','err');};
  img.src=url;
}
function setFotoRimuovi(){_tempFoto='';_setFotoUI();}
// "Un esercizio aperto alla volta" e "Chiudi gli esercizi completati" hanno senso solo con gli esercizi apribili:
// compaiono sotto, come sull'iPhone
// "Passo del peso" e "Tasto ,5": solo con i pulsanti + e −
function _setPassoVis(){var c=document.getElementById('set-serie-pm');['set-passo-row','set-passoes-row','set-segna-row','set-mezzo-row','set-scrivi-row'].forEach(function(id){var r=document.getElementById(id);if(c&&r)r.style.display=c.checked?'':'none';});}
// lasciando il campo, un passo non valido (0, oltre 100) torna quello salvato
function _passoFissa(el){var v=String(el.value).trim();if(v==='')return;var n=_numVal(v);if(!(n>0&&n<=100))el.value=_pmKgTxt(_passoBase());}
function _setEsAutoVis(){
  var c=document.getElementById('set-es-chiudibili'),r=document.getElementById('set-es-auto-row'),u=document.getElementById('set-es-uno-row');
  if(c&&r)r.style.display=c.checked?'':'none';
  if(c&&u)u.style.display=c.checked?'':'none';
  // "Poi apri": solo se gli esercizi finiti si chiudono da soli
  var a=document.getElementById('set-es-auto'),d=document.getElementById('set-es-dopo-row');
  if(d)d.style.display=c&&c.checked&&a&&a.checked?'':'none';
}
// Barra del recupero durante l'allenamento: pulsanti veloci o minuti e secondi (si salva con Salva)
function setRestBarOpt(v){
  v=v==='minsec'?'minsec':'pulsanti';
  var h=document.getElementById('set-rest-bar');if(h)h.value=v;
  document.querySelectorAll('[data-restbar-opt]').forEach(function(b){var on=b.dataset.restbarOpt===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
}
function openSettings(pnl){
  _setRiempi();
  setPnl(pnl||'');
  openMo('mo-settings');_moSegna('mo-settings');
  _setInizio=_setStato();_setVerAperte=_dataVer;
}
// ── Impostazioni aperte mentre i dati cambiano altrove (un'altra finestra, la sincronizzazione): salvando si scrivono
// solo i campi toccati qui; gli altri prendono i valori nuovi (altrimenti una categoria aperta prima riscriverebbe
// i valori vecchi sopra una modifica appena salvata altrove)
var _setInizio=null,_setVerAperte=-1;
function _setStato(){
  var o={};
  document.querySelectorAll('#mo-settings input[id], #mo-settings select[id], #mo-settings textarea[id]').forEach(function(x){
    if(x.type==='file'||x.type==='password')return;
    o[x.id]=x.type==='checkbox'||x.type==='radio'?x.checked:x.value;
  });
  var r=document.getElementById('set-rest');if(r)o['#rest']=r.dataset.sec;
  var w=document.getElementById('set-w-list');if(w)o['#wl']=JSON.stringify(_hwLeggi(w));   // ordine e interruttori dei widget
  o['#foto']=_tempFoto;o['#esdb']=JSON.stringify(_tempEsDb);o['#presa']=JSON.stringify(_tempPresaDb);
  return o;
}
function _setAllinea(){
  if(!_setInizio||_setVerAperte===_dataVer)return;
  var ora=_setStato(),toccati=Object.keys(ora).filter(function(k){return ora[k]!==_setInizio[k];});
  _setRiempi();
  toccati.forEach(function(k){
    var v=ora[k];
    if(k==='#rest'){var rEl=document.getElementById('set-rest-pick');if(rEl)rEl.innerHTML=minSecHTML('set-rest',+v||0,'_setRiepilogo','Recupero');}
    else if(k==='#wl'){var w=document.getElementById('set-w-list');if(w)JSON.parse(v).forEach(function(it){var r=w.querySelector('.hw-row[data-id="'+it.id+'"]');if(!r)return;w.appendChild(r);var c=r.querySelector('input');if(c)c.checked=it.on;});}
    else if(k==='#foto'){_tempFoto=v;_setFotoUI();}
    else if(k==='#esdb')_tempEsDb=JSON.parse(v);
    else if(k==='#presa')_tempPresaDb=JSON.parse(v);
    else{var x=document.getElementById(k);if(x){if(x.type==='checkbox'||x.type==='radio')x.checked=v;else x.value=v;}}
  });
  setRestBarOpt((document.getElementById('set-rest-bar')||{}).value);
  setNotifOpt((document.getElementById('set-notif-mode')||{}).value);
  setLivOpt((document.getElementById('set-livello')||{}).value);
  _setPassoVis();_setEsAutoVis();
  _setInizio=_setStato();_setVerAperte=_dataVer;
}
// campi delle Impostazioni dai dati
function _setRiempi(){
  if(!S.settings)S.settings={restTimer:90,nome:'',autoTimerLastEx:true,altezza:0,fullscreenOnRest:false};
  var nEl=document.getElementById('set-nome');
  if(nEl)nEl.value=S.settings.nome||'';
  setLivOpt(S.settings.livello);
  var _pdEl=document.getElementById('set-prof-del');if(_pdEl)_pdEl.hidden=_profAttivo()===PROF_PRINC;
  var rEl=document.getElementById('set-rest-pick');
  if(rEl)rEl.innerHTML=minSecHTML('set-rest',S.settings.restTimer||90,'_setRiepilogo','Recupero');
  setRestBarOpt(S.settings.restBar);
  var aEl2=document.getElementById('set-altezza');
  if(aEl2)aEl2.value=S.settings.altezza||'';
  var _goEl=document.getElementById('set-peso-obiettivo');
  if(_goEl)_goEl.value=S.settings.pesoObiettivo>0?_kgIn(S.settings.pesoObiettivo):'';
  _tempFoto=fotoOk(S.settings.foto)?S.settings.foto:'';_setFotoUI();
  var _swl=document.getElementById('set-w-list');if(_swl)_swl.innerHTML=_hwListaHTML(false);
  var _bnEl=document.getElementById('set-bk-notifica');if(_bnEl)_bnEl.checked=S.settings.backupNotifica===true;
  var _bgEl=document.getElementById('set-bk-giorno');if(_bgEl)_bgEl.value=String(_bkGiorno());
  _bkUI();_bkPwUI();
  var _hdEl=document.getElementById('set-home-dettagli');
  if(_hdEl)_hdEl.checked=S.settings.homeDettagli===true;
  var _asEl=document.getElementById('set-auto-spunta');if(_asEl)_asEl.checked=S.settings.autoSpunta===true;
  var _crEl=document.getElementById('set-commenti');if(_crEl)_crEl.checked=_commentiOn();
  var _scEl=document.getElementById('set-serie-copia');if(_scEl)_scEl.checked=S.settings.serieCopia===true;
  var _spEl=document.getElementById('set-serie-pm');if(_spEl)_spEl.checked=S.settings.seriePiuMeno===true;
  var _peEl=document.getElementById('set-passo-es');if(_peEl)_peEl.checked=S.settings.seriePassoEs===true;
  var _sgEl=document.getElementById('set-serie-segna');if(_sgEl)_sgEl.checked=S.settings.serieSegna===true;
  var _smEl=document.getElementById('set-serie-mezzo');if(_smEl)_smEl.checked=S.settings.serieMezzo===true;
  var _swEl=document.getElementById('set-serie-scrivi');if(_swEl)_swEl.checked=S.settings.serieScrivi==='modifica';
  var _paEl=document.getElementById('set-passo');if(_paEl)_paEl.value=_pmKgTxt(_passoBase());
  _setPassoVis();
  var _ecEl=document.getElementById('set-es-chiudibili');
  if(_ecEl)_ecEl.checked=S.settings.esChiudibili!==false;
  var _euEl=document.getElementById('set-es-uno');if(_euEl)_euEl.checked=S.settings.esUnoAllaVolta!==false;
  var _eaEl=document.getElementById('set-es-auto');
  if(_eaEl)_eaEl.checked=S.settings.esChiudiAuto!==false;
  var _edEl=document.getElementById('set-es-dopo');if(_edEl)_edEl.value=S.settings.esApriDopo==='primo'?'primo':'successivo';
  _setEsAutoVis();
  var _cpEl=document.getElementById('set-cardio-par');if(_cpEl)_cpEl.checked=S.settings.cardioParametri!==false;
  var _siEl=document.getElementById('set-scheda-inizia');if(_siEl)_siEl.checked=S.settings.schedaInizia!==false;
  var _sfEl=document.getElementById('set-scheda-fatti');if(_sfEl)_sfEl.checked=S.settings.schedaFatti!==false;
  var _hvEl=document.getElementById('set-home-dividi');
  if(_hvEl)_hvEl.checked=S.settings.homeDividi!==false;
  var _tlEl=document.getElementById('set-timer-last');
  if(_tlEl){
    var _tlOn=S.settings.autoTimerLastEx!==false;
    _tlEl.checked=_tlOn;
  }
  var _fsEl=document.getElementById('set-fullscreen-rest');
  if(_fsEl){
    var _fsOn=S.settings.fullscreenOnRest===true;
    _fsEl.checked=_fsOn;
  }
  var _sdEl=document.getElementById('set-streak-days');
  if(_sdEl)_sdEl.value=String((S.settings&&S.settings.streakMinDays)||3);
  var _volEl=document.getElementById('set-timer-volume');
  var _volLbl=document.getElementById('set-vol-label');
  var _volVal=S.settings&&S.settings.timerVolume!=null?S.settings.timerVolume:1.0;
  if(_volEl){_volEl.value=_volVal;}
  if(_volLbl){_volLbl.textContent=Math.round(_volVal*100)+'%';}
  var _ntEl=document.getElementById('set-ntfy-topic');
  if(_ntEl)_ntEl.value=S.settings.ntfyTopic||'';
  setNotifOpt(_notifMode());
  _tempEsDb=S.esDb?S.esDb.slice():[];
  _tempPresaDb=S.presaDb?S.presaDb.slice():[];
  // versione in uso (quella dei file caricati): per sapere se l'iPhone ha gia' l'ultimo aggiornamento
  var _verEl=document.getElementById('app-version');
  if(_verEl){var _vs=document.querySelector('script[src*="js/avvio.js"]'),_vm=_vs&&/[?&]v=(\d+)/.exec(_vs.getAttribute('src'));_verEl.textContent=_vm?'GymBoard, versione '+_vm[1]:'';}
}
function previewVolume(inp){
  var v=+inp.value;
  var lbl=document.getElementById('set-vol-label');
  if(lbl)lbl.textContent=Math.round(v*100)+'%';
  // l'anteprima suona con playBeep(valore): il volume in uso cambia solo con Salva
}
function saveSettings(){
  _setAllinea();   // dati cambiati altrove da quando le Impostazioni sono aperte: i campi non toccati prendono i valori nuovi
  // Salva dentro una categoria (es. Home): si torna all'elenco delle Impostazioni (o alla categoria sopra); dall'elenco: si chiude
  var _inCat=!!document.querySelector('#mo-settings.set-sub');
  var _su=_setSu(),_chiudi=function(){if(_inCat){openSettings(_su);}else closeMo();};
  var _ntS=document.getElementById('set-ntfy-topic');
  if(_ntS){
    var _nt=_ntS.value.trim();
    // ntfy accetta solo lettere, numeri, - e _ (max 64): altrimenti le notifiche fallirebbero in silenzio
    if(_nt&&!/^[-_A-Za-z0-9]{1,64}$/.test(_nt)){
      _ntS.classList.add('err');_ntS.focus();setTimeout(function(){_ntS.classList.remove('err');},1600);
      return ping('Il canale pu\u00f2 contenere solo lettere, numeri, - e _','err');
    }
  }
  // altezza e peso obiettivo: vuoti oppure numeri possibili (prima un valore sbagliato si salvava o spariva senza dirlo, v64)
  var _no=function(id,msg){setPnl('profilo');var el=document.getElementById(id);el.classList.add('err');el.focus();setTimeout(function(){el.classList.remove('err');},1600);ping(msg,'err');};
  var _alE=document.getElementById('set-altezza'),_alV=_alE&&_alE.validity&&_alE.validity.badInput?'x':String((_alE||{}).value||'').trim(),_obV=String((document.getElementById('set-peso-obiettivo')||{}).value||'').trim();
  if(_alV!==''&&+_alV!==0&&!(+_alV>=100&&+_alV<=250))return _no('set-altezza','L\u2019altezza va scritta in centimetri, da 100 a 250');
  if(_obV!==''&&_numVal(_obV)!==0&&!(_numVal(_obV)>=20&&_numVal(_obV)<=300))return _no('set-peso-obiettivo','Il peso obiettivo va da 20 a 300 kg');
  if(!S.settings)S.settings={restTimer:90,nome:'',autoTimerLastEx:true,altezza:0,fullscreenOnRest:false};
  var nEl=document.getElementById('set-nome');
  var _rest=minSecVal('set-rest');
  if(document.getElementById('set-rest')&&_rest<10){if(typeof setPnl==='function')setPnl('allenamento');return ping('Il recupero predefinito deve essere di almeno 10 secondi','err');}
  S.settings.nome=(nEl&&nEl.value.trim())||'';
  var _eraBase=_livBase();
  var _lvS=document.getElementById('set-livello');if(_lvS)S.settings.livello=_lvS.value==='principiante'?'principiante':'avanzato';
  S.settings.restTimer=_rest||S.settings.restTimer||90;
  var _rbS=document.getElementById('set-rest-bar');
  if(_rbS)S.settings.restBar=_rbS.value==='minsec'?'minsec':'pulsanti';
  var aEl3=document.getElementById('set-altezza');
  S.settings.altezza=+(aEl3&&aEl3.value)||0;
  var _goS=document.getElementById('set-peso-obiettivo');
  if(_goS){var _gv=_numVal(_goS.value);S.settings.pesoObiettivo=(_gv>=20&&_gv<=300)?Math.round(_gv*10)/10:0;}
  S.settings.foto=fotoOk(_tempFoto)?_tempFoto:'';
  var _bnS=document.getElementById('set-bk-notifica');if(_bnS)S.settings.backupNotifica=_bnS.checked;
  var _bgS=document.getElementById('set-bk-giorno');if(_bgS)S.settings.backupGiorno=parseInt(_bgS.value,10);
  var _swS=document.getElementById('set-w-list');
  if(_swS&&_swS.children.length)S.settings.homeWidgets=_hwLeggi(_swS);
  var _hdS=document.getElementById('set-home-dettagli');
  S.settings.homeDettagli=!!(_hdS&&_hdS.checked);
  var _asS=document.getElementById('set-auto-spunta');if(_asS)S.settings.autoSpunta=_asS.checked;
  var _crS=document.getElementById('set-commenti');if(_crS)S.settings.commentiRip=_crS.checked;
  var _scS=document.getElementById('set-serie-copia');if(_scS)S.settings.serieCopia=_scS.checked;
  var _spS=document.getElementById('set-serie-pm');if(_spS)S.settings.seriePiuMeno=_spS.checked;
  var _peS=document.getElementById('set-passo-es');if(_peS)S.settings.seriePassoEs=_peS.checked;
  var _sgS=document.getElementById('set-serie-segna');if(_sgS)S.settings.serieSegna=_sgS.checked;
  var _smS=document.getElementById('set-serie-mezzo');if(_smS)S.settings.serieMezzo=_smS.checked;
  var _ssS=document.getElementById('set-serie-scrivi');if(_ssS)S.settings.serieScrivi=_ssS.checked?'modifica':'sostituisci';
  // passo del peso: un numero da piu' di 0 a 100 kg (vuoto = 1 kg; un valore non valido lascia quello di prima)
  var _paS=document.getElementById('set-passo');
  if(_paS){var _pv=String(_paS.value).trim();if(_pv==='')S.settings.seriePasso=1;else{var _pn=_numVal(_pv);if(_pn>0&&_pn<=100)S.settings.seriePasso=Math.round(_pn*1000)/1000;}}
  var _ecS=document.getElementById('set-es-chiudibili');
  if(_ecS)S.settings.esChiudibili=_ecS.checked;
  var _euS=document.getElementById('set-es-uno');if(_euS)S.settings.esUnoAllaVolta=_euS.checked;
  var _eaS=document.getElementById('set-es-auto');
  if(_eaS)S.settings.esChiudiAuto=_eaS.checked;
  var _edS=document.getElementById('set-es-dopo');
  if(_edS)S.settings.esApriDopo=_edS.value==='primo'?'primo':'successivo';
  var _cpS=document.getElementById('set-cardio-par');if(_cpS)S.settings.cardioParametri=_cpS.checked;
  var _siS=document.getElementById('set-scheda-inizia');if(_siS)S.settings.schedaInizia=_siS.checked;
  var _sfS=document.getElementById('set-scheda-fatti');if(_sfS)S.settings.schedaFatti=_sfS.checked;
  var _hvS=document.getElementById('set-home-dividi');
  if(_hvS)S.settings.homeDividi=_hvS.checked;
  var _tlS=document.getElementById('set-timer-last');
  S.settings.autoTimerLastEx=_tlS?_tlS.checked:true;
  var _fsS=document.getElementById('set-fullscreen-rest');
  S.settings.fullscreenOnRest=_fsS?_fsS.checked:false;
  var _sdS=document.getElementById('set-streak-days');
  S.settings.streakMinDays=_sdS?+_sdS.value:3;
  var _volS=document.getElementById('set-timer-volume');
  S.settings.timerVolume=_volS?+_volS.value:1.0;
  if(_ntS)S.settings.ntfyTopic=_ntS.value.trim();
  var _nm=document.getElementById('set-notif-mode');
  if(_nm)S.settings.notifMode=_nm.value==='gymboard'?'gymboard':'ntfy';
  _lastPreset=S.settings.restTimer;
  // un recupero in corso o in pausa continua com'era; a barra ferma vale subito il nuovo tempo
  if(_restState()==='idle'){_restTotal=_lastPreset;_restSec=_lastPreset;}
  if(_sess)renderSessionPage();   // allenamento in corso (ridotto): le nuove opzioni valgono subito (dopo averle lette tutte)
  // Esercizi tolti dall'elenco: se hanno serie nello storico, decide l'utente se eliminarle
  var _removedNorm=[],_removedNames=[],_affSess=0;
  if(_tempEsDb!==null){
    (S.esDb||[]).forEach(function(n){
      if(!_tempEsDb.some(function(m){return m.toLowerCase()===n.toLowerCase();})){_removedNames.push(n);_removedNorm.push(n.toLowerCase().trim());}
    });
    if(_removedNorm.length)S.sessioni.forEach(function(sess){
      if((sess.esercizi||[]).some(function(e){return _removedNorm.indexOf((e.nome||'').trim().toLowerCase())>=0;}))_affSess++;
    });
  }
  var finish=function(delHist){
    var _removedCount=0,_tE=_tempEsDb,_tP=_tempPresaDb;
    if(_tempEsDb!==null){
      var _tolti=[];
      if(delHist){
        S.sessioni.forEach(function(sess){
          if(sess.esercizi){
            var before=sess.esercizi.length;
            sess.esercizi=sess.esercizi.filter(function(e){var via=_removedNorm.indexOf((e.nome||'').trim().toLowerCase())>=0;if(via)_tolti.push(e);return !via;});
            _removedCount+=before-sess.esercizi.length;
          }
        });
        _prDopoTolti([{esercizi:_tolti}]);   // i record di quegli esercizi non restano
      }
      // i nomi tolti non vengono piu' reinseriti in automatico all'avvio
      if(!S.esDbHidden)S.esDbHidden=[];
      _removedNorm.forEach(function(k){if(S.esDbHidden.indexOf(k)<0)S.esDbHidden.push(k);});
      S.esDb=_tempEsDb.slice();
      var _vis={};S.esDb.forEach(function(n){_vis[n.toLowerCase().trim()]=1;});
      S.esDbHidden=S.esDbHidden.filter(function(k){return !_vis[k];});
      _tempEsDb=null;
    }
    // prese prima di chiudere: chiudendo dentro una categoria si riapre l'elenco, che rilegge le prese salvate
    if(_tempPresaDb!==null){S.presaDb=_tempPresaDb.slice();_tempPresaDb=null;}
    // memoria piena: i dati tornano quelli salvati e le Impostazioni restano aperte con i campi scritti (si puo' riprovare)
    if(!salvaSicuro()){
      _tempEsDb=_tE;_tempPresaDb=_tP;_lastPreset=S.settings.restTimer;
      if(_restState()==='idle'){_restTotal=_lastPreset;_restSec=_lastPreset;}
      if(_sess)renderSessionPage();
      if(!document.getElementById('mo-settings').classList.contains('open'))openMo('mo-settings');
      return;
    }
    renderAll();_chiudi();
    // appena passati ad Avanzato: mini tutorial (dice gia' lui che e' salvato: niente messaggio sopra i suoi pulsanti)
    if(_eraBase&&!_livBase()){setTimeout(function(){ltApri('breve');},350);if(!_removedCount)return;}
    if(_removedCount>0)ping(_removedCount+(_removedCount===1?' esercizio eliminato':' esercizi eliminati')+' dallo storico','yw');
    else ping('Impostazioni salvate');
  };
  if(_affSess>0){
    var _lbl=_removedNames.length===1?'\u201C'+_removedNames[0]+'\u201D':_removedNames.length+' esercizi';
    askChoice('Eliminare anche lo storico?',
      'Hai tolto '+_lbl+' dall\u2019elenco. '+(_affSess===1?'Un allenamento salvato contiene':_affSess+' allenamenti salvati contengono')+' le sue serie: puoi tenerle oppure eliminarle.',
      [{label:'Elimina anche lo storico',kind:'destructive',fn:function(){finish(true);}},
       {label:'Tieni lo storico',kind:'cancel',fn:function(){finish(false);}}]);
  } else finish(false);
}
// ── Notifiche di fine recupero: GymBoard (Web Push) oppure app ntfy ──
// La scelta vale con Salva; l'attivazione (permesso dell'iPhone) avviene subito, al tocco.
function setNotifOpt(mode){
  mode=mode==='gymboard'?'gymboard':'ntfy';
  var h=document.getElementById('set-notif-mode');if(h)h.value=mode;
  document.querySelectorAll('[data-notif-opt]').forEach(function(b){var on=b.dataset.notifOpt===mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
  var g=document.getElementById('notif-gymboard'),n=document.getElementById('notif-ntfy');
  if(g)g.style.display=mode==='gymboard'?'':'none';
  if(n)n.style.display=mode==='ntfy'?'':'none';
  _renderPushState();
}
// Su iPhone le notifiche delle app web esistono solo nell'app aperta dall'icona della schermata Home (iOS 16.4+)
function _pushSupported(){
  return location.protocol==='https:'&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
}
function _pushActive(){return !!_pushSub()&&_pushSupported()&&Notification.permission==='granted';}
function _renderPushState(){
  var st=document.getElementById('push-state'),en=document.getElementById('push-enable'),te=document.getElementById('push-test');
  if(!st)return;
  var msg,active=false;
  if(!_pushSupported())msg='Disponibili solo aprendo GymBoard dall\u2019icona nella schermata Home (iPhone con iOS 16.4 o successivo).';
  else if(Notification.permission==='denied')msg='Notifiche bloccate: riattivale in Impostazioni dell\u2019iPhone \u203A Notifiche \u203A GymBoard.';
  else if(_pushActive()){msg='Attive su questo iPhone.';active=true;}
  else msg='Non ancora attive su questo iPhone.';
  st.textContent=msg;st.classList.toggle('ok',active);
  if(en)en.style.display=active||!_pushSupported()?'none':'';
  if(te)te.style.display=active?'':'none';
}
function _b64uBytes(s){
  s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';
  var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;
}
function _pushSave(sub){
  try{localStorage.setItem('gymboard-push',JSON.stringify(sub));}catch(e){}
}
function pushEnable(){
  if(!_pushSupported())return ping('Apri GymBoard dall\u2019icona nella schermata Home per attivare le notifiche','err');
  var key=_b64uBytes(PUSH_KEY);
  // il permesso va chiesto subito, dentro il tocco (iPhone lo richiede)
  Notification.requestPermission().then(function(p){
    if(p!=='granted')throw new Error('denied');
    return navigator.serviceWorker.ready;
  }).then(function(reg){
    return reg.pushManager.getSubscription().then(function(old){
      // un'iscrizione fatta con un'altra chiave del server va rifatta
      var k=old&&old.options&&old.options.applicationServerKey;
      var same=!!k&&new Uint8Array(k).join()===key.join();
      if(old&&same)return old;
      return (old?old.unsubscribe():Promise.resolve()).then(function(){
        return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      });
    });
  }).then(function(sub){
    _pushSave(sub.toJSON());_renderPushState();_bkUI();_bkPush();
    ping('Notifiche di GymBoard attive','ok');
  }).catch(function(e){
    _renderPushState();
    ping(e&&e.message==='denied'?'Permesso non dato: puoi darlo in Impostazioni dell\u2019iPhone \u203A Notifiche \u203A GymBoard':'Attivazione non riuscita: '+((e&&e.message)||e),'err');
  });
}
// Prova: si sceglie con la rotella dei secondi dopo quanto arriva (di base 10 s, il tempo di bloccare il telefono);
// poi si controlla l'esito presso il server
function pushTest(btn){
  if(!_pushSub())return ping('Attiva prima le notifiche','err');
  msApri(btn);
}
function pushTestInvia(){
  var sub=_pushSub();if(!sub)return ping('Attiva prima le notifiche','err');
  var sec=Math.max(0,Math.min(59,minSecVal('push-test')));
  fetch(PUSH_SERVER+'/schedule',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
    body:JSON.stringify({sub:sub,slot:'test',at:Date.now()+sec*1000,title:'GymBoard',body:'Notifica di prova: a fine recupero suoner\u00e0 cos\u00ec, anche a telefono bloccato.'})})
    .then(function(r){
      if(!r.ok)throw new Error('HTTP '+r.status);
      ping(sec?'Arriva tra '+fmtDur(sec)+': blocca pure il telefono':'Notifica inviata','ok');
      setTimeout(function(){_pushCheckTest(sub);},sec*1000+6000);
    })
    .catch(function(){ping('Server delle notifiche non raggiungibile (sei online?)','err');});
}
function _pushCheckTest(sub){
  fetch(PUSH_SERVER+'/status',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({sub:sub,slot:'test'})})
    .then(function(r){return r.json();})
    .then(function(d){
      var l=d&&d.last;if(!l||(l.status>=200&&l.status<300))return;
      if(l.status===404||l.status===410){try{localStorage.removeItem('gymboard-push');}catch(e){}_renderPushState();
        return ping('Iscrizione alle notifiche scaduta: tocca di nuovo “Attiva notifiche”','err');}
      ping('La prova non \u00e8 stata consegnata ('+(l.status||'nessuna risposta')+(l.reason?': '+l.reason.slice(0,80):'')+')','err');
    }).catch(function(){});
}
// All'apertura: l'iscrizione puo' essere cambiata o revocata dall'iPhone, si riallinea la copia salvata
function _pushRefresh(){
  if(!_pushSupported()||!_pushSub())return;
  navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription();}).then(function(s){
    if(s)_pushSave(s.toJSON());
    else{try{localStorage.removeItem('gymboard-push');}catch(e){}}
  }).catch(function(){});
}
function renderEsDb(){
  var list=document.getElementById('esdb-list');
  var emp=document.getElementById('esdb-empty');
  if(!list)return;
  var q=((document.getElementById('esdb-search-inp')||{}).value||'').trim().toLowerCase();
  var db=(_tempEsDb!==null?_tempEsDb:(S.esDb||[])).slice().sort(function(a,b){return a.localeCompare(b);});
  var filtered=q?db.filter(function(n){return n.toLowerCase().indexOf(q)>=0;}):db;
  if(!filtered.length){
    list.innerHTML='';
    if(emp){emp.style.display='';emp.textContent=q&&db.length?'Nessun risultato per \u201C'+q+'\u201D':'Ancora nessun esercizio salvato.';}
    return;
  }
  if(emp)emp.style.display='none';
  list.innerHTML=filtered.map(function(n){
    var useCount=_esDbUseCount(n);
    return '<span class="esdb-tag">'+esc(n)+(useCount>0?'<span class="esdb-count">in scheda</span>':'')+
      '<button onclick="delEsDb(\''+jsArg(n)+'\');event.stopPropagation()" title="Rimuovi" aria-label="Rimuovi '+esc(n)+'">&#x2715;</button></span>';
  }).join('');
}
function _esDbUseCount(nome){
  var norm=nome.trim().toLowerCase(),cnt=0;
  getScheda().forEach(function(g){esPiatti(g).forEach(function(e){if((e.nome||'').trim().toLowerCase()===norm)cnt++;});});
  return cnt;
}
function addEsDbManual(){
  var inp=document.getElementById('esdb-add-inp');
  if(!inp)return;
  var val=inp.value.trim();
  if(!val)return ping('Inserisci un nome esercizio','err');
  if(_tempEsDb===null)_tempEsDb=(S.esDb&&S.esDb.length)?S.esDb.slice():[];
  var norm=val.toLowerCase();
  if(_tempEsDb.some(function(n){return n.toLowerCase()===norm;}))
    return ping('Esercizio gi\xe0 nell\u2019elenco','yw');
  _tempEsDb.push(val);
  inp.value='';
  renderEsDb();
  ping('Aggiunto. Tocca Salva in alto per confermare','ok');
}
function clearEsDb(){
  if(!(S.esDb&&S.esDb.length))return ping('L’elenco è già vuoto','err');
  confirmDel('Svuotare l\u2019elenco?',(S.esDb.length===1?'L\u2019esercizio salvato esce':'Tutti i '+S.esDb.length+' esercizi salvati escono')+' dall\u2019elenco. Scheda e storico restano come sono.',function(){
    // i nomi svuotati non vengono reinseriti in automatico alla riapertura (lo storico resta)
    if(!S.esDbHidden)S.esDbHidden=[];
    S.esDb.forEach(function(n){var k=n.toLowerCase().trim();if(S.esDbHidden.indexOf(k)<0)S.esDbHidden.push(k);});
    S.esDb=[];_tempEsDb=[];
    if(!salvaSicuro()){_tempEsDb=null;openMo('mo-settings');renderEsDb();return;}
    openMo('mo-settings');renderEsDb();ping('Elenco svuotato');   // le Impostazioni restano aperte, con le altre modifiche
  },'Svuota');
}
// ══════════════════════════════════════════
// DATABASE PRESE
// ══════════════════════════════════════════
function renderPresaDb(){
  var list=document.getElementById('presadb-list');
  var emp=document.getElementById('presadb-empty');
  if(!list)return;
  var q=((document.getElementById('presadb-search-inp')||{}).value||'').trim().toLowerCase();
  var db=(_tempPresaDb!==null?_tempPresaDb:(S.presaDb||[])).slice().sort(function(a,b){return a.localeCompare(b);});
  var filtered=q?db.filter(function(n){return n.toLowerCase().indexOf(q)>=0;}):db;
  if(!filtered.length){
    list.innerHTML='';
    if(emp){emp.style.display='';emp.textContent=q&&db.length?'Nessun risultato per \u201C'+q+'\u201D':'Nessuna presa salvata ancora.';}
    return;
  }
  if(emp)emp.style.display='none';
  list.innerHTML=filtered.map(function(n){
    return '<span class="presadb-tag">'+esc(n)+'<button onclick="delPresaDb(\''+jsArg(n)+'\')" title="Rimuovi" aria-label="Rimuovi '+esc(n)+'">&#x2715;</button></span>';
  }).join('');
}
function delPresaDb(nome){
  if(_tempPresaDb===null)_tempPresaDb=(S.presaDb&&S.presaDb.length)?S.presaDb.slice():[];
  _tempPresaDb=_tempPresaDb.filter(function(n){return n.toLowerCase()!==nome.toLowerCase();});
  renderPresaDb();ping('Rimossa. Tocca Salva in alto per confermare','yw');
}
function clearPresaDb(){
  if(!(S.presaDb&&S.presaDb.length))return ping('L’elenco è già vuoto','err');
  confirmDel('Svuotare l\u2019elenco delle prese?',(S.presaDb.length===1?'La presa salvata esce':'Tutte le '+S.presaDb.length+' prese salvate escono')+' dall\u2019elenco. Scheda e storico restano come sono.',function(){
    S.presaDb=[];_tempPresaDb=[];
    if(!salvaSicuro()){_tempPresaDb=null;openMo('mo-settings');renderPresaDb();return;}
    openMo('mo-settings');renderPresaDb();ping('Elenco svuotato');
  },'Svuota');
}
function addPresaDbManual(){
  var inp=document.getElementById('presadb-add-inp');
  if(!inp)return;
  var val=inp.value.trim();
  if(!val)return ping('Inserisci una presa','err');
  if(_tempPresaDb===null)_tempPresaDb=(S.presaDb&&S.presaDb.length)?S.presaDb.slice():[];
  var norm=val.toLowerCase();
  if(_tempPresaDb.some(function(p){return p.toLowerCase()===norm;}))
    return ping('Presa già presente','yw');
  _tempPresaDb.push(val);
  inp.value='';
  renderPresaDb();ping('Aggiunta. Tocca Salva in alto per confermare','ok');
}
function delEsDb(nome){
  if(_tempEsDb===null)_tempEsDb=S.esDb?S.esDb.slice():[];
  _tempEsDb=_tempEsDb.filter(function(n){return n.toLowerCase()!==nome.toLowerCase();});
  renderEsDb();ping('Rimosso. Tocca Salva in alto per confermare','yw');
}
// ════════════════════════════════════════════════════════════════
// TEMA CHIARO/SCURO
// ════════════════════════════════════════════════════════════════
// Tema: 'auto' segue l'impostazione dell'iPhone, 'light'/'dark' la forzano
// Nota: _initTheme() viene chiamata prima che questa parte dello script sia eseguita,
// quindi niente inizializzazioni a livello globale qui (le sovrascriverebbero).
var _themeMode,_mqDarkObj;
function _mqDark(){if(_mqDarkObj===undefined)_mqDarkObj=(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)'))||null;return _mqDarkObj;}
function _resolveTheme(mode){var mq=_mqDark();return mode==='light'||mode==='dark'?mode:(mq&&!mq.matches?'light':'dark');}
function _applyTheme(mode){
  _themeMode=(mode==='light'||mode==='dark')?mode:'auto';
  var theme=_resolveTheme(_themeMode);
  var prev=document.documentElement.getAttribute('data-theme');
  document.documentElement.setAttribute('data-theme', theme);
  var mc=document.getElementById('meta-theme-color');
  if(mc) mc.setAttribute('content', theme==='light'?'#F2F2F7':'#000000');
  document.querySelectorAll('[data-theme-opt]').forEach(function(b){
    var on=b.dataset.themeOpt===_themeMode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
  // i grafici leggono i colori del tema: ridisegna la pagina se il tema e' cambiato
  if(prev&&prev!==theme&&typeof renderAll==='function'){try{renderAll();}catch(e){}}
}
function setThemeMode(mode){
  _applyTheme(mode);
  try{if(_themeMode==='auto')localStorage.removeItem('gymboard-theme');else localStorage.setItem('gymboard-theme',_themeMode);}catch(e){}
}
function _initTheme(){
  var saved=null;
  try{saved=localStorage.getItem('gymboard-theme');}catch(e){}
  _applyTheme(saved||'auto');
  var mq=_mqDark();
  if(mq&&!mq._gbBound){
    mq._gbBound=true;
    var onChange=function(){if((_themeMode||'auto')==='auto')_applyTheme('auto');};
    if(mq.addEventListener)mq.addEventListener('change',onChange);else if(mq.addListener)mq.addListener(onChange);
  }
}
// ════════════════════════════════════════════════════════════════
// PWA — manifest blob + service worker blob + install prompt
// ════════════════════════════════════════════════════════════════
var _deferredInstall=null;
function _initPWA(){
  // Service worker (file sw.js): permette di aprire l'app anche senza connessione
  if('serviceWorker' in navigator&&location.protocol==='https:'){
    navigator.serviceWorker.register('./sw.js').catch(function(e){console.warn('SW:',e);});
  }
  // Chiede al browser di non cancellare mai i dati salvati
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});}catch(e){}
}
function installPWA(){
  if(!_deferredInstall){
    ping('Usa il menu del browser → “Aggiungi a schermata Home”','ok');return;
  }
  _deferredInstall.prompt();
  _deferredInstall.userChoice.then(function(r){
    _deferredInstall=null;
    var btn=document.getElementById('btn-install-pwa-wrap');
    if(btn)btn.style.display='none';
  });
}
