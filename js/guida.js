// GymBoard — Esempi delle opzioni e Guida (v52)
// 1) Impostazioni: il pulsante ⓘ accanto a un'opzione apre un foglio con l'esempio dell'opzione spenta e accesa
//    (INF: titolo, scelte, anteprima disegnata con le classi vere dell'app, spiegazione, domanda della Guida collegata).
//    Il foglio non cambia l'opzione: parte dalla scelta che si vede adesso nelle Impostazioni.
// 2) Impostazioni › Guida: domande e risposte per argomento (GUIDA, in fondo al file), con la ricerca.
// Caricato dopo impostazioni.js (usa setPnl, SET_PNL) e prima di avvio.js (che collega data-a="inf").

// ══════════════════════════════════════════
// ANTEPRIME: pezzi dell'app con dati d'esempio (non si toccano: il riquadro e' inert)
// ══════════════════════════════════════════
function _gpRiga(n,kg,rep,st,ph){
  // st: 'v' vuota (numeri in grigio), 's' scritta, 'f' fatta; ph = [peso, ripetizioni] in grigio
  var f=st==='f',p=ph||['kg','8-10'],foc=st==='k';
  return '<div class="set-row-swipe'+(f?' done':'')+'"><div class="set-n'+(f?' done':'')+'">'+n+'</div>'+
    '<input type="text" class="set-inp'+(foc?' gp-foc':'')+'" readonly tabindex="-1" value="'+(st==='v'||foc?'':esc(kg))+'" placeholder="'+esc(p[0])+'"'+(f?' disabled':'')+'>'+
    '<input type="text" class="set-inp" readonly tabindex="-1" value="'+(st==='v'||foc?'':esc(rep))+'" placeholder="'+esc(p[1])+'"'+(f?' disabled':'')+'>'+
    '<span class="set-chk'+(f?' on':'')+'">'+ic('check')+'</span></div>';
}
var _GP_HDR='<div class="set-hdr"><span>Serie</span><span>kg</span><span>Rip.</span><span></span></div>';
function _gpUltima(arr,copia,min){
  return '<div class="ultima"><div class="ultima-h">Ultima volta<span> · 4 giorni fa</span></div><div class="ultima-v">'+
    arr.map(function(x){var t=copia?'button':'span';return '<'+t+(copia?' type="button" tabindex="-1"':'')+' class="ultima-c">'+x[0]+'<i> × </i>'+x[1]+'</'+t+'>';}).join('')+'</div>'+(min?'<div class="ci-min"><span class="ci-pill"><span class="ci-ic">'+ic('check')+'</span>Minimo raggiunto<span class="ci-i">'+ic('info')+'</span></span></div>':'')+'</div>';
}
// esercizio in allenamento: o = {chiuso, fatte, tot, ultima, copia, righe, rec, sub, rip: 'min' | 'max' (Minimo o Obiettivo raggiunto)}
function _gpEs(nome,o){
  var tot=o.tot||3,fatte=o.fatte||0,tutte=fatte===tot,ch=!!o.chiuso;
  var stato=tutte?'<span class="ex-st ok">'+ic('check')+'Completato</span>':fatte?'<span class="ex-st part">'+fatte+' di '+tot+' serie fatte</span>':'<span class="ex-st todo">Da fare</span>';
  var sub=ch?stato+'<span>'+(o.sub||'3 × 8-10')+'</span>':'<span>'+(o.sub||'3 × 8-10')+'</span>'+(fatte?'<span><b>'+fatte+' di '+tot+'</b> fatte</span>':'')+(o.rec?'<span>Record '+o.rec+' kg</span>':'');
  return '<div class="ex-card'+(ch?' chiuso':'')+'"><div class="ex-head"><div class="ex-hw ex-tg"><div class="ex-title"><span class="ex-chev">'+ic('chevdown')+'</span>'+
    (tutte&&!ch?'<span class="ok">'+ic('check')+'</span> ':'')+esc(nome)+'</div><div class="ex-sub">'+sub+'</div></div><span class="icon-btn">'+ic('pencil')+'</span></div>'+
    '<div class="ex-prog"><div style="width:'+Math.round(fatte/tot*100)+'%"></div></div>'+
    (ch?'':(o.ultima?_gpUltima(o.ultima,o.copia,o.rip==='min'):'')+(o.rip==='max'?'<div class="can-inc"><span class="ci-ic">'+ic('check')+'</span><span><b>Obiettivo raggiunto</b><span class="ci-s">L’ultima volta tutte le ripetizioni previste: valuta un aumento</span></span></div>':'')+(o.righe?_GP_HDR+o.righe.join(''):''))+'</div>';
}
var _GP_REC='<span class="rest-lbl">'+ic('timer')+'Recupero</span>';
function _gpBarFerma(t,tempi){
  return '<div class="rest-bar idle'+(tempi?' aperta':'')+'"><div class="rest-mini">'+_GP_REC+'<span class="rest-t"><span class="ms-v">'+t+'</span><span class="rest-c">'+ic('chevdown')+'</span></span>'+
    '<span class="rest-go">Avvia</span></div>'+(tempi?_gpTempi(t):'')+'</div>';
}
function _gpTempi(sel){
  return '<div class="rest-presets">'+['30 s','45 s','1 min','1:30','2 min','3 min'].map(function(x){return '<span class="rest-preset-btn'+(x===sel?' sel':'')+'">'+x+'</span>';}).join('')+'</div>';
}
function _gpBarCorre(t){
  var str=_restStretta(),ch='<span class="rest-c">'+ic('chevdown')+'</span>';
  return '<div class="rest-bar running'+(str?' stretta':'')+'"><div class="rest-main">'+
    (str?'<span class="rest-num running"><span>'+t+'</span>'+ch+'</span>':'<div class="rest-num running">'+t+'</div>')+
    '<div class="rest-actions"><span class="rest-adj">−15</span><span class="rest-toggle-btn running">Pausa</span><span class="rest-adj">+15</span></div></div>'+
    (str?'':'<div class="rest-row2">'+_gpTempi('2 min')+
    '<span class="rest-adj sm">'+ic('skip')+'<span class="rest-tx">Salta</span></span><span class="rest-adj sm">'+ic('expand')+'<span class="rest-tx">Schermo intero</span></span></div>')+
    '<div class="rest-prog-track"><div class="rest-prog-fill" style="width:92%;background:var(--or)"></div></div></div>';
}
// Home, widget "Allenamenti della settimana"
var _GP_GIORNI=[['Petto e tricipiti','#f97316',0,'4 esercizi · ultima volta 4 giorni fa'],['Schiena e bicipiti','#8b5cf6',1,''],['Gambe','#10b981',0,'2 esercizi · ultima volta 6 giorni fa']];
function _gpSettimana(dividi,dett){
  var riga=function(g){
    var sub=g[2]?'<span class="ok">Fatto oggi</span>':dett?g[3]:'';
    return '<div class="row wk-row'+(g[2]?' fatto':'')+'"><span class="row-dot" style="background:'+g[1]+'"></span><span class="row-main"><span class="row-t">'+g[0]+'</span>'+
      (sub?'<span class="row-s">'+sub+'</span>':'')+'</span><span class="row-play">'+ic('play')+'</span></div>';};
  var lista=function(t,a){return (t?'<div class="wg-sub">'+t+'</div>':'')+'<div class="wg-list">'+a.map(riga).join('')+'</div>';};
  var corpo=dividi?lista('Da fare',_GP_GIORNI.filter(function(g){return !g[2];}))+lista('Già fatti',_GP_GIORNI.filter(function(g){return g[2];})):lista('',_GP_GIORNI);
  return '<section class="wg wg-settimana"><div class="wg-tr"><div class="wg-in"><div class="wg-h"><span class="wg-ic">'+ic('play')+'</span><span class="wg-t">Allenamenti</span>'+
    '<span class="wg-chev">'+ic('chev')+'</span></div>'+corpo+'</div></div></section>';
}
// Scheda, un giorno
function _gpGiorno(inizia,fatti){
  var stato='Da fare'+(inizia?' questa settimana':'');
  var es=[['Panca piana','3 × 8-10, recupero 2 min'],['Croci ai cavi','3 × 12']];
  return '<section class="day'+(inizia?' con-go':'')+'"><div class="day-h"><h2 class="day-hh"><span class="day-tg"><span class="day-chev">'+ic('chevdown')+'</span>'+
    '<span class="row-dot" style="background:#f97316"></span><span class="day-hm"><span class="day-t">Petto e tricipiti</span><span class="day-s">'+(fatti&&!inizia?stato+' · ':'')+'4 esercizi</span></span></span></h2>'+
    '<span class="icon-btn">'+ic('pencil')+'</span></div><div class="list">'+
    (inizia?'<div class="row day-start"><span class="row-play">'+ic('play')+'</span><span class="row-main"><span class="row-t">Inizia allenamento</span>'+(fatti?'<span class="row-s">'+stato+'</span>':'')+'</span></div>':'')+
    es.map(function(e){return '<div class="row ex-row"><span class="row-main"><span class="row-t">'+e[0]+'</span><span class="row-s">'+e[1]+'</span></span>'+
      '<span class="grip"><svg class="i" viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg></span></div>';}).join('')+'</div></section>';
}
// pannello + e − (foglio dal basso, come in allenamento)
// scrivi = il peso pronto da scrivere (come all'apertura, con la tastiera): riquadro arancione, numero in grigio
// mod: "Modifica il numero" accesa (il numero resta scritto nel campo, il cursore in fondo)
// passo = scritta sotto “Peso” (di base “± 1 kg”); nome = esercizio (di base Panca piana)
function _gpPm(kg,mezzo,mezzoOn,scrivi,mod,segna,passo,nome){
  var riga=function(c,l,s,v){
    var ed=scrivi&&c==='kg';
    return '<div class="pm-row"><div class="pm-l"><span>'+l+'</span><small>'+s+'</small>'+(c==='kg'&&mezzo?'<span class="pm-mezzo" aria-pressed="'+!!mezzoOn+'">,5</span>':'')+'</div>'+
      '<span class="pm-b">−</span><div class="pm-v'+(ed?' edit fz':'')+'"><span class="pm-n">'+v+'</span>'+(ed?'<input class="pm-in gp-foc" readonly tabindex="-1">'+
        '<div class="pm-eco'+(mod?'':' vuoto')+'"><span>'+(mod?kg:'')+'</span><i class="pm-car"></i><span>'+(mod?'':kg)+'</span></div>':'')+'</div><span class="pm-b">+</span></div>';};
  return '<div class="gp-sh gp-pm"><div class="sh-h"><span class="sh-l">Annulla</span><div class="sh-t">Serie 2</div><span class="sh-r">Fine</span></div>'+
    '<div class="pm-sub">'+(nome||'Panca piana')+' · Ultima volta 80 × 8</div>'+riga('kg','Peso',passo||'± 1 kg',kg+'<i>kg</i>')+riga('rep','Ripetizioni','± 1','8')+(scrivi?(segna?'<div class="pm-avs"><span class="pm-av pm-av2">Ripetizioni'+ic('chev')+'</span><span class="pm-av">Segna la serie</span></div>':'<span class="pm-av">Avanti: ripetizioni</span>'):'')+'</div>';
}
var _GP_TAST='<div class="gp-tast">'+['1','2','3','4','5','6','7','8','9',',','0','⌫'].map(function(k){return '<span'+(k==='⌫'?' class="v"':'')+'>'+k+'</span>';}).join('')+'</div>';
// rotelle dei minuti e dei secondi (ferme su m:s)
function _gpRotelle(m,s){
  var col=function(v,u){var h='';for(var d=-2;d<=2;d++){var x=v+d;if(x<0||x>59)continue;
      h+='<div style="top:'+(68+d*34)+'px;transform:rotateX('+(-d*21)+'deg);opacity:'+Math.max(.18,1-Math.abs(d)*.27)+'">'+x+'</div>';}
    return '<div class="gp-rc"><div class="gp-rc-w">'+h+'</div><span>'+u+'</span></div>';};
  return '<div class="gp-rot"><div class="tp-band"></div>'+col(m,'min')+col(s,'s')+'</div>';
}
// notifica sulla schermata di blocco
function _gpNotifica(app,testo,ntfy){
  return '<div class="gp-blocco"><div class="gp-ora">9:41</div>'+(app?'<div class="gp-ntf">'+(ntfy?'<span class="gp-ic">ntfy</span>':'<img src="icons/icon-192.png" alt="">')+
    '<div class="gp-ntf-m"><div class="gp-ntf-h">'+app+'<span>adesso</span></div>'+(ntfy?'<div><b>GymBoard</b></div>':'')+'<div>'+testo+'</div></div></div>':
    '<div class="gp-vuoto">Nessuna notifica</div>')+'</div>';
}

// ══════════════════════════════════════════
// ESEMPI DELLE OPZIONI (ⓘ nelle Impostazioni)
// ══════════════════════════════════════════
// t = titolo; s = nomi delle due scelte (di base Spenta/Accesa; senza s: un esempio solo); campo = id del campo delle
// Impostazioni da cui partire (casella: accesa = 1; altrimenti stato(v) restituisce 0/1); p(v) = anteprima;
// c = [spiegazione spenta, accesa] (o una sola); n = nota sotto; g = domanda della Guida collegata
var _UV=[['80','8'],['80','8'],['77,5','8']];
var INF={
  homeDividi:{t:'Da fare e già fatti',campo:'set-home-dividi',g:'home-settimana',
    p:function(v){return _gpSettimana(v,false);},
    c:['Un elenco solo, nell’ordine della scheda: quelli già fatti questa settimana dicono quando.',
       'Due elenchi: sopra gli allenamenti ancora da fare, sotto quelli già fatti questa settimana.'],
    n:'Riguarda il widget “Allenamenti della settimana” della Home: se non lo vedi, aggiungilo da Impostazioni › Home › Widget.'},
  homeDettagli:{t:'Dettagli degli allenamenti',campo:'set-home-dettagli',g:'home-settimana',
    p:function(v){return _gpSettimana(true,v);},
    c:['Di ogni allenamento da fare c’è solo il nome.',
       'Sotto il nome di ogni allenamento da fare: quanti esercizi ha e quando l’hai fatto l’ultima volta.'],
    n:'Riguarda il widget “Allenamenti della settimana” della Home: se non lo vedi, aggiungilo da Impostazioni › Home › Widget.'},
  restTimer:{t:'Recupero predefinito',g:'rec-quando',
    p:function(){return _gpBarFerma('1:30')+_gpEs('Croci ai cavi',{sub:'3 × 12',ultima:[['20','12'],['20','12'],['20','11']],righe:[_gpRiga(1,'20','12','f'),_gpRiga(2,'','','v',['20','12'])],fatte:1});},
    c:['È il recupero da cui parte ogni esercizio nuovo. Se in un esercizio ne scegli un altro (Scheda › esercizio › Recupero), vale quello. Se lo cambi qui, cambia in tutti gli esercizi in cui l’hai lasciato com’era. Durante l’allenamento lo cambi dalla barra in alto.']},
  autoTimerLastEx:{t:'Recupero anche dopo l’ultima serie',campo:'set-timer-last',g:'rec-quando',
    p:function(v){return (v?_gpBarCorre('01:50'):_gpBarFerma('2 min'))+_gpEs('Panca piana',{fatte:3,righe:[_gpRiga(3,'77,5','8','f')]});},
    c:['Finita l’ultima serie di un esercizio il recupero non parte: passi subito al prossimo esercizio.',
       'Anche dopo l’ultima serie di un esercizio parte il recupero, prima di passare al prossimo.'],
    n:'In un superset conta l’ultima serie di tutto il gruppo.'},
  fullscreenOnRest:{t:'Timer a schermo intero',campo:'set-fullscreen-rest',g:'rec-cambia',
    p:function(v){return v?'<div class="fs-ov gp-fs"><span class="fs-close">'+ic('chevdown')+'</span><div class="fs-title">Panca piana</div><div class="fs-num">01:50</div>'+
        '<div class="fs-track"><div class="fs-fill" style="width:92%"></div></div><div class="fs-ctrl"><span class="fs-adj">−15</span><span class="fs-tog">Pausa</span><span class="fs-adj">+15</span></div><span class="fs-skip">Salta il recupero</span></div>':
      _gpBarCorre('01:50')+_gpEs('Panca piana',{fatte:1,righe:[_gpRiga(1,'80','8','f'),_gpRiga(2,'','','v',['80','8-10'])]});},
    c:['Il recupero scorre nella barra in alto e sotto vedi ancora le serie.',
       'A ogni recupero il tempo riempie lo schermo, con i numeri grandi. Trascinalo giù, o tocca la freccia, per tornare alle serie: il recupero continua nella barra in alto.']},
  restBar:{t:'Come si cambia il recupero',s:['Pulsanti','Minuti e secondi'],g:'rec-cambia',stato:function(){return (document.getElementById('set-rest-bar')||{}).value==='minsec'?1:0;},
    p:function(v){return v?_gpBarFerma('1:45')+'<div class="gp-sh">'+_gpRotelle(1,45)+'</div>':_gpBarFerma('2 min',true);},
    c:['Tocca il tempo nella barra in alto: compaiono i tempi veloci, da 30 secondi a 3 minuti.',
       'Tocca il tempo nella barra in alto: si aprono le rotelle dei minuti e dei secondi, per scegliere un tempo qualsiasi.']},
  autoSpunta:{t:'Segna la serie da sola',campo:'set-auto-spunta',g:'all-segna',
    p:function(v){return _gpEs('Panca piana',{fatte:v?2:1,righe:[_gpRiga(1,'80','8','f'),_gpRiga(2,'80','8',v?'f':'s')]});},
    c:['Scrivi peso e ripetizioni, poi tocca la spunta: solo allora la serie è fatta e parte il recupero.',
       'Scrivi peso e ripetizioni e chiudi la tastiera: la serie si segna da sola e parte il recupero, senza toccare la spunta. A corpo libero bastano le ripetizioni.'],
    n:'Vale anche per riscaldamento e drop. Se togli la spunta a mano, la serie non si segna più da sola.'},
  commentiRip:{t:'Minimo e obiettivo raggiunto',campo:'set-commenti',g:'all-minimo',
    p:function(v){return _gpEs('Panca piana',{ultima:[['80','9'],['80','8'],['80','8']],rip:v&&'min'})+_gpEs('Croci ai cavi',{sub:'3 × 12',ultima:[['20','12'],['20','12'],['20','12']],rip:v&&'max'});},
    c:['Di ogni esercizio vedi solo i numeri dell’ultima volta.',
       'Sotto i numeri dell’ultima volta c’è un commento. Con un intervallo (qui 8-10): “Minimo raggiunto” se tutte le serie erano almeno a 8, “Obiettivo raggiunto” se erano tutte a 10. Con un numero solo (qui 12) c’è soltanto “Obiettivo raggiunto”.'],
    n:'Sono solo indicazioni: il peso non cambia mai da solo.'},
  serieCopia:{t:'Copia dall’ultima volta',campo:'set-serie-copia',g:'all-ultima',
    p:function(v){return _gpEs('Panca piana',{ultima:_UV,copia:v,righe:[_gpRiga(1,'80','8',v?'s':'v',['80','8-10']),_gpRiga(2,'','','v',['80','8-10'])]});},
    c:['I riquadri di “Ultima volta” servono solo da promemoria.',
       'Tocca un riquadro di “Ultima volta”: la serie nella stessa posizione si riempie con quel peso e quelle ripetizioni (qui il primo riquadro, nella serie 1). La serie non si segna: la segni tu.'],
    n:'I numeri già scritti in quella serie vengono sostituiti; dopo la copia compare “Annulla”. Se la serie è già fatta, o oggi non c’è, te lo dice e non cambia nulla.'},
  seriePiuMeno:{t:'Pulsanti + e −',campo:'set-serie-pm',g:'all-rapido',
    p:function(v){return (v?_gpPm('82',false,false,true):_gpEs('Panca piana',{righe:[_gpRiga(1,'','','k',['80','8-10'])]}))+_GP_TAST;},
    c:['Tocca il peso o le ripetizioni di una serie: si apre la tastiera e scrivi il numero nel campo.',
       'Tocca il peso o le ripetizioni di una serie: si apre un pannello con − e +, già pronto a scrivere quel numero con la tastiera. Il peso cambia del passo scelto (qui 1 kg), le ripetizioni di 1. Il pulsante grande sotto i numeri (o ✓ sopra la tastiera) passa dal peso alle ripetizioni e poi segna la serie, come Fine.'],
    n:'Il pannello parte dai numeri scritti, se no dall’ultima volta, se no dalle ripetizioni previste. Non c’è nei circuiti, negli esercizi a tempo e nel cardio.'},
  serieSegna:{t:'Tasto Segna la serie',campo:'set-serie-segna',g:'all-rapido',
    p:function(v){return _gpPm('82',false,false,true,false,!!v)+_GP_TAST;},
    c:['Scrivendo il peso, il pulsante grande porta alle ripetizioni; poi diventa “Segna la serie”. Oppure tocchi Fine in alto.',
       'Scrivendo il peso, accanto a “Ripetizioni” c’è “Segna la serie”: segna subito la serie con i numeri che vedi. Il numero che hai scritto vale; quello che non hai toccato vale com’è, anche se è in grigio (qui 82 kg e 8 ripetizioni).'],
    n:'Fa come Fine in alto, ma è più vicino al pollice. Si vede con i Pulsanti + e − accesi.'},
  seriePassoEs:{t:'Passo per ogni esercizio',campo:'set-passo-es',g:'all-rapido',
    p:function(v){return _gpPm(v?'85':'81',false,false,false,false,false,v?'± 5 kg':'± 1 kg','Pressa');},
    c:['Il peso cambia dello stesso passo in tutti gli esercizi: quello scritto in “Passo del peso” (qui 1 kg).',
       'Ogni esercizio può avere il suo passo: lo scrivi nella scheda, nel foglio dell’esercizio, in “Passo del peso” (qui 5 kg per la Pressa). Gli esercizi senza un passo loro usano quello delle Impostazioni.'],
    n:'Si vede con i Pulsanti + e − accesi. Durante l’allenamento lo cambi con la matita accanto al nome dell’esercizio.'},
  serieMezzo:{t:'Tasto ,5',campo:'set-serie-mezzo',g:'all-rapido',
    p:function(v){return _gpPm(v?'82,5':'82',v,v);},
    c:['Nel pannello il peso cambia solo del passo scelto.',
       'Nel pannello, sotto il peso, c’è “,5”: aggiunge mezzo chilo (82 diventa 82,5); toccato di nuovo lo toglie.'],
    n:'Si vede solo con i Pulsanti + e − accesi.'},
  serieScrivi:{t:'Modifica il numero',campo:'set-serie-scrivi',g:'all-rapido',
    p:function(v){return _gpPm('82',false,false,true,!!v)+_GP_TAST;},
    c:['Tocchi il peso: la tastiera parte vuota e scrivi il numero intero (per 82,5: 8, 2, virgola, 5). Finché non scrivi, il numero di prima resta in grigio e, se non scrivi nulla, vale quello.',
       'Tocchi il peso: 82 resta scritto, con il cursore in fondo. Aggiungi quello che manca (virgola e 5: 82,5) o cancelli una cifra alla volta con ⌫.'],
    n:'Vale per peso e ripetizioni nel pannello. Si vede con i Pulsanti + e − accesi.'},
  esChiudibili:{t:'Esercizi da aprire e chiudere',campo:'set-es-chiudibili',g:'all-apri',
    p:function(v){return _gpEs('Panca piana',{fatte:1,righe:[_gpRiga(1,'80','8','f'),_gpRiga(2,'','','v',['80','8-10'])]})+
      (v?_gpEs('Croci ai cavi',{chiuso:true,sub:'3 × 12'})+_gpEs('Push down',{chiuso:true,sub:'3 × 12'}):_gpEs('Croci ai cavi',{sub:'3 × 12',righe:[_gpRiga(1,'','','v',['20','12'])]}));},
    c:['Tutti gli esercizi sono aperti, uno sotto l’altro: scorri per arrivare a quello che fai.',
       'Gli esercizi si aprono e si chiudono toccando il nome. Chiuso, un esercizio è una riga sola con lo stato delle serie. All’inizio è aperto solo il primo.']},
  esUnoAllaVolta:{t:'Un esercizio aperto alla volta',campo:'set-es-uno',g:'all-apri',
    p:function(v){return _gpEs('Panca piana',{fatte:3,chiuso:!!v})+_gpEs('Croci ai cavi',{sub:'3 × 12',righe:[_gpRiga(1,'','','v',['20','12'])]})+(v?'':_gpEs('Push down',{chiuso:true,sub:'3 × 12'}));},
    c:['Aprendo un esercizio, quelli già aperti restano aperti: li chiudi tu.',
       'Aprendo un esercizio, quello aperto si chiude: ne vedi sempre uno. Un superset o un circuito conta come un esercizio solo.'],
    n:'Si vede con “Esercizi da aprire e chiudere” acceso.'},
  esChiudiAuto:{t:'Chiudi gli esercizi completati',campo:'set-es-auto',g:'all-apri',
    p:function(v){return v?_gpEs('Panca piana',{fatte:3,chiuso:true})+_gpEs('Croci ai cavi',{sub:'3 × 12',righe:[_gpRiga(1,'','','v',['20','12'])]}):
      _gpEs('Panca piana',{fatte:3,righe:[_gpRiga(2,'80','8','f'),_gpRiga(3,'77,5','8','f')]})+_gpEs('Croci ai cavi',{chiuso:true,sub:'3 × 12'});},
    c:['Finite le serie, l’esercizio resta aperto: lo chiudi tu e apri il prossimo.',
       'Finita l’ultima serie, l’esercizio si chiude da solo e si apre il prossimo da fare (quale, lo scegli in “Poi apri”).'],
    n:'Si vede con “Esercizi da aprire e chiudere” acceso.'},
  esApriDopo:{t:'Poi apri',s:['Il successivo','Il primo da finire'],g:'all-apri',stato:function(){return (document.getElementById('set-es-dopo')||{}).value==='primo'?1:0;},
    p:function(v){return _gpEs('Croci ai cavi',{fatte:1,chiuso:!v,sub:'3 × 12',righe:v?[_gpRiga(2,'','','v',['20','12'])]:null})+
      _gpEs('Push down',{fatte:3,chiuso:true,sub:'3 × 12'})+_gpEs('Alzate laterali',{chiuso:!!v,sub:'3 × 15',righe:v?null:[_gpRiga(1,'','','v',['8','15'])]});},
    c:['Hai appena finito Push down: si apre l’esercizio che viene dopo, Alzate laterali. Croci ai cavi, lasciato a metà, resta chiuso.',
       'Hai appena finito Push down: si apre il primo esercizio non ancora finito, Croci ai cavi, anche se è più in alto.'],
    n:'Vale quando un esercizio si chiude da solo (Chiudi gli esercizi completati), e solo se non ce n’è già un altro da fare aperto.'},
  cardioParametri:{t:'Cardio con minuti e parametri',campo:'set-cardio-par',g:'all-cardio',
    p:function(v){return '<div class="ex-card cardio"><div class="ex-head"><div class="ex-hw"><div class="ex-title">Tapis roulant<span class="pill cd">'+ic('cuore')+'Cardio</span></div>'+
      '<div class="ex-sub"><span>15&nbsp;min · Velocità&nbsp;10&nbsp;km/h · Pendenza&nbsp;5&nbsp;%</span></div></div></div>'+
      (v?'<div class="cells cd-in"><div class="cell cell-in"><span class="cell-t">Minuti</span><span class="cell-fw"><input class="cell-fi num" readonly tabindex="-1" placeholder="15"><span class="cell-u">min</span></span></div>'+
        '<div class="cell cell-in"><span class="cell-t">Velocità</span><span class="cell-fw"><input class="cell-fi num" readonly tabindex="-1" placeholder="10"><span class="cell-u">km/h</span></span></div></div>':'')+
      '<span class="cd-fatto">'+ic('check')+'Segna come fatto</span></div>';},
    c:['Il cardio si segna solo come fatto; minuti e parametri della scheda restano scritti come promemoria.',
       'Puoi scrivere i minuti e i parametri che hai fatto davvero; in grigio quelli della scheda: se li hai fatti così, non serve scriverli.']},
  schedaInizia:{t:'Inizia dalla Scheda',campo:'set-scheda-inizia',g:'all-inizia',
    p:function(v){return _gpGiorno(v,(document.getElementById('set-scheda-fatti')||{}).checked!==false);},
    c:['Nella Scheda i giorni non hanno la riga per iniziare: l’allenamento si inizia dalla Home.',
       'In cima a ogni giorno della Scheda c’è la riga Inizia allenamento: un tocco e parte, anche a giorno chiuso.']},
  schedaFatti:{t:'Fatti questa settimana',campo:'set-scheda-fatti',g:'all-inizia',
    p:function(v){return _gpGiorno((document.getElementById('set-scheda-inizia')||{}).checked!==false,v);},
    c:['Nella Scheda non si vede quali giorni hai già fatto questa settimana.',
       'Nella Scheda ogni giorno dice se l’hai già fatto questa settimana (“Fatto oggi”, “Fatto ieri”, “Fatto lunedì”) o se è ancora da fare.'],
    n:'La settimana comincia il lunedì.'},
  streakMinDays:{t:'Obiettivo della settimana',g:'pr-settimane',
    p:function(){var L=['L','M','M','G','V','S','D'],on=[1,0,1,0,0,0,0];
      return '<section class="wg wg-giorni"><div class="wg-tr"><div class="wg-in"><div class="wg-h"><span class="wg-ic">'+ic('cal')+'</span><span class="wg-t">Questa settimana</span><span class="wg-chev">'+ic('chev')+'</span></div>'+
        '<div class="wg-b"><div class="wg-week">'+L.map(function(l,i){return '<div class="wd'+(on[i]?' on':'')+(i===2?' oggi':'')+(i>2?' fut':'')+'"'+(on[i]?' style="--dc:'+(i?'#8b5cf6':'#f97316')+'"':'')+'><span class="wd-l">'+l+'</span><span class="wd-c">'+(on[i]?ic('check'):7+i)+'</span></div>';}).join('')+
        '</div><div class="wg-s wg-nota">Ancora 1 allenamento per l’obiettivo settimanale</div></div></div></div></section>';},
    c:['Quanti giorni allenarti ogni settimana (due allenamenti nello stesso giorno contano come uno). Con l’obiettivo raggiunto la settimana diventa verde in Progressi › Frequenza, e nella Home cresce il numero di settimane di fila.']},
  notifMode:{t:'Notifica a telefono bloccato',s:['GymBoard','App ntfy'],g:'rec-bloccato',stato:function(){return (document.getElementById('set-notif-mode')||{}).value==='gymboard'?0:1;},
    p:function(v){return _gpNotifica(v?'ntfy':'GymBoard','Recupero finito. Prossima serie: Panca piana.',v);},
    c:['La notifica arriva da GymBoard, all’ora esatta, con il suo nome e la sua icona; toccandola si apre GymBoard. Va attivata una volta con “Attiva notifiche”.',
       'La notifica arriva dall’app gratuita ntfy, da scaricare e collegare con un canale (i passi sono qui sotto). Arriva alla fine del recupero, al massimo qualche secondo prima o dopo.']},
  bkPassword:{t:'Password del backup',s:['Nessuna','Con password'],g:'bk-password',stato:function(){return typeof _bkHaPw==='function'&&_bkHaPw()?1:0;},
    p:function(v){return '<div class="gp-file"><div class="gp-file-n">'+ic('list')+'gymboard-backup-2026-12-07.json</div><pre>'+
      (v?'{"gymboard": "backup-cifrato",\n "dati": "q8Zr3vT0mWb1kX9eP4sL…"}':'{"programmi": [{"nome": "Scheda",\n  "scheda": [{"nome": "Petto e tricipiti", …')+'</pre></div>';},
    c:['Il file del backup si legge con qualsiasi programma: chi lo trova vede scheda, allenamenti e pesate.',
       'Il file è cifrato: si apre solo con GymBoard e solo con la password. Se la dimentichi, quel backup non si può più aprire.'],
    n:'Sullo stesso iPhone il ripristino non chiede la password: GymBoard ricorda la chiave (non la password).'},
  backupNotifica:{t:'Promemoria settimanale',campo:'set-bk-notifica',g:'bk-promemoria',
    p:function(v){return _gpNotifica(v?'GymBoard':'','Ci sono dati nuovi da salvare: fai un backup.');},
    c:['Nessun promemoria: il backup lo fai quando vuoi. Nella Home compare una riga discreta quando servirebbe.',
       'Alle 9:00 del giorno scelto arriva una notifica, solo se ci sono dati nuovi e l’ultimo backup ha più di una settimana. Toccandola si apre Impostazioni › Backup.'],
    n:'Servono le notifiche di GymBoard attive (Suono e notifiche).'}
};
var _inf=null;   // {k, v, da (pulsante che ha aperto il foglio)}
function _infEl(){
  var el=document.getElementById('infpick');if(el)return el;
  el=document.createElement('div');el.id='infpick';el.className='tp inf';
  el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','inf-t');
  el.innerHTML='<div class="tp-bg" data-inf="x"></div><div class="tp-sh" tabindex="-1">'+
    '<div class="sh-h"><span></span><div class="sh-t">Esempio</div><button class="sh-r" type="button" id="inf-ok" data-inf="x">Fine</button></div>'+
    '<div class="inf-sc"><div class="inf-t" id="inf-t"></div>'+
    '<div class="vol-toggle" id="inf-seg" role="group" aria-label="Esempio con l’opzione"><button class="vol-btn" type="button" data-inf-v="0"></button><button class="vol-btn" type="button" data-inf-v="1"></button></div>'+
    '<div class="inf-prev" id="inf-prev" aria-hidden="true" inert></div>'+
    '<div class="inf-cap" id="inf-cap" aria-live="polite"></div><div class="inf-nota" id="inf-nota"></div>'+
    '<button class="inf-more" type="button" data-inf="g">Altro nella Guida'+ic('chev')+'</button></div></div>';
  document.body.appendChild(el);
  el.addEventListener('click',function(e){
    var b=e.target.closest('[data-inf]');
    if(b){if(b.dataset.inf==='g'){var g=_inf&&INF[_inf.k].g;_infChiudi(true);if(g)guidaApri(g);}else _infChiudi();return;}
    var v=e.target.closest('[data-inf-v]');if(v)_infScegli(+v.dataset.infV);
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&el.classList.contains('open')){e.stopPropagation();_infChiudi();}},true);
  _infTrascina(el);
  return el;
}
// trascinando giu' il foglio si chiude, come gli altri fogli (dal titolo, o dal contenuto quando e' all'inizio)
function _infTrascina(el){
  var sh=el.querySelector('.tp-sh'),sc=el.querySelector('.inf-sc'),p=null;
  sh.addEventListener('touchstart',function(e){
    p=null;if(e.touches.length!==1)return;
    var testa=!!e.target.closest('.sh-h');if(!testa&&sc.scrollTop>0)return;
    p={y:e.touches[0].clientY,x:e.touches[0].clientX,on:false,dy:0,t:Date.now()};
  },{passive:true});
  sh.addEventListener('touchmove',function(e){
    if(!p)return;var t=e.touches[0],dx=t.clientX-p.x,dy=t.clientY-p.y;
    if(!p.on){if(!dx&&!dy)return;if(dy>0&&dy>=Math.abs(dx)){p.on=true;sh.style.transition='none';}else{p=null;return;}}
    e.preventDefault();p.dy=Math.max(0,dy);sh.style.transform='translateY('+p.dy+'px)';
  },{passive:false});
  var su=function(){
    if(!p)return;var q=p;p=null;if(!q.on)return;
    sh.style.transition='';_sdBlockClick=Date.now()+400;
    var v=q.dy/Math.max(1,Date.now()-q.t);
    if(q.dy>Math.min(140,sh.offsetHeight*.25)||(q.dy>40&&v>.5))_infChiudi();else sh.style.transform='';
  };
  sh.addEventListener('touchend',su,{passive:true});sh.addEventListener('touchcancel',su,{passive:true});
}
function _infStato(d){
  if(d.stato)return d.stato();
  var c=d.campo&&document.getElementById(d.campo);return c&&c.checked?1:0;
}
function infApri(k,da){
  var d=INF[k];if(!d)return;
  var el=_infEl();_inf={k:k,v:d.c.length>1?_infStato(d):0,da:da||document.activeElement};
  document.getElementById('inf-t').textContent=d.t;
  var seg=document.getElementById('inf-seg'),s=d.s||['Spenta','Accesa'];
  seg.hidden=d.c.length<2;
  seg.querySelectorAll('.vol-btn').forEach(function(b,i){b.textContent=s[i];});
  var n=document.getElementById('inf-nota');n.textContent=d.n||'';n.hidden=!d.n;
  el.querySelector('.inf-more').hidden=!d.g;
  var sh=el.querySelector('.tp-sh');sh.style.transform='';
  _infMisura(d);
  _infScegli(_inf.v);
  el.querySelector('.inf-sc').scrollTop=0;
  el.classList.add('open');hideUndo();
  // il fuoco passa al foglio (non a Fine: niente riquadro attorno al pulsante dopo un tocco)
  requestAnimationFrame(function(){sh.focus({preventScroll:true});});
}
// L'anteprima e' disegnata come sullo schermo del telefono (larghezza della pagina, al massimo 440 px, margini di 16) e rimpicciolita per
// stare nel riquadro; se il telefono e' basso si rimpicciolisce ancora un po' (fino all'80%) e, se non basta, il foglio scorre.
// Il foglio non cambia altezza passando da Spenta ad Accesa: anteprima e spiegazione prendono l'altezza della piu' alta.
function _infZ(html){return '<div class="gp-z" style="margin:0 auto;width:'+_inf.w+'px;zoom:'+_inf.z.toFixed(4)+'">'+html+'</div>';}
// i pulsanti dell'anteprima sono scritti come <span> (piu' corti da leggere): diventano <button> veri, come nell'app,
// perche' il browser disegna i pulsanti a modo suo (testo centrato, altezza della riga). L'anteprima e' inerte.
var _GP_BTN='.fs-skip,.fs-close,.rest-num.running:not(div),.rest-adj,.rest-go,.rest-preset-btn,.rest-t,.rest-toggle-btn,.set-chk,.sh-l,.sh-r,.icon-btn,.fs-adj,.fs-tog,.pm-b,.pm-mezzo,.pm-n,.btn-tx';
function _infMetti(prev,html){
  prev.innerHTML=_infZ(html);
  prev.querySelectorAll(_GP_BTN).forEach(function(e){
    if(e.tagName==='BUTTON')return;
    var b=document.createElement('button');b.type='button';b.tabIndex=-1;
    for(var i=0;i<e.attributes.length;i++)b.setAttribute(e.attributes[i].name,e.attributes[i].value);
    while(e.firstChild)b.appendChild(e.firstChild);
    e.parentNode.replaceChild(b,e);
  });
}
function _infMisura(d){
  var prev=document.getElementById('inf-prev'),cap=document.getElementById('inf-cap'),sh=prev.closest('.tp-sh'),sc=sh.querySelector('.inf-sc');
  prev.style.minHeight='';cap.style.minHeight='';
  var cs=getComputedStyle(prev),pad=parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight),padV=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);
  _inf.w=Math.min(window.innerWidth,440);_inf.z=Math.min(1,(prev.clientWidth-pad)/_inf.w);
  var hp=0,hc=0,n=d.c.length>1?2:1;
  for(var v=0;v<n;v++){
    _infMetti(prev,d.p(v));cap.textContent=d.c[v];
    hp=Math.max(hp,prev.firstChild.getBoundingClientRect().height);hc=Math.max(hc,cap.offsetHeight);
  }
  cap.style.minHeight=hc+'px';
  prev.style.minHeight=Math.ceil(hp+padV)+'px';
  var pr=document.createElement('div');pr.style.cssText='position:absolute;visibility:hidden;height:var(--safe-t)';document.body.appendChild(pr);
  var su=pr.offsetHeight;document.body.removeChild(pr);
  var tutto=sh.offsetHeight-sc.clientHeight+sc.scrollHeight,max=window.innerHeight-su-8;
  if(tutto>max){var k=Math.max(.8,(hp-(tutto-max))/hp);if(k<1){_inf.z*=k;prev.style.minHeight=Math.ceil(hp*k+padV)+'px';}}
}
function _infScegli(v){
  if(!_inf)return;var d=INF[_inf.k];_inf.v=v;
  document.querySelectorAll('#inf-seg .vol-btn').forEach(function(b){var on=+b.dataset.infV===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
  _infMetti(document.getElementById('inf-prev'),d.p(v));
  document.getElementById('inf-cap').textContent=d.c[d.c.length>1?v:0];
}
function _infChiudi(senzaFuoco){
  var el=document.getElementById('infpick');if(!el)return;
  el.classList.remove('open');var sh=el.querySelector('.tp-sh');if(sh)sh.style.transform='';
  var da=_inf&&_inf.da;_inf=null;
  var ae=document.activeElement;if(ae&&ae.closest&&ae.closest('#infpick')&&ae.blur)ae.blur();
  if(!senzaFuoco&&da&&da.focus&&document.contains(da))da.focus({preventScroll:true});
}

// ══════════════════════════════════════════
// GUIDA (Impostazioni › Guida)
// ══════════════════════════════════════════
// Ricerca: senza maiuscole, accenti e apostrofi; ogni parola (dalle 5 lettere in su senza l'ultima: "recupero" trova
// anche "recuperi") deve comparire all'inizio di una parola della domanda o della risposta.
function _gdNorm(t){return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’'`]/g,' ');}
function _gdRadici(q){return _gdNorm(q).split(/[^a-z0-9]+/).filter(Boolean).map(function(w){return w.length>=5?w.slice(0,-1):w;});}
function _gdTrova(t,rad){var n=_gdNorm(t);return rad.every(function(r){return new RegExp('(^|[^a-z0-9])'+r).test(n);});}
// testo -> HTML, con le parole cercate evidenziate (stessa lunghezza del testo normalizzato: le posizioni coincidono)
function _gdSegna(t,rad){
  t=String(t);if(!rad||!rad.length)return esc(t);
  var n=_gdNorm(t);if(n.length!==t.length)return esc(t);
  var re=new RegExp('(^|[^a-z0-9])('+rad.join('|')+')[a-z0-9]*','g'),o='',i=0,m;
  while((m=re.exec(n))){var a=m.index+m[1].length,b=m.index+m[0].length;o+=esc(t.slice(i,a))+'<mark>'+esc(t.slice(a,b))+'</mark>';i=b;if(m[0].length===0)re.lastIndex++;}
  return o+esc(t.slice(i));
}
// Livello (v57): in Principiante le domande av:true (funzioni di Avanzato) non ci sono e b, se c'e', sostituisce a.
// Nelle Impostazioni conta il livello scelto nei campi (come le opzioni: si vede subito), fuori quello salvato.
function _gdBase(){var mo=document.getElementById('mo-settings');return mo&&mo.classList.contains('open')?mo.classList.contains('set-base'):_livBase();}
function _gdA(x){return _gdBase()&&x.b?x.b:x.a;}
// le pagine dentro una categoria sono solo per Avanzato: con Principiante si apre la categoria
function _gdDove(d){var su=_gdBase()&&SET_SU[d[1].replace('set:','')];return su?['Impostazioni › '+SET_PNL[su],'set:'+su]:d;}
function _gdTesto(x){return _gdA(x).map(function(p){return p.replace(/^• /,'');}).join(' ');}
// risposta: paragrafi; le righe che cominciano con "• " diventano un elenco
function _gdRisposta(x,rad){
  var h='',ul=[];
  var chiudi=function(){if(ul.length){h+='<ul>'+ul.join('')+'</ul>';ul=[];}};
  _gdA(x).forEach(function(p){if(p.indexOf('• ')===0)ul.push('<li>'+_gdSegna(p.slice(2),rad)+'</li>');else{chiudi();h+='<p>'+_gdSegna(p,rad)+'</p>';}});
  chiudi();
  var dv=x.dove&&_gdDove(x.dove);
  if(dv)h+='<button class="gd-dove" type="button" data-gd-vai="'+esc(dv[1])+'">'+esc(dv[0])+ic('chev')+'</button>';
  return h;
}
var _gdQ='';
function _gdDisegnaPagina(){
  var p=document.getElementById('set-p-guida');if(!p)return;
  if(!p.firstChild){
    p.innerHTML='<div class="gd-cerca" data-nomod>'+ic('search')+'<input class="fi" id="gd-q" type="search" enterkeyhint="search" placeholder="Cerca nella Guida" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Cerca nella Guida" aria-controls="gd-lista"/>'+
      '<button class="gd-x" type="button" id="gd-x" aria-label="Cancella la ricerca" hidden><span>'+ic('x')+'</span></button></div>'+
      '<div class="gd-n" id="gd-n" role="status" hidden></div><div id="gd-lista"></div>';
    var inp=document.getElementById('gd-q');
    inp.addEventListener('input',function(){_gdQ=inp.value;_gdDisegna();});
    inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();inp.blur();}});
    document.getElementById('gd-x').addEventListener('click',function(){inp.value='';_gdQ='';_gdDisegna();inp.focus();});
    p.addEventListener('click',function(e){
      var q=e.target.closest('.gd-q');if(q){_gdApriChiudi(q.parentNode);return;}
      var v=e.target.closest('[data-gd-vai]');if(v)_gdVai(v.dataset.gdVai);
    });
  }
}
// elenco delle domande (tutte, o quelle trovate); aperte = id delle domande da mostrare aperte
function _gdDisegna(aperte){
  var lista=document.getElementById('gd-lista');if(!lista)return;
  var rad=_gdQ.trim()?_gdRadici(_gdQ):[],n=0,h='',base=_gdBase();
  aperte=aperte||[];
  GUIDA.forEach(function(gr){
    var its=gr.d.filter(function(x){return !(base&&x.av)&&(!rad.length||_gdTrova(x.q+' '+_gdTesto(x),rad));});
    if(!its.length)return;n+=its.length;
    h+='<div class="set-h set-h-sm">'+esc(gr.g)+'</div><div class="cells">'+its.map(function(x){
      var on=aperte.indexOf(x.id)>=0,sn='';
      if(rad.length&&!on&&!_gdTrova(x.q,rad)){
        var a=_gdTesto(x),na=_gdNorm(a),i=-1;rad.some(function(r){var m=new RegExp('(^|[^a-z0-9])'+r).exec(na);if(m){i=m.index;return true;}return false;});
        var da=i>28?a.lastIndexOf(' ',i-24)+1:0;sn='<span class="gd-sn">'+(da>0?'…':'')+_gdSegna(a.slice(da),rad)+'</span>';
      }
      return '<div class="gd-it'+(on?' on':'')+'" id="gd-'+x.id+'"><button class="gd-q" type="button" aria-expanded="'+on+'" aria-controls="gd-a-'+x.id+'"><span>'+_gdSegna(x.q,rad)+sn+'</span>'+ic('chev')+'</button>'+
        '<div class="gd-a" id="gd-a-'+x.id+'"'+(on?'':' hidden')+'>'+_gdRisposta(x,rad)+'</div></div>';
    }).join('')+'</div>';
  });
  if(!n)h='<div class="gd-nulla"><b>Nessun risultato</b>Prova con un’altra parola, o con una sola.</div>';
  lista.innerHTML=h;
  var c=document.getElementById('gd-n');c.hidden=!rad.length||!n;c.textContent=n===1?'1 domanda':n+' domande';
  var x=document.getElementById('gd-x');if(x)x.hidden=!_gdQ;
}
function _gdApriChiudi(it){
  var on=!it.classList.contains('on'),a=it.querySelector('.gd-a'),q=it.querySelector('.gd-q');
  if(on&&it.querySelector('.gd-sn')){var sn=it.querySelector('.gd-sn');sn.parentNode.removeChild(sn);}
  it.classList.toggle('on',on);a.hidden=!on;q.setAttribute('aria-expanded',String(on));
}
// pagina della Guida: ricerca vuota e tutto chiuso (o la domanda chiesta, aperta e in vista)
function _gdEntra(id){
  _gdDisegnaPagina();
  var inp=document.getElementById('gd-q');if(inp)inp.value='';_gdQ='';
  _gdDisegna(id?[id]:[]);
  if(id)requestAnimationFrame(function(){
    var it=document.getElementById('gd-'+id),mb=document.querySelector('#mo-settings .mb2'),hd=mb&&mb.querySelector('.sh-h');
    if(it&&mb)mb.scrollTop=Math.max(0,it.getBoundingClientRect().top-mb.getBoundingClientRect().top+mb.scrollTop-(hd?hd.offsetHeight:0)-48);
  });
}
// dall'esempio di un'opzione ("Altro nella Guida"): le Impostazioni restano aperte, con i campi come erano
function guidaApri(id){
  if(!document.getElementById('mo-settings').classList.contains('open'))openSettings();
  setPnl('guida');_gdEntra(id);
}
// percorso in fondo a una risposta: "set:allenamento" = pagina delle Impostazioni; "pg:scheda" = pagina dell'app
function _gdVai(v){
  var m=/^(set|pg):(.*)$/.exec(v||'');if(!m)return;
  if(m[1]==='set'){setPnl(m[2]==='main'?'':m[2]);return;}
  var vai=function(){closeMo();if(typeof _sess!=='undefined'&&_sess&&document.getElementById('pg-session').classList.contains('on'))minimizeSession();go(m[2]);};
  if(_moModificato('mo-settings'))_moChiediIgnora('mo-settings',vai);else vai();
}

// Domande e risposte. id = per i collegamenti (esempi delle opzioni, test); a = paragrafi ("• " = punto di un elenco);
// dove = [testo, destinazione] del percorso in fondo. Ogni risposta descrive l'app com'e': da ricontrollare a ogni modifica.
var GUIDA=[
{g:'Primi passi',d:[
  {id:'pp-breve',q:'Come si usa GymBoard, in breve?',a:[
    'Nella Scheda crei i giorni del tuo allenamento (per esempio Spinta, Tirata, Gambe), ognuno con i suoi esercizi.',
    'In palestra tocchi Inizia: per ogni serie scrivi peso e ripetizioni e tocchi la spunta. Parte da solo il recupero, la pausa prima della serie dopo.',
    'Alla fine tocchi Fine e poi Salva: l’allenamento resta nello Storico e in Progressi vedi come crescono i carichi.'],
    dove:['Scheda','pg:scheda']},
  {id:'pp-installa',q:'Come installo GymBoard sulla schermata Home dell’iPhone?',a:[
    'Apri GymBoard in Safari, tocca Condividi (il quadrato con la freccia), scegli Aggiungi alla schermata Home e poi Aggiungi.',
    'Da quel momento aprila sempre dall’icona: si apre a tutto schermo, come un’app, e può mandarti le notifiche.',
    'Su Android: nel menu del browser scegli Aggiungi a schermata Home o Installa app.']},
  {id:'pp-safari',q:'Ho aperto GymBoard da Safari e non vedo i miei dati: perché?',a:[
    'Sull’iPhone l’app sulla schermata Home e Safari hanno memorie separate: quello che scrivi in una non si vede nell’altra. Usa sempre l’icona sulla schermata Home.',
    'Per spostare i dati: salva un backup dove ci sono e ripristinalo nell’altra. Con un account basta accedere.'],
    dove:['Impostazioni › Backup','set:backup']},
  {id:'pp-scheda',q:'Come creo la mia scheda?',a:[
    'Nella Scheda tocca + e scegli Nuovo giorno (la prima volta c’è il pulsante Aggiungi il primo giorno): scrivi il nome, scegli un colore e tocca Salva.',
    'Nel giorno tocca Aggiungi esercizio e scegli Esercizio, Cardio, Stretching o Circuito. Per un esercizio bastano nome, serie e ripetizioni; il resto è facoltativo.',
    'Ripeti per ogni giorno. L’ordine di giorni ed esercizi si cambia trascinando ≡.'],
    dove:['Scheda','pg:scheda']},
  {id:'pp-programmi',q:'Cos’è un programma e quando me ne serve più di uno?',a:[
    'Un programma è una scheda intera, con tutti i suoi giorni. Di solito ne basta uno.',
    'Ne serve un altro quando cambi scheda ma vuoi tenere quella vecchia, per esempio un periodo di forza e uno di ipertrofia. Si crea nella Scheda con + › Nuovo programma: parte vuoto e diventa subito quello in uso.',
    'Lo Storico tiene gli allenamenti di tutti i programmi.'],
    dove:['Scheda','pg:scheda']},
  {id:'pp-dati',q:'Dove sono salvati i miei dati?',a:[
    'Sul telefono, nella memoria di GymBoard. Per allenarti non serve internet: serve solo per l’account, le notifiche e gli aggiornamenti.',
    'Senza account i dati stanno solo lì: se perdi o cambi il telefono li ritrovi solo con un backup. Con un account si salvano anche online, cifrati.',
    'Attenzione: se togli l’icona di GymBoard dalla schermata Home, l’iPhone cancella anche i suoi dati. Prima salva un backup, o accedi con un account.'],
    dove:['Impostazioni › Backup','set:backup']},
  {id:'pp-versione',q:'Come si aggiorna l’app e come vedo che versione ho?',a:[
    'Si aggiorna da sola: quando la apri con internet scarica la versione nuova, che entra in uso la volta dopo che la riapri.',
    'La versione in uso è scritta in fondo all’elenco delle Impostazioni.'],
    dove:['Impostazioni','set:main']},
  {id:'pp-aspetto',q:'Dove metto nome, foto e altezza? E il tema scuro, o un testo più grande?',a:[
    'Nome, foto, altezza e peso obiettivo stanno in Impostazioni › Profilo: il nome e la foto compaiono nella Home, l’altezza serve per l’IMC, il peso obiettivo per la pagina Peso corporeo.',
    'Chiaro o scuro si sceglie in Impostazioni › Aspetto; Automatico segue l’iPhone.',
    'I testi seguono la dimensione scelta sull’iPhone: Impostazioni dell’iPhone › Schermo e luminosità › Dimensioni testo.'],
    dove:['Impostazioni › Profilo','set:profilo']}
]},
{g:'Profili e livelli',d:[
  {id:'pf-cosa',q:'Cosa sono i profili e a cosa servono?',a:[
    'Ogni profilo ha la sua scheda, i suoi allenamenti, le sue pesate, i suoi record e le sue impostazioni. Servono se sullo stesso telefono si allenano più persone, o se vuoi tenere separati due modi di allenarti.',
    'Si creano in Impostazioni › Profili › Aggiungi profilo: scrivi il nome, scegli il livello e, se vuoi, copia la scheda di un altro profilo. Con più profili, all’apertura GymBoard chiede “Chi si allena?” (si spegne con “Chiedi il profilo all’apertura”).',
    'Tema, notifiche, volume e promemoria del backup sono del telefono: valgono per tutti i profili.'],
    dove:['Impostazioni › Profili','set:profili']},
  {id:'pf-livello',q:'Che differenza c’è tra Principiante e Avanzato?',a:[
    'Con tutti e due ti alleni allo stesso modo: scheda, superset, dropset, contrazione di picco, ripetizioni diverse per ogni serie, cardio, stretching, circuiti e più programmi ci sono sempre.',
    'Avanzato aggiunge ciò che migliora l’esperienza: inserimento rapido delle serie (copia dall’ultima volta, pulsanti + e −), le opzioni per adattare l’allenamento (come si aprono gli esercizi, recupero con le rotelle), Volume e 1RM in Progressi, i widget Esercizio in evidenza, Volume e Strumenti, la scelta dei programmi da cui prendere i record e l’elenco Esercizi e prese.',
    'Si cambia quando vuoi in Impostazioni › Profilo › Livello: ⓘ accanto a Livello spiega pagina per pagina cosa aggiunge Avanzato. Passando a Principiante non si perde niente: le scelte di Avanzato restano salvate e tornano quando ripassi ad Avanzato.'],
    dove:['Impostazioni › Profilo','set:profilo']},
  {id:'pf-cambia',q:'Come cambio profilo?',a:[
    'In Impostazioni › Profili tocca il profilo da usare, oppure sceglilo in “Chi si allena?” all’apertura.',
    'Durante un allenamento, o con uno da riprendere, non si cambia profilo: prima salvalo o eliminalo, perché appartiene al profilo in uso.'],
    dove:['Impostazioni › Profili','set:profili']},
  {id:'pf-passa',q:'Come passo scheda, allenamenti o pesate a un altro profilo?',a:[
    'Impostazioni › Profili › Passa i dati a un altro profilo: scegli da quale profilo a quale, poi cosa passare.',
    '• Programmi e schede si copiano: i due profili restano indipendenti.',
    '• Allenamenti e pesate si copiano o si spostano (Sposta li toglie dal primo profilo). Lo stesso allenamento non si raddoppia; con due pesate nello stesso giorno resta quella del profilo che riceve.',
    'I record si ricalcolano dagli allenamenti. Subito dopo compare Annulla.'],
    dove:['Impostazioni › Profili','set:profili']},
  {id:'pf-elimina',q:'Come elimino un profilo?',a:[
    'Usa il profilo da eliminare, poi Impostazioni › Profilo › Elimina profilo, in fondo. Si cancellano scheda, allenamenti, pesate e impostazioni di quel profilo; per qualche secondo c’è Annulla.',
    'Il primo profilo non si elimina. Per tenere gli allenamenti, prima passali a un altro profilo o salva un backup.'],
    dove:['Impostazioni › Profilo','set:profilo']},
  {id:'pf-account',q:'I profili funzionano con l’account e con il backup?',a:[
    'Sì: il backup contiene tutti i profili, e con l’account tutti i profili si sincronizzano su tutti i tuoi dispositivi.',
    'Il profilo in uso invece è di ogni dispositivo: su due telefoni possono essere in uso due profili diversi.']}
]},
{g:'Scheda',d:[
  {id:'sc-giorni',q:'Come aggiungo, modifico, riordino o elimino un giorno?',a:[
    '• Aggiungi: nella Scheda tocca + › Nuovo giorno.',
    '• Modifica: tocca la matita accanto al nome del giorno (nome, colore, descrizione).',
    '• Riordina: trascina ≡ a destra del nome.',
    '• Elimina: matita › Elimina giorno. Se ha allenamenti salvati scegli Elimina solo il giorno (restano nello Storico) o Elimina giorno e storico. Subito dopo compare Annulla.',
    'Tocca il nome di un giorno per chiuderlo o aprirlo: chiuso mostra solo il titolo.'],
    dove:['Scheda','pg:scheda']},
  {id:'sc-esercizio',q:'Come aggiungo un esercizio? Cosa vogliono dire serie, ripetizioni e recupero?',a:[
    'Nel giorno tocca Aggiungi esercizio › Esercizio e scrivi il nome: mentre scrivi compaiono quelli che hai già usato. Poi:',
    '• Serie: quante volte ripeti l’esercizio, con una pausa in mezzo.',
    '• Ripetizioni: quante volte sollevi il peso in una serie. Un numero solo oppure, con “Intervallo di ripetizioni”, un minimo e un massimo: per esempio da 8 a 10.',
    '• Recupero: la pausa dopo ogni serie. Parte dal recupero predefinito delle Impostazioni; toccalo per sceglierne un altro.',
    'Per modificarlo o eliminarlo, tocca l’esercizio nella Scheda; per spostarlo, trascina ≡.'],
    dove:['Scheda','pg:scheda']},
  {id:'sc-obiettivo',q:'Cos’è l’obiettivo di un esercizio?',a:[
    'È un peso da raggiungere, in kg (esercizio › Opzioni avanzate › Obiettivo). Nella Scheda una barra mostra a che punto sei, con il peso più alto che hai fatto (raggiunto una volta, resta raggiunto); nel riepilogo di fine allenamento vedi la percentuale, e in Progressi › Carichi una linea verde.',
    'Il widget Record e obiettivi della Home li raccoglie tutti.',
    'Non è l’“Obiettivo raggiunto” che compare in allenamento: quello riguarda le ripetizioni.']},
  {id:'sc-avanzate',q:'Cosa sono riscaldamento, dropset, contrazione di picco e ripetizioni diverse per ogni serie?',a:[
    'Sono nelle Opzioni avanzate dell’esercizio:',
    '• Serie di riscaldamento: serie leggere prima di quelle vere. Scegli quante, le ripetizioni, il recupero tra l’una e l’altra e quello prima della prima serie vera. Non contano nel volume né nei record.',
    '• Dropset: finita la serie abbassi il peso e continui subito, senza pausa. Scegli in quali serie e quanti drop (da 1 a 5); il recupero parte dopo l’ultimo drop.',
    '• Contrazione di picco: tieni il muscolo contratto per qualche secondo a ogni ripetizione. Scegli le serie e i secondi; in allenamento è scritto sopra la serie.',
    '• Stesse ripetizioni in ogni serie: spento, scrivi le ripetizioni serie per serie, per esempio 12, 10, 8.']},
  {id:'sc-superset',q:'Come faccio un superset?',a:[
    'Un superset sono esercizi fatti uno dopo l’altro, senza pausa in mezzo. Apri uno dei due › Opzioni avanzate › Superset con, scegli l’altro e tocca Salva.',
    'Nella Scheda hanno la pillola “Superset con …”; tienili uno sotto l’altro. In allenamento il recupero parte quando hai fatto quella serie in tutti e due e dura il più lungo dei loro recuperi.']},
  {id:'sc-corpo',q:'Cos’è un esercizio a corpo libero e come scrivo il peso aggiunto?',a:[
    'Serve per esercizi come trazioni, dip o piegamenti. Con “A corpo libero” acceso nell’esercizio, il peso diventa facoltativo: nella colonna +kg scrivi solo quello che aggiungi (zavorra, manubrio) oppure lascialo vuoto.',
    'Nello Storico e nei record lo vedi come “+10 kg”.']},
  {id:'sc-cardio',q:'Come aggiungo un cardio o un circuito?',a:[
    'Nel giorno tocca Aggiungi esercizio e scegli Cardio o Circuito.',
    '• Cardio: nome, durata in minuti e fino a 3 parametri con i valori da fare (per esempio velocità e pendenza).',
    '• Circuito: esercizi da fare uno dopo l’altro per un certo numero di giri. Per ognuno scegli ripetizioni o secondi e le serie a ogni giro; poi la pausa tra gli esercizi (uguale per tutti, diversa per ognuno o nessuna) e quella a fine giro. L’ordine si cambia trascinando ≡.'],
    dove:['Scheda','pg:scheda']},
  {id:'sc-stretch',q:'Come aggiungo lo stretching?',a:[
    'Nel giorno tocca Aggiungi esercizio e scegli Stretching. È tutto facoltativo: se ti basta segnarlo come fatto, tocca subito Salva.',
    'Se vuoi più dettagli puoi dargli un nome, una durata in minuti e gli esercizi di stretching: scegli il muscolo dall’elenco (quadricipiti, femorali, spalle…) o scrivi tu il nome; poi il tempo con le rotelle oppure, scegliendo “Rip.” nel menu, le ripetizioni; infine se va fatto una volta o per lato.',
    'Come gli esercizi, si sposta trascinando ≡: per esempio in cima al giorno per farlo prima, o in fondo per farlo dopo.'],
    dove:['Scheda','pg:scheda']},
  {id:'sc-nome',q:'Cosa succede allo storico se cambio il nome o la presa di un esercizio?',a:[
    'Se l’esercizio ha già allenamenti salvati, GymBoard chiede:',
    '• Sì, correggi anche quelli: era un errore. Anche gli allenamenti passati prendono il nome nuovo; grafici e record continuano.',
    '• No, è un esercizio nuovo: da ora è un altro esercizio, con grafici e record suoi; lo storico resta com’era.',
    'La presa (Opzioni avanzate) distingue le varianti di un esercizio: con la stessa presa i progressi stanno nello stesso grafico, con una presa diversa sono seguiti a parte.']},
  {id:'sc-unisci',q:'Cosa fa “Unisci” quando due esercizi hanno lo stesso nome?',a:[
    'Se dai a un esercizio il nome (e la presa) di un altro che è già nelle tue schede, GymBoard chiede se unirli.',
    'Con Unisci diventano un esercizio solo: gli allenamenti di tutti e due finiscono nello stesso storico e nello stesso grafico, e resta il record più alto. Se erano nello stesso giorno, il doppione sparisce.']},
  {id:'sc-programma',q:'Come cambio programma o ne creo uno nuovo?',a:[
    'Nella Scheda tocca la riga Programma: tocca un programma per usarlo, la matita per rinominarlo o eliminarlo, Nuovo programma per crearne uno vuoto. Se la riga non c’è, crealo con + › Nuovo programma.',
    'Eliminando un programma i suoi giorni spariscono, ma gli allenamenti fatti restano nello Storico. L’unico programma non si elimina.'],
    dove:['Scheda','pg:scheda']},
  {id:'sc-fonti',av:true,q:'Da dove prendono record, “Ultima volta” e grafici quando ho più programmi?',a:[
    'Con almeno due programmi lo scegli per ognuno: Scheda › Programma › matita, sotto “Record, Ultima volta e grafici”.',
    '• Solo da questo programma (per ripartire da zero): contano solo gli allenamenti fatti qui. Per un esercizio mai fatto qui, “Ultima volta” e i numeri in grigio vengono dagli altri programmi; record e grafici no.',
    '• Da tutti i programmi: anche da quelli che creerai.',
    '• Da programmi scelti: questo più quelli che spunti.',
    'Vale per “Ultima volta”, numeri in grigio e nuovi record in allenamento, e per Carichi, Volume e 1RM in Progressi. Frequenza e Calendario contano sempre tutti gli allenamenti.']},
  {id:'sc-elenchi',av:true,q:'A cosa servono Esercizi e prese nelle Impostazioni?',a:[
    'Sono i nomi proposti mentre scrivi il nome o la presa di un esercizio. Si riempiono da soli quando salvi un esercizio; lì puoi aggiungerne, toglierne o svuotare l’elenco, poi tocchi Salva.',
    'Le schede non cambiano. Se togli un esercizio che è in allenamenti salvati, GymBoard chiede se eliminare anche quelle serie dallo storico o tenerle.'],
    dove:['Impostazioni › Esercizi e prese','set:esercizi']}
]},
{g:'Allenamento',d:[
  {id:'all-inizia',q:'Come inizio un allenamento?',a:[
    '• Dalla Home: Inizia nel widget Prossimo allenamento, oppure ▶ accanto a un giorno nel widget Allenamenti della settimana.',
    '• Dalla Scheda: la riga Inizia allenamento in cima al giorno (con “Inizia dalla Scheda” acceso, di base).',
    'Si fa un allenamento alla volta: se ce n’è già uno in corso, si riapre quello.'],
    dove:['Impostazioni › Scheda e settimana','set:scheda']},
  {id:'all-grigio',q:'Cosa sono i numeri in grigio nelle serie?',a:[
    'Sono solo suggerimenti: nel peso quello dell’ultima volta nella stessa serie, nelle ripetizioni quelle previste dalla scheda. GymBoard non li scrive mai al posto tuo: per usarli, scrivili.',
    'Accanto al numero della serie, ▲ ▼ o = dicono se stai facendo più, meno o come l’ultima volta (prima il peso, a parità di peso le ripetizioni).']},
  {id:'all-virgola',q:'Come scrivo mezzo chilo, per esempio 62,5?',a:[
    'Scrivi il peso con la virgola (o il punto): 62,5. Sono ammessi due decimali, per esempio 1,25. Le ripetizioni sono numeri interi.',
    'Con i Pulsanti + e − c’è anche il tasto ,5, che aggiunge o toglie mezzo chilo.'],
    dove:['Impostazioni › Allenamento › Inserimento rapido','set:al-serie']},
  {id:'all-segna',q:'Come segno una serie fatta?',a:[
    'Scrivi peso e ripetizioni e tocca la spunta a destra: la serie diventa verde e parte il recupero. Puoi anche far scorrere la riga verso destra.',
    'Per correggerla tocca di nuovo la spunta: la serie torna da fare e i numeri si possono cambiare.',
    'Con “Segna la serie da sola” basta chiudere la tastiera dopo aver scritto peso e ripetizioni.'],
    dove:['Impostazioni › Allenamento','set:allenamento']},
  {id:'all-vuota',q:'Cosa succede se segno una serie senza scrivere nulla?',a:[
    'Vale 0 kg e 0 ripetizioni: i numeri in grigio non vengono copiati.',
    'Se è stato un errore, togli la spunta, scrivi i numeri e segnala di nuovo. Dopo il salvataggio si corregge dallo Storico, con Modifica.']},
  {id:'all-kgsug',q:'Cos’è la pillola “Ultima volta … kg” sul peso?',a:[
    'Toccando il peso vuoto di una serie da fare compare, per esempio, “Ultima volta 80 kg”: è il peso usato l’ultima volta in quella serie.',
    'Toccala e il peso si scrive nel campo (solo il peso: la serie non si segna). Per qualche secondo diventa Annulla.']},
  {id:'all-ultima',q:'Cos’è “Ultima volta” sopra le serie?',a:[
    'Sono le serie dell’ultima volta che hai fatto l’esercizio, un riquadro per serie (peso × ripetizioni), con quanto tempo fa. “Prima volta con questo esercizio” vuol dire che non c’è ancora nulla.',
    'Conta l’ultima volta con le stesse serie e ripetizioni previste (per esempio 4 × 8), anche in un altro giorno della scheda: è quella da migliorare. Schemi diversi restano separati; se con questo schema non l’hai mai fatto, vedi l’ultima volta comunque, con lo schema di allora (“con 5 × 5”).',
    'Con “Copia dall’ultima volta” acceso, toccare un riquadro scrive quel peso e quelle ripetizioni nella serie nella stessa posizione, se non è già fatta. La serie non si segna e compare Annulla.'],
    b:['Sono le serie dell’ultima volta che hai fatto l’esercizio, un riquadro per serie (peso × ripetizioni), con quanto tempo fa. “Prima volta con questo esercizio” vuol dire che non c’è ancora nulla.',
    'Conta l’ultima volta con le stesse serie e ripetizioni previste (per esempio 4 × 8), anche in un altro giorno della scheda: è quella da migliorare. Schemi diversi restano separati; se con questo schema non l’hai mai fatto, vedi l’ultima volta comunque, con lo schema di allora (“con 5 × 5”).',
    'Con il livello Avanzato si può accendere “Copia dall’ultima volta”: un tocco su un riquadro scrive peso e ripetizioni nella serie.'],
    dove:['Impostazioni › Allenamento › Inserimento rapido','set:al-serie']},
  {id:'all-rapido',q:'Come scrivo le serie più in fretta?',a:[
    'In Impostazioni › Allenamento ci sono tre aiuti, spenti di base (gli ultimi due in Inserimento rapido):',
    '• Segna la serie da sola: chiusa la tastiera, la serie con peso e ripetizioni scritti si segna.',
    '• Copia dall’ultima volta: un tocco su un riquadro di “Ultima volta” riempie la serie.',
    '• Pulsanti + e −: toccando peso o ripetizioni si apre un pannello con − e +, già pronto a scrivere con la tastiera; il passo del peso lo scegli tu (di base 1 kg) e, con Passo per ogni esercizio, anche diverso per ogni esercizio (nella scheda, “Passo del peso” dell’esercizio). Con la tastiera aperta, il pulsante grande “Avanti: ripetizioni” passa alle ripetizioni e poi diventa “Segna la serie” (lo stesso fa ✓ sopra la tastiera, ma l’iPhone a volte non riapre la tastiera sulle ripetizioni). Con Tasto Segna la serie, mentre scrivi il peso c’è anche “Segna la serie”: segna subito con i numeri che vedi, anche quelli in grigio. Con Tasto ,5 c’è anche il mezzo chilo. Con Modifica il numero, scrivendo nel pannello il numero resta scritto, con il cursore in fondo: aggiungi ,5 o cancelli una cifra (spento, si scrive da capo).',
    'Il pannello non c’è nei circuiti, negli esercizi a tempo e nel cardio.'],
    b:['In Impostazioni › Allenamento accendi “Segna la serie da sola”: chiusa la tastiera, la serie con peso e ripetizioni scritti si segna senza toccare la spunta.',
    'Anche la pillola “Ultima volta … kg” sul peso vuoto aiuta: toccandola scrive il peso dell’ultima volta.',
    'Con il livello Avanzato (Impostazioni › Profilo) ci sono altri aiuti: copiare una serie dall’ultima volta con un tocco e un pannello con i pulsanti + e −.'],
    dove:['Impostazioni › Allenamento › Inserimento rapido','set:al-serie']},
  {id:'all-minimo',q:'Cosa vogliono dire “Minimo raggiunto” e “Obiettivo raggiunto”?',a:[
    'Guardano le ripetizioni dell’ultima volta rispetto a quelle della scheda, per esempio con un intervallo da 8 a 10:',
    '• Minimo raggiunto: tutte le serie almeno al minimo (8).',
    '• Obiettivo raggiunto: tutte le serie al massimo (10). Forse è il momento di aumentare il peso.',
    'Con un numero solo, per esempio 10, c’è soltanto “Obiettivo raggiunto”: tutte le serie almeno a 10.',
    'Sono solo indicazioni: il peso non cambia mai da solo. Se non li vuoi vedere, spegni “Minimo e obiettivo raggiunto”.'],
    dove:['Impostazioni › Allenamento','set:allenamento']},
  {id:'all-apri',q:'Come si aprono e chiudono gli esercizi durante l’allenamento?',a:[
    'Con “Esercizi da aprire e chiudere” acceso, tocca il nome di un esercizio per chiuderlo o aprirlo: chiuso resta una riga con lo stato (Da fare, 1 di 3 serie fatte, Completato). All’inizio è aperto solo il primo.',
    'Di base sono accesi anche “Un esercizio aperto alla volta” (aprendone uno, gli altri si chiudono) e “Chiudi gli esercizi completati” (finito un esercizio si apre il prossimo: il successivo o il primo da finire, come scegli in “Poi apri”). Superset e circuiti contano come un esercizio solo.'],
    b:['Tocca il nome di un esercizio per chiuderlo o aprirlo: chiuso resta una riga con lo stato (Da fare, 1 di 3 serie fatte, Completato). All’inizio è aperto solo il primo.',
    'Aprendone uno gli altri si chiudono, e finito un esercizio si apre il successivo. Superset e circuiti contano come un esercizio solo. Con il livello Avanzato puoi scegliere come si comportano.'],
    dove:['Impostazioni › Allenamento › Apertura esercizi','set:al-esercizi']},
  {id:'all-aggiungi',q:'Come aggiungo una serie, un riscaldamento, un drop o un esercizio durante l’allenamento?',a:[
    '• Serie o riscaldamento: Aggiungi serie sotto l’esercizio, poi Serie o Serie di riscaldamento.',
    '• Drop: tocca la matita dell’esercizio › Opzioni avanzate › Dropset. Vale per le serie non ancora fatte.',
    '• Esercizio, cardio o stretching: Aggiungi esercizio in fondo all’allenamento, poi scegli quale. Se un esercizio l’hai già fatto in passato (stesso nome e presa), vedi anche com’è andata l’ultima volta.',
    'Aggiungendolo, accendi “Tieni nella scheda” se lo vuoi anche le prossime volte: a fine allenamento lo trovi già acceso in “Da tenere nella scheda”, dove puoi ancora cambiare idea.',
    'Con la matita di un esercizio della scheda, accendi “Salva anche nella scheda” per tenere subito le modifiche; altrimenti puoi tenerle a fine allenamento, in “Da tenere nella scheda”.']},
  {id:'all-togli',q:'Come tolgo una serie o un esercizio durante l’allenamento?',a:[
    'Serie: tocca la matita dell’esercizio e abbassa Serie. Si tolgono prima quelle da fare; se serve togliere serie già fatte, GymBoard chiede conferma dicendo quali.',
    'Esercizio: tocca la matita, poi Togli dall’allenamento, in fondo al foglio. Per cardio, stretching e circuiti Togli dall’allenamento è sotto la loro scheda. Se hai già segnato qualcosa chiede conferma; poi compare Annulla.',
    'Vale solo per oggi: la scheda non cambia. A fine allenamento, in “Da tenere nella scheda”, puoi scegliere di toglierlo anche da lì.']},
  {id:'all-ordine',q:'Come cambio l’ordine degli esercizi durante l’allenamento?',a:[
    'Tieni premuto il nome di un esercizio per mezzo secondo, poi trascinalo dove vuoi: vicino al bordo dello schermo la pagina scorre da sola. A fine allenamento GymBoard chiede, in “Da tenere nella scheda”, se tenere il nuovo ordine anche per le prossime volte.']},
  {id:'all-nota',q:'Come scrivo una nota su un esercizio o sull’allenamento?',a:[
    'Su un esercizio: tocca Nota accanto ad Aggiungi serie. La nota scritta nella scheda (Opzioni avanzate › Nota) compare già.',
    'Sull’allenamento: nel riepilogo di fine allenamento, nel campo Note.',
    'Le ritrovi nello Storico: aprendo l’allenamento, oppure tutte insieme toccando Note in cima allo Storico.'],
    dove:['Storico','pg:storico']},
  {id:'all-cardio',q:'Come funzionano cardio e circuiti durante l’allenamento?',a:[
    '• Cardio: in grigio ci sono minuti e parametri della scheda. Se li hai fatti così tocca Segna come fatto; se no scrivi solo i valori diversi. Con “Cardio con minuti e parametri” spento c’è solo il pulsante.',
    '• Circuito: diviso per giri. Fai una serie di ogni esercizio, nell’ordine: segnandola parte da sola la pausa tra gli esercizi e, a fine giro, quella di fine giro. Negli esercizi a tempo, ▶ fa partire il conto alla rovescia: allo zero suona, o arriva la notifica a telefono bloccato, e i secondi vanno nel campo; la serie la segni tu.'],
    b:['• Cardio: in grigio ci sono minuti e parametri della scheda. Se li hai fatti così tocca Segna come fatto; se no scrivi solo i valori diversi.',
    '• Circuito: diviso per giri. Fai una serie di ogni esercizio, nell’ordine: segnandola parte da sola la pausa tra gli esercizi e, a fine giro, quella di fine giro. Negli esercizi a tempo, ▶ fa partire il conto alla rovescia: allo zero suona, o arriva la notifica a telefono bloccato, e i secondi vanno nel campo; la serie la segni tu.'],
    dove:['Impostazioni › Allenamento','set:allenamento']},
  {id:'all-stretch',q:'Come funziona lo stretching durante l’allenamento?',a:[
    'Senza esercizi di stretching c’è solo Segna come fatto.',
    'Con gli esercizi, spunta ognuno quando l’hai fatto, oppure tocca Segna tutto come fatto. Negli esercizi a tempo ▶ fa partire il conto alla rovescia: con “per lato” allo zero suona e riparte per l’altro lato; alla fine suona e la spunta lampeggia, la segni tu. A telefono bloccato arrivano le notifiche, se sono attive.',
    'Dopo lo stretching non parte il recupero. Lo ritrovi nello Storico e nel riepilogo di fine allenamento.']},
  {id:'all-mini',q:'Posso tornare alla Home senza interrompere l’allenamento?',a:[
    'Sì: tocca la freccia in alto a sinistra o trascina l’allenamento verso il basso. Si riduce a una capsula sopra la barra in basso, con il tempo che scorre; recupero e notifiche continuano.',
    'Tocca la capsula per riaprirlo.']},
  {id:'all-chiudi',q:'Cosa succede se chiudo l’app o il telefono si spegne a metà allenamento?',a:[
    'Niente si perde: l’allenamento in corso si salva da solo mentre lo fai. Riaprendo GymBoard compare un avviso: Riprendi lo riapre dov’eri, anche con il recupero o il conto alla rovescia in corso; Elimina lo cancella, dopo una conferma.',
    'Se sono passate più di 3 ore l’avviso dice “Allenamento non salvato”: riprendendolo, la durata resta quella di quando l’hai lasciato.']},
  {id:'all-fine',q:'Come finisco e salvo l’allenamento? Posso uscire senza salvarlo?',a:[
    'Tocca Fine in alto a destra, o Termina allenamento in fondo: si apre il riepilogo con durata, esercizi, serie, volume e il confronto con l’ultima volta. Scrivi una nota se vuoi e tocca Salva. Indietro torna all’allenamento.',
    'Senza nessuna serie segnata, GymBoard chiede se salvarlo comunque.',
    'Per uscire senza salvare tocca Esci, in alto a sinistra: le serie segnate vanno perse (prima chiede conferma).']},
  {id:'all-tenere',q:'Cosa significa “Da tenere nella scheda” a fine allenamento?',a:[
    'Nel riepilogo compare ogni cosa cambiata durante l’allenamento rispetto alla scheda: esercizi, cardio e stretching aggiunti o tolti, serie, riscaldamento, ripetizioni, recupero, nota, tutto quello che si cambia con la matita, giri e pause dei circuiti, superset, ordine degli esercizi.',
    'Accendi quelle da tenere nel giorno per le prossime volte; quelle spente valgono solo per questo allenamento. Quello che hai aggiunto con “Tieni nella scheda” è già acceso. Con due o più voci, “Tieni tutte” le accende (o le spegne) tutte insieme.']},
  {id:'all-record',q:'Come si contano i record e il “+2,5 kg” nel riepilogo?',a:[
    'Il record di un esercizio è il peso più alto di una serie fatta, riscaldamento e drop esclusi.',
    'Nel riepilogo, per ogni esercizio, vedi il peso più alto di oggi e la differenza con l’ultima volta con le stesse serie e ripetizioni previste: “+2,5 kg”, “−5 kg” o “Come l’ultima volta”; la prima volta, “Prima volta”; se con queste serie e ripetizioni non l’avevi mai fatto, “Nuovo schema” (i pesi di uno schema diverso non si confrontano). La pillola Record compare quando superi il tuo peso migliore.',
    'La prima volta che fai un esercizio il record si salva, ma non si annuncia.']}
]},
{g:'Recupero',d:[
  {id:'rec-quando',q:'Quando parte il recupero e quanto dura?',a:[
    'Parte da solo quando segni una serie. Dura il recupero dell’esercizio, quello scritto nella Scheda. In un esercizio nuovo è il recupero predefinito delle Impostazioni, finché non ne scegli un altro.',
    '• Con i drop parte dopo l’ultimo drop.',
    '• Nei superset parte quando hai fatto quella serie in tutti gli esercizi del gruppo, e dura il più lungo.',
    '• Nel riscaldamento: tra una serie e l’altra il suo recupero, dopo l’ultima il “Recupero dopo”.',
    '• Dopo l’ultima serie di un esercizio parte solo con “Recupero anche dopo l’ultima serie” acceso (lo è di base; è in Altre opzioni del recupero).',
    'A recupero fermo, Avvia nella barra lo fa partire subito.'],
    b:['Parte da solo quando segni una serie, anche l’ultima di un esercizio. Dura il recupero dell’esercizio, quello scritto nella Scheda. In un esercizio nuovo è il recupero predefinito delle Impostazioni, finché non ne scegli un altro.',
    '• Con i drop parte dopo l’ultimo drop.',
    '• Nei superset parte quando hai fatto quella serie in tutti gli esercizi del gruppo, e dura il più lungo.',
    '• Nel riscaldamento: tra una serie e l’altra il suo recupero, dopo l’ultima il “Recupero dopo”.',
    'A recupero fermo, Avvia nella barra lo fa partire subito.'],
    dove:['Impostazioni › Allenamento','set:allenamento']},
  {id:'rec-superset',q:'Come funziona il recupero nei superset e con i drop?',a:[
    'Superset: fai la serie 1 del primo esercizio, poi la serie 1 del secondo. Il recupero parte quando le hai segnate tutte e due e dura il più lungo dei loro recuperi. Poi la serie 2, e così via.',
    'Drop: segnata la serie si possono segnare i suoi drop, con il loro peso e le loro ripetizioni; il recupero parte dopo l’ultimo. In un superset con i drop il giro è completo quando sono fatti anche quelli.']},
  {id:'rec-cambia',q:'Come cambio il tempo durante il recupero?',a:[
    'Nella barra in alto: −15 e +15 tolgono o aggiungono 15 secondi (con 15 secondi o meno, −15 chiude il recupero), Pausa lo ferma e Riprendi lo fa ripartire, Salta lo chiude. I tempi veloci, da 30 secondi a 3 minuti, lo cambiano; con “Minuti e secondi” (livello Avanzato) c’è un pulsante che apre le rotelle.',
    'Sui telefoni piccoli tocca il tempo per vedere i tempi veloci, Salta e Schermo intero.',
    'A recupero fermo la barra mostra il tempo che partirà dopo la prossima serie: toccalo per cambiarlo.',
    'Schermo intero ingrandisce il tempo; trascinalo giù, o tocca la freccia, per tornare alle serie.'],
    dove:['Impostazioni › Allenamento › Recupero','set:al-recupero']},
  {id:'rec-dopo',q:'Il tempo scelto nella barra vale anche per i recuperi dopo?',a:[
    'Sì, per il resto dell’allenamento: per lo stesso esercizio (o superset) se il suo recupero è diverso da quello predefinito, altrimenti per tutti gli esercizi con il recupero predefinito. Il riscaldamento e le pause dei circuiti si cambiano ognuno per conto suo.',
    'Il recupero di un esercizio cambiato così lo ritrovi a fine allenamento in “Da tenere nella scheda”. Il recupero predefinito delle Impostazioni non cambia.']},
  {id:'rec-bloccato',q:'Come ricevo l’avviso di fine recupero a telefono bloccato?',a:[
    'A telefono bloccato, o in un’altra app, il suono non si sente: serve una notifica. In Impostazioni › Suono e notifiche scegli:',
    '• GymBoard (di base): tocca Attiva notifiche e consenti. Arriva all’ora esatta, con il nome di GymBoard. Funziona solo aprendo GymBoard dall’icona della schermata Home (iOS 16.4 o successivo).',
    '• App ntfy: scarica l’app gratuita ntfy e collegala con un canale, seguendo i passi scritti lì. Arriva alla fine del recupero, al massimo qualche secondo prima o dopo.',
    'La notifica dice “Recupero finito. Prossima serie: …”; arriva anche alla fine del conto alla rovescia di circuiti e stretching. Con Full Immersion attiva, aggiungi l’app alle consentite.',
    'Con GymBoard il nome dell’esercizio resta sul telefono: online passano solo l’ora e un testo generico. Con ntfy il messaggio passa intero dal suo server pubblico: usa un canale difficile da indovinare (Genera).'],
    dove:['Impostazioni › Suono e notifiche','set:notifiche']},
  {id:'rec-suono',q:'Perché non sento il suono di fine recupero?',a:[
    '• Il suono c’è solo con GymBoard aperta sullo schermo: a telefono bloccato serve la notifica.',
    '• Con l’iPhone in modalità silenziosa il suono tace, come quello dei giochi.',
    '• Controlla il volume in Impostazioni › Suono e notifiche (lasciando il cursore senti un’anteprima) e quello dell’iPhone.',
    'Il suono non ferma la musica: si sente sopra.'],
    dove:['Impostazioni › Suono e notifiche','set:notifiche']},
  {id:'rec-schermo',q:'Lo schermo resta acceso durante il recupero?',a:[
    'Sì: mentre scorrono il recupero o il conto alla rovescia, GymBoard tiene lo schermo acceso; quando finiscono, l’iPhone torna a spegnersi da solo come sempre.',
    'Se blocchi tu il telefono, il recupero continua e alla fine arriva la notifica, se è attiva.']}
]},
{g:'Storico',d:[
  {id:'st-trova',q:'Come trovo un allenamento passato?',a:[
    'Nello Storico gli allenamenti sono in ordine, dal più recente. Cerca un esercizio per nome o per presa (anche insieme: “lat stretta”) o scegli un giorno della scheda dal menu. Tocca un allenamento per vederne le serie.',
    'Anche in Progressi › Calendario: tocca un giorno per aprire il suo allenamento.'],
    dove:['Storico','pg:storico']},
  {id:'st-note',q:'Dove vedo tutte le mie note?',a:[
    'Nello Storico tocca Note, in alto: compaiono solo gli allenamenti con una nota, dal più recente, ognuno con le sue note. Quelle degli esercizi hanno il nome dell’esercizio davanti. Tocca un allenamento per aprirlo.',
    'Puoi cercare una parola nelle note e scegliere un giorno dal menu. La nota scritta nella scheda non si ripete: compare solo se in quell’allenamento l’hai cambiata.'],
    dove:['Storico','pg:storico']},
  {id:'st-modifica',q:'Come correggo un allenamento già salvato?',a:[
    'Nello Storico tocca l’allenamento, poi Modifica in alto a sinistra. Puoi cambiare il giorno, la durata, il peso e le ripetizioni (o i secondi) delle serie fatte e la nota. Aggiungi serie mette una serie dimenticata, × ne toglie una segnata per sbaglio. Poi tocca Salva.',
    'I record si ricalcolano e subito dopo compare Annulla.'],
    dove:['Storico','pg:storico']},
  {id:'st-elimina',q:'Come elimino un allenamento e cosa succede ai record?',a:[
    'Nello Storico tocca l’allenamento, poi Elimina allenamento in fondo, e conferma. Sparisce dallo Storico e dai grafici; se un record veniva da lì, torna il migliore degli altri allenamenti.',
    'Subito dopo compare Annulla.'],
    dove:['Storico','pg:storico']},
  {id:'st-csv',q:'Come esporto lo storico in un foglio di calcolo?',a:[
    'Impostazioni › Backup › Esporta lo storico in CSV: crea il file gymboard-storico con la data, una riga per ogni serie (data, giorno, esercizio, tipo, serie, peso, ripetizioni, fatta). Si apre con Numbers, Excel (in italiano, con un doppio clic) o Fogli Google.',
    'Il CSV serve per leggere i dati: per ripristinarli serve il backup.'],
    dove:['Impostazioni › Backup','set:backup']}
]},
{g:'Progressi e peso',d:[
  {id:'pr-schede',q:'Cosa mostrano i grafici di Progressi?',a:[
    '• Carichi: per l’esercizio scelto, il peso più alto di ogni allenamento, negli ultimi 3 o 6 mesi o da sempre. La linea verde tratteggiata è l’obiettivo.',
    '• Volume: il lavoro fatto per allenamento, settimana o mese.',
    '• Frequenza: quanti allenamenti a settimana nelle ultime 12; in verde le settimane con l’obiettivo raggiunto.',
    '• 1RM: il massimale stimato dell’esercizio scelto, allenamento per allenamento.',
    '• Calendario: i giorni in cui ti sei allenato, con il colore del giorno della scheda; tocca un giorno per aprire l’allenamento.'],
    b:['• Carichi: per l’esercizio scelto, il peso più alto di ogni allenamento, negli ultimi 3 o 6 mesi o da sempre. La linea verde tratteggiata è l’obiettivo.',
    '• Frequenza: quanti allenamenti a settimana nelle ultime 12; in verde le settimane con l’obiettivo raggiunto.',
    '• Calendario: i giorni in cui ti sei allenato, con il colore del giorno della scheda; tocca un giorno per aprire l’allenamento.',
    'Con il livello Avanzato ci sono anche Volume (il lavoro fatto) e 1RM (il massimale stimato).'],
    dove:['Progressi','pg:progressi']},
  {id:'pr-1rm',av:true,q:'Come si calcola il massimale stimato?',a:[
    'Con la formula di Epley: peso × (1 + ripetizioni ÷ 30). Per esempio 80 kg per 8 ripetizioni: 80 × (1 + 8 ÷ 30) = 101,3 kg.',
    'Con 1 ripetizione vale il peso sollevato; oltre le 15 ripetizioni non si stima. È una stima: non usarla per tentare un massimale senza assistenza.']},
  {id:'pr-volume',av:true,q:'Cos’è il volume e come si calcola?',a:[
    'È il lavoro fatto: peso × ripetizioni, sommato su tutte le serie fatte, drop compresi; il riscaldamento non conta. Per esempio 3 serie da 80 kg × 10 = 2.400 kg.',
    'A corpo libero conta solo il peso aggiunto. Se nel tempo il volume cresce, stai facendo più lavoro.']},
  {id:'pr-settimane',q:'Cosa sono le settimane di fila con l’obiettivo?',a:[
    'L’obiettivo settimanale è in quanti giorni allenarti ogni settimana, da lunedì a domenica: da 1 a 7, di base 3. Due allenamenti nello stesso giorno contano uno.',
    'Il widget Riepilogo della Home conta le settimane di fila in cui l’hai raggiunto. La settimana in corso si aggiunge appena lo raggiungi e non interrompe il conto finché non è finita. In Progressi › Frequenza le settimane riuscite sono verdi.'],
    dove:['Impostazioni › Scheda e settimana','set:scheda']},
  {id:'pr-peso',q:'Come registro il peso e cambio il periodo di confronto?',a:[
    'Apri Peso corporeo dal widget della Home o da Progressi. In Nuova pesata scrivi il peso e tocca Salva; puoi scegliere anche un giorno passato. Una pesata nello stesso giorno sostituisce quella di prima; si elimina con la × nell’elenco.',
    'Confronto sceglie il periodo del grafico e della differenza: ultimo mese, 3 mesi, 6 mesi, ultimo anno, dall’inizio o da un giorno. Il peso obiettivo si imposta in Impostazioni › Profilo.'],
    dove:['Peso corporeo','pg:peso']},
  {id:'pr-imc',q:'Come si calcola l’IMC e cosa dice?',a:[
    'IMC = peso ÷ (altezza in metri × altezza in metri). Per esempio 80 kg e 1,78 m: 80 ÷ (1,78 × 1,78) = 25,2.',
    'Sotto 18,5 sottopeso, da 18,5 a 24,9 normopeso, da 25 a 29,9 sovrappeso, da 30 obesità. GymBoard usa l’ultima pesata e l’altezza del Profilo.',
    'È indicativo: non distingue i muscoli dal grasso.']}
]},
{g:'Home',d:[
  {id:'home-widget',q:'Come scelgo, tolgo e riordino i widget?',a:[
    'In fondo alla Home tocca Modifica: accendi o spegni i widget e trascina ≡ per cambiare l’ordine.',
    'Oppure tieni premuto un widget: tremano tutti, − ne toglie uno, trascinandoli li sposti; tocca Fine quando hai finito.',
    'Le stesse scelte sono in Impostazioni › Home.'],
    dove:['Impostazioni › Home','set:home']},
  {id:'home-prossimo',q:'Come sceglie GymBoard il “Prossimo allenamento”?',a:[
    'È il primo giorno della scheda, nell’ordine, che non hai ancora fatto questa settimana. Se li hai fatti tutti, propone quello fatto da più tempo, con la scritta “tutti fatti”.',
    'Per un altro ordine riordina i giorni nella Scheda, oppure inizia il giorno che vuoi dalla Scheda o dal widget Allenamenti della settimana.']},
  {id:'home-settimana',q:'Cos’è il widget Allenamenti della settimana?',a:[
    'Elenca i giorni della scheda, ognuno con ▶ per iniziarlo. È spento di base: si aggiunge da Impostazioni › Home.',
    '• Da fare e già fatti: due elenchi, sopra quelli da fare e sotto quelli già fatti questa settimana.',
    '• Dettagli degli allenamenti: sotto ogni giorno da fare, quanti esercizi ha e quando l’hai fatto l’ultima volta.'],
    dove:['Impostazioni › Home','set:home']},
  {id:'home-strumenti',av:true,q:'Cosa sono gli strumenti Massimale e IMC?',a:[
    'Sono nel widget Strumenti della Home.',
    '• Massimale: scrivi peso e ripetizioni di una serie e lo stima con la formula di Epley, la stessa di Progressi, con i carichi di lavoro in percentuale. Sotto trovi anche altre tre formule e la loro media. Con il nome dell’esercizio vedi anche il tuo migliore dallo storico.',
    '• IMC: scrivi peso e altezza.']}
]},
{g:'Account e sincronizzazione',d:[
  {id:'acc-serve',q:'Mi serve un account? Che differenza c’è con il backup?',a:[
    'No, è facoltativo e gratuito. Senza account i dati stanno solo sul telefono e li proteggi con il backup: un file che salvi tu, di solito in iCloud Drive, con i dati di quel momento.',
    'Con l’account i dati si salvano da soli online e sono uguali su tutti i dispositivi dove accedi: se cambi telefono, accedi e ritrovi tutto. Il backup resta possibile, come copia in più.'],
    dove:['Impostazioni › Account','set:account']},
  {id:'acc-sicuro',q:'I miei dati nel cloud sono al sicuro?',a:[
    'Sì: partono dal telefono già cifrati con una chiave che nasce dalla tua password, e la password non lascia mai il telefono. Online restano solo dati illeggibili: nemmeno chi gestisce GymBoard può leggerli.',
    'Non serve l’email: solo un nome utente.']},
  {id:'acc-password',q:'Cosa succede se dimentico la password dell’account?',a:[
    'I dati nel cloud non si possono recuperare: senza la password nessuno può aprirli. Restano quelli sui tuoi dispositivi e nei backup, e da lì puoi creare un account nuovo.',
    'Finché la ricordi, la cambi in Impostazioni › Account › Cambia password: gli altri dispositivi ti chiederanno di accedere con quella nuova.',
    'Per cambiarla, o per eliminare l’account, serve quella attuale. Se non la ricordi ma qui sei ancora dentro: Esci da questo dispositivo e crea un account nuovo, i dati restano sul telefono.'],
    dove:['Impostazioni › Account','set:account']},
  {id:'acc-due',q:'Come uso GymBoard su due dispositivi?',a:[
    'Crea l’account sul primo (Impostazioni › Account › Crea un account), poi sull’altro tocca Accedi con lo stesso nome utente e la stessa password.',
    'Da lì si sincronizzano da soli, quando apri GymBoard e dopo ogni modifica; durante un allenamento aspettano la fine. Sincronizza adesso lo fa subito.'],
    dove:['Impostazioni › Account','set:account']},
  {id:'acc-conflitti',q:'Cosa succede se cambio la stessa cosa su due dispositivi?',a:[
    'GymBoard unisce le modifiche: se su un telefono cambi un giorno e sull’altro un altro giorno, restano tutte e due; gli allenamenti fatti sui due dispositivi si sommano.',
    'Solo se la stessa cosa cambia su tutti e due (per esempio lo stesso esercizio della scheda), vince la modifica più recente. I record si ricalcolano dagli allenamenti uniti.']},
  {id:'acc-unisci',q:'Cos’è “Unisci i dati” quando accedo?',a:[
    'Compare quando accedi a un account che ha già dei dati da un dispositivo che ne ha altri.',
    'Per Programmi e schede, Allenamenti e Pesate scegli Tutti e due (di base: non si perde niente), Solo di qui o Solo dell’account; per le impostazioni, quelle dell’account o quelle di qui. Sotto, “Dopo l’unione” dice cosa avrai.',
    'Se qualcosa verrebbe tolto, GymBoard lo elenca e chiede conferma: prima conviene un backup. Annulla non cambia nulla e non entra.']},
  {id:'acc-esci',q:'Come esco dall’account o lo elimino?',a:[
    'Impostazioni › Account › Esci da questo dispositivo: i dati restano sul telefono e nel cloud, ma da qui non si sincronizzano più.',
    'Elimina account, in fondo, cancella per sempre i dati dal cloud; sui dispositivi restano.'],
    dove:['Impostazioni › Account','set:account']}
]},
{g:'Backup',d:[
  {id:'bk-salva',q:'Come faccio un backup e dove lo salvo?',a:[
    'Impostazioni › Backup › Salva backup: si apre la condivisione dell’iPhone. Scegli Salva in File e una cartella di iCloud Drive, così resta al sicuro anche se cambi telefono.',
    'Il file si chiama gymboard-backup con la data e contiene scheda, storico, pesate e impostazioni. In Backup vedi quando hai fatto l’ultimo; nella Home compare un promemoria quando ci sono dati nuovi e l’ultimo ha più di una settimana.'],
    dove:['Impostazioni › Backup','set:backup']},
  {id:'bk-ripristina',q:'Come ripristino un backup, anche su un iPhone nuovo?',a:[
    'Installa GymBoard sulla schermata Home e aprila: nella prima pagina del benvenuto tocca “Hai già un backup? Ripristinalo”. Altrimenti: Impostazioni › Backup › Ripristina da un backup. Scegli il file in File (iCloud Drive).',
    'GymBoard dice cosa contiene e chiede conferma: i dati di adesso vengono sostituiti. Con un allenamento in corso, prima finiscilo o eliminalo. Se il backup ha la password, te la chiede.',
    'Subito dopo compare Annulla. Anche più tardi, per 30 giorni, i dati di prima si riprendono con Annulla l’ultimo ripristino, in Impostazioni › Backup.'],
    dove:['Impostazioni › Backup','set:backup']},
  {id:'bk-password',q:'A cosa serve la password del backup e cosa succede se la dimentico?',a:[
    'Con la password il file del backup è cifrato: si apre solo con GymBoard e solo con quella password, e chi trova il file non legge nulla. Si imposta in Impostazioni › Backup › Password.',
    'Sullo stesso iPhone il ripristino non la chiede: GymBoard ricorda la chiave, non la password. Su un altro telefono sì.',
    'Se la dimentichi, i backup fatti con quella password non si aprono più: impostane una nuova e salva subito un backup nuovo.'],
    dove:['Impostazioni › Backup','set:backup']},
  {id:'bk-promemoria',q:'Cos’è il promemoria settimanale del backup?',a:[
    'Una notifica alle 9:00 del giorno che scegli, solo se ci sono dati nuovi e l’ultimo backup ha più di una settimana. Toccandola si apre Impostazioni › Backup. Se la ignori e non apri GymBoard, torna dopo tre settimane.',
    'Si accende in Impostazioni › Backup › Promemoria settimanale e servono le notifiche di GymBoard attive (Suono e notifiche). Con un account si spegne da solo, perché i dati sono già online; puoi riaccenderlo.'],
    dove:['Impostazioni › Backup','set:backup']},
  {id:'bk-cancella',q:'Cosa fa “Cancella tutti i dati”?',a:[
    'Toglie da questo telefono scheda, allenamenti, pesate e impostazioni, ed esce dall’account: GymBoard torna come alla prima apertura, con il benvenuto. I dati nel cloud restano.',
    'Prima ricorda di salvare un backup, e il pulsante si attiva dopo qualche secondo. Ripristinando un backup torna tutto com’era.'],
    dove:['Impostazioni › Backup','set:backup']}
]},
{g:'Problemi',d:[
  {id:'pb-novita',q:'L’app non mostra le novità dell’aggiornamento: cosa faccio?',a:[
    'Gli aggiornamenti si scaricano mentre usi GymBoard ed entrano in uso alla riapertura. Chiudila del tutto (scorrendola verso l’alto dalla schermata delle app aperte) e riaprila, con internet; a volte serve farlo due volte.',
    'Il numero della versione in uso è in fondo all’elenco delle Impostazioni.'],
    dove:['Impostazioni','set:main']},
  {id:'pb-memoria',q:'La memoria del telefono è piena: perdo dei dati?',a:[
    'No: se un salvataggio non riesce GymBoard lo dice e lascia tutto com’era, con il foglio ancora aperto per riprovare. Un allenamento resta aperto finché non si salva.',
    'Libera spazio sull’iPhone, oppure salva un backup ed elimina qualche allenamento vecchio, e riprova.']},
  {id:'pb-notifiche',q:'Le notifiche non arrivano: cosa controllo?',a:[
    '• GymBoard va aperta dall’icona della schermata Home, non da Safari.',
    '• In Impostazioni › Suono e notifiche, con GymBoard deve esserci “Attive su questo iPhone”, se no tocca Attiva notifiche. Prova con Invia una notifica di prova.',
    '• Nelle Impostazioni dell’iPhone › Notifiche › GymBoard (o ntfy) le notifiche devono essere consentite.',
    '• Una Full Immersion (Non disturbare, Sonno…) le blocca: aggiungi l’app alle consentite.',
    '• Serve internet; con ntfy, lo stesso canale in GymBoard e nell’app ntfy.'],
    dove:['Impostazioni › Suono e notifiche','set:notifiche']},
  {id:'pb-annulla',q:'Ho toccato qualcosa per sbaglio: posso annullare?',a:[
    'Dopo le azioni più importanti compare in basso, per qualche secondo, Annulla: giorno, esercizio, cardio, stretching, circuito o programma eliminati; allenamento eliminato o corretto nello Storico; serie copiata dall’ultima volta.',
    'Una serie segnata per sbaglio si corregge togliendo la spunta. Nelle Impostazioni e nei fogli, Annulla in alto chiude senza salvare.']}
]}
];
