// Prima apertura: nessuna scheda d'esempio (giorni ed esercizi li crea l'utente), schermate vuote pulite;
// dati salvati illeggibili: se ne tiene una copia a parte invece di perderli.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:theme});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(APP);await pg.waitForTimeout(700);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),T=theme+': ';
const vis=sel=>E(s=>{const e=document.querySelector(s);return !!e&&e.offsetParent!==null;},sel);
// 1. niente di precompilato
ok(await E(()=>S.programmi.length===1&&getScheda().length===0&&S.sessioni.length===0&&S.esDb.length===0&&S.presaDb.length===0&&S.peso.length===0),T+'prima apertura: nessun giorno, esercizio, allenamento o pesata d\'esempio');
ok(await E(()=>/Crea la tua scheda/.test(document.getElementById('pg-home').textContent)),T+'Home: "Crea la tua scheda"');
await E(()=>go('scheda'));await W(300);
ok(await E(()=>/Nessun giorno/.test(document.getElementById('scheda-list').textContent)&&document.getElementById('scheda-sub').textContent===''),T+'Scheda: "Nessun giorno", senza "0 giorni, 0 esercizi"');
await E(()=>go('storico'));await W(300);
ok(!(await vis('#storico-search'))&&!(await vis('#storico-filter-giorno'))&&await E(()=>document.getElementById('storico-sub').textContent===''),T+'Storico vuoto: niente ricerca, filtro e "0 allenamenti"');
await E(()=>go('progressi'));await W(500);
ok(!(await vis('#prog-sel'))&&!(await vis('#pg-progressi .p-tabs'))&&await vis('#prog-vuoto')&&await vis('#prog-peso-link .row')&&await E(()=>/Ancora nessun allenamento/.test(document.getElementById('prog-vuoto').textContent)),T+'Progressi: un solo messaggio al posto delle cinque sezioni vuote (resta il peso corporeo)');
// 2. il primo giorno e il primo esercizio li crea l'utente: poi tutto ricompare
await E(()=>{go('scheda');openGiorno('');document.getElementById('g-nome').value='Gambe';saveGiorno();});await W(400);
const gid=await E(()=>getScheda()[0]&&getScheda()[0].id);
await E(g=>{openEsercizio(g,'');document.getElementById('es-nome').value='Squat';_setRecSel(0);_submitLock=false;saveEsercizio();},gid);await W(400);
ok(await E(()=>getScheda().length===1&&getScheda()[0].esercizi[0].nome==='Squat'&&document.getElementById('scheda-sub').textContent==='1 giorno, 1 esercizio'),T+'primo giorno ed esercizio creati dall\'utente');
await E(()=>{S.sessioni.push({id:'s1',schedaId:getScheda()[0].id,data:today(),durata:30,esercizi:[{esercizioId:getScheda()[0].esercizi[0].id,nome:'Squat',serie:[{peso:80,rep:'8',completata:true}]}]});save();go('storico');});await W(300);
ok(await vis('#storico-search')&&await E(()=>document.getElementById('storico-sub').textContent==='1 allenamento'),T+'dopo il primo allenamento: Storico con ricerca e conteggio');
await E(()=>go('progressi'));await W(500);
ok(await vis('#prog-sel')&&await vis('#pg-progressi .p-tabs')&&!(await vis('#prog-vuoto'))&&await E(()=>document.getElementById('prog-empty').style.display==='none'),T+'Progressi: sezioni, menu e grafico');
ok(await E(()=>[...document.querySelectorAll('#pnl-esercizi .vol-btn')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join(',')==='3 mesi,6 mesi,Sempre*'),T+'periodo in ordine crescente: 3 mesi, 6 mesi, Sempre (scelto di base)');
await pg.screenshot({path:__dirname+'/out/primo-'+theme+'.png'});
// 3. dati illeggibili: copia a parte, l'app riparte vuota senza errori
await E(()=>{localStorage.setItem('gymboard-v1','{rotto');localStorage.removeItem('gymboard-v1-guasto');S=null;load();renderAll();save();});await W(1200);
ok(await E(()=>localStorage.getItem('gymboard-v1-guasto')==='{rotto'&&getScheda().length===0&&Array.isArray(S.peso)&&typeof S.pr==='object'),T+'dati illeggibili: copia tenuta a parte, l\'app riparte senza errori');
ok(await E(()=>/non si leggono/.test(document.body.textContent)),T+'e lo dice con un messaggio');
await E(()=>{S=null;load();});
ok(await E(()=>localStorage.getItem('gymboard-v1-guasto')==='{rotto'),T+'la copia non viene sovrascritta alle aperture successive');
ok(errs.length===0,T+'nessun errore JS '+errs.join('|'));
await ctx.close();}
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);process.exit(1);});
