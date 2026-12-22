// Correzioni v47 (revisione di tutto il codice): obiettivo nell'allenamento, "Salva nel piano" con lo stesso codice,
// memoria piena su pesate e Storico, grafici con due allenamenti nello stesso giorno, recupero e Impostazioni,
// schermo intero in pausa, Storico senza "0 rip.", riscaldamento dell'ultima volta.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
try{
 const ctx=await b.newContext({...devices['iPhone 15 Pro']});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/pieno/.test(m.text()))errs.push(m.text());});
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},scheda:[{id:'g1',nome:'Petto',esercizi:[
   {id:'e1',nome:'Panca',serie:2,rep:'8',recupero:120,obiettivo:100},{id:'e2',nome:'Croci',serie:2,rep:'12',warmupEnabled:true,warmupCount:1,warmupRep:'10'}]}],
   sessioni:[{id:'s0',schedaId:'g1',data:'2026-11-01',durata:40,esercizi:[{esercizioId:'e2',nome:'Croci',presa:'',serie:[{peso:20,rep:'12',completata:true}],
     warmupSerie:[{peso:10,rep:'',completata:true}]}]}],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 const pieno=()=>E(()=>{window.__orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='gymboard-v1'){const e=new Error('pieno');e.name='QuotaExceededError';throw e;}return window.__orig.call(this,k,v);};});
 const libero=()=>E(()=>{Storage.prototype.setItem=window.__orig;});

 // 0. v48: singolare con un solo allenamento; elenco degli esercizi salvati senza parte nascosta da scorrere
 await E(()=>{go('progressi');renderFrequenza();});await W(300);
 ok(await E(()=>/1Allenamento in tutto/.test(document.getElementById('freq-content').textContent)),'Frequenza con un allenamento: "Allenamento in tutto"');
 ok(await E(()=>{const c=getComputedStyle(document.getElementById('esdb-list'));return c.maxHeight==='none'&&c.overflowY==='visible';}),'elenco esercizi e prese: tutto visibile, niente riquadro da scorrere');
 await E(()=>go('home'));await W(200);

 // 1. obiettivo della scheda nell'allenamento: riepilogo e foglio dell'esercizio; "Salva nel piano" non lo cancella
 await E(()=>startSession('g1'));await W(300);
 ok(await E(()=>_sess.esercizi[0].obiettivo===100),'l’obiettivo della scheda arriva nell’allenamento');
 await E(()=>openSessEditEs(0));await W(300);
 ok(await E(()=>document.getElementById('es-obiettivo').value==='100'),'foglio dell’esercizio in allenamento: obiettivo 100');
 await E(()=>{document.getElementById('es-save-to-plan').checked=true;_submitLock=false;saveEsercizio();});await W(300);
 ok(await E(()=>giornoById('g1').esercizi[0].obiettivo===100),'"Salva nel piano": l’obiettivo della scheda resta 100 (prima diventava 0)');
 // riscaldamento dell'ultima volta senza ripetizioni: niente "10×" vuoto
 ok(await E(()=>{const t=(document.querySelector('#sess-es-1 .wu-last')||{}).textContent||'';return t.indexOf('10×–')>=0;}),'riscaldamento dell’ultima volta senza ripetizioni: "10×–"');
 await E(()=>{updSet(0,0,'peso','80');updSet(0,0,'rep','8');toggleSet(0,0);restSkip();});await W(200);
 await E(()=>endSession());await W(400);
 ok(await E(()=>/80% dell.obiettivo di 100 kg/.test(document.getElementById('session-end-summary').textContent)),'riepilogo: "80% dell’obiettivo di 100 kg"');
 await E(()=>closeMo());await W(250);

 // 2. esercizio aggiunto e salvato nel piano: stesso codice, l'allenamento di oggi resta nel suo storico
 await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Dip';document.getElementById('es-save-to-plan').checked=true;_submitLock=false;saveEsercizio();});await W(300);
 // v63: la scheda cambia salvando l'allenamento (voce gia' accesa), con lo stesso codice: lo prova t_incorsa
 ok(await E(()=>{const x=_sess.esercizi[_sess.esercizi.length-1];_aggCorrenti=_aggiunte();const a=_aggCorrenti.find(v=>v.txt==='Dip');
   return x.agg.tieni&&a&&a.on&&_aggInScheda(x,x.esercizioId,x.agg).id===x.esercizioId&&!giornoById('g1').esercizi.some(e=>e.nome==='Dip');}),'"Tieni nella scheda": voce gia\' accesa nel riepilogo, nella scheda con lo stesso codice di quello fatto oggi');

 // 3. Impostazioni salvate con un recupero in corso: il recupero continua (non torna al tempo predefinito)
 await E(()=>{startExTimer(0,120,'lav');});await W(1200);
 const prima=await E(()=>_restSec);
 await E(()=>{openSettings();saveSettings();});await W(300);
 ok(await E(p=>_restRunning&&_restSec<=p&&_restSec>=p-2&&_restTotal===120,prima),'Salva nelle Impostazioni durante un recupero: continua com’era');
 // schermo intero con il recupero in pausa: "Riprendi" subito
 await E(()=>{stopExTimer(0);openTimerFullscreen('ex',0);});await W(200);
 ok(await E(()=>document.getElementById('rest-fs-toggle').textContent==='Riprendi'),'schermo intero aperto in pausa: "Riprendi"');
 await E(()=>{closeTimerFullscreen();restSkip();});
 // salvataggio dell'allenamento
 await E(()=>{endSession();});await W(300);await E(()=>saveSession());await W(500);

 // 4. due allenamenti nello stesso giorno: un punto nei grafici dei carichi e del massimale, una colonna nel volume
 await E(()=>{const d=today();S.sessioni.push({id:'x1',schedaId:'g1',data:d,durata:30,esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:[{peso:90,rep:'5',completata:true}]}]});save();});
 await E(()=>{go('progressi');buildChart(esKey('Panca',''));});await W(300);
 ok(await E(()=>{const d=progChart.data.datasets[0].data;return d.filter(x=>x.x===today()).length===1&&d.find(x=>x.x===today()).y===90;}),'Carichi: un solo punto per il giorno con due allenamenti (il piu’ alto)');
 await E(()=>render1RM(esKey('Panca','')));await W(300);
 ok(await E(()=>rmChart.data.datasets[0].data.filter(x=>x.x===today()).length===1),'1RM: un solo punto per quel giorno');
 await E(()=>{_volMode='sessione';renderVolume();});await W(300);
 ok(await E(()=>{const d=volChart.data.datasets[0].data.filter(x=>x.x===today());return d.length===1&&d[0].y===Math.round(80*8)+Math.round(90*5);}),'Volume: una colonna con il totale del giorno');
 ok(await E(()=>/Media per allenamento/.test(document.getElementById('vol-stats').textContent)),'Volume: la media resta per allenamento');

 // 5. Storico: allenamento eliminato con memoria piena = resta; riscaldamento con 0 ripetizioni senza "0 rip."
 await E(()=>{S.sessioni.push({id:'x2',schedaId:'g1',data:'2026-11-02',durata:20,esercizi:[{esercizioId:'e2',nome:'Croci',presa:'',serie:[{peso:20,rep:'10',completata:true,drops:[{peso:10,rep:'0',completata:true}]}],warmupSerie:[{peso:5,rep:'0',completata:true}]}]});save();});
 await E(()=>openStoricoDetail('x2'));await W(300);
 ok(await E(()=>!/0 rip\./.test(document.getElementById('storico-detail-content').textContent.replace(/10 rip\./g,''))),'Storico: riscaldamento e drop a 0 ripetizioni senza "0 rip."');
 await pieno();
 await E(()=>delSessione('x2'));await W(250);await E(()=>document.querySelector('#confirm-ok, #mo-confirm .destructive, #mo-confirm button.red')&&0);
 await E(()=>{const b=[...document.querySelectorAll('#mo-confirm button')].find(x=>x.textContent==='Elimina');if(b)b.click();});await W(300);
 await libero();
 ok(await E(()=>S.sessioni.some(s=>s.id==='x2')),'Storico, memoria piena: l’allenamento non sparisce (nulla e’ stato salvato)');
 await E(()=>closeMo());await W(250);

 // 6. pesata con memoria piena: non resta in memoria, il numero resta nel campo
 await E(()=>go('peso'));await W(300);
 const n0=await E(()=>(S.peso||[]).length);
 await pieno();
 await E(()=>{const i=document.getElementById('peso-inp')||document.querySelector('#pg-peso input[type=number]');i.value='81.5';addPeso(false);});await W(200);
 await libero();
 ok(await E(n=>(S.peso||[]).length===n,n0),'pesata con memoria piena: non aggiunta (dati come prima)');
 ok(await E(()=>{const i=document.getElementById('peso-inp')||document.querySelector('#pg-peso input[type=number]');return i.value!=='';}),'pesata con memoria piena: il numero scritto resta nel campo');

 ok(!errs.length,'nessun errore JS '+JSON.stringify(errs.slice(0,3)));
 await ctx.close();
}catch(e){console.log('INTERROTTO',e);fail++;}
await b.close();
console.log('RISULTATO',pass,'ok,',fail,'falliti');process.exit(fail?1:0);})();
