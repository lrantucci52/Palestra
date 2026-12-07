// Storico per programma, "Obiettivo/Minimo raggiunto", confronto peso+ripetizioni, peso precedente, ripetizioni numeriche
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
const ser=(arr)=>arr.map(([p,r])=>({peso:p,rep:String(r),completata:true}));
const DATA={settings:{restTimer:90},programmaAttivoId:'p1',
 programmi:[{id:'p1',nome:'Programma 1',scheda:[{id:'gA',nome:'Giorno A',colore:'#f00',esercizi:[
   {id:'e1',nome:'Panca',serie:3,rep:'8',recupero:90},
   {id:'e2',nome:'Squat',serie:3,rep:'8-10',recupero:90},
   {id:'e3',nome:'Lat',serie:4,rep:'10,8,6,4',repMode:'per_serie',recupero:90},
   {id:'e4',nome:'Trazioni',serie:3,rep:'8',recupero:90},
   {id:'e5',nome:'Curl',serie:3,rep:'max',recupero:90},
   {id:'e6',nome:'Dip',serie:3,rep:'8',recupero:90}]}]}],
 sessioni:[{id:'s1',schedaId:'gA',data:d(3),durata:50,esercizi:[
   {esercizioId:'e1',nome:'Panca',serie:ser([[80,8],[80,8],[80,7]])},
   {esercizioId:'e2',nome:'Squat',serie:ser([[100,8],[100,9],[100,8]])},
   {esercizioId:'e3',nome:'Lat',serie:ser([[50,10],[55,8],[60,6],[65,3]])},
   {esercizioId:'e4',nome:'Trazioni',serie:ser([[0,8],[0,8],[0,8]])},
   {esercizioId:'e5',nome:'Curl',serie:ser([[12,12],[12,10],[12,9]])},
   {esercizioId:'e6',nome:'Dip',serie:ser([[0,8],[0,6],[0,8]])}]},
  {id:'s0',schedaId:'gA',data:d(10),durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',serie:ser([[90,5]])}]}],pr:{}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 15 Pro']});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(x=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(x));},DATA);
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
 await E(()=>startSession('gA'));await W(300);
 const card=i=>E(i=>{const c=document.querySelectorAll('.ex-card')[i];return {ult:[...c.querySelectorAll('.ultima-c')].map(x=>x.textContent).join(' | '),
   inc:(c.querySelector('.can-inc b, .ci-pill')||{}).textContent||'',rec:(c.querySelector('.ex-sub').textContent.match(/Record [\d,]+ kg/)||[''])[0],
   ph:[...c.querySelectorAll('.set-row-swipe input[data-kg]')].map(x=>x.placeholder).join(','),
   rep:(()=>{const r=c.querySelector('.set-row-swipe input:not([data-kg])');return r.getAttribute('inputmode')+'/'+r.getAttribute('pattern');})()};},i);
 // programma esistente: come prima
 let c=await card(0);
 ok(c.ult==='80 × 8 | 80 × 8 | 80 × 7','programma esistente: "Ultima volta" come prima ('+c.ult+')');
 ok(c.rec==='Record 90 kg','record calcolato dallo storico: 90 kg');
 ok(c.ph==='80,80,80','al posto di "kg" il peso della stessa serie l\'ultima volta ('+c.ph+')');
 ok(c.rep==='numeric/[0-9]*','ripetizioni: tastiera numerica');
 // Com'e' andata l'ultima volta: "Obiettivo raggiunto" (tutte al massimo), "Minimo raggiunto" (tutte almeno al minimo), altrimenti niente
 ok(c.inc==='','3×8 fatto 8, 8, 7: nessun messaggio di successo');
 ok((await card(1)).inc==='Minimo raggiunto','range 8-10 fatto 8, 9, 8: "Minimo raggiunto"');
 ok((await card(2)).inc==='','10, 8, 6, 4 fatto 10, 8, 6, 3: niente');
 ok((await card(3)).inc==='Obiettivo raggiunto','a corpo libero 3×8 fatto 8, 8, 8: "Obiettivo raggiunto"');
 ok((await card(4)).inc==='','obiettivo non numerico ("max"): non si valuta');
 ok((await card(5)).inc==='','8, 6, 8 (manca una serie centrale): niente');
 ok(await E(()=>/valuta un aumento/.test(document.querySelectorAll('.ex-card')[3].querySelector('.can-inc').textContent)&&!document.querySelectorAll('.ex-card')[1].textContent.includes('aumento')),'"valuta un aumento" solo con l\'obiettivo raggiunto, mai col minimo');
 const ci=await E(()=>{const F=(rep,r,extra)=>_canIncrease(Object.assign({serie:r.length,rep:rep},extra||{}),{serie:r.map(x=>({peso:60,rep:String(x),completata:true}))});return [
   _canIncrease({serie:3,rep:'8'},{serie:[{peso:80,rep:'8',completata:true},{peso:80,rep:'8',completata:true}]}),
   F('8-10',[8,8,8,8]),F('8-10',[10,10,10,10]),F('8-10',[8,8,8,7]),F('8-10',[10,10,10,9]),F('8\u201310',[10,10,10,10]),
   _canIncrease({serie:2,rep:'8'},{serie:[{peso:60,rep:'10',completata:true,warmup:true},{peso:80,rep:'8',completata:true},{peso:80,rep:'8',completata:true}]}),
   F('10,8,6,4',[10,8,6,4],{repMode:'per_serie'}),F('10,8,6,4',[10,8,5,4],{repMode:'per_serie'}),F('10,8-10,max',[10,9,20],{repMode:'per_serie'}),
   F('max',[20,20]),F('AMRAP',[20,20]),F('12',[12,12,13])];});
 ok(JSON.stringify(ci)==='["","min","max","","min","max","max","max","","min","","","max"]','casi: serie mancanti; 4×8-10 con 8-8-8-8 minimo, 10-10-10-10 obiettivo, 8-8-8-7 niente, 10-10-10-9 minimo; trattino lungo; riscaldamento escluso; obiettivi diversi per serie; serie non numeriche saltate; tutto non numerico niente ('+JSON.stringify(ci)+')');
 // confronto peso poi ripetizioni
 const cmp=await E(()=>{const L={peso:80,rep:'8'};return [_cmpLast({peso:82.5,rep:'5'},L),_cmpLast({peso:80,rep:'9'},L),_cmpLast({peso:80,rep:'8'},L),_cmpLast({peso:80,rep:'7'},L),_cmpLast({peso:77.5,rep:'12'},L),
   _cmpLast({peso:0,rep:'10'},{peso:0,rep:'8'}),_cmpLast({peso:80,rep:''},L),_cmpLast({peso:0,rep:'8'},L)];});
 ok(JSON.stringify(cmp)==='[1,1,0,-1,-1,1,null,null]','confronto: peso piu\' alto ▲, stesso peso piu\' rip ▲, tutto uguale =, meno rip ▼, peso piu\' basso ▼ anche con piu\' rip, corpo libero per rip, senza rip niente ('+JSON.stringify(cmp)+')');
 await E(()=>{updSet(0,0,'peso','80');updSet(0,0,'rep','9');toggleSet(0,0);updSet(0,1,'peso','80');updSet(0,1,'rep','8');toggleSet(0,1);});await W(300);
 const sym=await E(()=>[...document.querySelectorAll('#sess-es-0 .set-n')].slice(0,2).map(x=>(x.querySelector('.up,.dn,.eq')||{}).textContent||''));
 ok(sym[0]==='▲'&&sym[1]==='=','nella scheda: 80×9 contro 80×8 = ▲, 80×8 contro 80×8 = "=" ('+sym.join(' ')+')');
 // ripetizioni solo numeri
 await pg.fill('#set-row-0-2 input:not([data-kg])','8a');await pg.type('#set-row-0-2 input:not([data-kg])','x');
 ok(await E(()=>document.querySelector('#set-row-0-2 input:not([data-kg])').value==='8'&&_sess.esercizi[0].serie[2].rep==='8'),'ripetizioni: le lettere vengono tolte (resta "8")');
 await E(()=>{_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();restSkip();});
 // nuovo programma: la scelta sta nel foglio (niente piu' domanda), di base "Solo da questo programma"
 await E(()=>{openEditProgramma('');});await W(400);
 ok(await E(()=>{const f=document.getElementById('np-fonti');return !f.hidden&&f.offsetParent!==null&&[...f.querySelectorAll('.np-opt')].map(b=>b.querySelector('.cell-t').textContent+'='+b.getAttribute('aria-checked')).join('|')==='Solo da questo programma=true|Da tutti i programmi=false|Da programmi scelti=false'&&document.getElementById('np-scelti').hidden;}),'nuovo programma: nel foglio "Record, Ultima volta e grafici", di base solo da questo');
 await E(()=>{document.getElementById('new-prog-nome').value='Forza';saveProgramma();});await W(500);
 ok(await E(()=>!document.getElementById('mo-choice').classList.contains('open')&&!document.getElementById('mo-new-prog').classList.contains('open')),'salvato subito, nessuna domanda');
 const pZ=await E(()=>S.programmi.find(p=>p.nome==='Forza'));ok(pZ&&pZ.storico==='proprio'&&await E(()=>S.programmaAttivoId)===pZ.id,'"Solo da questo programma": programma creato e in uso');
 await E(()=>{getScheda().push({id:'gZ',nome:'Z',colore:'#0f0',esercizi:[{id:'z1',nome:'Panca',serie:3,rep:'8',recupero:90}]});save();startSession('gZ');});await W(300);
 c=await card(0);ok(c.ult==='80 × 8 | 80 × 8 | 80 × 7'&&c.rec===''&&c.ph==='80,80,80'&&c.inc==='','programma "da zero", Panca mai fatta qui: ultima volta e numeri in grigio dall\'altro programma; record e "Puoi aumentare" no ('+JSON.stringify(c)+')');
 ok(await E(()=>/Ultima volta.*Programma 1/.test(document.querySelector('.ex-card .ultima-h').textContent)),'e dice da quale programma viene');
 await E(()=>{_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();});
 // da tutti i programmi
 await E(()=>{openEditProgramma('');document.getElementById('new-prog-nome').value='Volume';});await W(300);
 await pg.click('#np-fonti .np-opt[data-f="condiviso"]');await E(()=>saveProgramma());await W(500);
 const pC=await E(()=>S.programmi.find(p=>p.nome==='Volume'));ok(pC&&pC.storico==='condiviso'&&!pC.fonti,'"Da tutti i programmi": programma condiviso');
 await E(()=>{getScheda().push({id:'gC',nome:'C',colore:'#00f',esercizi:[{id:'c1',nome:'panca ',serie:3,rep:'8',recupero:90}]});save();startSession('gC');});await W(300);
 c=await card(0);ok(c.ult==='80 × 8 | 80 × 8 | 80 × 7'&&c.rec==='Record 90 kg'&&c.ph==='80,80,80'&&c.inc==='','programma condiviso: Panca con ultima volta, record e peso precedente dagli altri programmi (8, 8, 7: nessun messaggio)');
 await E(()=>{_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();});
 // da programmi scelti: elenco con "Seleziona tutti" / "Deseleziona tutti"; modificabile dopo; Progressi segue
 await E(()=>{openEditProgramma(S.programmi.find(p=>p.nome==='Forza').id);});await W(400);
 ok(await E(()=>document.querySelector('#np-fonti .np-opt[data-f="proprio"]').getAttribute('aria-checked')==='true'&&document.getElementById('new-prog-nome').value==='Forza'),'Modifica programma: si vede la scelta fatta');
 await pg.click('#np-fonti .np-opt[data-f="scelti"]');await W(200);
 const lista=()=>E(()=>[...document.querySelectorAll('#np-lista .np-p')].map(b=>b.querySelector('.cell-t').textContent+'='+b.getAttribute('aria-checked')+(b.disabled?'(fisso)':'')).join('|')+' / '+document.getElementById('np-tutti').textContent);
 ok(await lista()==='Forza (questo)=true(fisso)|Programma 1=false|Volume=false / Seleziona tutti','"Da programmi scelti": elenco, questo sempre incluso, gli altri da scegliere ('+await lista()+')');
 await pg.click('#np-tutti');ok(await lista()==='Forza (questo)=true(fisso)|Programma 1=true|Volume=true / Deseleziona tutti','"Seleziona tutti": tutti scelti, il pulsante diventa "Deseleziona tutti"');
 await pg.click('#np-tutti');ok(await lista()==='Forza (questo)=true(fisso)|Programma 1=false|Volume=false / Seleziona tutti','"Deseleziona tutti": nessuno');
 await pg.click('#np-lista .np-p:nth-child(2)');ok(await lista()==='Forza (questo)=true(fisso)|Programma 1=true|Volume=false / Seleziona tutti','tocco su un programma: scelto');
 ok(await E(()=>_moModificato('mo-new-prog')),'il foglio sa di avere modifiche (chiuso col dito chiede)');
 await E(()=>saveProgramma());await W(500);
 const pS=await E(()=>S.programmi.find(p=>p.nome==='Forza'));const p1=await E(()=>S.programmi.find(p=>p.nome==='Programma 1').id);
 ok(pS.storico==='scelti'&&JSON.stringify(pS.fonti)===JSON.stringify([p1]),'salvato: scelti = Programma 1');
 await E(()=>{S.programmaAttivoId=S.programmi.find(p=>p.nome==='Forza').id;S.scheda=getScheda();startSession('gZ');});await W(300);
 c=await card(0);ok(c.ult==='80 × 8 | 80 × 8 | 80 × 7'&&c.rec==='Record 90 kg','scelti: ultima volta e record da Programma 1 ('+JSON.stringify(c)+')');
 await E(()=>{_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();});
 // Progressi: riga "Dati di ..." con Cambia; i dati seguono la scelta
 await E(()=>{go('progressi');});await W(500);
 ok(await E(()=>{const f=document.querySelector('#pnl-esercizi .p-fonte');return !f.hidden&&f.textContent==='Dati di “Forza” e di un altro programmaCambia';}),'Progressi: "Dati di “Forza” e di un altro programma" con Cambia');
 await E(()=>{const p=S.programmi.find(p=>p.nome==='Forza');p.storico='proprio';delete p.fonti;save();renderAll();});await W(300);
 ok(await E(()=>document.querySelector('#pnl-esercizi .p-fonte').textContent.startsWith('Dati di “Forza”')&&_sessProgressi().length===0&&document.getElementById('prog-sel').options.length===1),'solo da Forza (nessun allenamento): Progressi senza i dati degli altri programmi');
 await E(()=>{const p=S.programmi.find(p=>p.nome==='Forza');p.storico='condiviso';save();renderAll();});await W(300);
 ok(await E(()=>document.querySelector('#pnl-esercizi .p-fonte').textContent==='Dati di tutti i programmiCambia'&&_sessProgressi().length===S.sessioni.length),'da tutti: "Dati di tutti i programmi", tutti gli allenamenti');
 await pg.click('#pnl-esercizi .p-fonte .link-tx');await W(700);
 ok(await E(()=>document.getElementById('mo-new-prog').classList.contains('open')&&document.getElementById('new-prog-nome').value==='Forza'&&document.activeElement.id!=='new-prog-nome'),'Cambia: apre il foglio del programma in uso (senza tastiera)');
 await E(()=>closeMo());await W(300);
 // un programma eliminato non conta piu' tra quelli scelti
 await E(()=>{const p=S.programmi.find(p=>p.nome==='Forza');p.storico='scelti';p.fonti=['nonc\'e',S.programmi.find(p=>p.nome==='Volume').id];});
 ok(await E(()=>_progScelti(S.programmi.find(p=>p.nome==='Forza')).length===1),'programmi scelti non piu\' esistenti: ignorati');
 // un solo programma: niente scelta nel foglio
 ok(await E(()=>{const k=S.programmi;S.programmi=[k[0]];openEditProgramma(k[0].id);const h=document.getElementById('np-fonti').hidden;closeMo();S.programmi=k;return h;}),'un solo programma: la scelta non compare');
 // nome uguale a un altro programma anche modificando: no
 await E(()=>{openEditProgramma(S.programmi.find(p=>p.nome==='Volume').id);document.getElementById('new-prog-nome').value='forza';saveProgramma();});await W(400);
 ok(await E(()=>S.programmi.filter(p=>p.nome.toLowerCase()==='forza').length===1&&/Esiste già/.test(document.getElementById('notif').textContent)),'modifica con il nome di un altro programma: rifiutata');
 await E(()=>closeMo());await W(800);
 // senza allenamenti salvati
 await E(()=>{S.sessioni=[];openEditProgramma('');document.getElementById('new-prog-nome').value='Vuoto';saveProgramma();});await W(500);
 ok(await E(()=>!document.getElementById('mo-choice').classList.contains('open')&&S.programmi.some(p=>p.nome==='Vuoto'&&p.storico==='proprio')),'senza allenamenti salvati: creato subito, nessuna domanda');
 ok(errs.length===0,'nessun errore JS '+errs.join(' | '));
 console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
