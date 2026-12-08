// v50: inserimento rapido delle serie (Impostazioni › Allenamento › Serie, spente di base):
// "Copia dall'ultima volta" (un riquadro di "Ultima volta" scrive peso e ripetizioni nella serie nella stessa posizione,
// senza segnarla; Annulla; serie fatta o mancante) e "Pulsanti + e −" (il campo apre un pannello invece della tastiera:
// − e + con il passo scelto, numero scritto a mano, Fine = serie segnata; riscaldamento, drop, corpo libero,
// "Manca il peso", Annulla, Esc; non nei circuiti). Impostazioni: interruttori, passo del peso libero (di base 1 kg).
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
const SER=(kg,rep,x)=>Object.assign({peso:kg,rep:String(rep),completata:true},x||{});
const BASE={settings:{restTimer:90,nome:'Prova'},programmaAttivoId:'p1',
  programmi:[{id:'p1',nome:'Uno',scheda:[{id:'g1',nome:'Petto',colore:'#f97316',esercizi:[
    {id:'e1',nome:'Panca',serie:3,rep:'8-10',warmupEnabled:true,warmupCount:1,warmupRep:'10',dropset:true,dropsetSerie:[1],dropsetCount:1},
    {id:'e2',nome:'Trazioni',serie:2,rep:'8',corpoLibero:true}]}]}],
  sessioni:[{id:'s0',schedaId:'g1',programmaId:'p1',data:'2026-12-04',durata:50,ora:1,esercizi:[
    {esercizioId:'e1',nome:'Panca',presa:'',serie:[SER(80,8),SER(80,8,{drops:[{peso:60,rep:'6',completata:true}]}),SER(77.5,7),SER(75,8)],warmupSerie:[{peso:40,rep:'10',completata:true}]},
    {esercizioId:'e2',nome:'Trazioni',presa:'',corpoLibero:true,serie:[SER(0,10),SER(10,8)]}]}],
  peso:[],pr:{e1:{peso:80,data:'2026-12-04'},e2:{peso:10,data:'2026-12-04'}}};
(async()=>{const b=await chromium.launch();
try{
 const ctx=await b.newContext({...devices['iPhone 15 Pro']});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:require('fs').readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(base=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(base));},BASE);
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 const serie=(ei)=>E(ei=>_sess.esercizi[ei].serie.map(s=>[s.peso,s.rep,!!s.completata]),ei);
 const tocca=async sel=>{await pg.tap(sel);await W(250);};
 const aperto=()=>E(()=>document.getElementById('pmpick')&&document.getElementById('pmpick').classList.contains('open'));

 // 1. spente di base: riquadri semplici, campi con la tastiera
 await E(()=>startSession('g1'));await W(600);
 ok(await E(()=>S.settings.serieCopia!==true&&S.settings.seriePiuMeno!==true&&!document.querySelector('button.ultima-c')&&!!document.querySelector('span.ultima-c')),
   'di base spente: i riquadri di "Ultima volta" non sono pulsanti');
 await tocca('#set-row-0-0 input[data-kg]');
 ok(await E(()=>document.activeElement&&document.activeElement.matches('#set-row-0-0 input[data-kg]')&&!document.querySelector('.set-inp[readonly]')&&!(document.getElementById('pmpick')||{}).classList),
   'di base spente: il campo kg si scrive con la tastiera, nessun pannello');
 await E(()=>{document.activeElement.blur();_sessScendi();});await W(600);

 // 2. Impostazioni › Allenamento: interruttori e passo del peso (solo con + e −)
 await E(()=>openSettings('allenamento'));await W(600);
 ok(await E(()=>{var r=document.getElementById('set-passo-row');return !!document.getElementById('set-serie-copia')&&!!document.getElementById('set-serie-pm')&&r.style.display==='none'&&document.getElementById('set-mezzo-row').style.display==='none';}),
   'Impostazioni: due interruttori, "Passo del peso" nascosto con + e − spento');
 await E(()=>{var c=document.getElementById('set-serie-pm');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));});
 ok(await E(()=>document.getElementById('set-passo-row').style.display===''&&document.getElementById('set-mezzo-row').style.display===''&&!document.getElementById('set-serie-mezzo').checked&&document.getElementById('set-passo').value==='1'),'acceso + e −: compaiono "Tasto ,5" (spento) e "Passo del peso", di base 1 kg');
 await E(()=>{var p=document.getElementById('set-passo');p.focus();p.value='';});
 await pg.keyboard.type('0');await E(()=>document.getElementById('set-passo').blur());
 ok(await E(()=>document.getElementById('set-passo').value==='1'),'passo 0 (non valido): lasciando il campo torna 1');
 await E(()=>{var p=document.getElementById('set-passo');p.focus();p.value='';});
 await pg.keyboard.type('2a,5,7');
 ok(await E(()=>document.getElementById('set-passo').value==='2,57'),'passo: solo cifre e una virgola, due decimali ("2a,5,7" -> "2,57")');
 await E(()=>{var p=document.getElementById('set-passo');p.value='2,5';p.blur();document.getElementById('set-serie-copia').checked=true;saveSettings();});await W(500);
 ok(await E(()=>S.settings.serieCopia===true&&S.settings.seriePiuMeno===true&&S.settings.seriePasso===2.5&&JSON.parse(localStorage.getItem('gymboard-v1')).settings.seriePasso===2.5),
   'Salva: Copia accesa, + e − accesi, passo 2,5 kg salvato');
 await E(()=>{closeMo&&closeMo();restoreSession();});await W(700);

 // 3. Copia dall'ultima volta
 ok(await E(()=>document.querySelectorAll('#sess-es-0 button.ultima-c[data-a=ult-copia]').length===4&&!document.querySelector('#sess-es-0 span.ultima-c')),'acceso: i 4 riquadri della Panca sono pulsanti');
 await tocca('.ultima-c[data-li="2"]');
 ok(JSON.stringify(await serie(0))===JSON.stringify([['','',false],['','',false],[77.5,'7',false]]),'tocco sul 3° riquadro: serie 3 = 77,5 × 7, non segnata (le altre vuote)');
 ok(await E(()=>document.getElementById('undo-msg').textContent==='Serie 3 come l’ultima volta'&&getComputedStyle(document.getElementById('undo-bar')).display!=='none'),'avviso "Serie 3 come l’ultima volta" con Annulla');
 ok(await E(()=>{var i=document.querySelectorAll('#set-row-0-2 .set-inp');return i[0].value==='77,5'&&i[1].value==='7';}),'campi della serie 3: 77,5 e 7');
 await E(()=>doUndo());await W(200);
 ok(JSON.stringify(await serie(0))===JSON.stringify([['','',false],['','',false],['','',false]]),'Annulla: la serie 3 torna vuota');
 await tocca('.ultima-c[data-li="0"]');await E(()=>hideUndo());
 await tocca('#set-row-0-0 .set-chk');
 await tocca('.ultima-c[data-li="0"]');
 ok(await E(()=>/serie 1 è già fatta/.test(document.getElementById('notif').textContent))&&JSON.stringify((await serie(0))[0])===JSON.stringify([80,'8',true]),
   'serie 1 gia\' fatta: "La serie 1 è già fatta", nulla cambia');
 await tocca('.ultima-c[data-li="3"]');
 ok(await E(()=>/serie 4 non c’è/.test(document.getElementById('notif').textContent)&&_sess.esercizi[0].serie.length===3),'4° riquadro con 3 serie oggi: "Oggi la serie 4 non c’è", nessuna serie aggiunta');
 // corpo libero: "10 rip." -> solo le ripetizioni
 await E(()=>{if(_sess.esercizi[1].chiuso)toggleEs(1);});await W(400);
 await tocca('#sess-es-1 .ultima-c[data-li="0"]');
 ok(JSON.stringify((await serie(1))[0])===JSON.stringify(['','10',false]),'corpo libero, "10 rip.": peso vuoto, 10 ripetizioni, non segnata');
 // con "Segna la serie da sola": la copia non segna la serie
 await E(()=>{S.settings.autoSpunta=true;document.body.focus();});await tocca('#sess-es-1 .ultima-c[data-li="1"]');await W(300);
 ok(JSON.stringify((await serie(1))[1])===JSON.stringify([10,'8',false]),'con la spunta automatica: copiata (+10 × 8) ma non segnata');
 await E(()=>{S.settings.autoSpunta=false;hideUndo();});

 // 4. Pulsanti + e −: serie 2 della Panca (vuota, con un drop)
 await E(()=>{if(_sess.esercizi[0].chiuso)toggleEs(0);});await W(400);
 ok(await E(()=>{var i=document.querySelectorAll('#set-row-0-1 .set-inp');return i[0].readOnly&&i[1].readOnly&&i[0].dataset.pm==='s'&&i[0].getAttribute('aria-haspopup')==='dialog';}),'campi della serie: readonly, con il pannello');
 await tocca('#set-row-0-1 input[data-kg]');
 ok(await aperto(),'tocco sul kg della serie 2: si apre il pannello');
 ok(await E(()=>!(document.activeElement&&document.activeElement.classList.contains('set-inp'))&&!document.querySelector('.kg-sug')),'nessun campo della serie attivo, nessuna pillola "Ultima volta"');
 ok(await E(()=>document.activeElement&&document.activeElement.id==='pm-kg-in'&&document.getElementById('pm-kg').classList.contains('edit')&&document.activeElement.placeholder==='80'&&document.activeElement.value===''),
   'aperto toccando il peso: pronto a scrivere il peso, con la tastiera (80 in grigio)');
 ok(await E(()=>document.getElementById('pm-t').textContent==='Serie 2'&&document.getElementById('pm-sub').textContent==='Panca · Ultima volta 80 × 8'&&document.getElementById('pm-kg-s').textContent==='± 2,5 kg'),
   'titolo "Serie 2", "Panca · Ultima volta 80 × 8", "± 2,5 kg"');
 ok(await E(()=>_pm.kg===80&&_pm.rep===8&&document.getElementById('pm-kg-v').textContent==='80kg'&&document.getElementById('pm-rep-v').textContent==='8'),'parte da 80 kg e 8 (ultima volta)');
 await tocca('#pm-kg-p');await tocca('#pm-kg-p');await tocca('#pm-rep-m');
 ok(await E(()=>_pm.kg===85&&_pm.rep===7),'+ + sul peso (85), − sulle ripetizioni (7)');
 ok(await E(()=>document.activeElement.id==='pm-kg-in'&&document.activeElement.placeholder==='85'),'con la tastiera aperta + e − non la chiudono: il peso resta pronto, 85 in grigio');
 ok(JSON.stringify((await serie(0))[1])===JSON.stringify(['','',false]),'finche\' non si tocca Fine la serie non cambia');
 await tocca('#pm-rep-v');
 ok(await E(()=>document.getElementById('pm-rep').classList.contains('edit')&&document.activeElement.id==='pm-rep-in'&&document.activeElement.getAttribute('inputmode')==='numeric'&&document.activeElement.placeholder==='7'),
   'tocco sul numero: si scrive con la tastiera numerica (7 in grigio)');
 await pg.keyboard.type('1x2');await tocca('#pm-kg-v');
 ok(await E(()=>_pm.rep===12&&!document.getElementById('pm-rep').classList.contains('edit')&&document.activeElement.id==='pm-kg-in'),'scritto "1x2", poi tocco sul peso: 12 ripetizioni, si scrive il peso (la serie non si segna)');
 await pg.keyboard.type('82,5');await tocca('#pm-kg-m');
 ok(await E(()=>_pm.kg===80),'scritto 82,5 e poi −: 80 (il numero scritto vale, poi il passo)');
 await tocca('#pm-ok');await W(300);
 ok(!(await aperto())&&JSON.stringify((await serie(0))[1])===JSON.stringify([80,'12',true]),'Fine: serie 2 = 80 × 12, segnata');
 ok(await E(()=>!document.querySelector('#set-row-0-1 input[data-kg]').hasAttribute('data-pm')||document.querySelector('#set-row-0-1 input[data-kg]').disabled),'serie fatta: campo bloccato come sempre');
 // drop della serie 2 (ora attivo)
 await tocca('#drop-row-0-1-0 input:not([data-kg])');
 ok(await E(()=>document.getElementById('pm-t').textContent==='Drop 1'&&/serie 2/.test(document.getElementById('pm-sub').textContent)&&_pm.kg===60&&_pm.rep===6),'drop: "Drop 1", parte da 60 × 6');
 await tocca('#pm-ok');
 ok(await E(()=>{var d=_sess.esercizi[0].serie[1].drops[0];return d.completata&&d.peso===60&&d.rep==='6';}),'Fine: drop segnato 60 × 6');
 // riscaldamento
 await tocca('#wu-row-0-0 .set-inp');
 ok(await E(()=>document.getElementById('pm-t').textContent==='Riscaldamento 1'&&_pm.kg===40&&_pm.rep===10),'riscaldamento: "Riscaldamento 1", parte da 40 × 10');
 await tocca('#pm-ok');
 ok(await E(()=>{var w=_sess.esercizi[0].warmupSerie[0];return w.completata&&w.peso===40&&w.rep==='10';}),'Fine: riscaldamento segnato');
 // "Tasto ,5": spento = nascosto; acceso = mezzo chilo in piu' e, toccato di nuovo, in meno
 await tocca('#set-row-0-2 input[data-kg]');
 ok(await E(()=>document.getElementById('pm-mezzo').hidden),'"Tasto ,5" spento: niente ",5" nel pannello');
 await E(()=>_pmChiudi());await E(()=>{S.settings.serieMezzo=true;});
 await tocca('#set-row-0-2 input[data-kg]');
 ok(await E(()=>!document.getElementById('pm-mezzo').hidden&&_pm.kg===77.5&&document.getElementById('pm-mezzo').getAttribute('aria-pressed')==='true'),'acceso: ",5" visibile, premuto con 77,5 (ultima volta)');
 await tocca('#pm-mezzo');
 ok(await E(()=>_pm.kg===77&&document.getElementById('pm-mezzo').getAttribute('aria-pressed')==='false'),'",5" toccato con 77,5: 77 (mezzo chilo tolto)');
 await tocca('#pm-mezzo');
 ok(await E(()=>_pm.kg===77.5&&document.getElementById('pm-kg-v').textContent==='77,5kg'),'",5" di nuovo: 77,5');
 ok(await E(()=>document.activeElement.id==='pm-kg-in'&&document.getElementById('pm-kg').classList.contains('edit')&&document.activeElement.placeholder==='77,5'),'dopo ",5" il peso resta pronto da scrivere (tastiera aperta), 77,5 in grigio');
 await pg.keyboard.type('81,25');await tocca('#pm-mezzo');
 ok(await E(()=>_pm.kg===81.5),'scritto 81,25 e poi ",5": 81,5');
 await E(()=>{S.settings.seriePasso=1;});await tocca('#pm-kg-p');
 ok(await E(()=>_pm.kg===82.5&&document.getElementById('pm-mezzo').getAttribute('aria-pressed')==='true'),'con passo 1 il mezzo chilo resta: 81,5 + 1 = 82,5');
 await E(()=>{_pmChiudi();S.settings.seriePasso=2.5;S.settings.serieMezzo=false;});
 // Annulla e Esc: nulla cambia
 await tocca('#set-row-0-2 input[data-kg]');await tocca('#pm-kg-p');await tocca('#pmpick .sh-l');
 ok(!(await aperto())&&JSON.stringify((await serie(0))[2])===JSON.stringify(['','',false]),'Annulla: chiuso, serie 3 come prima');
 await tocca('#set-row-0-2 input[data-kg]');await pg.keyboard.press('Escape');await W(150);
 ok(!(await aperto()),'Esc chiude il pannello');
 // − spento a zero; "Manca il peso" con Annulla: peso vuoto (non "0"), ripetizioni scritte, serie da fare
 await tocca('#set-row-0-2 input[data-kg]');await pg.keyboard.type('0');await pg.keyboard.press('Enter');await W(100);
 ok(await E(()=>_pm.kg===0&&document.getElementById('pm-kg-m').disabled&&!document.getElementById('pm-kg-p').disabled),'peso 0: − spento, + attivo');
 ok(await E(()=>document.activeElement.id==='pm-rep-in'&&document.getElementById('pm-rep').classList.contains('edit')&&document.activeElement.placeholder==='7'),'✓ (Invio) dopo il peso: si passa alle ripetizioni (7 in grigio)');
 await tocca('#pm-ok');
 ok(await E(()=>document.getElementById('mo-choice').classList.contains('open')&&document.getElementById('choice-title').textContent==='Manca il peso'),'peso 0 e Fine: "Manca il peso"');
 await E(()=>[...document.querySelectorAll('#choice-acts button')].find(x=>x.textContent==='Annulla').click());await W(300);
 ok(JSON.stringify((await serie(0))[2])===JSON.stringify(['','7',false])&&await E(()=>document.querySelector('#set-row-0-2 input[data-kg]').value===''),'Annulla: peso vuoto, 7 ripetizioni scritte, serie da fare');
 // corpo libero: "Peso aggiunto", nessun avviso
 await E(()=>{if(_sess.esercizi[1].chiuso)toggleEs(1);});await W(400);
 await tocca('#set-row-1-0 input[data-kg]');
 ok(await E(()=>document.getElementById('pm-kg-l').textContent==='Peso aggiunto'&&_pm.kg===0&&_pm.rep===10),'corpo libero: "Peso aggiunto", 0 kg e 10 ripetizioni (scritte prima)');
 await tocca('#pm-kg-p');
 ok(await E(()=>document.getElementById('pm-kg-v').textContent==='+2,5kg'),'corpo libero: "+2,5 kg"');
 await tocca('#pm-ok');
 ok(JSON.stringify((await serie(1))[0])===JSON.stringify([2.5,'10',true])&&!(await E(()=>document.getElementById('mo-choice').classList.contains('open'))),'Fine: +2,5 × 10 segnata, nessun avviso');
 // tastiera: Invio sul campo apre il pannello
 await E(()=>{if(_sess.esercizi[0].chiuso)toggleEs(0);});await W(400);
 await E(()=>document.querySelector('#set-row-0-2 input[data-kg]').focus());await pg.keyboard.press('Enter');await W(150);
 ok(await aperto()&&await E(()=>document.activeElement&&document.activeElement.id==='pm-kg-in'),'Invio sul campo apre il pannello, pronto a scrivere il peso');await E(()=>_pmChiudi());
 // ✓ della tastiera (Invio): peso -> ripetizioni -> serie segnata, come con Fine
 await tocca('#set-row-0-2 input[data-kg]');await pg.keyboard.type('90');await pg.keyboard.press('Enter');await W(100);
 ok(await E(()=>_pm&&_pm.kg===90&&document.activeElement.id==='pm-rep-in'),'scritto 90 e ✓: peso 90, si scrivono le ripetizioni');
 ok(JSON.stringify((await serie(0))[2])===JSON.stringify(['','7',false]),'prima del secondo ✓ la serie non cambia');
 await pg.keyboard.type('6');await pg.keyboard.press('Enter');await W(300);
 ok(!(await aperto())&&JSON.stringify((await serie(0))[2])===JSON.stringify([90,'6',true]),'scritto 6 e ✓: pannello chiuso, serie 3 = 90 × 6 segnata');
 // toccando le ripetizioni si parte da li'; ✓ senza scrivere = valori del pannello, serie segnata
 await E(()=>{var s=_sess.esercizi[0].serie[2];s.completata=false;renderSessionPage();});await W(300);
 await tocca('#set-row-0-2 input:not([data-kg])');
 ok(await E(()=>document.activeElement.id==='pm-rep-in'&&!document.getElementById('pm-kg').classList.contains('edit')),'aperto toccando le ripetizioni: pronto a scrivere le ripetizioni');
 await pg.keyboard.press('Enter');await W(300);
 ok(!(await aperto())&&JSON.stringify((await serie(0))[2])===JSON.stringify([90,'6',true]),'✓ senza scrivere: la serie si segna con i numeri del pannello (90 × 6)');
 // lasciare il campo toccando il pannello o uscendo dalla finestra non segna nulla
 await E(()=>{var s=_sess.esercizi[0].serie[2];s.completata=false;s.peso='';s.rep='';renderSessionPage();});await W(300);
 await tocca('#set-row-0-2 input:not([data-kg])');await tocca('#pm-rep-p');
 ok(await aperto()&&await E(()=>!_sess.esercizi[0].serie[2].completata),'campo lasciato toccando +: niente serie segnata, pannello aperto');
 await E(()=>_pmChiudi());
 // circuito, esercizio a tempo: niente pannello
 ok(await E(()=>{_sess.esercizi[1].circuito={id:'c'};var a=_pmOn(1);delete _sess.esercizi[1].circuito;_sess.esercizi[1].modo='tempo';var b=_pmOn(1);delete _sess.esercizi[1].modo;return !a&&!b&&_pmOn(0);}),
   'circuito ed esercizio a tempo: niente pannello');
 // "Tasto ,5" dalle Impostazioni: salvato, riletto alla riapertura
 await E(()=>{_sessScendi();});await W(600);
 await E(()=>{openSettings('allenamento');document.getElementById('set-serie-mezzo').checked=true;saveSettings();});await W(400);
 ok(await E(()=>S.settings.serieMezzo===true&&JSON.parse(localStorage.getItem('gymboard-v1')).settings.serieMezzo===true),'Impostazioni: "Tasto ,5" acceso e salvato');
 await E(()=>{openSettings('allenamento');});await W(300);
 ok(await E(()=>document.getElementById('set-serie-mezzo').checked&&document.getElementById('set-serie-pm').checked&&document.getElementById('set-serie-copia').checked&&document.getElementById('set-passo').value==='2,5'),'riaperte: interruttori accesi e passo 2,5');
 await E(()=>{closeMo();restoreSession();});await W(700);
 // spento di nuovo: campi normali
 await E(()=>{S.settings.seriePiuMeno=false;S.settings.serieCopia=false;renderSessionPage();});
 ok(await E(()=>!document.querySelector('.set-inp[readonly]')&&!document.querySelector('button.ultima-c')),'spente: campi e riquadri come prima');
 // salvataggio dell'allenamento con i numeri del pannello
 ok(await E(()=>{var d=JSON.parse(localStorage.getItem('gymboard-active'));return d&&d.sess.esercizi[0].serie[1].peso===80&&d.sess.esercizi[0].serie[1].completata;}),'bozza salvata con la serie del pannello');
 ok(!errs.length,'nessun errore JS '+JSON.stringify(errs));
}catch(e){fail++;console.log('INTERROTTO',e.message);}
await b.close();console.log('RISULTATO',pass,'ok,',fail,'falliti');process.exit(fail?1:0);})();
