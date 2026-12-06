// Allenamento: trascinando verso il basso dall'inizio della pagina si riduce (come il timer a schermo intero)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],colorScheme:theme});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,nome:'Luca'},scheda:[{id:'g1',nome:'Petto',esercizi:[1,2,3,4].map(i=>({id:'e'+i,nome:'Esercizio '+i,serie:3,rep:'8'}))}],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 const cdp=await ctx.newCDPSession(pg);const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const drag=async(x,y0,y1,ms,shot)=>{await touch('touchStart',x,y0);const n=10;for(let i=1;i<=n;i++){await touch('touchMove',x,y0+(y1-y0)*i/n);await W(ms/n);}
   if(shot)await pg.screenshot({path:__dirname+'/out/pull-'+theme+'.png'});await touch('touchEnd');};
 const st=()=>E(()=>({on:document.getElementById('pg-session').classList.contains('on'),tr:document.getElementById('pg-session').style.transform,mini:document.getElementById('sess-mini').classList.contains('on'),pull:document.body.classList.contains('sess-pull'),sess:!!_sess}));
 await E(()=>startSession('g1'));await W(400);
 // dito sul nome del primo esercizio (dai campi il gesto non parte, per poterci scrivere: la posizione dipende dalla pagina)
 const punto=()=>E(()=>{const r=document.querySelector('#sess-es-0 .ex-tg').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};});
 let P=await punto();
 // 1. trascinamento corto e lento: torna al suo posto
 await drag(P.x,P.y,P.y+60,600);await W(450);
 let s=await st();ok(s.on&&s.tr===''&&!s.pull,'1. corto e lento (60 px): l\'allenamento torna al suo posto');
 // 2. durante: segue il dito, sotto si vede la Home, angoli arrotondati
 await touch('touchStart',P.x,P.y);await touch('touchMove',P.x,P.y+20);await touch('touchMove',P.x,P.y+80);await touch('touchMove',P.x,P.y+140);
 s=await st();const vis=await E(()=>({mn:getComputedStyle(document.getElementById('mn')).display,r:getComputedStyle(document.getElementById('pg-session')).borderTopLeftRadius}));
 ok(s.tr==='translateY(140px)'&&s.pull&&vis.mn!=='none'&&vis.r==='14px','2. segue il dito esattamente (dito 140 px, pagina '+s.tr+'), sotto si vede la Home, angoli arrotondati');
 await touch('touchEnd');await W(500);
 s=await st();ok(!s.on&&s.mini&&s.sess&&s.tr===''&&!s.pull,'3. lasciato a circa 130 px: ridotto, allenamento in corso nella capsula');
 await E(()=>restoreSession());await W(300);
 // 4. colpetto veloce verso il basso
 await touch('touchStart',P.x,P.y);for(const d of [20,45,70,90])await touch('touchMove',P.x,P.y+d);await touch('touchEnd');await W(500);
 s=await st();ok(!s.on&&s.mini,'4. colpetto veloce (90 px): ridotto');
 await E(()=>restoreSession());await W(300);
 // 5. pagina non all'inizio: il dito la fa scorrere, non riduce
 await E(()=>{document.getElementById('pg-session').scrollTop=400;});await W(100);
 await drag(200,300,500,500);await W(500);
 s=await st();const sc=await E(()=>document.getElementById('pg-session').scrollTop);
 ok(s.on&&s.tr==='','5. pagina scorsa in giu\': trascinare verso il basso non riduce (scroll '+sc+')');
 await E(()=>{document.getElementById('pg-session').scrollTop=0;});await W(100);
 // 6. verso l'alto o di lato: niente
 await drag(200,500,300,400);await W(400);s=await st();ok(s.on&&s.tr==='','6. verso l\'alto: niente');
 // 7. partito dal pulsante "Esci": riduce ma non chiede di uscire
 await E(()=>{document.getElementById('pg-session').scrollTop=0;});await W(150);
 const esci=await E(()=>{const r=document.querySelector('[data-a="cancel-session"]').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});
 await drag(esci.x,esci.y,esci.y+220,500);await W(500);
 s=await st();ok(!s.on&&s.sess&&!(await E(()=>!!document.querySelector('.mo.open'))),'7. partito da "Esci": ridotto, nessuna domanda di uscita');
 await E(()=>restoreSession());await W(300);
 // 8. scorrimento di lato su una serie: la segna fatta come prima, l'allenamento resta
 const row=await E(()=>{const r=document.querySelector('#set-row-0-0').getBoundingClientRect();return {x:r.left+30,y:r.top+r.height/2};});
 await E(()=>{updSet(0,0,'peso','60');updSet(0,0,'rep','8');});
 await touch('touchStart',row.x,row.y);for(let i=1;i<=8;i++){await touch('touchMove',row.x+i*12,row.y+i*1.5);await W(20);}await touch('touchEnd');await W(500);
 s=await st();ok(s.on&&await E(()=>_sess.esercizi[0].serie[0].completata),'8. scorrimento di lato su una serie: serie fatta, l\'allenamento resta aperto');
 await E(()=>{restSkip();closeTimerFullscreen();});await W(200);
 // 9. tenere premuto un esercizio per spostarlo: non riduce
 const card=await E(()=>{const r=document.querySelector('#sess-es-1 .ex-title').getBoundingClientRect();return {x:r.left+40,y:r.top+r.height/2};});
 await touch('touchStart',card.x,card.y);await W(500);for(let i=1;i<=6;i++){await touch('touchMove',card.x,card.y+i*40);await W(30);}await touch('touchEnd');await W(500);
 s=await st();ok(s.on&&s.tr==='','9. tenendo premuto un esercizio e spostandolo: l\'allenamento non si riduce');
 // 10. la freccia funziona ancora (dopo un trascinamento l'app ignora i tocchi per un attimo: si aspetta che passi)
 await pg.waitForFunction(()=>Date.now()>_sdBlockClick);
 await pg.tap('[data-a="sess-min"]');await W(120);s=await st();
 ok(s.on&&s.pull&&/translateY\(100%\)/.test(s.tr),'10. la freccia: l\'allenamento scende (stesso movimento del trascinamento) '+JSON.stringify(s));
 await W(400);s=await st();ok(!s.on&&s.mini&&s.tr===''&&!s.pull,'10. e poi si riduce nella capsula');
 // 10b. tocco sulla capsula: l'allenamento sale dal basso e si riapre
 await pg.tap('#sess-mini');await W(60);
 const sale=await E(()=>{const p=document.getElementById('pg-session');return {on:p.classList.contains('on'),y:new DOMMatrix(getComputedStyle(p).transform).m42,pull:document.body.classList.contains('sess-pull')};});
 ok(sale.on&&sale.pull&&sale.y>50,'10b. "Riprendi": l\'allenamento sale dal basso ('+Math.round(sale.y)+' px sotto, poi su) '+JSON.stringify(sale));
 await W(450);s=await st();ok(s.on&&s.tr===''&&!s.pull&&!s.mini,'10b. arrivato in cima: allenamento aperto, capsula sparita');
 // 11. ridotto mentre il recupero scorre: continua
 await E(()=>{document.getElementById('pg-session').scrollTop=0;});await W(150);
 await E(()=>{restPreset(90);restToggle();});await W(300);
 P=await punto();await drag(P.x,P.y,P.y+220,500);await W(500);
 ok(await E(()=>!document.getElementById('pg-session').classList.contains('on')&&(_restRunning||Object.values(_exTimers).some(t=>t&&t.running))),'11. ridotto durante il recupero: il recupero continua');
 ok(errs.length===0,'nessun errore JS ('+theme+') '+errs.join(' | '));
 await E(()=>{restoreSession();});await W(300);
 P=await punto();await touch('touchStart',P.x,P.y);await touch('touchMove',P.x,P.y+30);await touch('touchMove',P.x,P.y+120);await touch('touchMove',P.x,P.y+180);await pg.screenshot({path:__dirname+'/out/pull-'+theme+'.png'});await touch('touchEnd');
 await ctx.close();}
console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
