// GymBoard — Scheda: giorni, cardio e circuiti nella scheda, programmi, riordino trascinando
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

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
          '<button class="icon-btn" data-a="open-giorno" data-id="'+esc(g.id)+'" aria-label="Modifica '+esc(g.nome)+'">'+ic('pencil')+'</button>'+
          '<span class="grip day-grip" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg></span></div>'+
        '<div class="list">'+
        // Inizia: prima riga del giorno, visibile anche a giorno chiuso
        (inizia?'<div class="row day-start" role="button" tabindex="0" data-a="start-session" data-id="'+esc(g.id)+'" aria-label="Inizia '+esc(g.nome)+'">'+
          '<span class="row-play" aria-hidden="true">'+ic('play')+'</span><span class="row-main"><span class="row-t">Inizia allenamento</span>'+
          (segna?'<span class="row-s">'+stato+'</span>':'')+'</span></div>':'');
      es.forEach(function(e,idx){
        // circuito, cardio e stretching: una riga ciascuno (si spostano come gli altri esercizi)
        if(e.tipo==='circuito'||isCardio(e)||isStretch(e)){html+=_rigaSpeciale(g,e);return;}
        var info=[esc(e.serie)+' \u00D7 '+esc(e.repMode==='per_serie'?String(e.rep).split(',').join(', '):e.rep)];
        info.push('recupero '+esc(fmtDur(+e.recupero||_recPred())));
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
// Riga di un circuito (con i suoi esercizi in breve), di un cardio (con durata e parametri) o di uno stretching (stretching.js)
function _rigaSpeciale(g,e){
  var grip='<span class="grip" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg></span>';
  if(isStretch(e))return _rigaStretch(g,e,grip);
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
// "Aggiungi esercizio": esercizio con i pesi, cardio, stretching o circuito
function aggiungiEs(gId){
  var g=giornoById(gId);if(!g)return;
  askChoice('Aggiungi a '+g.nome,'',[
    {label:'Esercizio',kind:'',fn:function(){openEsercizio(gId,'');}},
    {label:'Cardio',kind:'',fn:function(){openCardio(gId,'');}},
    {label:'Stretching',kind:'',fn:function(){openStretch(gId,'');}},
    {label:'Circuito',kind:'',fn:function(){openCircuito(gId,'');}},
    {label:'Annulla',kind:'cancel',fn:null}]);
}
function _trovaEs(gId,id){var g=giornoById(gId);return g&&id?(g.esercizi||[]).find(function(e){return e.id===id;})||null:null;}
// Toglie un cardio, uno stretching o un circuito dal giorno, con Annulla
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
  document.getElementById('cd-sess').value='';document.getElementById('cd-tieni-wrap').hidden=true;   // in allenamento: _flyAltro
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
  var gId=document.getElementById('cd-gid').value,id=document.getElementById('cd-id').value,g=giornoById(gId);
  var inSess=document.getElementById('cd-sess').value==='1'&&_sess;   // aggiunto durante l'allenamento
  if(!g&&!inSess)return;
  var nome=document.getElementById('cd-nome').value.trim();
  if(!nome){var n=document.getElementById('cd-nome');n.classList.add('err');n.focus();setTimeout(function(){n.classList.remove('err');},1600);return ping('Scrivi il nome','err');}
  var bad=_cdPar.find(function(p){return p.mio&&!p.nome;});
  if(bad)return ping('Scrivi il nome del parametro','err');
  var min=Math.round(+document.getElementById('cd-min').value||0);if(min<0||min>600)min=0;
  var obj={id:id||uid(),tipo:'cardio',nome:nome,minuti:min,
    parametri:_cdPar.slice(0,CARDIO_MAX).map(function(p){return {nome:p.nome,unita:p.unita,valore:p.valore};}),
    note:document.getElementById('cd-note').value.trim()};
  if(inSess)return _flySalva('cd',obj);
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
  document.getElementById('ci-giri').value=(c&&+c.giri)||'';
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
        '<input class="cell-fi num ci-v" type="text" data-num inputmode="numeric" pattern="[0-9]*" placeholder="'+(tempo?'40':'12')+'" value="'+esc(tempo?(x.sec||''):(x.rep||''))+'" aria-label="'+(tempo?'Secondi':'Ripetizioni')+'" maxlength="7"/>'+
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
  var v=r.querySelector('.ci-v');v.value='';v.placeholder=t?'40':'12';v.setAttribute('aria-label',t?'Secondi':'Ripetizioni');
}
function saveCircuito(){
  var gId=document.getElementById('ci-gid').value,id=document.getElementById('ci-id').value,g=giornoById(gId);if(!g)return;
  var vecchio=_trovaEs(gId,id),prima={};((vecchio&&vecchio.esercizi)||[]).forEach(function(x){prima[x.id]=x;});
  var giri=Math.round(+document.getElementById('ci-giri').value||0);
  if(!(giri>=1&&giri<=20)){var gi=document.getElementById('ci-giri');gi.classList.add('err');setTimeout(function(){gi.classList.remove('err');},1600);return ping(document.getElementById('ci-giri').value.trim()===''?'Scrivi quanti giri':'Giri: da 1 a 20','err');}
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
    else{if(!v||/^0+$/.test(v)){errore='Scrivi le ripetizioni di '+nome;return;}x.rep=v;delete x.sec;}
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
