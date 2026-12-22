// v63: "Ultima volta" con lo stesso schema (serie × ripetizioni previste), anche da un altro giorno della scheda;
// schemi diversi = storie separate (se non c'e' lo stesso schema: l'ultima volta comunque, con "con 4 × 8").
// Anche i numeri in grigio, "Obiettivo raggiunto" e "Rispetto all'ultima volta" del riepilogo.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 for(const [theme,w] of [['light',390],['dark',320]]){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],viewport:{width:w,height:w===320?568:844},colorScheme:theme});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{
   const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
   const ser=(n,kg,rep)=>Array.from({length:n},(_,i)=>({peso:kg,rep:String(Array.isArray(rep)?rep[i]:rep),completata:true,drops:[]}));
   const es=(id,nome,t,kg,rep)=>({esercizioId:id,nome,presa:'',target:t,serie:ser(t?t.serie:3,kg,rep)});
   if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},
   scheda:[
     {id:'g1',nome:'Lunedì',esercizi:[{id:'e1',nome:'Panca',serie:4,rep:'8'},{id:'e2',nome:'Squat',serie:3,rep:'10'}]},
     {id:'g2',nome:'Giovedì',esercizi:[{id:'e3',nome:'Panca',serie:4,rep:'8'},{id:'e4',nome:'Squat',serie:5,rep:'5'}]},
     {id:'g3',nome:'Sabato',esercizi:[{id:'e5',nome:'Rematore',serie:3,rep:'10, 8, 6',repMode:'per_serie'},{id:'e6',nome:'Military',serie:3,rep:'8'},
       {id:'e7',nome:'Stacco',serie:3,rep:'5'}]}],
   sessioni:[
     {id:'s0',schedaId:'g3',data:d(12),durata:50,esercizi:[es('e5','Rematore',{serie:3,rep:'10,8,6',repMode:'per_serie'},60,[10,8,6]),
       es('e6','Military',{serie:5,rep:'5',repMode:'uniform'},50,5),{esercizioId:'e7',nome:'Stacco',presa:'',serie:ser(3,140,5)}]},
     {id:'s1',schedaId:'g2',data:d(8),durata:50,esercizi:[es('e3','Panca',{serie:4,rep:'8',repMode:'uniform'},70,8),es('e4','Squat',{serie:5,rep:'5',repMode:'uniform'},120,5)]},
     {id:'s2',schedaId:'g1',data:d(3),durata:50,esercizi:[es('e1','Panca',{serie:4,rep:'8',repMode:'uniform'},80,8),es('e2','Squat',{serie:3,rep:'10',repMode:'uniform'},100,[10,10,9])]},
     {id:'s3',schedaId:'g3',data:d(2),durata:50,esercizi:[es('e5','Rematore',{serie:4,rep:'12',repMode:'uniform'},50,12)]}],
   peso:[],pr:{}}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);const T=theme+' '+w+': ';
 const es=nome=>E(n=>{var e=_sess.esercizi.find(x=>x.nome===n);return {kg:(e.lastSerie||[]).map(s=>+s.peso),data:e.lastData,sch:e.lastSchema||'',ci:e.canIncrease,pesi:e.lastPesi};},nome);
 const testa=i=>E(i=>{var h=document.querySelector('#sess-es-'+i+' .ultima-h');return h?h.textContent:'';},i);
 const fuori=()=>E(()=>{var W=document.documentElement.clientWidth;return [...document.querySelectorAll('#pg-session .ultima, #pg-session .ultima-h')].filter(x=>x.offsetParent&&x.getBoundingClientRect().right>W+0.5).length;});
 const chiudi=()=>E(()=>{_fermaTimer();_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();localStorage.removeItem('gymboard-active');});
 // schema: chiavi e testi
 ok(await E(()=>_schemaKey({serie:4,rep:'8'})==='4|8'&&_schemaKey({serie:'3',rep:'8 – 10'})==='3|8-10'&&
   _schemaKey({serie:3,rep:'10, 8, 6',repMode:'per_serie'})==='3|10,8,6'&&_schemaKey({serie:3,rep:'8,8,8',repMode:'per_serie'})==='3|8'&&
   _schemaKey({serie:3,rep:'10,8',repMode:'per_serie'})==='3|10,8,8'&&_schemaKey(null)===''&&_schemaKey({rep:'8'})===''),T+'chiavi dello schema');
 ok(await E(()=>_schemaTesto({serie:4,rep:'8'})==='4 × 8'&&_schemaTesto({serie:3,rep:'8-10'})==='3 × 8–10'&&_schemaTesto({serie:3,rep:'10,8,6',repMode:'per_serie'})==='3 × 10, 8, 6'&&_schemaTesto({serie:2,rep:''})==='2 serie'),T+'testi dello schema');
 // Giovedì: Panca 4 × 8 come il lunedì (altro giorno, altro codice) = lunedì; Squat 5 × 5 = giovedì scorso, non lo Squat 3 × 10 del lunedì
 await E(()=>startSession('g2'));await W(400);
 let p=await es('Panca');ok(p.kg.join()==='80,80,80,80'&&p.sch==='',T+'Panca del giovedì: ultima volta = lunedì (80 kg, stesso 4 × 8), non giovedì scorso (70)');
 ok(p.ci==='max',T+'Panca: “Obiettivo raggiunto” dal 4 × 8 del lunedì');
 ok(p.pesi.join()==='80,80,80,80',T+'Panca: numeri in grigio e pillola del peso dal lunedì');
 let q=await es('Squat');ok(q.kg.join()==='120,120,120,120,120'&&q.sch==='',T+'Squat 5 × 5: ultima volta = giovedì scorso (120), non lo Squat 3 × 10 del lunedì, più recente');
 ok(!(await testa(0)).includes('con'),T+'stesso schema: nessuna scritta “con …”');
 // riepilogo: rispetto all'ultima volta con lo stesso schema
 await E(()=>{['0','1','2','3'].forEach(i=>{updSet(0,+i,'peso','85');updSet(0,+i,'rep','8');toggleSet(0,+i);});});await W(200);
 await E(()=>endSession());await W(400);
 ok(await E(()=>{var c=[...document.querySelectorAll('#session-end-summary .cell')].find(x=>x.textContent.includes('Panca'));return !!c&&c.querySelector('.trend').textContent==='+5 kg';}),T+'riepilogo: Panca +5 kg rispetto al lunedì (80), non +15 (70)');
 await E(()=>{closeMo&&closeMo();});await W(300);await chiudi();
 // Lunedì: Squat 3 × 10: il suo; nessun “Obiettivo raggiunto” (10,10,9 = minimo raggiunto? no: 9 < 10)
 await E(()=>startSession('g1'));await W(400);
 q=await es('Squat');ok(q.kg.join()==='100,100,100'&&q.sch==='',T+'Squat del lunedì 3 × 10: il suo lunedì (100)');
 // cambio dello schema durante l'allenamento (matita): ultima volta secondo il nuovo schema
 await E(()=>{openSessEditEs(1);});await W(400);
 await E(()=>{document.getElementById('es-serie').value='5';var r=document.getElementById('es-rep');r.value='5';saveEsercizio();});await W(400);
 q=await es('Squat');ok(q.kg.join()==='120,120,120,120,120'&&q.sch==='',T+'Squat cambiato in 5 × 5 durante l’allenamento: ultima volta = il 5 × 5 del giovedì (120)');
 await chiudi();
 // Sabato: Rematore per serie "10, 8, 6" = quello del s0 (anche se il 4 × 12 di s3 e' piu' recente);
 // Military 3 × 8 mai fatto cosi' = l'ultima volta comunque, "con 5 × 5", senza obiettivo; Stacco senza schema salvato = l'ultima volta senza scritta
 await E(()=>startSession('g3'));await W(400);
 let r=await es('Rematore');ok(r.kg.join()==='60,60,60'&&r.sch==='',T+'Rematore 10, 8, 6: quello di 12 giorni fa, non il 4 × 12 più recente');
 let m=await es('Military');ok(m.kg.join()==='50,50,50,50,50'&&m.sch==='5 × 5'&&m.ci==='',T+'Military 3 × 8 mai fatto così: ultima volta comunque, “con 5 × 5”, nessun “Obiettivo raggiunto”');
 ok((await testa(1)).includes('con 5 × 5'),T+'Military: testata “Ultima volta · … · con 5 × 5”');
 let s=await es('Stacco');ok(s.kg.join()==='140,140,140'&&s.sch==='',T+'Stacco (allenamento vecchio senza schema): ultima volta senza scritta');
 await E(()=>{_sess.esercizi.forEach(e=>e.chiuso=false);renderSessionPage();document.querySelector('#sess-es-1 .ultima-h').scrollIntoView({block:'center'});});await W(300);
 ok(await fuori()===0,T+'niente fuori schermo');
 await pg.screenshot({path:__dirname+'/out/schema-'+theme+'-'+w+'.png'});
 // riepilogo: Military 3 × 8 mai fatto cosi' = "Nuovo schema" (i kg di un 5 × 5 non si confrontano); Stacco senza schema = confronto
 await E(()=>{['Military','Stacco'].forEach(n=>{var i=_sess.esercizi.findIndex(x=>x.nome===n);updSet(i,0,'peso','40');updSet(i,0,'rep','8');toggleSet(i,0);});restSkip();endSession();});await W(400);
 const trend=n=>E(n=>{var c=[...document.querySelectorAll('#session-end-summary .cell')].find(x=>x.querySelector('.cell-t')&&x.querySelector('.cell-t').textContent===n);return c&&c.querySelector('.trend')?c.querySelector('.trend').textContent:'';},n);
 ok(await trend('Military')==='Nuovo schema',T+'riepilogo: Military “Nuovo schema”, non “−10 kg” rispetto al 5 × 5');
 ok(await trend('Stacco')==='−100 kg',T+'riepilogo: Stacco (schema di prima sconosciuto) confrontato come prima');
 await E(()=>closeMo());await W(250);
 await chiudi();
 // esercizio aggiunto durante l'allenamento: stesso schema da qualsiasi giorno
 await E(()=>startSession('g3'));await W(300);
 ok(await E(()=>{var u=_ultimaDi('','Panca','',{serie:4,rep:'8'});return u.lastPerf&&u.lastPerf.serie[0].peso===80&&!u.schemaDiverso;}),T+'Panca aggiunta (4 × 8): ultima = quella del lunedì (80)');
 ok(await E(()=>{var u=_ultimaDi('','Panca','',{serie:3,rep:'12'});return u.lastPerf&&u.schemaDiverso==='4 × 8';}),T+'Panca aggiunta (3 × 12, mai fatta): ultima comunque, “con 4 × 8”');
 ok(await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Panca';document.getElementById('es-serie').value='4';document.getElementById('es-rep').value='8';saveEsercizio();
   openFlyExercise();document.getElementById('es-nome').value='Panca';document.getElementById('es-serie').value='3';document.getElementById('es-rep').value='12';saveEsercizio();
   var n=_sess.esercizi.length,a=_sess.esercizi[n-2],c=_sess.esercizi[n-1],u=_ultimaDi('','Panca','',{serie:4,rep:'8'});
   return a.canIncrease===_canIncrease({serie:4,rep:'8',repMode:'uniform'},u.lastPerf)&&c.canIncrease===''&&c.lastSchema==='4 × 8';}),T+'Panca aggiunta: “Obiettivo raggiunto” come quella della scheda (4 × 8), niente con uno schema diverso');
 await chiudi();
 ok(errs.length===0,T+'nessun errore'+(errs.length?': '+errs.join(' | '):''));
 await ctx.close();}
 await b.close();console.log('\nRISULTATO: '+pass+' ok, '+fail+' falliti');process.exit(fail?1:0);
})();
