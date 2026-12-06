// Home a widget: scelta e ordine, foglio "Widget della Home", modalita' modifica (tenere premuto, −, spostare, Fine),
// Impostazioni › Home (Salva/Annulla), tocchi che portano alle pagine, dati manomessi, impaginazione a 320 e 390 px
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const SEED=()=>{if(localStorage.getItem('gymboard-v1'))return;
  // date contate dal lunedi' di questa settimana: d(0) e' sempre in questa settimana, d(9) e d(30) prima (l'orologio della
  // pagina non si ferma: il blocco dei tocchi dopo un trascinamento usa l'ora vera)
  const d=n=>{const x=new Date();x.setHours(12,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7)-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
  const ex=(id,nome,kg)=>({esercizioId:id,nome,serie:[0,1,2].map(k=>({peso:kg,rep:'8',completata:true}))});
  localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,pesoObiettivo:76},
    scheda:[{id:'g1',nome:'Petto',colore:'#f97316',esercizi:[{id:'e1',nome:'Panca Piana',serie:3,rep:'8',obiettivo:110},{id:'e2',nome:'Croci',serie:3,rep:'12'}]},
      {id:'g2',nome:'Schiena e bicipiti con un nome molto lungo per vedere i puntini',colore:'#3b82f6',esercizi:[{id:'e6',nome:'Lat Machine',serie:4,rep:'10',obiettivo:50}]},
      {id:'g3',nome:'Gambe',colore:'#22c55e',esercizi:[{id:'e11',nome:'Squat',serie:4,rep:'8'}]}],
    sessioni:[{id:'s1',schedaId:'g1',data:d(30),durata:58,esercizi:[ex('e1','Panca Piana',90),ex('e11','Squat',100)]},
      {id:'s2',schedaId:'g2',data:d(9),durata:50,esercizi:[ex('e6','Lat Machine',55)]},
      {id:'s3',schedaId:'g1',data:d(0),durata:61,esercizi:[ex('e1','Panca Piana',100),ex('e11','Squat',95),ex('e2','Croci',20)]}],
    peso:[{data:d(40),kg:80},{data:d(10),kg:79},{data:d(0),kg:78.5}],pr:{e1:{peso:100,data:d(0)},e6:{peso:55,data:d(9)}}}));};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({...devices['iPhone 15 Pro'],viewport:{width:393,height:852},colorScheme:theme});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:require('fs').readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errs.push(m.text());});
await pg.addInitScript(SEED);
await pg.goto(APP);await pg.waitForTimeout(500);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
const cdp=await ctx.newCDPSession(pg);
const touch=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const ids=()=>E(()=>[...document.querySelectorAll('#home-widgets .wg')].map(w=>w.dataset.w).join(','));
const T=theme+': ';

// ── 1. Widget di partenza e dati salvati ──
ok(await ids()==='prossimo,giorni,peso,ultimo,riepilogo,strumenti',T+'Home di partenza: i 6 widget scelti, "Prossimo allenamento" per primo ('+await ids()+')');
ok(await E(()=>homeWidgets().filter(w=>!w.on).map(w=>w.id).join(','))==='settimana,esercizio,volume,record',T+'Allenamenti, Esercizio, Volume e Record spenti finche\' non si aggiungono');
ok(await E(()=>{S.settings.homeWidgets=[null,{id:'x'},{id:'peso',on:false},{id:'peso',on:true},{id:'__proto__'},'a',{id:'ultimo'}];
  return homeWidgets().map(w=>w.id+(w.on?'':'-')).join(',');})==='peso-,ultimo,prossimo,giorni,settimana-,esercizio-,volume-,record-,riepilogo,strumenti',T+'dati manomessi: voci sconosciute e doppioni ignorati, i mancanti in fondo');
// i widget scelti e salvati restano come sono (anche Prossimo spento e Allenamenti acceso)
ok(await E(()=>{S.settings.homeWidgets=HOME_WIDGET.map(w=>({id:w.id,on:w.id!=='prossimo'}));return homeWidgets().filter(w=>w.on).map(w=>w.id).join(',');})==='giorni,settimana,peso,ultimo,esercizio,volume,record,riepilogo,strumenti',T+'scelte salvate: restano quelle');
// contenuti: tutti i widget accesi
await E(()=>{S.settings.homeWidgets=HOME_WIDGET.map(w=>({id:w.id,on:true}));renderHome();});

// ── 2. Contenuti ──
ok(await E(()=>document.querySelector('.wg-settimana .wg-num').textContent==='1'&&document.querySelectorAll('.wg-seg span.on').length===1&&document.querySelectorAll('.wg-seg span').length===3),T+'Allenamenti: 1 di 3 fatti, tacche giuste');
ok(await E(()=>document.querySelectorAll('.wg-giorni .wd').length===7&&document.querySelectorAll('.wg-giorni .wd.oggi').length===1),T+'Questa settimana: 7 giorni, oggi segnato');
ok(await E(()=>document.querySelector('.wg-ultimo .wg-un-t').textContent==='Petto'&&/^1 record$/.test(document.querySelector('.wg-ultimo .pill').textContent)),T+'Ultimo allenamento: Petto, 1 record (Panca 100>90; Croci la prima volta non conta; Squat 95<100)');
ok(await E(()=>[...document.querySelectorAll('.wg-ultimo .wg-st-v')].map(x=>x.textContent).join('|')==='61min|'+(2400+2280+480).toLocaleString('it-IT')+'kg|9'),T+'Ultimo allenamento: durata, volume, serie');
ok(await E(()=>{const r=[...document.querySelectorAll('.wg-record .wg-rr-n')].map(x=>x.textContent).join(',');const o=[...document.querySelectorAll('.wg-record .wg-ob-v')].map(x=>x.textContent).join(',');return r==='Panca Piana,Lat Machine'&&o==='100 / 110 kg,Raggiunto';}),T+'Record e obiettivi: record recenti e obiettivi (non raggiunti prima)');
ok(await E(()=>document.querySelector('.wg-peso .wg-num').textContent==='78,5kg'&&!!document.querySelector('.wg-peso svg.wg-spark polyline')),T+'Peso: ultima pesata e andamento');
ok(await E(()=>/^Schiena/.test(document.querySelector('.wg-prossimo .wg-un-t').textContent)&&document.querySelectorAll('.wg-prossimo .wg-pe').length===1),T+'Prossimo allenamento: il primo da fare (Schiena) con i suoi esercizi');
ok(await E(()=>document.querySelector('.wg-esercizio .wg-sel-t').textContent==='Panca Piana'&&document.querySelector('.wg-esercizio .wg-num').textContent==='100kg'&&/\+10 kg/.test(document.querySelector('.wg-esercizio .wg-s').textContent)),T+'Esercizio in evidenza: il piu\' allenato, ultimo peso e crescita');
await E(()=>{const s=document.querySelector('.wg-esercizio select');s.value=esKey('Squat','');s.dispatchEvent(new Event('change'));});
ok(await E(()=>S.settings.homeEsercizio==='squat'&&document.querySelector('.wg-esercizio .wg-sel-t').textContent==='Squat'&&document.querySelector('.wg-esercizio .wg-num').textContent==='95kg'&&!!document.querySelector('.wg-esercizio .hp-dv.rd')),T+'Esercizio: cambiato dal menu, salvato, calo in rosso');
ok(await E(()=>document.querySelectorAll('.wg-volume .wv-b').length===8&&document.querySelector('.wg-volume .wv-b.ora')!==null),T+'Volume: 8 settimane, quella in corso evidenziata');

// ── 3. Impaginazione: nessun elemento esce dalla sua scheda, niente scorrimento di lato ──
for(const w of [320,390]){await pg.setViewportSize({width:w,height:852});await W(150);
  const p=await E(()=>{const r=[];document.querySelectorAll('#home-widgets .wg-in').forEach(c=>{const cr=c.getBoundingClientRect();
    c.querySelectorAll('*').forEach(x=>{const xr=x.getBoundingClientRect();if(!xr.width||x.closest('select'))return;
      if(xr.left<cr.left-.5||xr.right>cr.right+.5)r.push(c.closest('.wg').dataset.w+': '+(typeof x.className==='string'?x.className:x.tagName));
      if((x.classList.contains('wg-t')||x.classList.contains('wg-num'))&&x.scrollWidth>x.clientWidth+1)r.push('tagliato '+x.textContent);});});
    if(document.documentElement.scrollWidth>innerWidth)r.push('scorrimento laterale');return r;});
  ok(p.length===0,T+w+'px: tutti i widget dentro le schede, titoli e numeri interi '+p.slice(0,4).join('; '));}
await pg.setViewportSize({width:393,height:852});
// da qui: la Home com'era di base fino alla v41 (Allenamenti e Record accesi, Prossimo spento), salvata come scelta
await E(()=>{S.settings.homeWidgets=['prossimo-','settimana','giorni','peso','ultimo','esercizio-','volume-','record','riepilogo','strumenti'].map(x=>({id:x.replace('-',''),on:!/-$/.test(x)}));save();renderHome();});

// ── 4. Foglio "Widget della Home": interruttori e ≡ ──
await pg.tap('#home-piede .home-mod');await W(400);
ok(await E(()=>document.getElementById('mo-home').classList.contains('open')&&document.querySelectorAll('#home-w-list .hw-row').length===10),T+'Modifica: si apre il foglio con i 10 widget');
await pg.tap('#home-w-list .hw-row[data-id=giorni] .sw');await W(200);
ok(await E(()=>!document.querySelector('#home-widgets .wg-giorni')&&homeWidgets().find(w=>w.id==='giorni').on===false&&JSON.parse(localStorage.getItem('gymboard-v1')).settings.homeWidgets.length===10),T+'interruttore spento: il widget sparisce subito ed e\' salvato');
await pg.tap('#home-w-list .hw-row[data-id=volume] .sw');await W(200);
ok(await E(()=>!!document.querySelector('#home-widgets .wg-volume')),T+'interruttore acceso: il widget compare');
// ≡ di "Allenamenti" (2a riga) trascinato in fondo
const g=await E(()=>{const r=document.querySelector('#home-w-list .hw-row[data-id=settimana] .hw-grip').getBoundingClientRect();const l=document.querySelector('#home-w-list').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,b:l.bottom};});
await touch('touchStart',g.x,g.y);await W(60);for(let i=1;i<=12;i++){await touch('touchMove',g.x,g.y+(g.b-g.y)*i/12);await W(30);}await touch('touchEnd');await W(900);
ok(await E(()=>{const l=homeWidgets().map(w=>w.id);return l[l.length-1]==='settimana'&&[...document.querySelectorAll('#home-w-list .hw-row')].pop().dataset.id==='settimana';}),T+'≡ trascinato in fondo: ordine salvato ('+await E(()=>homeWidgets().map(w=>w.id).join(','))+')');
ok(await E(()=>[...document.querySelectorAll('#home-widgets .wg')].pop().dataset.w==='settimana'),T+'la Home segue il nuovo ordine');
ok(await E(()=>[...document.querySelectorAll('#home-w-list .hw-row')].every(r=>!r.style.transform)),T+'dopo lo spostamento nessuna riga resta spostata');
await E(()=>closeMo());await W(300);

// ── 5. Modalita' modifica: tenere premuto, −, spostare, Fine ──
const c=async sel=>E(s=>{document.querySelector(s).scrollIntoView({block:'center'});const r=document.querySelector(s).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+Math.min(r.height/2,60)};},sel);
let p=await c('#home-widgets .wg-ultimo');
await touch('touchStart',p.x,p.y);await W(300);await touch('touchEnd');await W(200);
ok(await E(()=>!document.body.classList.contains('home-edit')&&document.getElementById('mo-storico-detail').classList.contains('open')),T+'tocco breve: niente modifica, si apre il widget (dettaglio dell\'allenamento)');
await E(()=>closeMo());await W(400);
await touch('touchStart',p.x,p.y);await W(650);await touch('touchEnd');await W(800);
ok(await E(()=>document.body.classList.contains('home-edit')&&!document.getElementById('home-fine').hidden&&getComputedStyle(document.querySelector('.wg-rm')).display==='block'),T+'tenendo premuto: i widget tremano, compaiono − e Fine');
ok(await E(()=>!document.getElementById('mo-storico-detail').classList.contains('open')),T+'il dito che si alza non apre il widget');
ok(await E(()=>document.querySelector('.home-mod .hm-e').offsetParent!==null&&document.querySelector('.home-mod .hm-n').offsetParent===null),T+'in fondo: "Aggiungi widget" al posto di Modifica');
p=await c('#home-widgets .wg-settimana .wk-row');
await pg.mouse.click(p.x,p.y);await W(300);
ok(await E(()=>!_sess&&document.body.classList.contains('home-edit')),T+'in modifica i tocchi sui widget non avviano allenamenti');
await E(()=>document.querySelector('#home-widgets .wg-peso').scrollIntoView({block:'center'}));await pg.tap('#home-widgets .wg-peso .wg-rm',{force:true});await W(500);   // trema: per Playwright non e' mai fermo
ok(await E(()=>!document.querySelector('#home-widgets .wg-peso')&&homeWidgets().find(w=>w.id==='peso').on===false&&document.body.classList.contains('home-edit')),T+'− toglie il widget e si resta in modifica');
// sposta "Ultimo allenamento" sotto "Record e obiettivi"
const prima=await ids();
p=await c('#home-widgets .wg-ultimo');const dest=await E(()=>{const r=document.querySelector('#home-widgets .wg-record').getBoundingClientRect();return r.y+r.height*.75;});
await touch('touchStart',p.x,p.y);await W(320);
for(let i=1;i<=14;i++){await touch('touchMove',p.x,p.y+(dest-p.y)*i/14);await W(30);}
await touch('touchEnd');await W(900);
const dopo=await ids();
ok(dopo.indexOf('record')<dopo.indexOf('ultimo')&&prima.indexOf('ultimo')<prima.indexOf('record'),T+'in modifica si trascina un widget: nuovo ordine ('+dopo+')');
ok(await E(()=>homeWidgets().filter(w=>w.on).map(w=>w.id).join(',')===[...document.querySelectorAll('#home-widgets .wg')].map(w=>w.dataset.w).join(',')&&[...document.querySelectorAll('#home-widgets .wg')].every(w=>!w.style.transform)),T+'ordine salvato, nessun widget resta spostato');
await pg.tap('#home-fine');await W(300);
ok(await E(()=>!document.body.classList.contains('home-edit')&&document.getElementById('home-fine').hidden),T+'Fine: si esce dalla modifica');
// uscita toccando fuori dai widget e cambiando pagina
p=await c('#home-widgets .wg-record');await touch('touchStart',p.x,p.y);await W(650);await touch('touchEnd');await W(800);
await E(()=>scrollTo(0,0));await W(100);await pg.mouse.click(30,60);await W(200);   // sul titolo "Ciao"
ok(await E(()=>!document.body.classList.contains('home-edit')),T+'tocco fuori dai widget: si esce dalla modifica');
await touch('touchStart',p.x,p.y);await W(650);await touch('touchEnd');await W(800);
await E(()=>go('scheda'));await E(()=>go('home'));
ok(await E(()=>!document.body.classList.contains('home-edit')),T+'cambiando pagina si esce dalla modifica');
// un trascinamento veloce fa scorrere, non entra in modifica
await touch('touchStart',p.x,p.y);for(let i=1;i<=6;i++){await touch('touchMove',p.x,p.y-i*20);await W(20);}await W(600);await touch('touchEnd');await W(300);
ok(await E(()=>!document.body.classList.contains('home-edit')),T+'scorrendo la pagina non si entra in modifica');

// ── 6. Impostazioni › Home: Annulla non cambia nulla, Salva applica ──
const st0=await E(()=>JSON.stringify(homeWidgets()));
await E(()=>openSettings('home'));await W(400);
ok(await E(()=>document.querySelectorAll('#set-w-list .hw-row').length===10),T+'Impostazioni › Home: elenco dei widget');
await pg.tap('#set-w-list .hw-row[data-id=strumenti] .sw');await W(150);
await E(()=>closeMo());await W(300);
ok(await E(s=>JSON.stringify(homeWidgets())===s&&!!document.querySelector('#home-widgets .wg-strumenti'),st0),T+'Annulla: nessuna modifica');
await E(()=>openSettings('home'));await W(400);
await pg.tap('#set-w-list .hw-row[data-id=strumenti] .sw');await E(()=>setPnl(''));
ok(await E(()=>!document.querySelector('#set-main .cell-v')),T+'categoria Home: solo il nome, nessun numero di widget accanto');
await E(()=>saveSettings());await W(400);
ok(await E(()=>!document.querySelector('#home-widgets .wg-strumenti')&&homeWidgets().find(w=>w.id==='strumenti').on===false),T+'Salva: il widget tolto sparisce dalla Home');

// ── 7. Tocchi che portano alle pagine ──
await E(()=>{S.settings.homeWidgets=HOME_WIDGET.map(w=>({id:w.id,on:w.id!=='esercizio'&&w.id!=='volume'}));S.settings.homeEsercizio='';save();go('home');});
await pg.tap('#home-widgets .wg-ultimo .wg-in');await W(400);
ok(await E(()=>document.getElementById('mo-storico-detail').classList.contains('open')),T+'Ultimo allenamento: apre il dettaglio');
await E(()=>closeMo());await W(300);
await pg.tap('#home-widgets .wg-giorni .wg-in');await W(500);
ok(await E(()=>curPage==='progressi'&&document.querySelector('.p-tab.on').dataset.ptab==='heatmap'),T+'Questa settimana: apre il Calendario');
await E(()=>go('home'));await W(200);
await pg.tap('#home-widgets .wg-riepilogo .wg-in');await W(500);
ok(await E(()=>curPage==='progressi'&&document.querySelector('.p-tab.on').dataset.ptab==='frequenza'),T+'Riepilogo: apre Frequenza');
await E(()=>go('home'));await W(200);
await pg.tap('#home-widgets .wg-settimana .wg-h');await W(400);
ok(await E(()=>curPage==='scheda'),T+'titolo di Allenamenti: apre la Scheda');
await E(()=>{S.settings.homeWidgets=[{id:'esercizio',on:true},{id:'volume',on:true},{id:'prossimo',on:true}];go('home');});await W(200);
await pg.tap('#home-widgets .wg-esercizio .wg-h');await W(500);
ok(await E(()=>curPage==='progressi'&&document.querySelector('.p-tab.on').dataset.ptab==='esercizi'&&document.getElementById('prog-sel').value==='panca piana'),T+'titolo di Esercizio: apre Carichi con quell\'esercizio');
await E(()=>go('home'));await W(200);
await pg.tap('#home-widgets .wg-volume .wg-in');await W(500);
ok(await E(()=>curPage==='progressi'&&document.querySelector('.p-tab.on').dataset.ptab==='volume'),T+'Volume: apre Volume');
await E(()=>go('home'));await W(200);
await pg.tap('#home-widgets .wg-prossimo .wg-go');await W(500);
ok(await E(()=>!!_sess&&_sess.schedaId==='g2'),T+'Prossimo allenamento: Inizia avvia Schiena');
await E(()=>{{const c=confirmDel;confirmDel=(t,m,f)=>f();cancelSession();confirmDel=c;}go('home');});   // esce dall'allenamento senza salvare

// ── 8. Testi dai dati sempre protetti ──
await E(()=>{const x='<img src=x onerror="window.__x=1">';S.sessioni.push({id:'"x',schedaId:'g1',data:ymd(new Date()),durata:1,esercizi:[{esercizioId:'z',nome:x,presa:x,serie:[{peso:50,rep:'5',completata:true}]}]});
  S.pr['z']={peso:50,data:x};S.settings.homeEsercizio=esKey(x,x);getScheda()[0].nome=x;getScheda()[0].colore='red;background:url(x)';
  S.settings.homeWidgets=homeWidgets().map(w=>({id:w.id,on:true}));renderHome();});await W(300);
ok(await E(()=>!document.querySelector('#home-widgets img')&&!window.__x),T+'nomi con codice: mostrati come testo, niente codice eseguito');
// ── 9. Scheda: Inizia allenamento in ogni giorno e giorni fatti questa settimana (Impostazioni › Allenamento) ──
await E(()=>{S.sessioni=S.sessioni.filter(s=>s.id!=='"x');getScheda()[0].nome='Petto';go('scheda');});await W(300);
ok(await E(()=>document.querySelectorAll('#scheda-list .day-start').length===3),T+'Scheda: una riga Inizia per giorno');
ok(await E(()=>{const t=[...document.querySelectorAll('#scheda-list .day-start .row-s')].map(x=>x.textContent);return /^Fatto /.test(t[0])&&!!document.querySelector('#scheda-list .day[data-id=g1] .day-start .ok')&&t[1]==='Da fare questa settimana'&&t[2]==='Da fare questa settimana';}),T+'Scheda: fatto (in verde) e da fare questa settimana');
await E(()=>toggleGiorno('g2'));await W(300);
ok(await E(()=>{const d=document.querySelector('#scheda-list .day[data-id=g2]');return d.classList.contains('chiuso')&&d.querySelector('.day-start').offsetParent!==null&&d.querySelector('.ex-row').offsetParent===null;}),T+'giorno chiuso: resta visibile solo Inizia');
await pg.tap('#scheda-list .day[data-id=g2] .day-start');await W(500);
ok(await E(()=>!!_sess&&_sess.schedaId==='g2'&&document.getElementById('pg-session').classList.contains('on')),T+'Inizia dalla Scheda avvia quel giorno');
await E(()=>{{const c=confirmDel;confirmDel=(t,m,f)=>f();cancelSession();confirmDel=c;}go('scheda');toggleGiorno('g2');openSettings('allenamento');});await W(300);
ok(await E(()=>document.getElementById('set-scheda-inizia').checked&&document.getElementById('set-scheda-fatti').checked),T+'Impostazioni: Inizia e Fatti attivi di base');
await E(()=>{document.getElementById('set-scheda-inizia').checked=false;saveSettings();go('scheda');});await W(300);
ok(await E(()=>!document.querySelector('#scheda-list .day-start')&&/^Fatto .* · 2 esercizi$/.test(document.querySelector('#scheda-list .day[data-id=g1] .day-s').textContent)&&/^Da fare · /.test(document.querySelector('#scheda-list .day[data-id=g2] .day-s').textContent)),T+'senza Inizia: lo stato passa sotto il nome del giorno');
await E(()=>{openSettings('allenamento');document.getElementById('set-scheda-fatti').checked=false;saveSettings();go('scheda');});await W(300);
ok(await E(()=>!document.querySelector('#scheda-list .day-start')&&!/Fatto|Da fare/.test(document.getElementById('scheda-list').textContent)),T+'tutto spento: la Scheda come prima');
await E(()=>{openSettings('allenamento');document.getElementById('set-scheda-inizia').checked=true;saveSettings();go('scheda');});await W(300);
ok(await E(()=>document.querySelectorAll('#scheda-list .day-start').length===3&&!document.querySelector('#scheda-list .day-start .row-s')),T+'solo Inizia: righe senza stato');
ok(errs.length===0,T+'nessun errore JS '+errs.join('|'));
await ctx.close();}
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
