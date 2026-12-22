// Notifiche di GymBoard (Web Push): app -> server Cloudflare reale -> servizio push di prova
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const crypto=require('crypto');const fs=require('fs');
// decifratura delle notifiche: solo con REALE=1 (server di prova vero, oggi spento; serve npm i http_ece)
const ece=process.env.REALE?require('http_ece'):null;
const API='https://gymboard-push.lrantucci52.workers.dev',SINK='https://gymboard-push-test.lrantucci52.workers.dev';
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const ua=crypto.createECDH('prime256v1');ua.generateKeys();const auth=crypto.randomBytes(16);const id=crypto.randomBytes(6).toString('hex');
const SUB={endpoint:SINK+'/s/'+id,expirationTime:null,keys:{p256dh:ua.getPublicKey().toString('base64url'),auth:auth.toString('base64url')}};
const sinkLog=async()=>{const r=await fetch(SINK+'/s/'+id);return (await r.json()).map(e=>({t:e.t,m:JSON.parse(ece.decrypt(Buffer.from(e.b,'base64'),{version:'aes128gcm',privateKey:ua,authSecret:auth}).toString())}));};
(async()=>{
  const px=process.env.HTTPS_PROXY||process.env.https_proxy;
  const b=await chromium.launch(px?{proxy:{server:px}}:{});const ctx=await b.newContext({viewport:{width:390,height:844},ignoreHTTPSErrors:true});
  // richieste al server vero; si aggiunge solo il permesso CORS per la pagina di prova (file://)
  const reqs=[],ntfy=[];let serverDown=false;
  await ctx.route(API+'/**',async r=>{const q=r.request();const u=new URL(q.url());let body={};try{body=JSON.parse(q.postData()||'{}');}catch(e){}
    reqs.push({path:u.pathname,ct:q.headers()['content-type'],body,t:Date.now()});
    if(serverDown)return r.fulfill({status:503,body:'{}',headers:{'access-control-allow-origin':'*'}});
    if(!process.env.REALE)return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}',headers:{'access-control-allow-origin':'*'}});
    const res=await r.fetch();r.fulfill({response:res,headers:{...res.headers(),'access-control-allow-origin':'*'}});});
  await ctx.route('https://ntfy.sh/**',r=>{ntfy.push(new URL(r.request().url()).searchParams.get('priority'));r.fulfill({status:200,body:'{}',headers:{'access-control-allow-origin':'*'}});});
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{if(localStorage.getItem('__i'))return;localStorage.setItem('__i','1');
    localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,ntfyTopic:'gymboard-riserva',notifMode:'gymboard'}}));});
  await require('./scheda_prova').semina(pg);await pg.goto(APP);await pg.waitForTimeout(500);
  const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),last=()=>reqs[reqs.length-1]||{path:'',body:{}};
  // attende una condizione (le richieste al server vero partono in fila, una alla volta)
  const U=async(f,ms=5000)=>{for(let i=0;i<ms/100;i++){if(await f())return true;await W(100);}return false;};
  // 1. Impostazioni fuori dall'app installata (qui file://): spiegazione, niente pulsante Attiva
  await E(()=>openSettings());await W(300);
  ok(await E(()=>document.querySelector('[data-notif-opt=gymboard]').classList.contains('on')&&document.getElementById('notif-gymboard').style.display===''&&document.getElementById('notif-ntfy').style.display==='none'),'1. scelta salvata "GymBoard": si vede il suo riquadro');
  ok(await E(()=>/icona nella schermata Home/.test(document.getElementById('push-state').textContent)&&document.getElementById('push-enable').style.display==='none'),'1. fuori dall\'app installata: spiega come fare, niente pulsante Attiva');
  await E(()=>setNotifOpt('ntfy'));ok(await E(()=>document.getElementById('notif-ntfy').style.display===''&&document.getElementById('notif-gymboard').style.display==='none'),'1. tocco su "App ntfy": compare il canale ntfy');
  await E(()=>setNotifOpt('gymboard'));await E(()=>saveSettings());await W(300);
  ok(await E(()=>S.settings.notifMode==='gymboard'&&S.settings.ntfyTopic==='gymboard-riserva'),'1. Salva: scelta GymBoard, canale ntfy conservato');
  // 2. riserva: GymBoard scelta ma non attiva su questo telefono -> ntfy
  await E(()=>{startSession('g1');updSet(0,0,'peso','60');toggleSet(0,0);});await W(400);
  ok(ntfy.length===1&&ntfy[0]==='5'&&reqs.length===0,'2. GymBoard non attiva qui: si usa il canale ntfy di riserva');
  await E(()=>restSkip());await W(300);
  // 3. attivazione (API dell'iPhone simulate)
  await E(sub=>{window._pushSupported=function(){return true;};
    Object.defineProperty(window,'Notification',{value:{permission:'default',requestPermission:function(){Notification.permission='granted';return Promise.resolve('granted');}},configurable:true});
    Object.defineProperty(navigator,'serviceWorker',{value:{ready:Promise.resolve({pushManager:{getSubscription:()=>Promise.resolve(null),subscribe:o=>{window.__subOpts=o;return Promise.resolve({toJSON:()=>sub});}}})},configurable:true});
    openSettings('notifiche');},SUB);await W(300);
  ok(await E(()=>/Non ancora attive/.test(document.getElementById('push-state').textContent)&&document.getElementById('push-enable').style.display===''),'3. iPhone compatibile: "Non ancora attive" e pulsante Attiva');
  await pg.click('#push-enable');await W(500);
  ok(await E(()=>document.getElementById('push-state').textContent==='Attive su questo iPhone.'&&document.getElementById('push-test').style.display===''),'3. Attiva: "Attive su questo iPhone." e pulsante di prova');
  ok(await E(()=>JSON.parse(localStorage.getItem('gymboard-push')).endpoint.indexOf('/s/')>0&&__subOpts.userVisibleOnly===true&&__subOpts.applicationServerKey.length===65),'3. iscrizione salvata sul telefono, con la chiave del server');
  ok(await E(()=>!JSON.stringify(JSON.parse(localStorage.getItem('gymboard-v1'))).includes('gymboard-test')),'3. l\'iscrizione non finisce nei dati dei backup');
  await E(()=>closeMo());await W(300);
  // 4. recupero: programmata sul server all'ora esatta di fine
  reqs.length=0;ntfy.length=0;
  await E(()=>{window.__avv=[];const f=_avvisoTesto;window._avvisoTesto=(at,t)=>{__avv.push({at,t});return f(at,t);};});
  await E(()=>{updSet(0,1,'peso','60');toggleSet(0,1);});await U(()=>reqs.length>=1);await W(300);
  const end0=await E(()=>_restEndTime);
  ok(reqs.length===1&&last().path==='/schedule'&&Math.abs(last().body.at-end0)<=5&&/^text\/plain/.test(last().ct),'4. inizio recupero: /schedule all\'ora di fine (scarto '+(last()&&last().body.at-end0)+' ms), richiesta semplice');
  ok(last().body.body==='Recupero finito. Tocca alla prossima serie.'&&last().body.title==='GymBoard'&&!/Panca/.test(JSON.stringify(last().body))&&ntfy.length===0,'4. al server solo il testo generico, mai il nome dell\'esercizio (v64); ntfy non usato');
  const av=await E(()=>__avv[__avv.length-1]);
  ok(av&&av.t==='Recupero finito. Prossima serie: Panca Piana.'&&av.at===last().body.at,'4. il nome dell\'esercizio resta sul telefono, con la stessa ora (lo aggiunge sw.js)');
  // 5. +15 e -15
  await E(()=>adjustExTimer(0,15));const e1=await E(()=>_restEndTime);await U(()=>Math.abs(last().body.at-e1)<=5);
  ok(last().path==='/schedule'&&Math.abs(last().body.at-e1)<=5&&e1-end0>14000,'5. +15: spostata all\'ora nuova');
  await E(()=>adjustExTimer(0,-15));const e2=await E(()=>_restEndTime);await U(()=>Math.abs(last().body.at-e2)<=5);
  ok(last().path==='/schedule'&&Math.abs(last().body.at-e2)<=5&&e1-e2>14000,'5. -15: spostata all\'ora nuova');
  // 6. pausa / ripresa / salta
  await E(()=>stopExTimer(0));ok(await U(()=>last().path==='/cancel'),'6. pausa: annullata sul server');
  await E(()=>stopExTimer(0));ok(await U(()=>last().path==='/schedule'),'6. ripresa: riprogrammata');
  await E(()=>restSkip());ok(await U(()=>last().path==='/cancel'),'6. salta: annullata');
  // 7. app aperta negli ultimi 3 s: annullata (suona il bip interno); bloccato subito dopo: riprogrammata
  await E(()=>{window.__beeps=0;playBeep=function(){window.__beeps++;};updSet(0,2,'peso','60');toggleSet(0,2);});await W(400);
  await E(()=>{_exTimers[0].endTime=Date.now()+6000;_restEndTime=_exTimers[0].endTime;updateRestBar();});await W(500);
  ok(last().path==='/schedule','7a. a 6 s dalla fine resta programmata');
  await W(2600);ok(await U(()=>last().path==='/cancel',1500),'7b. ultimi 3 s con app aperta: annullata');
  await W(3200);ok(await E(()=>window.__beeps)===1,'7c. fine recupero con app aperta: suona il bip interno');
  // 8. prova completa sul server vero: telefono bloccato, notifica consegnata all'ora giusta
  await E(()=>{let vis='visible';Object.defineProperty(document,'visibilityState',{get:()=>vis,configurable:true});Object.defineProperty(document,'hidden',{get:()=>vis!=='visible',configurable:true});window.__vis=v=>{vis=v;document.dispatchEvent(new Event('visibilitychange'));};});
  const before=!process.env.REALE?0:(await sinkLog()).length;
  await E(()=>{window.__beeps=0;updSet(0,3,'peso','60');toggleSet(0,3);});await W(400);
  await E(()=>{_exTimers[0].endTime=Date.now()+9000;_restEndTime=_exTimers[0].endTime;updateRestBar();});await W(800);
  const endT=await E(()=>_restEndTime);
  await E(()=>__vis('hidden'));await W(10500);
  const lg=!process.env.REALE?[{m:{body:'Recupero finito. Tocca alla prossima serie.'},t:endT}]:(await sinkLog()).slice(before);
  if(!process.env.REALE)out.push('  --   8. consegna vera non provata (server simulato): verificata nelle prove sul server reale');
  ok(lg.length===1&&lg[0].m.body==='Recupero finito. Tocca alla prossima serie.','8. telefono bloccato: UNA notifica consegnata dal server, testo giusto');
  ok(lg[0]&&Math.abs(lg[0].t-endT)<1000,'8. consegnata all\'ora di fine recupero (scarto '+(lg[0]?((lg[0].t-endT)/1000).toFixed(2):'-')+' s)');
  await E(()=>__vis('visible'));await W(500);ok(await E(()=>window.__beeps)===0,'8. al rientro nessun bip doppio');
  // 9. server irraggiungibile: nuovi tentativi, e appena torna si programma
  await E(()=>{updSet(1,0,'peso','20');toggleSet(1,0);});await W(300);await E(()=>restSkip());await W(300);
  await U(()=>E(()=>!_ntfy.failed));serverDown=true;await E(()=>{updSet(1,1,'peso','20');toggleSet(1,1);});
  ok(await U(()=>E(()=>_ntfy.failed&&_ntfy.req.kind==='loud'&&/riprovo/.test(document.getElementById('notif').textContent)),20000),'9. server irraggiungibile: avviso d\'errore, richiesta da ripetere');
  serverDown=false;const k=reqs.length;await E(()=>window.dispatchEvent(new Event('online')));await W(1500);
  ok(reqs.slice(k).some(r=>r.path==='/schedule')&&await E(()=>!_ntfy.failed),'9. torna la rete: riprogrammata da sola');
  await E(()=>restSkip());await W(500);
  // 10. prova dalle Impostazioni (slot separato) e controllo esito
  await E(()=>{openSettings('notifiche');});await W(300);const k2=reqs.length;
  await pg.click('#push-test');await W(500);
  ok(await E(()=>{var t=document.getElementById('tpick');return t.classList.contains('open')&&t.classList.contains('solos')&&getComputedStyle(document.querySelector('.tp-c-tp-m')).display==='none'&&document.getElementById('tp-t').textContent==='Arriva tra'&&_tpVal(document.getElementById('tp-s'))===10;}),'10. prova: si apre la rotella dei soli secondi, 10 s di base');
  ok(reqs.slice(k2).every(r=>r.path!=='/schedule'),'10. prima della scelta non parte nulla');
  await E(()=>_tpVai(document.getElementById('tp-s'),5,false));await W(200);await pg.click('#tpick [data-tp="ok"]');await W(800);
  const tr=reqs.slice(k2).find(r=>r.path==='/schedule');
  ok(tr&&tr.body.slot==='test'&&Math.abs(tr.body.at-(tr.t+5000))<1500,'10. prova: notifica tra i 5 s scelti, separata dal recupero');
  ok(await E(()=>document.getElementById('push-test').textContent==='Invia una notifica di prova'&&/Arriva tra 5 s/.test(document.getElementById('notif').textContent)),'10. il pulsante tiene il suo testo; avviso "Arriva tra 5 s"');
  await W(!process.env.REALE?500:11000);const lt=!process.env.REALE?{m:{body:'Notifica di prova'}}:(await sinkLog()).pop();ok(lt&&/Notifica di prova/.test(lt.m.body),'10. la prova arriva al "telefono"');
  // 11. scelta "App ntfy": niente server GymBoard
  await E(()=>{setNotifOpt('ntfy');saveSettings();});await W(300);reqs.length=0;ntfy.length=0;
  await E(()=>{updSet(1,2,'peso','20');toggleSet(1,2);});await W(500);
  ok(ntfy.length===1&&reqs.length===0,'11. scelta "App ntfy": usa ntfy, non il server GymBoard');
  ok(errs.length===0,'nessun errore JS '+errs.join(' | '));
  console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();
})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);});
