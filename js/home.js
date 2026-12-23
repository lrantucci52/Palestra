// GymBoard — Home a widget (scelti e ordinati da chi usa l'app), pagina Peso corporeo, calcolatori 1RM e IMC
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// PESO CORPOREO
// ══════════════════════════════════════════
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
  confirmDel('Eliminare la pesata?','Pesata del '+_pd.getDate()+' '+['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'][_pd.getMonth()]+' '+_pd.getFullYear()+'.',function(){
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
    h+='<div class="peso-cf"><label class="peso-cf-r"><span class="peso-cf-l">Confronto</span><span class="cell-selw"><select class="cell-sel" id="peso-per-sel" onchange="setPesoPeriodo(+this.value)" aria-label="Periodo del confronto">'+
      PESO_PERIODI.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===per?' selected':'')+'>'+PESO_PER_MENU[o[0]]+'</option>';}).join('')+'</select></span></label>';
    if(per===-1)h+='<label class="peso-cf-r"><span class="peso-cf-l">Dal</span><input id="peso-dal-inp" type="date" class="fi" value="'+esc(dal)+'" max="'+today()+'" onchange="setPesoDal(this.value)" aria-label="Confronta dal giorno"/></label>';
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
    '<div class="peso-in"><input id="peso-inp" type="text" data-dec class="fi num" placeholder="'+(latest?fmtKg1(latest.kg):'Peso')+'" inputmode="decimal" autocomplete="off" aria-label="Peso in kg" onkeydown="if(event.key===\'Enter\')addPeso()"/>'+
    '<button class="btn bp" type="button" onclick="addPeso()">Salva</button></div>'+
    '<div class="peso-row"><label for="peso-data">Giorno</label><input id="peso-data" type="date" class="fi" value="'+today()+'" max="'+today()+'"/></div></div>'+
    '<div class="list-f">Puoi scegliere anche un giorno passato. Una nuova pesata nello stesso giorno sostituisce quella vecchia.</div>';
  if(sorted.length){
    h+='<div class="list-h">Pesate</div><div class="list">';
    sorted.slice().reverse().forEach(function(p){
      var d=new Date(p.data+'T12:00:00');
      var lbl=d.getDate()+' '+['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][d.getMonth()]+' '+d.getFullYear();
      h+='<div class="peso-hist-row"><span class="peso-hist-date">'+lbl+'</span><span class="peso-hist-val">'+fmtKg1(p.kg)+' kg</span>'+
        '<button class="peso-hist-del" type="button" onclick="delPeso(\''+jsArg(p.data)+'\')" aria-label="Elimina la pesata del '+lbl+'">'+ic('x')+'</button></div>';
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
// ══════════════════════════════════════════
// HOME A WIDGET
// ══════════════════════════════════════════
// Ogni widget e' una scheda con titolo e icona colorati (come l'app Salute) e si puo' mostrare, nascondere e
// spostare: dal foglio "Widget della Home", dalle Impostazioni › Home, oppure tenendo premuto un widget
// (i widget tremano: − per toglierlo, si trascina per spostarlo, "Fine" per uscire).
// nome/desc: negli elenchi; tit: titolo sul widget; colore: classe wg-<id> nel CSS
// off: widget spento finche' non lo si aggiunge (per non allungare troppo la Home)
// Di base (chi non ha mai scelto): per primo "Prossimo allenamento" con il grande Inizia; spenti quelli che ripetono
// cose gia' dette (Allenamenti della settimana) o che servono dopo un po' di allenamenti (record, esercizio, volume)
var HOME_WIDGET=[
  {id:'prossimo',nome:'Prossimo allenamento',tit:'Prossimo allenamento',desc:'Cosa ti aspetta, con gli esercizi e Inizia',ic:'play'},
  {id:'giorni',nome:'Settimana a colpo d’occhio',tit:'Questa settimana',desc:'I giorni in cui ti sei allenato',ic:'cal'},
  {id:'settimana',nome:'Allenamenti della settimana',tit:'Allenamenti',desc:'Da fare e già fatti: un tocco e si parte',ic:'play',off:true},
  {id:'peso',nome:'Peso corporeo',tit:'Peso corporeo',desc:'Andamento e pesata di oggi',ic:'scale'},
  {id:'ultimo',nome:'Ultimo allenamento',tit:'Ultimo allenamento',desc:'Durata, volume, serie e record',ic:'timer'},
  {id:'esercizio',nome:'Esercizio in evidenza',tit:'Esercizio',desc:'Andamento del peso di un esercizio a scelta',ic:'up',off:true,av:true},
  {id:'volume',nome:'Volume settimanale',tit:'Volume settimanale',desc:'Chili sollevati nelle ultime 8 settimane',ic:'chart',off:true,av:true},
  {id:'record',nome:'Record e obiettivi',tit:'Record e obiettivi',desc:'Pesi migliori e obiettivi degli esercizi',ic:'trofeo',off:true},
  {id:'riepilogo',nome:'Riepilogo',tit:'Riepilogo',desc:'Settimane di fila con l\u2019obiettivo, settimana e mese',ic:'chart'},
  {id:'strumenti',nome:'Strumenti',tit:'Strumenti',desc:'Calcolatori del massimale e dell’IMC',ic:'bolt',av:true}
];
function _wDef(id){return HOME_WIDGET.find(function(x){return x.id===id;});}
// Ordine e visibilita' scelti (S.settings.homeWidgets = [{id,on}]); un widget nuovo dell'app si aggiunge in fondo
// (acceso, o spento se ha off)
function homeWidgets(){
  var salv=(S.settings&&Array.isArray(S.settings.homeWidgets))?S.settings.homeWidgets:[];
  var out=[],visti={};
  salv.forEach(function(w){var d=w&&_wDef(w.id);if(d&&!visti[d.id]){visti[d.id]=1;out.push({id:d.id,on:w.on!==false});}});
  HOME_WIDGET.forEach(function(d){if(!visti[d.id])out.push({id:d.id,on:!d.off});});
  return out;
}
function _salvaWidget(lista){if(!S.settings)S.settings={};S.settings.homeWidgets=lista.map(function(w){return {id:w.id,on:!!w.on};});salvaSicuro();}
// Guscio comune: titolo colorato, dato breve a destra (meta), freccia se il widget porta altrove (vai = dove).
// tutta: tutta la scheda si tocca (widget senza pulsanti dentro); altrimenti solo il titolo
function _wGuscio(id,corpo,meta,vai,tutta){
  var d=_wDef(id),dove=vai?' data-a="home-vai" data-id="'+esc(vai)+'"':'';
  var testa='<div class="wg-h"'+(vai&&!tutta?' role="button" tabindex="0"'+dove+' aria-label="'+esc(d.tit)+(meta?', '+esc(meta):'')+'"':'')+'>'+
    '<span class="wg-ic" aria-hidden="true">'+ic(d.ic)+'</span><span class="wg-t">'+d.tit+'</span>'+
    (meta?'<span class="wg-m">'+esc(meta)+'</span>':'')+(vai?'<span class="wg-chev" aria-hidden="true">'+ic('chev')+'</span>':'')+'</div>';
  // wg: si sposta (trascinamento); wg-tr: trema in modifica; wg-in: la scheda vera
  return '<section class="wg wg-'+id+'" data-w="'+id+'" aria-label="'+esc(d.nome)+'"><div class="wg-tr">'+
    '<button class="wg-rm" type="button" data-a="home-w-togli" data-id="'+id+'" aria-label="Togli il widget '+esc(d.nome)+'"></button>'+
    '<div class="wg-in'+(tutta&&vai?' wg-tap" role="button" tabindex="0"'+dove:'"')+'>'+testa+corpo+'</div></div></section>';
}
var GG_LUNGHI=['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'];
// Lunedi' della settimana in corso
function _lunedi(){var d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d;}
// Giorno di questa settimana in parole: "oggi", "ieri" o il nome del giorno ("lunedi'")
function _quando(ds){var r=relDate(ds);return r==='oggi'||r==='ieri'?r:GG_LUNGHI[new Date(ds+'T12:00:00').getDay()].toLowerCase();}
// Peso piu' alto (serie normali fatte) di un esercizio in un allenamento
function _esMax(e){var m=0;(e.serie||[]).forEach(function(z){if(z.completata&&!z.warmup&&+z.peso>m)m=+z.peso;});return m;}

// ── Allenamenti della settimana: avanzamento a tacche, da fare e gia' fatti (Impostazioni › Home: divisi, dettagli) ──
function _wSettimana(){
  var scheda=getScheda(),sow=ymd(_lunedi()),fatto={};
  S.sessioni.forEach(function(s){if(s.data>=sow&&!(fatto[s.schedaId]>=s.data))fatto[s.schedaId]=s.data;});
  if(!scheda.length){
    return _wGuscio('settimana','<div class="wg-b"><div class="wg-big">Crea la tua scheda</div>'+
      '<div class="wg-s">Aggiungi i giorni e gli esercizi che fai in palestra: qui troverai gli allenamenti da fare ogni settimana.</div>'+
      '<button class="btn bp btn-lg wg-cta" type="button" data-pg="scheda">Vai alla scheda</button></div>','','');
  }
  var daFare=scheda.filter(function(g){return !fatto[g.id];}),fatti=scheda.filter(function(g){return fatto[g.id];});
  var dividi=S.settings.homeDividi!==false,dett=S.settings.homeDettagli===true,tutti=!daFare.length;
  var riga=function(g){
    var f=!!fatto[g.id],sub='';
    if(f)sub='<span class="ok">Fatto '+_quando(fatto[g.id])+'</span>';
    else if(dett){
      var nEs=esPiatti(g).length,lastS=lastSessForGiorno(g.id);
      sub=nEs+(nEs===1?' esercizio':' esercizi')+' · '+(lastS?'ultima volta '+relDate(lastS.data):'mai fatto');
    }
    return '<div class="row wk-row'+(f?' fatto':'')+'" role="button" tabindex="0" data-a="start-session" data-id="'+esc(g.id)+'" aria-label="Inizia '+esc(g.nome)+'">'+
      '<span class="row-dot" style="background:'+esc(g.colore||'#FF9F0A')+'"></span>'+
      '<span class="row-main"><span class="row-t">'+esc(g.nome)+'</span>'+(sub?'<span class="row-s">'+sub+'</span>':'')+'</span>'+
      '<span class="row-play" aria-hidden="true">'+ic('play')+'</span></div>';
  };
  var gruppo=function(tit,arr){return (tit?'<div class="wg-sub">'+tit+'</div>':'')+'<div class="wg-list">'+arr.map(riga).join('')+'</div>';};
  // tacche: una per allenamento della scheda, piene per quelli gia' fatti (tutte verdi quando sono fatti tutti)
  // ("Tutti i giorni fatti", non "settimana completata": l'obiettivo della settimana e' un'altra cosa, widget Questa settimana)
  var tacche='<div class="wg-seg'+(tutti?' ok':'')+'" role="img" aria-label="'+fatti.length+(fatti.length===1?' allenamento fatto':' allenamenti fatti')+' su '+scheda.length+'">'+
    scheda.map(function(g){return '<span'+(fatto[g.id]?' class="on"':'')+'></span>';}).join('')+'</div>';
  var stato=tutti?'<div class="wg-fatto">'+ic('check')+'Tutti i giorni fatti</div>':
    '<div class="wg-kpi"><span class="wg-num">'+fatti.length+'</span><span class="wg-di">di '+scheda.length+' fatti</span></div>';
  var corpo='<div class="wg-b wg-sb">'+stato+tacche+'</div>';
  if(!dividi)corpo+=gruppo('',scheda);
  else if(tutti)corpo+=gruppo('',fatti);
  else corpo+=gruppo('Da fare',daFare)+(fatti.length?gruppo('Già fatti',fatti):'');
  return _wGuscio('settimana',corpo,'','scheda');
}
// ── Settimana a colpo d'occhio: da lunedi' a domenica, i giorni allenati col colore del giorno della scheda ──
function _wGiorni(){
  var lun=_lunedi(),oggi=today(),perData={},L=['L','M','M','G','V','S','D'],h='',allenati=0;
  S.sessioni.forEach(function(s){if(s.data&&!perData[s.data])perData[s.data]=s;});
  for(var i=0;i<7;i++){
    var d=new Date(lun);d.setDate(lun.getDate()+i);var ds=ymd(d),s=perData[ds];
    if(s)allenati++;
    var g=s&&giornoAnyById(s.schedaId);
    h+='<div class="wd'+(s?' on':'')+(ds===oggi?' oggi':'')+(ds>oggi?' fut':'')+'"'+(s?' style="--dc:'+esc((g&&g.colore)||'#FF9F0A')+'"':'')+
      ' role="img" aria-label="'+GG_LUNGHI[d.getDay()]+' '+d.getDate()+(ds===oggi?', oggi':'')+(s?', allenamento'+(g&&g.nome?': '+esc(g.nome):''):'')+'">'+
      '<span class="wd-l">'+L[i]+'</span><span class="wd-c">'+(s?ic('check'):d.getDate())+'</span></div>';
  }
  var min=(S.settings&&S.settings.streakMinDays)||3,manca=min-allenati;
  var nota=manca<=0?'<span class="ok">Obiettivo settimanale raggiunto</span>':
    'Ancora '+manca+(manca===1?' allenamento':' allenamenti')+' per l\u2019obiettivo settimanale';
  return _wGuscio('giorni','<div class="wg-b"><div class="wg-week">'+h+'</div><div class="wg-s wg-nota">'+nota+'</div></div>','','calendario',true);
}
// ── Peso corporeo: ultima pesata, variazione del mese, obiettivo, andamento; pesata di oggi senza cambiare pagina ──
function _wPeso(){
  var sorted=_pesoSorted(),latest=sorted.length?sorted[sorted.length-1]:null,goal=_pesoGoal(),corpo;
  if(latest){
    var t=_pesoTratto(sorted,30,'','1 mese'),righe=[];
    if(t.diff!==null)righe.push(t.diff?'<span class="hp-dv'+_pesoDiffCls(goal,t)+'">'+_fmtDiff(t.diff)+' kg</span> '+t.lbl.toLowerCase():'Stabile '+t.lbl.toLowerCase());
    if(goal){var g=_pesoGoalStato(sorted,goal);righe.push(g.fatto?'<span class="hp-dv gn">Obiettivo raggiunto</span>':'Mancano '+fmtKg1(g.mancano)+' kg all’obiettivo');}
    corpo='<div class="wg-b wg-pb"><div class="wg-pv"><div class="wg-num">'+fmtKg1(latest.kg)+'<span class="wg-u">kg</span></div>'+
      righe.map(function(r){return '<div class="wg-s">'+r+'</div>';}).join('')+'</div>'+_sparkline(t.serie.length>=2?t.serie:sorted.slice(-2),goal)+'</div>';
  } else corpo='<div class="wg-b"><div class="wg-big">Nessuna pesata</div><div class="wg-s">Registra il peso per vederne l’andamento.</div></div>';
  corpo+='<div class="hp-add"><input id="peso-quick" type="text" data-dec class="fi num" placeholder="Peso di oggi" inputmode="decimal" autocomplete="off" aria-label="Peso di oggi in kg" onkeydown="if(event.key===\'Enter\')addPeso(1)"/>'+
    '<button class="btn bgy" type="button" onclick="addPeso(1)">Registra</button></div>';
  return _wGuscio('peso',corpo,latest?(latest.data===today()?'oggi':relDate(latest.data)):'','peso');
}
// Andamento del peso (stesso tratto della variazione mostrata), disegnato a mano: niente Chart.js all'avvio
function _sparkline(pt,goal,gid){
  gid=gid||'wg-spg';
  if(pt.length<2)return '';
  pt=pt.slice(-30);
  var v=pt.map(function(p){return +p.kg;});if(goal)v.push(goal);
  var mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),rg=(mx-mn)||1,W=112,H=56,P=6;
  var y=function(k){return +(P+(H-2*P)*(1-(k-mn)/rg)).toFixed(1);},x=function(i){return +(P+(W-2*P)*i/(pt.length-1)).toFixed(1);};
  var punti=pt.map(function(p,i){return x(i)+','+y(+p.kg);});
  var area='M'+x(0)+','+H+' L'+punti.join(' L')+' L'+x(pt.length-1)+','+H+' Z';
  var ob=goal?'<line x1="0" x2="'+W+'" y1="'+y(goal)+'" y2="'+y(goal)+'" class="sp-ob"/>':'';
  return '<svg class="wg-spark" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" aria-hidden="true">'+
    '<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sp-g0"/><stop offset="1" class="sp-g1"/></linearGradient></defs>'+
    ob+'<path d="'+area+'" fill="url(#'+gid+')"/><polyline points="'+punti.join(' ')+'" class="sp-l"/>'+
    '<circle cx="'+x(pt.length-1)+'" cy="'+y(+pt[pt.length-1].kg)+'" r="3.5" class="sp-p"/></svg>';
}
// ── Ultimo allenamento: giorno, durata, volume, serie, record battuti in quell'allenamento ──
function _wUltimo(){
  var lista=_sessByDateDesc(),s=lista[0];
  if(!s)return _wGuscio('ultimo','<div class="wg-b"><div class="wg-big">Nessun allenamento</div><div class="wg-s">Qui vedrai il riepilogo dell’ultimo allenamento.</div></div>','','');
  var g=giornoAnyById(s.schedaId),serie=0,rec=0,vol=sessVolume(s);
  (s.esercizi||[]).forEach(function(e){
    serie+=(e.serie||[]).filter(function(x){return x.completata&&!x.warmup;}).length;
    // record: piu' del peso massimo fatto prima in quell'esercizio (la prima volta non conta), come a fine allenamento
    var cur=_esMax(e),prima=null,k=esKey(e.nome,e.presa||'');if(!(cur>0))return;
    lista.forEach(function(p){if(p===s||p.data>s.data)return;(p.esercizi||[]).forEach(function(x){
      if((e.esercizioId&&x.esercizioId===e.esercizioId)||esKey(x.nome,x.presa||'')===k){var m=_esMax(x);if(m>0&&(prima===null||m>prima))prima=m;}});});
    if(prima!==null&&cur>prima)rec++;
  });
  var volTxt=vol>=10000?fmtKg(Math.round(vol/100)/10)+'<span class="wg-u">t</span>':Math.round(vol).toLocaleString('it-IT')+'<span class="wg-u">kg</span>';
  var st=function(v,l){return '<div class="wg-st"><div class="wg-st-l">'+l+'</div><div class="wg-st-v">'+v+'</div></div>';};
  var corpo='<div class="wg-b"><div class="wg-un"><span class="row-dot" style="background:'+esc((g&&g.colore)||'#FF9F0A')+'"></span><span class="wg-un-t">'+esc((g&&g.nome)||'Allenamento')+'</span>'+
    (rec?'<span class="pill or">'+ic('trofeo')+(rec===1?'1 record':rec+' record')+'</span>':'')+'</div>'+
    '<div class="wg-sts">'+st((Math.round(+s.durata)||0)+'<span class="wg-u">min</span>','Durata')+st(volTxt,'Volume')+st(serie,'Serie')+'</div></div>';
  return _wGuscio('ultimo',corpo,relDate(s.data),'storico:'+s.id,true);
}
// ── Prossimo allenamento: il primo da fare questa settimana (o, a settimana completata, quello fatto da piu' tempo),
// con gli esercizi e il pulsante per iniziare ──
function _wProssimo(){
  var scheda=getScheda(),sow=ymd(_lunedi()),fatto={};
  if(!scheda.length)return _wGuscio('prossimo','<div class="wg-b"><div class="wg-s">Crea la tua scheda: qui vedrai l’allenamento da fare.</div></div>','','scheda',true);
  S.sessioni.forEach(function(s){if(s.data>=sow)fatto[s.schedaId]=1;});
  var g=scheda.find(function(x){return !fatto[x.id];}),extra=!g;
  if(extra)g=scheda.slice().sort(function(a,b){var la=lastSessForGiorno(a.id),lb=lastSessForGiorno(b.id);return (la?la.data:'')<(lb?lb.data:'')?-1:(la?la.data:'')>(lb?lb.data:'')?1:0;})[0];
  var es=g.esercizi||[],nEs=esPiatti(g).length,last=lastSessForGiorno(g.id);
  var righe=es.slice(0,4).map(function(e){
    var n=+e.serie||0,r=String(e.rep||'').trim(),v;
    if(e.tipo==='circuito'){var ng=+e.giri||0,nm=(e.esercizi||[]).length;v=ng+(ng===1?' giro':' giri')+' \u00B7 '+nm+(nm===1?' esercizio':' esercizi');}
    else if(isCardio(e))v=+e.minuti>0?esc(+e.minuti)+' min':'Cardio';
    else if(isStretch(e))v=esc(stRiassunto(e.minuti,_stVoci(e)))||'Stretching';
    else v=n?n+(r?' \u00D7 '+esc(r.replace(/,\s*/g,', ')):' serie'):'';
    return '<div class="wg-pe"><span class="wg-pe-n">'+esc(e.tipo==='circuito'?(e.nome||'Circuito'):isStretch(e)?(e.nome||ST_NOME):esLabel(e.nome,e.presa||''))+'</span>'+(v?'<span class="wg-pe-v">'+v+'</span>':'')+'</div>';
  }).join('')+(es.length>4?'<div class="wg-pe wg-pe-a">'+(es.length===5?'e un altro':'e altri '+(es.length-4))+'</div>':'');
  var corpo='<div class="wg-b"><div class="wg-un"><span class="row-dot" style="background:'+esc(g.colore||'#FF9F0A')+'"></span><span class="wg-un-t">'+esc(g.nome)+'</span></div>'+
    '<div class="wg-s">'+nEs+(nEs===1?' esercizio':' esercizi')+' · '+(last?'ultima volta '+relDate(last.data):'mai fatto')+'</div>'+
    (righe?'<div class="wg-pl">'+righe+'</div>':'')+
    '<button class="btn bp btn-lg wg-go" type="button" data-a="start-session" data-id="'+esc(g.id)+'">'+ic('play')+'Inizia</button></div>';
  return _wGuscio('prossimo',corpo,extra?'tutti fatti':'','');
}
// ── Esercizio in evidenza: il peso piu' alto di ogni allenamento (ultime 12 volte), scelto dal menu nel widget ──
// Esercizi allenati (nome e presa), dal piu' frequente negli ultimi 90 giorni
function _esElenco(){
  var da=ymd(new Date(Date.now()-90*864e5)),m={};
  S.sessioni.forEach(function(s){(s.esercizi||[]).forEach(function(e){
    if(!(_esMax(e)>0))return;var k=esKey(e.nome,e.presa||'');if(!k)return;
    if(!m[k])m[k]={key:k,nome:esLabel(e.nome,e.presa||''),n:0};if(s.data>=da)m[k].n++;});});
  return Object.keys(m).map(function(k){return m[k];}).sort(function(a,b){return b.n-a.n||a.nome.localeCompare(b.nome);});
}
function _wEsercizio(){
  var el=_esElenco();
  if(!el.length)return _wGuscio('esercizio','<div class="wg-b"><div class="wg-s">Quando avrai fatto qualche allenamento, qui vedrai come cresce il peso di un esercizio a scelta.</div></div>','','');
  var k=S.settings.homeEsercizio,sc=el.find(function(x){return x.key===k;})||el[0];
  var pt=[];
  _sessByDateDesc().forEach(function(s){if(pt.length>=12)return;var e=(s.esercizi||[]).find(function(x){return esKey(x.nome,x.presa||'')===sc.key;});
    var m=e?_esMax(e):0;if(m>0)pt.unshift({kg:m,data:s.data});});
  var ult=pt[pt.length-1],rec=0;pt.forEach(function(p){if(p.kg>rec)rec=p.kg;});
  var diff=pt.length>1?+(ult.kg-pt[0].kg).toFixed(2):null;
  var sel='<div class="wg-sel"><select aria-label="Esercizio da mostrare" onchange="homeEsercizio(this.value)">'+
    el.map(function(x){return '<option value="'+esc(x.key)+'"'+(x.key===sc.key?' selected':'')+'>'+esc(x.nome)+'</option>';}).join('')+'</select>'+
    '<span class="wg-sel-t" aria-hidden="true">'+esc(sc.nome)+'</span><span class="wg-sel-c" aria-hidden="true">'+ic('chevdown')+'</span></div>';
  var corpo='<div class="wg-b">'+sel+'<div class="wg-pb"><div class="wg-pv"><div class="wg-num">'+fmtKg(ult.kg)+'<span class="wg-u">kg</span></div>'+
    '<div class="wg-s">'+(diff===null?'Prima volta '+relDate(ult.data):diff?'<span class="hp-dv'+(diff>0?' gn':' rd')+'">'+(diff>0?'+':'−')+fmtKg(Math.abs(diff))+' kg</span> rispetto a '+relDate(pt[0].data):'Come '+relDate(pt[0].data))+'</div>'+
    (rec>ult.kg?'<div class="wg-s">Record '+fmtKg(rec)+' kg</div>':'')+'</div>'+_sparkline(pt,0,'wg-spe')+'</div></div>';
  return _wGuscio('esercizio',corpo,relDate(ult.data),'carichi:'+sc.key);
}
function homeEsercizio(k){S.settings.homeEsercizio=k;if(!salvaSicuro())return;var w=document.querySelector('#home-widgets .wg-esercizio');if(!w)return;
  var t=document.createElement('div');t.innerHTML=_wEsercizio();w.replaceWith(t.firstChild);}
// ── Volume settimanale: chili sollevati (peso x ripetizioni) in ognuna delle ultime 8 settimane ──
function _wVolume(){
  var lun=_lunedi(),sett=[];
  for(var i=7;i>=0;i--){var d=new Date(lun);d.setDate(lun.getDate()-7*i);var f=new Date(d);f.setDate(d.getDate()+7);sett.push({da:ymd(d),a:ymd(f),v:0});}
  S.sessioni.forEach(function(s){if(!s.data)return;var w=sett.find(function(x){return s.data>=x.da&&s.data<x.a;});if(w)w.v+=sessVolume(s);});
  var mx=Math.max.apply(null,sett.map(function(x){return x.v;})),ora=sett[7].v,prima=sett[6].v;
  if(!(mx>0))return _wGuscio('volume','<div class="wg-b"><div class="wg-s">Qui vedrai quanti chili sollevi ogni settimana (peso per ripetizioni delle serie fatte).</div></div>','','');
  var fmt=function(v){return v>=10000?fmtKg(Math.round(v/100)/10)+'<span class="wg-u">t</span>':Math.round(v).toLocaleString('it-IT')+'<span class="wg-u">kg</span>';};
  var conf=prima>0?Math.round((ora-prima)/prima*100):null;
  var barre=sett.map(function(x,i){return '<span class="wv-b'+(i===7?' ora':'')+(x.v>0?'" style="height:'+Math.max(5,Math.round(x.v/mx*100))+'%"':' zero"')+'></span>';}).join('');
  var corpo='<div class="wg-b"><div class="wg-num">'+fmt(ora)+'</div>'+
    '<div class="wg-s">'+(conf===null?'Questa settimana':'<span class="hp-dv'+(conf>0?' gn':conf<0?' rd':'')+'">'+(conf>0?'+':conf<0?'−':'')+Math.abs(conf)+'%</span> rispetto alla settimana scorsa')+'</div>'+
    '<div class="wv" role="img" aria-label="Volume delle ultime 8 settimane">'+barre+'</div><div class="wv-l"><span>7 settimane fa</span><span>Questa</span></div></div>';
  return _wGuscio('volume',corpo,'','volume',true);
}
// ── Record e obiettivi: ultimi record battuti e avanzamento verso i pesi obiettivo degli esercizi della scheda ──
function _wRecord(){
  var nomi={},cl={};
  (S.programmi||[]).forEach(function(p){(p.scheda||[]).forEach(function(g){esPiatti(g).forEach(function(e){if(e&&e.id){nomi[e.id]=e.nome;if(e.corpoLibero)cl[e.id]=1;}});});});
  (S.scheda||[]).forEach(function(g){esPiatti(g).forEach(function(e){if(e&&e.id&&!nomi[e.id])nomi[e.id]=e.nome;});});
  S.sessioni.forEach(function(s){(s.esercizi||[]).forEach(function(e){if(e.esercizioId&&!nomi[e.esercizioId])nomi[e.esercizioId]=e.nome;});});
  var rec=Object.keys(S.pr||{}).filter(function(k){return nomi[k]&&S.pr[k]&&+S.pr[k].peso>0;})
    .map(function(k){return {nome:nomi[k],peso:+S.pr[k].peso,data:String(S.pr[k].data||''),cl:!!cl[k]};})
    .sort(function(a,b){return a.data<b.data?1:a.data>b.data?-1:0;}).slice(0,3);
  var ob=[];
  getScheda().forEach(function(g){esPiatti(g).forEach(function(e){
    if(!(+e.obiettivo>0))return;
    var mx=Math.max(esRecordKg(esHistory(e.id,e.nome,e.presa)),(S.pr&&S.pr[e.id]&&+S.pr[e.id].peso)||0);
    ob.push({nome:e.nome,mx:mx,ob:+e.obiettivo,pct:Math.min(100,Math.round(mx/e.obiettivo*100))});
  });});
  ob.sort(function(a,b){return (a.pct>=100)-(b.pct>=100)||b.pct-a.pct;});ob=ob.slice(0,3);
  if(!rec.length&&!ob.length)return _wGuscio('record','<div class="wg-b"><div class="wg-s">Qui compariranno i record che batti e quanto ti manca ai pesi obiettivo che imposti negli esercizi della scheda.</div></div>','','progressi',true);
  var corpo='';
  if(rec.length)corpo+='<div class="wg-sub">Record recenti</div><div class="wg-b wg-rl">'+rec.map(function(r){
    return '<div class="wg-rr"><span class="wg-rr-m"><span class="wg-rr-n">'+esc(r.nome)+'</span>'+(r.data?'<span class="wg-rr-d">'+relDate(r.data)+'</span>':'')+'</span>'+
      '<span class="wg-rr-v">'+(r.cl?'+':'')+fmtKg(r.peso)+'<span class="wg-u">kg</span></span></div>';}).join('')+'</div>';
  if(ob.length)corpo+='<div class="wg-sub">Obiettivi</div><div class="wg-b wg-ol">'+ob.map(function(o){
    var ok=o.pct>=100;
    return '<div class="wg-ob"><div class="wg-ob-t"><span class="wg-ob-n">'+esc(o.nome)+'</span><span class="wg-ob-v'+(ok?' ok':'')+'">'+
      (ok?'Raggiunto':fmtKg(o.mx)+' / '+fmtKg(o.ob)+' kg')+'</span></div>'+
      '<div class="wg-bar'+(ok?' ok':'')+'" role="img" aria-label="'+o.pct+'% dell’obiettivo"><span style="width:'+o.pct+'%"></span></div></div>';}).join('')+'</div>';
  return _wGuscio('record',corpo,'','progressi',true);
}
// ── Riepilogo: settimane di fila con l'obiettivo settimanale (in evidenza), allenamenti della settimana e del mese ──
function _wRiepilogo(){
  var sow=ymd(_lunedi()),mese=today().slice(0,7),st=streakCount();
  var nS=S.sessioni.filter(function(s){return s.data>=sow;}).length,nM=S.sessioni.filter(function(s){return s.data&&s.data.startsWith(mese);}).length;
  var t=function(cls,icn,v,l){return '<div class="wg-tile '+cls+'"><span class="wg-tile-ic" aria-hidden="true">'+ic(icn)+'</span><div class="wg-tile-v">'+v+'</div><div class="wg-tile-l">'+l+'</div></div>';};
  return _wGuscio('riepilogo','<div class="wg-tiles" role="group" aria-label="Riepilogo">'+
    t('t-fl','flame',st,(st===1?'Settimana':'Settimane')+' di fila con l\u2019obiettivo')+t('t-wk','cal',nS,'Questa settimana')+t('t-mo','chart',nM,'Questo mese')+'</div>','','frequenza',true);
}
// ── Strumenti: calcolatori, come pulsanti grandi affiancati ──
function _wStrumenti(){
  return _wGuscio('strumenti','<div class="wg-tools">'+
    '<button class="wg-tool t-1rm" type="button" onclick="open1RMCalc()"><span class="wg-tool-ic" aria-hidden="true">'+ic('bolt')+'</span><span class="wg-tool-t">Massimale</span><span class="wg-tool-s">Calcolatore 1RM</span></button>'+
    '<button class="wg-tool t-imc" type="button" onclick="openBMICalc()"><span class="wg-tool-ic" aria-hidden="true">'+ic('scale')+'</span><span class="wg-tool-t">IMC</span><span class="wg-tool-s">Indice di massa corporea</span></button></div>','','');
}
var _W_DISEGNA={prossimo:_wProssimo,esercizio:_wEsercizio,volume:_wVolume,settimana:_wSettimana,giorni:_wGiorni,peso:_wPeso,ultimo:_wUltimo,record:_wRecord,riepilogo:_wRiepilogo,strumenti:_wStrumenti};
function renderHome(){
  try{
    // Programma attivo: mostrato solo se ce n'e' piu' di uno
    var _p=S.programmi&&S.programmi.find(function(p){return p.id===S.programmaAttivoId;});
    var _pb=document.getElementById('home-prog-badge');
    var _pl=document.getElementById('home-prog-label');
    if(_pb&&_pl){if(_p&&_p.nome&&S.programmi.length>1){_pl.textContent='Programma: '+_p.nome;_pb.style.display='block';}else{_pb.style.display='none';}}
    var d=new Date();
    var MM=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
    var titolo=document.getElementById('home-title');
    var sub=document.getElementById('home-sub');
    if(titolo)titolo.textContent=S.settings.nome?'Ciao, '+S.settings.nome:'Ciao';
    renderAvatar(document.getElementById('home-avatar'),S.settings.foto,S.settings.nome);
    if(sub)sub.textContent=GG_LUNGHI[d.getDay()]+' '+d.getDate()+' '+MM[d.getMonth()];
    if(typeof _bkHome==='function')_bkHome();   // promemoria del backup (Impostazioni › Backup)
    var el=document.getElementById('home-widgets');if(!el)return;
    var html='';
    homeWidgets().forEach(function(w){
      if(!w.on||_livBase()&&_wDef(w.id).av)return;   // widget di Avanzato: in Principiante non si vedono (restano scelti)
      try{html+=_W_DISEGNA[w.id]();}catch(e){console.error('widget '+w.id+':',e);}
    });
    el.innerHTML=html||'<div class="wg-vuota"><div class="wg-big">Nessun widget</div><div class="wg-s">Scegli cosa vedere nella Home con Modifica.</div></div>';
  }catch(err){console.error('renderHome error:',err);}
}
// Ridisegna solo il widget del peso (dopo una pesata registrata dalla Home)
function renderHomePeso(){
  var w=document.querySelector('#home-widgets .wg-peso');if(!w)return;
  var t=document.createElement('div');t.innerHTML=_wPeso();w.replaceWith(t.firstChild);
}
// Dove porta il tocco su un widget
function homeVai(dove){
  if(document.body.classList.contains('home-edit'))return;
  var TAB={calendario:'heatmap',frequenza:'frequenza',volume:'volume'};
  if(dove==='scheda'||dove==='peso'||dove==='progressi')go(dove);
  else if(TAB[dove]){
    go('progressi');var t=document.querySelector('[data-ptab="'+TAB[dove]+'"]');if(t)t.click();
  } else if(dove.indexOf('storico:')===0)openStoricoDetail(dove.slice(8));
  else if(dove.indexOf('carichi:')===0){
    go('progressi');var k=dove.slice(8),tc=document.querySelector('[data-ptab="esercizi"]');if(tc)tc.click();
    var sel=document.getElementById('prog-sel');if(sel&&[...sel.options].some(function(o){return o.value===k;})){sel.value=k;buildChart(k);}
  }
}

// ══ Elenco dei widget con interruttore e ≡ (foglio "Widget della Home" e Impostazioni › Home) ══
// subito: il foglio della Home applica ogni modifica subito; nelle Impostazioni vale con Salva
function _hwListaHTML(subito){
  return homeWidgets().map(function(w){
    var d=_wDef(w.id);
    // widget di Avanzato: la riga resta (ordine e scelta non si perdono) ma in Principiante non si vede
    return '<div class="cell hw-row wg-'+w.id+(d.av?(subito?' solo-av':' set-av'):'')+'" data-id="'+w.id+'"><span class="hw-ic" aria-hidden="true">'+ic(d.ic)+'</span>'+
      '<div class="cell-l"><div class="cell-t">'+d.nome+'</div><div class="cell-s">'+d.desc+'</div></div>'+
      '<label class="sw"><input type="checkbox"'+(w.on?' checked':'')+(subito?' onchange="homeWAccendi(\''+w.id+'\',this.checked)"':'')+' aria-label="Mostra '+esc(d.nome)+' nella Home"/><span class="sw-track"></span><span class="sw-thumb"></span></label>'+
      '<span class="grip hw-grip" aria-hidden="true"><svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg></span></div>';
  }).join('');
}
// Stato scelto in un elenco (Impostazioni: letto da Salva)
function _hwLeggi(cont){
  return [...cont.querySelectorAll('.hw-row')].map(function(r){var c=r.querySelector('input');return {id:r.dataset.id,on:!!(c&&c.checked)};});
}
function openHomeWidget(){
  var el=document.getElementById('home-w-list');if(!el)return;
  el.innerHTML=_hwListaHTML(true);openMo('mo-home');
}
function homeWAccendi(id,on){
  var l=homeWidgets();l.forEach(function(w){if(w.id===id)w.on=!!on;});_salvaWidget(l);renderHome();
}

// ══ Modifica nella Home: si tiene premuto un widget, i widget tremano; − lo toglie, trascinando si sposta ══
function homeEdit(on){
  on=!!on;
  if(on===document.body.classList.contains('home-edit'))return;
  document.body.classList.toggle('home-edit',on);
  var f=document.getElementById('home-fine');if(f)f.hidden=!on;
  if(on){if(navigator.vibrate)navigator.vibrate(30);var ae=document.activeElement;if(ae&&ae.blur)ae.blur();}
}
function homeWTogli(id){
  var l=homeWidgets();l.forEach(function(w){if(w.id===id)w.on=false;});_salvaWidget(l);
  var w=document.querySelector('#home-widgets .wg-'+id);
  if(w&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){w.classList.add('wg-via');setTimeout(renderHome,240);}else renderHome();
}
// Nuovo ordine (letto dalla pagina): i widget nascosti, che nella Home non ci sono, restano dove erano
function _salvaOrdine(ids){
  var l=homeWidgets(),pos={};ids.forEach(function(id,i){pos[id]=i;});
  var vis=l.filter(function(w){return pos[w.id]!==undefined;}).sort(function(a,b){return pos[a.id]-pos[b.id];});
  var k=0;_salvaWidget(l.map(function(w){return pos[w.id]!==undefined?vis[k++]:w;}));
}
// Spostamento dal vivo (Home ed elenchi): l'elemento segue il dito, gli altri si fanno da parte con un'animazione
var _rd=null;
function _rdInizia(el,y){
  _rd={el:el,cont:el.parentNode,lastY:y,off:y-el.getBoundingClientRect().top,sc:el.closest('.mb2')};
  el.classList.add('rd-lift');if(navigator.vibrate)navigator.vibrate(20);
  _rdMuovi(y);_rdTick();
}
function _rdMuovi(y){
  if(!_rd)return;_rd.lastY=y;
  var el=_rd.el,cont=_rd.cont,ct=cont.getBoundingClientRect().top;
  var altri=[...cont.children].filter(function(x){return x!==el;});
  var centro=y-_rd.off+el.offsetHeight/2;
  var nuovo=altri.filter(function(x){return ct+x.offsetTop+x.offsetHeight/2<centro;}).length;
  var ora=altri.filter(function(x){return el.compareDocumentPosition(x)&Node.DOCUMENT_POSITION_PRECEDING;}).length;
  if(nuovo!==ora){
    var prima=altri.map(function(x){return x.offsetTop;});
    cont.insertBefore(el,nuovo<altri.length?altri[nuovo]:null);
    altri.forEach(function(x,i){
      var d=prima[i]-x.offsetTop;if(!d)return;
      x.style.transition='none';x.style.transform='translateY('+d+'px)';x.getBoundingClientRect();
      x.style.transition='transform .22s cubic-bezier(.2,.8,.2,1)';x.style.transform='';
    });
  }
  el.style.transform='translateY('+(y-_rd.off-(ct+el.offsetTop))+'px)';
}
// vicino ai bordi la pagina (o il foglio) scorre da sola
function _rdTick(){
  if(!_rd)return;
  var y=_rd.lastY,top=_rd.sc?_rd.sc.getBoundingClientRect().top+60:90,bot=window.innerHeight-(_rd.sc?60:140),dy=0;
  if(y<top)dy=-Math.ceil((top-y)/7);else if(y>bot)dy=Math.ceil((y-bot)/7);
  if(dy){if(_rd.sc)_rd.sc.scrollTop+=dy;else window.scrollBy(0,dy);_rdMuovi(y);}
  requestAnimationFrame(_rdTick);
}
function _rdFine(){
  if(!_rd)return;
  var el=_rd.el,cont=_rd.cont;_rd=null;
  el.classList.remove('rd-lift');el.style.transition='transform .22s cubic-bezier(.2,.8,.2,1)';el.style.transform='';
  setTimeout(function(){el.style.transition='';[...cont.children].forEach(function(x){x.style.transition='';});},260);
  _sdBlockClick=Date.now()+700;
  if(cont.id==='home-widgets'||cont.id==='home-w-list'){
    _salvaOrdine([...cont.children].map(function(x){return x.dataset.w||x.dataset.id;}).filter(Boolean));
    if(cont.id==='home-w-list')renderHome();
  }
  // Impostazioni: l'ordine resta nell'elenco e si salva con Salva
}
// Tocchi (collegati da avvio.js): ≡ negli elenchi = si sposta subito. Home: tenere premuto un widget = modifica
// (tremano); in modifica, tenere premuto un widget lo sposta; un trascinamento subito fa scorrere la pagina
function _initHomeTouch(){
  var t=null;
  var annulla=function(){if(t){clearTimeout(t.timer);t=null;}};
  document.addEventListener('touchstart',function(e){
    annulla();
    if(e.touches.length!==1||_rd)return;
    var y=e.touches[0].clientY,x=e.touches[0].clientX;
    var grip=e.target.closest('.hw-list .hw-grip');
    if(grip){_rdInizia(grip.closest('.hw-row'),y);return;}
    var w=e.target.closest('#home-widgets .wg');
    if(!w||curPage!=='home'||e.target.closest('.wg-rm'))return;
    var edit=document.body.classList.contains('home-edit');
    if(!edit&&e.target.closest('input,textarea,select'))return;
    t={x:x,y:y,timer:setTimeout(function(){
      if(!t)return;var y0=t.y;t=null;
      if(edit)_rdInizia(w,y0);else{homeEdit(true);_sdBlockClick=Date.now()+700;}
    },edit?220:500)};
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(_rd){e.preventDefault();_rdMuovi(e.touches[0].clientY);return;}
    if(!t)return;
    var m=e.touches[0];if(Math.abs(m.clientX-t.x)>8||Math.abs(m.clientY-t.y)>8)annulla();
  },{passive:false});
  var fine=function(){annulla();if(_rd)_rdFine();};
  document.addEventListener('touchend',fine,{passive:true});
  document.addEventListener('touchcancel',fine,{passive:true});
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
