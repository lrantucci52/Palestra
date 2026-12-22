// Service worker: alla notifica in arrivo la mostra (titolo, testo, una sola alla volta)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const fs=require('fs');const D=process.argv[2];
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch({channel:'chromium'});const ctx=await b.newContext();
 const U='http://localhost:'+process.argv[3];await ctx.grantPermissions(['notifications'],{origin:U});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto(U+'/Palestra.html');await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForTimeout(800);
 const cdp=await ctx.newCDPSession(pg);const regs=[];cdp.on('ServiceWorker.workerRegistrationUpdated',e=>regs.push(...e.registrations));
 await cdp.send('ServiceWorker.enable');await pg.waitForTimeout(500);
 const reg=regs.find(r=>!r.isDeleted);ok(!!reg,'service worker registrato');
 const send=async o=>{await cdp.send('ServiceWorker.deliverPushMessage',{origin:U,registrationId:reg.registrationId,data:JSON.stringify(o)});await pg.waitForTimeout(800);};
 await send({title:'GymBoard',body:'Recupero finito. Prossima serie: Lat machine.'});
 let n=await pg.evaluate(async()=>(await (await navigator.serviceWorker.ready).getNotifications()).map(x=>({t:x.title,b:x.body,tag:x.tag})));
 ok(n.length===1&&n[0].t==='GymBoard'&&n[0].b==='Recupero finito. Prossima serie: Lat machine.'&&n[0].tag==='gymboard-timer','notifica mostrata con titolo e testo giusti');
 // v64: dal server arriva solo il testo generico; il nome dell'esercizio, tenuto sul telefono, si aggiunge se l'ora e' quella
 const GEN='Recupero finito. Tocca alla prossima serie.',T0=Date.now()+60000;
 const testi=()=>pg.evaluate(async()=>(await (await navigator.serviceWorker.ready).getNotifications()).map(x=>x.body));
 await pg.evaluate(t=>_avvisoTesto(t,'Recupero finito. Prossima serie: Panca piana.'),T0);await pg.waitForTimeout(300);
 await send({title:'GymBoard',body:GEN,at:T0});let g=await testi();
 ok(g.length===1&&g[0]==='Recupero finito. Prossima serie: Panca piana.','testo generico dal server: il nome dell\'esercizio lo aggiunge il telefono');
 await send({title:'GymBoard',body:GEN,at:T0+90000});g=await testi();
 ok(g.length===1&&g[0]===GEN,'ora diversa (un altro recupero): resta il testo generico, mai un nome sbagliato');
 await pg.evaluate(()=>_avvisoTesto(1,''));await pg.waitForTimeout(300);await send({title:'GymBoard',body:GEN,at:T0});g=await testi();
 ok(g[0]===GEN,'nessun nome salvato: testo generico');
 await send({title:'GymBoard',body:'Recupero finito. Prossima serie: Pulldown.'});
 n=await pg.evaluate(async()=>(await (await navigator.serviceWorker.ready).getNotifications()).map(x=>x.body));
 ok(n.length===1&&n[0].indexOf('Pulldown')>0,'una sola notifica di recupero alla volta (la nuova sostituisce la vecchia)');
 await cdp.send('ServiceWorker.deliverPushMessage',{origin:U,registrationId:reg.registrationId,data:'testo non JSON'});await pg.waitForTimeout(800);
 n=await pg.evaluate(async()=>(await (await navigator.serviceWorker.ready).getNotifications()).map(x=>x.title+'|'+x.body));
 ok(n.length===1&&n[0]==='GymBoard|testo non JSON','messaggio non previsto: mostrata comunque (iPhone lo richiede), senza errori');
 // promemoria del backup: notifica a parte (non sostituisce quella del recupero), il tocco apre la sezione Backup
 await send({title:'GymBoard',body:'Ci sono dati nuovi da salvare: fai un backup.',tag:'gymboard-backup',url:'./Palestra.html#backup'});
 n=await pg.evaluate(async()=>(await (await navigator.serviceWorker.ready).getNotifications()).map(x=>({tag:x.tag,url:x.data&&x.data.url,b:x.body})));
 const nb=n.find(x=>x.tag==='gymboard-backup'),nt=n.find(x=>x.tag==='gymboard-timer');
 ok(n.length===2&&nb&&nb.url==='./Palestra.html#backup'&&/backup/.test(nb.b)&&nt&&nt.url==='./Palestra.html','promemoria del backup: notifica a parte, che porta alla sezione Backup');
 const src=fs.readFileSync(D+'/sw.js','utf8');
 ok(/notificationclick/.test(src)&&/clients\.openWindow\(url\)/.test(src)&&/postMessage\(\{ gymboard: 'apri-backup' \}\)/.test(src),'tocco sulla notifica: apre GymBoard (o la porta in primo piano), per il backup nella sezione Backup');
 ok(errs.length===0,'nessun errore JS');console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
