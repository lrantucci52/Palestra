// GymBoard — Peso corporeo (pagina, pesate, obiettivo, andamento) e calcolatori: massimale (1RM) e IMC
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// Data valida per il peso: AAAA-MM-GG, oggi o nel passato
function _dataPesoOk(d){return /^\d{4}-\d{2}-\d{2}$/.test(String(d||''))&&d<=today();}
// quick: dalla Home (sempre oggi); altrimenti dalla pagina Peso, con il giorno scelto
function addPeso(quick){
  var inp=document.getElementById(quick?'peso-quick':'peso-inp');
  var v=_numVal((inp&&inp.value)||'');
  if(!v||v<20||v>300)return ping('Peso non valido (20-300 kg)','err');
  // si puo' registrare anche una pesata passata (dimenticata o dati vecchi); stesso giorno = si aggiorna
  var dEl=quick?null:document.getElementById('peso-data');var data=(dEl&&dEl.value)||today();
  if(!_dataPesoOk(data))return ping('Scegli oggi o un giorno passato','err');
  if(!S.peso)S.peso=[];
  var ex=S.peso.findIndex(function(p){return p.data===data;}),prima=ex>=0?S.peso[ex].kg:null;
  if(ex>=0)S.peso[ex].kg=v; else S.peso.push({data:data,kg:v});
  // non salvata (memoria piena): tutto com'era, il numero scritto resta nel campo
  if(!save()){if(ex>=0)S.peso[ex].kg=prima;else S.peso.pop();return;}
  inp.value='';if(quick)inp.blur();
  _pesoRefresh();ping(data===today()?'Peso salvato':'Pesata del '+_dataBreve(data)+' salvata');
}
function delPeso(data){
  if(!S.peso)return;
  var _pd=new Date(data+'T12:00:00');
  confirmDel('Eliminare la pesata?','Pesata del '+_pd.getDate()+' '+_mese(_pd)+' '+_pd.getFullYear()+'.',function(){
    var prima=S.peso;S.peso=S.peso.filter(function(p){return p.data!==data;});
    if(!save()){S.peso=prima;return;}
    _pesoRefresh();ping('Pesata eliminata','ok');
  });
}
function _pesoRefresh(){if(curPage==='peso')renderPesoPage();else if(curPage==='home')renderHomePeso();}
// Periodi per la variazione del peso (giorni; 0 = da sempre)
// -1 = dal giorno scelto (periodo personalizzato)
var PESO_PERIODI=[[30,'1 mese'],[90,'3 mesi'],[180,'6 mesi'],[365,'1 anno'],[0,'Tutto'],[-1,'Dal…']];
// nomi nel menu "Confronto" della pagina del peso (stesso ordine)
var PESO_PER_MENU={30:'Ultimo mese',90:'Ultimi 3 mesi',180:'Ultimi 6 mesi',365:'Ultimo anno',0:'Dall\u2019inizio','-1':'Da un giorno'};
function setPesoPeriodo(giorni){
  if(!S.settings)S.settings={};
  S.settings.pesoPeriodo=giorni;salvaSicuro();renderPesoPage();
}
function setPesoDal(d){
  if(!_dataPesoOk(d))return ping('Scegli oggi o un giorno passato','err');
  S.settings.pesoDal=d;salvaSicuro();renderPesoPage();
}
function _dataBreve(ds){var d=new Date(ds+'T12:00:00');return d.getDate()+' '+['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][d.getMonth()];}
// pesate in ordine di data; scartate quelle non valide (possibili solo da un backup modificato a mano)
function _pesoSorted(){
  if(!S.peso)S.peso=[];
  return S.peso.filter(function(p){return p&&/^\d{4}-\d{2}-\d{2}$/.test(String(p.data))&&+p.kg>0;})
    .sort(function(a,b){return a.data<b.data?-1:a.data>b.data?1:0;});
}
// Variazione su un periodo: dall'ultima pesata fatta entro l'inizio del periodo (o, se non c'e', dalla prima
// pesata dentro il periodo) all'ultima pesata. Il grafico mostra lo stesso tratto (serie).
// per: giorni (0 = da sempre, -1 = dal giorno dal); perLbl: nome del periodo ("1 mese")
function _pesoTratto(sorted,per,dal,perLbl){
  var base=null,serie=sorted,lbl;
  if(per===0){base=sorted[0]||null;lbl='Dall’inizio';}
  else{
    var inizio=per===-1?dal:ymd(new Date(Date.now()-per*864e5));
    var nome=per===-1?'Dal '+_dataBreve(dal):'In '+perLbl;
    sorted.forEach(function(p){if(p.data<=inizio)base=p;});
    var dopo=sorted.filter(function(p){return p.data>inizio;});
    if(base){serie=[base].concat(dopo);lbl=nome;}
    else{base=dopo[0]||null;serie=dopo;lbl=base?'Dal '+_dataBreve(base.data):nome;}
  }
  var latest=sorted.length?sorted[sorted.length-1]:null;
  var diff=(latest&&base&&base!==latest)?+(latest.kg-base.kg).toFixed(1):null;
  return {base:base,serie:serie,lbl:lbl,diff:diff};
}
// Obiettivo (facoltativo, nelle Impostazioni): la variazione e' verde se va verso l'obiettivo, rossa se si allontana
function _pesoGoal(){return S.settings&&+S.settings.pesoObiettivo>0?+S.settings.pesoObiettivo:0;}
function _pesoDiffCls(goal,t){
  if(!goal||!t.diff||!t.base)return '';
  var verso=goal<t.base.kg?t.diff<0:goal>t.base.kg?t.diff>0:false;return verso?' gn':' rd';
}
function _fmtDiff(d){return (d>0?'+':d<0?'−':'')+fmtKg1(Math.abs(d));}
// Rispetto all'obiettivo, partendo dalla prima pesata: raggiunto, quanto manca, avanzamento %
function _pesoGoalStato(sorted,goal){
  var start=sorted[0].kg,latest=sorted[sorted.length-1].kg;
  var fatto=goal<start?latest<=goal:goal>start?latest>=goal:latest===goal;
  var pct=fatto?100:(start===goal?0:Math.max(0,Math.min(100,(start-latest)/(start-goal)*100)));
  return {fatto:fatto,pct:pct,mancano:Math.abs(latest-goal)};
}
// Pagina Peso corporeo (aperta dalla Home o da Progressi)
var _pesoFrom='progressi';
function renderPesoPage(){
  var el=document.getElementById('peso-page');if(!el)return;
  var bl=document.getElementById('peso-back-l');if(bl)bl.textContent=_pesoFrom==='home'?'Home':'Progressi';
  var sorted=_pesoSorted(),latest=sorted.length?sorted[sorted.length-1]:null;
  var per=S.settings&&S.settings.pesoPeriodo!=null?+S.settings.pesoPeriodo:90;
  var perOpt=PESO_PERIODI.find(function(o){return o[0]===per;})||PESO_PERIODI[1];per=perOpt[0];
  var dal=_dataPesoOk(S.settings&&S.settings.pesoDal)?S.settings.pesoDal:(sorted[0]?sorted[0].data:today());
  var t=_pesoTratto(sorted,per,dal,perOpt[1]),serie=t.serie,diff=t.diff;
  var goal=_pesoGoal();
  var alt=S.settings&&S.settings.altezza?+S.settings.altezza:0;
  var imc=(alt>0&&latest)?+(latest.kg/((alt/100)*(alt/100))).toFixed(1):null;
  var imcCat='';
  if(imc!==null){imcCat=imc<18.5?'Sottopeso':imc<25?'Normopeso':imc<30?'Sovrappeso':'Obesità';}
  var h='';
  if(latest){
    h+='<div class="card">'+
      '<div class="stats" style="padding:0 0 2px;margin:0 -16px">'+
      '<div class="stat"><div class="stat-v">'+fmtKg1(latest.kg)+'<span class="stat-u"> kg</span></div><div class="stat-l">Ultima pesata</div></div>'+
      '<div class="stat"><div class="stat-v'+_pesoDiffCls(goal,t)+'">'+(diff===null?'–':_fmtDiff(diff)+'<span class="stat-u"> kg</span>')+'</div><div class="stat-l">'+t.lbl+'</div></div>'+
      '<div class="stat"><div class="stat-v">'+(imc!==null?fmtKg1(imc):'–')+'</div><div class="stat-l">IMC'+(imc!==null?'<br>'+imcCat.toLowerCase():'')+'</div></div>'+
    '</div>';
    // periodo del confronto: si vede solo quello scelto; toccandolo si apre il menu (la scelta resta salvata)
    h+='<div class="peso-cf"><label class="peso-cf-r"><span class="peso-cf-l">Confronto</span><span class="cell-selw"><select class="cell-sel" id="peso-per-sel" data-ev="change:peso-periodo" aria-label="Periodo del confronto">'+
      PESO_PERIODI.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===per?' selected':'')+'>'+PESO_PER_MENU[o[0]]+'</option>';}).join('')+'</select></span></label>';
    if(per===-1)h+='<label class="peso-cf-r"><span class="peso-cf-l">Dal</span><input id="peso-dal-inp" type="date" class="fi" value="'+esc(dal)+'" max="'+today()+'" data-ev="change:peso-dal" aria-label="Confronta dal giorno"/></label>';
    h+='</div>';
    if(serie.length>1)h+='<div class="peso-chart"><canvas id="peso-chart-canvas" aria-label="Grafico del peso nel periodo"></canvas></div>';
    else h+='<div class="list-f" style="margin:4px 0 0">Servono almeno due pesate nel periodo per il grafico.</div>';
    if(goal){
      var g=_pesoGoalStato(sorted,goal);
      h+='<div class="peso-ob"><div class="ob-label"><span>Obiettivo '+fmtKg1(goal)+' kg</span><span'+(g.fatto?' class="ob-reached"':'')+'>'+
        (g.fatto?'raggiunto':'mancano '+fmtKg1(g.mancano)+' kg')+'</span></div>'+
        '<div class="ob-track"><div class="ob-fill" style="width:'+Math.round(g.pct)+'%;background:var(--gn)"></div></div></div>';
    }
    if(imc!==null){
      var pct=Math.min(98,Math.max(2,((imc-15)/25)*100));
      h+='<div class="imc-bar" role="img" aria-label="IMC '+fmtKg1(imc)+'"><div class="imc-dot" style="left:'+pct.toFixed(1)+'%"></div></div>'+
        '<div class="imc-scale" aria-hidden="true">'+[15,18.5,25,30,40].map(function(v){return '<span style="left:'+((v-15)/25*100)+'%">'+fmtKg(v)+'</span>';}).join('')+'</div>';
    }
    h+='</div>';
    // obiettivo e altezza si impostano nel Profilo: il collegamento porta direttamente li'
    var note=[];
    if(!goal)note.push('un peso obiettivo');
    if(imc===null)note.push('l’altezza per l’IMC');
    if(note.length)h+='<div class="list-f">Puoi aggiungere '+note.join(' e ')+' in <span class="nowr"><button class="link-tx" type="button" data-a="open-settings-profilo">Impostazioni › Profilo</button>.</span></div>';
  }
  h+='<div class="list-h">Nuova pesata</div><div class="card">'+
    '<div class="peso-in"><input id="peso-inp" type="text" data-dec class="fi num" placeholder="'+(latest?fmtKg1(latest.kg):'Peso')+'" inputmode="decimal" autocomplete="off" aria-label="Peso in kg" data-ev="keydown:invio-peso"/>'+
    '<button class="btn bp" type="button" data-a="add-peso">Salva</button></div>'+
    '<div class="peso-row"><label for="peso-data">Giorno</label><input id="peso-data" type="date" class="fi" value="'+today()+'" max="'+today()+'"/></div></div>'+
    '<div class="list-f">Puoi scegliere anche un giorno passato. Una nuova pesata nello stesso giorno sostituisce quella vecchia.</div>';
  if(sorted.length){
    h+='<div class="list-h">Pesate</div><div class="list">';
    sorted.slice().reverse().forEach(function(p){
      var d=new Date(p.data+'T12:00:00');
      var lbl=d.getDate()+' '+['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][d.getMonth()]+' '+d.getFullYear();
      h+='<div class="peso-hist-row"><span class="peso-hist-date">'+lbl+'</span><span class="peso-hist-val">'+fmtKg1(p.kg)+' kg</span>'+
        '<button class="peso-hist-del" type="button" data-a="del-peso" data-v="'+esc(p.data)+'" aria-label="Elimina la pesata del '+lbl+'">'+ic('x')+'</button></div>';
    });
    h+='</div>';
  }
  el.innerHTML=h;
  if(window._pesoChart){window._pesoChart.destroy();window._pesoChart=null;}
  if(latest&&serie.length>1)_drawPesoChart(serie,goal);
}
function _drawPesoChart(serie,goal){
  var canvas=document.getElementById('peso-chart-canvas');if(!canvas)return;
  if(typeof Chart==='undefined'){window.addEventListener('load',function(){if(curPage==='peso')renderPesoPage();},{once:true});return;}
  var cs=getComputedStyle(document.documentElement);
  var acc=cs.getPropertyValue('--or').trim(),mu=cs.getPropertyValue('--mu').trim(),sep=cs.getPropertyValue('--sep').trim();
  window._pesoChart=new Chart(canvas,{
    type:'line',
    data:{datasets:[{data:serie.map(p=>({x:p.data,y:+p.kg})),borderColor:acc,backgroundColor:'transparent',borderWidth:2,pointBackgroundColor:acc,pointRadius:serie.length>20?0:2.5,pointHoverRadius:5,tension:.3,fill:false}]
      .concat(goal?[{data:serie.map(p=>({x:p.data,y:goal})),borderColor:cs.getPropertyValue('--gn').trim(),borderWidth:1.5,borderDash:[5,4],pointRadius:0,fill:false,tension:0,label:'Obiettivo'}]:[])},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>(c.dataset.label?c.dataset.label+' ':'')+fmtKg1(c.parsed.y)+' kg'}}},
      scales:{x:{type:'category',ticks:{color:mu,font:{size:11*_ts},maxTicksLimit:5,callback:function(v){var l=this.getLabelForValue(v)||'';return l.slice(8)+'/'+l.slice(5,7);}},grid:{display:false},border:{display:false}},
              y:{ticks:{color:mu,font:{size:11*_ts},maxTicksLimit:4},grid:{color:sep},border:{display:false}}}
    }
  });
}
// ═══════════════════════════════════════════════════
// CALCOLATORE 1RM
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
  var peso=_numVal(pesoEl.value);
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
  if(valEl){valEl.textContent=fmtKg1(bmi);valEl.style.color='';}
  if(catEl){catEl.textContent=cat;catEl.style.color=col;}
  var piMin=+(18.5*h*h).toFixed(1),piMax=+(24.9*h*h).toFixed(1);
  if(piEl)piEl.textContent='Per la tua altezza il normopeso va da '+fmtKg1(piMin)+' a '+fmtKg1(piMax)+' kg.';
  if(resEl)resEl.style.display='';
}
function openBMICalc(){
  var altEl=document.getElementById('bmi-altezza');
  if(altEl&&S.settings&&S.settings.altezza&&+S.settings.altezza>0)
    altEl.value=S.settings.altezza;
  openMo('mo-bmi');
}
function calcola1RM(){
  var peso=_numVal((document.getElementById('rm-calc-peso')||{}).value||'');
  var reps=parseInt((document.getElementById('rm-calc-reps')||{}).value||'');
  var nome=((document.getElementById('rm-calc-nome')||{}).value||'').trim();
  if(!peso||peso<=0)return ping('Inserisci un peso valido','err');
  // oltre 15 ripetizioni la stima non e' affidabile (stesso limite di Progressi, rmStima)
  if(!reps||reps<1||reps>15)return ping('Ripetizioni: da 1 a 15','err');
  var epley,brzycki,lander,oconner,avg;
  if(reps===1){
    epley=brzycki=lander=oconner=avg=peso;
  } else {
    epley   = peso*(1+reps/30);
    brzycki = peso*(36/(37-reps));
    lander  = 100*peso/(101.3-2.67123*reps);
    oconner = peso*(1+0.025*reps);
    avg=(epley+brzycki+lander+oconner)/4;
  }
  function _fmt(v){return fmtKg(v.toFixed(1))+' kg';}
  // il massimale e' quello di Epley, lo stesso di Progressi e del "migliore dallo storico" (v64: prima era la media, e per
  // la stessa serie due pagine davano due numeri); la media resta nell'elenco, per confronto
  document.getElementById('rm-stima').textContent   = _fmt(epley);
  document.getElementById('rm-avg').textContent     = _fmt(avg);
  document.getElementById('rm-epley').textContent   = _fmt(epley);
  document.getElementById('rm-brzycki').textContent = _fmt(brzycki);
  document.getElementById('rm-lander').textContent  = _fmt(lander);
  document.getElementById('rm-oconner').textContent = _fmt(oconner);
  _renderRmPercs(epley);
  _renderRmStorico(nome, epley);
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
        var est=rmStima(s.peso,s.rep);   // stessa stima di Progressi (oltre 15 ripetizioni nessuna)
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
