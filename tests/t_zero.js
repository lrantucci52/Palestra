// Serie segnata senza scrivere nulla: 0 kg e 0 ripetizioni; i numeri in grigio sono solo suggerimenti, mai copiati
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 const ctx=await b.newContext({...devices['iPhone 15 Pro']});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},scheda:[{id:'g1',nome:'Petto',esercizi:[
   {id:'e1',nome:'Panca',serie:3,rep:'8-10',warmupEnabled:true,warmupCount:1,warmupRep:'12'},
   {id:'e2',nome:'Croci',serie:1,rep:'12',dropset:true,dropsetConfig:[{enabled:true,count:1}]}]}],
   sessioni:[{id:'s0',schedaId:'g1',data:'2026-11-20',durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',warmupSerie:[],serie:[{peso:100,rep:'8',completata:true}]}]}],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 await E(()=>startSession('g1'));await W(300);
 const inp=(sel)=>E(s=>{const r=document.querySelectorAll(s+' .set-inp');return [...r].map(i=>({v:i.value,ph:i.placeholder}));},sel);
 let a=await inp('#set-row-0-0');
 ok(a[0].v===''&&a[0].ph==='100'&&a[1].v===''&&a[1].ph==='8-10','prima di segnare: campi vuoti, in grigio i suggerimenti (100 kg, 8-10)');
 // serie 1 segnata senza scrivere: chiede del peso, poi 0 e 0
 await pg.click('#set-row-0-0 [data-a="toggle-set"]');await W(250);
 ok(await E(()=>document.getElementById('mo-choice').classList.contains('open')),'senza peso: chiede se segnarla lo stesso');
 await pg.click('#choice-acts button:has-text("Segna come fatta")');await W(300);
 ok(await E(()=>{const s=_sess.esercizi[0].serie[0];return s.completata&&s.peso===0&&s.rep==='0';}),'segnata senza scrivere: salvata come 0 kg e 0 ripetizioni');
 a=await inp('#set-row-0-0');ok(a[0].v==='0'&&a[1].v==='0','e mostra 0 e 0, non i suggerimenti');
 // serie 2 scritta: resta com'e'
 await E(()=>{updSet(0,1,'peso','80');updSet(0,1,'rep','8');toggleSet(0,1);restSkip();});await W(200);
 ok(await E(()=>{const s=_sess.esercizi[0].serie[1];return +s.peso===80&&String(s.rep)==='8';}),'serie scritta: tiene i suoi valori');
 // riscaldamento previsto: ripetizioni in grigio (12), non scritte
 a=await inp('#wu-row-0-0');ok(a[1].v===''&&a[1].ph==='12','riscaldamento: 12 ripetizioni come suggerimento, non come valore');
 await E(()=>{toggleWarmupSet(0,0);restSkip();});await W(200);
 ok(await E(()=>{const w=_sess.esercizi[0].warmupSerie[0];return w.completata&&w.peso===0&&w.rep==='0';}),'riscaldamento segnato senza scrivere: 0 e 0');
 // serie aggiunta: vuota (non copia peso e ripetizioni della precedente)
 await E(()=>{_aggiungiSerie(0,false);_aggiungiSerie(0,true);});await W(200);
 ok(await E(()=>{const e=_sess.esercizi[0],s=e.serie[3],w=e.warmupSerie[1];return s.peso===''&&s.rep===''&&w.peso===''&&w.rep==='';}),'serie e riscaldamento aggiunti: vuoti, niente valori copiati');
 // drop segnato senza scrivere
 await E(()=>{updSet(1,0,'peso','20');updSet(1,0,'rep','12');toggleSet(1,0);toggleDrop(1,0,0);restSkip();});await W(200);
 ok(await E(()=>{const d=_sess.esercizi[1].serie[0].drops[0];return d.completata&&d.peso===0&&d.rep==='0';}),'drop segnato senza scrivere: 0 e 0');
 // tolta la spunta e rimessa: i valori scritti restano
 await E(()=>{toggleSet(0,1);toggleSet(0,1);restSkip();});await W(100);
 ok(await E(()=>+_sess.esercizi[0].serie[1].peso===80),'spunta tolta e rimessa: i valori scritti non cambiano');
 // salvato: volume corretto, e la prossima volta "Ultima volta" non mostra la serie a 0
 await E(()=>{endSession();});await W(400);await pg.click('[data-a="save-session"]');await W(400);
 ok(await E(()=>{const s=S.sessioni[S.sessioni.length-1];return Math.round(sessVolume(s))===80*8+20*12;}),'volume dell\'allenamento: contano solo le serie con peso e ripetizioni ('+await E(()=>Math.round(sessVolume(S.sessioni[S.sessioni.length-1])))+' kg)');
 await E(()=>startSession('g1'));await W(300);
 const ult=await E(()=>[...document.querySelectorAll('#sess-es-0 .ultima-c')].map(x=>x.textContent).join(' | '));
 ok(ult==='80 × 8','la volta dopo, "Ultima volta" mostra solo la serie vera ('+ult+'), non 0 × 0');
 ok(errs.length===0,'nessun errore JS '+errs.join(' | '));
 console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
