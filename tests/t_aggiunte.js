// Allenamento: "Aggiungi serie" (normale o riscaldamento) e, a fine allenamento, cosa tenere nella scheda
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],colorScheme:theme});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},scheda:[{id:'g1',nome:'Petto',esercizi:[
   {id:'e1',nome:'Panca',serie:3,rep:'8-10',recupero:120},{id:'e2',nome:'Croci',serie:3,rep:'12',recupero:60},{id:'e3',nome:'Push down',serie:2,rep:'10,12',repMode:'per_serie'}]}],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 await E(()=>startSession('g1'));await W(300);
 // 1. Aggiungi serie: domanda
 await pg.click('#sess-es-0 [data-a="add-set"]');await W(300);
 ok(await E(()=>document.getElementById('mo-choice').classList.contains('open')&&[...document.querySelectorAll('#choice-acts button')].map(b=>b.textContent).join('|')==='Serie|Serie di riscaldamento|Annulla'),'"Aggiungi serie": chiede Serie / Serie di riscaldamento / Annulla');
 if(theme==='dark')await pg.screenshot({path:__dirname+'/out/agg-domanda.png'});
 await pg.click('#choice-acts button:has-text("Annulla")');await W(300);
 ok(await E(()=>_sess.esercizi[0].serie.length===3&&_sess.esercizi[0].warmupSerie.length===0),'Annulla: niente aggiunto');
 await E(()=>{updSet(0,2,'peso','70');updSet(0,2,'rep','9');});
 await pg.click('#sess-es-0 [data-a="add-set"]');await W(250);await pg.click('#choice-acts button:has-text("Serie di riscaldamento")');await W(350);
 ok(await E(()=>_sess.esercizi[0].warmupSerie.length===1&&_sess.esercizi[0].serie.length===3),'Serie di riscaldamento: aggiunta tra quelle di riscaldamento');
 ok(await E(()=>{const c=document.getElementById('sess-es-0'),wu=c.querySelector('.wu-box'),s1=c.querySelector('#set-row-0-0');return wu&&s1&&wu.getBoundingClientRect().bottom<=s1.getBoundingClientRect().top;}),'il riscaldamento sta sopra la prima serie');
 if(theme==='dark')await pg.screenshot({path:__dirname+'/out/agg-wu.png'});
 await pg.click('#sess-es-0 [data-a="add-set"]');await W(250);await pg.click('#choice-acts button >> text=/^Serie$/');await W(350);
 ok(await E(()=>{const s=_sess.esercizi[0].serie;return s.length===4&&s[3].peso===''&&s[3].rep===''&&!s[3].completata;}),'Serie: aggiunta in fondo, vuota (i valori li scrivi tu)');
 // 2. modifica con la matita: ripetizioni e recupero (senza salvarle nella scheda)
 await E(()=>{openSessEditEs(1);});await W(300);
 await E(()=>{document.getElementById('es-rep').value='10-12';const r=document.getElementById('es-recupero');r.value=[...r.options].find(o=>+o.value===90)?'90':r.options[r.options.length-1].value;saveEsercizio();});await W(300);
 const recNuovo=await E(()=>_sess.esercizi[1].recupero);
 // 3. esercizio nuovo (non salvato nella scheda)
 await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Dip';document.getElementById('es-serie').value='3';const r=document.getElementById('es-recupero');r.value=[...r.options].find(o=>o.value).value;saveEsercizio();});await W(300);
 // 4. Push down: una serie in piu' (ripetizioni diverse per serie)
 await E(()=>{_aggiungiSerie(2,false);});
 // 5. fine: riepilogo con le modifiche
 await E(()=>{_sess.esercizi.forEach((e,ei)=>{updSet(ei,0,'peso','10');updSet(ei,0,'rep','10');toggleSet(ei,0);});restSkip();});await W(200);
 await E(()=>endSession());await W(400);
 const voci=await E(()=>[...document.querySelectorAll('#session-end-summary .cells .cell')].filter(c=>c.querySelector('input[id^="agg-"]')).map(c=>c.querySelector('.cell-t').textContent+': '+c.querySelector('.cell-s').textContent));
 console.log('     voci:',JSON.stringify(voci));
 ok(voci.includes('Panca: Serie: 3 → 4')&&voci.includes('Panca: Riscaldamento: 0 → 1 serie')&&voci.includes('Croci: Ripetizioni: 12 → 10-12')&&voci.some(v=>/^Croci: Recupero: 1 min → /.test(v))&&voci.includes('Dip: Esercizio aggiunto, 3 serie')&&voci.includes('Push down: Serie: 2 → 3'),'riepilogo: "Da tenere nella scheda" con tutte le modifiche');
 ok(await E(()=>[...document.querySelectorAll('input[id^="agg-"]')].every(i=>!i.checked)),'tutte spente di base');
 if(theme==='dark'){await E(()=>{const m=document.querySelector('#mo-session-end .mb2');m.scrollTop=m.scrollHeight;});await W(200);await pg.screenshot({path:__dirname+'/out/agg-riep.png'});}
 // attivo: Panca serie, Panca riscaldamento, Dip nuovo, Push down serie; lascio spente ripetizioni e recupero di Croci
 await E(()=>{[...document.querySelectorAll('#session-end-summary .cell')].forEach(c=>{const t=c.textContent;const i=c.querySelector('input[id^="agg-"]');if(i&&(/Panca/.test(t)||/Dip/.test(t)||/Push down/.test(t)))i.checked=true;});});
 await pg.click('[data-a="save-session"]');await W(500);
 const g=await E(()=>JSON.parse(JSON.stringify(giornoById('g1'))));
 const P=g.esercizi.find(x=>x.nome==='Panca'),C=g.esercizi.find(x=>x.nome==='Croci'),D=g.esercizi.find(x=>x.nome==='Dip'),PD=g.esercizi.find(x=>x.nome==='Push down');
 ok(P.serie===4&&P.warmupEnabled===true&&P.warmupCount===1,'scheda: Panca ora 4 serie e 1 di riscaldamento');
 ok(C.rep==='12'&&C.recupero===60,'scheda: Croci invariato (voci lasciate spente)');
 ok(D&&D.serie===3&&g.esercizi.indexOf(D)===3,'scheda: Dip aggiunto in fondo');
 ok(PD.serie===3&&PD.rep==='10,12,12','scheda: Push down 3 serie, ripetizioni per serie allungate (10, 12, 12)');
 ok(await E(()=>/scheda aggiornata/.test(document.getElementById('notif').textContent)),'messaggio: "Allenamento salvato, scheda aggiornata"');
 const sDip=await E(()=>S.sessioni[S.sessioni.length-1].esercizi.find(e=>e.nome==='Dip').esercizioId);
 ok(D.id===sDip,'Dip nella scheda ha lo stesso codice dell\'allenamento: il suo storico resta collegato');
 // 6. il prossimo allenamento parte con la scheda aggiornata
 await E(()=>startSession('g1'));await W(300);
 ok(await E(()=>{const e=_sess.esercizi.find(x=>x.nome==='Panca');return e.serie.length===4&&e.warmupSerie.length===1;})&&await E(()=>_sess.esercizi.some(x=>x.nome==='Dip')),'prossimo allenamento: 4 serie e riscaldamento per Panca, c\'e\' Dip');
 // 7. nessuna modifica: nessuna sezione
 await E(()=>{_sess.esercizi.forEach((e,ei)=>{updSet(ei,0,'peso','10');updSet(ei,0,'rep','10');toggleSet(ei,0);});restSkip();endSession();});await W(400);
 ok(await E(()=>!/Da tenere nella scheda/.test(document.getElementById('session-end-summary').textContent)),'allenamento uguale alla scheda: nessuna voce da tenere');
 await pg.click('[data-a="save-session"]');await W(400);
 ok(await E(()=>!/scheda aggiornata/.test(document.getElementById('notif').textContent)),'e il messaggio non parla di scheda');
 // 8. esercizio aggiunto e gia' salvato nella scheda: non viene riproposto
 await E(()=>startSession('g1'));await W(300);
 await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Alzate';const r=document.getElementById('es-recupero');r.value=[...r.options].find(o=>o.value).value;document.getElementById('es-save-to-plan').checked=true;saveEsercizio();});await W(300);
 await E(()=>{_sess.esercizi.forEach((e,ei)=>{updSet(ei,0,'peso','10');updSet(ei,0,'rep','10');toggleSet(ei,0);});restSkip();endSession();});await W(400);
 // v63: "Tieni nella scheda" acceso aggiungendolo = voce gia' accesa nel riepilogo (la scheda cambia salvando)
 ok(await E(()=>{const c=[...document.querySelectorAll('#session-end-summary .cell')].find(c=>c.querySelector('input[id^="agg-"]')&&/Alzate/.test(c.textContent));return !!c&&c.querySelector('input').checked&&!giornoById('g1').esercizi.some(x=>x.nome==='Alzate');}),'aggiunto con “Tieni nella scheda”: nel riepilogo gia\' acceso, scheda non ancora cambiata');
 await E(()=>cancelSession&&closeMo());
 ok(errs.length===0,'nessun errore JS ('+theme+') '+errs.join(' | '));
 await ctx.close();}
console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
