// Allenamento ridotto (torna alla Home senza interromperlo) e pagine nascoste ad allenamento aperto;
// riaprendolo sale dal basso, riducendolo con la freccina scende (come trascinandolo giu')
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 15 Pro']});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90}}));});
 await require('./scheda_prova').semina(pg);await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
 const vis=sel=>E(s=>{const e=document.querySelector(s);return !!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0;},sel);
 await pg.tap('#pg-home [data-a="start-session"]');await W(500);
 ok(await vis('#pg-session')&&!(await vis('#mn'))&&!(await vis('.bot-nav')),'allenamento aperto: Home e barra in basso nascoste (non possono comparire sotto)');
 ok(await E(()=>document.documentElement.scrollHeight<=window.innerHeight+1),'sotto l\'allenamento non resta niente da scorrere');
 await E(()=>{updSet(0,0,'peso','60');toggleSet(0,0);});await W(300);
 await E(()=>openTimerFullscreen('ex',0));await W(400);
 ok(!(await vis('#mn')),'timer a schermo intero: la Home non c\'e\' sotto');
 await E(()=>closeTimerFullscreen());await W(200);
 // riduci
 await pg.tap('.s-min');await W(500);
 ok(await E(()=>!!_sess&&!document.getElementById('pg-session').classList.contains('on')),'freccina: allenamento ridotto, NON interrotto');
 ok(await vis('#mn')&&await vis('.bot-nav')&&await vis('#sess-mini'),'si vede l\'app con la barra in basso e la capsula dell\'allenamento');
 const txt=await E(()=>document.getElementById('sess-mini').textContent);
 ok(/Giorno A/.test(txt)&&/Recupero 01:2\d/.test(txt)&&/Riprendi/.test(txt),'capsula: giorno, tempo e recupero in corso ("'+txt+'")');
 await W(1200);ok(await E(()=>/Recupero 01:2\d/.test(document.getElementById('sess-mini').textContent)&&_restRunning),'il recupero continua a scorrere mentre sei nell\'app');
 await pg.tap('.bn-item[data-pg=storico]');await W(300);ok(await vis('#pg-storico')&&await vis('#sess-mini'),'puoi andare nelle altre pagine, la capsula resta');
 const box=await E(()=>{const m=document.getElementById('sess-mini').getBoundingClientRect(),n=document.querySelector('.bot-nav').getBoundingClientRect();return {mBottom:m.bottom,nTop:n.top};});
 ok(box.mBottom<=box.nTop-4,'la capsula sta sopra la barra in basso, senza sovrapporsi');
 // iniziare un altro allenamento mentre uno e' in corso: si riapre quello
 await pg.tap('.bn-item[data-pg=home]');await W(300);
 await E(()=>startSession(getScheda()[1].id));await W(300);
 ok(await E(()=>_sess.schedaId===getScheda()[0].id&&document.getElementById('pg-session').classList.contains('on')),'"Inizia" su un altro giorno: si riapre l\'allenamento in corso, nessun dato perso');
 ok(/già un allenamento in corso/.test(await E(()=>document.getElementById('notif').textContent)),'e lo spiega con un messaggio');
 // riapri dalla capsula: sale dal basso
 const ty=()=>E(()=>{const pgs=document.getElementById('pg-session');return {ty:new DOMMatrixReadOnly(getComputedStyle(pgs).transform).m42,pull:document.body.classList.contains('sess-pull'),on:pgs.classList.contains('on'),st:pgs.style.transform,h:innerHeight};});
 await pg.tap('.s-min');await W(120);
 let m=await ty();ok(m.on&&m.pull&&m.ty>0&&m.ty<m.h,'freccina: l\'allenamento scende verso il basso ('+Math.round(m.ty)+' px a meta\' strada)');
 await W(400);m=await ty();ok(!m.on&&!m.pull&&m.st==='','poi e\' ridotto, senza resti del movimento');
 await pg.tap('#sess-mini');await W(110);
 m=await ty();ok(m.on&&m.pull&&m.ty>1&&m.ty<m.h-1&&await vis('#mn'),'tocco sulla capsula: l\'allenamento sale dal basso ('+Math.round(m.ty)+' px), sotto si vede ancora la Home');
 await W(450);m=await ty();
 ok(m.on&&!m.pull&&m.ty===0&&m.st===''&&!(await vis('#mn'))&&!(await vis('.bot-nav')),'arrivato in cima: a tutto schermo, Home e barra di nuovo nascoste');
 ok(await vis('#pg-session')&&!(await vis('#sess-mini'))&&await E(()=>_exTimers[0]&&_exTimers[0].running),'tocco sulla capsula: riapre l\'allenamento, recupero ancora in corso');
 // freccina mentre sta ancora salendo: scende e si riduce, niente movimenti a meta'
 await pg.tap('.s-min');await W(450);await pg.tap('#sess-mini');await W(80);await E(()=>_sessScendi());await W(500);
 m=await ty();ok(!m.on&&!m.pull&&m.st===''&&await vis('#sess-mini'),'ridotto mentre saliva: si riduce e basta');
 await E(()=>{restoreSession();restoreSession();});await W(500);
 m=await ty();ok(m.on&&!m.pull&&m.ty===0&&m.st==='','riaperto due volte di fila: un solo movimento, poi fermo a tutto schermo');
 // "Riduci movimento" dell'iPhone: niente movimento, subito aperto o ridotto
 await pg.emulateMedia({reducedMotion:'reduce'});
 await pg.tap('.s-min');await W(30);m=await ty();ok(!m.on&&!m.pull,'Riduci movimento: la freccina riduce subito');
 await pg.tap('#sess-mini');await W(30);m=await ty();ok(m.on&&!m.pull&&m.ty===0,'Riduci movimento: la capsula riapre subito, senza salire');
 await pg.emulateMedia({reducedMotion:'no-preference'});
 // salva: capsula sparisce
 await E(()=>{endSession();saveSession();});await W(400);
 ok(!(await vis('#sess-mini'))&&await vis('#mn')&&await vis('.bot-nav'),'allenamento salvato: niente capsula, app normale');
 ok(errs.length===0,'nessun errore JS '+errs.join('|'));
 console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
