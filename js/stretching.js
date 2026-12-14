// GymBoard — Stretching: nella scheda (foglio "Stretching") e durante l'allenamento
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// STRETCHING
// ══════════════════════════════════════════
// Nella scheda: {tipo:'stretching', nome, minuti, voci:[{id,nome,sec,lati}], note}. Tutto facoltativo tranne il tipo:
// senza nome si chiama "Stretching", senza voci in allenamento c'e' solo "Segna come fatto" (come il cardio).
// Voci = esercizi di stretching: nome (dall'elenco per muscolo o scritto), tempo in secondi (0 = nessuno) oppure, con
// modo 'rip' (v62), ripetizioni (rep, 0 = nessuna); lati 2 = "per lato".
// In allenamento: {tipo:'stretching', minutiPrevisti, voci:[{...,fatto}], completata}. Con le voci lo stretching e' fatto
// quando sono spuntate tutte; "Segna come fatto" le spunta tutte (e, gia' fatto, le toglie tutte).
function isStretch(e){return !!e&&e.tipo==='stretching';}
var ST_NOME='Stretching';
// Elenco pronto, per zona: nome e lati (2 = di solito si fa un lato alla volta)
var ST_ELENCO=[
  ['Gambe',[['Quadricipiti',2],['Femorali',2],['Polpacci',2],['Glutei',2],['Flessori dell’anca',2],['Adduttori',1]]],
  ['Busto',[['Pettorali',1],['Dorsali',1],['Schiena bassa',1],['Addominali',1]]],
  ['Braccia e collo',[['Spalle',2],['Tricipiti',2],['Bicipiti',1],['Avambracci',1],['Collo',2]]]];
var ST_SEC=30;   // tempo di partenza di un esercizio nuovo
// Icona verde acqua davanti al nome (come quella del circuito): il nome dice gia' "Stretching" quasi sempre
function _stIc(){return '<span class="st-ic" aria-hidden="true">'+ic('stretch')+'</span>';}
function _stVoci(e){return Array.isArray(e&&e.voci)?e.voci.filter(function(v){return v&&typeof v==='object';}):[];}
// "30 s per lato", "1 min", "10 rip. per lato", "" (senza tempo ne' ripetizioni)
function _stRip(v){return v.modo==='rip';}
function stVoceTxt(v){
  var l=+v.lati===2,r=_stRip(v),n=Math.max(0,Math.round(r?+v.rep||0:+v.sec||0));
  return n?(r?n+' rip.':fmtDur(n))+(l?' per lato':''):(l?'Per lato':'');
}
// "10 min · 4 esercizi"
function stRiassunto(min,voci){
  var t=[],n=(voci||[]).length;if(+min>0)t.push((+min)+' min');
  if(n)t.push(n+(n===1?' esercizio':' esercizi'));
  return t.join(' · ');
}
// Fatto (almeno in parte): per riepilogo, Storico e CSV
function _stFatto(e){return !!e.completata||_stVoci(e).some(function(v){return v.fatto;});}
// Testo di quanto fatto: "10 min · Quadricipiti 30 s per lato, Femorali" (o "2 di 4 esercizi" se a meta')
function _stTesto(e){
  var vv=_stVoci(e),f=vv.filter(function(v){return v.fatto;}),t=[];
  if(+e.minutiPrevisti>0)t.push((+e.minutiPrevisti)+' min');
  if(vv.length&&f.length<vv.length&&f.length)t.push(f.length+' di '+vv.length+' esercizi');
  var l=(e.completata&&!f.length?vv:f).map(function(v){var x=stVoceTxt(v);return v.nome+(x?' '+x.charAt(0).toLowerCase()+x.slice(1):'');});
  if(l.length)t.push(l.join(', '));
  return t.join(' · ');
}

// ── Scheda: riga del giorno ──
function _rigaStretch(g,e,grip){
  var vv=_stVoci(e),r=stRiassunto(e.minuti,vv);
  return '<div class="row ex-row ex-stretch" role="button" tabindex="0" data-a="open-stretch" data-gid="'+esc(g.id)+'" data-id="'+esc(e.id)+'">'+
    '<span class="row-main"><span class="row-t st-t">'+_stIc()+esc(e.nome||ST_NOME)+'</span>'+
    (r?'<span class="row-s">'+esc(r)+'</span>':'')+
    (vv.length?'<span class="row-s st-nomi">'+esc(vv.map(function(v){return v.nome;}).join(' · '))+'</span>':'')+
    (e.note?'<span class="row-s">'+esc(e.note)+'</span>':'')+'</span>'+grip+'</div>';
}

// ── Scheda: foglio "Stretching" ──
function openStretch(gId,id){
  var e=_trovaEs(gId,id);
  document.getElementById('st-mo-title').textContent=e?'Stretching':'Nuovo stretching';
  document.getElementById('st-nome').value=(e&&e.nome&&e.nome!==ST_NOME)?e.nome:'';
  document.getElementById('st-min').value=(e&&+e.minuti)||'';
  document.getElementById('st-note').value=(e&&e.note)||'';
  document.getElementById('st-id').value=id||'';document.getElementById('st-gid').value=gId;
  document.getElementById('st-sess').value='';document.getElementById('st-tieni-wrap').hidden=true;   // in allenamento: _flyAltro
  document.getElementById('st-del').style.display=e?'':'none';
  var l=document.getElementById('st-list');l.innerHTML=_stVoci(e).map(_stRigaHTML).join('');
  _stAddDisegna();
  openMo('mo-stretch');_moSegna('mo-stretch');
}
function _stRigaHTML(v){
  var id=v.id||uid(),l=+v.lati===2,r=_stRip(v);
  return '<div class="cell hw-row st-m" data-id="'+esc(id)+'">'+
    '<button class="cd-x" type="button" onclick="stTogli(this)" aria-label="Togli l’esercizio"><span aria-hidden="true"></span></button>'+
    '<div class="ci-c">'+
      '<input class="cell-fi ci-n st-n" type="text" placeholder="Nome dell’esercizio" value="'+esc(v.nome||'')+'" aria-label="Nome dell’esercizio di stretching" autocomplete="off" maxlength="60"/>'+
      '<div class="ci-r2 st-r2'+(r?' st-rip':'')+'">'+
        '<span class="ci-um"><select class="ci-u st-u" onchange="stModo(this)" aria-label="A tempo o a ripetizioni">'+
          '<option value="tempo"'+(r?'':' selected')+'>Tempo</option><option value="rip"'+(r?' selected':'')+'>Rip.</option></select>'+
          '<span class="ci-um-c" aria-hidden="true">'+ic('chevdown')+'</span></span>'+_stTempoHTML('stt-'+id,v.sec==null?ST_SEC:+v.sec||0,'Tempo di '+(v.nome||'questo esercizio'))+
        '<input class="cell-fi num ci-v st-rp" type="text" data-int inputmode="numeric" placeholder="10" value="'+(r&&+v.rep>0?+v.rep:'')+'" aria-label="Ripetizioni di '+esc(v.nome||'questo esercizio')+'" maxlength="3"/>'+

        '<span class="ci-um st-um"><select class="ci-u st-l" aria-label="Una volta o per lato">'+
          '<option value="1"'+(l?'':' selected')+'>una volta</option><option value="2"'+(l?' selected':'')+'>per lato</option></select>'+
          '<span class="ci-um-c" aria-hidden="true">'+ic('chevdown')+'</span></span>'+
      '</div>'+
    '</div>'+
    '<span class="grip hw-grip" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg></span></div>';
}
// Tempo con le rotelle; 0 = "Senza tempo" (in allenamento niente conto alla rovescia)
function _stTempoHTML(id,sec,lbl){
  var h=minSecHTML(id,sec,'',lbl).replace('<button ','<button data-zero="Senza tempo" ');
  return sec?h:h.replace(/>0 s<\/button>$/,'>Senza tempo</button>');
}
// "Aggiungi esercizio": menu con l'elenco per zona (quelli gia' nel foglio non si ripetono) e "Altro (scrivi tu)"
function _stAddDisegna(){
  var el=document.getElementById('st-add');if(!el)return;
  var usati={};document.querySelectorAll('#st-list .st-n').forEach(function(n){usati[n.value.trim().toLowerCase()]=1;});
  el.innerHTML='<label class="cell cell-btn cd-add">'+ic('plus')+'Aggiungi esercizio<select onchange="stAggiungi(this)" aria-label="Aggiungi esercizio di stretching">'+
    '<option value="" selected disabled>Scegli</option>'+
    ST_ELENCO.map(function(z){
      var o=z[1].filter(function(x){return !usati[x[0].toLowerCase()];});
      return o.length?'<optgroup label="'+esc(z[0])+'">'+o.map(function(x){return '<option value="'+esc(x[0])+'" data-l="'+x[1]+'">'+esc(x[0])+'</option>';}).join('')+'</optgroup>':'';
    }).join('')+
    '<option value="__mio">Altro (scrivi tu)…</option></select></label>';
}
function stAggiungi(sel){
  var v=sel.value;if(!v)return;
  var o=sel.options[sel.selectedIndex],mio=v==='__mio';
  var l=document.getElementById('st-list');
  l.insertAdjacentHTML('beforeend',_stRigaHTML({nome:mio?'':v,lati:mio?1:+o.getAttribute('data-l')||1}));
  _stAddDisegna();
  if(mio){var n=l.lastElementChild.querySelector('.st-n');if(n)n.focus();}
}
// Tempo / Rip.: si mostra il tempo (rotelle) o il campo delle ripetizioni; il valore dell'altro resta finche' non si salva
function stModo(sel){
  var r=sel.closest('.st-r2');if(!r)return;var rip=sel.value==='rip';r.classList.toggle('st-rip',rip);
  if(rip){var i=r.querySelector('.st-rp');if(i)i.focus();}
}
function stTogli(b){var r=b.closest('.st-m');if(r)r.remove();_stAddDisegna();}
function saveStretch(){
  var gId=document.getElementById('st-gid').value,id=document.getElementById('st-id').value,g=giornoById(gId);
  var inSess=document.getElementById('st-sess').value==='1'&&_sess;   // aggiunto durante l'allenamento
  if(!g&&!inSess)return;
  var mEl=document.getElementById('st-min'),mv=mEl.value.trim(),min=mv===''?0:Math.round(+mv);
  if(!(min>=0&&min<=600)){mEl.classList.add('err');mEl.focus();setTimeout(function(){mEl.classList.remove('err');},1600);return ping('Durata: fino a 600 minuti','err');}
  var voci=[],errore='';
  document.querySelectorAll('#st-list .st-m').forEach(function(r){
    var nome=r.querySelector('.st-n').value.trim();
    if(!nome){errore='Scrivi il nome di ogni esercizio';return;}
    var v={id:r.dataset.id,nome:nome,lati:r.querySelector('.st-l').value==='2'?2:1};
    if(r.querySelector('.st-u').value==='rip'){v.modo='rip';v.rep=Math.min(999,Math.max(0,parseInt(r.querySelector('.st-rp').value,10)||0));}
    else v.sec=minSecVal('stt-'+r.dataset.id);
    voci.push(v);
  });
  if(errore){var vuoto=[...document.querySelectorAll('#st-list .st-n')].find(function(n){return !n.value.trim();});if(vuoto)vuoto.focus();return ping(errore,'err');}
  var obj={id:id||uid(),tipo:'stretching',nome:document.getElementById('st-nome').value.trim()||ST_NOME,minuti:min,voci:voci,
    note:document.getElementById('st-note').value.trim()};
  if(inSess)return _flySalva('st',obj);
  var i=g.esercizi.findIndex(function(e){return e.id===id;});
  if(i>=0)g.esercizi[i]=obj;else g.esercizi.push(obj);
  if(!salvaSicuro())return;
  closeMo();renderScheda();ping(i>=0?'Stretching aggiornato':'Stretching aggiunto');
}
function delStretch(){var gId=document.getElementById('st-gid').value,id=document.getElementById('st-id').value,e=_trovaEs(gId,id);if(e)_togliConAnnulla(gId,id,e.nome||ST_NOME);}

// ── Allenamento ──
function _stretchSess(e){
  return {esercizioId:e.id,nome:e.nome||ST_NOME,presa:'',tipo:'stretching',minutiPrevisti:+e.minuti||0,
    voci:_stVoci(e).map(function(v){var o={id:String(v.id||uid()),nome:String(v.nome||''),sec:_stRip(v)?0:Math.max(0,Math.round(+v.sec||0)),lati:+v.lati===2?2:1,fatto:false};
      if(_stRip(v)){o.modo='rip';o.rep=Math.max(0,Math.round(+v.rep||0));}return o;}),
    completata:false,serie:[],nota:e.note||''};
}
function stretchHTML(e,ei){
  var chiudi=_imp('esChiudibili')!==false,ch=chiudi&&!!e.chiuso,fatto=!!e.completata,vv=_stVoci(e);
  var nf=vv.filter(function(v){return v.fatto;}).length,piano=stRiassunto(e.minutiPrevisti,vv);
  var stato=fatto?'<span class="ex-st ok">'+ic('check')+'Fatto</span>':nf?'<span class="ex-st todo">'+nf+' di '+vv.length+'</span>':'<span class="ex-st todo">Da fare</span>';
  var h='<div class="ex-card stretch'+(ch?' chiuso':'')+'" id="sess-es-'+ei+'">'+
    '<div class="ex-head"><div class="ex-hw'+(chiudi?' ex-tg':'')+'"'+(chiudi?' role="button" tabindex="0" data-a="toggle-es" data-ei="'+ei+'" aria-expanded="'+(!ch)+'" aria-label="'+esc(e.nome)+(ch?', chiuso: tocca per aprire':', tocca per chiudere')+'"':'')+'>'+
      '<div class="ex-title">'+(chiudi?'<span class="ex-chev" aria-hidden="true">'+ic('chevdown')+'</span>':'')+(fatto&&!ch?'<span class="ok">'+ic('check')+'</span> ':_stIc())+esc(e.nome)+'</div>'+
      '<div class="ex-sub">'+(ch?stato:'')+(piano?'<span>'+esc(piano)+'</span>':'')+'</div></div></div>';
  if(vv.length){
    h+='<div class="cells st-vl">'+vv.map(function(v,vi){
      var run=_tempo&&_tempo.st&&_tempo.ei===ei&&_tempo.si===vi,x=stVoceTxt(v);
      var sub=run&&_tempo.lati===2?'Lato '+_tempo.lato+' di 2':x;
      return '<div class="cell st-v'+(v.fatto?' fatto':'')+'"><div class="cell-l"><div class="cell-t">'+esc(v.nome)+'</div>'+
        (sub?'<div class="cell-s" id="st-sub-'+ei+'-'+vi+'">'+esc(sub)+'</div>':'')+'</div>'+
        (+v.sec>0&&!_stRip(v)&&!v.fatto?'<button class="st-play'+(run?' run':'')+'" type="button" id="ci-play-'+ei+'-'+vi+'" data-a="st-tempo" data-ei="'+ei+'" data-vi="'+vi+'" aria-label="'+(run?'Ferma il tempo':'Avvia '+esc(x||fmtDur(v.sec)))+'">'+
          (run?fmtMinSec(Math.max(0,Math.ceil((_tempo.end-Date.now())/1000))):ic('play'))+'</button>':'')+
        '<button class="set-chk'+(v.fatto?' on':'')+'" type="button" data-a="st-voce" data-ei="'+ei+'" data-vi="'+vi+'" aria-pressed="'+!!v.fatto+'" aria-label="'+esc(v.nome)+(v.fatto?': fatto':': segna come fatto')+'">'+ic('check')+'</button></div>';
    }).join('')+'</div>';
  }
  h+='<button class="cd-fatto'+(fatto?' on':'')+'" type="button" data-a="toggle-stretch" data-ei="'+ei+'" aria-pressed="'+fatto+'">'+ic('check')+(fatto?'Fatto':vv.length?'Segna tutto come fatto':'Segna come fatto')+'</button>'+
    '<textarea class="ex-notes" rows="1" placeholder="Aggiungi una nota" aria-label="Note su '+esc(e.nome)+'" oninput="updEsNote('+ei+',this.value)">'+esc(e.nota||'')+'</textarea>'+_togliAggHTML(e,ei)+'</div>';
  return h;
}
function _stRidisegna(e){
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;
  quickSaveSession();renderSessionPage();if(sc)sc.scrollTop=sy;
  if(e.completata)_autoChiudi(e);
}
// "Segna come fatto": senza voci cambia solo lo stato; con le voci le spunta (o le toglie) tutte
function toggleStretch(ei){
  var e=_sess&&_sess.esercizi[ei];if(!e||!isStretch(e))return;
  if(_tempo&&_tempo.st&&_tempo.ei===ei)_stTempoStop();
  e.completata=!e.completata;_stVoci(e).forEach(function(v){v.fatto=e.completata;});
  if(navigator.vibrate)navigator.vibrate(30);
  _stRidisegna(e);
}
// Spunta di un esercizio di stretching: fatte tutte = stretching fatto
function stVoce(ei,vi){
  var e=_sess&&_sess.esercizi[ei],vv=_stVoci(e),v=vv[vi];if(!v||!isStretch(e))return;
  if(_tempo&&_tempo.st&&_tempo.ei===ei&&_tempo.si===vi)_stTempoStop();
  v.fatto=!v.fatto;e.completata=vv.every(function(x){return x.fatto;});
  if(navigator.vibrate)navigator.vibrate(30);
  _stRidisegna(e);
}
// Conto alla rovescia di un esercizio (lo stesso _tempo degli esercizi a tempo dei circuiti: uno solo alla volta).
// Per lato: allo zero un bip e riparte per l'altro lato. Alla fine bip e la spunta lampeggia: si segna con la spunta.
function stTempo(ei,vi){
  var e=_sess&&_sess.esercizi[ei],v=_stVoci(e)[vi];if(!v||v.fatto||_stRip(v)||!(+v.sec>0))return;
  if(_tempo&&_tempo.st&&_tempo.ei===ei&&_tempo.si===vi){_stTempoStop();_stRidisegna(e);return;}
  if(_tempo){if(_tempo.st)_stTempoStop();else _tempoFine(true);}
  _fermaTimer();
  var tot=+v.sec;
  _tempo={st:true,ei:ei,si:vi,tot:tot,lato:1,lati:+v.lati===2?2:1,end:Date.now()+tot*1000,iv:0};
  _tempo.iv=setInterval(_stTick,250);
  if(typeof _acquireWakeLock==='function')_acquireWakeLock();
  _stRidisegna(e);
}
function _stTempoStop(){if(_tempo){clearInterval(_tempo.iv);_tempo=null;}}
function _stTick(){
  var t=_tempo;if(!t||!t.st)return;
  var rest=Math.max(0,Math.ceil((t.end-Date.now())/1000)),b=document.getElementById('ci-play-'+t.ei+'-'+t.si);
  if(b){b.classList.add('run');b.textContent=fmtMinSec(rest);}
  if(rest>0)return;
  try{playBeep();}catch(x){}
  if(t.lato<t.lati){
    if(navigator.vibrate)navigator.vibrate(200);
    t.lato++;t.end=Date.now()+t.tot*1000;
    var s=document.getElementById('st-sub-'+t.ei+'-'+t.si);if(s)s.textContent='Lato '+t.lato+' di 2';
    return;
  }
  if(navigator.vibrate)navigator.vibrate([200,100,200]);
  _stTempoStop();
  var e=_sess&&_sess.esercizi[t.ei];if(e)_stRidisegna(e);
  var ck=document.querySelector('#sess-es-'+t.ei+' .st-v:nth-child('+(t.si+1)+') .set-chk');if(ck)ck.classList.add('pronto');
}
