// GymBoard — Progressi: grafici dei carichi, volume, frequenza, 1RM, calendario
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// RENDER PROGRESSI
// ══════════════════════════════════════════
let progChart=null;
let calMonth=new Date().getMonth();
let calYear=new Date().getFullYear();
function renderProgressi(){
  try{
    // collegamento alla pagina Peso corporeo, con l'ultima pesata
    var _pl=document.getElementById('prog-peso-link');
    if(_pl){
      var _ps=_pesoSorted(),_lt=_ps.length?_ps[_ps.length-1]:null;
      _pl.innerHTML='<div class="list peso-link"><div class="row has-ic" role="button" tabindex="0" data-pg="peso" aria-label="Peso corporeo: andamento, obiettivo, IMC e pesate">'+
        '<span class="row-ic" style="background:var(--ind-fill)">'+ic('scale')+'</span>'+
        '<span class="row-main"><span class="row-t">Peso corporeo</span><span class="row-s">Andamento, obiettivo e pesate</span></span>'+
        (_lt?'<span class="row-val">'+fmtKg1(_lt.kg)+' kg</span>':'')+'<span class="row-chev">'+ic('chev')+'</span></div></div>';
    }
    // nessun allenamento salvato: un solo messaggio al posto delle cinque sezioni vuote (resta il peso corporeo)
    var _pgP=document.getElementById('pg-progressi');if(_pgP)_pgP.classList.toggle('p-vuoto',!S.sessioni.length);
    _progFonteUI();
    var _sp=_sessProgressi();   // carichi, massimale e volume: dai programmi scelti nel programma in uso
    // Lista unica esercizi da sessioni + scheda, deduplicata per nome
    var _seenNm={};
    var _uniqueEs=[];
    _sp.forEach(function(sess){
      if(sess.esercizi)sess.esercizi.forEach(function(e){
        if(isCardio(e)||isStretch(e))return;   // cardio e stretching non hanno carichi
        var k=esKey(e.nome,e.presa||'');
        if(k&&!_seenNm[k]){_seenNm[k]=true;_uniqueEs.push({key:k,nome:esLabel(e.nome,e.presa||'')});}
      });
    });
    getScheda().forEach(function(g){
      esPiatti(g).forEach(function(e){
        if(isCardio(e)||isStretch(e))return;
        var k=esKey(e.nome,e.presa||'');
        if(k&&!_seenNm[k]){_seenNm[k]=true;_uniqueEs.push({key:k,nome:esLabel(e.nome,e.presa||'')});}
      });
    });
    _uniqueEs.sort(function(a,b){return a.nome.localeCompare(b.nome);});
    // esercizio mostrato all'apertura: quello allenato piu' di recente (non il primo in ordine alfabetico)
    var _recent=null;
    _perDataDesc(_sp).some(function(sess){
      return (sess.esercizi||[]).some(function(e){
        if((e.serie||[]).some(function(z){return z.completata&&+z.peso>0;})){_recent=esKey(e.nome,e.presa||'');return true;}
        return false;});
    });
    // nessun esercizio ancora (prima apertura): niente menu vuoti, solo un messaggio
    var _nessuno=!_uniqueEs.length;
    ['pnl-esercizi','pnl-1rm'].forEach(function(id){var p=document.getElementById(id);
      if(p)p.querySelectorAll(':scope > .fl, :scope > .vol-toggle, :scope > .p-hint').forEach(function(x){x.style.display=_nessuno?'none':'';});});
    var _pe=document.getElementById('prog-empty');
    if(_pe){_pe.querySelector('.et').textContent=_nessuno?'Ancora nessun esercizio':'Ancora nessun dato';
      _pe.querySelector('.es').textContent=_nessuno?'Aggiungi gli esercizi nella Scheda e fai il primo allenamento: qui vedrai come crescono i carichi.':
        'Segna come fatte alcune serie con il peso di questo esercizio e qui vedrai come cresce.';}
    if(_nessuno){var _rc=document.getElementById('rm-content');if(_rc)_rc.innerHTML='<div class="card"><div class="empty"><div class="et">Ancora nessun esercizio</div>'+
      '<div class="es">Aggiungi gli esercizi nella Scheda e fai il primo allenamento: qui vedrai il massimale stimato.</div></div></div>';}
    const sel=document.getElementById('prog-sel');
    if(sel){
      var _prevSel=sel.value;
      sel.innerHTML=_uniqueEs.map(function(e){return '<option value="'+esc(e.key)+'">'+esc(e.nome)+'</option>';}).join('');
      var _pick=(_prevSel&&_seenNm[_prevSel])?_prevSel:(_recent&&_seenNm[_recent]?_recent:(_uniqueEs[0]&&_uniqueEs[0].key));
      if(_pick){sel.value=_pick;buildChart(_pick);}
      else{var emp=document.getElementById('prog-empty');if(emp)emp.style.display='';
        // nessun esercizio (es. dopo un ripristino vuoto): via anche il grafico e i numeri di prima
        if(progChart){progChart.destroy();progChart=null;}   // prima: Chart.js rimette lo stile iniziale del grafico
        var _cv=document.getElementById('prog-chart'),_st=document.getElementById('prog-stats');if(_cv)_cv.style.display='none';if(_st)_st.innerHTML='';}
    }
    const rmSel=document.getElementById('rm-sel');
    if(rmSel){
      var _prevRm=rmSel.value;
      rmSel.innerHTML=_uniqueEs.map(function(e){return '<option value="'+esc(e.key)+'">'+esc(e.nome)+'</option>';}).join('');
      var _pickRm=(_prevRm&&_seenNm[_prevRm])?_prevRm:(_recent&&_seenNm[_recent]?_recent:(_uniqueEs[0]&&_uniqueEs[0].key));
      if(_pickRm){rmSel.value=_pickRm;render1RM(_pickRm);}
    }
    // charts rendered lazily on tab click
  }catch(err){console.error('renderProgressi error:',err);}
}
// Con piu' programmi: riga "Dati di ..." con "Cambia" (apre il foglio del programma in uso) in Carichi, Volume e 1RM
function _progFonteUI(){
  var p=_progAttivo(),piu=(S.programmi||[]).length>1&&!!p,t='';
  if(piu){
    var sc=p.storico==='scelti'?_progScelti(p):[];
    t=p.storico==='condiviso'?'Dati di tutti i programmi':
      'Dati di \u201C'+esc(p.nome||'Programma')+'\u201D'+(sc.length?(sc.length===1?' e di un altro programma':' e di altri '+sc.length+' programmi'):'');
  }
  document.querySelectorAll('#pg-progressi .p-fonte').forEach(function(el){
    el.hidden=!piu;
    el.innerHTML=piu?'<span>'+t+'</span><button class="link-tx" type="button" onclick="openEditProgramma(S.programmaAttivoId,true)">Cambia</button>':'';
  });
}
var _chartPeriod=0;
// Colori dei grafici presi dal tema attivo (scuro/chiaro)
function _ct(){
  var cs=getComputedStyle(document.documentElement);
  var g=function(n){return cs.getPropertyValue(n).trim();};
  return {acc:g('--or'),mu:g('--mu'),sep:g('--sep'),gn:g('--gn'),rd:g('--rd'),ind:g('--ind'),fill:g('--fill'),tx:g('--tx')};
}
function _axes(c,yFmt,xMax){
  return {x:{type:'category',ticks:{color:c.mu,font:{size:11*_ts},maxTicksLimit:xMax||5,maxRotation:0,callback:function(v){var l=this.getLabelForValue(v)||'';return /^\d{4}-\d{2}-\d{2}$/.test(l)?(+l.slice(8))+'/'+(+l.slice(5,7)):/^\d{4}-\d{2}$/.test(l)?['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][+l.slice(5,7)-1]:l;}},grid:{display:false},border:{display:false}},
          y:{ticks:{color:c.mu,font:{size:11*_ts},maxTicksLimit:5,callback:yFmt},grid:{color:c.sep},border:{display:false}}};
}
function setChartPeriod(days,btn){
  _chartPeriod=days;
  document.querySelectorAll('#pnl-esercizi .vol-btn').forEach(function(b){b.classList.remove('on');});
  if(btn)btn.classList.add('on');
  var sel=document.getElementById('prog-sel');
  if(sel&&sel.value)buildChart(sel.value);
}
// Tutte le serie di un esercizio in un allenamento (lo stesso esercizio puo' comparire piu' volte: si contano tutte)
function _serieDi(sess,esId){
  var o=[];(sess.esercizi||[]).forEach(function(e){if(!e.tipo&&(esKey(e.nome,e.presa||'')===esId||(e.esercizioId&&e.esercizioId===esId)))o=o.concat(e.serie||[]);});
  return o;
}
function buildChart(esId){
  try{
    const _cutoffC=(typeof _chartPeriod!=='undefined'&&_chartPeriod>0)?ymd(new Date(Date.now()-_chartPeriod*864e5)):null;
    const data=[];var _nAll=0;   // allenamenti con l'esercizio (due nello stesso giorno = un punto, ma due allenamenti)
    _sessProgressi().filter(function(s){return s.data&&(!_cutoffC||s.data>=_cutoffC);}).sort(function(a,b){return a.data.localeCompare(b.data);}).forEach(function(sess){
      if(!sess.esercizi)return;
      const ser=_serieDi(sess,esId);
      if(ser.length){
        const pesi=ser.filter(function(s){return s.completata&&!s.warmup&&s.peso>0;}).map(function(s){return +s.peso;});
        if(pesi.length){
          _nAll++;
          // due allenamenti nello stesso giorno: un solo punto (il piu' alto), non due punti sulla stessa data
          var _ul=data[data.length-1],_mx=Math.max(...pesi);
          if(_ul&&_ul.x===sess.data)_ul.y=Math.max(_ul.y,_mx);else data.push({x:sess.data,y:_mx});
        }
      }
    });
    // Cerca obiettivo per questo esercizio
    var _obTarget=0;
    getScheda().forEach(function(g){esPiatti(g).forEach(function(e){
      if(esKey(e.nome,e.presa||'')===esId&&e.obiettivo>0)_obTarget=e.obiettivo;
    });});
    const empty=document.getElementById('prog-empty'),canvas=document.getElementById('prog-chart'),stats=document.getElementById('prog-stats');
    if(!data.length){if(empty)empty.style.display='';if(canvas)canvas.style.display='none';if(stats)stats.innerHTML='';return;}
    if(empty)empty.style.display='none';if(canvas)canvas.style.display='';
    if(progChart)progChart.destroy();
    var _c=_ct();
    progChart=new Chart(canvas,{
      type:'line',data:{datasets:[{data:data,borderColor:_c.acc,backgroundColor:'transparent',borderWidth:2.5,pointBackgroundColor:_c.acc,pointRadius:data.length>24?0:3,pointHoverRadius:6,tension:.3,fill:false}].concat(_obTarget>0?[{data:data.map(function(d){return{x:d.x,y:_obTarget};}),borderColor:_c.gn,borderWidth:1.5,borderDash:[5,4],pointRadius:0,fill:false,tension:0,label:'Obiettivo'}]:[])},
      options:{responsive:true,maintainAspectRatio:false,
        plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){return (c.dataset.label?c.dataset.label+' ':'')+fmtKg(c.parsed.y)+' kg';}}}},
        scales:_axes(_c,function(v){return fmtKg(v);})
      }
    });
    const max=Math.max(...data.map(d=>d.y));
    // 1RM estimate
    let rmEst='';
    try{
      const sess=_perDataDesc(_sessProgressi()).find(s=>_serieDi(s,esId).some(z=>z.completata&&!z.warmup&&z.peso>0));
      if(sess){const ser=_serieDi(sess,esId);{let best=0;ser.filter(s=>s.completata&&!s.warmup&&s.peso>0&&s.rep).forEach(s=>{const rm=rmStima(s.peso,s.rep);if(rm>best)best=rm;});if(best>0)rmEst='<div class="stat"><div class="stat-v">'+fmtKg(best.toFixed(1))+'<span class="stat-u"> kg</span></div><div class="stat-l">Massimale stimato</div></div>';}}
    }catch(e){}
    var _first=data[0].y,_lastV=data[data.length-1].y,_delta=+(_lastV-_first).toFixed(2);
    if(stats)stats.innerHTML='<div class="stats">'+
      '<div class="stat"><div class="stat-v">'+fmtKg(max)+'<span class="stat-u"> kg</span></div><div class="stat-l">Peso massimo</div></div>'+
      '<div class="stat"><div class="stat-v">'+(_delta>0?'+':_delta<0?'\u2212':'')+fmtKg(Math.abs(_delta))+'<span class="stat-u"> kg</span></div><div class="stat-l">Dalla prima volta</div></div>'+
      (rmEst||'<div class="stat"><div class="stat-v">'+_nAll+'</div><div class="stat-l">'+(_nAll===1?'Allenamento':'Allenamenti')+'</div></div>')+
      '</div>'+
      // come nella Scheda: "raggiunto" (in verde) a obiettivo fatto, altrimenti la percentuale
      (_obTarget>0?(function(){var pc=Math.min(100,Math.round(max/_obTarget*100));return '<div class="card" style="margin-top:12px"><div class="ob-label"><span>Obiettivo '+fmtKg(_obTarget)+' kg</span><span'+(pc>=100?' class="ob-reached">raggiunto':'>'+pc+'%')+'</span></div><div class="ob-track"><div class="ob-fill" style="width:'+pc+'%;background:var(--gn)"></div></div></div>';})():'');
  }catch(err){console.error('buildChart error:',err);}
}
var volChart=null;
var _volMode='sessione';
function setVolMode(mode,btn){
  _volMode=mode;
  document.querySelectorAll('#pnl-volume .vol-btn').forEach(function(b){b.classList.remove('on');});
  if(btn)btn.classList.add('on');
  renderVolume();
}
function renderVolume(){
  var el=document.getElementById('vol-content');if(!el)return;
  var rawData=[];
  _sessProgressi().filter(s=>s.data).sort((a,b)=>a.data.localeCompare(b.data)).forEach(function(sess){
    var vol=sessVolume(sess); // drop compresi
    if(vol>0)rawData.push({x:sess.data,y:Math.round(vol)});
  });
  // Aggregate by mode
  var data=[];
  if(_volMode==='sessione'){
    // due allenamenti nello stesso giorno: una colonna con il totale (le medie restano per allenamento)
    rawData.forEach(function(d){var u=data[data.length-1];if(u&&u.x===d.x){u.y+=d.y;u.n++;}else data.push({x:d.x,y:d.y,n:1});});
  }
  else if(_volMode==='settimana'||_volMode==='mese'){
    var _agg={};
    rawData.forEach(function(d){
      var dt=new Date(d.x+'T12:00:00');
      var key=_volMode==='settimana'?
        (function(){var s=new Date(dt);s.setDate(dt.getDate()-((dt.getDay()+6)%7));return ymd(s);})():
        ymd(dt).slice(0,7);
      _agg[key]=(_agg[key]||0)+d.y;
    });
    Object.keys(_agg).sort().forEach(function(k){data.push({x:k,y:_agg[k]});});
  }
  if(!data.length){el.innerHTML='<div class="card"><div class="empty"><div class="et">Ancora nessun volume</div><div class="es">Il volume \u00e8 la somma di peso \u00d7 ripetizioni delle serie fatte, drop compresi. Inserisci entrambi durante l\u2019allenamento.</div></div></div>';return;}
  el.innerHTML='<div class="card mb chart-card"><canvas id="vol-chart" aria-label="Grafico del volume"></canvas></div><div id="vol-stats"></div>';
  setTimeout(function(){
    var canvas=document.getElementById('vol-chart');if(!canvas)return;
    if(volChart)volChart.destroy();
    var _c=_ct();
    volChart=new Chart(canvas,{
      type:'bar',
      data:{datasets:[{data:data,backgroundColor:_c.acc,borderWidth:0,borderRadius:4,maxBarThickness:22}]},
      options:{responsive:true,maintainAspectRatio:false,
        plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){var n=(c.raw&&c.raw.n)||1;return c.parsed.y.toLocaleString('it-IT')+' kg'+(n>1?' ('+n+' allenamenti)':'');}}}},
        scales:_axes(_c,function(v){return v>=1000?fmtKg(v/1000)+' t':v;},6)
      }
    });
    var _base=_volMode==='sessione'?rawData:data;
    var tot=_base.reduce((a,d)=>a+d.y,0),avg=Math.round(tot/_base.length),mx=Math.max(..._base.map(d=>d.y));
    var fmt=v=>v>=1000?fmtKg((v/1000).toFixed(1))+'<span class="stat-u"> t</span>':v+'<span class="stat-u"> kg</span>';
    var weekStart=new Date();weekStart.setDate(weekStart.getDate()-weekStart.getDay()+(weekStart.getDay()===0?-6:1));weekStart.setHours(0,0,0,0);
    var weekStartStr=ymd(weekStart);
    // calcolato sui singoli allenamenti: vale in ogni vista (allenamento/settimana/mese); il confronto con la settimana prima
    // solo da quando questa ne ha uno (a inizio settimana sarebbe sempre "−100%")
    var weekVol=rawData.filter(d=>d.x>=weekStartStr).reduce((a,d)=>a+d.y,0);
    var prevWeekStart=new Date(weekStart);prevWeekStart.setDate(prevWeekStart.getDate()-7);
    var prevWeekStartStr=ymd(prevWeekStart);
    var prevWeekVol=rawData.filter(d=>d.x>=prevWeekStartStr&&d.x<weekStartStr).reduce((a,d)=>a+d.y,0);
    var wDiff=prevWeekVol>0&&weekVol>0?Math.round((weekVol-prevWeekVol)/prevWeekVol*100):null;
    var wDiffHtml=wDiff!==null?'<span class="trend '+(wDiff>=0?'up':'dn')+'" style="font-size:calc(13px*var(--ts))">'+(wDiff>=0?'+':'\u2212')+Math.abs(wDiff)+'% sulla precedente</span>':'';
    var vs=document.getElementById('vol-stats');
    if(vs)vs.innerHTML='<div class="stats"><div class="stat"><div class="stat-v">'+fmt(weekVol)+'</div><div class="stat-l">Questa settimana</div></div>'+
      '<div class="stat"><div class="stat-v">'+fmt(avg)+'</div><div class="stat-l">'+(_volMode==='sessione'?'Media per allenamento':_volMode==='settimana'?'Media settimanale':'Media mensile')+'</div></div>'+
      '<div class="stat"><div class="stat-v">'+fmt(mx)+'</div><div class="stat-l">'+(_volMode==='sessione'?'Allenamento migliore':_volMode==='settimana'?'Settimana migliore':'Mese migliore')+'</div></div></div>'+
      (wDiffHtml?'<div class="hint" style="margin-top:8px">'+wDiffHtml+'</div>':'');
  },50);
}
var freqChart=null;
function renderFrequenza(){
  var el=document.getElementById('freq-content');if(!el)return;
  var weeks=[];var now=new Date();
  for(var w=11;w>=0;w--){
    var ws=new Date(now);ws.setDate(now.getDate()-(now.getDay()===0?6:now.getDay()-1)-w*7);
    var we=new Date(ws);we.setDate(ws.getDate()+6);
    var ws0=ymd(ws),we0=ymd(we);
    var nel=S.sessioni.filter(s=>s.data>=ws0&&s.data<=we0);
    // gg = giorni con un allenamento: per l'obiettivo settimanale due allenamenti nello stesso giorno contano uno (come nella Home)
    weeks.push({lbl:ws.getDate()+'/'+(ws.getMonth()+1),y:nel.length,gg:new Set(nel.map(s=>s.data)).size});
  }
  var avg=(weeks.reduce((a,w)=>a+w.y,0)/weeks.length).toFixed(1);
  var best=Math.max(...weeks.map(w=>w.y)),_obG=(S.settings&&S.settings.streakMinDays)||3;
  el.innerHTML='<div class="stats mb"><div class="stat"><div class="stat-v">'+String(avg).replace('.',',')+'</div><div class="stat-l">A settimana, ultime 12</div></div>'+
    '<div class="stat"><div class="stat-v">'+best+'</div><div class="stat-l">Settimana migliore</div></div>'+
    '<div class="stat"><div class="stat-v">'+S.sessioni.length+'</div><div class="stat-l">'+(S.sessioni.length===1?'Allenamento in tutto':'Allenamenti in tutto')+'</div></div></div>'+
    '<div class="card mb chart-card"><canvas id="freq-chart" aria-label="Allenamenti per settimana"></canvas></div>'+
    // l'obiettivo conta i giorni: una colonna alta come l'obiettivo ma con due allenamenti nello stesso giorno resta grigia
    '<div class="hint p-hint">Quanti allenamenti hai fatto ogni settimana, nelle ultime 12. In verde le settimane con l\u2019obiettivo settimanale raggiunto: '+(+_obG===1?'1 allenamento':esc(_obG)+' allenamenti in giorni diversi')+' (si cambia in Impostazioni \u203A Scheda e settimana).</div>';
  setTimeout(function(){
    var canvas=document.getElementById('freq-chart');if(!canvas)return;
    if(freqChart)freqChart.destroy();
    var _c=_ct(),_min=(S.settings&&S.settings.streakMinDays)||3;
    freqChart=new Chart(canvas,{
      type:'bar',
      data:{labels:weeks.map(w=>w.lbl),datasets:[{data:weeks.map(w=>w.y),backgroundColor:weeks.map(w=>w.gg>=_min?_c.gn:_c.fill),borderRadius:4,maxBarThickness:22}]},
      options:{responsive:true,maintainAspectRatio:false,
        plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){
          var w=weeks[c.dataIndex],y=c.parsed.y;
          return y+(y===1?' allenamento':' allenamenti')+(w&&w.gg<y?' in '+w.gg+(w.gg===1?' giorno':' giorni'):'');}}}},
        scales:{x:{ticks:{color:_c.mu,font:{size:11*_ts},maxRotation:0,autoSkip:true,maxTicksLimit:6},grid:{display:false},border:{display:false}},y:{ticks:{color:_c.mu,font:{size:11*_ts},stepSize:1},grid:{color:_c.sep},border:{display:false},min:0}}
      }
    });
  },50);
}
var rmChart=null;
var _1rmPeriod=0;
function set1RMPeriod(days,btn){
  _1rmPeriod=days;
  document.querySelectorAll('#pnl-1rm .vol-btn').forEach(function(b){b.classList.remove('on');});
  if(btn)btn.classList.add('on');
  var sel=document.getElementById('rm-sel');
  if(sel&&sel.value)render1RM(sel.value);
}
function render1RM(esId){
  var el=document.getElementById('rm-content');if(!el||!esId)return;
  var cutoff=null;
  if(typeof _1rmPeriod!=='undefined'&&_1rmPeriod>0){
    var d=new Date();d.setDate(d.getDate()-_1rmPeriod);
    cutoff=ymd(d);
  }
  var data=[];
  _sessProgressi().filter(function(s){return s.data&&(!cutoff||s.data>=cutoff);})
    .sort(function(a,b){return a.data.localeCompare(b.data);})
    .forEach(function(sess){
      if(!sess.esercizi)return;
      var ser=_serieDi(sess,esId);
      if(ser.length){
        var best=0;
        ser.filter(function(s){return s.completata&&!s.warmup&&s.peso>0&&s.rep;}).forEach(function(s){
          var rm=rmStima(s.peso,s.rep);if(rm>best)best=rm;
        });
        if(best>0){
          var _ul=data[data.length-1],_v=+best.toFixed(2);
          if(_ul&&_ul.x===sess.data)_ul.y=Math.max(_ul.y,_v);else data.push({x:sess.data,y:_v});
        }
      }
  });
  if(!data.length){
    el.innerHTML='<div class="card"><div class="empty"><div class="et">Ancora nessuna stima</div>'+
      '<div class="es">Serve almeno una serie fatta con peso e da 1 a 15 ripetizioni.</div></div></div>';
    return;
  }
  var mx=Math.max.apply(null,data.map(function(d){return d.y;}));
  var last=data[data.length-1].y;
  var prev=data.length>1?data[data.length-2].y:null;
  var trend=prev?+(last-prev).toFixed(1):null;
  var trendHtml=trend!==null?'<span class="trend '+(trend>0?'up':trend<0?'dn':'eq')+'" style="font-size:calc(13px*var(--ts))">'+(trend>0?'+':trend<0?'\u2212':'')+fmtKg(Math.abs(trend))+' kg</span>':'';
  el.innerHTML=
    '<div class="stats mb">'+
    '<div class="stat"><div class="stat-v">'+fmtKg(last.toFixed(1))+'<span class="stat-u"> kg</span></div><div class="stat-l">Ultima stima '+trendHtml+'</div></div>'+
    '<div class="stat"><div class="stat-v">'+fmtKg(mx.toFixed(1))+'<span class="stat-u"> kg</span></div><div class="stat-l">Stima migliore</div></div></div>'+
    '<div class="card mb chart-card"><canvas id="rm-chart" aria-label="Massimale stimato nel tempo"></canvas></div>'+
    '<div class="hint">Ogni punto \u00e8 il miglior massimale stimato dell\u2019allenamento, con la formula di Epley: peso \u00d7 (1 + ripetizioni / 30). Con 1 ripetizione vale il peso sollevato; contano le serie fino a 15 ripetizioni.</div>';
  setTimeout(function(){
    var canvas=document.getElementById('rm-chart');if(!canvas)return;
    if(rmChart)rmChart.destroy();
    rmChart=new Chart(canvas,{
      type:'line',
      data:{datasets:[{
        data:data,
        borderColor:_ct().acc,
        backgroundColor:'transparent',
        borderWidth:2.5,
        pointRadius:data.length>20?0:3,
        pointHoverRadius:5,
        pointBackgroundColor:_ct().acc,
        tension:.3,
        fill:false
      }]},
      options:{
        responsive:true,maintainAspectRatio:false,
        plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){return fmtKg(c.parsed.y.toFixed(1))+' kg stimati';},title:function(c){return c[0]?fmtData(c[0].label):'';}}}},
        scales:_axes(_ct(),function(v){return fmtKg(v);})
      }
    });
  },50);
}
// Tocco su un giorno del calendario: un allenamento si apre; piu' allenamenti nello stesso giorno: si sceglie quale
function calApri(data){
  var l=S.sessioni.filter(function(s){return s.data===data;});
  if(l.length<2){if(l[0])openStoricoDetail(l[0].id);return;}
  askChoice(fmtData(data),'Quale allenamento vuoi vedere?',l.map(function(s){
    var g=giornoAnyById(s.schedaId);
    return {label:((g&&g.nome)||'Allenamento')+(s.durata?', '+s.durata+' min':''),kind:'',fn:function(){openStoricoDetail(s.id);}};
  }).concat([{label:'Annulla',kind:'cancel',fn:null}]));
}
function renderCalendario(){
  var el=document.getElementById('prog-heatmap');if(!el)return;
  var MESI=['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
  var GIORNI_LBL=['L','M','M','G','V','S','D'];
  var monthStr=calYear+'-'+String(calMonth+1).padStart(2,'0');
  var sessionsByDate={};
  S.sessioni.forEach(function(s){
    if(!sessionsByDate[s.data])sessionsByDate[s.data]=[];
    sessionsByDate[s.data].push(s);
  });
  var firstDay=new Date(calYear,calMonth,1);
  var lastDay=new Date(calYear,calMonth+1,0);
  var startDow=(firstDay.getDay()+6)%7;
  var todayStr=today();
  var now=new Date();
  var monthSessions=S.sessioni.filter(function(s){return s.data.startsWith(monthStr);});
  var monthDays=new Set(monthSessions.map(function(s){return s.data;})).size;
  var monthVol=Math.round(monthSessions.reduce(function(a,s){return a+sessVolume(s);},0));
  var days=[];
  for(var i=0;i<startDow;i++)days.push(null);
  for(var d=1;d<=lastDay.getDate();d++){
    var ds=calYear+'-'+String(calMonth+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    days.push({day:d,date:ds,sessions:sessionsByDate[ds]||[]});
  }
  var canGoNext=!(calYear===now.getFullYear()&&calMonth>=now.getMonth());
  var canGoPrev=!(calYear<2020);
  var cells=days.map(function(d){
    if(!d)return '<div></div>';
    var hasSess=d.sessions.length>0;
    var isToday=d.date===todayStr;
    var isFuture=d.date>todayStr;
    if(hasSess){
      var g=giornoAnyById(d.sessions[0].schedaId);
      var col=(g&&g.colore)||'#FF9F0A';
      var multi=d.sessions.length>1?'<span class="cal-multi" aria-hidden="true"></span>':'';
      return '<div class="cal-day trained'+(isToday?' today':'')+'" role="button" tabindex="0" aria-label="'+d.day+', '+esc((g&&g.nome)||'allenamento')+'" style="--dc:'+esc(col)+'" onclick="calApri(\''+d.date+'\')">'+d.day+multi+'</div>';
    }else if(isToday){
      return '<div class="cal-day today">'+d.day+'</div>';
    }else if(isFuture){
      return '<div class="cal-day future">'+d.day+'</div>';
    }else{
      return '<div class="cal-day">'+d.day+'</div>';
    }
  }).join('');
  var volStr=monthVol>999?fmtKg((monthVol/1000).toFixed(1))+'<span class="stat-u"> t</span>':monthVol+'<span class="stat-u"> kg</span>';
  el.innerHTML=
    '<div class="card mb">'+
      '<div class="cal-h">'+
        '<button class="icon-btn" onclick="calPrev()" aria-label="Mese precedente"'+(canGoPrev?'':' disabled')+'><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5.5-6.5 6.5 6.5 6.5"/></svg></button>'+
        '<div class="cal-m">'+MESI[calMonth]+' '+calYear+'</div>'+
        '<button class="icon-btn" onclick="calNext()" aria-label="Mese successivo"'+(canGoNext?'':' disabled')+'><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5.5 6.5 6.5-6.5 6.5"/></svg></button>'+
      '</div>'+
      '<div class="cal-g cal-wd" aria-hidden="true">'+GIORNI_LBL.map(function(g){return '<div>'+g+'</div>';}).join('')+'</div>'+
      '<div class="cal-g">'+cells+'</div>'+
    '</div>'+
    '<div class="stats">'+
      '<div class="stat"><div class="stat-v">'+monthDays+'</div><div class="stat-l">'+(monthDays===1?'Giorno di allenamento':'Giorni di allenamento')+'</div></div>'+
      '<div class="stat"><div class="stat-v">'+monthSessions.length+'</div><div class="stat-l">'+(monthSessions.length===1?'Allenamento':'Allenamenti')+'</div></div>'+
      '<div class="stat"><div class="stat-v">'+volStr+'</div><div class="stat-l">Volume</div></div>'+
    '</div>';
}
function calPrev(){
  calMonth--;
  if(calMonth<0){calMonth=11;calYear--;}
  renderCalendario();
}
function calNext(){
  var now=new Date();
  if(calYear===now.getFullYear()&&calMonth>=now.getMonth())return;
  calMonth++;
  if(calMonth>11){calMonth=0;calYear++;}
  renderCalendario();
}
