// v59: "Tasto Segna la serie" nel pannello + e − (Impostazioni › Allenamento › Serie, spento di base, solo Avanzato):
// scrivendo il peso, accanto ad Avanti c'e' "Segna la serie": segna subito con i numeri che si vedono (scritti o in grigio)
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
   if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,seriePiuMeno:true},
   scheda:[{id:'g1',nome:'Petto',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8-10'},{id:'e2',nome:'Croci',serie:2,rep:'12'}]}],
   sessioni:[{id:'s1',schedaId:'g1',data:d(3),durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:ser(90)}]}],
   peso:[],pr:{e1:{peso:90,data:d(3)}}}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);const T=theme+' '+w+': ';
 const vis=id=>E(id=>{var x=document.getElementById(id);return !!x&&!x.hidden&&x.offsetParent!==null&&x.getBoundingClientRect().width>0;},id);
 await E(()=>startSession('g1'));await W(400);
 // spento (di base): solo "Avanti: ripetizioni"
 await E(()=>document.querySelector('#set-row-0-0 input[data-kg]').click());await W(200);
 ok(await vis('pm-av')&&!(await vis('pm-sg'))&&await E(()=>document.getElementById('pm-av').textContent==='Avanti: ripetizioni'),T+'spento: scrivendo il peso c’è solo “Avanti: ripetizioni”');
 await E(()=>_pmChiudi());
 // acceso
 await E(()=>{S.settings.serieSegna=true;save();document.querySelector('#set-row-0-0 input[data-kg]').click();});await W(200);
 ok(await vis('pm-av')&&await vis('pm-sg')&&await E(()=>{var a=document.getElementById('pm-av'),s=document.getElementById('pm-sg');
   return a.textContent==='Ripetizioni'&&a.getAttribute('aria-label')==='Avanti: ripetizioni'&&s.textContent==='Segna la serie'&&
     Math.abs(a.getBoundingClientRect().top-s.getBoundingClientRect().top)<1&&a.getBoundingClientRect().right<=s.getBoundingClientRect().left&&
     s.getBoundingClientRect().right<=document.documentElement.clientWidth&&a.scrollWidth<=a.clientWidth+1&&s.scrollWidth<=s.clientWidth+1;}),T+'acceso: “Ripetizioni” e “Segna la serie” affiancati, testi interi');
 await pg.screenshot({path:__dirname+'/out/segna-'+theme+'-'+w+'.png'});
 ok(await E(()=>document.activeElement===document.getElementById('pm-kg-in')&&document.getElementById('pm-kg-in').value===''),T+'peso non toccato (90 in grigio)');
 await pg.click('#pm-sg');await W(300);
 ok(await E(()=>{var s=_sess.esercizi[0].serie[0];return s.completata===true&&+s.peso===90&&s.rep==='8'&&!document.getElementById('pmpick').classList.contains('open');}),T+'Segna la serie senza scrivere: serie 1 fatta con 90 kg × 8 (i numeri in grigio, non 0)');
 ok(await E(()=>_sess.esercizi[0].serie[1].completata===false),T+'segnata una sola serie');
 // scritto solo il peso
 await E(()=>document.querySelector('#set-row-0-1 input[data-kg]').click());await W(200);
 await pg.keyboard.type('92.5');await W(100);
 await pg.click('#pm-sg');await W(300);
 ok(await E(()=>{var s=_sess.esercizi[0].serie[1];return s.completata===true&&+s.peso===92.5&&s.rep==='8';}),T+'scritto 92,5 e non le ripetizioni: serie 2 fatta con 92,5 kg × 8');
 // ripetizioni in scrittura: un solo pulsante, Segna la serie
 await E(()=>document.querySelector('#set-row-0-2 input[data-kg]').click());await W(200);
 await pg.click('#pm-av');await W(200);
 ok(await vis('pm-av')&&!(await vis('pm-sg'))&&await E(()=>document.getElementById('pm-av').textContent==='Segna la serie'&&document.activeElement===document.getElementById('pm-rep-in')),T+'sulle ripetizioni: un solo pulsante “Segna la serie” (largo)');
 await pg.keyboard.type('6');await pg.click('#pm-av');await W(300);
 ok(await E(()=>{var s=_sess.esercizi[0].serie[2];return s.completata===true&&+s.peso===90&&s.rep==='6';}),T+'peso in grigio e 6 ripetizioni scritte: 90 kg × 6');
 // esercizio senza ultima volta: ripetizioni previste in grigio, peso 0 = campo vuoto (come Fine)
 await E(()=>{_sess.esercizi[1].chiuso=false;renderSessionPage();document.querySelector('#set-row-1-0 input[data-kg]').click();});await W(200);
 await pg.click('#pm-sg');await W(300);
 ok(await E(()=>{var s=_sess.esercizi[1].serie[0];return s.completata===false&&s.peso===''&&s.rep==='12'&&/Manca il peso/.test(document.body.innerText);}),T+'senza ultima volta e senza peso: “Manca il peso” come con Fine, 12 ripetizioni previste gia’ scritte');
 await E(()=>{var b=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&/^(Segna|S\u00ec|Segna comunque)/.test(x.textContent.trim()));b[b.length-1].click();});await W(300);
 ok(await E(()=>{var s=_sess.esercizi[1].serie[0];return s.completata===true&&s.rep==='12';}),T+'confermato: serie fatta con 12 ripetizioni');
 // con "Modifica il numero"
 await E(()=>{S.settings.serieScrivi='modifica';save();document.querySelector('#set-row-1-1 input[data-kg]').click();});await W(200);
 ok(await vis('pm-sg'),T+'con “Modifica il numero” c’è lo stesso');
 await pg.keyboard.type('20');await pg.click('#pm-sg');await W(300);
 ok(await E(()=>{var s=_sess.esercizi[1].serie[1];return s.completata===true&&+s.peso===20&&s.rep==='12';}),T+'Modifica il numero: 20 kg × 12');
 // Principiante: non c'e'
 await E(()=>{_sess.esercizi[1].serie[1].completata=false;S.settings.livello='principiante';save();renderSessionPage();});
 ok(await E(()=>!_pmSegnaOn()),T+'Principiante: spento (come tutto il pannello)');
 await E(()=>{delete S.settings.livello;S.settings.serieScrivi='sostituisci';save();});
 // Impostazioni
 await E(()=>{_fermaTimer&&_fermaTimer();openSettings('allenamento');});await W(300);
 ok(await E(()=>{var r=document.getElementById('set-segna-row');return r.style.display!=='none'&&document.getElementById('set-serie-segna').checked===true;}),T+'Impostazioni: riga presente e accesa come salvata');
 await E(()=>{var c=document.getElementById('set-serie-pm');c.checked=false;_setPassoVis();});
 ok(await E(()=>document.getElementById('set-segna-row').style.display==='none'),T+'con + e − spenti la riga sparisce');
 await E(()=>{var c=document.getElementById('set-serie-pm');c.checked=true;_setPassoVis();document.getElementById('set-serie-segna').checked=false;saveSettings();});await W(300);
 ok(await E(()=>S.settings.serieSegna===false),T+'Salva: spento si salva');
 // esempio ⓘ
 await E(()=>{openSettings('allenamento');document.querySelector('[data-id="serieSegna"]').click();});await W(400);
 ok(await E(()=>!!document.querySelector('.gp-pm .pm-avs')||/Segna la serie/.test(document.body.innerText)),T+'esempio ⓘ: si apre');
 ok(errs.length===0,T+'nessun errore'+(errs.length?': '+errs.join(' | '):''));
 await ctx.close();}
 await b.close();console.log('\nRISULTATO: '+pass+' ok, '+fail+' falliti');process.exit(fail?1:0);
})();
