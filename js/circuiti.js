// GymBoard — Cardio e circuiti durante l'allenamento (nella scheda sono in scheda.js)
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// CARDIO E CIRCUITI NELL'ALLENAMENTO
// ══════════════════════════════════════════
// Cardio: minuti e parametri da fare (dalla scheda); si scrivono solo i valori diversi, poi "Fatto".
// Impostazioni › Allenamento › "Cardio con minuti e parametri" spento: solo "Fatto".
function _cardioSess(e){
  var h=esHistory(e.id,e.nome,''),ult=null;
  for(var i=0;i<h.length;i++){if(isCardio(h[i].ex)&&h[i].ex.completata){ult={data:h[i].sess.data,testo:_cardioTesto(h[i].ex)};break;}}
  return {esercizioId:e.id,nome:e.nome,presa:'',tipo:'cardio',minutiPrevisti:+e.minuti||0,minuti:'',
    parametri:(e.parametri||[]).map(function(p){return {nome:String(p.nome||''),unita:String(p.unita||''),previsto:p.valore==null?'':String(p.valore),valore:''};}),
    completata:false,serie:[],nota:e.note||'',ultima:ult};
}
// Fatto: i valori scritti, oppure quelli della scheda se lasciati vuoti
function _cardioTesto(e){
  var min=(e.minuti!==''&&e.minuti!=null)?+e.minuti:(+e.minutiPrevisti||0);
  return cardioRiassunto(min,(e.parametri||[]).map(function(p){return {nome:p.nome,unita:p.unita,valore:(p.valore!==''&&p.valore!=null)?p.valore:p.previsto};}));
}
function cardioHTML(e,ei){
  var chiudi=_imp('esChiudibili')!==false,ch=chiudi&&!!e.chiuso,fatto=!!e.completata,conPar=_imp('cardioParametri')!==false;
  var piano=cardioRiassunto(e.minutiPrevisti,(e.parametri||[]).map(function(p){return {nome:p.nome,unita:p.unita,valore:p.previsto};}));
  var stato=fatto?'<span class="ex-st ok">'+ic('check')+'Fatto</span>':'<span class="ex-st todo">Da fare</span>';
  var h='<div class="ex-card cardio'+(ch?' chiuso':'')+'" id="sess-es-'+ei+'">'+
    '<div class="ex-head"><div class="ex-hw'+(chiudi?' ex-tg':'')+'"'+(chiudi?' role="button" tabindex="0" data-a="toggle-es" data-ei="'+ei+'" aria-expanded="'+(!ch)+'" aria-label="'+esc(e.nome)+(ch?', chiuso: tocca per aprire':', tocca per chiudere')+'"':'')+'>'+
      '<div class="ex-title">'+(chiudi?'<span class="ex-chev" aria-hidden="true">'+ic('chevdown')+'</span>':'')+(fatto&&!ch?'<span class="ok">'+ic('check')+'</span> ':'')+esc(e.nome)+
        '<span class="pill cd">'+ic('cuore')+'Cardio</span></div>'+
      '<div class="ex-sub">'+(ch?stato:'')+(piano?'<span>'+esc(piano)+'</span>':'')+'</div></div></div>';
  if(e.ultima)h+='<div class="ultima"><div class="ultima-h">Ultima volta<span> · '+relDate(e.ultima.data)+'</span></div><div class="cd-ult">'+esc(e.ultima.testo||'Fatto')+'</div></div>';
  if(conPar){
    var dis=fatto?' disabled':'';
    h+='<div class="cells cd-in">'+
      '<label class="cell cell-in"><span class="cell-t">Minuti</span><span class="cell-fw"><input class="cell-fi num" type="number" inputmode="numeric" min="0" max="600" value="'+esc(e.minuti)+'" placeholder="'+esc(e.minutiPrevisti||'0')+'" data-ei="'+ei+'" data-k="-1" data-ev="input:cardio-valore" aria-label="Minuti fatti"'+dis+'/><span class="cell-u">min</span></span></label>'+
      (e.parametri||[]).map(function(p,k){
        return '<label class="cell cell-in"><span class="cell-t">'+esc(p.nome)+'</span><span class="cell-fw"><input class="cell-fi num" type="text" inputmode="decimal" maxlength="12" value="'+esc(p.valore)+'" placeholder="'+esc(p.previsto||'–')+'" data-ei="'+ei+'" data-k="'+k+'" data-ev="input:cardio-valore" aria-label="'+esc(p.nome)+(p.unita?' in '+esc(p.unita):'')+'"'+dis+'/>'+
          (p.unita?'<span class="cell-u">'+esc(p.unita)+'</span>':'')+'</span></label>';}).join('')+
      '</div>'+(fatto?'':'<div class="cd-hint">In grigio i valori della scheda: se li hai fatti così, non serve scriverli.</div>');
  }
  h+='<button class="cd-fatto'+(fatto?' on':'')+'" type="button" data-a="toggle-cardio" data-ei="'+ei+'" aria-pressed="'+fatto+'">'+ic('check')+(fatto?'Fatto':'Segna come fatto')+'</button>'+
    '<textarea class="ex-notes" rows="1" placeholder="Aggiungi una nota" aria-label="Note su '+esc(e.nome)+'" data-ei="'+ei+'" data-ev="input:nota-es">'+esc(e.nota||'')+'</textarea>'+_togliHTML(ei)+'</div>';
  return h;
}
function updCardio(ei,k,v){
  var e=_sess&&_sess.esercizi[ei];if(!e)return;v=String(v==null?'':v).trim();
  if(k<0)e.minuti=v===''?'':String(Math.max(0,Math.min(600,Math.round(+v||0))));else if(e.parametri&&e.parametri[k])e.parametri[k].valore=v.slice(0,12);
}
function toggleCardio(ei){
  var e=_sess&&_sess.esercizi[ei];if(!e||!isCardio(e))return;
  e.completata=!e.completata;if(navigator.vibrate)navigator.vibrate(30);
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;
  quickSaveSession();renderSessionPage();if(sc)sc.scrollTop=sy;
  if(e.completata)_autoChiudi(e);
}

// Circuito: gli esercizi si fanno un giro alla volta, nell'ordine; ogni esercizio ha una serie per giro.
// Finita una serie parte la pausa tra gli esercizi; finito il giro, la pausa di fine giro.
var _giriAperti={},_tempo=null;
function _circRange(ei){
  var L=_sess.esercizi,c=L[ei]&&L[ei].circuito;if(!c)return null;
  var a=ei,b=ei;
  while(a>0&&L[a-1].circuito&&L[a-1].circuito.id===c.id)a--;
  while(b<L.length-1&&L[b+1].circuito&&L[b+1].circuito.id===c.id)b++;
  return {a:a,b:b+1,c:c};
}
// serie a ogni giro di un esercizio del circuito (es. squat 3x3: 3); la serie si e' del giro floor(si/n)
function _nGiro(e){return Math.max(1,+e.serieGiro||1);}
function _circGiri(r){var n=0;for(var i=r.a;i<r.b;i++){var e=_sess.esercizi[i];n=Math.max(n,Math.ceil(e.serie.length/_nGiro(e)));}return n;}
// prossima serie da fare: nel primo giro non finito, esercizio dopo esercizio, serie dopo serie
function _circProssima(r){
  var gg=_circGiri(r);
  for(var g=0;g<gg;g++)for(var i=r.a;i<r.b;i++){var e=_sess.esercizi[i],n=_nGiro(e);
    for(var j=0;j<n;j++){var s=e.serie[g*n+j];if(s&&!s.completata)return {ei:i,si:g*n+j,g:g};}}
  return null;
}
function _giroFatto(r,g){
  for(var i=r.a;i<r.b;i++){var e=_sess.esercizi[i],n=_nGiro(e);for(var j=0;j<n;j++){var s=e.serie[g*n+j];if(s&&!s.completata)return false;}}
  return true;
}
function circuitoHTML(r){
  var L=_sess.esercizi,c=r.c,chiudi=_imp('esChiudibili')!==false,ch=chiudi&&!!L[r.a].chiuso,giri=_circGiri(r),nx=_circProssima(r),tot=0,fatte=0;
  for(var i=r.a;i<r.b;i++){tot+=L[i].serie.length;fatte+=L[i].serie.filter(function(s){return s.completata;}).length;}
  var stato=!nx?'<span class="ex-st ok">'+ic('check')+'Completato</span>':fatte?'<span class="ex-st part">Giro '+(nx.g+1)+' di '+giri+'</span>':'<span class="ex-st todo">Da fare</span>';
  var h='<div class="ex-card circ'+(ch?' chiuso':'')+'" id="sess-circ-'+r.a+'">'+
    '<div class="ex-head"><div class="ex-hw'+(chiudi?' ex-tg':'')+'"'+(chiudi?' role="button" tabindex="0" data-a="toggle-es" data-ei="'+r.a+'" aria-expanded="'+(!ch)+'" aria-label="'+esc(c.nome)+(ch?', chiuso: tocca per aprire':', tocca per chiudere')+'"':'')+'>'+
      '<div class="ex-title">'+(chiudi?'<span class="ex-chev" aria-hidden="true">'+ic('chevdown')+'</span>':'')+'<span class="circ-ic" aria-hidden="true">'+ic('ciclo')+'</span>'+esc(c.nome||'Circuito')+'</div>'+
      '<div class="ex-sub">'+(ch||fatte?stato:'')+'<span>'+esc(_circInfo({giri:giri,pausaEs:c.pausaEs,pausaUguale:c.pausaUguale,pausaGiro:c.pausaGiro}))+'</span></div></div></div>'+
    '<div class="ex-prog" aria-hidden="true"><div style="width:'+(tot?Math.round(fatte/tot*100):0)+'%"></div></div>';
  for(var si=0;si<giri;si++){
    var fatto=_giroFatto(r,si),key=c.id+':'+si,ora=!!nx&&nx.g===si;
    var aperto=_giriAperti[key]!==undefined?_giriAperti[key]:ora;
    h+='<button class="ci-gh'+(aperto?' aperto':'')+'" type="button" data-a="ci-giro" data-id="'+esc(key)+'" aria-expanded="'+aperto+'">'+
      '<span class="ci-gh-t">Giro '+(si+1)+'</span>'+
      (fatto?'<span class="ci-gh-s ok">'+ic('check')+'Fatto</span>':ora?'<span class="ci-gh-s ora">Adesso</span>':'')+
      '<span class="ci-gh-c" aria-hidden="true">'+ic('chevdown')+'</span></button>';
    if(!aperto)continue;
    h+='<div class="ci-giro">';
    for(var k=r.a;k<r.b;k++){
      var e=L[k],n=_nGiro(e),tempo=e.modo==='tempo',righe='';
      for(var j=0;j<n;j++){
        var q=si*n+j,s=e.serie[q];if(!s)continue;
        var et=n>1?j+1:k-r.a+1;   // piu' serie: il numero della serie; una sola: il posto nel circuito
        righe+=tempo?_tempoRigaHTML(k,q,s,e,et):setRowHTML(k,q,s,(e.lastSerie&&e.lastSerie[q])||null,String((e.target&&e.target.rep)||'').trim(),et);
      }
      if(!righe)continue;
      var qui=!!nx&&nx.ei===k&&nx.g===si;
      h+='<div class="ci-es'+(qui?' ora':'')+'"><div class="ci-es-t"><span class="ci-es-n">'+esc(esLabel(e.nome,e.presa||''))+'</span>'+
        '<span class="ci-es-p">'+(n>1?n+' \u00D7 ':'')+(tempo?(+e.secPrevisti||0)+' s':esc((e.target&&e.target.rep)||'')+' rip.')+'</span></div>'+righe+'</div>';
    }
    h+='</div>';
  }
  return h+'<button class="add-set" data-a="ci-add-giro" data-ei="'+r.a+'">'+ic('plus')+'Aggiungi giro</button>'+_togliHTML(r.a)+'</div>';
}
// Serie a tempo: peso (facoltativo), secondi, conto alla rovescia, spunta
function _tempoRigaHTML(ei,si,s,e,etich){
  var done=!!s.completata,run=!!_tempo&&_tempo.ei===ei&&_tempo.si===si,last=(e.lastSerie&&e.lastSerie[si])||null,dis=done?' disabled':'';
  return '<div class="set-row-swipe ci-tempo'+(done?' done':'')+'" data-ei="'+ei+'" data-si="'+si+'" id="set-row-'+ei+'-'+si+'">'+
    '<div class="set-n'+(done?' done':'')+'">'+etich+'</div>'+
    '<input type="text" class="set-inp" data-kg data-dec data-ei="'+ei+'" data-si="'+si+'" value="'+esc(_kgIn(s.peso))+'" placeholder="'+esc(_lastKg(last))+'" inputmode="decimal" autocomplete="off" aria-label="Peso, '+esc(e.nome)+', giro '+(Math.floor(si/_nGiro(e))+1)+'" data-ev="input:serie-peso"'+dis+'/>'+
    '<input type="text" class="set-inp" value="'+esc(s.sec==null?'':s.sec)+'" placeholder="'+(+e.secPrevisti||0)+' s" inputmode="numeric" pattern="[0-9]*" autocomplete="off" aria-label="Secondi, '+esc(e.nome)+', giro '+(Math.floor(si/_nGiro(e))+1)+'" data-ei="'+ei+'" data-si="'+si+'" data-ev="input:serie-sec"'+dis+'/>'+
    '<button class="set-w ci-play'+(run?' run':'')+'" type="button" id="ci-play-'+ei+'-'+si+'" data-a="ci-tempo" data-ei="'+ei+'" data-si="'+si+'" aria-label="'+(run?'Ferma il tempo':'Avvia '+(+e.secPrevisti||0)+' secondi')+'"'+dis+'>'+(run?fmtMinSec(Math.max(0,Math.ceil((_tempo.end-Date.now())/1000))):ic('play'))+'</button>'+
    '<button class="set-chk'+(done?' on':'')+'" data-a="toggle-set" data-ei="'+ei+'" data-si="'+si+'" aria-pressed="'+(done?'true':'false')+'" aria-label="'+esc(e.nome)+', giro '+(Math.floor(si/_nGiro(e))+1)+(done?' fatto':' da fare')+'">'+ic('check')+'</button>'+
  '</div>';
}
function ciGiro(key){
  var p=key.lastIndexOf(':'),cid=key.slice(0,p),si=+key.slice(p+1),ei=_sess.esercizi.findIndex(function(e){return e.circuito&&e.circuito.id===cid;});
  if(ei<0)return;var r=_circRange(ei),nx=_circProssima(r);
  var aperto=_giriAperti[key]!==undefined?_giriAperti[key]:(!!nx&&nx.g===si);
  _giriAperti[key]=!aperto;
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;renderSessionPage();if(sc)sc.scrollTop=sy;
}
function ciAggiungiGiro(ei){
  var r=_circRange(ei);if(!r)return;var g=_circGiri(r);
  for(var i=r.a;i<r.b;i++){var e=_sess.esercizi[i];while(e.serie.length<(g+1)*_nGiro(e))e.serie.push({rep:'',peso:'',completata:false,warmup:false,drops:[]});e.chiuso=false;}
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;quickSaveSession();renderSessionPage();if(sc)sc.scrollTop=sy;
}
// Dopo una serie del circuito: pausa tra gli esercizi, o di fine giro; a circuito finito come dopo l'ultima serie
// (tipo della pausa: un tempo scelto nella barra mentre scorre vale anche per le prossime dello stesso tipo)
function _circDopo(ei,si){
  var r=_circRange(ei);if(!r)return;
  var c=r.c,nx=_circProssima(r),sec,tipo;
  // pausa dopo questo esercizio (uguale per tutti o sua), oppure quella di fine giro
  var pe=_sess.esercizi[ei].pausaDopo;
  if(nx){
    if(_giroFatto(r,Math.floor(si/_nGiro(_sess.esercizi[ei])))){sec=c.pausaGiro;tipo='circ:giro';}
    else if(pe!=null){sec=+pe;tipo='circ:dopo';}
    else{sec=c.pausaEs;tipo='circ:es';}
  }
  else{if(_imp('autoTimerLastEx')===false){_fermaTimer();return;}sec=c.pausaGiro||_lastPreset;tipo=+c.pausaGiro?'circ:giro':'';}
  if(+sec>0)startExTimer(ei,+sec,tipo);else _fermaTimer();
  if(nx){var row=document.getElementById('set-row-'+nx.ei+'-'+nx.si);if(row){var b=row.getBoundingClientRect();if(b.top<160||b.bottom>window.innerHeight-20)row.scrollIntoView({block:'center',behavior:'smooth'});}}
}
// Pausa che partira' dopo la serie nx del circuito, quando verra' segnata (stessa regola di _circDopo): {sec, tipo};
// null se a circuito finito non parte nessun recupero
function _circPausa(r,nx){
  var L=_sess.esercizi,c=r.c,altre=false,giro=false;
  for(var i=r.a;i<r.b;i++){
    var n=_nGiro(L[i]);
    L[i].serie.forEach(function(s,si){
      if(s.completata||(i===nx.ei&&si===nx.si))return;
      altre=true;if(Math.floor(si/n)===nx.g)giro=true;
    });
  }
  if(!altre){
    if(_imp('autoTimerLastEx')===false)return null;
    return +c.pausaGiro?{sec:+c.pausaGiro,tipo:'circ:giro'}:{sec:_lastPreset,tipo:''};
  }
  if(!giro)return {sec:+c.pausaGiro||0,tipo:'circ:giro'};
  var pe=L[nx.ei].pausaDopo;
  return pe!=null?{sec:+pe,tipo:'circ:dopo'}:{sec:+c.pausaEs||0,tipo:'circ:es'};
}
// Pausa del circuito scelta nella barra: vale per il resto dell'allenamento. Pausa uguale per tutti: per tutti gli
// esercizi del circuito; pause diverse: solo per quella dell'esercizio
function _circPausaCambia(ei,tipo,sec){
  var r=_circRange(ei);if(!r)return;
  var L=_sess.esercizi,uguale=!r.c||r.c.pausaUguale!==false;
  for(var i=r.a;i<r.b;i++){
    var c=L[i].circuito;
    if(tipo==='circ:giro'){if(c)c.pausaGiro=sec;}
    else if(tipo==='circ:es'||uguale){if(c)c.pausaEs=sec;if(L[i].pausaDopo!=null)L[i].pausaDopo=sec;}
  }
  if(tipo==='circ:dopo')L[ei].pausaDopo=sec;
}
// Esercizio a tempo: tocco = conto alla rovescia (la pausa in corso si ferma); di nuovo = ferma e tiene il tempo fatto.
// Allo zero: bip, e i secondi vanno nel campo; la serie si segna con la spunta.
function ciTempo(ei,si){
  var e=_sess&&_sess.esercizi[ei],s=e&&e.serie[si];if(!s||s.completata)return;
  if(_tempo&&_tempo.ei===ei&&_tempo.si===si)return _tempoFine(true);
  if(_tempo){if(_tempo.st)_stTempoStop();else _tempoFine(true);}   // stretching: stretching.js
  _fermaTimer();
  var tot=Math.max(1,+e.secPrevisti||+s.sec||30);
  _tempoAvvia({ei:ei,si:si,tot:tot,start:Date.now(),end:Date.now()+tot*1000});
  quickSaveSession();   // se l'app si chiude, riprendendo l'allenamento il conto continua (_riprendiTempo)
}
// Conto alla rovescia di circuiti e stretching (v65): come il recupero, avvisa anche a telefono bloccato (_avvisoOra in
// recupero.js) e resta nella bozza dell'allenamento
function _tempoAvvia(t){
  _tempo=t;t.iv=setInterval(t.st?_stTick:_tempoTick,250);
  _acquireWakeLock();_ntfySync();
  if(!t.st)_tempoTick();
}
// Fermato o finito: lo schermo puo' spegnersi (se non scorre un recupero) e l'avviso programmato non suona
function _tempoVia(){
  if(!_tempo)return;clearInterval(_tempo.iv);_tempo=null;
  if(!_restRunning)_releaseWakeLock();
  _ntfySync();
}
// Nome per la notifica: esercizio del circuito, o voce dello stretching
function _tempoNome(t){
  var e=_sess&&_sess.esercizi[t.ei],v=t.st&&e?_stVoci(e)[t.si]:null;
  return e?(v&&v.nome)||e.nome||'':'';
}
// Tempo che manca sul pulsante; la notifica si controlla una volta al secondo
function _tempoVedi(t){
  var rest=Math.max(0,Math.ceil((t.end-Date.now())/1000)),b=document.getElementById('ci-play-'+t.ei+'-'+t.si);
  if(b){b.classList.add('run');b.textContent=fmtMinSec(rest);}
  if(rest!==t.vis){t.vis=rest;_ntfySync();}
  return rest;
}
function _tempoTick(){if(_tempo&&_tempoVedi(_tempo)<=0)_tempoFine(false);}
// Fine del tempo o di un lato: bip (non se suona gia' la notifica) e vibrazione; niente se l'app era chiusa (zitto)
function _tempoBip(t,fine,vibra){
  if(t.zitto)return;
  try{_timerEndBeep(fine);}catch(x){}
  if(navigator.vibrate)navigator.vibrate(vibra);
}
// Allenamento ripreso dopo la chiusura dell'app: il conto continua dall'ora giusta; se nel frattempo e' finito si
// chiude come sempre, senza bip (a telefono bloccato ha gia' suonato la notifica)
function _riprendiTempo(t){
  try{
    var e=t&&_sess.esercizi[t.ei],x=e&&(t.st?_stVoci(e)[t.si]:e.serie[t.si]);
    if(!x||x.fatto||x.completata||!(+t.end>0&&+t.tot>0)||(t.st?!isStretch(e):e.modo!=='tempo'))return;
    var c=Object.assign({},t,{vis:-1}),now=Date.now();
    if(c.st&&c.lato<c.lati&&c.end<=now){c.lato++;c.end+=c.tot*1000;}   // primo lato finito ad app chiusa: si e' nel secondo
    c.zitto=c.end<=now;
    _tempoAvvia(c);if(_tempo)_ridisegnaFermo();
  }catch(err){console.error('riprendi tempo:',err);}
}
function _tempoFine(fermato){
  var t=_tempo;if(!t)return;_tempoVia();
  var e=_sess&&_sess.esercizi[t.ei],s=e&&e.serie[t.si];
  if(s&&!s.completata)s.sec=String(fermato?Math.min(t.tot,Math.round((Date.now()-t.start)/1000)):t.tot);
  if(!fermato)_tempoBip(t,t.end,[200,100,200]);
  var sc=document.getElementById('pg-session'),sy=sc?sc.scrollTop:0;quickSaveSession();renderSessionPage();if(sc)sc.scrollTop=sy;
  var ck=document.querySelector('#set-row-'+t.ei+'-'+t.si+' .set-chk');if(ck&&!fermato)ck.classList.add('pronto');
}
