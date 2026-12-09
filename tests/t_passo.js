// v60: "Passo per ogni esercizio" (Impostazioni › Allenamento › Serie, spento di base, solo Avanzato, visibile con + e −):
// ogni esercizio della scheda puo' avere il suo passo del peso per + e −; vuoto = quello delle Impostazioni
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
   const ser=kg=>[0,1,2].map(()=>({peso:kg,rep:'8',completata:true,drops:[]}));
   if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,seriePiuMeno:true,seriePasso:2},
   scheda:[{id:'g1',nome:'Gambe',esercizi:[{id:'e1',nome:'Pressa',serie:3,rep:'8-10'},{id:'e2',nome:'Curl',serie:3,rep:'12'}]}],
   sessioni:[{id:'s1',schedaId:'g1',data:d(3),durata:50,esercizi:[{esercizioId:'e1',nome:'Pressa',presa:'',serie:ser(90)},{esercizioId:'e2',nome:'Curl',presa:'',serie:ser(12)}]}],
   peso:[],pr:{e1:{peso:90,data:d(3)},e2:{peso:12,data:d(3)}}}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);const T=theme+' '+w+': ';
 const vis=id=>E(id=>{var x=document.getElementById(id);return !!x&&x.offsetParent!==null&&x.getBoundingClientRect().width>0;},id);
 const pianoEs=id=>E(id=>JSON.parse(JSON.stringify(getScheda()[0].esercizi.find(e=>e.id===id))),id);
 // spento (di base): nessun campo nel foglio dell'esercizio
 await E(()=>openEsercizio('g1','e1'));await W(350);
 ok(!(await vis('es-passo-row')),T+'spento: nel foglio dell’esercizio non c’è “Passo del peso”');
 await E(()=>closeMo());await W(300);
 // acceso
 await E(()=>{S.settings.seriePassoEs=true;save();openEsercizio('g1','e1');});await W(350);
 ok(await vis('es-passo-row')&&await E(()=>{var i=document.getElementById('es-passo');return i.value===''&&i.placeholder==='2 kg';}),T+'acceso: campo vuoto con il passo delle Impostazioni (2) in grigio');
 ok(await E(()=>{var r=document.getElementById('es-passo-row').getBoundingClientRect(),i=document.getElementById('es-passo').getBoundingClientRect();
   return r.right<=document.documentElement.clientWidth&&i.right<=r.right&&i.width>=40;}),T+'riga dentro lo schermo');
 await pg.screenshot({path:__dirname+'/out/passo-foglio-'+theme+'-'+w+'.png'});
 // valori non validi si tolgono
 await E(()=>{var i=document.getElementById('es-passo');i.value='0';_esPassoFissa(i);});
 ok(await E(()=>document.getElementById('es-passo').value===''),T+'0 non vale: campo vuoto');
 await E(()=>{var i=document.getElementById('es-passo');i.value='500';_esPassoFissa(i);});
 ok(await E(()=>document.getElementById('es-passo').value===''),T+'500 non vale: campo vuoto');
 await E(()=>{document.getElementById('es-passo').value='5';saveEsercizio();});await W(400);
 ok((await pianoEs('e1')).passo===5,T+'Salva: Pressa ha passo 5 nella scheda');
 await E(()=>{openEsercizio('g1','e1');});await W(300);
 ok(await E(()=>document.getElementById('es-passo').value==='5'),T+'riaperto: 5');
 await E(()=>{document.getElementById('es-passo').value='';saveEsercizio();});await W(400);
 ok(!(await pianoEs('e1')).passo,T+'svuotato: torna quello delle Impostazioni (0)');
 await E(()=>openEsercizio('g1','e1'));await W(300);
 await E(()=>{document.getElementById('es-passo').value='5';saveEsercizio();});await W(400);
 ok((await pianoEs('e1')).passo===5,T+'di nuovo 5');
 // spento: salvando l'esercizio il passo resta
 await E(()=>{S.settings.seriePassoEs=false;save();openEsercizio('g1','e1');});await W(300);
 ok(!(await vis('es-passo-row')),T+'spento: campo nascosto');
 await E(()=>saveEsercizio());await W(400);
 ok((await pianoEs('e1')).passo===5,T+'opzione spenta: salvando l’esercizio il passo non si perde');
 // allenamento: opzione spenta = passo delle Impostazioni per tutti
 await E(()=>startSession('g1'));await W(400);
 await E(()=>document.querySelector('#set-row-0-0 input[data-kg]').click());await W(200);
 ok(await E(()=>document.getElementById('pm-kg-s').textContent==='± 2 kg'),T+'spento: Pressa ± 2 kg (Impostazioni)');
 await E(()=>_pmChiudi());
 await E(()=>{S.settings.seriePassoEs=true;save();document.querySelector('#set-row-0-0 input[data-kg]').click();});await W(200);
 ok(await E(()=>document.getElementById('pm-kg-s').textContent==='± 5 kg'),T+'acceso: Pressa ± 5 kg');
 await pg.screenshot({path:__dirname+'/out/passo-pannello-'+theme+'-'+w+'.png'});
 await pg.click('#pm-kg-p');await W(100);
 ok(await E(()=>_pm.kg===95),T+'+ : da 90 a 95');
 await pg.click('#pm-kg-m');await pg.click('#pm-kg-m');await W(100);
 ok(await E(()=>_pm.kg===85),T+'− due volte: 85');
 await E(()=>_pmChiudi());
 await E(()=>{_sess.esercizi[1].chiuso=false;renderSessionPage();document.querySelector('#set-row-1-0 input[data-kg]').click();});await W(200);
 ok(await E(()=>document.getElementById('pm-kg-s').textContent==='± 2 kg'),T+'Curl senza passo: ± 2 kg (Impostazioni)');
 await pg.click('#pm-kg-p');await W(100);
 ok(await E(()=>_pm.kg===14),T+'Curl + : da 12 a 14');
 await E(()=>_pmChiudi());
 // matita in allenamento: si cambia, anche nella scheda
 await E(()=>openSessEditEs(1));await W(350);
 ok(await vis('es-passo-row')&&await E(()=>document.getElementById('es-passo').value===''),T+'matita: campo vuoto per Curl');
 await E(()=>{document.getElementById('es-passo').value='1,25';var c=document.getElementById('es-save-to-plan');if(c)c.checked=false;saveEsercizio();});await W(400);
 ok(await E(()=>_sess.esercizi[1].passo===1.25),T+'solo per questo allenamento: Curl 1,25');
 ok(!(await pianoEs('e2')).passo,T+'scheda non toccata');
 await E(()=>document.querySelector('#set-row-1-0 input[data-kg]').click());await W(200);
 ok(await E(()=>document.getElementById('pm-kg-s').textContent==='± 1,25 kg'),T+'pannello Curl: ± 1,25 kg');
 await E(()=>_pmChiudi());
 await E(()=>{openSessEditEs(1);document.getElementById('es-passo').value='2,5';document.getElementById('es-save-to-plan').checked=true;saveEsercizio();});await W(400);
 ok((await pianoEs('e2')).passo===2.5&&await E(()=>_sess.esercizi[1].passo===2.5),T+'“Salva anche nella scheda”: Curl 2,5 anche nella scheda');
 // Principiante: tutto come prima (pannello spento)
 await E(()=>{S.settings.livello='principiante';save();});
 ok(await E(()=>!_passoEsOn()),T+'Principiante: spento');
 await E(()=>{delete S.settings.livello;save();});
 // Impostazioni
 await E(()=>{_fermaTimer&&_fermaTimer();openSettings('allenamento');});await W(300);
 ok(await E(()=>document.getElementById('set-passoes-row').style.display!=='none'&&document.getElementById('set-passo-es').checked===true),T+'Impostazioni: riga presente e accesa come salvata');
 await E(()=>document.getElementById('set-passoes-row').scrollIntoView({block:'center'}));await W(200);
 await pg.screenshot({path:__dirname+'/out/passo-impostazioni-'+theme+'-'+w+'.png'});
 ok(await E(()=>{var r=document.getElementById('set-passoes-row'),s=r.querySelector('.sw').getBoundingClientRect();return s.right<=document.documentElement.clientWidth;}),T+'interruttore dentro lo schermo');
 await E(()=>{var c=document.getElementById('set-serie-pm');c.checked=false;_setPassoVis();});
 ok(await E(()=>document.getElementById('set-passoes-row').style.display==='none'),T+'con + e − spenti la riga sparisce');
 await E(()=>{var c=document.getElementById('set-serie-pm');c.checked=true;_setPassoVis();document.getElementById('set-passo-es').checked=false;saveSettings();});await W(300);
 ok(await E(()=>S.settings.seriePassoEs===false),T+'Salva: spento si salva');
 // esempio ⓘ
 await E(()=>{openSettings('allenamento');document.querySelector('[data-id="seriePassoEs"]').click();});await W(400);
 ok(await E(()=>/Passo per ogni esercizio/.test(document.body.innerText)&&!!document.querySelector('.gp-pm')),T+'esempio ⓘ: si apre con il pannello');
 ok(errs.length===0,T+'nessun errore'+(errs.length?': '+errs.join(' | '):''));
 await ctx.close();}
 await b.close();console.log('\nRISULTATO: '+pass+' ok, '+fail+' falliti');process.exit(fail?1:0);
})();
