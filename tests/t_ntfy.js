// Verifica precisa delle richieste a ntfy in ogni situazione
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  const reqs=[];
  await ctx.route('https://ntfy.sh/**',r=>{const q=r.request();const u=new URL(q.url());
    reqs.push({m:q.method(),path:u.pathname,prio:u.searchParams.get('priority'),delay:+u.searchParams.get('delay'),body:q.postData(),t:Date.now()});
    r.fulfill({status:200,body:'{}',headers:{'access-control-allow-origin':'*'}});});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:require('fs').readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,ntfyTopic:'gymboard-test1'}}));});
  await require('./scheda_prova').semina(pg);   // la prima apertura non ha piu' giorni d'esempio: servono quelli di prova
  await pg.goto(APP);await pg.waitForTimeout(500);
  await pg.evaluate(()=>{let vis='visible';Object.defineProperty(document,'visibilityState',{get:()=>vis,configurable:true});
    Object.defineProperty(document,'hidden',{get:()=>vis!=='visible',configurable:true});
    window.__vis=v=>{vis=v;document.dispatchEvent(new Event('visibilitychange'));};
    window.__beeps=0;playBeep=function(){window.__beeps++;};});
  const W=ms=>pg.waitForTimeout(ms);const E=(f,a)=>pg.evaluate(f,a);
  const n0=()=>reqs.length;
  // 1. parte il recupero ad app aperta -> avviso con suono subito
  await E(()=>{startSession('g1');updSet(0,0,'peso','60');toggleSet(0,0);});await W(400);
  const r1=reqs[reqs.length-1];const now1=Math.floor(Date.now()/1000);
  ok(reqs.length===1&&r1.m==='POST'&&r1.path==='/gymboard-test1/gymboard-timer'&&r1.prio==='5','1. inizio recupero (app aperta): 1 avviso con suono programmato subito');
  ok(Math.abs(r1.delay-(now1+85))<=2,'1. ora dell\'avviso = 5 s prima della fine del recupero (ntfy invia a scatti di 10 s)');
  ok(/Recupero finito\. Prossima serie: Panca Piana\./.test(r1.body),'1. testo: "'+r1.body+'"');
  // 2. +15 -> sostituito (nessuna cancellazione)
  await E(()=>adjustExTimer(0,15));await W(300);
  const r2=reqs[reqs.length-1];
  ok(reqs.length===2&&r2.prio==='5'&&Math.abs(r2.delay-r1.delay-15)<=2,'2. +15 s: avviso sostituito con la nuova ora');
  // 3. cambio app e ritorno: nessuna richiesta (l'avviso e' gia' programmato)
  let n=n0();await E(()=>__vis('hidden'));await W(300);await E(()=>__vis('visible'));await W(300);
  ok(n0()===n,'3. cambio app / blocco e ritorno: nessuna richiesta in piu\' (avviso gia\' sul server)');
  // 4. pausa -> versione silenziosa; ripresa -> di nuovo con suono
  await E(()=>stopExTimer(0));await W(300);
  const r4=reqs[reqs.length-1];
  ok(r4.prio==='1'&&r4.path==='/gymboard-test1/gymboard-timer'&&reqs.length===n+1,'4. pausa: avviso reso silenzioso (priorita\' 1), nessuna cancellazione');
  await E(()=>stopExTimer(0));await W(300);
  const r5=reqs[reqs.length-1];
  ok(r5.prio==='5'&&reqs.length===n+2,'5. ripresa: avviso con suono riprogrammato');
  // 6. fine recupero con app aperta: bip interno + avviso silenzioso
  await E(()=>{_exTimers[0].endTime=Date.now()+12000;_restEndTime=_exTimers[0].endTime;updateRestBar();});await W(400);
  const r6=reqs[reqs.length-1];
  ok(r6.prio==='5','6a. tempo cambiato: avviso sostituito');
  await W(2500);
  ok(reqs[reqs.length-1].prio==='5','6a2. a 9 s dalla fine resta con suono');
  await W(2000);
  const r7=reqs[reqs.length-1];
  ok(r7.prio==='1'&&r7.delay>=r6.delay,'6b. ultimi 8 s con app aperta: avviso reso silenzioso prima che ntfy possa inviarlo');
  ok(r7.t-(r6.t-400)<=(12000-5000-1000),'6b2. silenziato almeno 1 s prima del primo momento in cui ntfy lo invierebbe (5 s prima della fine)');
  await W(7500);
  ok(await E(()=>window.__beeps)===1,'6c. fine recupero con app aperta: bip interno (1)');
  // 7. fine recupero con telefono bloccato: avviso con suono, nessun bip doppio al rientro
  await E(()=>{updSet(0,1,'peso','60');toggleSet(0,1);});await W(300);
  const r8=reqs[reqs.length-1];ok(r8.prio==='5','7a. nuova serie: avviso con suono');
  n=n0();
  await E(()=>__vis('hidden'));await W(200);
  ok(n0()===n,'7b. telefono bloccato: nessuna richiesta da fare (gia\' programmato prima)');
  // il telefono resta bloccato oltre la fine del recupero: l'orologio va avanti di 95 s
  await E(()=>{window.__realNow=Date.now;Date.now=function(){return window.__realNow()+95000;};});await W(200);
  await E(()=>__vis('visible'));await W(400);
  ok(await E(()=>!_exTimers[0].running&&_exTimers[0].sec===0&&!_restRunning&&!document.getElementById('rest-fs-overlay')),'7b2. al rientro il recupero risulta finito (barra e timer dell\'esercizio)');
  ok(await E(()=>document.getElementById('notif').textContent==='Recupero finito'),'7b3. al rientro compare "Recupero finito"');
  await E(()=>{Date.now=window.__realNow;});
  ok(await E(()=>window.__beeps)===1,'7c. rientro dopo la fine: nessun bip doppio (ha gia\' suonato la notifica)');
  ok(!reqs.slice(n).some(r=>r.prio==='1'),'7d. nessun silenziamento: la notifica con suono resta valida');
  // 8. bloccato negli ultimi secondi dopo il silenziamento: riattivato
  await E(()=>{updSet(0,2,'peso','60');toggleSet(0,2);});await W(300);
  await E(()=>{_exTimers[0].endTime=Date.now()+3500;_restEndTime=_exTimers[0].endTime;updateRestBar();});await W(600);
  ok(reqs[reqs.length-1].prio==='1','8a. ultimi secondi con app aperta: silenzioso');
  await E(()=>__vis('hidden'));await W(300);
  ok(reqs[reqs.length-1].prio==='5','8b. blocchi il telefono subito dopo: avviso con suono ripristinato');
  await E(()=>__vis('visible'));await W(4000);
  // 9. skip e fine allenamento
  await E(()=>{updSet(0,3,'peso','60');toggleSet(0,3);});await W(300);
  n=n0();await E(()=>restSkip());await W(300);
  ok(n0()===n+1&&reqs[reqs.length-1].prio==='1','9a. skip: avviso reso silenzioso');
  await E(()=>{updSet(1,0,'peso','20');toggleSet(1,0);});await W(300);
  n=n0();await E(()=>{endSession();saveSession();});await W(300);
  ok(n0()===n+1&&reqs[reqs.length-1].prio==='1','9b. fine allenamento con recupero in corso: avviso reso silenzioso');
  // 10. mai cancellazioni
  ok(!reqs.some(r=>r.m!=='POST'||/\/delete$/.test(r.path)),'10. nessuna cancellazione in tutto il test ('+reqs.length+' richieste, tutte POST)');
  // 11. senza canale: nessuna richiesta
  await E(()=>{S.settings.ntfyTopic='';});n=n0();
  await E(()=>{startSession('g1');updSet(0,0,'peso','60');toggleSet(0,0);});await W(400);
  ok(n0()===n,'11. senza canale impostato: nessuna richiesta');
  // 12. ntfy rifiuta 2 volte (429) e poi accetta: la notifica viene comunque programmata
  await E(()=>{S.settings.ntfyTopic='gymboard-test1';_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();});
  let fails=2;const seen=[];
  await ctx.unroute('https://ntfy.sh/**');
  await ctx.route('https://ntfy.sh/**',r=>{const u=new URL(r.request().url());seen.push(u.searchParams.get('priority'));
    if(fails>0){fails--;return r.fulfill({status:429,body:'{"code":42901}',headers:{'access-control-allow-origin':'*'}});}
    r.fulfill({status:200,body:'{}',headers:{'access-control-allow-origin':'*'}});});
  await E(()=>{startSession('g1');updSet(0,0,'peso','60');toggleSet(0,0);});await W(9000);
  ok(seen.length===3&&seen.every(p=>p==='5'),'12. 429 due volte: riprova e al terzo tentativo e\' programmata ('+seen.length+' tentativi)');
  ok(await E(()=>document.getElementById('notif').textContent.indexOf('non programmata')<0),'12. nessun messaggio di errore se alla fine riesce');
  // 13. ntfy irraggiungibile: dopo i tentativi compare l'avviso
  fails=99;await E(()=>restSkip());await W(200);
  await E(()=>{updSet(0,1,'peso','60');toggleSet(0,1);});await W(36000);console.log('    messaggio mostrato: '+await E(()=>document.getElementById('notif').textContent));
  ok(await E(()=>document.getElementById('notif').textContent)==='Notifica di fine recupero non programmata: riprovo appena torna la connessione','13. ntfy irraggiungibile: compare il messaggio d\'errore');
  // 14. torna la connessione: l'avviso con suono viene programmato da solo
  // aspetta che non ci siano tentativi in corso (richiesta fallita, in attesa di essere ripetuta)
  for(let i=0;i<40&&!(await E(()=>_ntfy.failed));i++)await W(500);
  fails=0;const k14=seen.length;
  await E(()=>window.dispatchEvent(new Event('online')));await W(800);
  ok(seen.length===k14+1&&seen[seen.length-1]==='5','14. torna la connessione: avviso con suono riprogrammato da solo');
  ok(await E(()=>document.getElementById('notif').textContent)==='Notifica di fine recupero programmata','14. compare "Notifica di fine recupero programmata"');
  ok(await E(()=>!_ntfy.failed),'14. nessuna richiesta in sospeso');
  // 15. rete assente e blocchi il telefono: si riprova nel momento in cui l'app va in background
  await E(()=>restSkip());await W(300);fails=99;
  await E(()=>{updSet(0,2,'peso','60');toggleSet(0,2);});await W(16500);
  ok(await E(()=>_ntfy.failed&&_ntfy.req.kind==='loud'),'15a. rete assente: avviso non arrivato, segnato da ripetere');
  fails=0;const k15=seen.length;
  await E(()=>__vis('hidden'));await W(800);
  ok(seen.length===k15+1&&seen[seen.length-1]==='5'&&await E(()=>!_ntfy.failed),'15b. blocchi il telefono: riprova subito e l\'avviso con suono parte');
  await E(()=>__vis('visible'));await W(300);
  // 16. avviso mai arrivato e fine recupero con app aperta: suona il bip interno
  await E(()=>restSkip());await W(300);fails=99;
  await E(()=>{window.__beeps=0;updSet(0,3,'peso','60');toggleSet(0,3);});await W(16500);
  ok(await E(()=>_ntfy.failed),'16a. rete assente durante il recupero');
  await E(()=>{_exTimers[0].endTime=Date.now()+1500;_restEndTime=_exTimers[0].endTime;});await W(2600);
  ok(await E(()=>window.__beeps)===1,'16b. fine recupero senza avviso arrivato: suona il bip interno');
  // 17. la rete torna dopo la fine: nessun avviso fuori tempo
  fails=0;const k17=seen.length;
  await E(()=>window.dispatchEvent(new Event('online')));await W(800);
  ok(seen.slice(k17).every(p=>p!=='5'),'17. rete tornata dopo la fine del recupero: nessun avviso con suono in ritardo ('+seen.slice(k17).join(',')+')');
  // 18. app ancora attiva in background a fine recupero (es. appena passato a un'altra app): l'avviso NON va annullato
  fails=0;await E(()=>restSkip());await W(300);
  await E(()=>{updSet(1,0,'peso','20');toggleSet(1,0);});await W(600);
  await E(()=>{_exTimers[1].endTime=Date.now()+12000;_restEndTime=_exTimers[1].endTime;updateRestBar();});await W(800);
  const k18=seen.length;await E(()=>__vis('hidden'));await W(12500);
  ok(seen.slice(k18).length===0,'18. fine recupero con app in background ancora attiva: avviso con suono lasciato com\'e\' ('+seen.slice(k18).join(',')+')');
  await E(()=>__vis('visible'));
  ok(errs.length===0,'nessun errore JS'+(errs.length?': '+errs.join('|'):''));
  console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);
  await b.close();
})();
