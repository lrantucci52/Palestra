// GymBoard — Storico: elenco e dettaglio degli allenamenti
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, circuiti, recupero, impostazioni, avvio.

// ══════════════════════════════════════════
// RENDER STORICO
// ══════════════════════════════════════════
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
    var sorted=[...S.sessioni].filter(function(s){return s.data;}).sort(function(a,b){return b.data.localeCompare(a.data);});
    if(filterG)sorted=sorted.filter(function(s){return s.schedaId===filterG;});
    if(filterG){
      var _fGiorno=giornoById(filterG);
      if(_fGiorno&&_fGiorno.esercizi&&_fGiorno.esercizi.length){
        var _schedaNomi=new Set(esPiatti(_fGiorno).map(function(e){return (e.nome||'').trim().toLowerCase();}));
        sorted=sorted.filter(function(s){
          return (s.esercizi||[]).some(function(e){return _schedaNomi.has((e.nome||'').trim().toLowerCase());});
        });
      }
    }
    if(_sq)sorted=sorted.filter(function(s){
      if((s.data||'').includes(_sq))return true;
      return (s.esercizi||[]).some(function(e){return (e.nome||'').toLowerCase().includes(_sq);});
    });
    const sub=document.getElementById('storico-sub');
    // nessun allenamento ancora: niente "0 allenamenti", ricerca e filtro (non c'e' nulla da cercare)
    var _vuoto=!S.sessioni.length;
    document.querySelectorAll('#pg-storico .search, #pg-storico .st-filter').forEach(function(x){x.style.display=_vuoto?'none':'';});
    if(sub)sub.textContent=_vuoto?'':sorted.length+(sorted.length===1?' allenamento':' allenamenti')+(filterG||_sq?' trovati':'');
    const list=document.getElementById('storico-list');if(!list)return;
    if(!sorted.length){
      list.innerHTML='<div class="card"><div class="empty"><div class="et">'+((filterG||_sq)?'Nessun risultato':'Ancora nessun allenamento')+'</div><div class="es">'+((filterG||_sq)?'Prova a cercare un altro esercizio o a scegliere un altro giorno.':'Quando finisci e salvi un allenamento lo trovi qui.')+'</div></div></div>';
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
      const totVol=Math.round(sessVolume(sess));
      var dd=new Date(sess.data+'T12:00:00');
      var info=[esc(sess.durata||0)+' min'];if(totSerie||!nCd)info.push(totSerie+' serie');if(nCd)info.push('cardio');
      if(totVol>0)info.push(totVol>=1000?fmtKg((totVol/1000).toFixed(1))+' t':totVol+' kg');
      html+='<div class="row" role="button" tabindex="0" data-a="open-storico-detail" data-id="'+esc(sess.id)+'">'+
        '<span class="date-tile" aria-hidden="true"><span class="dt-d">'+dd.getDate()+'</span><span class="dt-w">'+WD[dd.getDay()]+'</span></span>'+
        '<span class="row-main"><span class="row-t"><span class="row-dot sm" style="background:'+esc(col)+'"></span>'+esc((g&&g.nome)||'Allenamento')+'</span>'+
        '<span class="row-s">'+info.join(', ')+'</span></span>'+
        '<span class="row-chev">'+ic('chev')+'</span></div>';
    });
    if(lastMese)html+='</div>';
    list.innerHTML=html;
  }catch(err){console.error('renderStorico error:',err);}
}
// ══════════════════════════════════════════
// STORICO DETAIL
// ══════════════════════════════════════════
function openStoricoDetail(sessId){
  try{
    const sess=S.sessioni.find(function(s){return s.id===sessId;});if(!sess)return;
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
    var _dd=new Date(sess.data+'T12:00:00');
    var _GG=['domenica','luned\u00ec','marted\u00ec','mercoled\u00ec','gioved\u00ec','venerd\u00ec','sabato'];
    var _MM=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
    var _dl=_GG[_dd.getDay()]+' '+_dd.getDate()+' '+_MM[_dd.getMonth()]+(_dd.getFullYear()!==new Date().getFullYear()?' '+_dd.getFullYear():'');
    var _vol=sessVolume(sess);
    var _volTxt=_vol>=1000?fmtKg(Math.round(_vol/100)/10)+'<span class="stat-u"> t</span>':Math.round(_vol)+'<span class="stat-u"> kg</span>';
    let html='<div class="det-date">'+_dl.replace(/^./,function(c){return c.toUpperCase();})+', '+relDate(sess.data)+'</div>'+
      '<div class="sum-stats">'+
      '<div class="stat"><div class="stat-v">'+esc(sess.durata||0)+'</div><div class="stat-l">Minuti</div></div>'+
      '<div class="stat"><div class="stat-v">'+totSerie+'</div><div class="stat-l">Serie</div></div>'+
      '<div class="stat"><div class="stat-v">'+(_vol>0?_volTxt:'\u2013')+'</div><div class="stat-l">Volume</div></div></div>';
    var any=false;
    (sess.esercizi||[]).forEach(function(e){
      if(isCardio(e)){
        if(!e.completata)return;
        any=true;
        html+='<div class="det-ex"><div class="det-ex-h"><div class="det-ex-t">'+esc(e.nome)+'<span class="pill cd">'+ic('cuore')+'Cardio</span></div></div>'+
          '<div class="det-cd">'+esc(_cardioTesto(e)||'Fatto')+'</div></div>';
        return;
      }
      const serie=(e.serie||[]).filter(function(s){return s.completata;});
      if(!serie.length)return;
      any=true;
      var inS=(e.esercizioId&&_inScheda['id:'+e.esercizioId])||_inScheda['n:'+(e.nome||'').trim().toLowerCase()];
      var maxKg=Math.max.apply(null,serie.filter(function(s){return !s.warmup;}).map(function(s){return +s.peso||0;}).concat([0]));
      html+='<div class="det-ex"><div class="det-ex-h"><div class="det-ex-t">'+esc(e.nome)+(e.presa?'<span class="pill">'+esc(e.presa)+'</span>':'')+
        (e.circuito?'<span class="pill ind">'+ic('ciclo')+esc(e.circuito.nome||'Circuito')+'</span>':'')+
        (e.corpoLibero?'<span class="pill">Corpo libero</span>':'')+
        (!inS?'<span class="pill" title="Esercizio non più presente nella scheda">Non in scheda</span>':'')+'</div>'+
        (maxKg>0?'<div class="det-ex-v">max '+(e.corpoLibero?'+':'')+fmtKg(maxKg)+' kg</div>':'')+'</div><div class="det-rows">';
      (e.warmupSerie||[]).filter(function(w){return w.completata;}).forEach(function(w,wi){
        html+='<div class="det-row wu"><span class="det-n">W'+(wi+1)+'</span><span class="det-kg">'+(+w.peso>0?(e.corpoLibero?'+':'')+fmtKg(w.peso)+' kg':'–')+'</span><span class="det-rep">'+(w.rep?esc(w.rep)+' rip.':'')+'</span></div>';
      });
      serie.forEach(function(s,i){
        html+='<div class="det-row"><span class="det-n">'+(i+1)+'</span><span class="det-kg">'+(+s.peso>0?(e.corpoLibero?'+':'')+fmtKg(s.peso)+' kg':'–')+'</span><span class="det-rep">'+(e.modo==='tempo'?(s.sec!=null&&s.sec!==''?esc(s.sec)+' s':''):(s.rep&&String(s.rep)!=='0'?esc(s.rep)+' rip.':''))+(s.warmup?', riscaldamento':'')+'</span></div>';
        (s.drops||[]).filter(function(d){return d.completata;}).forEach(function(d,di){
          html+='<div class="det-row drop"><span class="det-n">↓'+(di+1)+'</span><span class="det-kg">'+(+d.peso>0?(e.corpoLibero?'+':'')+fmtKg(d.peso)+' kg':'–')+'</span><span class="det-rep">'+(d.rep?esc(d.rep)+' rip.':'')+'</span></div>';
        });
      });
      html+='</div></div>';
    });
    if(!any)html+='<div class="hint" style="margin-top:18px;text-align:center">Nessuna serie segnata come fatta in questo allenamento.</div>';
    if(sess.note)html+='<div class="det-note">'+esc(sess.note)+'</div>';
    const content=document.getElementById('storico-detail-content');
    if(content)content.innerHTML=html;
    openMo('mo-storico-detail');
  }catch(err){console.error('openStoricoDetail error:',err);}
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
      save();closeMo();renderAll();
      // si reinserisce con push (piu' robusto di splice su un indice che puo' essere cambiato)
      showUndo('\u201C'+_label+'\u201D eliminato',function(){
        if(!S.sessioni.find(function(s){return s.id===_sessBackup.id;})){
          S.sessioni.push(_sessBackup);S.pr=JSON.parse(_prPrima);
        }
        save();renderAll();
      });
    },'Elimina');
}
