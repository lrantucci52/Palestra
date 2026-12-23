// Correzioni della v54 (revisione generale dopo la v53): pesi con due decimali, menu con la freccia nei fogli, campi
// visibili dentro le celle, scorrimento sulle serie, esercizio aggiunto durante l'allenamento con "Ultima volta",
// obiettivo della Scheda dal peso piu' alto fatto
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 for(const theme of ['light','dark']){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],colorScheme:theme});
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{
   const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
   const ser=kg=>[0,1,2].map(()=>({peso:kg,rep:'8',completata:true,drops:[]}));
   if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},
   scheda:[{id:'g1',nome:'Petto',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8',obiettivo:110}]},
     {id:'g2',nome:'Spalle',esercizi:[{id:'e2',nome:'Lento avanti',serie:3,rep:'10'}]}],
   sessioni:[{id:'s1',schedaId:'g1',data:d(10),durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:ser(110)}]},
     {id:'s2',schedaId:'g1',data:d(3),durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:ser(90)}]},
     {id:'s3',schedaId:'g2',data:d(2),durata:40,esercizi:[{esercizioId:'e2',nome:'Lento avanti',presa:'',serie:ser(41.25)}]}],
   peso:[],pr:{e1:{peso:110,data:d(10)}}}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);const T=theme+': ';
 // ── pesi: fino a due decimali, come si scrivono ──
 ok(await E(()=>fmtKg(81.25)==='81,25'&&fmtKg(62.5)==='62,5'&&fmtKg(0.1+0.2)==='0,3'&&fmtKg(100)==='100'&&fmtKg(80)==='80'),T+'fmtKg: 81,25 resta 81,25, 62,5, 0,3, 100');
 // ── obiettivo nella Scheda: dal peso piu' alto fatto (110), non dall'ultimo allenamento (90) ──
 await E(()=>{go('scheda');openGiorno('g1');});await W(200);
 ok(await E(()=>/raggiunto/.test(document.querySelector('.ob-wrap').textContent)),T+'Scheda: obiettivo 110 kg raggiunto (fatto 110, l’ultima volta 90)');
 // Progressi › Carichi: "raggiunto" invece di 100%
 await E(()=>{closeMo();go('progressi');var q=document.getElementById('prog-sel');q.value='panca';buildChart('panca');});await pg.waitForSelector('#prog-stats .ob-label',{timeout:5000}).catch(()=>{});
 if(process.env.DBG)console.log('dbg prog',await E(()=>[document.getElementById('prog-stats')?.innerHTML.slice(0,600),document.getElementById('prog-sel')?.value,document.getElementById('prog-sel')?.innerHTML,document.getElementById('prog-empty')?.style.display]));
 ok(await E(()=>{var c=document.querySelector('#prog-stats .ob-label');return !!c&&/raggiunto/.test(c.textContent)&&!!c.querySelector('.ob-reached');}),T+'Progressi: obiettivo raggiunto (in verde)');
 // ── fogli: i menu hanno la freccia; i campi dentro una cella si vedono ──
 await E(()=>{go('scheda');openEsercizio('g1','e1');});await W(300);
 ok(await E(()=>/svg/.test(getComputedStyle(document.getElementById('es-recupero')).backgroundImage)),T+'foglio esercizio: il menu Recupero ha la freccia');
 await E(()=>{var c=document.getElementById('es-warmup');c.checked=true;toggleWarmupUI(c);});await W(100);
 ok(await E(()=>{var f=getComputedStyle(document.getElementById('es-warmup-count')),c=getComputedStyle(document.getElementById('es-warmup').closest('.cells'));
   return f.backgroundColor!==c.backgroundColor&&/svg/.test(f.backgroundImage);}),T+'riscaldamento: il menu "Quante" si vede nella cella (grigio, con la freccia)');
 ok(await E(()=>{var f=getComputedStyle(document.getElementById('es-warmup-rep')),c=getComputedStyle(document.getElementById('es-warmup').closest('.cells'));return f.backgroundColor!==c.backgroundColor;}),T+'riscaldamento: il campo Ripetizioni si vede nella cella');
 ok(await E(()=>getComputedStyle(document.getElementById('es-nome')).backgroundColor===getComputedStyle(document.querySelector('#mo-esercizio .cells')).backgroundColor),T+'i campi fuori dalle celle restano come prima (colore delle celle)');
 await E(()=>{var t=document.getElementById('es-rep-uniform-toggle');t.checked=false;toggleRepMode(t);});
 ok(await E(()=>document.querySelector('#es-rep-per-serie-wrap span').textContent==='Serie 1'),T+'ripetizioni per serie: "Serie 1" senza due punti');
 await E(()=>closeMo());await W(300);
 // ── allenamento: esercizio aggiunto durante, gia' fatto in un altro giorno ──
 await E(()=>startSession('g1'));await W(400);
 await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Lento avanti';document.getElementById('es-serie').value='3';document.getElementById('es-rep').value='10';saveEsercizio();});await W(400);
 const fly=await E(()=>{var e=_sess.esercizi[_sess.esercizi.length-1],c=document.getElementById('sess-es-'+(_sess.esercizi.length-1));
   return {id:e.esercizioId,n:(e.lastSerie||[]).length,ph:c.querySelector('input[data-kg]').placeholder,ult:!!c.querySelector('.ultima-v'),txt:c.querySelector('.ultima-v')?c.querySelector('.ultima-v').textContent:'',rec:e.recordKg};});
 ok(fly.id==='e2'&&fly.n===3&&fly.ult&&/41,25/.test(fly.txt)&&fly.ph==='41,25'&&fly.rec===41.25,T+'esercizio aggiunto gia’ fatto: "Ultima volta" 41,25, numeri in grigio, record, stesso codice ('+JSON.stringify(fly)+')');
 await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Mai fatto';document.getElementById('es-serie').value='3';document.getElementById('es-rep').value='10';saveEsercizio();});await W(300);
 ok(await E(()=>{var e=_sess.esercizi[_sess.esercizi.length-1];return e.esercizioId!=='e2'&&!(e.lastSerie||[]).length&&/Prima volta/.test(document.getElementById('sess-es-'+(_sess.esercizi.length-1)).textContent);}),T+'esercizio mai fatto: "Prima volta", codice nuovo');
 // aggiunto e salvato anche nella scheda, in un giorno che ha gia' lo stesso esercizio: mai due con lo stesso codice
 await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Panca';document.getElementById('es-serie').value='3';document.getElementById('es-rep').value='10';document.getElementById('es-save-to-plan').checked=true;saveEsercizio();});await W(300);
 // v63: la scheda cambia solo salvando l'allenamento con la voce accesa ("Tieni nella scheda" = accesa di base)
 ok(await E(()=>giornoById('g1').esercizi.length===1),T+'Panca aggiunta con “Tieni nella scheda”: la scheda non cambia subito');
 ok(await E(()=>{var pr=JSON.stringify(S.programmi);endSession();var a=_aggCorrenti.find(x=>x.txt==='Panca'),i=_aggCorrenti.indexOf(a),on=document.getElementById('agg-'+i).checked;
   _aggCorrenti.forEach((x,k)=>{document.getElementById('agg-'+k).checked=x===a;});_applicaAggiunte();var g=giornoById('g1'),ids=g.esercizi.map(x=>x.id);
   var r=on&&ids.length===2&&new Set(ids).size===2;S.programmi=JSON.parse(pr);S.scheda=getScheda();closeMo();return r;}),T+'Panca aggiunta e tenuta nella scheda dove c’e’ gia’: accesa nel riepilogo, due esercizi, codici diversi');
 // ── fine allenamento: differenza con due decimali ──
 await E(()=>{var i=_sess.esercizi.findIndex(x=>x.esercizioId==='e2');updSet(i,0,'peso','42,5');updSet(i,0,'rep','8');toggleSet(i,0);endSession();});await W(300);
 ok(await E(()=>/\+1,25 kg/.test(document.getElementById('session-end-summary').textContent)),T+'riepilogo: +1,25 kg (non +1,3)');
 await E(()=>closeMo());
 // ── scorrimento su una serie ──
 await E(()=>{restoreSession();_sess.esercizi.forEach(x=>x.chiuso=false);renderSessionPage();updSet(0,0,'peso','80');updSet(0,0,'rep','8');});await W(300);
 const swipe=async(sel,dx,dy)=>{const r=await E(s=>{var el=document.querySelector(s);el.scrollIntoView({block:'center'});var b=el.getBoundingClientRect();return {x:b.left+40,y:b.top+b.height/2};},sel);
   const c=await pg.context().newCDPSession(pg);
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x,y:r.y}]});
   for(let k=1;k<=6;k++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r.x+dx*k/6,y:r.y+dy*k/6}]});
   await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await W(450);
   if(process.env.DBG)console.log('dbg',JSON.stringify(r),await E(s=>{var el=document.querySelector(s),b=el.getBoundingClientRect();return [el.className,b.top,document.elementFromPoint(b.left+40,b.top+b.height/2)?.className,_sess.esercizi[0].serie[0].completata];},sel));};
 await swipe('#set-row-0-0',90,4);
 ok(await E(()=>_sess.esercizi[0].serie[0].completata===true),T+'scorrere a destra su una serie da fare: la segna');
 await swipe('#set-row-0-0',90,4);
 ok(await E(()=>_sess.esercizi[0].serie[0].completata===true),T+'scorrere a destra su una serie fatta: resta fatta (si toglie con la spunta)');
 await swipe('#set-row-0-1',4,60);
 ok(await E(()=>!document.querySelector('#set-row-0-1').classList.contains('swiping')),T+'dito che scorre in verticale: la riga non resta "in trascinamento"');
 // ── pannello + e −: "Modifica il numero" ──
 await E(()=>{_fermaTimer();_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();S.settings.seriePiuMeno=true;save();startSession('g1');});await W(400);
 await E(()=>document.querySelector('#set-row-0-0 input[data-kg]').click());await W(200);
 ok(await E(()=>{var i=document.getElementById('pm-kg-in');return document.activeElement===i&&i.value===''&&i.placeholder==='90';}),T+'di base (spento): la tastiera parte vuota, 90 in grigio');
 await E(()=>_pmChiudi());
 await E(()=>{S.settings.serieScrivi='modifica';save();document.querySelector('#set-row-0-1 input[data-kg]').click();});await W(200);
 ok(await E(()=>{var i=document.getElementById('pm-kg-in');return document.activeElement===i&&i.value==='90'&&i.selectionStart===2&&i.selectionEnd===2;}),T+'Modifica il numero accesa: 90 resta scritto, cursore in fondo');
 await pg.keyboard.type(',5');await W(100);
 await E(()=>_pmCambia('kg',1));await W(100);
 ok(await E(()=>_pm&&_pm.kg===91.5&&document.getElementById('pm-kg-in').value==='91,5'),T+'aggiunto ",5" e poi +: 91,5 scritto nel campo, sempre modificabile');
 await E(()=>{var i=document.getElementById('pm-kg-in');i.value='';i.dispatchEvent(new Event('input'));_pmScrivi('rep');});await W(100);
 ok(await E(()=>_pm.kg===0&&document.getElementById('pm-rep-in').value==='8'),T+'peso cancellato tutto = 0; ripetizioni con 8 gia’ scritto');
 await E(()=>_pmChiudi());
 await E(()=>{openSettings('al-serie');});await W(300);
 ok(await E(()=>{var r=document.getElementById('set-scrivi-row');return r.style.display!=='none'&&document.getElementById('set-serie-scrivi').checked===true;}),T+'Impostazioni: l’interruttore c’è (con + e − accesi) ed è acceso come salvato');
 await E(()=>{var c=document.getElementById('set-serie-pm');c.checked=false;_setPassoVis();});
 ok(await E(()=>document.getElementById('set-scrivi-row').style.display==='none'),T+'con + e − spenti la riga sparisce');
 await E(()=>{var c=document.getElementById('set-serie-pm');c.checked=true;_setPassoVis();document.getElementById('set-serie-scrivi').checked=false;saveSettings();});await W(300);
 ok(await E(()=>S.settings.serieScrivi==='sostituisci'),T+'Salva: la scelta si salva');
 // ── v56: ripetizioni solo intere (scheda, riscaldamento, per serie, circuito) ──
 await E(()=>{_pmChiudi&&_pmChiudi();closeMo();openEsercizio('g1','e1');});await W(400);
 const metti=(sel,v)=>E(([sel,v])=>{var i=document.querySelector(sel);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));return i.value;},[sel,v]);
 const batti=(sel,t)=>E(([sel,t])=>{var i=document.querySelector(sel);i.value='';for(const ch of t){i.value+=ch;i.dispatchEvent(new Event('input',{bubbles:true}));}return i.value;},[sel,t]);
 ok(await metti('#es-rep','8,5')==='8',T+'ripetizioni previste: "8,5" incollato diventa 8');
 ok(await batti('#es-rep','1,0')==='10',T+'ripetizioni previste: la virgola scritta non entra ("10")');
 ok(await metti('#es-warmup-rep','12.5')==='12',T+'riscaldamento: "12.5" diventa 12');
 ok(await E(()=>{var t=document.getElementById('es-rep-uniform-toggle');t.checked=false;toggleRepMode(t);return !!document.querySelector('input[data-si][data-num]');}),T+'ripetizioni per serie: campi solo interi');
 ok(await metti('input[data-si][data-num]','9,5')==='9',T+'ripetizioni per serie: "9,5" diventa 9');
 await E(()=>closeMo());
 ok(errs.length===0,T+'nessun errore JS '+errs.join(' | '));
 await ctx.close();}
 await b.close();
 console.log('RISULTATO: '+pass+' superati, '+fail+' falliti');process.exit(fail?1:0);
})().catch(e=>{console.log('INTERROTTO',e);process.exit(1);});
