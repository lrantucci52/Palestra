// Circuiti e cardio: scheda (fogli Circuito e Cardio), allenamento (giri con pause automatiche, esercizi a tempo,
// cardio con minuti e parametri o solo "fatto"), fine allenamento, storico, progressi, testi protetti
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const SEED=()=>{if(localStorage.getItem('gymboard-v1'))return;
  localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},
    scheda:[{id:'g1',nome:'Total body',colore:'#f97316',esercizi:[{id:'e1',nome:'Panca',serie:2,rep:'8'}]}],sessioni:[],peso:[]}));};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({...devices['iPhone 15 Pro'],colorScheme:theme});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(SEED);await pg.goto(APP);await pg.waitForTimeout(400);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),T=theme+': ';
const esci=()=>E(()=>{const c=confirmDel;confirmDel=(t,m,f)=>f();cancelSession();confirmDel=c;});
await E(()=>go('scheda'));await W(200);

// ── 1. "Aggiungi esercizio": esercizio, cardio o circuito ──
await pg.tap('#scheda-list .add-row');await W(300);
ok(await E(()=>[...document.querySelectorAll('#choice-acts button')].map(b=>b.textContent).join(',')==='Esercizio,Cardio,Stretching,Circuito,Annulla'),T+'Aggiungi: scelta tra Esercizio, Cardio, Stretching, Circuito');
await E(()=>[...document.querySelectorAll('#choice-acts button')][1].click());await W(300);
ok(await E(()=>document.getElementById('mo-cardio').classList.contains('open')&&document.getElementById('cd-mo-title').textContent==='Nuovo cardio'),T+'Cardio: si apre il foglio');
// parametri: dall'elenco e uno proprio; al terzo il menu sparisce
const aggiungi=v=>E(v=>{const s=document.querySelector('#cd-par .cd-add select');s.value=v;s.dispatchEvent(new Event('change'));},v);
await aggiungi('Velocità');await E(()=>{document.querySelector('#cd-par .cd-p .cd-v').value='10';});
await aggiungi('Pendenza');await E(()=>{document.querySelectorAll('#cd-par .cd-p .cd-v')[1].value='5';});
ok(await E(()=>[...document.querySelectorAll('#cd-par .cd-add option')].every(o=>o.value!=='Velocità'&&o.value!=='Pendenza')),T+'parametri gia\' scelti non ripetuti nel menu');
await aggiungi('__mio');
ok(await E(()=>!document.querySelector('#cd-par .cd-add')&&document.querySelectorAll('#cd-par .cd-p').length===3&&document.activeElement.classList.contains('cd-n')),T+'parametro proprio (nome e sigla da scrivere); al terzo niente piu\' "Aggiungi"');
await E(()=>{const r=document.querySelectorAll('#cd-par .cd-p')[2];r.querySelector('.cd-n').value='';r.querySelector('.cd-v').value='3';});
await E(()=>{document.getElementById('cd-nome').value='Tapis roulant';document.getElementById('cd-min').value='20';saveCardio();});await W(200);
ok(await E(()=>document.getElementById('mo-cardio').classList.contains('open')&&/nome del parametro/.test(document.getElementById('notif').textContent)),T+'parametro proprio senza nome: non salva e lo dice');
await E(()=>{const r=document.querySelectorAll('#cd-par .cd-p')[2];r.querySelector('.cd-n').value='<b>Watt</b>';r.querySelector('.cd-u').value='W';saveCardio();});await W(300);
const cd=await E(()=>getScheda()[0].esercizi.find(e=>e.tipo==='cardio'));
ok(cd&&cd.nome==='Tapis roulant'&&cd.minuti===20&&JSON.stringify(cd.parametri)===JSON.stringify([{nome:'Velocità',unita:'km/h',valore:'10'},{nome:'Pendenza',unita:'%',valore:'5'},{nome:'<b>Watt</b>',unita:'W',valore:'3'}]),T+'Cardio salvato: durata e 3 parametri con i valori');
ok(await E(()=>{const r=document.querySelector('#scheda-list .ex-cardio');return !!r&&!r.querySelector('b')&&r.textContent.includes('20 min · Velocità 10 km/h')&&r.textContent.includes('<b>Watt</b>');}),T+'Scheda: riga del cardio con durata e parametri (testi protetti)');
// togliere un parametro e riaprire
await E(()=>openCardio('g1',getScheda()[0].esercizi.find(e=>e.tipo==='cardio').id));await W(200);
ok(await E(()=>document.querySelectorAll('#cd-par .cd-p').length===3&&document.querySelectorAll('#cd-par .cd-p')[2].querySelector('.cd-n').value==='<b>Watt</b>'),T+'riaperto: parametri come salvati');
await E(()=>{document.querySelectorAll('#cd-par .cd-x')[2].click();});
ok(await E(()=>document.querySelectorAll('#cd-par .cd-p').length===2&&!!document.querySelector('#cd-par .cd-add')&&document.querySelectorAll('#cd-par .cd-v')[0].value==='10'),T+'tolto un parametro: torna "Aggiungi parametro", i valori scritti restano');
await E(()=>saveCardio());await W(200);

// ── 2. Circuito ──
await E(()=>openCircuito('g1',''));await W(300);
ok(await E(()=>document.querySelectorAll('#ci-list .ci-m').length===2&&document.getElementById('ci-giri').value===''&&minSecVal('ci-pausa-es')===15&&minSecVal('ci-pausa-giro')===90),T+'nuovo circuito: giri da scrivere (v66), 15 s e 1:30 di pausa, due righe pronte');
await E(()=>{document.getElementById('ci-giri').value='3';});
await E(()=>saveCircuito());await W(150);
ok(await E(()=>/almeno un esercizio/.test(document.getElementById('notif').textContent)),T+'senza esercizi: non salva');
await E(()=>{const r=document.querySelectorAll('#ci-list .ci-m');r[0].querySelector('.ci-n').value='Squat';r[0].querySelector('.ci-v').value='15';
  r[0].querySelector('.ci-s').value='2';
  r[1].querySelector('.ci-n').value='Plank';const u=r[1].querySelector('.ci-u');u.value='tempo';u.dispatchEvent(new Event('change'));});
ok(await E(()=>{const r=document.querySelectorAll('#ci-list .ci-m')[1];return r.querySelector('.ci-u').value==='tempo'&&r.querySelector('.ci-v').getAttribute('inputmode')==='numeric'&&r.querySelector('.ci-v').placeholder==='40';}),T+'menu "s": secondi con la tastiera numerica');
await E(()=>saveCircuito());await W(150);
ok(await E(()=>/secondi di Plank/.test(document.getElementById('notif').textContent)),T+'a tempo senza secondi: non salva');
await E(()=>{document.querySelectorAll('#ci-list .ci-m')[1].querySelector('.ci-v').value='2';ciAggiungi();});
ok(await E(()=>document.activeElement.classList.contains('ci-n')&&document.querySelectorAll('#ci-list .ci-m').length===3),T+'Aggiungi esercizio: riga nuova, pronta per scrivere');
await E(()=>{const r=document.querySelectorAll('#ci-list .ci-m')[2];r.querySelector('.ci-n').value='Burpees';r.querySelector('.ci-v').value='10';});
// sposta Burpees in cima con il suo ≡
const cdp=await ctx.newCDPSession(pg);const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const gr=await E(()=>{document.querySelectorAll('#ci-list .ci-m')[1].scrollIntoView({block:'center'});const g=document.querySelectorAll('#ci-list .hw-grip')[2].getBoundingClientRect(),f=document.querySelector('#ci-list .ci-m').getBoundingClientRect();return {x:g.x+g.width/2,y:g.y+g.height/2,t:f.top+8};});
await touch('touchStart',gr.x,gr.y);await W(60);for(let i=1;i<=10;i++){await touch('touchMove',gr.x,gr.y-(gr.y-gr.t)*i/10);await W(30);}await touch('touchEnd');await W(900);
ok(await E(()=>[...document.querySelectorAll('#ci-list .ci-n')].map(x=>x.value).join(',')==='Burpees,Squat,Plank'),T+'≡: Burpees spostato in cima');
await E(()=>{document.getElementById('ci-giri').value='2';document.getElementById('ci-pausa-es').dataset.sec='10';document.getElementById('ci-pausa-giro').dataset.sec='60';saveCircuito();});await W(300);
let c=await E(()=>getScheda()[0].esercizi.find(e=>e.tipo==='circuito'));
ok(c&&c.nome==='Circuito'&&c.giri===2&&c.pausaEs===10&&c.pausaGiro===60&&c.esercizi.map(m=>m.nome+':'+m.modo+':'+m.serie+':'+(m.rep||m.sec)).join(',')==='Burpees:rip:1:10,Squat:rip:2:15,Plank:tempo:1:2',T+'Circuito salvato: giri, pause, esercizi in ordine (serie a ogni giro, ripetizioni o tempo)');
const ids=c.esercizi.map(m=>m.id);
await E(()=>openCircuito('g1',getScheda()[0].esercizi.find(e=>e.tipo==='circuito').id));await W(200);await E(()=>saveCircuito());await W(200);
ok(await E(i=>getScheda()[0].esercizi.find(e=>e.tipo==='circuito').esercizi.map(m=>m.id).join()===i.join(),ids),T+'riaperto e salvato: gli esercizi tengono il loro codice (lo storico resta collegato)');
ok(await E(()=>{const r=document.querySelector('#scheda-list .ex-circ');return !!r&&/2 giri/.test(r.textContent)&&/10 s tra gli esercizi/.test(r.textContent)&&/1 min a fine giro/.test(r.textContent)&&r.querySelectorAll('.circ-m').length===3&&/Squat2 × 15 rip\./.test(r.textContent);}),T+'Scheda: il circuito con giri, pause ed esercizi (Squat 2 × 15 rip.)');
ok(await E(()=>/1 giorno, 5 esercizi/.test(document.getElementById('scheda-sub').textContent)),T+'conteggio: gli esercizi del circuito contano uno per uno ('+await E(()=>document.getElementById('scheda-sub').textContent)+')');
// pause diverse: "Pausa dopo" sotto ogni esercizio, non sotto l'ultimo (li' c'e' la pausa di fine giro)
await E(()=>openCircuito('g1',getScheda()[0].esercizi.find(e=>e.tipo==='circuito').id));await W(300);
ok(await E(()=>document.getElementById('ci-pausa-on').checked&&document.getElementById('ci-ptipo-row').style.display===''&&document.getElementById('ci-ptipo').value==='uguale'&&document.getElementById('ci-pes-row').style.display===''&&[...document.querySelectorAll('#ci-list .ci-p')].every(p=>getComputedStyle(p).display==='none')),T+'di base: stessa pausa per tutti, nessuna "Pausa dopo"');
await pg.selectOption('#ci-ptipo','diversa');await W(200);
ok(await E(()=>{const p=[...document.querySelectorAll('#ci-list .ci-p')].map(x=>getComputedStyle(x).display);return document.getElementById('ci-pes-row').style.display==='none'&&p.join()==='flex,flex,none';}),T+'"Diversa per ognuno": "Pausa dopo" sotto ogni esercizio tranne l\'ultimo');
await E(()=>{const r=document.querySelectorAll('#ci-list .ci-m');document.getElementById('cip-'+r[0].dataset.id).dataset.sec='20';saveCircuito();});await W(300);
c=await E(()=>getScheda()[0].esercizi.find(e=>e.tipo==='circuito'));
ok(c.pausaUguale===false&&c.esercizi[0].pausa===20&&c.esercizi[1].pausa===10,T+'salvato: pause diverse (Burpees 20 s, Squat 10 s)');
ok(await E(()=>{const t=document.querySelector('#scheda-list .ex-circ').textContent;return /pause diverse tra gli esercizi/.test(t)&&/10 rip\. · pausa 20 s/.test(t);}),T+'Scheda: "pause diverse" e la pausa di ogni esercizio');
// "Nessuna": nessuna pausa tra gli esercizi (resta quella di fine giro); riaprendo torna "Diversa per ognuno" con le pause di prima
await E(()=>openCircuito('g1',getScheda()[0].esercizi.find(e=>e.tipo==='circuito').id));await W(300);
ok(await E(()=>document.getElementById('ci-pausa-on').checked&&document.getElementById('ci-ptipo').value==='diversa'),T+'riaperto: pausa accesa, "Diversa per ognuno"');
await E(()=>document.getElementById('ci-pausa-on').closest('.cell').scrollIntoView({block:'center'}));
await pg.click('#mo-circuito .cell .sw');await W(200);
ok(await E(()=>!document.getElementById('ci-pausa-on').checked&&document.getElementById('ci-ptipo-row').style.display==='none'&&document.getElementById('ci-pes-row').style.display==='none'&&[...document.querySelectorAll('#ci-list .ci-p')].every(p=>getComputedStyle(p).display==='none')),T+'interruttore spento (niente pausa): spariscono tipo, durata e "Pausa dopo"');
await E(()=>saveCircuito());await W(300);
c=await E(()=>getScheda()[0].esercizi.find(e=>e.tipo==='circuito'));
ok(c.pausaUguale===true&&c.pausaEs===0&&c.pausaGiro===60,T+'salvato senza pausa tra gli esercizi (fine giro: 1 min)');
ok(await E(()=>{const t=document.querySelector('#scheda-list .ex-circ').textContent;return /senza pause tra gli esercizi/.test(t)&&/1 min a fine giro/.test(t);}),T+'Scheda: "senza pause tra gli esercizi"');
await E(()=>openCircuito('g1',getScheda()[0].esercizi.find(e=>e.tipo==='circuito').id));await W(300);
ok(await E(()=>!document.getElementById('ci-pausa-on').checked&&document.getElementById('ci-ptipo-row').style.display==='none'),T+'riaperto: interruttore spento');
await pg.click('#mo-circuito .cell .sw');await W(200);
ok(await E(()=>document.getElementById('ci-pausa-on').checked&&document.getElementById('ci-ptipo-row').style.display===''&&document.getElementById('ci-ptipo').value==='uguale'&&document.getElementById('ci-pes-row').style.display===''),T+'riacceso: torna "Uguale per tutti" con la durata');
await E(()=>{document.getElementById('ci-ptipo').value='diversa';ciPauseVis();const r=document.querySelectorAll('#ci-list .ci-m');document.getElementById('cip-'+r[0].dataset.id).dataset.sec='20';document.getElementById('cip-'+r[1].dataset.id).dataset.sec='10';saveCircuito();});await W(300);
c=await E(()=>getScheda()[0].esercizi.find(e=>e.tipo==='circuito'));
ok(c.pausaUguale===false&&c.esercizi[0].pausa===20&&c.esercizi[1].pausa===10,T+'di nuovo pause diverse (20 s, 10 s) per il resto della prova');
// elimina e annulla
await E(()=>{openCircuito('g1',getScheda()[0].esercizi.find(e=>e.tipo==='circuito').id);delCircuito();});await W(300);
ok(await E(()=>!getScheda()[0].esercizi.some(e=>e.tipo==='circuito')),T+'Elimina circuito');
ok(await E(()=>document.getElementById('undo-bar').style.display==='block'),T+'compare "Annulla"');
await pg.click('#undo-bar .undo-btn');await W(300);
ok(await E(()=>getScheda()[0].esercizi.map(e=>e.tipo||'es').join(',')==='es,cardio,circuito'),T+'Annulla: il circuito torna al suo posto');
// ordine: circuito prima del cardio (come se trascinato nella scheda)
await E(()=>{const l=getScheda()[0].esercizi;l.splice(1,0,l.splice(2,1)[0]);save();renderScheda();});

// ── 3. Allenamento ──
await E(()=>startSession('g1'));await W(300);
const st=await E(()=>_sess.esercizi.map(e=>e.tipo==='cardio'?'cardio':e.circuito?'c:'+e.nome+':'+e.serie.length:e.nome).join(','));
ok(st==='Panca,c:Burpees:2,c:Squat:4,c:Plank:2,cardio',T+'allenamento: esercizi del circuito uno dopo l\'altro, una serie per giro, poi il cardio ('+st+')');
ok(await E(()=>document.querySelectorAll('#pg-session .ex-card.circ').length===1&&document.querySelector('#pg-session .ex-card.circ').classList.contains('chiuso')&&/0 di 5 esercizi/.test(document.querySelector('.s-nav-s').textContent)),T+'un solo blocco per il circuito, chiuso all\'inizio; 5 esercizi in tutto');
await E(()=>{const c=document.querySelector('#sess-circ-1 .ex-tg');c.scrollIntoView();});await pg.tap('#sess-circ-1 .ex-tg');await W(300);
ok(await E(()=>_sess.esercizi.slice(1,4).every(e=>!e.chiuso)&&document.querySelectorAll('#sess-circ-1 .ci-gh').length===2&&document.querySelectorAll('#sess-circ-1 .ci-giro').length===1),T+'aperto: tutto il circuito; giro 1 aperto, giro 2 chiuso');
ok(await E(()=>document.querySelector('#sess-circ-1 .ci-es.ora .ci-es-n').textContent==='Burpees'&&/Adesso/.test(document.querySelector('#sess-circ-1 .ci-gh').textContent)),T+'evidenziato il primo esercizio del giro 1');
// serie del circuito senza peso: niente avviso, pausa tra gli esercizi
await E(()=>{updSet(1,0,'rep','10');});await pg.tap('#set-row-1-0 .set-chk');await W(400);
ok(await E(()=>!document.getElementById('mo-choice').classList.contains('open')&&_sess.esercizi[1].serie[0].completata),T+'serie a corpo libero nel circuito: nessun avviso "Manca il peso"');
ok(await E(()=>_restRunning&&_restTotal===20),T+'pausa dopo Burpees: la sua, 20 s');
ok(await E(()=>document.querySelector('#sess-circ-1 .ci-es.ora .ci-es-n').textContent==='Squat'),T+'evidenziato il prossimo: Squat');
await pg.tap('#set-row-2-0 .set-chk');await W(300);
ok(await E(()=>document.querySelectorAll('#sess-circ-1 .ci-giro .ci-es')[1].querySelectorAll('.set-row-swipe').length===2&&/2 × 15 rip\./.test(document.querySelectorAll('#sess-circ-1 .ci-es-p')[1].textContent)&&document.querySelector('#sess-circ-1 .ci-es.ora .ci-es-n').textContent==='Squat'&&_restTotal===10),T+'Squat 2 × 15: due serie nel giro, dopo la prima resta evidenziato Squat, pausa tra le serie');
await pg.tap('#set-row-2-1 .set-chk');await W(300);
// esercizio a tempo: conto alla rovescia (la pausa si ferma), allo zero i secondi nel campo e la spunta lampeggia
await pg.tap('#ci-play-3-0');await W(300);
ok(await E(()=>!_restRunning&&!!_tempo&&document.getElementById('ci-play-3-0').classList.contains('run')),T+'a tempo: parte il conto alla rovescia, la pausa si ferma');
await W(2300);
ok(await E(()=>!_tempo&&_sess.esercizi[3].serie[0].sec==='2'&&!_sess.esercizi[3].serie[0].completata&&document.querySelector('#set-row-3-0 .set-chk').classList.contains('pronto')),T+'allo zero: 2 s nel campo, serie non segnata da sola, spunta che lampeggia');
await pg.tap('#set-row-3-0 .set-chk');await W(400);
ok(await E(()=>_restRunning&&_restTotal===60),T+'giro finito: pausa di fine giro (1 min)');
ok(await E(()=>/Fatto/.test(document.querySelectorAll('#sess-circ-1 .ci-gh')[0].textContent)&&/Adesso/.test(document.querySelectorAll('#sess-circ-1 .ci-gh')[1].textContent)&&document.querySelectorAll('#sess-circ-1 .ci-giro').length===1&&!!document.getElementById('set-row-1-1')),T+'giro 1 chiuso con "Fatto", giro 2 aperto');
// fermato a meta': tiene il tempo fatto
await pg.tap('#ci-play-3-1');await W(1100);await pg.tap('#ci-play-3-1');await W(300);
ok(await E(()=>!_tempo&&['1','2'].includes(_sess.esercizi[3].serie[1].sec)),T+'fermato prima della fine: tiene i secondi fatti ('+await E(()=>_sess.esercizi[3].serie[1].sec)+')');
// riapertura del giro 1 e "Aggiungi giro"
await E(()=>{const k=_sess.esercizi[1].circuito.id+':0';ciGiro(k);});await W(200);
ok(await E(()=>document.querySelectorAll('#sess-circ-1 .ci-giro').length===2),T+'tocco su "Giro 1": si riapre');
await E(()=>ciAggiungiGiro(1));await W(200);
ok(await E(()=>_sess.esercizi.slice(1,4).map(e=>e.serie.length).join()==='3,6,3'&&document.querySelectorAll('#sess-circ-1 .ci-gh').length===3),T+'Aggiungi giro: un giro in piu\' per ogni esercizio (Squat con le sue 2 serie)');
// pillola dell'ultimo peso e testi nelle righe del circuito
ok(await E(()=>!!document.querySelector('#set-row-1-1 input[data-kg]')&&!!document.querySelector('#set-row-3-1 input[data-kg]')),T+'righe del circuito con il campo kg come le altre serie');
// finisco il circuito: si chiude e si apre il cardio (la panca, ancora da fare, la chiudo prima: con un
// esercizio da fare gia' aperto l'app non ne apre un altro)
await E(()=>{_sess.esercizi[0].chiuso=true;renderSessionPage();});
await E(()=>{[1,2,3].forEach(i=>{for(let g=0;g<_sess.esercizi[i].serie.length;g++){const s=_sess.esercizi[i].serie[g];if(!s.completata){if(_sess.esercizi[i].modo!=='tempo')updSet(i,g,'rep','10');toggleSet(i,g);}}});});await W(1200);
ok(await E(()=>_sess.esercizi.slice(1,4).every(e=>e.chiuso)&&!_sess.esercizi[4].chiuso&&document.querySelector('#sess-circ-1').classList.contains('chiuso')&&/Completato/.test(document.querySelector('#sess-circ-1 .ex-sub').textContent)),T+'circuito finito: si chiude ("Completato") e si apre il cardio');
ok(await E(()=>_sess.esercizi[3].serie[2].sec==='0'),T+'serie a tempo segnata senza secondi: 0 (come per peso e ripetizioni)');
// cardio con minuti e parametri
ok(await E(()=>{const c=document.getElementById('sess-es-4');const i=[...c.querySelectorAll('.cd-in input')];return i.length===3&&i[0].placeholder==='20'&&i[1].placeholder==='10'&&i[2].placeholder==='5'&&!c.querySelector('.ultima');}),T+'cardio: minuti e parametri, in grigio quelli della scheda; prima volta senza "Ultima volta"');
await E(()=>{const i=[...document.querySelectorAll('#sess-es-4 .cd-in input')];i[0].value='25';i[0].dispatchEvent(new Event('input'));i[2].value='6';i[2].dispatchEvent(new Event('input'));});
await pg.tap('#sess-es-4 .cd-fatto');await W(300);
ok(await E(()=>{const e=_sess.esercizi[4];return e.completata&&e.minuti==='25'&&e.parametri[0].valore===''&&e.parametri[1].valore==='6'&&/4 di 5 esercizi/.test(document.querySelector('.s-nav-s').textContent);}),T+'Fatto: minuti e pendenza scritti, velocita\' come da scheda; il cardio conta tra gli esercizi fatti (4 di 5)');
ok(await E(()=>[...document.querySelectorAll('#sess-es-4 .cd-in input')].every(i=>i.disabled)&&document.querySelector('#sess-es-4 .cd-fatto').classList.contains('on')),T+'cardio fatto: campi bloccati, pulsante verde');
// recupero dopo chiusura dell'app: blocco e cardio come prima
await E(()=>{quickSaveSession();_sess=null;document.getElementById('pg-session').classList.remove('on');document.getElementById('session-content').innerHTML='';_checkRecovery();});await W(300);
await pg.click('#rec-yes');await W(400);
ok(await E(()=>document.querySelectorAll('#pg-session .ex-card.circ').length===1&&_sess.esercizi[4].completata&&_sess.esercizi[4].minuti==='25'),T+'app riaperta e allenamento ripreso: circuito e cardio come prima');
// fine: riepilogo con il cardio; "Da tenere nella scheda" chiede solo il giro aggiunto (v64), non i valori del cardio
await E(()=>endSession());await W(400);
ok(await E(()=>{const t=document.getElementById('session-end-summary').textContent;return /Tapis roulant/.test(t)&&/25 min/.test(t)&&/Pendenza 6/.test(t)&&_aggCorrenti.length===1&&_aggCorrenti[0].sub==='Giri: 2 → 3';}),T+'riepilogo: cardio con quanto fatto; da tenere nella scheda solo il giro aggiunto ('+await E(()=>_aggCorrenti.map(a=>a.txt+': '+a.sub).join('; '))+')');
await E(()=>saveSession());await W(400);
const ss=await E(()=>S.sessioni[S.sessioni.length-1]);
ok(ss.esercizi.length===5&&ss.esercizi[1].circuito&&ss.esercizi[3].modo==='tempo'&&ss.esercizi[4].tipo==='cardio'&&!('ultima' in ss.esercizi[4])&&!('chiuso' in ss.esercizi[1]),T+'salvato: esercizi del circuito con il loro circuito, cardio con i valori; niente dati temporanei');
// storico
await E(()=>openStoricoDetail(S.sessioni[S.sessioni.length-1].id));await W(300);
ok(await E(()=>{const t=document.getElementById('storico-detail-content').textContent;return /Tapis roulant/.test(t)&&/25 min · Velocità 10 km\/h · Pendenza 6 %/.test(t)&&/2 s/.test(t)&&/Circuito/.test(t);}),T+'storico: cardio (velocita\' presa dalla scheda), secondi degli esercizi a tempo, etichetta del circuito');
await E(()=>closeMo());
// progressi: il cardio non e' tra gli esercizi con i carichi
await E(()=>go('progressi'));await W(300);
ok(await E(()=>![...document.querySelectorAll('#prog-sel option')].some(o=>/tapis/i.test(o.textContent))&&[...document.querySelectorAll('#prog-sel option')].some(o=>/burpees/i.test(o.textContent))),T+'Progressi: cardio escluso dai carichi, esercizi del circuito presenti');
// seconda volta: "Ultima volta" del cardio
await E(()=>startSession('g1'));await W(300);
ok(await E(()=>/25 min/.test((document.querySelector('#sess-es-4 .cd-ult')||{}).textContent||'')),T+'la volta dopo: "Ultima volta" del cardio con quanto fatto');
// impostazione "solo fatto"
await E(()=>{openSettings('allenamento');});await W(200);
ok(await E(()=>document.getElementById('set-cardio-par').checked),T+'Impostazioni: cardio con minuti e parametri, attivo di base');
await E(()=>{document.getElementById('set-cardio-par').checked=false;saveSettings();});await W(300);
ok(await E(()=>!document.querySelector('#sess-es-4 .cd-in')&&!!document.querySelector('#sess-es-4 .cd-fatto')&&/Velocità/.test(document.querySelector('#sess-es-4 .ex-sub').textContent)),T+'spento: solo "Segna come fatto", i valori della scheda restano come promemoria');
await esci();await E(()=>{S.settings.cardioParametri=true;save();});
// solo cardio: niente "Sessione vuota"
await E(()=>{startSession('g1');toggleCardio(4);endSession();});await W(300);
ok(await E(()=>document.getElementById('mo-session-end').classList.contains('open')&&!document.getElementById('mo-confirm').classList.contains('open')),T+'solo cardio fatto: si salva senza chiedere "Sessione vuota"');
await E(()=>closeMo());await esci();
// Home: prossimo allenamento con circuito e cardio
await E(()=>{S.settings.homeWidgets=[{id:'prossimo',on:true}];go('home');});await W(300);
ok(await E(()=>{const t=document.querySelector('.wg-prossimo').textContent;return /Circuito2 giri · 3 esercizi/.test(t)&&/Tapis roulant20 min/.test(t);}),T+'Home, Prossimo allenamento: circuito e cardio in breve');
ok(errs.length===0,T+'nessun errore JS '+errs.join('|'));
await ctx.close();}
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
