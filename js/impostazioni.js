// GymBoard — Impostazioni: preferenze, elenchi esercizi e prese, backup, tema, installazione
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, circuiti, recupero, impostazioni, avvio.

// ══════════════════════════════════════════
// SETTINGS
// ══════════════════════════════════════════
// ── Impostazioni a categorie (come sull'iPhone): pagina principale con le categorie, ognuna con la sua pagina.
// I valori restano nei campi mentre si passa da una pagina all'altra: Salva li salva tutti, Annulla li scarta tutti.
var SET_PNL={profilo:'Profilo',home:'Home',allenamento:'Allenamento',scheda:'Scheda e settimana',notifiche:'Suono e notifiche',aspetto:'Aspetto',esercizi:'Esercizi e prese',account:'Account',backup:'Backup',guida:'Guida',profili:'Profili'};
// fermo = senza l'animazione di entrata (la pagina e' gia' al suo posto: gesto dal bordo appena finito)
function setPnl(id,fermo){
  if(id&&!SET_PNL[id])id='';
  document.querySelectorAll('#mo-settings .set-pnl').forEach(function(p){
    var on=p.id===(id?'set-p-'+id:'set-main');
    // senza animazione solo questa volta: nascosta o riaperta normalmente, la pagina torna ad animarsi
    if(on&&fermo)p.style.animation='none';else if(!on||!p.classList.contains('on'))p.style.animation='';
    p.classList.toggle('on',on);
  });
  var mo=document.getElementById('mo-settings');if(mo)mo.classList.toggle('set-sub',!!id);
  var l=document.getElementById('set-sh-l'),t=document.getElementById('set-sh-t');
  if(l){
    if(id){l.dataset.a='set-back';l.innerHTML=ic('back')+'<span>Impostazioni</span>';l.setAttribute('aria-label','Torna alle Impostazioni');}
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
// Dentro una sezione, il gesto dal bordo sinistro verso destra torna all'elenco, come su iPhone: la sezione segue il dito
// e sotto rientra l'elenco (piu' lento, un po' scurito); lasciata oltre un terzo (o con uno scatto) torna indietro,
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
    if(ridotto()){pulisci(c);if(indietro)setPnl('',true);return;}
    var tr='transform .24s cubic-bezier(.2,.8,.2,1),opacity .24s';c.pnl.style.transition=tr;c.main.style.transition=tr;
    posa(c,indietro?c.w:0);
    setTimeout(function(){pulisci(c);if(indietro)setPnl('',true);},indietro?240:250);
  };
  document.addEventListener('touchstart',function(e){
    g=null;
    var mo=document.getElementById('mo-settings');
    if(e.touches.length!==1||!mo||!mo.classList.contains('open')||!mo.classList.contains('set-sub'))return;
    var mb=mo.querySelector('.mb2'),pnl=mo.querySelector('.set-pnl.on'),main=document.getElementById('set-main'),t=e.touches[0];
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
function _setPassoVis(){var c=document.getElementById('set-serie-pm');['set-passo-row','set-mezzo-row','set-scrivi-row'].forEach(function(id){var r=document.getElementById(id);if(c&&r)r.style.display=c.checked?'':'none';});}
// lasciando il campo, un passo non valido (0, oltre 100) torna quello salvato
function _passoFissa(el){var v=String(el.value).trim();if(v==='')return;var n=_numVal(v);if(!(n>0&&n<=100))el.value=_pmKgTxt(_pmPasso());}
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
  var _scEl=document.getElementById('set-serie-copia');if(_scEl)_scEl.checked=S.settings.serieCopia===true;
  var _spEl=document.getElementById('set-serie-pm');if(_spEl)_spEl.checked=S.settings.seriePiuMeno===true;
  var _smEl=document.getElementById('set-serie-mezzo');if(_smEl)_smEl.checked=S.settings.serieMezzo===true;
  var _swEl=document.getElementById('set-serie-scrivi');if(_swEl)_swEl.checked=S.settings.serieScrivi==='modifica';
  var _paEl=document.getElementById('set-passo');if(_paEl)_paEl.value=_pmKgTxt(_pmPasso());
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
  setNotifOpt(S.settings.notifMode);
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
  // Salva dentro una categoria (es. Home): si torna all'elenco delle Impostazioni; dall'elenco: si chiude
  var _inCat=!!document.querySelector('#mo-settings.set-sub');
  var _chiudi=function(){if(_inCat){openSettings();}else closeMo();};
  var _ntS=document.getElementById('set-ntfy-topic');
  if(_ntS){
    var _nt=_ntS.value.trim();
    // ntfy accetta solo lettere, numeri, - e _ (max 64): altrimenti le notifiche fallirebbero in silenzio
    if(_nt&&!/^[-_A-Za-z0-9]{1,64}$/.test(_nt)){
      _ntS.classList.add('err');_ntS.focus();setTimeout(function(){_ntS.classList.remove('err');},1600);
      return ping('Il canale pu\u00f2 contenere solo lettere, numeri, - e _','err');
    }
  }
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
  var _scS=document.getElementById('set-serie-copia');if(_scS)S.settings.serieCopia=_scS.checked;
  var _spS=document.getElementById('set-serie-pm');if(_spS)S.settings.seriePiuMeno=_spS.checked;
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
      ping('La prova non e\u2019 stata consegnata ('+(l.status||'nessuna risposta')+(l.reason?': '+l.reason.slice(0,80):'')+')','err');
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
// ══════════════════════════════════════════
// BACKUP: ultimo backup, promemoria scritto e (facoltativa) notifica settimanale alle 9:00 del giorno scelto
// ══════════════════════════════════════════
// Memoria 'gymboard-backup' (solo su questo telefono, non nei backup): ultimo = quando e' stato scaricato l'ultimo
// backup; imp = impronta dei dati in quel momento (dati diversi = "dati nuovi da salvare"); push/pushEp = ora del
// promemoria programmato sul server e per quale iscrizione. Al server va solo l'ora: niente scheda, pesi o storico.
var BK_KEY='gymboard-backup',BK_SETTIMANA=7*864e5,_bkImp=null,_bkT=0,_bkReq=0;
function _bkLeggi(){try{var b=JSON.parse(localStorage.getItem(BK_KEY)||'null');return b&&typeof b==='object'?b:{};}catch(e){return {};}}
// true se scritto davvero (false: memoria piena): chi dice "fatto" all'utente lo controlla
function _bkScrivi(b){if(_azzerato)return false;try{localStorage.setItem(BK_KEY,JSON.stringify(b));return true;}catch(e){return false;}}
// impronta dei dati (allenamenti, pesate, schede, record, elenchi): cambia se cambia qualcosa da salvare
// tutto=true: anche le impostazioni (serve per dire se l'ultimo backup contiene proprio tutto, Cancella tutti i dati)
function _bkImpronta(tutto){
  // tutti i profili (v57): un backup li contiene tutti
  var t=JSON.stringify(_profTutti().map(function(p){var d=p.dati;return [p.id,d.programmi,d.sessioni,d.peso,d.pr,d.esDb,d.presaDb].concat(tutto?[d.settings]:[]);})),h=5381;
  for(var i=0;i<t.length;i++)h=(h*33+t.charCodeAt(i))|0;
  return t.length+'.'+(h>>>0).toString(36);
}
// mai fatto un backup: si conta dalla prima registrazione utile (primo allenamento o prima pesata)
function _bkPrimo(){
  var m='';
  _profTutti().forEach(function(p){(p.dati.sessioni||[]).concat(p.dati.peso||[]).forEach(function(x){var d=x&&String(x.data||'');if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&(!m||d<m))m=d;});});
  return m?new Date(m+'T00:00:00').getTime():0;
}
function _bkStato(){
  var b=_bkLeggi(),ha=_profTutti().some(function(p){return (p.dati.sessioni||[]).length>0||(p.dati.peso||[]).length>0;});
  if(_bkImp===null)_bkImp=_bkImpronta();
  var ultimo=+b.ultimo||0,base=ultimo||_bkPrimo(),nuovi=ha&&_bkImp!==b.imp;
  return {ultimo:ultimo,nuovi:nuovi,base:base,dovuto:nuovi&&base>0&&Date.now()>=base+BK_SETTIMANA};
}
// dopo ogni salvataggio (raggruppati): si ricalcola l'impronta, il promemoria e la riga della Home
function _bkDopoSalva(){
  clearTimeout(_bkT);
  _bkT=setTimeout(function(){_bkImp=_bkImpronta();_bkAggiorna();},800);
}
// f = file consegnato: conta il contenuto del file (preparato prima), non i dati di adesso
function _bkFatto(f){
  var b=_bkLeggi();b.ultimo=Date.now();
  b.imp=f&&f._imp?f._imp:_bkImpronta();b.impT=f&&f._impT?f._impT:_bkImpronta(true);
  _bkImp=_bkImpronta();_bkScrivi(b);_bkAggiorna();
}
// dati appena ripristinati da un file di backup: sono gia' salvati in quel file
function _bkImportato(){var b=_bkLeggi();b.imp=_bkImp=_bkImpronta();b.impT=_bkImpronta(true);_bkScrivi(b);_bkAggiorna();}
function _bkAggiorna(){_bkPush();_bkUI();_bkHome();}
function _bkData(ts){var d=new Date(ts);return d.getDate()+' '+['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][d.getMonth()]+' '+d.getFullYear();}
// Home: una riga discreta, solo quando serve
function _bkHome(){
  var el=document.getElementById('home-bk');if(!el)return;
  // con l'account i dati sono gia' salvati sul server: niente riga (il backup resta, in Impostazioni › Backup)
  var st=_bkStato(),acc=typeof _syAttivo==='function'&&_syAttivo();
  if(acc){el.innerHTML='';return;}
  el.innerHTML=st.dovuto?'<button class="home-bk" type="button" data-a="export-data">'+
    '<span class="hb-ic" aria-hidden="true">'+ic('backup')+'</span>'+
    '<span class="hb-t">'+(st.ultimo?'Dati nuovi da salvare':'Nessun backup ancora')+'</span><span class="hb-a">Salva</span></button>':'';
  if(st.dovuto)_bkPreparaPoi();
}
// Impostazioni › Backup
function _bkUI(){
  var st=_bkStato(),t=document.getElementById('set-bk-t'),v=document.getElementById('set-bk-v'),s=document.getElementById('set-bk-s');
  if(t)t.textContent=st.ultimo?'Ultimo backup':'Nessun backup ancora';
  if(v)v.textContent=st.ultimo?_bkData(st.ultimo):'';
  if(s){s.hidden=!st.dovuto;s.textContent=st.dovuto?'Dati nuovi da salvare':'';}
  var ac=document.getElementById('set-bk-acc');if(ac)ac.hidden=!(typeof _syAttivo==='function'&&_syAttivo());
  var c=document.getElementById('set-bk-notifica'),h=document.getElementById('set-bk-push'),g=document.getElementById('set-bk-giorno-row');
  if(h)h.hidden=!(c&&c.checked&&!_pushActive());
  if(g)g.style.display=c&&c.checked?'':'none';
}
function _bkApri(){closeMo();setTimeout(function(){openSettings('backup');},60);}
// Giorno della settimana scelto (0 = domenica ... 6 = sabato; di base lunedi') alle 9:00, ora del telefono,
// a partire da t: lo stesso giorno se e' quel giorno prima delle 9
function _bkGiorno(){var g=parseInt(S.settings.backupGiorno,10);return g>=0&&g<=6?g:1;}
function _bkProssimo(t,dow){
  var d=new Date(t);d.setHours(9,0,0,0);d.setDate(d.getDate()+(dow-d.getDay()+7)%7);
  if(d.getTime()<t)d.setDate(d.getDate()+7);
  return d.getTime();
}
// Se il promemoria viene ignorato e GymBoard non si riapre, si ripete per altre 3 settimane, sempre alle 9 del
// giorno scelto (calcolate qui, con l'ora legale giusta); riaprendo GymBoard tutto si riprogramma da capo
function _bkPoi(at){var o=[],t=at;for(var i=0;i<3;i++){t=_bkProssimo(t+60000,_bkGiorno());o.push(t);}return o;}
// Notifica facoltativa (Impostazioni › Backup): il server la manda alle 9 del giorno scelto anche con GymBoard chiusa,
// solo se allora e' passata almeno una settimana dall'ultimo backup e ci sono dati nuovi; fatto il backup si annulla.
function _bkPush(){
  var sub=_pushSub(),b=_bkLeggi(),st=_bkStato();
  var at=S.settings.backupNotifica===true&&sub&&st.nuovi&&st.base>0?_bkProssimo(Math.max(Date.now(),st.base+BK_SETTIMANA),_bkGiorno()):0;
  var ep=sub?sub.endpoint:'';
  if((+b.push||0)===at&&(!at||b.pushEp===ep))return;   // gia' a posto
  if(!sub){b.push=0;_bkScrivi(b);return;}              // iscrizione revocata dall'iPhone: niente da annullare qui
  var gen=++_bkReq;
  fetch(PUSH_SERVER+(at?'/schedule':'/cancel'),{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
    body:JSON.stringify(at?{sub:sub,slot:'backup',at:at,poi:_bkPoi(at)}:{sub:sub,slot:'backup'})})
    .then(function(r){
      if(!r.ok)throw new Error('HTTP '+r.status);
      if(gen!==_bkReq)return;
      var b2=_bkLeggi();b2.push=at;b2.pushEp=ep;_bkScrivi(b2);
    }).catch(function(){});   // senza rete: si riprova al prossimo salvataggio o alla prossima apertura
}
// All'avvio: stato iniziale, apertura dalla notifica (#backup) o dal tocco con GymBoard gia' aperta
function _bkInit(){
  _bkImp=_bkImpronta();_bkHome();
  var hash=function(){
    if(location.hash!=='#backup')return;
    try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
    setTimeout(_bkApri,300);
  };
  hash();window.addEventListener('hashchange',hash);
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',function(e){if(e.data&&e.data.gymboard==='apri-backup')_bkApri();});
  setTimeout(_bkPush,1500);   // dopo il riallineamento dell'iscrizione alle notifiche
}
function exportCSV(){
  try{
    // una riga per ogni serie, con il suo tipo: riscaldamento, lavoro, drop (dopo la sua serie), cardio
    var rows=[['Data','Giorno','Esercizio','Tipo','Serie','Peso(kg)','Rep','Completata']];
    _perDataDesc(S.sessioni).slice().reverse().forEach(function(sess){
      var gNome=(giornoAnyById(sess.schedaId)||{}).nome||'';
      (sess.esercizi||[]).forEach(function(e){
        var riga=function(tipo,n,x){rows.push([sess.data,gNome,e.nome,tipo,n,x.peso||'',e.modo==='tempo'&&tipo!=='drop'?(x.sec?x.sec+' s':''):(x.rep||''),x.completata?'si':'no']);};
        // cardio: una riga con minuti e parametri (al posto delle ripetizioni)
        if(isCardio(e)){rows.push([sess.data,gNome,e.nome,'cardio','','',_cardioTesto(e),e.completata?'si':'no']);return;}
        (e.warmupSerie||[]).forEach(function(w,wi){riga('riscaldamento','W'+(wi+1),w);});
        var n=0;
        (e.serie||[]).forEach(function(s){
          if(s.warmup){riga('riscaldamento','W',s);return;}
          n++;riga('lavoro',n,s);
          (s.drops||[]).forEach(function(d,di){riga('drop',n+'.'+(di+1),d);});
        });
      });
    });
    var csv=rows.map(function(r){return r.map(function(v){return '"'+String(v).replace(/"/g,'""')+'"';}).join(',');}).join('\n');
    var b=new Blob([csv],{type:'text/csv;charset=utf-8;'});
    var a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download='gymboard-storico-'+today()+'.csv';a.click();
    ping('CSV scaricato');
  }catch(e){ping('Errore export CSV','err');}
}
// ══════════════════════════════════════════
// BACKUP CIFRATO: password scelta dall'utente, file salvato con la condivisione dell'iPhone (Salva in File › iCloud)
// ══════════════════════════════════════════
// Il file cifrato: {gymboard:'backup-cifrato',v:1,kdf:{nome,giri,sale},iv,dati}; dati = AES-GCM 256 del backup (JSON),
// chiave derivata dalla password con PBKDF2-SHA256. Sul telefono (in 'gymboard-backup', mai nei backup) si tiene solo la
// chiave derivata e il suo sale (ck, cs), non la password: cosi' "Salva" non la richiede ogni volta.
var BK_GIRI=310000,_bkPronto=null;
function _b64(u){var s='',i;u=new Uint8Array(u);for(i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}
function _unb64(t){var s=atob(String(t||'')),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}
function _bkCryptoOk(){return !!(window.crypto&&crypto.subtle&&window.TextEncoder);}
function _bkDeriva(pw,sale,giri){
  return crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits'])
    .then(function(k){return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:sale,iterations:giri},k,256);});
}
function _bkChiave(raw,uso){return crypto.subtle.importKey('raw',raw,'AES-GCM',false,[uso]);}
function _bkHaPw(){var b=_bkLeggi();return !!(b.ck&&b.cs);}
// testo del backup -> testo del file cifrato
function _bkCifra(testo){
  var b=_bkLeggi(),iv=crypto.getRandomValues(new Uint8Array(12));
  return _bkChiave(_unb64(b.ck),'encrypt')
    .then(function(k){return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(testo));})
    .then(function(c){return JSON.stringify({gymboard:'backup-cifrato',v:1,kdf:{nome:'PBKDF2-SHA256',giri:+b.cg||BK_GIRI,sale:b.cs},iv:_b64(iv),dati:_b64(c)});});
}
function _bkDecifra(f,raw){
  return _bkChiave(raw,'decrypt')
    .then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:_unb64(f.iv)},k,_unb64(f.dati));})
    .then(function(t){return JSON.parse(new TextDecoder().decode(t));});
}
function _bkNomeFile(){return 'gymboard-backup-'+today()+'.json';}
// Prepara il file in anticipo (Home con promemoria, sezione Backup): al tocco su "Salva" la condivisione si apre
// subito, ancora dentro al tocco (Safari la rifiuta se passa troppo tempo dal tocco).
var _bkPT=0;
function _bkPreparaPoi(){clearTimeout(_bkPT);_bkPT=setTimeout(function(){if(!_bkFileValido())_bkPrepara().catch(function(){});},600);}
function _bkPrepara(){
  var testo=JSON.stringify(R,null,2),cifra=_bkHaPw()&&_bkCryptoOk();
  var p=cifra?_bkCifra(testo):Promise.resolve(testo);
  var pr={testo:testo,cifra:cifra,ck:cifra?_bkLeggi().ck:'',file:null},imp=_bkImpronta(),impT=_bkImpronta(true);_bkPronto=pr;
  return p.then(function(t){pr.file=new File([t],_bkNomeFile(),{type:'application/json'});pr.file._imp=imp;pr.file._impT=impT;return pr;});
}
function _bkFileValido(){
  var p=_bkPronto;
  // stessa password (anche se cambiata da un'altra finestra), stesso giorno, stessi dati
  return p&&p.file&&p.cifra===(_bkHaPw()&&_bkCryptoOk())&&(!p.cifra||p.ck===_bkLeggi().ck)&&p.file.name===_bkNomeFile()&&p.testo===JSON.stringify(R,null,2)?p.file:null;
}
function _bkPuoCondividere(f){try{return !!(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}));}catch(e){return false;}}
// consegna: condivisione dell'iPhone (Salva in File) se c'e', altrimenti download (computer)
function _bkConsegna(f){
  if(_bkPuoCondividere(f)){
    navigator.share({files:[f]}).then(function(){ping('Backup salvato');_bkFatto(f);},function(e){
      if(e&&e.name==='NotAllowedError')_bkProntoChiedi(f);   // troppo tempo dal tocco: si chiede un tocco nuovo
      else if(!e||e.name!=='AbortError')_bkScarica(f);       // condivisione non riuscita: si scarica il file
    });
    return;
  }
  _bkScarica(f);
}
function _bkScarica(f){
  var a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},60000);
  ping('Backup scaricato');_bkFatto(f);
}
// avviso con scelte che, finito, riapre i fogli che erano aperti (es. Impostazioni)
function _bkChiedi(t,m,btns){
  var prima=[].slice.call(document.querySelectorAll('.mo.open')).map(function(x){return x.id;});
  askChoice(t,m,btns.map(function(b){return {label:b.label,kind:b.kind,fn:function(){
    prima.forEach(function(id){var el=document.getElementById(id);if(el)el.classList.add('open');});
    if(b.fn)b.fn();}};}));
}
function _bkProntoChiedi(f){
  _bkChiedi('Backup pronto','Tocca Salva, poi “Salva in File” e scegli una cartella di iCloud Drive.',
    [{label:'Salva',fn:function(){_bkConsegna(f);}},{label:'Annulla',kind:'cancel'}]);
}
// "Salva backup" (Impostazioni e riga della Home)
function exportData(){
  try{
    if(!_bkHaPw()&&!_bkLeggi().noPw&&_bkCryptoOk()){
      _bkChiedi('Proteggere il backup?','Con una password il file si apre solo con GymBoard e solo con quella password.',[
        {label:'Scegli una password',fn:function(){_bkPwApri('nuova',function(){_bkPrepara().then(function(p){_bkProntoChiedi(p.file);});});}},
        {label:'Salva senza password',fn:function(){var b=_bkLeggi();b.noPw=1;
          if(!_bkScrivi(b)){ping('Memoria piena: scelta non salvata','err');return;}exportData();}},
        {label:'Annulla',kind:'cancel'}]);
      return;
    }
    var f=_bkFileValido();
    if(f){_bkConsegna(f);return;}
    _bkPrepara().then(function(p){_bkConsegna(p.file);}).catch(function(){ping('Errore nel backup','err');});
  }catch(e){ping('Errore nel backup','err');}
}
// Password del backup: foglio con due campi (nuova) o uno (per aprire un file cifrato)
var _bkPwCb=null,_bkPwPrima=[];
function _bkPwApri(modo,cb){
  _bkPwPrima=[].slice.call(document.querySelectorAll('.mo.open')).map(function(m){return m.id;});
  document.querySelectorAll('.mo.open').forEach(function(m){m.classList.remove('open');});
  _bkPwCb=cb;
  var mo=document.getElementById('mo-bkpw');mo.dataset.modo=modo;
  var apri=modo==='apri';
  document.getElementById('bkpw-title').textContent=apri?'Backup protetto':(_bkHaPw()?'Cambia password':'Password');
  document.getElementById('bkpw-ok').textContent=apri?'Apri':'Salva';
  document.getElementById('bkpw-2-wrap').style.display=apri?'none':'';
  document.getElementById('bkpw-1-l').textContent=apri?'Password':'Nuova password';
  document.getElementById('bkpw-hint').textContent=apri?'Scrivi la password scelta quando hai salvato questo backup.':
    'Almeno 6 caratteri. Servirà per ripristinare il backup su un altro telefono: se la dimentichi, il backup non si può aprire.';
  document.getElementById('bkpw-togli').style.display=!apri&&_bkHaPw()?'':'none';
  ['bkpw-1','bkpw-2'].forEach(function(id){var i=document.getElementById(id);i.value='';i.autocomplete=apri?'current-password':'new-password';});
  document.getElementById('bkpw-err').textContent='';
  openMo('mo-bkpw');
}
function _bkPwChiudi(){
  document.getElementById('mo-bkpw').classList.remove('open');
  var ae=document.activeElement;if(ae&&ae.blur)ae.blur();_kbCheck();
  _bkPwPrima.forEach(function(id){var el=document.getElementById(id);if(el&&id!=='mo-bkpw')el.classList.add('open');});
  _bkPwPrima=[];
}
function _bkPwErr(t){document.getElementById('bkpw-err').textContent=t;}
function _bkPwOk(){
  var mo=document.getElementById('mo-bkpw'),btn=document.getElementById('bkpw-ok');
  if(btn.disabled)return;
  var p1=document.getElementById('bkpw-1').value,p2=document.getElementById('bkpw-2').value,cb=_bkPwCb;
  if(mo.dataset.modo==='apri'){
    if(!p1){_bkPwErr('Scrivi la password');return;}
    btn.disabled=true;
    Promise.resolve(cb&&cb(p1)).then(function(ok){
      btn.disabled=false;
      if(ok===false){_bkPwErr('Password sbagliata');return;}
      _bkPwChiudi();
    },function(){btn.disabled=false;_bkPwErr('Password sbagliata');});
    return;
  }
  if(p1.length<6){_bkPwErr('Usa almeno 6 caratteri');return;}
  if(p1!==p2){_bkPwErr('Le due password non coincidono');return;}
  btn.disabled=true;
  var sale=crypto.getRandomValues(new Uint8Array(16));
  _bkDeriva(p1,sale,BK_GIRI).then(function(raw){
    btn.disabled=false;
    // Annulla toccato mentre si preparava la chiave (circa un secondo): la password non si attiva
    if(!mo.classList.contains('open')||document.getElementById('bkpw-1').value!==p1)return;
    var b=_bkLeggi();b.ck=_b64(raw);b.cs=_b64(sale);b.cg=BK_GIRI;delete b.noPw;
    // memoria piena: la password NON e' salvata e lo si dice (il prossimo backup sarebbe senza protezione)
    if(!_bkScrivi(b)){_bkPwErr('Memoria del telefono piena: password non salvata');return;}
    _bkPronto=null;_bkPwChiudi();_bkPwUI();_bkPreparaPoi();
    ping('Password salvata');
    if(cb)cb();
  },function(){btn.disabled=false;_bkPwErr('Non è stato possibile salvare la password');});
}
function _bkPwTogli(){
  askChoice('Togliere la password?','I prossimi backup si potranno aprire senza password. Quelli già salvati restano protetti dalla password attuale.',[
    {label:'Togli la password',kind:'destructive',fn:function(){
      var b=_bkLeggi();delete b.ck;delete b.cs;delete b.cg;b.noPw=1;
      if(!_bkScrivi(b)){ping('Memoria piena: password non tolta','err');openMo('mo-bkpw');return;}
      _bkPronto=null;
      _bkPwPrima=_bkPwPrima.filter(function(id){return id!=='mo-bkpw';});
      _bkPwPrima.forEach(function(id){var el=document.getElementById(id);if(el)el.classList.add('open');});_bkPwPrima=[];
      _bkPwUI();_bkPreparaPoi();ping('Password tolta');}},
    {label:'Annulla',kind:'cancel',fn:function(){openMo('mo-bkpw');}}]);
}
function _bkPwUI(){var v=document.getElementById('set-bk-pw-v');if(v)v.textContent=_bkHaPw()?'Attiva':'Nessuna';}
// ══ CANCELLA TUTTI I DATI (Impostazioni › Backup): GymBoard torna come alla prima apertura ══
// Avviso con tre scelte: "Salva prima un backup" (per poter rimettere tutto com'era), "Cancella tutti i dati" (si puo'
// toccare solo dopo AZ_ATTESA secondi, per non cancellare per sbaglio) e "Annulla".
// Si cancellano: dati (scheda, storico, pesate, impostazioni), allenamento in corso, copia dei dati illeggibili, tema,
// stato del backup e promemoria sul server. Restano: l'iscrizione alle notifiche di questo telefono (vale per il
// telefono, non per i dati) e la chiave della password del backup, cosi' i backup protetti gia' salvati si
// ripristinano anche senza ricordare la password.
var AZ_ATTESA=5,_azT=0;
function azzeraChiedi(){
  _bkPreparaPoi();   // file del backup pronto: "Salva prima un backup" apre subito la condivisione
  _bkImp=_bkImpronta();   // impronta di adesso (quella in memoria si aggiorna poco dopo ogni salvataggio)
  // l'ultimo backup contiene tutto solo se i dati (impostazioni comprese) sono identici a quelli del file consegnato
  var st=_bkStato(),bk=_bkLeggi(),coperto=st.ultimo&&bk.impT&&bk.impT===_bkImpronta(true);
  var ha=S.sessioni.length>0||(S.peso||[]).length>0||(S.programmi||[]).some(function(p){return (p.scheda||[]).length>0;});
  var msg='Scheda, allenamenti, pesate e impostazioni verranno cancellati da questo telefono. '+
    (coperto?'Il tuo ultimo backup ('+_bkData(st.ultimo)+') contiene tutti i dati: ripristinandolo torna tutto com\u2019era.':
      ha?'Prima salva un backup: ripristinandolo torna tutto com\u2019era.':'')+
    (_sess||_bozzaSalvata()?' L\u2019allenamento in corso non \u00e8 nel backup e verr\u00e0 perso: finiscilo prima.':'')+
    (_syAttivo()?' Questo dispositivo esce dall\u2019account: i dati nel cloud restano e tornano accedendo di nuovo.':'');
  askChoice('Cancellare tutti i dati?',msg.trim(),[
    {label:'Salva prima un backup',kind:'',fn:function(){openMo('mo-settings');exportData();}},
    {label:'Cancella tutti i dati',kind:'destructive',fn:_azzera},
    {label:'Annulla',kind:'cancel',fn:function(){openMo('mo-settings');}}]);
  // il pulsante rosso si attiva dopo qualche secondo (conto alla rovescia scritto accanto)
  var b=[].slice.call(document.querySelectorAll('#choice-acts button')).filter(function(x){return x.className==='destructive';})[0];
  if(!b)return;
  var t=AZ_ATTESA;clearInterval(_azT);
  var conta=function(){
    if(!b.isConnected){clearInterval(_azT);return;}
    if(t>0){b.disabled=true;b.textContent='Cancella tutti i dati ('+t+')';t--;}
    else{b.disabled=false;b.textContent='Cancella tutti i dati';clearInterval(_azT);}
  };
  conta();_azT=setInterval(conta,1000);
}
var _azzerato=false;   // dati cancellati, in attesa di ricaricare: niente piu' salvataggi
function _azzera(){
  clearInterval(_azT);
  try{
    // allenamento in corso: timer fermi, avviso di fine recupero annullato
    if(_sess){try{_ntfyCancel();}catch(e){}clearAutoSave();_sess=null;}
    // promemoria del backup gia' programmato sul server: si annulla
    var sub=_pushSub(),b=_bkLeggi();
    if(sub&&+b.push)fetch(PUSH_SERVER+'/cancel',{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body:JSON.stringify({sub:sub,slot:'backup'})}).catch(function(){});
    // account: si esce da questo dispositivo (i dati nel cloud restano: accedendo di nuovo tornano)
    [KEY,KEY+'-guasto','gymboard-active','gymboard-theme','gymboard-sync','gymboard-sync-base',PROF_KEY].forEach(function(k){localStorage.removeItem(k);});
    var tieni={};['ck','cs','cg'].forEach(function(k){if(b[k]!=null)tieni[k]=b[k];});
    if(tieni.ck)_bkScrivi(tieni);else localStorage.removeItem(BK_KEY);
    _azzerato=true;
  }catch(e){ping('Non \u00e8 stato possibile cancellare i dati','err');_azzerato=false;return;}
  // come alla prima apertura: si ricarica GymBoard (benvenuto, nessun dato)
  setTimeout(function(){location.reload();},400);
}
// ══ RIPRISTINA (file normale o cifrato) ══
function importData(file){
  if(!file)return;
  var reader=new FileReader();
  reader.onload=function(e){
    var data;
    try{data=JSON.parse(e.target.result);}catch(err){ping('Questo file non è un backup di GymBoard','err');return;}
    if(data&&data.gymboard==='backup-cifrato')_bkApriCifrato(data);else _bkRipristina(data);
  };
  reader.onerror=function(){ping('Impossibile leggere il file','err');};
  reader.readAsText(file);
}
function _bkApriCifrato(f){
  if(!_bkCryptoOk()||!f.kdf||!f.iv||!f.dati){ping('Questo backup non si può aprire qui','err');return;}
  var sale;
  try{sale=_unb64(f.kdf.sale);_unb64(f.iv);_unb64(f.dati);}catch(e){ping('Questo backup \u00e8 danneggiato: i dati restano com\u2019erano','err');return;}
  var giri=Math.min(5e6,Math.max(1000,+f.kdf.giri||BK_GIRI)),b=_bkLeggi();
  var conPw=function(pw){
    var chiave=null;
    return _bkDeriva(pw,sale,giri).then(function(raw){chiave={ck:_b64(raw),cs:f.kdf.sale,cg:giri};return _bkDecifra(f,raw);})
      .then(function(d){setTimeout(function(){_bkRipristina(d,chiave);},300);return true;},function(){return false;});
  };
  // stesso telefono e stessa password: si apre senza chiederla. Stesso sale (nuovo a ogni password scelta) = la chiave
  // e' proprio quella del file: se non si apre, il file e' rovinato (chiedere la password direbbe "Password sbagliata")
  if(b.ck&&b.cs===f.kdf.sale&&(+b.cg||BK_GIRI)===giri){
    _bkDecifra(f,_unb64(b.ck)).then(_bkRipristina,function(){ping('Questo backup è danneggiato: i dati restano com’erano','err');});
    return;
  }
  _bkPwApri('apri',conPw);
}
// Backup letto dal file -> dati puliti, tutti insieme (un file danneggiato non lascia i dati a meta': errore e nulla cambia)
// scartati = pezzi rovinati lasciati fuori (elenchi non validi, voci non leggibili, date impossibili): si dice prima di ripristinare
function _bkDataOk(d){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;
  var t=new Date(d+'T12:00:00');return !isNaN(t)&&ymd(t)===d;   // es. 2026-02-31 non esiste
}
function _bkPulisci(data){
  var sc=0;
  var obj=function(x){return !!x&&typeof x==='object'&&!Array.isArray(x);};
  var arr=function(x){if(x!=null&&!Array.isArray(x))sc++;return Array.isArray(x)?x:[];};
  var tieni=function(a,f){var r=a.filter(f);sc+=a.length-r.length;return r;};
  var giorni=function(sch){return tieni(arr(sch),obj).map(function(g){g.esercizi=tieni(arr(g.esercizi),obj);if(!g.id)g.id=uid();return g;});};
  var progs=Array.isArray(data.programmi)&&data.programmi.length?data.programmi.filter(obj):[{id:'p1',nome:'Programma 1',scheda:data.scheda}];
  if(!progs.length)throw new Error('nessun programma');
  progs.forEach(function(p){if(!p.id)p.id=uid();if(!p.nome)p.nome='Programma';p.scheda=giorni(p.scheda);});
  var attivo=progs.some(function(p){return p.id===data.programmaAttivoId;})?data.programmaAttivoId:progs[0].id;
  var sess=tieni(arr(data.sessioni),function(x){return obj(x)&&_bkDataOk(String(x.data||''));}).map(function(x){
    x.esercizi=tieni(arr(x.esercizi),obj);x.esercizi.forEach(function(e){if(!isCardio(e))e.serie=tieni(arr(e.serie),obj);});
    return x.id?x:Object.assign({},x,{id:uid()});
  });
  return {programmi:progs,programmaAttivoId:attivo,sessioni:sess,scartati:sc};
}
// chiave = {ck,cs,cg} del backup protetto appena aperto con la password (vedi _bkApriCifrato), altrimenti nulla
function _bkRipristina(data,chiave){
    var _v=data&&typeof data==='object'&&(Array.isArray(data.scheda)||Array.isArray(data.programmi));
    if(!_v){ping('Questo file non \u00e8 un backup di GymBoard','err');return;}
    // allenamento in corso: prima si finisce (o si elimina), altrimenti finirebbe in dati diversi da quelli in cui e' iniziato
    if(_sess){askChoice('Allenamento in corso','Prima di ripristinare un backup, finisci o elimina l\u2019allenamento in corso.',[{label:'OK',kind:'',fn:null}]);return;}
    // il file si controlla e si pulisce prima di chiedere: i numeri detti sono quelli che verranno ripristinati
    var pul;
    try{pul=_bkPulisci(JSON.parse(JSON.stringify(data)));}
    catch(e){console.error('backup:',e);ping('Questo backup \u00e8 danneggiato: i dati restano com\u2019erano','err');return;}
    var _pesiOk=function(x){return x&&_bkDataOk(String(x.data||''))&&+x.kg>0;};
    // altri profili nel file (v57): ognuno pulito allo stesso modo; uno rovinato si tralascia (e lo si dice)
    var _obj=function(x){return !!x&&typeof x==='object'&&!Array.isArray(x);},profPul=null,profVia=0;
    if(Array.isArray(data.profili)){profPul=[];var _visti={};data.profili.forEach(function(p){
      if(!_obj(p)||typeof p.id!=='string'||!p.id||p.id===PROF_PRINC||_visti[p.id]||!_obj(p.dati)){profVia++;return;}
      try{
        var d=JSON.parse(JSON.stringify(p.dati)),q=_bkPulisci(JSON.parse(JSON.stringify(d)));
        d.programmi=q.programmi;d.programmaAttivoId=q.programmaAttivoId;d.sessioni=q.sessioni;delete d.scheda;
        d.peso=Array.isArray(d.peso)?d.peso.filter(_pesiOk):[];
        if(!_obj(d.settings))d.settings={};
        PROF_LOCALI.forEach(function(k){delete d.settings[k];});
        if(!_obj(d.pr))d.pr=_prTutti(d);
        ['esDb','presaDb'].forEach(function(k){if(!Array.isArray(d[k]))d[k]=[];});
        _visti[p.id]=1;profPul.push({id:p.id,dati:d});
      }catch(e){profVia++;}
    });}
    var nSess=pul.sessioni.length,nGiorni=pul.programmi.reduce(function(a,p){return a+p.scheda.length;},0);
    (profPul||[]).forEach(function(p){nSess+=p.dati.sessioni.length;nGiorni+=p.dati.programmi.reduce(function(a,x){return a+x.scheda.length;},0);});
    var conta=nGiorni+(nGiorni===1?' giorno e ':' giorni e ')+nSess+(nSess===1?' allenamento':' allenamenti')+
      (profPul&&profPul.length?' in '+(profPul.length+1)+' profili':'');
    // si sostituisce solo cio' che il file contiene (un backup completo contiene tutto)
    var _has=function(k){return Object.prototype.hasOwnProperty.call(data,k);};
    var _keep=[];
    // pesate e impostazioni rovinate: si tralasciano, e lo si dice (le impostazioni allora restano quelle di adesso)
    var _pesiVia=!_has('peso')||data.peso==null?0:Array.isArray(data.peso)?data.peso.filter(function(x){return !_pesiOk(x);}).length:1;
    var _setOk=!!data.settings&&typeof data.settings==='object'&&!Array.isArray(data.settings);
    var _setVia=_has('settings')&&data.settings!=null&&!_setOk;
    // una parte illeggibile (es. le pesate non sono un elenco) non cancella quella di adesso: resta com'e'
    var _pesiLeggo=_has('peso')&&Array.isArray(data.peso);
    if(!_pesiLeggo)_keep.push('le pesate');
    if(!_setOk)_keep.push('le impostazioni');
    confirmDel(
      'Ripristinare il backup?',
      'Contiene '+conta+', che sostituiscono scheda e storico attuali.'+
        (pul.scartati||_pesiVia||_setVia||profVia?' Alcune parti del file sono rovinate e verranno tralasciate.':'')+
        (_keep.length?' Restano come sono '+_keep.join(' e ')+'.':' Anche pesate e impostazioni verranno sostituite.')+
        (profPul?(R.profili.length?' Anche gli altri profili verranno sostituiti.':''):(R.profili.length?' Gli altri profili restano come sono.':'')),
      function(){
        // si ripristina tutto (tutti i profili): si lavora sul principale, poi si torna al profilo in uso se c'e' ancora
        var prima=JSON.stringify(R);
        S=R;S.scheda=getScheda();
        S.programmi=pul.programmi;S.programmaAttivoId=pul.programmaAttivoId;S.scheda=getScheda();
        S.sessioni=pul.sessioni;
        if(_setOk)S.settings=data.settings;
        if(S.settings)delete S.settings.benvenuto;   // ripristinato dal benvenuto: e' gia' fatto
        // record illeggibili nel file: si ricalcolano dagli allenamenti ripristinati
        if(data.pr&&typeof data.pr==='object'&&!Array.isArray(data.pr))S.pr=data.pr;
        else if(_has('pr')){S.pr={};var _ids={};S.sessioni.forEach(function(x){(x.esercizi||[]).forEach(function(e){if(e&&e.esercizioId)_ids[e.esercizioId]=1;});});_prRicalcola(_ids);}
        if(_pesiLeggo)S.peso=data.peso.filter(_pesiOk);
        if(Array.isArray(data.esDb))S.esDb=data.esDb;
        if(Array.isArray(data.presaDb))S.presaDb=data.presaDb;
        if(Array.isArray(data.esDbHidden))S.esDbHidden=data.esDbHidden;
        if(profPul)R.profili=profPul;
        if(!save()){
          // memoria piena: tutto resta com'era (anche in memoria) e lo si dice chiaramente
          _profRadice(JSON.parse(prima));renderAll();
          askChoice('Backup non ripristinato','La memoria del telefono \u00e8 piena: i dati restano com\u2019erano.',[{label:'OK',kind:'',fn:null}]);
          return;
        }
        try{
          load();migrateEsDb();
          _lastPreset=S.settings.restTimer||90;_restSec=_lastPreset;_restTotal=_lastPreset;
          renderAll();
        }catch(e){console.error('dopo il ripristino:',e);}
        if(!_keep.length)_bkImportato();   // backup completo: questi dati sono gia' salvati nel file
        _syDopoRipristino();   // account: nel cloud non si cancella nulla, vincono i dati ripristinati
        // backup protetto aperto con la password su un telefono senza password: la si tiene per i prossimi backup
        // (solo la chiave, mai la password; non se su questo telefono si e' scelto di salvare senza password)
        if(chiave){var bk=_bkLeggi();if(!(bk.ck&&bk.cs)&&!bk.noPw){bk.ck=chiave.ck;bk.cs=chiave.cs;bk.cg=chiave.cg;if(_bkScrivi(bk)){_bkPronto=null;_bkPwUI();}}}
        closeMo();
        var fb=document.getElementById('import-feedback');
        if(fb){fb.textContent='Ripristinati '+conta;fb.style.display='block';}
        ping('Backup ripristinato');
        if(document.body.classList.contains('bv-on'))_bvChiudi();
      },'Ripristina'
    );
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
