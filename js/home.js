// GymBoard — Home: peso corporeo, prossimo allenamento, calcolatori 1RM e IMC
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, impostazioni, avvio.

// ══════════════════════════════════════════
// RENDER HOME
// ══════════════════════════════════════════

// ══════════════════════════════════════════
// PESO CORPOREO TRACKER
// ══════════════════════════════════════════
function addPeso(){
  var inp=document.getElementById('peso-inp');
  var v=parseFloat((inp&&inp.value)||'');
  if(!v||v<20||v>300)return ping('Peso non valido (20-300 kg)','err');
  if(!S.peso)S.peso=[];
  var ex=S.peso.findIndex(function(p){return p.data===today();});
  if(ex>=0)S.peso[ex].kg=v; else S.peso.push({data:today(),kg:v});
  save();inp.value='';renderPesoWidget();ping('Peso salvato');
}
function delPeso(data){
  if(!S.peso)return;
  var _pd=new Date(data+'T12:00:00');
  confirmDel('Eliminare la pesata?','Pesata del '+_pd.getDate()+' '+['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'][_pd.getMonth()]+' '+_pd.getFullYear()+'.',function(){
    S.peso=S.peso.filter(function(p){return p.data!==data;});
    save();renderPesoWidget();ping('Pesata eliminata','ok');
  });
}
function renderPesoWidget(){
  var el=document.getElementById('home-peso-widget');if(!el)return;
  if(!S.peso)S.peso=[];
  var sorted=[...S.peso].sort((a,b)=>a.data.localeCompare(b.data));
  var latest=sorted.length?sorted[sorted.length-1]:null;
  var prev=sorted.length>1?sorted[sorted.length-2]:null;
  var diff=latest&&prev?(+(latest.kg-prev.kg).toFixed(1)):null;
  var alt=S.settings&&S.settings.altezza?+S.settings.altezza:0;
  var imc=(alt>0&&latest)?+(latest.kg/((alt/100)*(alt/100))).toFixed(1):null;
  var imcCat='';
  if(imc!==null){imcCat=imc<18.5?'Sottopeso':imc<25?'Normopeso':imc<30?'Sovrappeso':'Obesità';}
  var h='<h2 class="sec-h">Peso corporeo</h2><div class="card">'+
    '<div class="peso-in"><input id="peso-inp" type="number" class="fi num" placeholder="'+(latest?fmtKg(latest.kg):'Peso di oggi')+'" step="0.1" min="20" max="300" inputmode="decimal" aria-label="Peso di oggi in kg"/>'+
    '<button class="btn bp" onclick="addPeso()">Salva</button></div>';
  if(latest){
    h+='<div class="stats" style="padding:16px 0 2px;margin:0 -16px">'+
      '<div class="stat"><div class="stat-v">'+fmtKg(latest.kg)+'<span class="stat-u"> kg</span></div><div class="stat-l">Ultima pesata</div></div>'+
      '<div class="stat"><div class="stat-v">'+(diff===null?'–':(diff>0?'+':diff<0?'−':'')+fmtKg(Math.abs(diff)))+'</div><div class="stat-l">Variazione</div></div>'+
      '<div class="stat"><div class="stat-v">'+(imc!==null?fmtKg(imc):'–')+'</div><div class="stat-l">IMC'+(imc!==null?'<br>'+imcCat.toLowerCase():'')+'</div></div>'+
    '</div>';
    if(sorted.length>1)h+='<div style="position:relative;height:120px;margin-top:14px"><canvas id="peso-chart-canvas"></canvas></div>';
    if(imc!==null){
      var pct=Math.min(98,Math.max(2,((imc-15)/25)*100));
      h+='<div class="imc-bar" role="img" aria-label="IMC '+fmtKg(imc)+'"><div class="imc-dot" style="left:'+pct.toFixed(1)+'%"></div></div>'+
        '<div class="imc-scale" aria-hidden="true">'+[15,18.5,25,30,40].map(function(v){return '<span style="left:'+((v-15)/25*100)+'%">'+fmtKg(v)+'</span>';}).join('')+'</div>';
    } else {
      h+='<div class="list-f" style="margin:12px 0 0">Aggiungi la tua altezza nelle Impostazioni per vedere l’IMC.</div>';
    }
  }
  h+='</div>';
  if(sorted.length){
    h+='<div class="list-h">Ultime pesate</div><div class="list">';
    sorted.slice().reverse().slice(0,8).forEach(function(p){
      var d=new Date(p.data+'T12:00:00');
      var lbl=d.getDate()+' '+['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][d.getMonth()]+' '+d.getFullYear();
      h+='<div class="peso-hist-row"><span class="peso-hist-date">'+lbl+'</span><span class="peso-hist-val">'+fmtKg(p.kg)+' kg</span>'+
        '<button class="peso-hist-del" onclick="delPeso(\''+jsArg(p.data)+'\')" aria-label="Elimina la pesata del '+lbl+'">'+ic('x')+'</button></div>';
    });
    h+='</div>';
  }
  el.innerHTML=h;
  if(sorted.length>1){
    setTimeout(function(){
      var canvas=document.getElementById('peso-chart-canvas');if(!canvas)return;
      if(typeof Chart==='undefined'){window.addEventListener('load',function(){if(curPage==='home')renderPesoWidget();},{once:true});return;}
      var cs=getComputedStyle(document.documentElement);
      var acc=cs.getPropertyValue('--or').trim(),mu=cs.getPropertyValue('--mu').trim(),sep=cs.getPropertyValue('--sep').trim();
      if(window._pesoChart)window._pesoChart.destroy();
      window._pesoChart=new Chart(canvas,{
        type:'line',
        data:{datasets:[{data:sorted.map(p=>({x:p.data,y:+p.kg})),borderColor:acc,backgroundColor:'transparent',borderWidth:2,pointBackgroundColor:acc,pointRadius:sorted.length>20?0:2.5,pointHoverRadius:5,tension:.3,fill:false}]},
        options:{responsive:true,maintainAspectRatio:false,
          plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>fmtKg(c.parsed.y)+' kg'}}},
          scales:{x:{type:'category',ticks:{color:mu,font:{size:11},maxTicksLimit:5,callback:function(v){var l=this.getLabelForValue(v)||'';return l.slice(8)+'/'+l.slice(5,7);}},grid:{display:false},border:{display:false}},
                  y:{ticks:{color:mu,font:{size:11},maxTicksLimit:4},grid:{color:sep},border:{display:false}}}
        }
      });
    },50);
  }
}
function renderHome(){
  try{
    // Programma attivo: mostrato solo se ce n'e' piu' di uno
    var _p=S.programmi&&S.programmi.find(function(p){return p.id===S.programmaAttivoId;});
    var _pb=document.getElementById('home-prog-badge');
    var _pl=document.getElementById('home-prog-label');
    if(_pb&&_pl){if(_p&&_p.nome&&S.programmi.length>1){_pl.textContent='Programma: '+_p.nome;_pb.style.display='block';}else{_pb.style.display='none';}}
    var d=new Date();
    var GG=['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'];
    var MM=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
    var titolo=document.getElementById('home-title');
    var sub=document.getElementById('home-sub');
    if(titolo)titolo.textContent=S.settings.nome?'Ciao, '+S.settings.nome:'Ciao';
    if(sub)sub.textContent=GG[d.getDay()]+' '+d.getDate()+' '+MM[d.getMonth()];

    // Settimana corrente (lunedi-domenica) e mese
    var _sow=new Date();_sow.setHours(0,0,0,0);_sow.setDate(_sow.getDate()-((_sow.getDay()+6)%7));
    var _sowStr=ymd(_sow);
    var thisWeek=S.sessioni.filter(function(s){return s.data>=_sowStr;}).length;
    var _thisMonthStr=today().slice(0,7);
    var thisMonth=S.sessioni.filter(function(s){return s.data&&s.data.startsWith(_thisMonthStr);}).length;
    var _doneWeek={};
    S.sessioni.forEach(function(s){if(s.data>=_sowStr)_doneWeek[s.schedaId]=true;});
    var _streak=streakCount();
    var scheda=getScheda();

    var top='';
    if(scheda.length){
      // Prossimo allenamento: il giorno non ancora fatto questa settimana con l'ultima sessione piu' vecchia
      var _best=null,_bestDate='9999';
      scheda.forEach(function(g){if(!_doneWeek[g.id]){var _ls=lastSessForGiorno(g.id);var _d=_ls?_ls.data:'0000';if(_d<_bestDate){_bestDate=_d;_best=g;}}});
      var _allDone=!_best;
      if(_allDone){_bestDate='9999';scheda.forEach(function(g){var _ls=lastSessForGiorno(g.id);var _d=_ls?_ls.data:'0000';if(_d<_bestDate){_bestDate=_d;_best=g;}});}
      var _subLabel,_subOk=false;
      if(_bestDate==='0000')_subLabel='Mai fatto finora';
      else if(!_allDone){_subLabel='Da fare questa settimana';}
      else _subLabel='Settimana completata, ultima volta '+relDate(_bestDate);
      if(_allDone&&_bestDate!=='0000')_subOk=true;
      var _col=_best.colore||'#FF9F0A';
      top+='<section class="hero" aria-label="Prossimo allenamento">'+
        '<div class="eyebrow">Prossimo allenamento</div>'+
        '<div class="hero-t"><span class="row-dot" style="background:'+esc(_col)+'"></span><span>'+esc(_best.nome)+'</span></div>'+
        '<div class="hero-s'+(_subOk?' ok':'')+'">'+_subLabel+'</div>'+
        '<button class="btn bp btn-lg" data-a="start-session" data-id="'+esc(_best.id)+'">'+ic('play')+'Inizia allenamento</button>'+
      '</section>';
    } else {
      top+='<section class="hero"><div class="hero-t">Crea la tua scheda</div>'+
        '<div class="hero-s">Aggiungi i giorni e gli esercizi che fai in palestra: qui troverai il prossimo allenamento da fare.</div>'+
        '<button class="btn bp btn-lg" data-pg="scheda">Vai alla scheda</button></section>';
    }
    top+='<div class="stats" role="group" aria-label="Riepilogo">'+
      '<div class="stat"><div class="stat-v">'+thisWeek+'</div><div class="stat-l">Questa settimana</div></div>'+
      '<div class="stat"><div class="stat-v">'+thisMonth+'</div><div class="stat-l">Questo mese</div></div>'+
      '<div class="stat"><div class="stat-v">'+_streak+'</div><div class="stat-l">'+(_streak===1?'Settimana':'Settimane')+' di fila</div></div>'+
    '</div>';
    var _oggi=document.getElementById('home-kpi');if(_oggi)_oggi.innerHTML=top;

    var lastDiv=document.getElementById('home-last');if(lastDiv)lastDiv.innerHTML='';
    renderPesoWidget();
    var homeDivG=document.getElementById('home-giorni');
    if(homeDivG){
      if(!scheda.length){homeDivG.innerHTML='';}
      else{
        var html='<h2 class="sec-h">Allenamenti</h2><div class="list">';
        scheda.forEach(function(g){
          var lastS=lastSessForGiorno(g.id);
          var nEs=(g.esercizi&&g.esercizi.length)||0;
          var subl=_doneWeek[g.id]?'<span class="ok">Fatto questa settimana</span>':
            (nEs+(nEs===1?' esercizio':' esercizi')+(lastS?', '+relDate(lastS.data):', mai fatto'));
          html+='<div class="row" role="button" tabindex="0" data-a="start-session" data-id="'+esc(g.id)+'" aria-label="Inizia '+esc(g.nome)+'">'+
            '<span class="row-dot" style="background:'+esc(g.colore||'#FF9F0A')+'"></span>'+
            '<span class="row-main"><span class="row-t">'+esc(g.nome)+'</span><span class="row-s">'+subl+'</span></span>'+
            '<span class="row-play" aria-hidden="true">'+ic('play')+'</span></div>';
        });
        homeDivG.innerHTML=html+'</div>';
      }
    }
    var tools=document.getElementById('home-tools');
    if(tools)tools.innerHTML='<h2 class="sec-h">Strumenti</h2><div class="list">'+
      '<div class="row has-ic" role="button" tabindex="0" onclick="open1RMCalc()"><span class="row-ic" style="background:var(--or-fill);color:var(--or-tx)">'+ic('bolt')+'</span><span class="row-main"><span class="row-t">Calcolatore massimale (1RM)</span></span><span class="row-chev">'+ic('chev')+'</span></div>'+
      '<div class="row has-ic" role="button" tabindex="0" onclick="openBMICalc()"><span class="row-ic" style="background:var(--ind-fill)">'+ic('scale')+'</span><span class="row-main"><span class="row-t">Calcolatore IMC</span></span><span class="row-chev">'+ic('chev')+'</span></div>'+
    '</div>';
  }catch(err){console.error('renderHome error:',err);}
}
// ═══════════════════════════════════════════════════
// CALCOLATORE 1RM  ·  GymBoard v41
// ═══════════════════════════════════════════════════
function open1RMCalc(prefillNome,prefillPeso,prefillReps){
  var nEl=document.getElementById('rm-calc-nome');
  var pEl=document.getElementById('rm-calc-peso');
  var rEl=document.getElementById('rm-calc-reps');
  var res=document.getElementById('rm-calc-results');
  if(nEl)nEl.value=prefillNome||'';
  if(pEl)pEl.value=prefillPeso||'';
  if(rEl)rEl.value=prefillReps||'';
  if(res)res.style.display='none';
  openMo('mo-1rm');
  setTimeout(function(){var el=document.getElementById('rm-calc-peso');if(el)el.focus();},80);
}
function calcolaBMI(){
  var pesoEl=document.getElementById('bmi-peso');
  var altEl=document.getElementById('bmi-altezza');
  if(!pesoEl||!altEl)return;
  var peso=parseFloat(pesoEl.value);
  var alt=parseFloat(altEl.value);
  if(!peso||!alt||alt<100||peso<20){ping('Inserisci peso e altezza validi','err');return;}
  var h=alt/100;
  var bmi=+(peso/(h*h)).toFixed(1);
  var cat,col;
  if(bmi<18.5){cat='Sottopeso';col='var(--ind)';}
  else if(bmi<25){cat='Normopeso';col='var(--gn)';}
  else if(bmi<30){cat='Sovrappeso';col='var(--or)';}
  else{cat='Obesit\u00e0';col='var(--rd)';}
  var resEl=document.getElementById('bmi-result');
  var valEl=document.getElementById('bmi-val');
  var catEl=document.getElementById('bmi-cat');
  var piEl=document.getElementById('bmi-peso-ideale');
  // la fascia del risultato resta evidenziata nella tabella
  var _band=bmi<18.5?0:bmi<25?1:bmi<30?2:3;
  document.querySelectorAll('#bmi-result .cell').forEach(function(c,i){c.classList.toggle('on',i===_band);});
  if(valEl){valEl.textContent=fmtKg(bmi);valEl.style.color='';}
  if(catEl){catEl.textContent=cat;catEl.style.color=col;}
  var piMin=+(18.5*h*h).toFixed(1),piMax=+(24.9*h*h).toFixed(1);
  if(piEl)piEl.textContent='Per la tua altezza il normopeso va da '+fmtKg(piMin)+' a '+fmtKg(piMax)+' kg.';
  if(resEl)resEl.style.display='';
}
function openBMICalc(){
  var altEl=document.getElementById('bmi-altezza');
  if(altEl&&S.settings&&S.settings.altezza&&+S.settings.altezza>0)
    altEl.value=S.settings.altezza;
  openMo('mo-bmi');
}
function calcola1RM(){
  var peso=parseFloat((document.getElementById('rm-calc-peso')||{}).value||'');
  var reps=parseInt((document.getElementById('rm-calc-reps')||{}).value||'');
  var nome=((document.getElementById('rm-calc-nome')||{}).value||'').trim();
  if(!peso||peso<=0)return ping('Inserisci un peso valido','err');
  if(!reps||reps<1||reps>30)return ping('Inserisci reps tra 1 e 30','err');
  var epley,brzycki,lander,oconner,avg;
  if(reps===1){
    epley=brzycki=lander=oconner=avg=peso;
  } else {
    epley   = peso*(1+reps/30);
    brzycki = reps>=37 ? null : peso*(36/(37-reps));
    lander  = 100*peso/(101.3-2.67123*reps);
    oconner = peso*(1+0.025*reps);
    var _vals=[epley,lander,oconner];
    if(brzycki!==null)_vals.push(brzycki);
    avg=_vals.reduce(function(a,v){return a+v;},0)/_vals.length;
  }
  function _fmt(v){return v!=null?fmtKg(v.toFixed(1))+' kg':'n/d';}
  document.getElementById('rm-avg').textContent     = _fmt(avg);
  document.getElementById('rm-epley').textContent   = _fmt(epley);
  document.getElementById('rm-brzycki').textContent = _fmt(brzycki);
  document.getElementById('rm-lander').textContent  = _fmt(lander);
  document.getElementById('rm-oconner').textContent = _fmt(oconner);
  _renderRmPercs(avg||peso);
  _renderRmStorico(nome, avg||peso);
  var res=document.getElementById('rm-calc-results');
  if(res)res.style.display='';
}
function _renderRmPercs(rm1){
  var container=document.getElementById('rm-percs');
  if(!container||!rm1)return;
  var percs=[100,95,90,85,80,75,70,65];
  container.innerHTML=percs.map(function(p){
    return '<div class="rm-perc-cell">'+
      '<span class="rm-perc-pct">'+p+'%</span>'+
      '<span class="rm-perc-kg">'+Math.round(rm1*p/100)+' kg</span>'+
      '</div>';
  }).join('');
}
function _renderRmStorico(nome,estimated){
  var box=document.getElementById('rm-storico-box');
  var val=document.getElementById('rm-storico-val');
  if(!box||!val){return;}
  if(!nome){box.style.display='none';return;}
  var norm=nome.trim().toLowerCase();
  var best=0; var bestDate='';
  (S.sessioni||[]).forEach(function(sess){
    (sess.esercizi||[]).forEach(function(e){
      if((e.nome||'').trim().toLowerCase()!==norm)return;
      (e.serie||[]).forEach(function(s){
        if(!s.completata||s.warmup||!(+s.peso>0)||!parseFloat(s.rep))return;
        var r=parseFloat(s.rep); var p=+s.peso;
        var est=(r===1)?p:p*(1+r/30);
        if(est>best){best=est;bestDate=sess.data;}
      });
    });
  });
  if(best>0){
    val.textContent=fmtKg(best.toFixed(1))+' kg stimati'+(bestDate?', '+relDate(bestDate):'');
    box.style.display='';
  } else {
    box.style.display='none';
  }
}
