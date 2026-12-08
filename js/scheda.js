// GymBoard — Scheda: giorni, esercizi (foglio di modifica), programmi, riordino trascinando
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, circuiti, recupero, impostazioni, avvio.

// ══════════════════════════════════════════
// RENDER SCHEDA
// ══════════════════════════════════════════
function renderScheda(){
  try{
    const sub=document.getElementById('scheda-sub');
    renderProgBar();
    var sch=getScheda();
    var nEsTot=sch.reduce(function(a,g){return a+esPiatti(g).length;},0);
    if(sub)sub.textContent=sch.length?sch.length+(sch.length===1?' giorno, ':' giorni, ')+nEsTot+(nEsTot===1?' esercizio':' esercizi'):'';
    const list=document.getElementById('scheda-list');
    if(!list)return;
    if(!sch.length){
      list.innerHTML='<div class="card"><div class="empty"><div class="et">Nessun giorno</div><div class="es">Un giorno raccoglie gli esercizi che fai in una seduta, per esempio Spinta o Gambe.</div><button class="btn bp" data-a="open-giorno">Aggiungi il primo giorno</button></div></div>';
      return;
    }
    let html='';
    // giorni chiusi (si vede solo il titolo): ricordati tra un'apertura e l'altra
    var chiusi=(S.settings&&S.settings.giorniChiusi)||{};
    // Impostazioni › Scheda e settimana: pulsante per iniziare ogni giorno e giorni fatti questa settimana (attivi di base)
    var inizia=S.settings.schedaInizia!==false,segna=S.settings.schedaFatti!==false,fatto={};
    if(segna){var sow=ymd(_lunedi());S.sessioni.forEach(function(s){if(s.data>=sow&&!(fatto[s.schedaId]>=s.data))fatto[s.schedaId]=s.data;});}
    sch.forEach(function(g){
      const col=g.colore||'#FF9F0A';
      var es=g.esercizi||[],nEs=esPiatti(g).length,ch=!!chiusi[g.id];
      var stato=fatto[g.id]?'<span class="ok">Fatto '+_quando(fatto[g.id])+'</span>':'Da fare'+(inizia?' questa settimana':'');
      html+='<section class="day'+(ch?' chiuso':'')+(inizia?' con-go':'')+'" data-id="'+esc(g.id)+'" aria-label="'+esc(g.nome)+'">'+
        '<div class="day-h"><h2 class="day-hh"><button class="day-tg" type="button" data-a="toggle-giorno" data-id="'+esc(g.id)+'" aria-expanded="'+(!ch)+'">'+
          '<span class="day-chev" aria-hidden="true">'+ic('chevdown')+'</span><span class="row-dot" style="background:'+esc(col)+'"></span>'+
          '<span class="day-hm"><span class="day-t">'+esc(g.nome)+'</span>'+
          '<span class="day-s">'+(segna&&!inizia?stato+' \u00B7 ':'')+nEs+(nEs===1?' esercizio':' esercizi')+(g.desc?', '+esc(g.desc):'')+'</span></span></button></h2>'+
          '<button class="btn-tx sm" data-a="open-giorno" data-id="'+esc(g.id)+'">Modifica</button>'+
          '<span class="grip day-grip" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg></span></div>'+
        '<div class="list">'+
        // Inizia: prima riga del giorno, visibile anche a giorno chiuso
        (inizia?'<div class="row day-start" role="button" tabindex="0" data-a="start-session" data-id="'+esc(g.id)+'" aria-label="Inizia '+esc(g.nome)+'">'+
          '<span class="row-play" aria-hidden="true">'+ic('play')+'</span><span class="row-main"><span class="row-t">Inizia allenamento</span>'+
          (segna?'<span class="row-s">'+stato+'</span>':'')+'</span></div>':'');
      es.forEach(function(e,idx){
        // circuito e cardio: una riga ciascuno (si spostano come gli altri esercizi)
        if(e.tipo==='circuito'||isCardio(e)){html+=_rigaSpeciale(g,e);return;}
        var info=[esc(e.serie)+' \u00D7 '+esc(e.repMode==='per_serie'?String(e.rep).split(',').join(', '):e.rep)];
        if(e.recupero)info.push('recupero '+esc(fmtDur(e.recupero)));
        // superset: etichetta con l'altro esercizio; se sono uno sotto l'altro, una linea a sinistra li unisce
        var ssP=e.supersetGroup?es.find(function(x){return x!==e&&x.supersetGroup===e.supersetGroup;}):null,ssI=ssP?es.indexOf(ssP):-1;
        var pills=ssP?'<span class="pill ind">'+ic('link')+'Superset con '+esc(ssP.nome)+'</span>':'';
        if(e.presa)pills+='<span class="pill">'+esc(e.presa)+'</span>';
        if(e.corpoLibero)pills+='<span class="pill">Corpo libero</span>';
        if(e.contrPeak)pills+='<span class="pill gn">Contrazione</span>';
        if(e.dropset)pills+='<span class="pill ind">Dropset</span>';
        if(e.warmupEnabled)pills+='<span class="pill or">Riscaldamento</span>';
        var ob='';
        if(e.obiettivo>0){
          // il peso piu' alto fatto (record), come nel widget "Record e obiettivi": raggiunto una volta, resta raggiunto.
          // Stesso esercizio (non uno con lo stesso nome ma altra presa)
          var mx=Math.max(esRecordKg(esHistory(e.id,e.nome,e.presa)),(S.pr&&S.pr[e.id]&&+S.pr[e.id].peso)||0);
          var pct=Math.min(100,Math.round(mx/e.obiettivo*100));
          ob='<span class="ob-wrap"><span class="ob-label"><span>Obiettivo '+fmtKg(e.obiettivo)+' kg</span><span'+(pct>=100?' class="ob-reached"':'')+'>'+(pct>=100?'raggiunto':pct+'%')+'</span></span>'+
            '<span class="ob-track" style="display:block"><span class="ob-fill" style="display:block;width:'+pct+'%;background:'+(pct>=100?'var(--gn)':'var(--or)')+'"></span></span></span>';
        }
        html+='<div class="row ex-row'+(!ssP?'':ssI===idx-1?' ss ss-su':ssI===idx+1?' ss ss-giu':'')+'" role="button" tabindex="0" data-a="open-esercizio" data-gid="'+esc(g.id)+'" data-id="'+esc(e.id)+'">'+
          '<span class="row-main"><span class="row-t">'+esc(e.nome)+'</span>'+
            '<span class="row-s">'+info.join(', ')+'</span>'+(e.note?'<span class="row-s row-nota">'+esc(e.note)+'</span>':'')+
            (pills?'<span class="pills">'+pills+'</span>':'')+ob+'</span>'+
          '<span class="grip" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg></span></div>';
      });
      html+='<div class="row add-row" role="button" tabindex="0" data-a="add-es" data-gid="'+esc(g.id)+'">'+ic('plus')+'Aggiungi esercizio</div>';
      html+='</div></section>';
    });
    html+='<div class="hint" style="text-align:center;margin:-8px 0 8px">Tocca il nome di un giorno per aprirlo o chiuderlo. Trascina \u2261 per cambiare l\u2019ordine di giorni ed esercizi.</div>';
    list.innerHTML=html;
    _initSchedaDrag();
  }catch(err){console.error('renderScheda error:',err);}
}
// ══════════════════════════════════════════
// CRUD SCHEDA — GIORNI
// ══════════════════════════════════════════
function openGiorno(id){
  const g=id?giornoById(id):{};
  const titEl=document.getElementById('giorno-mo-title');if(titEl)titEl.textContent=id?'Modifica giorno':'Nuovo giorno';
  const nEl=document.getElementById('g-nome');if(nEl)nEl.value=(g&&g.nome)||'';
  const idEl=document.getElementById('g-id');if(idEl)idEl.value=id||'';
  const descEl=document.getElementById('g-desc');if(descEl)descEl.value=(g&&g.desc)||'';
  const del=document.getElementById('g-del-btn');
  if(del){del.style.display=id?'':'none';del.dataset.id=id||'';}
  var _gc=((g&&g.colore)||'#f97316').replace('#','').toLowerCase();
  document.querySelectorAll('#g-cpc .co').forEach(function(c){var on=c.dataset.c.replace('#','').toLowerCase()===_gc;c.classList.toggle('sel',on);c.setAttribute('aria-checked',on?'true':'false');});
  openMo('mo-giorno');_moSegna('mo-giorno');
  // il nome si scrive subito solo per un giorno nuovo (modificandone uno, niente cornice arancione ne' tastiera)
  if(!id)setTimeout(function(){const el=document.getElementById('g-nome');if(el)el.focus();},80);
}
function saveGiorno(){
  var _sbtn=document.querySelector('[data-a="save-giorno"]');
  if(!_lockSubmit(_sbtn))return;
  const nEl=document.getElementById('g-nome');
  const nome=(nEl&&nEl.value.trim())||'';
  if(!nome){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Inserisci il nome del giorno','err');}
  const idEl=document.getElementById('g-id');
  const _modifica=!!(idEl&&idEl.value);
  const id=(idEl&&idEl.value)||uid();
  const sel=document.querySelector('#g-cpc .co.sel');
  const _rawC=(sel&&sel.dataset.c)||'f97316';const colore=_rawC.startsWith('#')?_rawC:'#'+_rawC;
  const _descEl=document.getElementById('g-desc');
  const desc=(_descEl&&_descEl.value.trim())||'';
  // il giorno si cerca in tutti i programmi: aperto il foglio, il programma in uso puo' essere cambiato (altra finestra)
  const existing=giornoAnyById(id);
  if(_modifica&&!existing){closeMo();renderAll();return ping('Questo giorno non c\u2019\u00e8 pi\u00f9: \u00e8 stato eliminato','err');}
  const obj={id:id,nome:nome,colore:colore,desc:desc,esercizi:(existing&&existing.esercizi)||[]};
  const _pDi=existing&&(S.programmi||[]).find(function(p){return p.id===_progMappaGiorni()[id];});
  const _sch=_pDi?_pDi.scheda:getScheda();const idx=_sch.findIndex(function(g){return g.id===id;});
  if(idx>=0)_sch[idx]=obj;else _sch.push(obj);
  if(!salvaSicuro())return;   // memoria piena: il foglio resta aperto con i campi scritti
  closeMo();renderAll();ping('Giorno salvato');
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
    renderAll();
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
       {label:'Annulla',kind:'cancel',fn:function(){openGiorno(id);}}]);
  } else {
    confirmDel('Eliminare “'+_g0.nome+'”?','Il giorno e i suoi esercizi spariscono dalla scheda.',function(){doDel(false);});
  }
}
// ══════════════════════════════════════════
// CIRCUITI E CARDIO NELLA SCHEDA
// ══════════════════════════════════════════
// Pausa in parole brevi: "15 s", "1:30", "2 min"; 0 = nessuna
function pausaTxt(sec){sec=+sec||0;return !sec?'nessuna':fmtDur(sec);}
function _circInfo(c){
  var n=+c.giri||1;
  return n+(n===1?' giro':' giri')+' · '+(c.pausaUguale===false?'pause diverse tra gli esercizi':+c.pausaEs?pausaTxt(c.pausaEs)+' tra gli esercizi':'senza pause tra gli esercizi')+' · '+(+c.pausaGiro?pausaTxt(c.pausaGiro)+' a fine giro':'nessuna pausa a fine giro');
}
function _membroObiettivo(m){var n=+m.serie>1?(+m.serie)+' \u00D7 ':'';return n+(m.modo==='tempo'?(+m.sec||0)+' s':(String(m.rep||'').trim()||'\u2013')+' rip.');}
// Riga di un circuito (con i suoi esercizi in breve) o di un cardio (con durata e parametri)
function _rigaSpeciale(g,e){
  var grip='<span class="grip" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg></span>';
  if(isCardio(e)){
    var r=cardioRiassunto(e.minuti,e.parametri);
    return '<div class="row ex-row ex-cardio" role="button" tabindex="0" data-a="open-cardio" data-gid="'+esc(g.id)+'" data-id="'+esc(e.id)+'">'+
      '<span class="row-main"><span class="row-t">'+esc(e.nome)+'<span class="pill cd">'+ic('cuore')+'Cardio</span></span>'+
      (r?'<span class="row-s">'+esc(r)+'</span>':'')+(e.note?'<span class="row-s">'+esc(e.note)+'</span>':'')+'</span>'+grip+'</div>';
  }
  var m=e.esercizi||[];
  return '<div class="row ex-row ex-circ" role="button" tabindex="0" data-a="open-circuito" data-gid="'+esc(g.id)+'" data-id="'+esc(e.id)+'">'+
    '<span class="row-main"><span class="row-t ex-circ-t"><span class="ex-circ-ic" aria-hidden="true">'+ic('ciclo')+'</span>'+esc(e.nome||'Circuito')+'</span>'+
    '<span class="row-s">'+_circInfo(e)+'</span>'+
    (m.length?'<span class="circ-l">'+m.map(function(x,k){
      var pz=e.pausaUguale===false&&k<m.length-1?' · pausa '+pausaTxt(x.pausa):'';
      return '<span class="circ-m"><span class="circ-k">'+(k+1)+'</span><span class="circ-n">'+esc(esLabel(x.nome,x.presa||''))+'</span><span class="circ-v">'+esc(_membroObiettivo(x)+pz)+'</span></span>';}).join('')+'</span>':
      '<span class="row-s">Nessun esercizio: tocca per aggiungerne</span>')+
    '</span>'+grip+'</div>';
}
// "+" accanto al titolo della Scheda: un giorno nuovo in questo programma, oppure un programma nuovo
function aggiungiScheda(){
  askChoice('Aggiungi','',[
    {label:'Nuovo giorno',kind:'',fn:function(){openGiorno('');}},
    {label:'Nuovo programma',kind:'',fn:function(){setTimeout(function(){openEditProgramma('');},50);}},
    {label:'Annulla',kind:'cancel',fn:null}]);
}
// "Aggiungi esercizio": esercizio con i pesi, cardio o circuito
function aggiungiEs(gId){
  var g=giornoById(gId);if(!g)return;
  askChoice('Aggiungi a '+g.nome,'',[
    {label:'Esercizio',kind:'',fn:function(){openEsercizio(gId,'');}},
    {label:'Cardio',kind:'',fn:function(){openCardio(gId,'');}},
    {label:'Circuito',kind:'',fn:function(){openCircuito(gId,'');}},
    {label:'Annulla',kind:'cancel',fn:null}]);
}
function _trovaEs(gId,id){var g=giornoById(gId);return g&&id?(g.esercizi||[]).find(function(e){return e.id===id;})||null:null;}
// Toglie un cardio o un circuito dal giorno, con Annulla
function _togliConAnnulla(gId,id,nome){
  var g=giornoById(gId);if(!g)return;
  var i=g.esercizi.findIndex(function(e){return e.id===id;});if(i<0)return;
  var bak=JSON.parse(JSON.stringify(g.esercizi[i]));
  g.esercizi.splice(i,1);if(!salvaSicuro())return;closeMo();renderScheda();
  showUndo('\u201C'+nome+'\u201D tolto',function(){var gg=giornoAnyById(gId);if(!gg||gg.esercizi.some(function(e){return e.id===bak.id;}))return;gg.esercizi.splice(Math.min(i,gg.esercizi.length),0,bak);if(salvaSicuro())renderScheda();});
}

// ── Cardio: nome, durata e fino a 3 parametri (dall'elenco o propri) con i valori da fare ──
var CARDIO_MAX=3;
function openCardio(gId,id){
  var e=_trovaEs(gId,id);
  document.getElementById('cd-mo-title').textContent=e?'Modifica cardio':'Nuovo cardio';
  document.getElementById('cd-nome').value=(e&&e.nome)||'';
  document.getElementById('cd-min').value=(e&&+e.minuti)||'';
  document.getElementById('cd-note').value=(e&&e.note)||'';
  document.getElementById('cd-id').value=id||'';document.getElementById('cd-gid').value=gId;
  var del=document.getElementById('cd-del');del.style.display=e?'':'none';
  _cdPar=((e&&e.parametri)||[]).map(function(p){return {nome:p.nome||'',unita:p.unita||'',valore:p.valore==null?'':String(p.valore),mio:!CARDIO_PARAM.some(function(c){return c[0]===p.nome&&c[1]===(p.unita||'');})};});
  _cdDisegna();
  openMo('mo-cardio');_moSegna('mo-cardio');
  if(!e)setTimeout(function(){var n=document.getElementById('cd-nome');if(n)n.focus();},80);
}
var _cdPar=[];
// legge dai campi i valori scritti (prima di ridisegnare l'elenco)
function _cdLeggi(){
  document.querySelectorAll('#cd-par .cd-p').forEach(function(r,i){
    var p=_cdPar[i];if(!p)return;
    var v=r.querySelector('.cd-v'),n=r.querySelector('.cd-n'),u=r.querySelector('.cd-u');
    if(v)p.valore=v.value.trim();if(n)p.nome=n.value.trim();if(u)p.unita=u.value.trim();
  });
}
function _cdDisegna(){
  var el=document.getElementById('cd-par');if(!el)return;
  var usati={};_cdPar.forEach(function(p){usati[p.nome]=1;});
  var h=_cdPar.map(function(p,i){
    return '<div class="cell cd-p">'+
      (p.mio?'<input class="cell-fi cd-n" type="text" placeholder="Nome" value="'+esc(p.nome)+'" aria-label="Nome del parametro" maxlength="24"/>':'<span class="cell-t">'+esc(p.nome)+'</span>')+
      '<span class="cell-fw"><input class="cell-fi num cd-v" type="text" inputmode="decimal" placeholder="Valore" value="'+esc(p.valore)+'" aria-label="'+esc(p.nome||'Parametro')+': valore da fare" maxlength="12"/>'+
      (p.mio?'<input class="cell-fi cd-u" type="text" placeholder="sigla" value="'+esc(p.unita)+'" aria-label="Sigla" maxlength="8"/>':(p.unita?'<span class="cell-u">'+esc(p.unita)+'</span>':''))+'</span>'+
      '<button class="cd-x" type="button" onclick="cdTogli('+i+')" aria-label="Togli '+esc(p.nome||'parametro')+'"><span aria-hidden="true"></span></button></div>';
  }).join('');
  if(_cdPar.length<CARDIO_MAX){
    h+='<label class="cell cell-btn cd-add">'+ic('plus')+'Aggiungi parametro<select onchange="cdAggiungi(this)" aria-label="Aggiungi parametro">'+
      '<option value="" selected disabled>Scegli</option>'+
      CARDIO_PARAM.filter(function(c){return !usati[c[0]];}).map(function(c){return '<option value="'+esc(c[0])+'">'+esc(c[0])+(c[1]?' ('+esc(c[1])+')':'')+'</option>';}).join('')+
      '<option value="__mio">Altro (scrivi tu)…</option></select></label>';
  }
  el.innerHTML=h;
}
function cdAggiungi(sel){
  _cdLeggi();
  var v=sel.value;if(!v||_cdPar.length>=CARDIO_MAX)return;
  if(v==='__mio')_cdPar.push({nome:'',unita:'',valore:'',mio:true});
  else{var c=CARDIO_PARAM.find(function(x){return x[0]===v;});if(c)_cdPar.push({nome:c[0],unita:c[1],valore:'',mio:false});}
  _cdDisegna();
  var rs=document.querySelectorAll('#cd-par .cd-p'),r=rs[rs.length-1];
  if(r){var f=r.querySelector('.cd-n')||r.querySelector('.cd-v');if(f)f.focus();}
}
function cdTogli(i){_cdLeggi();_cdPar.splice(i,1);_cdDisegna();}
function saveCardio(){
  _cdLeggi();
  var gId=document.getElementById('cd-gid').value,id=document.getElementById('cd-id').value,g=giornoById(gId);if(!g)return;
  var nome=document.getElementById('cd-nome').value.trim();
  if(!nome){var n=document.getElementById('cd-nome');n.classList.add('err');n.focus();setTimeout(function(){n.classList.remove('err');},1600);return ping('Scrivi il nome','err');}
  var bad=_cdPar.find(function(p){return p.mio&&!p.nome;});
  if(bad)return ping('Scrivi il nome del parametro','err');
  var min=Math.round(+document.getElementById('cd-min').value||0);if(min<0||min>600)min=0;
  var obj={id:id||uid(),tipo:'cardio',nome:nome,minuti:min,
    parametri:_cdPar.slice(0,CARDIO_MAX).map(function(p){return {nome:p.nome,unita:p.unita,valore:p.valore};}),
    note:document.getElementById('cd-note').value.trim()};
  var i=g.esercizi.findIndex(function(e){return e.id===id;});
  if(i>=0)g.esercizi[i]=obj;else g.esercizi.push(obj);
  if(!salvaSicuro())return;
  closeMo();renderScheda();ping(i>=0?'Cardio aggiornato':'Cardio aggiunto');
}
function delCardio(){var gId=document.getElementById('cd-gid').value,id=document.getElementById('cd-id').value,e=_trovaEs(gId,id);if(e)_togliConAnnulla(gId,id,e.nome);}

// ── Circuito: giri, pausa tra gli esercizi, pausa a fine giro, esercizi (a ripetizioni o a tempo) in ordine ──
function openCircuito(gId,id){
  var c=_trovaEs(gId,id);
  document.getElementById('ci-mo-title').textContent=c?'Modifica circuito':'Nuovo circuito';
  document.getElementById('ci-nome').value=(c&&c.nome&&c.nome!=='Circuito')?c.nome:'';
  document.getElementById('ci-giri').value=(c&&+c.giri)||3;
  document.getElementById('ci-pes').innerHTML=minSecHTML('ci-pausa-es',c&&+c.pausaEs?+c.pausaEs:15,'','Pausa tra gli esercizi');
  // pausa tra gli esercizi: interruttore (spento = nessuna pausa), poi uguale per tutti o diversa per ognuno
  document.getElementById('ci-pausa-on').checked=!c||c.pausaUguale===false||+c.pausaEs>0;
  document.getElementById('ci-ptipo').value=c&&c.pausaUguale===false?'diversa':'uguale';
  document.getElementById('ci-pgiro').innerHTML=minSecHTML('ci-pausa-giro',c?+c.pausaGiro||0:90,'','Pausa a fine giro');
  document.getElementById('ci-id').value=id||'';document.getElementById('ci-gid').value=gId;
  document.getElementById('ci-del').style.display=c?'':'none';
  var l=document.getElementById('ci-list');l.innerHTML='';
  var m=(c&&c.esercizi)||[];
  if(m.length)m.forEach(function(x){l.insertAdjacentHTML('beforeend',_ciRigaHTML(x));});
  else{l.insertAdjacentHTML('beforeend',_ciRigaHTML({}));l.insertAdjacentHTML('beforeend',_ciRigaHTML({}));}
  ciPauseVis();
  openMo('mo-circuito');_moSegna('mo-circuito');
}
// Pausa tra gli esercizi: nessuna (interruttore spento), una per tutti, oppure "Pausa dopo" sotto ogni esercizio
// (non sotto l'ultimo: li' c'e' la pausa di fine giro)
function _ciPTipo(){return document.getElementById('ci-pausa-on').checked?document.getElementById('ci-ptipo').value:'nessuna';}
function ciPauseVis(){
  var t=_ciPTipo();
  document.getElementById('ci-ptipo-row').style.display=t==='nessuna'?'none':'';
  document.getElementById('ci-pes-row').style.display=t==='uguale'?'':'none';
  document.getElementById('ci-list').classList.toggle('ci-diverse',t==='diversa');
}
function _ciRigaHTML(x){
  var tempo=x.modo==='tempo',ns=Math.max(1,+x.serie||1),id=x.id||uid();
  var pz=x.pausa!=null?+x.pausa:(document.getElementById('ci-pausa-es')?minSecVal('ci-pausa-es'):15);
  // nome; sotto: serie a ogni giro × ripetizioni (o secondi: si sceglie dal menu "rip./s")
  return '<div class="cell hw-row ci-m" data-id="'+esc(id)+'">'+
    '<button class="cd-x" type="button" onclick="ciTogli(this)" aria-label="Togli l’esercizio"><span aria-hidden="true"></span></button>'+
    '<div class="ci-c">'+
      '<input class="cell-fi ci-n" type="text" placeholder="Nome dell’esercizio" value="'+esc(x.nome||'')+'" aria-label="Nome dell’esercizio" autocomplete="off" maxlength="60"/>'+
      '<div class="ci-r2">'+
        '<input class="cell-fi num ci-s" type="text" inputmode="numeric" placeholder="1" value="'+(ns>1?ns:'')+'" aria-label="Serie a ogni giro" maxlength="2"/>'+
        '<span class="ci-x" aria-hidden="true">×</span>'+
        '<input class="cell-fi num ci-v" type="text" data-int inputmode="'+(tempo?'numeric':'text')+'" placeholder="'+(tempo?'40':'12')+'" value="'+esc(tempo?(x.sec||''):(x.rep||''))+'" aria-label="'+(tempo?'Secondi':'Ripetizioni')+'" maxlength="7"/>'+
        '<span class="ci-um"><select class="ci-u" onchange="ciModo(this)" aria-label="Ripetizioni o secondi">'+
          '<option value="rip"'+(tempo?'':' selected')+'>rip.</option><option value="tempo"'+(tempo?' selected':'')+'>s</option></select>'+
          '<span class="ci-um-c" aria-hidden="true">'+ic('chevdown')+'</span></span>'+
      '</div>'+
      '<div class="ci-p"><span class="ci-p-t">Pausa dopo</span>'+minSecHTML('cip-'+id,pz,'','Pausa dopo questo esercizio')+'</div>'+
    '</div>'+
    '<span class="grip hw-grip" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg></span></div>';
}
function ciAggiungi(){
  var l=document.getElementById('ci-list');l.insertAdjacentHTML('beforeend',_ciRigaHTML({}));
  var n=l.lastElementChild.querySelector('.ci-n');if(n)n.focus();
}
function ciTogli(b){var r=b.closest('.ci-m');if(r)r.remove();}
// rip./s: cambia il tipo di valore (il valore scritto si toglie: 12 ripetizioni non sono 12 secondi)
function ciModo(sel){
  var r=sel.closest('.ci-m'),t=sel.value==='tempo';if(!r)return;
  var v=r.querySelector('.ci-v');v.value='';v.placeholder=t?'40':'12';v.setAttribute('inputmode',t?'numeric':'text');v.setAttribute('aria-label',t?'Secondi':'Ripetizioni');
}
function saveCircuito(){
  var gId=document.getElementById('ci-gid').value,id=document.getElementById('ci-id').value,g=giornoById(gId);if(!g)return;
  var vecchio=_trovaEs(gId,id),prima={};((vecchio&&vecchio.esercizi)||[]).forEach(function(x){prima[x.id]=x;});
  var giri=Math.round(+document.getElementById('ci-giri').value||0);
  if(!(giri>=1&&giri<=20)){var gi=document.getElementById('ci-giri');gi.classList.add('err');setTimeout(function(){gi.classList.remove('err');},1600);return ping('Giri: da 1 a 20','err');}
  var pt=_ciPTipo(),es=[],errore='',uguale=pt!=='diversa';
  document.querySelectorAll('#ci-list .ci-m').forEach(function(r){
    var nome=r.querySelector('.ci-n').value.trim(),v=r.querySelector('.ci-v').value.trim(),t=r.querySelector('.ci-u').value==='tempo';
    var ns=r.querySelector('.ci-s').value.trim();
    if(!nome&&!v)return;   // riga vuota: si ignora
    if(!nome){errore='Scrivi il nome di ogni esercizio';return;}
    ns=ns===''?1:parseInt(ns,10);
    if(!(ns>=1&&ns<=10)){errore='Serie di '+nome+': da 1 a 10';return;}
    var x=Object.assign({},prima[r.dataset.id]||{},{id:r.dataset.id,nome:nome,modo:t?'tempo':'rip',serie:ns});
    if(!uguale)x.pausa=minSecVal('cip-'+r.dataset.id);
    if(t){var sec=parseInt(v,10);if(!(sec>0&&sec<=3600)){errore='Scrivi i secondi di '+nome;return;}x.sec=sec;delete x.rep;}
    else{x.rep=v||'10';delete x.sec;}
    es.push(x);
  });
  if(errore)return ping(errore,'err');
  if(!es.length)return ping('Aggiungi almeno un esercizio','err');
  var obj={id:id||uid(),tipo:'circuito',nome:document.getElementById('ci-nome').value.trim()||'Circuito',giri:giri,
    pausaEs:pt==='nessuna'?0:minSecVal('ci-pausa-es'),pausaUguale:uguale,pausaGiro:minSecVal('ci-pausa-giro'),esercizi:es};
  var i=g.esercizi.findIndex(function(e){return e.id===id;});
  if(i>=0)g.esercizi[i]=obj;else g.esercizi.push(obj);
  if(!salvaSicuro())return;
  closeMo();renderScheda();ping(i>=0?'Circuito aggiornato':'Circuito aggiunto');
}
function delCircuito(){var gId=document.getElementById('ci-gid').value,id=document.getElementById('ci-id').value,c=_trovaEs(gId,id);if(c)_togliConAnnulla(gId,id,c.nome||'Circuito');}
// ══════════════════════════════════════════
// CRUD SCHEDA — ESERCIZI
// ══════════════════════════════════════════
function openEsercizio(gId,esId){
  const g=giornoById(gId);
  const es=esId&&g?g.esercizi.find(function(e){return e.id===esId;}):null;
  var titEl=document.getElementById('es-mo-title');
  if(titEl)titEl.textContent=esId?'Modifica esercizio':'Nuovo esercizio';
  var nEl=document.getElementById('es-nome');if(nEl)nEl.value=(es&&es.nome)||'';
  var sEl=document.getElementById('es-serie');if(sEl)sEl.value=(es&&es.serie)||4;
  var rEl=document.getElementById('es-rep');if(rEl)rEl.value=(es&&es.repMode==='per_serie'?'':(es&&es.rep)||'8-10');
  _setRecSel(es?((es.recupero)||0):0);
  var _presaEl=document.getElementById('es-presa');
  if(_presaEl)_presaEl.value=(es&&es.presa)||'';
  var _repMode=es?((es.repMode||'uniform')):'uniform';
  var _rmHidEl=document.getElementById('es-rep-mode');
  if(_rmHidEl)_rmHidEl.value=_repMode;
  var _isPerSerie=(_repMode==='per_serie');
  var _rutTog=document.getElementById('es-rep-uniform-toggle');
  var _unifWrap=document.getElementById('es-rep-uniform-wrap');
  var _perWrap=document.getElementById('es-rep-per-serie-wrap');
  if(_rutTog)_rutTog.checked=!_isPerSerie;
  if(_unifWrap)_unifWrap.style.display=_isPerSerie?'none':'';
  if(_perWrap){_perWrap.style.display=_isPerSerie?'flex':'none';_perWrap.innerHTML='';}
  if(_isPerSerie){
    if(_rmHidEl)_rmHidEl.value='per_serie';
    renderRepInputs();
    if(es&&es.rep){
      var _repParts=es.rep.split(',').map(function(s){return s.trim();});
      if(_perWrap)_perWrap.querySelectorAll('input[data-si]').forEach(function(inp){
        var _idx=parseInt(inp.dataset.si);
        if(_repParts[_idx]!==undefined)inp.value=_repParts[_idx];
      });
    }
  }
  var obEl=document.getElementById('es-obiettivo');if(obEl)obEl.value=_kgIn((es&&es.obiettivo)||'');
  var _clEl=document.getElementById('es-corpo');if(_clEl)_clEl.checked=!!(es&&es.corpoLibero);
  var noEl=document.getElementById('es-note');if(noEl)noEl.value=(es&&es.note)||'';
  var _ssSel=document.getElementById('es-superset');
  if(_ssSel&&g){
    var _ssCurPart=(es&&es.supersetGroup)?g.esercizi.find(function(x){return x.id!==esId&&x.supersetGroup===es.supersetGroup;})||null:null;
    _ssSel.innerHTML='<option value="">Nessuno</option>';
    g.esercizi.forEach(function(x){
      if(x.id!==esId&&!x.tipo){var o=document.createElement('option');o.value=x.id;o.textContent=x.nome;if(_ssCurPart&&_ssCurPart.id===x.id)o.selected=true;_ssSel.appendChild(o);}
    });
  }
  var idEl=document.getElementById('es-id');if(idEl)idEl.value=esId||'';
  var gidEl=document.getElementById('es-giorno-id');if(gidEl)gidEl.value=gId;
  // ── Contrazione di picco ──
  var _cpCb=document.getElementById('es-contr-peak');
  if(_cpCb){
    var _cpOn=!!(es&&es.contrPeak);
    _cpCb.checked=_cpOn;
    var _cpPerDiv=document.getElementById('es-contr-per-serie');
    if(_cpPerDiv){
      _cpPerDiv.style.display=_cpOn?'flex':'none';
      if(_cpOn){
        var _cpNs=+(es&&es.serie)||4;
        var _cpHtml='';
        for(var _ci=0;_ci<_cpNs;_ci++){
          var _ccfg=es.contrPeakConfig&&es.contrPeakConfig[_ci];
          var _cen=_ccfg?_ccfg.enabled:(!es.contrSerie||es.contrSerie==='all'||(Array.isArray(es.contrSerie)&&es.contrSerie.indexOf(_ci+1)>=0));
          var _csec=_ccfg?_ccfg.secs:(es.contrPeakSec||2);
          _cpHtml+='<div class="per-serie-row" data-si="'+_ci+'">';
          _cpHtml+='<span class="per-serie-num">S'+(_ci+1)+'</span>';
          _cpHtml+='<label class="per-serie-toggle"><input type="checkbox"'+(_cen?' checked':'')+'>'+
            '<span class="per-serie-track"></span><span class="per-serie-thumb"></span></label>';
          _cpHtml+='<input type="number" min="1" max="30" step="1" value="'+esc(_csec)+'" '+
            'class="ps-num" inputmode="numeric" aria-label="Secondi"/>';
          _cpHtml+='<span style="font-size:.65rem;color:var(--mu2)">s</span>';
          _cpHtml+='</div>';
        }
        _cpPerDiv.innerHTML=_cpHtml;
      }
    }
  }
  // ── Riscaldamento ──
  var _wuCb=document.getElementById('es-warmup');
  if(_wuCb){
    var _wuOn=!!(es&&es.warmupEnabled);
    _wuCb.checked=_wuOn;
    var _wuCfg=document.getElementById('es-warmup-config');
    if(_wuCfg)_wuCfg.style.display=_wuOn?'flex':'none';
    var _wuCount=document.getElementById('es-warmup-count');if(_wuCount)_wuCount.value=String((es&&es.warmupCount)||2);
    var _wuRep=document.getElementById('es-warmup-rep');if(_wuRep)_wuRep.value=(es&&es.warmupRep)||'10';
    var _wuRec=document.getElementById('es-warmup-recupero');if(_wuRec)_wuRec.value=String((es&&es.warmupRecupero)||45);
    var _wuPre=document.getElementById('es-warmup-pre-rest');if(_wuPre)_wuPre.value=String((es&&es.warmupPreRest)||90);
  }
  // ── Dropset ──
  var _dsCb=document.getElementById('es-dropset');
  if(_dsCb){
    var _dsOn=!!(es&&es.dropset);
    _dsCb.checked=_dsOn;
    var _dsCfgDiv=document.getElementById('es-dropset-config');
    if(_dsCfgDiv){
      _dsCfgDiv.style.display=_dsOn?'flex':'none';
      if(_dsOn){
        var _dsNs=+(es&&es.serie)||4;
        var _dsHtml='';
        for(var _ddi=0;_ddi<_dsNs;_ddi++){
          var _ddcfg=es.dropsetConfig&&es.dropsetConfig[_ddi];
          var _dden=_ddcfg?_ddcfg.enabled:(!es.dropsetSerie||es.dropsetSerie==='all'||(Array.isArray(es.dropsetSerie)&&es.dropsetSerie.indexOf(_ddi)>=0));
          var _ddcnt=_ddcfg?_ddcfg.count:(es.dropsetCount||2);
          _dsHtml+='<div class="per-serie-row" data-si="'+_ddi+'">';
          _dsHtml+='<span class="per-serie-num">S'+(_ddi+1)+'</span>';
          _dsHtml+='<label class="per-serie-toggle"><input type="checkbox"'+(_dden?' checked':'')+'>'+
            '<span class="per-serie-track"></span><span class="per-serie-thumb"></span></label>';
          _dsHtml+='<select style="background:rgba(255,255,255,.06);border:1px solid var(--bd2);border-radius:9px;color:var(--tx);font-size:.82rem;padding:5px 8px;outline:none;">';
          for(var _dd=1;_dd<=5;_dd++) _dsHtml+='<option value="'+_dd+'"'+(_dd===_ddcnt?' selected':'')+'>'+_dd+' drop</option>';
          _dsHtml+='</select></div>';
        }
        _dsCfgDiv.innerHTML=_dsHtml;
      }
    }
  }
  var del=document.getElementById('es-del-btn');
  if(del){del.style.display=esId?'':'none';del.dataset.id=esId||'';}
  var _hasAdv=!!((es&&es.presa)||(es&&es.obiettivo)||(es&&es.note)||(es&&es.contrPeak)||
    (es&&es.supersetGroup)||(es&&es.repMode==='per_serie')||(es&&es.dropset)||(es&&es.warmupEnabled));
  var _advSec=document.getElementById('es-adv-section');
  var _advArrow=document.getElementById('es-adv-arrow');
  var _advBtn=document.getElementById('es-adv-toggle');
  if(_advSec)_advSec.style.display=_hasAdv?'block':'none';
  if(_advArrow)_advArrow.textContent=_hasAdv?'\u25b2':'\u25bc';
  if(_advBtn)_advBtn.style.background=_hasAdv?'rgba(249,115,22,.1)':'rgba(255,255,255,.04)';
  openMo('mo-esercizio');_moSegna('mo-esercizio');
  if(!esId)setTimeout(function(){var el=document.getElementById('es-nome');if(el)el.focus();},80);
}
// Recupero dell'esercizio: 0 = "Come nelle impostazioni" (di base per i nuovi); un tempo fuori elenco si aggiunge
// al suo posto, in ordine di durata
function _setRecSel(v){
  var sel=document.getElementById('es-recupero');if(!sel)return;
  v=String(+v||0);
  if(!Array.prototype.some.call(sel.options,function(o){return o.value===v;})){
    var o=document.createElement('option');o.value=v;o.textContent=fmtDur(+v);
    sel.insertBefore(o,Array.prototype.find.call(sel.options,function(x){return +x.value>+v;})||null);
  }
  sel.value=v;
}
// "A corpo libero": il peso e' facoltativo (solo quello aggiunto); niente avviso "Manca il peso"
var _togliFatteOk=false;   // l'utente ha confermato di togliere serie gia' fatte
function _esCorpo(){var c=document.getElementById('es-corpo');return !!(c&&c.checked);}
function saveEsercizio(){
  var _sbtn=document.querySelector('[data-a="save-esercizio"]');
  if(!_lockSubmit(_sbtn))return;
  // ── MODALITÀ SESSIONE ──
  var _sessEiEl=document.getElementById('es-sess-ei');
  var _sessEiVal=_sessEiEl&&_sessEiEl.value!==''?parseInt(_sessEiEl.value):-1;
  if(_sessEiVal===-2&&_sess){
    // ── Aggiungi NUOVO esercizio alla sessione attiva ──
    var _fNEl=document.getElementById('es-nome');var _fNome=(_fNEl&&_fNEl.value.trim())||'';
    if(!_fNome){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Inserisci il nome','err');}
    var _fSerEl=document.getElementById('es-serie');var _fSerie=parseInt((_fSerEl&&_fSerEl.value)||4)||4;
    var _fRecEl=document.getElementById('es-recupero');var _fRec=+((_fRecEl&&_fRecEl.value)||0);
    var _fPresaEl=document.getElementById('es-presa');var _fPresa=(_fPresaEl&&_fPresaEl.value.trim())||'';
    var _fObEl=document.getElementById('es-obiettivo');var _fOb=_numVal((_fObEl&&_fObEl.value)||'')||0;
    var _fCl=_esCorpo();
    var _fNoEl=document.getElementById('es-note');var _fNota=(_fNoEl&&_fNoEl.value.trim())||'';
    var _fRepModeEl=document.getElementById('es-rep-mode');var _fRepMode=(_fRepModeEl&&_fRepModeEl.value)||'uniform';
    var _fRepEl=document.getElementById('es-rep');var _fRep=(_fRepEl&&_fRepEl.value)||'8-10';
    if(_fRepMode==='per_serie'){
      var _fPW=document.getElementById('es-rep-per-serie-wrap');
      if(_fPW){var _fArr=[];_fPW.querySelectorAll('input[data-si]').forEach(function(i){_fArr.push(i.value.trim()||'8');});if(_fArr.length)_fRep=_fArr.join(',');}
    }
    // Superset (per indice)
    var _fSsSel=document.getElementById('es-superset');
    var _fSsIdx=(_fSsSel&&_fSsSel.value!=='')?parseInt(_fSsSel.value):-1;
    var _fSsGroup='';
    if(_fSsIdx>=0&&_sess.esercizi[_fSsIdx]){
      // gruppo nuovo (mai uno gia' usato): il vecchio compagno di quell'esercizio, rimasto solo, non e' piu' in superset
      var _fVecchio=_sess.esercizi[_fSsIdx].supersetGroup||'';
      _fSsGroup='ss_'+uid();
      _sess.esercizi[_fSsIdx].supersetGroup=_fSsGroup;
      if(_fVecchio){var _fRest=_sess.esercizi.filter(function(x){return x.supersetGroup===_fVecchio;});if(_fRest.length===1)_fRest[0].supersetGroup='';}
    }
    // Contrazione di picco
    var _fCpCb=document.getElementById('es-contr-peak');var _fCp=!!(_fCpCb&&_fCpCb.checked);
    var _fCpConf=[];var _fCpSec=2;
    if(_fCp){
      var _fCpDiv=document.getElementById('es-contr-per-serie');
      if(_fCpDiv)_fCpDiv.querySelectorAll('.per-serie-row').forEach(function(row){
        var cb=row.querySelector('input[type=checkbox]');var inp=row.querySelector('input[type=number]');
        _fCpConf.push({enabled:cb&&cb.checked,secs:parseFloat(inp&&inp.value)||2});
      });
      if(!_fCpConf.length)for(var _fci=0;_fci<_fSerie;_fci++)_fCpConf.push({enabled:true,secs:2});
      _fCpSec=_fCpConf.length?(_fCpConf[0].secs||2):2;
    }
    // Warmup
    var _fWuCb=document.getElementById('es-warmup');var _fWu=!!(_fWuCb&&_fWuCb.checked);
    var _fWuCount=parseInt((document.getElementById('es-warmup-count')||{}).value||2);
    var _fWuRep=(document.getElementById('es-warmup-rep')||{}).value||'10';
    var _fWuRec=+(+(document.getElementById('es-warmup-recupero')||{}).value||45);
    var _fWuPre=+(+(document.getElementById('es-warmup-pre-rest')||{}).value||90);
    var _fWuSeries=[];
    if(_fWu){for(var _fwi=0;_fwi<_fWuCount;_fwi++)_fWuSeries.push({peso:'',rep:'',completata:false});}
    // Dropset
    var _fDsCb=document.getElementById('es-dropset');var _fDs=!!(_fDsCb&&_fDsCb.checked);
    var _fDsConf=[];
    if(_fDs){
      var _fDsDiv=document.getElementById('es-dropset-config');
      if(_fDsDiv)_fDsDiv.querySelectorAll('.per-serie-row').forEach(function(row){
        var cb=row.querySelector('input[type=checkbox]');var sel=row.querySelector('select');
        _fDsConf.push({enabled:cb&&cb.checked,count:sel?+sel.value||2:2});
      });
      if(!_fDsConf.length)for(var _fdi=0;_fdi<_fSerie;_fdi++)_fDsConf.push({enabled:true,count:2});
    }
    // Costruisci serie
    var _fSeries=[];
    for(var _fi=0;_fi<_fSerie;_fi++){
      var _fDsCfgI=_fDs&&_fDsConf[_fi];
      var _fDrops=_fDsCfgI&&_fDsCfgI.enabled?Array.from({length:_fDsCfgI.count||2},function(){return {peso:'',rep:'',completata:false};}):[]; 
      _fSeries.push({rep:'',peso:'',completata:false,warmup:false,drops:_fDrops});
    }
    // gia' fatto in passato (stesso nome e presa): "Ultima volta", numeri in grigio e record come per gli esercizi della
    // scheda; nello storico di questo programma prende anche il suo codice (record e grafici restano uniti)
    var _fU=_ultimaDi('',_fNome,_fPresa),_fLp=_fU.lastPerf,_fId=(_fU.histP[0]&&_fU.histP[0].ex.esercizioId)||uid();
    var _fNewEx={
      esercizioId:_fId,nome:_fNome,presa:_fPresa,recupero:_fRec,obiettivo:_fOb,nota:_fNota,corpoLibero:_fCl,
      supersetGroup:_fSsGroup,contrPeak:_fCp,contrPeakSec:_fCpSec,contrPeakConfig:_fCpConf,
      contrSerie:'all',lastContrPeak:!!(_fU.lastEs&&_fU.lastEs.contrPeak),lastContrPeakSec:(_fU.lastEs&&_fU.lastEs.contrPeakSec)||0,
      warmupEnabled:_fWu,warmupCount:_fWuCount,warmupRep:_fWuRep,warmupRecupero:_fWuRec,warmupPreRest:_fWuPre,
      warmupSerie:_fWuSeries,lastWarmupSerie:_fU.lastWu,
      dropset:_fDs,dropsetConfig:_fDsConf,dropsetCount:_fDs&&_fDsConf.length?(_fDsConf[0].count||2):2,
      target:{serie:_fSerie,rep:_fRep,repMode:_fRepMode},serie:_fSeries,
      lastSerie:_fLp?_fLp.serie:[],lastData:_fLp?_fLp.data:'',lastPesi:_fU.lastPesi,
      lastProg:_fU.hist===_fU.altri&&_fLp?_progDi(_fLp.schedaId):'',
      recordKg:Math.max(esRecordKg(_fU.histP),(S.pr&&S.pr[_fId]&&+S.pr[_fId].peso)||0)
    };
    _sess.esercizi.push(_fNewEx);
    if(_unoAllaVolta())_apriSolo(_sess.esercizi.length-1);   // un esercizio aperto alla volta: si apre quello nuovo
    // Aggiungi a esDb se non presente
    if(!S.esDb)S.esDb=[];
    var _fNorm=_fNome.toLowerCase().trim();
    if(!S.esDb.some(function(n){return n.toLowerCase()===_fNorm;}))S.esDb.push(_fNome.trim());
    // Salva nel piano se checkbox attiva
    var _fPlanCb=document.getElementById('es-save-to-plan');
    if(_fPlanCb&&_fPlanCb.checked){
      var _fGiorno=giornoById(_sess.schedaId);
      if(_fGiorno){
        // stesso codice dell'esercizio fatto adesso: questo allenamento resta nel suo storico (record, "Ultima volta")
        // (se il giorno ha gia' lo stesso esercizio, la copia nella scheda prende un codice suo: mai due con lo stesso)
        var _fPid=esPiatti(_fGiorno).some(function(x){return x.id===_fNewEx.esercizioId;})?uid():_fNewEx.esercizioId;
        var _fNewPlanEs={id:_fPid,nome:_fNome,presa:_fPresa,serie:_fSerie,rep:_fRep,repMode:_fRepMode,corpoLibero:_fCl,
          recupero:_fRec,note:_fNota,obiettivo:_fOb,contrPeak:_fCp,contrPeakSec:_fCpSec,
          contrPeakConfig:_fCpConf,warmupEnabled:_fWu,warmupCount:_fWuCount,warmupRep:_fWuRep,
          warmupRecupero:_fWuRec,warmupPreRest:_fWuPre,dropset:_fDs,dropsetConfig:_fDsConf};
        _fGiorno.esercizi.push(_fNewPlanEs);
        salvaSicuro();
      }
    }
    quickSaveSession();
    var _fPlanWrap=document.getElementById('es-save-plan-wrap');if(_fPlanWrap)_fPlanWrap.style.display='none';
    var _fSessEiEl=document.getElementById('es-sess-ei');if(_fSessEiEl)_fSessEiEl.value='';
    _submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}
    closeMo();
    renderSessionPage();
    var sc=document.getElementById('pg-session');if(sc)setTimeout(function(){sc.scrollTop=sc.scrollHeight;},80);
    ping(_fNome+' aggiunto');
    return;
  }
  if(_sessEiVal>=0&&_sess&&_sess.esercizi[_sessEiVal]){
    var _sEi=_sessEiVal;
    var _sNEl=document.getElementById('es-nome');var _sNome=(_sNEl&&_sNEl.value.trim())||'';
    if(!_sNome){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Inserisci il nome','err');}
    var _sSerEl=document.getElementById('es-serie');var _sSerie=parseInt((_sSerEl&&_sSerEl.value)||4)||4;
    // Meno serie: si tolgono prima quelle ancora da fare (dalla fine); se servirebbe togliere serie gia' fatte,
    // prima si chiede, dicendo esattamente quali
    var _sCur=_sess.esercizi[_sEi],_lav=[],_togli=[];
    _sCur.serie.forEach(function(x,i){if(!x.warmup)_lav.push(i);});
    if(_sSerie<_lav.length){
      var _da=_lav.length-_sSerie,_k;
      for(_k=_lav.length-1;_k>=0&&_togli.length<_da;_k--)if(!_sCur.serie[_lav[_k]].completata)_togli.push(_lav[_k]);
      for(_k=_lav.length-1;_k>=0&&_togli.length<_da;_k--)if(_togli.indexOf(_lav[_k])<0)_togli.push(_lav[_k]);
    }
    var _fatte=_togli.filter(function(i){return _sCur.serie[i].completata;});
    if(_fatte.length&&!_togliFatteOk){
      _submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}
      var _desc=_fatte.sort(function(a,b){return a-b;}).map(function(i){var x=_sCur.serie[i];
        return (_lav.indexOf(i)+1)+' ('+(+x.peso>0?fmtKg(x.peso)+' kg':'0 kg')+' \u00D7 '+(x.rep||0)+')';});
      askChoice(_fatte.length===1?'Togliere una serie gi\u00e0 fatta?':'Togliere '+_fatte.length+' serie gi\u00e0 fatte?',
        'Passando a '+_sSerie+' serie '+(_fatte.length===1?'si perde la serie '+_desc[0]:'si perdono le serie '+_desc.slice(0,-1).join(', ')+' e '+_desc[_desc.length-1])+'.',[
        // chiudendo l'avviso il foglio dimentica che l'esercizio e' dell'allenamento: si rimette prima di salvare
        {label:'Togli',kind:'destructive',fn:function(){document.getElementById('es-sess-ei').value=String(_sEi);_togliFatteOk=true;saveEsercizio();}},
        {label:'Annulla',kind:'cancel',fn:function(){document.getElementById('es-sess-ei').value=String(_sEi);
          var w=document.getElementById('es-save-plan-wrap');if(w)w.style.display='';openMo('mo-esercizio');}}]);
      return;
    }
    _togliFatteOk=false;
    var _sRecEl=document.getElementById('es-recupero');var _sRec=+((_sRecEl&&_sRecEl.value)||0);
    var _sPresaEl=document.getElementById('es-presa');var _sPresa=(_sPresaEl&&_sPresaEl.value.trim())||'';
    var _sObEl=document.getElementById('es-obiettivo');var _sOb=_numVal((_sObEl&&_sObEl.value)||'')||0;
    var _sCl=_esCorpo();
    var _sNoEl=document.getElementById('es-note');var _sNota=(_sNoEl&&_sNoEl.value.trim())||'';
    var _sRepModeEl=document.getElementById('es-rep-mode');var _sRepMode=(_sRepModeEl&&_sRepModeEl.value)||'uniform';
    var _sRepEl=document.getElementById('es-rep');var _sRep=(_sRepEl&&_sRepEl.value)||'8-10';
    if(_sRepMode==='per_serie'){
      var _sPW=document.getElementById('es-rep-per-serie-wrap');
      if(_sPW){var _sArr=[];_sPW.querySelectorAll('input[data-si]').forEach(function(i){_sArr.push(i.value.trim()||'8');});if(_sArr.length)_sRep=_sArr.join(',');}
    }
    // Superset in sessione (per indice)
    var _sSsSel=document.getElementById('es-superset');
    var _sSsPartnerIdx=(_sSsSel&&_sSsSel.value!=='')?parseInt(_sSsSel.value):-1;
    var _sSsGroup='',_sVecchioGr=_sess.esercizi[_sEi].supersetGroup||'';
    if(_sSsPartnerIdx>=0&&_sess.esercizi[_sSsPartnerIdx]&&_sSsPartnerIdx!==_sEi){
      var _sPart=_sess.esercizi[_sSsPartnerIdx];
      // stesso gruppo se erano gia' insieme, altrimenti un gruppo nuovo (mai uno gia' usato da altri esercizi)
      _sSsGroup=(_sVecchioGr&&_sPart.supersetGroup===_sVecchioGr)?_sVecchioGr:'ss_'+uid();
      _sPart.supersetGroup=_sSsGroup;
    }
    // il vecchio compagno, se non e' piu' in superset con questo esercizio, resta da solo (niente gruppo di uno)
    if(_sVecchioGr&&_sVecchioGr!==_sSsGroup)_sess.esercizi.forEach(function(x,i){if(i!==_sEi&&x.supersetGroup===_sVecchioGr)x.supersetGroup='';});
    // Contrazione di picco
    var _sCpCb=document.getElementById('es-contr-peak');var _sCp=!!(_sCpCb&&_sCpCb.checked);
    var _sCpConf=[];var _sCpSec=2;
    if(_sCp){
      var _sCpDiv=document.getElementById('es-contr-per-serie');
      if(_sCpDiv)_sCpDiv.querySelectorAll('.per-serie-row').forEach(function(row){
        var cb=row.querySelector('input[type=checkbox]');var inp=row.querySelector('input[type=number]');
        _sCpConf.push({enabled:cb?cb.checked:true,secs:parseFloat(inp&&inp.value)||2});
      });
      if(!_sCpConf.length)for(var _sci=0;_sci<_sSerie;_sci++)_sCpConf.push({enabled:true,secs:2});
      var _sCpFirst=_sCpConf.find(function(c){return c.enabled;})||_sCpConf[0];
      _sCpSec=(_sCpFirst&&_sCpFirst.secs)||2;
    }
    // Riscaldamento
    var _sWuCb=document.getElementById('es-warmup');var _sWu=!!(_sWuCb&&_sWuCb.checked);
    var _sWuCount=parseInt((document.getElementById('es-warmup-count')||{}).value)||2;
    var _sWuRep=((document.getElementById('es-warmup-rep')||{}).value||'').trim()||'10';
    var _sWuRec=+((document.getElementById('es-warmup-recupero')||{}).value)||45;
    var _sWuPre=+((document.getElementById('es-warmup-pre-rest')||{}).value)||90;
    // Dropset
    var _sDsCb=document.getElementById('es-dropset');var _sDs=!!(_sDsCb&&_sDsCb.checked);
    var _sDsConf=[];
    if(_sDs){
      var _sDsDiv=document.getElementById('es-dropset-config');
      if(_sDsDiv)_sDsDiv.querySelectorAll('.per-serie-row').forEach(function(row){
        var cb=row.querySelector('input[type=checkbox]');var sel=row.querySelector('select');
        _sDsConf.push({enabled:cb?cb.checked:true,count:sel?+sel.value||2:2});
      });
      if(!_sDsConf.length)for(var _sdi=0;_sdi<_sSerie;_sdi++)_sDsConf.push({enabled:true,count:2});
    }
    // Aggiorna esercizio in sessione
    var _sEs=_sess.esercizi[_sEi];
    var _sNomePrima=_sEs.nome,_sPresaPrima=_sEs.presa||'';
    _sEs.nome=_sNome;_sEs.recupero=_sRec;_sEs.presa=_sPresa;_sEs.obiettivo=_sOb;_sEs.nota=_sNota;_sEs.corpoLibero=_sCl;
    _sEs.supersetGroup=_sSsGroup;
    _sEs.contrPeak=_sCp;_sEs.contrPeakSec=_sCpSec;_sEs.contrPeakConfig=_sCpConf;
    _sEs.warmupEnabled=_sWu;_sEs.warmupCount=_sWuCount;_sEs.warmupRep=_sWuRep;
    _sEs.warmupRecupero=_sWuRec;_sEs.warmupPreRest=_sWuPre;
    delete _sEs.warmup;delete _sEs.warmupConfig;
    var _sWuArr=_sEs.warmupSerie||[];
    if(_sWu){
      _sWuArr=_sWuArr.slice(0,_sWuCount);
      while(_sWuArr.length<_sWuCount)_sWuArr.push({peso:'',rep:'',completata:false});
    } else {
      _sWuArr=_sWuArr.filter(function(w){return w.completata;}); // conserva solo quelli gia' fatti
    }
    _sEs.warmupSerie=_sWuArr;
    _sEs.dropset=_sDs;_sEs.dropsetConfig=_sDsConf;
    _sEs.dropsetCount=_sDs&&_sDsConf.length?(_sDsConf[0].count||2):2;
    _sEs.target={serie:_sSerie,rep:_sRep,repMode:_sRepMode};
    // Adatta serie array se cambia il numero
    if(_sSerie>_lav.length){
      for(var _si=_lav.length;_si<_sSerie;_si++)_sEs.serie.push({rep:'',peso:'',completata:false,warmup:false,drops:[]});
    } else if(_togli.length){
      _togli.sort(function(a,b){return b-a;}).forEach(function(i){_sEs.serie.splice(i,1);});
    }
    // Applica i drop alle serie non ancora completate
    _sEs.serie.forEach(function(ser,i){
      if(ser.completata)return;
      var cfg=_sDs&&_sDsConf[i];
      var n=(cfg&&cfg.enabled)?(cfg.count||2):0;
      var cur=ser.drops||[];
      cur=cur.slice(0,n);
      while(cur.length<n)cur.push({peso:'',rep:'',completata:false});
      ser.drops=cur;
    });
    // Salva nel piano se checkbox attiva
    var _sPlanCb=document.getElementById('es-save-to-plan');
    if(_sPlanCb&&_sPlanCb.checked){
      var _sGiorno=giornoById(_sess.schedaId);
      if(_sGiorno){
        var _sExIdx=_sGiorno.esercizi.findIndex(function(x){return x.id===_sEs.esercizioId;});
        if(_sExIdx<0)_sExIdx=_sGiorno.esercizi.findIndex(function(x){return !x.tipo&&esKey(x.nome,x.presa||'')===esKey(_sNomePrima,_sPresaPrima);});
        if(_sExIdx>=0){
          var _ex=_sGiorno.esercizi[_sExIdx];
          _ex.nome=_sNome;
          // superset anche nella scheda: compagno ritrovato per codice; senza compagno il gruppo si scioglie
          var _pPart=_sSsGroup?_esInScheda(_sGiorno,_sess.esercizi[_sSsPartnerIdx]):null;
          var _pVecchio=_ex.supersetGroup||'',_pGr=_pPart&&_pPart!==_ex?[_ex.id,_pPart.id].sort().join('_ss_'):'';
          _ex.supersetGroup=_pGr;if(_pPart&&_pGr)_pPart.supersetGroup=_pGr;
          if(_pVecchio&&_pVecchio!==_pGr)_sGiorno.esercizi.forEach(function(x){if(x!==_ex&&x.supersetGroup===_pVecchio)x.supersetGroup='';});
          _ex.serie=_sSerie;_ex.rep=_sRep;_ex.repMode=_sRepMode;_ex.recupero=_sRec;_ex.presa=_sPresa;_ex.note=_sNota;_ex.obiettivo=_sOb;_ex.corpoLibero=_sCl;
          _ex.contrPeak=_sCp;_ex.contrPeakSec=_sCpSec;_ex.contrPeakConfig=_sCpConf;
          _ex.warmupEnabled=_sWu;_ex.warmupCount=_sWuCount;_ex.warmupRep=_sWuRep;_ex.warmupRecupero=_sWuRec;_ex.warmupPreRest=_sWuPre;
          _ex.dropset=_sDs;_ex.dropsetConfig=_sDsConf;
          delete _ex.warmup;delete _ex.warmupConfig;
        }
        salvaSicuro();
      }
    }
    quickSaveSession();
    // Pulizia modale
    var _sPlanWrap=document.getElementById('es-save-plan-wrap');if(_sPlanWrap)_sPlanWrap.style.display='none';
    var _sSessEiEl2=document.getElementById('es-sess-ei');if(_sSessEiEl2)_sSessEiEl2.value='';
    _submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}
    closeMo();
    renderSessionPage();
    ping('Esercizio salvato');
    return;
  }
  // ── MODALITÀ NORMALE (scheda) ──
  const nEl=document.getElementById('es-nome');
  const nome=(nEl&&nEl.value.trim())||'';
  if(!nome){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Inserisci il nome dell’esercizio','err');}
  const gidEl=document.getElementById('es-giorno-id');
  const gId=(gidEl&&gidEl.value)||'';
  const g=giornoById(gId);if(!g)return ping('Giorno non trovato: chiudi e riapri il foglio','err');
  const idEl=document.getElementById('es-id');
  const id=(idEl&&idEl.value)||uid();
  const sEl=document.getElementById('es-serie');
  const rEl=document.getElementById('es-rep');
  const noEl=document.getElementById('es-note');
  const recEl2=document.getElementById('es-recupero');
  var _ssSaveEl=document.getElementById('es-superset');
  var _ssPartnerId=(_ssSaveEl&&_ssSaveEl.value)||'';
  var _ssGroup=_ssPartnerId?[id,_ssPartnerId].sort().join('_ss_'):'';
  const recVal=+(recEl2&&recEl2.value)||0;
  var _obEl=document.getElementById('es-obiettivo');
  var _obVal=_numVal(_obEl&&_obEl.value)||0;
  var _cpSave=document.getElementById('es-contr-peak');
  var _repModeEl2=document.getElementById('es-rep-mode');
  var _repModeVal=(_repModeEl2&&_repModeEl2.value)||'uniform';
  var _repFinal=(rEl&&rEl.value)||'8-10';
  if(_repModeVal==='per_serie'){
    var _perW=document.getElementById('es-rep-per-serie-wrap');
    if(_perW){var _arr=[];_perW.querySelectorAll('input[data-si]').forEach(function(i){_arr.push(i.value.trim()||'8');});if(_arr.length)_repFinal=_arr.join(',');}
  }
  var _contrPeakConfig=[];
  var _contrPerDiv=document.getElementById('es-contr-per-serie');
  if(_cpSave&&_cpSave.checked&&_contrPerDiv){
    _contrPerDiv.querySelectorAll('.per-serie-row').forEach(function(row){
      var cb=row.querySelector('input[type=checkbox]');
      var inp=row.querySelector('input[type=number]');
      _contrPeakConfig.push({enabled:cb?cb.checked:true,secs:inp?+inp.value||2:2});
    });
    if(!_contrPeakConfig.length){
      var _nSdef=parseInt((sEl||{}).value)||4;
      for(var _di=0;_di<_nSdef;_di++)_contrPeakConfig.push({enabled:true,secs:2});
    }
  }
  var _presaSaveEl=document.getElementById('es-presa');
  var _presaVal=(_presaSaveEl&&_presaSaveEl.value.trim())||'';
  var _wuSaveEl=document.getElementById('es-warmup');
  var _wuOnSave=!!(_wuSaveEl&&_wuSaveEl.checked);
  var _wuCountEl=document.getElementById('es-warmup-count');
  var _wuRepEl=document.getElementById('es-warmup-rep');
  var _wuRecEl=document.getElementById('es-warmup-recupero');
  var _wuPreEl=document.getElementById('es-warmup-pre-rest');
  var _dsSaveEl=document.getElementById('es-dropset');
  var _dsOn=!!(_dsSaveEl&&_dsSaveEl.checked);
  var _dropsetConfig=[];
  var _dsConfigDiv=document.getElementById('es-dropset-config');
  if(_dsOn&&_dsConfigDiv){
    _dsConfigDiv.querySelectorAll('.per-serie-row').forEach(function(row){
      var cb=row.querySelector('input[type=checkbox]');
      var sel=row.querySelector('select');
      _dropsetConfig.push({enabled:cb?cb.checked:true,count:sel?+sel.value||2:2});
    });
    if(!_dropsetConfig.length){
      var _nSds=parseInt((sEl||{}).value)||4;
      for(var _dj=0;_dj<_nSds;_dj++)_dropsetConfig.push({enabled:true,count:2});
    }
  }
  const obj={id:id,nome:nome,presa:_presaVal,serie:+(sEl&&sEl.value)||4,rep:_repFinal,repMode:_repModeVal,corpoLibero:_esCorpo(),
    note:(noEl&&noEl.value.trim())||'',recupero:recVal,supersetGroup:_ssGroup,obiettivo:_obVal,
    contrPeak:!!(_cpSave&&_cpSave.checked),contrPeakConfig:_contrPeakConfig,
    contrPeakSec:(function(){var _f=_contrPeakConfig.find(function(c){return c.enabled;})||_contrPeakConfig[0];return (_f&&_f.secs)||2;})(),
    dropset:_dsOn,dropsetConfig:_dropsetConfig,
    warmupEnabled:_wuOnSave,warmupCount:+((_wuCountEl&&_wuCountEl.value)||2),
    warmupRep:(_wuRepEl&&_wuRepEl.value.trim())||'10',
    warmupRecupero:+((_wuRecEl&&_wuRecEl.value)||45),
    warmupPreRest:+((_wuPreEl&&_wuPreEl.value)||90)};
  const idx=g.esercizi.findIndex(function(e){return e.id===id;});
  if(_presaVal){
    if(!S.presaDb)S.presaDb=[];
    var _pNorm=_presaVal.toLowerCase();
    if(!S.presaDb.some(function(p){return p.toLowerCase()===_pNorm;}))S.presaDb.push(_presaVal);
  }
  var _oldEsNome=idx>=0?(g.esercizi[idx].nome||''):'';
  var _oldPresa=idx>=0?(g.esercizi[idx].presa||''):'';
  var _oldKey=esKey(_oldEsNome,_oldPresa);
  var _newKey=esKey(nome,_presaVal);
  // Allenamenti di QUESTO esercizio: stesso codice (o, per i dati vecchi senza codice, stesso nome e presa).
  // Mai quelli di un altro esercizio con lo stesso nome (es. in un altro programma).
  function _suoi(e){return e.esercizioId?e.esercizioId===id:esKey(e.nome,e.presa||'')===_oldKey;}
  function _contaSuoi(){var n=0;S.sessioni.forEach(function(sess){(sess.esercizi||[]).forEach(function(e){if(!e.tipo&&_suoi(e))n++;});});return n;}
  // Correzione: gli allenamenti passati prendono il nome e la presa nuovi
  function _doMerge(){
    var _mergedCount=0;
    S.sessioni.forEach(function(sess){
      if(sess.esercizi)sess.esercizi.forEach(function(e){
        if(!e.tipo&&_suoi(e)){e.nome=nome;e.presa=_presaVal;e.esercizioId=id;_mergedCount++;}
      });
    });
    const _dbIdx=S.esDb?S.esDb.findIndex(function(n){return n.toLowerCase()===_oldEsNome.trim().toLowerCase();}):-1;
    if(_dbIdx>=0)S.esDb[_dbIdx]=nome;
    else if(!S.esDb.some(function(n){return n.toLowerCase()===nome.trim().toLowerCase();}))S.esDb.push(nome.trim());
    if(_mergedCount>0)ping('Storico aggiornato: '+_mergedCount+(_mergedCount===1?' voce':' voci'));
  }
  function _finalizeSave(){
    // posizione cercata ora: l'unione puo' aver tolto un esercizio piu' in alto nello stesso giorno
    var i=g.esercizi.findIndex(function(e){return e.id===obj.id||e.id===id;});
    if(i>=0)g.esercizi[i]=obj;else g.esercizi.push(obj);
    g.esercizi.forEach(function(x){
      if(x===obj)return;
      if(x.id===_ssPartnerId){x.supersetGroup=_ssGroup;}
      else if(!_ssPartnerId&&x.supersetGroup&&x.supersetGroup===obj.supersetGroup){x.supersetGroup='';}
    });
    // superset rimasto con un solo esercizio (il compagno e' stato unito o tolto): non e' piu' un superset
    g.esercizi.forEach(function(x){if(x.supersetGroup&&!g.esercizi.some(function(y){return y!==x&&y.supersetGroup===x.supersetGroup;}))x.supersetGroup='';});
    if(!S.esDb)S.esDb=[];
    var _nNorm=nome.trim().toLowerCase();
    if(!S.esDb.some(function(n){return n.toLowerCase()===_nNorm;}))S.esDb.push(nome.trim());
    if(!salvaSicuro())return;
    closeMo();renderAll();ping('Esercizio salvato');
  }
  if(idx>=0&&_oldKey!==_newKey){
    var _conflictId=null;
    S.programmi.forEach(function(p){p.scheda.forEach(function(gg){gg.esercizi.forEach(function(x){
      if(x.id!==id&&!x.tipo&&esKey(x.nome,x.presa||'')===_newKey)_conflictId=x.id;   // solo esercizi con i pesi (non cardio o circuiti)
    });});});
    if(_conflictId){
      confirmDel('Unire gli esercizi?','\u201C'+esLabel(nome,_presaVal)+'\u201D esiste gi\u00e0. Vuoi unire anche i loro allenamenti?',function(){
        _doMerge();
        S.sessioni.forEach(function(sess){
          if(sess.esercizi)sess.esercizi.forEach(function(e){
            if(e.esercizioId===_conflictId){e.nome=nome;e.presa=_presaVal;e.esercizioId=id;}
          });
        });
        if(S.pr&&S.pr[_conflictId]){var a=S.pr[_conflictId],b=S.pr[id];if(!b||+a.peso>+b.peso)S.pr[id]=a;delete S.pr[_conflictId];}
        // nello stesso giorno il doppione sparisce (resta quello modificato); negli altri giorni resta, ora con lo stesso codice
        S.programmi.forEach(function(p){p.scheda.forEach(function(gg){
          if(gg===g)gg.esercizi=gg.esercizi.filter(function(x){return x.id!==_conflictId;});
          else gg.esercizi.forEach(function(x){if(x.id===_conflictId)x.id=id;});
        });});
        ping('Esercizi uniti');
        _finalizeSave();
      },'Unisci');
      return;
    }
    var _n=_contaSuoi();
    if(_n>0){
      // nome o presa cambiati: correzione (lo storico segue) o esercizio diverso da ora in poi (lo storico resta com'era)?
      askChoice('Anche gli allenamenti passati?','\u201C'+esLabel(_oldEsNome,_oldPresa)+'\u201D diventa \u201C'+esLabel(nome,_presaVal)+'\u201D. '+
        (_n===1?'L\u2019allenamento gi\u00e0 fatto cambia':'Gli '+_n+' allenamenti gi\u00e0 fatti cambiano')+' nome anche loro?',[
        {label:'S\u00ec, correggi anche quelli',kind:'',fn:function(){_doMerge();_finalizeSave();}},
        {label:'No, \u00e8 un esercizio nuovo',kind:'',fn:function(){obj.id=uid();_finalizeSave();}},
        {label:'Annulla',kind:'cancel',fn:function(){openMo('mo-esercizio');}}]);
      return;
    }
    _doMerge();
  }
  _finalizeSave();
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
// ══════════════════════════════════════════
// RENDER ALL
// ══════════════════════════════════════════

// ══════════════════════════════════════════
// MULTI-PROGRAMMA CRUD
// ══════════════════════════════════════════
function renderProgBar(){
  var wrap=document.getElementById('prog-bar-wrap');if(!wrap)return;
  var p=S.programmi.find(p=>p.id===S.programmaAttivoId);
  // un solo programma, ancora vuoto (prima apertura): la riga non serve (un programma nuovo si crea con il +)
  if(!p||(S.programmi.length===1&&!(p.scheda||[]).length)){wrap.innerHTML='';return;}
  wrap.innerHTML='<div class="list"><div class="row" role="button" tabindex="0" data-a="open-programmi">'+
    '<span class="row-main"><span class="row-t">Programma</span></span>'+
    '<span class="row-val">'+esc(p.nome)+'</span><span class="row-chev">'+ic('chev')+'</span></div></div>';
}
function openProgrammi(){
  var list=document.getElementById('prog-list-mo');if(!list)return;
  list.innerHTML=S.programmi.map(function(p){
    var active=p.id===S.programmaAttivoId;
    var n=p.scheda?p.scheda.length:0;
    return '<div class="row prog-row" role="button" tabindex="0" data-a="switch-programma" data-id="'+esc(p.id)+'" aria-pressed="'+active+'">'+
      '<span class="row-check" aria-hidden="true">'+(active?ic('check'):'')+'</span>'+
      '<span class="row-main"><span class="row-t">'+esc(p.nome)+'</span><span class="row-s">'+n+(n===1?' giorno':' giorni')+(active?', in uso':'')+'</span></span>'+
      '<button class="icon-btn" data-a="edit-programma" data-id="'+esc(p.id)+'" aria-label="Modifica '+esc(p.nome)+'">'+ic('pencil')+'</button>'+
    '</div>';
  }).join('');
  openMo('mo-programmi');
}
function switchProgramma(id){
  if(id===S.programmaAttivoId){closeMo();return;}
  S.programmaAttivoId=id;S.scheda=getScheda();
  if(!salvaSicuro())return;
  closeMo();renderAll();ping('Programma in uso: '+(S.programmi.find(function(p){return p.id===id;})||{}).nome);
}
// aiFonti: aperto da Progressi ("Cambia"): niente tastiera, si va alla scelta di record e grafici
function openEditProgramma(id,aiFonti){
  var p=id?S.programmi.find(function(p){return p.id===id;}):{};
  if(id&&!p)return;
  var t=document.getElementById('new-prog-title');if(t)t.textContent=id?'Modifica programma':'Nuovo programma';
  var n=document.getElementById('new-prog-nome');if(n)n.value=(p&&p.nome)||'';
  var iEl=document.getElementById('new-prog-id');if(iEl)iEl.value=id||'';
  var del=document.getElementById('del-prog-btn');if(del)del.style.display=id&&S.programmi.length>1?'':'none';
  // record e grafici: solo se ci sono altri programmi da cui prenderli
  var altri=S.programmi.filter(function(x){return x.id!==id;});
  document.getElementById('np-fonti').hidden=!altri.length;
  var st=p&&(p.storico==='condiviso'||p.storico==='scelti')?p.storico:'proprio';
  document.getElementById('new-prog-fonti').value=st==='scelti'?_progScelti(p).join(','):'';
  if(st==='scelti'&&!document.getElementById('new-prog-fonti').value)st='proprio';
  _npFonte(st);
  openMo('mo-new-prog');_moSegna('mo-new-prog');
  if(aiFonti){var f=document.getElementById('np-fonti');setTimeout(function(){if(f&&!f.hidden&&f.scrollIntoView)f.scrollIntoView({block:'start',behavior:'smooth'});},320);}
  else setTimeout(function(){var el=document.getElementById('new-prog-nome');if(el)el.focus();},80);
}
// "Solo da questo programma" / "Da tutti i programmi" / "Da programmi scelti" (con l'elenco degli altri programmi)
function _npFonte(f){
  document.getElementById('new-prog-storico').value=f;
  document.querySelectorAll('#np-fonti .np-opt').forEach(function(b){var y=b.dataset.f===f;b.classList.toggle('on',y);b.setAttribute('aria-checked',y?'true':'false');});
  var box=document.getElementById('np-scelti');box.hidden=f!=='scelti';
  if(f==='scelti')_npLista();
}
function _npSel(){var v=document.getElementById('new-prog-fonti').value;return v?v.split(','):[];}
function _npLista(){
  var id=document.getElementById('new-prog-id').value,sel=_npSel(),nome=document.getElementById('new-prog-nome').value.trim();
  var altri=S.programmi.filter(function(x){return x.id!==id;});
  var riga=function(pid,t,on,fisso){
    return '<button class="cell bv-opt np-p'+(on?' on':'')+'" type="button" role="checkbox" aria-checked="'+(on?'true':'false')+'"'+
      (fisso?' aria-disabled="true" disabled':' onclick="_npScegli(\''+jsArg(pid)+'\')"')+'><span class="cell-t">'+esc(t)+'</span>'+
      '<span class="bv-ck" aria-hidden="true">'+ic('check')+'</span></button>';
  };
  document.getElementById('np-lista').innerHTML=riga('',(nome||'Questo programma')+' (questo)',true,true)+
    altri.map(function(x){return riga(x.id,x.nome||'Programma',sel.indexOf(x.id)>=0,false);}).join('');
  var tutti=altri.length&&altri.every(function(x){return sel.indexOf(x.id)>=0;});
  document.getElementById('np-tutti').textContent=tutti?'Deseleziona tutti':'Seleziona tutti';
}
function _npScegli(pid){
  var sel=_npSel(),i=sel.indexOf(pid);
  if(i>=0)sel.splice(i,1);else sel.push(pid);
  document.getElementById('new-prog-fonti').value=sel.join(',');_npLista();
}
function _npTutti(){
  var id=document.getElementById('new-prog-id').value,altri=S.programmi.filter(function(x){return x.id!==id;}).map(function(x){return x.id;});
  var tutti=altri.every(function(x){return _npSel().indexOf(x)>=0;});
  document.getElementById('new-prog-fonti').value=tutti?'':altri.join(',');_npLista();
}
function saveProgramma(){
  var _sbtn=document.querySelector('[data-a="save-programma"]');
  if(!_lockSubmit(_sbtn))return;
  var nEl=document.getElementById('new-prog-nome');
  var nome=(nEl&&nEl.value.trim())||'';
  if(!nome){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Inserisci il nome del programma','err');}
  var iEl=document.getElementById('new-prog-id');
  var id=(iEl&&iEl.value)||uid();
  var existing=S.programmi.find(p=>p.id===id);
  // record e grafici: "scelti" senza nessun altro programma = solo questo
  var _st=document.getElementById('new-prog-storico').value,_fo=_npSel().filter(function(x){return x!==id&&S.programmi.some(function(p){return p.id===x;});});
  if(_st!=='condiviso'&&_st!=='scelti')_st='proprio';
  if(_st==='scelti'&&!_fo.length)_st='proprio';
  var _fonti=function(p){p.storico=_st;if(_st==='scelti')p.fonti=_fo;else delete p.fonti;};
  if(existing){
    // nome uguale a un altro programma: no (come per i programmi nuovi)
    var _dn0=nome.trim().toLowerCase();
    if(S.programmi.some(function(p){return p.id!==id&&(p.nome||'').trim().toLowerCase()===_dn0;})){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Esiste già un programma con questo nome','err');}
    existing.nome=nome;if(!document.getElementById('np-fonti').hidden)_fonti(existing);
  }else{// A03: blocca nomi duplicati
    var _dn=nome.trim().toLowerCase();
    var _dup=S.programmi.find(function(p){return p.id!==id&&p.nome.trim().toLowerCase()===_dn;});
    if(_dup){_submitLock=false;if(_sbtn){_sbtn.disabled=false;_sbtn.textContent=_sbtn._origTxt||'Salva';}return ping('Esiste già un programma con questo nome','err');}
    // Nuovo programma: da dove prendere "Ultima volta", record e grafici si sceglie nel foglio (np-fonti)
    var np={id:id,nome:nome,scheda:[]};_fonti(np);
    S.programmi.push(np);
    S.programmaAttivoId=id;S.scheda=getScheda(); // si passa subito al programma appena creato
    if(!salvaSicuro())return;
    closeMo();renderAll();ping('Programma creato');
    return;
  }
  if(!salvaSicuro())return;
  closeMo();renderAll();ping('Programma salvato');
}
function delProgramma(){
  var iEl=document.getElementById('new-prog-id');
  var id=(iEl&&iEl.value)||'';
  if(!id||S.programmi.length<=1)return ping('Non puoi eliminare l’unico programma','err');
  var _pi=S.programmi.findIndex(function(p){return p.id===id;});if(_pi<0)return;
  var _prog=S.programmi[_pi],_nomeP=_prog.nome||'Programma',_nG=(_prog.scheda||[]).length;
  confirmDel('Eliminare \u201C'+_nomeP+'\u201D?',
    (_nG?(_nG===1?'Il suo giorno sparisce':'I suoi '+_nG+' giorni spariscono')+' dalla scheda. ':'')+'Gli allenamenti gi\u00e0 fatti restano nello Storico.',
    function(){
      var _i=S.programmi.findIndex(function(p){return p.id===id;});if(_i<0||S.programmi.length<=1)return;
      var _bak=JSON.parse(JSON.stringify(S.programmi[_i])),_attivo=S.programmaAttivoId;
      S.programmi.splice(_i,1);
      if(S.programmaAttivoId===id)S.programmaAttivoId=S.programmi[0].id;
      S.scheda=getScheda();if(!salvaSicuro())return;closeMo();renderAll();
      showUndo('\u201C'+_nomeP+'\u201D eliminato',function(){
        if(S.programmi.some(function(p){return p.id===_bak.id;}))return;
        S.programmi.splice(Math.min(_i,S.programmi.length),0,_bak);
        if(_attivo===_bak.id)S.programmaAttivoId=_bak.id;
        S.scheda=getScheda();if(salvaSicuro())renderAll();
      });
    },'Elimina');
}
// ══════════════════════════════════════════
// RIORDINO GIORNI ED ESERCIZI NELLA SCHEDA
// Dal simbolo ≡ si trascina subito; altrove si tiene premuto e poi si trascina.
// Giorno: si sposta tra gli altri giorni (che intanto si chiudono, per spostarlo piu' facilmente).
// Esercizio: si sposta dentro il suo giorno.
// Apre o chiude un giorno della scheda (resta cosi' anche alla riapertura dell'app)
function toggleGiorno(id){
  if(!S.settings)S.settings={};
  var c=S.settings.giorniChiusi||(S.settings.giorniChiusi={});
  if(c[id])delete c[id];else c[id]=1;
  save();
  var sec=[...document.querySelectorAll('#scheda-list .day')].find(function(d){return d.dataset.id===id;});
  if(!sec)return;
  sec.classList.toggle('chiuso',!!c[id]);
  sec.classList.toggle('apre',!c[id]);
  var b=sec.querySelector('.day-tg');if(b)b.setAttribute('aria-expanded',String(!c[id]));
}
// ══════════════════════════════════════════
var _sd=null,_sdBlockClick=0;
function _initSchedaDrag(){
  var list=document.getElementById('scheda-list');
  if(!list||list._sdInit)return;
  list._sdInit=true;
  list.addEventListener('touchstart',function(e){
    if(e.touches.length>1)return;
    var row=e.target.closest('.ex-row'),day=false;
    if(!row&&!e.target.closest('[data-a="open-giorno"]')&&e.target.closest('.day-h')){row=e.target.closest('.day');day=true;}
    if(!row)return;
    var t=e.touches[0],subito=!!e.target.closest('.grip');
    _sd={row:row,day:day,x:t.clientX,y:t.clientY,lastY:t.clientY,on:false,ghost:null,target:null,before:false,
      timer:subito?0:setTimeout(function(){_sdStart();},450)};
    if(subito)_sdStart();   // dal simbolo ≡: si parte subito, senza tenere premuto
  },{passive:true});
  list.addEventListener('touchmove',function(e){
    if(!_sd)return;
    var t=e.touches[0];
    if(!_sd.on){
      if(Math.abs(t.clientX-_sd.x)>8||Math.abs(t.clientY-_sd.y)>8){clearTimeout(_sd.timer);_sd=null;}
      return;
    }
    e.preventDefault();
    _sd.lastY=t.clientY;
    _sdMove(t.clientY);
  },{passive:false});
  var end=function(cancel){
    if(!_sd)return;
    clearTimeout(_sd.timer);
    if(_sd.on){_sdBlockClick=Date.now()+700;_sdEnd(cancel);}
    _sd=null;
  };
  list.addEventListener('touchend',function(){end(false);},{passive:true});
  list.addEventListener('touchcancel',function(){end(true);},{passive:true});
}
function _sdStart(){
  if(!_sd)return;
  _sd.on=true;
  if(navigator.vibrate)navigator.vibrate(30);
  // giorno: si trascina solo la sua intestazione (il giorno intero puo' essere piu' alto dello schermo)
  var src=_sd.day?_sd.row.querySelector('.day-h'):_sd.row;
  var r=src.getBoundingClientRect();
  var gh=src.cloneNode(true);
  gh.removeAttribute('data-a');gh.className=_sd.day?'day-h sd-ghost sd-day':'row ex-row sd-ghost';
  gh.style.cssText='position:fixed;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;z-index:9999;pointer-events:none;';
  document.body.appendChild(gh);
  _sd.ghost=gh;_sd.offY=_sd.y-r.top;
  _sd.row.classList.add('sd-src');
  _sd.list=_sd.row.parentNode;
  _sd.sel=_sd.day?'.day':'.ex-row';
  // spostando un giorno, tutti i giorni si chiudono: righe corte, piu' facili da spostare
  if(_sd.day){
    _sd.list.classList.add('sd-compact');_sd.list.querySelectorAll('.day.apre').forEach(function(d){d.classList.remove('apre');});
    // l'elenco si accorcia: si scorre per tenere il giorno sotto il dito; se la pagina non basta,
    // l'intestazione trascinata si sposta dove e' finito il giorno e da li' segue il dito
    var nr=src.getBoundingClientRect();
    if(Math.abs(nr.top-r.top)>1){window.scrollBy(0,nr.top-r.top);nr=src.getBoundingClientRect();}
    gh.style.top=nr.top+'px';_sd.offY=_sd.y-nr.top;
  }
  _sd.gh=r.height;
  _sdTick();
}
function _sdMove(y){
  if(!_sd||!_sd.ghost)return;
  _sd.ghost.style.top=(y-_sd.offY)+'px';
  y=y-_sd.offY+_sd.gh/2;   // conta la posizione della riga trascinata (il suo centro), non solo quella del dito
  var rows=_sd.list.querySelectorAll(_sd.sel);
  var tgt=null,before=false;
  rows.forEach(function(rw){
    rw.classList.remove('sd-above','sd-below');
    var rr=rw.getBoundingClientRect();
    // tra un giorno e l'altro c'e' spazio: conta come parte del giorno sopra
    var bottom=rr.bottom+(_sd.day?parseFloat(getComputedStyle(rw).marginBottom)||0:0);
    if(y>=rr.top&&y<bottom&&rw!==_sd.row){tgt=rw;before=y<rr.top+rr.height/2;}
  });
  _sd.target=tgt;_sd.before=before;
  if(tgt)tgt.classList.add(before?'sd-above':'sd-below');
}
// scorrimento automatico vicino ai bordi dello schermo
function _sdTick(){
  if(!_sd||!_sd.on)return;
  var y=_sd.lastY,h=window.innerHeight,edge=80,dy=0;
  if(y<edge)dy=-Math.ceil((edge-y)/8);
  else if(y>h-edge-60)dy=Math.ceil((y-(h-edge-60))/8);
  if(dy){window.scrollBy(0,dy);_sdMove(y);}
  requestAnimationFrame(_sdTick);
}
function _sdEnd(cancel){
  var st=_sd;
  if(st.ghost&&st.ghost.parentNode)st.ghost.parentNode.removeChild(st.ghost);
  st.row.classList.remove('sd-src');
  st.list.querySelectorAll(st.sel).forEach(function(rw){rw.classList.remove('sd-above','sd-below');});
  st.list.classList.remove('sd-compact');
  if(cancel||!st.target)return;
  if(st.day){
    var sch=getScheda();
    var fromD=sch.findIndex(function(g){return g.id===st.row.dataset.id;});
    var toD=sch.findIndex(function(g){return g.id===st.target.dataset.id;});
    if(fromD<0||toD<0)return;
    var gg=sch.splice(fromD,1)[0];
    if(fromD<toD)toD--;
    if(!st.before)toD++;
    sch.splice(toD,0,gg);
    if(toD!==fromD){salvaSicuro();renderScheda();}
    return;
  }
  var g=giornoById(st.row.dataset.gid);if(!g||!g.esercizi)return;
  var from=g.esercizi.findIndex(function(e){return e.id===st.row.dataset.id;});
  var to=g.esercizi.findIndex(function(e){return e.id===st.target.dataset.id;});
  if(from<0||to<0)return;
  var item=g.esercizi.splice(from,1)[0];
  if(from<to)to--;           // l'indice si sposta dopo la rimozione
  if(!st.before)to++;        // rilasciato sotto la riga di destinazione
  g.esercizi.splice(to,0,item);
  if(to!==from){salvaSicuro();renderScheda();}
  else renderScheda();
}
// ── Sezione Avanzata toggle ──
function toggleEsAdv(){
  var sec=document.getElementById('es-adv-section');
  var arrow=document.getElementById('es-adv-arrow');
  var btn=document.getElementById('es-adv-toggle');
  if(!sec)return;
  var open=sec.style.display==='none'||sec.style.display==='';
  sec.style.display=open?'block':'none';
  if(arrow)arrow.textContent=open?'▲':'▼';
  if(btn)btn.classList.toggle('on',open);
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
    return '<div class="esdb-opt" onmousedown="pickPresa(\''+jsArg(p)+'\')">'+esc(p)+'</div>';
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
  var isUniform=toggle.checked;
  var modeEl=document.getElementById('es-rep-mode');
  var unifWrap=document.getElementById('es-rep-uniform-wrap');
  var perWrap=document.getElementById('es-rep-per-serie-wrap');
  if(modeEl)modeEl.value=isUniform?'uniform':'per_serie';
  if(unifWrap)unifWrap.style.display=isUniform?'':'none';
  if(perWrap){perWrap.style.display=isUniform?'none':'flex';}
  if(!isUniform)renderRepInputs();
}
function renderRepInputs(){
  var wrap=document.getElementById('es-rep-per-serie-wrap');
  var modeEl=document.getElementById('es-rep-mode');
  if(!wrap||!modeEl||modeEl.value!=='per_serie')return;
  var serie=parseInt((document.getElementById('es-serie')||{}).value)||3;
  var existing={};
  wrap.querySelectorAll('input[data-si]').forEach(function(inp){existing[inp.dataset.si]=inp.value;});
  var unifVal=(document.getElementById('es-rep')&&document.getElementById('es-rep').value)||'';
  wrap.innerHTML='';
  for(var i=0;i<serie;i++){
    var row=document.createElement('div');
    row.style.cssText='display:flex;align-items:center;gap:8px';
    var lbl=document.createElement('span');
    lbl.textContent='Serie '+(i+1);
    lbl.style.cssText='font-size:.78rem;color:var(--mu2);width:56px;flex-shrink:0';
    var inp=document.createElement('input');
    inp.className='fi';inp.placeholder='8-10';inp.setAttribute('data-int','');
    inp.dataset.si=i;inp.style.flex='1';
    inp.value=existing[i]!==undefined?existing[i]:unifVal;
    row.appendChild(lbl);row.appendChild(inp);
    wrap.appendChild(row);
  }
}
function toggleWarmupUI(cb){
  var on=cb&&cb.checked;
  var cfg=document.getElementById('es-warmup-config');
  if(cfg)cfg.style.display=on?'flex':'none';
}
function toggleDropsetUI(cb){
  var on=cb&&cb.checked;
  var cfg=document.getElementById('es-dropset-config');
  if(cfg)cfg.style.display=on?'flex':'none';
  if(on)renderDropsetPerSerie();
}
function renderDropsetPerSerie(){
  var container=document.getElementById('es-dropset-config');
  if(!container)return;
  var nSerie=parseInt((document.getElementById('es-serie')||{}).value)||3;
  var existing=[];
  container.querySelectorAll('.per-serie-row').forEach(function(row,i){
    var cb=row.querySelector('input[type=checkbox]');
    var sel=row.querySelector('select');
    existing[i]={enabled:cb?cb.checked:true,count:sel?+sel.value||2:2};
  });
  var html='';
  for(var i=0;i<nSerie;i++){
    var cfg=existing[i]||{enabled:true,count:2};
    html+='<div class="per-serie-row" data-si="'+i+'">';
    html+='<span class="per-serie-num">S'+(i+1)+'</span>';
    html+='<label class="per-serie-toggle">';
    html+='<input type="checkbox"'+(cfg.enabled?' checked':'')+'>'+
      '<span class="per-serie-track"></span><span class="per-serie-thumb"></span>';
    html+='</label>';
    html+='<select style="background:rgba(255,255,255,.06);border:1px solid var(--bd2);border-radius:9px;color:var(--tx);font-size:.82rem;padding:5px 8px;outline:none;">';
    for(var d=1;d<=5;d++) html+='<option value="'+d+'"'+(d===cfg.count?' selected':'')+'>'+d+' drop</option>';
    html+='</select>';
    html+='</div>';
  }
  container.innerHTML=html;
}
function togglePeakUI(cb){
  var on=cb&&cb.checked;
  var perDiv=document.getElementById('es-contr-per-serie');
  if(perDiv)perDiv.style.display=on?'flex':'none';
  if(on)renderContrPerSerie();
}
function renderContrPerSerie(){
  var container=document.getElementById('es-contr-per-serie');
  if(!container)return;
  var nSerie=parseInt((document.getElementById('es-serie')||{}).value)||3;
  var existing=[];
  container.querySelectorAll('.per-serie-row').forEach(function(row,i){
    var cb=row.querySelector('input[type=checkbox]');
    var inp=row.querySelector('input[type=number]');
    existing[i]={enabled:cb?cb.checked:true,secs:inp?+inp.value||2:2};
  });
  var html='';
  for(var i=0;i<nSerie;i++){
    var cfg=existing[i]||{enabled:true,secs:2};
    html+='<div class="per-serie-row" data-si="'+i+'">';
    html+='<span class="per-serie-num">S'+(i+1)+'</span>';
    html+='<label class="per-serie-toggle">';
    html+='<input type="checkbox"'+(cfg.enabled?' checked':'')+'>'+
      '<span class="per-serie-track"></span><span class="per-serie-thumb"></span>';
    html+='</label>';
    html+='<input type="number" min="1" max="30" step="1" value="'+esc(cfg.secs)+'" '+
      'class="ps-num" inputmode="numeric" aria-label="Secondi"/>';
    html+='<span style="font-size:.65rem;color:var(--mu2)">s</span>';
    html+='</div>';
  }
  container.innerHTML=html;
}
function onSerieChange(){
  var modeEl=document.getElementById('es-rep-mode');
  if(modeEl&&modeEl.value==='per_serie')renderRepInputs();
  var cpCb=document.getElementById('es-contr-peak');
  if(cpCb&&cpCb.checked)renderContrPerSerie();
  var dsCb=document.getElementById('es-dropset');
  if(dsCb&&dsCb.checked)renderDropsetPerSerie();
}
