// GymBoard — Storico: elenco e dettaglio degli allenamenti
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// RENDER STORICO
// ══════════════════════════════════════════
// Storico: "Allenamenti" (di base) oppure "Note": solo le note, ognuna con il suo allenamento (un tocco lo apre)
var _stVista='all';
function stVista(v){
  _stVista=v==='note'?'note':'all';
  document.querySelectorAll('[data-st-vista]').forEach(function(b){var on=b.dataset.stVista===_stVista;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
  var q=document.getElementById('storico-search');if(q)q.placeholder=_stVista==='note'?'Cerca nelle note':'Cerca esercizio o presa';
  renderStorico();
}
// Nota di un esercizio scritta in quell'allenamento: quella della scheda (copiata in ogni allenamento) non si ripete
function _notaEs(e){
  var n=String(e.nota||'').trim();if(!n)return '';
  var nm=(e.nome||'').trim().toLowerCase(),sch=null;
  (S.programmi||[]).some(function(p){return (p.scheda||[]).some(function(g){
    sch=esPiatti(g).find(function(x){return x.id===e.esercizioId;})||null;return !!sch;});});
  if(!sch)(S.programmi||[]).some(function(p){return (p.scheda||[]).some(function(g){
    sch=esPiatti(g).find(function(x){return (x.nome||'').trim().toLowerCase()===nm&&(x.presa||'')===(e.presa||'');})||null;return !!sch;});});
  return sch&&String(sch.note||'').trim()===n?'':n;
}
// note di un allenamento: [{es:nome dell'esercizio o '', t:testo}]
function _sessNote(sess){
  var o=[];var n=String(sess.note||'').trim();if(n)o.push({es:'',t:n});
  (sess.esercizi||[]).forEach(function(e){var t=_notaEs(e);if(t)o.push({es:e.nome||'',t:t});});
  return o;
}
function renderStorico(){
  try{
    var fSel=document.getElementById('storico-filter-giorno');
    if(fSel){
      var fv=fSel.value||'';
      fSel.innerHTML='<option value="">Tutti i giorni</option>';
      fSel.innerHTML+=getScheda().map(function(g){return '<option value="'+esc(g.id)+'"'+(fv===g.id?' selected':'')+'>'+esc(g.nome)+'</option>';}).join('');
      fSel.value=fv;
    }
    var filterG=fSel?fSel.value:'';
    var _sq=(document.getElementById('storico-search')&&document.getElementById('storico-search').value||'').trim().toLowerCase();
    var sorted=_perDataDesc(S.sessioni);
    // filtro per giorno: gli allenamenti registrati con quel giorno (anche se nel frattempo gli esercizi sono cambiati)
    if(filterG)sorted=sorted.filter(function(s){return s.schedaId===filterG;});
    var _note=_stVista==='note',_nv={};
    // vista Note: per ogni allenamento le note da mostrare (cercando, solo quelle con la parola; tutte se la cerca e' la data)
    if(_note)sorted=sorted.filter(function(s){var n=_sessNote(s);
      if(_sq&&!(s.data||'').includes(_sq))n=n.filter(function(x){return (x.t+' '+x.es).toLowerCase().includes(_sq);});
      _nv[s.id]=n;return n.length;});
    // esercizi: tutte le parole cercate, nel nome o nella presa ("panca manubri", "lat stretta", v65)
    var _parole=_sq.split(/\s+/);
    if(_sq&&!_note)sorted=sorted.filter(function(s){
      if((s.data||'').includes(_sq))return true;
      return (s.esercizi||[]).some(function(e){var t=((e.nome||'')+' '+(e.presa||'')).toLowerCase();return _parole.every(function(w){return t.includes(w);});});
    });
    const sub=document.getElementById('storico-sub');
    // nessun allenamento ancora: niente "0 allenamenti", ricerca e filtro (non c'e' nulla da cercare)
    var _vuoto=!S.sessioni.length;
    document.querySelectorAll('#pg-storico .search, #pg-storico .st-filter, #pg-storico .st-vista').forEach(function(x){x.style.display=_vuoto?'none':'';});
    var _nN=_note?sorted.reduce(function(a,s){return a+_nv[s.id].length;},0):0;
    if(sub)sub.textContent=_vuoto?'':_note?_nN+(_nN===1?' nota':' note')+(filterG||_sq?(_nN===1?' trovata':' trovate'):''):sorted.length+(sorted.length===1?' allenamento':' allenamenti')+(filterG||_sq?(sorted.length===1?' trovato':' trovati'):'');
    const list=document.getElementById('storico-list');if(!list)return;
    if(!sorted.length&&_note&&!filterG&&!_sq){
      list.innerHTML='<div class="card"><div class="empty"><div class="et">Ancora nessuna nota</div><div class="es">Le note che scrivi su un esercizio durante l\u2019allenamento, o a fine allenamento, le ritrovi qui tutte insieme.</div></div></div>';
      return;
    }
    if(!sorted.length){
      list.innerHTML='<div class="card"><div class="empty"><div class="et">'+((filterG||_sq)?'Nessun risultato':'Ancora nessun allenamento')+'</div><div class="es">'+((filterG||_sq)?(_note?'Prova con un\u2019altra parola o un altro giorno.':'Prova a cercare un altro esercizio o a scegliere un altro giorno.'):'Quando finisci e salvi un allenamento lo trovi qui.')+'</div></div></div>';
      return;
    }
    let html='';let lastMese='';
    const MM=['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
    const WD=['dom','lun','mar','mer','gio','ven','sab'];
    sorted.forEach(function(sess){
      const g=giornoAnyById(sess.schedaId);const col=(g&&g.colore)||'#FF9F0A';
      const mese=sess.data.slice(0,7);
      if(mese!==lastMese){
        if(lastMese)html+='</div>';
        lastMese=mese;const p=mese.split('-');
        html+='<h2 class="list-h">'+esc(MM[+p[1]-1])+' '+esc(p[0])+'</h2><div class="list">';
      }
      const totSerie=sess.esercizi?sess.esercizi.reduce(function(a,e){return a+(e.serie?e.serie.filter(function(s){return s.completata;}).length:0);},0):0;
      const nCd=(sess.esercizi||[]).filter(function(e){return isCardio(e)&&e.completata;}).length;
      const nSt=(sess.esercizi||[]).filter(function(e){return isStretch(e)&&_stFatto(e);}).length;
      const totVol=Math.round(sessVolume(sess));
      var dd=new Date(sess.data+'T12:00:00');
      var info=[esc(sess.durata||0)+' min'];if(totSerie||(!nCd&&!nSt))info.push(totSerie+' serie');if(nCd)info.push('cardio');if(nSt)info.push('stretching');
      if(totVol>0)info.push(totVol>=1000?fmtKg((totVol/1000).toFixed(1))+' t':totVol+' kg');
      html+='<div class="row" role="button" tabindex="0" data-a="open-storico-detail" data-id="'+esc(sess.id)+'">'+
        '<span class="date-tile" aria-hidden="true"><span class="dt-d">'+dd.getDate()+'</span><span class="dt-w">'+WD[dd.getDay()]+'</span></span>'+
        '<span class="row-main"><span class="row-t"><span class="row-dot sm" style="background:'+esc(col)+'"></span>'+esc((g&&g.nome)||'Allenamento')+'</span>'+
        (_note?_nv[sess.id].map(function(x){return '<span class="row-s st-nota">'+(x.es?'<b>'+esc(x.es)+'</b> ':'')+esc(x.t)+'</span>';}).join(''):'<span class="row-s">'+info.join(', ')+'</span>')+'</span>'+
        '<span class="row-chev">'+ic('chev')+'</span></div>';
    });
    if(lastMese)html+='</div>';
    list.innerHTML=html;
  }catch(err){console.error('renderStorico error:',err);}
}
// ══════════════════════════════════════════
// STORICO DETAIL
// ══════════════════════════════════════════
var _sdId=null;   // allenamento aperto nel dettaglio dello Storico
// testata del dettaglio: Modifica / Fine, oppure (modificando) Annulla / Salva; Elimina solo fuori dalla modifica
function _sdTestata(mod){
  var l=document.getElementById('sd-l'),r=document.getElementById('sd-r'),del=document.getElementById('storico-del-btn');
  if(l){l.textContent=mod?'Annulla':'Modifica';l.dataset.a=mod?'sd-annulla':'sd-modifica';}
  if(r){r.textContent=mod?'Salva':'Fine';r.dataset.a=mod?'sd-salva':'close-mo';}
  if(del)del.hidden=mod;
  var mo=document.getElementById('mo-storico-detail');if(mo)mo.classList.toggle('sd-mod',mod);
  if(!mod)delete _moImp['mo-storico-detail'];
}
function _sdData(sess){
  var _dd=new Date(sess.data+'T12:00:00');
  var _GG=['domenica','luned\u00ec','marted\u00ec','mercoled\u00ec','gioved\u00ec','venerd\u00ec','sabato'];
  var _MM=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  var _dl=_GG[_dd.getDay()]+' '+_dd.getDate()+' '+_MM[_dd.getMonth()]+(_dd.getFullYear()!==new Date().getFullYear()?' '+_dd.getFullYear():'');
  return '<div class="det-date">'+_dl.replace(/^./,function(c){return c.toUpperCase();})+', '+relDate(sess.data)+'</div>';
}
// nota scritta su un esercizio durante l'allenamento (non quella della scheda, vedi _notaEs): sotto le sue serie
function _sdNotaEs(e){var n=_notaEs(e);return n?'<div class="det-ex-nota">'+esc(n)+'</div>':'';}
function openStoricoDetail(sessId){
  try{
    const sess=S.sessioni.find(function(s){return s.id===sessId;});if(!sess)return;
    _sdId=sessId;_sdTestata(false);
    const g=giornoAnyById(sess.schedaId);
    const titEl=document.getElementById('storico-detail-title');
    if(titEl)titEl.textContent=(g&&g.nome)||'Allenamento';
    const delBtn=document.getElementById('storico-del-btn');
    if(delBtn)delBtn.dataset.id=sessId;
    // nomi presenti nelle schede (per segnalare esercizi non piu' in scheda)
    var _inScheda={};
    (S.programmi||[]).forEach(function(p){(p.scheda||[]).forEach(function(gg){esPiatti(gg).forEach(function(x){
      if(x.id)_inScheda['id:'+x.id]=1;if(x.nome)_inScheda['n:'+x.nome.trim().toLowerCase()]=1;});});});
    var totSerie=0;
    (sess.esercizi||[]).forEach(function(e){totSerie+=(e.serie||[]).filter(function(s){return s.completata;}).length;});
    var _vol=sessVolume(sess);
    var _volTxt=_vol>=1000?fmtKg(Math.round(_vol/100)/10)+'<span class="stat-u"> t</span>':Math.round(_vol)+'<span class="stat-u"> kg</span>';
    let html=_sdData(sess)+
      '<div class="sum-stats">'+
      '<div class="stat"><div class="stat-v">'+esc(sess.durata||0)+'</div><div class="stat-l">'+(+sess.durata===1?'Minuto':'Minuti')+'</div></div>'+
      '<div class="stat"><div class="stat-v">'+totSerie+'</div><div class="stat-l">Serie</div></div>'+
      '<div class="stat"><div class="stat-v">'+(_vol>0?_volTxt:'\u2013')+'</div><div class="stat-l">Volume</div></div></div>';
    var any=false;
    // esercizio non fatto ma con una nota: solo il nome e la nota (la nota si ritrova anche da Storico › Note)
    var _sdSoloNota=function(e){var n=_sdNotaEs(e);if(n)html+='<div class="det-ex"><div class="det-ex-h"><div class="det-ex-t">'+esc(e.nome)+'</div></div>'+n+'</div>';};
    (sess.esercizi||[]).forEach(function(e){
      if(isCardio(e)){
        if(!e.completata)return _sdSoloNota(e);
        any=true;
        html+='<div class="det-ex"><div class="det-ex-h"><div class="det-ex-t">'+esc(e.nome)+'<span class="pill cd">'+ic('cuore')+'Cardio</span></div></div>'+
          '<div class="det-cd">'+esc(_cardioTesto(e)||'Fatto')+'</div>'+_sdNotaEs(e)+'</div>';
        return;
      }
      if(isStretch(e)){
        if(!_stFatto(e))return _sdSoloNota(e);
        any=true;
        html+='<div class="det-ex"><div class="det-ex-h"><div class="det-ex-t st-t">'+_stIc()+esc(e.nome)+'</div></div>'+
          '<div class="det-cd">'+esc(_stTesto(e)||'Fatto')+'</div>'+_sdNotaEs(e)+'</div>';
        return;
      }
      const serie=(e.serie||[]).filter(function(s){return s.completata;});
      if(!serie.length&&!(e.warmupSerie||[]).some(function(w){return w.completata;}))return _sdSoloNota(e);
      any=true;
      var inS=(e.esercizioId&&_inScheda['id:'+e.esercizioId])||_inScheda['n:'+(e.nome||'').trim().toLowerCase()];
      var maxKg=Math.max.apply(null,serie.filter(function(s){return !s.warmup;}).map(function(s){return +s.peso||0;}).concat([0]));
      html+='<div class="det-ex"><div class="det-ex-h"><div class="det-ex-t">'+esc(e.nome)+(e.presa?'<span class="pill">'+esc(e.presa)+'</span>':'')+
        (e.circuito?'<span class="pill ind">'+ic('ciclo')+esc(e.circuito.nome||'Circuito')+'</span>':'')+
        (e.corpoLibero?'<span class="pill">Corpo libero</span>':'')+
        (!inS?'<span class="pill" title="Esercizio non più presente nella scheda">Non in scheda</span>':'')+'</div>'+
        (maxKg>0?'<div class="det-ex-v">max '+(e.corpoLibero?'+':'')+fmtKg(maxKg)+' kg</div>':'')+'</div><div class="det-rows">';
      (e.warmupSerie||[]).filter(function(w){return w.completata;}).forEach(function(w,wi){
        html+='<div class="det-row wu"><span class="det-n">W'+(wi+1)+'</span><span class="det-kg">'+(+w.peso>0?(e.corpoLibero?'+':'')+fmtKg(w.peso)+' kg':'–')+'</span><span class="det-rep">'+(w.rep&&String(w.rep)!=='0'?esc(w.rep)+' rip.':'')+'</span></div>';
      });
      serie.forEach(function(s,i){
        html+='<div class="det-row"><span class="det-n">'+(i+1)+'</span><span class="det-kg">'+(+s.peso>0?(e.corpoLibero?'+':'')+fmtKg(s.peso)+' kg':'–')+'</span><span class="det-rep">'+(e.modo==='tempo'?(s.sec!=null&&s.sec!==''?esc(s.sec)+' s':''):(s.rep&&String(s.rep)!=='0'?esc(s.rep)+' rip.':''))+(s.warmup?', riscaldamento':'')+'</span></div>';
        (s.drops||[]).filter(function(d){return d.completata;}).forEach(function(d,di){
          html+='<div class="det-row drop"><span class="det-n">↓'+(di+1)+'</span><span class="det-kg">'+(+d.peso>0?(e.corpoLibero?'+':'')+fmtKg(d.peso)+' kg':'–')+'</span><span class="det-rep">'+(d.rep&&String(d.rep)!=='0'?esc(d.rep)+' rip.':'')+'</span></div>';
        });
      });
      html+='</div>'+_sdNotaEs(e)+'</div>';
    });
    if(!any)html+='<div class="hint" style="margin-top:18px;text-align:center">Nessuna serie segnata come fatta in questo allenamento.</div>';
    if(sess.note)html+='<div class="det-note">'+esc(sess.note)+'</div>';
    const content=document.getElementById('storico-detail-content');
    if(content)content.innerHTML=html;
    openMo('mo-storico-detail');
  }catch(err){console.error('openStoricoDetail error:',err);}
}
// ── Modifica di un allenamento salvato: giorno, durata, serie fatte (peso e ripetizioni o secondi), nota ──
// Stesso allenamento (stesso codice): record, grafici, "Ultima volta" e Storico si aggiornano; con l'account si
// sincronizza come ogni modifica. Una serie dimenticata si aggiunge, una segnata per sbaglio si toglie (v65); cardio e
// stretching restano com'erano.
var _sdTolte=[];   // serie tolte nel foglio aperto, scritte solo con Salva: [{ei, i}]
function _sdInput(ei,t,i,di,campo,val,lbl,kg){
  var d=' data-ei="'+ei+'" data-t="'+t+'" data-i="'+i+'"'+(di!=null?' data-di="'+di+'"':'')+' data-c="'+campo+'"';
  // zero = campo vuoto con "0" in grigio (salvando, un campo vuoto vale 0)
  return kg?'<input class="det-in" type="text" data-dec inputmode="decimal" autocomplete="off" placeholder="0"'+d+' value="'+esc(+val>0?_kgIn(+val):'')+'" aria-label="'+esc(lbl)+'">':
    '<input class="det-in" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="0"'+d+' value="'+esc(val==null||String(val)==='0'?'':String(val))+'" oninput="_digits(this)" aria-label="'+esc(lbl)+'">';
}
// secondo campo di una serie: ripetizioni, o secondi per un esercizio a tempo
function _sdSecondo(e,ei,t,i,x,lbl){
  return e.modo==='tempo'?_sdInput(ei,t,i,null,'sec',x.sec,'Secondi, '+lbl):_sdInput(ei,t,i,null,'rep',x.rep,'Ripetizioni, '+lbl);
}
// riga di una serie di lavoro; t: 's' = fatta (i = posizione), 'n' = aggiunta adesso
function _sdSerieHTML(e,ei,t,i,x,n){
  var lbl=(e.nome||'Esercizio')+', serie '+n;
  return '<div class="det-row sd-row sd-s'+(x.warmup?' wu':'')+'"><span class="det-n">'+n+'</span>'+
    _sdInput(ei,t,i,null,'peso',x.peso,'Peso, '+lbl,true)+_sdSecondo(e,ei,t,i,x,lbl)+
    '<button class="sd-via" type="button" data-a="sd-togli" data-ei="'+ei+'"'+(t==='s'?' data-i="'+i+'"':'')+' aria-label="Togli, '+esc(lbl)+'">'+ic('x')+'</button></div>';
}
function sdModifica(){
  var sess=S.sessioni.find(function(s){return s.id===_sdId;});if(!sess)return;
  _sdTolte=[];
  var h='<div class="det-rows sd-dur"><label class="det-row"><span class="sd-l">Giorno</span>'+
    '<input class="det-in" id="sd-data" type="date" max="'+today()+'" value="'+esc(sess.data||'')+'" aria-label="Giorno dell\u2019allenamento"></label>'+
    '<label class="det-row"><span class="sd-l">Durata</span>'+
    '<input class="det-in" id="sd-dur" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="'+esc(+sess.durata||0)+'" oninput="_digits(this)" aria-label="Durata in minuti">'+
    '<span class="sd-u">min</span></label></div>';
  (sess.esercizi||[]).forEach(function(e,ei){
    if(!e||isCardio(e)||isStretch(e))return;
    var tempo=e.modo==='tempo',nome=e.nome||'Esercizio',righe='',n=0;
    (e.warmupSerie||[]).forEach(function(w,wi){if(!w.completata)return;n++;
      righe+='<div class="det-row sd-row wu"><span class="det-n">W'+n+'</span>'+
        _sdInput(ei,'w',wi,null,'peso',w.peso,'Peso, '+nome+', riscaldamento '+n,true)+
        _sdInput(ei,'w',wi,null,'rep',w.rep,'Ripetizioni, '+nome+', riscaldamento '+n)+'</div>';});
    n=0;
    (e.serie||[]).forEach(function(x,si){if(!x.completata)return;n++;
      righe+=_sdSerieHTML(e,ei,'s',si,x,n);
      var dn=0;(x.drops||[]).forEach(function(d,di){if(!d.completata)return;dn++;
        righe+='<div class="det-row sd-row drop"><span class="det-n">\u2193'+dn+'</span>'+
          _sdInput(ei,'s',si,di,'peso',d.peso,'Peso, '+nome+', serie '+n+', drop '+dn,true)+
          _sdInput(ei,'s',si,di,'rep',d.rep,'Ripetizioni, '+nome+', serie '+n+', drop '+dn)+'</div>';});
    });
    h+='<div class="det-ex"><div class="det-ex-h"><div class="det-ex-t">'+esc(nome)+(e.presa?'<span class="pill">'+esc(e.presa)+'</span>':'')+
      (e.corpoLibero?'<span class="pill">Corpo libero</span>':'')+'</div></div>'+
      '<div class="det-rows sd-rows" id="sd-es-'+ei+'"><div class="sd-hd" aria-hidden="true"'+(righe?'':' hidden')+'><span></span><span>'+(e.corpoLibero?'+kg':'kg')+'</span><span>'+(tempo?'secondi':'rip.')+'</span></div>'+
      righe+'<button class="add-set" type="button" data-a="sd-aggiungi" data-ei="'+ei+'" aria-label="Aggiungi serie a '+esc(nome)+'">'+ic('plus')+'Aggiungi serie</button></div></div>';
  });
  h+='<div class="fl sd-nota"><label class="flb" for="sd-nota">Nota</label><textarea class="fta" id="sd-nota" rows="3" placeholder="Come \u00e8 andata">'+esc(sess.note||'')+'</textarea></div>';
  document.getElementById('storico-detail-content').innerHTML=h;
  document.getElementById('storico-detail-title').textContent='Modifica';
  _sdTestata(true);
  // valore di partenza di ogni campo: salvando si scrivono solo i campi cambiati qui (una correzione fatta nel frattempo
  // in un'altra finestra o arrivata con la sincronizzazione, in un campo non toccato, resta)
  document.querySelectorAll('#storico-detail-content .det-in, #sd-nota').forEach(function(x){x.dataset.v0=x.value;});
  var mb=document.querySelector('#mo-storico-detail .mb2');if(mb)mb.scrollTop=0;
  _moSegna('mo-storico-detail');
}
// Serie dimenticata: una riga vuota in fondo all'esercizio, pronta da scrivere (lasciata vuota non si salva)
function sdAggiungi(ei){
  var sess=S.sessioni.find(function(s){return s.id===_sdId;}),e=sess&&(sess.esercizi||[])[ei],box=document.getElementById('sd-es-'+ei);if(!e||!box)return;
  box.querySelector('.add-set').insertAdjacentHTML('beforebegin',_sdSerieHTML(e,ei,'n',0,{},box.querySelectorAll('.sd-s').length+1));
  box.querySelector('.sd-hd').hidden=false;
  var r=box.querySelectorAll('.sd-s');r[r.length-1].querySelector('.det-in').focus();
}
// Serie segnata per sbaglio: sparisce con i suoi drop; nell'allenamento cambia solo con Salva ("Annulla" la lascia)
function sdTogli(b){
  var r=b.closest('.sd-s'),box=r&&r.parentNode;if(!r)return;
  if(b.dataset.i!=null)_sdTolte.push({ei:+b.dataset.ei,i:+b.dataset.i});
  while(r.nextElementSibling.classList.contains('drop'))r.nextElementSibling.remove();
  r.remove();
  // i numeri delle serie seguono quelle rimaste
  var n=0;box.querySelectorAll('.sd-row:not(.wu), .sd-s').forEach(function(x){
    if(x.classList.contains('sd-s'))x.querySelector('.det-n').textContent=++n;
    x.querySelectorAll('[aria-label]').forEach(function(y){y.setAttribute('aria-label',y.getAttribute('aria-label').replace(/, serie \d+(?=$|, drop \d+$)/,', serie '+n));});
  });
  box.querySelector('.sd-hd').hidden=!box.querySelector('.sd-row');
}
// record degli esercizi toccati: il peso piu' alto fatto (serie di lavoro), dopo la correzione (anche piu' basso: 800 -> 80),
// con il giorno della prima volta (cambia anche spostando l'allenamento a un altro giorno)
function _prRicalcola(ids){
  if(!S.pr)S.pr={};
  Object.keys(ids).forEach(function(id){
    var mx=0,dt='';
    S.sessioni.forEach(function(s){(s.esercizi||[]).forEach(function(e){if(!e||e.esercizioId!==id)return;
      (e.serie||[]).forEach(function(z){if(z&&z.completata&&!z.warmup&&+z.peso>0&&(+z.peso>mx||+z.peso===mx&&(s.data||'')<dt)){mx=+z.peso;dt=s.data||'';}});});});
    if(!(mx>0))delete S.pr[id];else S.pr[id]={peso:mx,data:dt};
  });
}
function sdSalva(){
  var sess=S.sessioni.find(function(s){return s.id===_sdId;});
  if(!sess){closeMo();renderAll();return ping('Questo allenamento non c\u2019\u00e8 pi\u00f9','err');}
  if(!_moModificato('mo-storico-detail'))return openStoricoDetail(_sdId);   // niente di cambiato
  var ids={},prima=JSON.parse(JSON.stringify(sess)),prPrima=JSON.parse(JSON.stringify(S.pr||{}));
  var cambiato=function(x){return !!x&&x.value!==x.dataset.v0;};
  var gi=document.getElementById('sd-data');
  if(cambiato(gi)&&(!/^\d{4}-\d{2}-\d{2}$/.test(gi.value)||gi.value>today())){gi.focus();return ping(gi.value?'Il giorno non pu\u00f2 essere nel futuro':'Scegli il giorno dell\u2019allenamento','err');}
  // una serie fatta lasciata vuota vale 0 (come durante l'allenamento)
  var scrivi=function(x,c,v){
    v=String(v).trim();
    if(c==='peso'){var k=_kgVal(v);x.peso=k===''?0:k;}else x[c]=v===''?'0':v;
  };
  document.querySelectorAll('#storico-detail-content .det-in[data-ei]').forEach(function(inp){
    if(inp.dataset.t==='n'||!cambiato(inp))return;
    var e=sess.esercizi[+inp.dataset.ei];if(!e)return;
    var x=inp.dataset.t==='w'?(e.warmupSerie||[])[+inp.dataset.i]:(e.serie||[])[+inp.dataset.i];
    if(x&&inp.dataset.di!=null)x=(x.drops||[])[+inp.dataset.di];
    if(!x)return;
    scrivi(x,inp.dataset.c,inp.value);
    if(e.esercizioId)ids[e.esercizioId]=1;
  });
  // tolte: tornano da fare (vuote), le altre restano al loro posto
  _sdTolte.forEach(function(t){
    var e=sess.esercizi[t.ei],x=e&&(e.serie||[])[t.i];if(!x)return;
    [x].concat(x.drops||[]).forEach(function(y){y.completata=false;y.peso='';y.rep='';if(y.sec!=null)y.sec='';});
    if(e.esercizioId)ids[e.esercizioId]=1;
  });
  // aggiunte: dopo l'ultima fatta, nella prima serie rimasta da fare (o una in piu')
  document.querySelectorAll('#storico-detail-content .sd-s').forEach(function(r){
    var f=r.querySelectorAll('.det-in[data-t="n"]'),e=f.length&&sess.esercizi[+f[0].dataset.ei];if(!e||!f[0].value.trim()&&!f[1].value.trim())return;
    if(!e.serie)e.serie=[];
    var u=-1;e.serie.forEach(function(x,i){if(x.completata)u=i;});
    var x=e.serie[u+1];if(!x){x={peso:'',rep:'',warmup:false,drops:[]};e.serie.push(x);}
    x.completata=true;scrivi(x,f[0].dataset.c,f[0].value);scrivi(x,f[1].dataset.c,f[1].value);
    if(e.modo==='tempo'&&!x.rep)x.rep='0';
    if(e.esercizioId)ids[e.esercizioId]=1;
  });
  if(cambiato(gi)){sess.data=gi.value;(sess.esercizi||[]).forEach(function(e){if(e&&e.esercizioId&&!e.tipo)ids[e.esercizioId]=1;});}
  var du=document.getElementById('sd-dur');if(cambiato(du))sess.durata=parseInt(du.value,10)||0;
  var no=document.getElementById('sd-nota');if(cambiato(no))sess.note=no.value.trim();
  _prRicalcola(ids);
  // memoria piena: i dati tornano quelli salvati, il foglio resta in modifica con i numeri scritti (si puo' riprovare)
  if(!salvaSicuro())return;
  var id=_sdId,dopo=JSON.stringify(sess);
  renderAll();openStoricoDetail(id);
  // "Annulla" per qualche secondo; se la correzione ha cambiato un record, lo si dice (es. un refuso: 800 -> 80)
  var rec=Object.keys(ids).filter(function(k){return (prPrima[k]&&+prPrima[k].peso||0)!==(S.pr&&S.pr[k]&&+S.pr[k].peso||0);});
  var msg='Allenamento aggiornato';
  if(rec.length===1){
    var k0=rec[0],ex=prima.esercizi.find(function(e){return e&&e.esercizioId===k0;}),da=prPrima[k0]&&+prPrima[k0].peso||0,a=S.pr&&S.pr[k0]&&+S.pr[k0].peso||0;
    msg='Record'+(ex&&ex.nome?' di '+ex.nome:'')+(da&&a?': da '+fmtKg(da)+' a '+fmtKg(a)+' kg':a?': '+fmtKg(a)+' kg':': nessuno');
  }else if(rec.length>1)msg='Allenamento aggiornato, '+rec.length+' record cambiati';
  showUndo(msg,function(){
    // si torna indietro solo se l'allenamento e' ancora come dopo la correzione (non cambiato altrove nel frattempo)
    var i=S.sessioni.findIndex(function(x){return x.id===id;});
    if(i<0||JSON.stringify(S.sessioni[i])!==dopo){ping('L\u2019allenamento \u00e8 cambiato nel frattempo: correzione non annullata','err');return false;}
    S.sessioni[i]=prima;
    if(!S.pr)S.pr={};
    Object.keys(ids).forEach(function(k){if(prPrima[k])S.pr[k]=prPrima[k];else delete S.pr[k];});
    if(!salvaSicuro())return false;   // memoria piena: resta la correzione (salvaSicuro rimette i dati salvati)
    renderAll();
    var mo=document.getElementById('mo-storico-detail');
    if(mo&&mo.classList.contains('open')&&_sdId===id&&!mo.classList.contains('sd-mod'))openStoricoDetail(id);
  });
}
function delSessione(id){
  var _sessIdx=S.sessioni.findIndex(function(s){return s.id===id;});
  if(_sessIdx<0)return;
  var _sessBackup=JSON.parse(JSON.stringify(S.sessioni[_sessIdx]));
  // etichetta leggibile: "Petto del 3 dic"
  var _d=_sessBackup.data?_dataBreve(_sessBackup.data):'';
  var _g=giornoAnyById(_sessBackup.schedaId);
  var _label=(_g?_g.nome:(_sessBackup.nomeGiorno||_sessBackup.schedaNome||'Allenamento'))+(_d?' del '+_d:'');
  confirmDel('Eliminare l\u2019allenamento?','\u201C'+_label+'\u201D sparisce dallo Storico e dai grafici. Potrai annullare subito dopo.',
    function(){
      var _i=S.sessioni.findIndex(function(s){return s.id===id;});if(_i<0)return;
      var _prPrima=JSON.stringify(S.pr||{});
      S.sessioni.splice(_i,1);
      _prDopoTolti([_sessBackup]);   // un record venuto da questo allenamento (es. peso scritto male) non resta
      if(!save()){S.sessioni.splice(_i,0,_sessBackup);S.pr=JSON.parse(_prPrima);return;}
      closeMo();renderAll();
      // si rimette al suo posto (l'ordine conta tra due allenamenti dello stesso giorno)
      showUndo('\u201C'+_label+'\u201D eliminato',function(){
        if(!S.sessioni.find(function(s){return s.id===_sessBackup.id;})){
          S.sessioni.splice(Math.min(_i,S.sessioni.length),0,_sessBackup);S.pr=JSON.parse(_prPrima);
        }
        if(salvaSicuro())renderAll();   // memoria piena: niente torna sullo schermo senza essere salvato
      });
    },'Elimina');
}
