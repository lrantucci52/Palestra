// v64: correzioni dalla revisione completa della v63, una prova per ognuna (dove prima l'errore si vedeva).
// Avvisi chiusi toccando fuori o con Esc, Impostazioni non salvate e profili, trascinamento tornato al posto di partenza,
// opzioni avanzate al primo tocco, −15 vicino alla fine, limite delle serie, massimale uguale in Progressi e nel calcolatore,
// ripristino con un allenamento da riprendere, backup con codice nascosto, differenze con due decimali, settimane di fila
// oltre due anni, data del record, altezza e peso obiettivo, dati in piu' nello Storico.
// (Service worker: t_sw; server e account: t_sync; notifica: t_push e t_swpush; CSV: t_report e t_sicurezza.)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';const fs=require('fs');fs.mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 for(const [theme,w] of [['light',390],['dark',320]]){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],viewport:{width:w,height:w===320?568:844},colorScheme:theme});
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{
  const g=n=>{const d=new Date(Date.now()-n*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  const s=(id,n,kg,rep)=>({id,schedaId:'g1',data:g(n),durata:3000,esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:[1,2,3].map(()=>({peso:kg,rep:rep,completata:true})),target:{serie:3,rep:'8'}}]});
  if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,livello:'avanzato',homeEsercizio:'panca',homeWidgets:[{id:'esercizio',on:true},{id:'prossimo',on:true},{id:'volume',on:true}]},
   scheda:[{id:'g1',nome:'Petto',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8'},{id:'e2',nome:'Croci',serie:4,rep:'10,8,6,5',repMode:'per_serie'},{id:'e3',nome:'Dip',serie:3,rep:'10'}]}],
   sessioni:[s('s1',3,81.25,8),s('s2',10,80,8)],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),T=theme+' '+w+': ';
 const fin=()=>E(()=>document.getAnimations().forEach(a=>a.finish()));
 const aperto=id=>E(id=>document.getElementById(id).classList.contains('open'),id);
 const fuori=async id=>{await fin();await E(id=>{const m=document.getElementById(id);m.dispatchEvent(new MouseEvent('click',{bubbles:true}));},id);await W(200);};
 const notif=()=>E(()=>document.getElementById('notif').textContent);

 // ── 1. avviso chiuso toccando fuori o con Esc = Annulla: si torna al foglio con quello che era scritto ──
 for(const come of ['fuori','esc']){
  await E(()=>{closeMo();go('scheda');openEsercizio('g1','e1');});await W(300);
  await pg.fill('#es-nome','Panca larga');await E(()=>saveEsercizio());await W(300);
  ok(await aperto('mo-choice'),T+'nome cambiato con lo storico: la domanda ('+come+')');
  if(come==='esc')await pg.keyboard.press('Escape');else await fuori('mo-choice');await W(300);
  ok(!await aperto('mo-choice')&&await aperto('mo-esercizio')&&await E(()=>document.getElementById('es-nome').value==='Panca larga'),T+come+': si torna al foglio, il nome scritto resta (prima si perdeva)');
 }
 await E(()=>closeMo());await W(200);
 // avviso con un solo pulsante: fuori = quel pulsante; conferma rossa: fuori = Annulla, niente cancellato
 await E(()=>{window.__ok=0;askChoice('Prova','Testo',[{label:'OK',kind:'',fn:()=>{window.__ok++;}}]);});await W(200);await fuori('mo-choice');
 ok(await E(()=>window.__ok===1)&&!await aperto('mo-choice'),T+'avviso con il solo OK: fuori = OK');
 await E(()=>{window.__del=0;confirmDel('Eliminare?','x',()=>{window.__del++;});});await W(200);await fuori('mo-confirm');
 ok(await E(()=>window.__del===0)&&!await aperto('mo-confirm'),T+'conferma di eliminazione: fuori non elimina nulla');

 // esercizio tolto dall'elenco nelle Impostazioni: fuori dalla domanda sullo storico = Tieni lo storico, e si salva davvero
 await E(()=>{openSettings('esercizi');});await W(300);
 await E(()=>{_tempEsDb=S.esDb.filter(n=>n!=='Panca');saveSettings();});await W(300);
 ok(await E(()=>document.getElementById('choice-title').textContent==='Eliminare anche lo storico?'),T+'esercizio tolto dall\'elenco: domanda sullo storico');
 await fuori('mo-choice');await W(300);
 ok(await E(()=>{const d=JSON.parse(localStorage.getItem('gymboard-v1'));return !d.esDb.includes('Panca')&&!S.esDb.includes('Panca')&&d.sessioni.length===2;}),T+'toccando fuori: Impostazioni salvate anche sul telefono, storico tenuto (prima valevano solo sullo schermo)');
 await E(()=>{S.esDb.push('Panca');S.esDbHidden=[];save();closeMo();});await W(200);

 // ── 2. Impostazioni › Profili con modifiche non salvate: Aggiungi profilo e Passa i dati chiedono ──
 await E(()=>{_moImp={};openSettings('profilo');});await W(300);await pg.fill('#set-nome','Rantu');await E(()=>{setPnl('profili');pnApri();});await W(300);
 ok(await aperto('mo-choice')&&await E(()=>document.getElementById('choice-title').textContent==='Ignorare le modifiche?')&&!await aperto('mo-prof-nuovo'),T+'Aggiungi profilo con il nome non salvato: si chiede prima');
 await E(()=>[...document.querySelectorAll('#choice-acts button')].find(b=>b.textContent==='Continua a modificare').click());await W(200);
 ok(await aperto('mo-settings')&&await E(()=>document.getElementById('set-nome').value==='Rantu'),T+'Continua a modificare: tutto resta scritto');
 await E(()=>pnApri());await W(200);await E(()=>[...document.querySelectorAll('#choice-acts button')].find(b=>b.textContent==='Ignora modifiche').click());await W(300);
 ok(await aperto('mo-prof-nuovo'),T+'Ignora modifiche: si apre Nuovo profilo');
 await E(()=>closeMo());await W(200);

 // ── 3. altezza e peso obiettivo ──
 await E(()=>openSettings('profilo'));await W(300);
 await pg.fill('#set-altezza','1.78').catch(()=>{});await E(()=>{const i=document.getElementById('set-altezza');if(!i.value)i.value='1.78';saveSettings();});await W(250);
 ok(/centimetri/.test(await notif())&&await aperto('mo-settings')&&await E(()=>!+S.settings.altezza),T+'altezza 1,78: avviso, non salvata (prima diventava 1 cm)');
 await E(()=>{document.getElementById('set-altezza').value='178';document.getElementById('set-peso-obiettivo').value='7,5';saveSettings();});await W(250);
 ok(/20 a 300/.test(await notif())&&await E(()=>!+S.settings.pesoObiettivo),T+'peso obiettivo 7,5: avviso');
 await E(()=>{document.getElementById('set-peso-obiettivo').value='75,5';saveSettings();closeMo();});await W(300);
 ok(await E(()=>+S.settings.altezza===178&&+S.settings.pesoObiettivo===75.5),T+'178 e 75,5: salvati');

 // ── 4. serie da 1 a 30 ──
 await E(()=>{go('scheda');openEsercizio('g1','e3');});await W(300);
 for(const v of ['44','0','-2','2.5']){await E(v=>{document.getElementById('es-serie').value=v;saveEsercizio();},v);await W(120);
  ok(/da 1 a 30/.test(await notif())&&await aperto('mo-esercizio')&&await E(()=>giornoById('g1').esercizi[2].serie===3),T+'serie '+v+': avviso, nulla cambia');}
 await E(()=>{document.getElementById('es-serie').value='9999';renderRepInputs();toggleWarmupUI(document.getElementById('es-warmup'));});
 ok(await E(()=>document.querySelectorAll('#es-rep-per-serie-wrap input').length<=30),T+'9999 mentre si scrive: al massimo 30 righe (prima si bloccava)');
 await E(()=>{document.getElementById('es-serie').value='5';saveEsercizio();});await W(300);
 ok(!await aperto('mo-esercizio')&&await E(()=>giornoById('g1').esercizi[2].serie===5),T+'serie 5: salvata');

 // ── 5. opzioni avanzate: si aprono e si chiudono al primo tocco ──
 await E(()=>openEsercizio('g1','e3'));await W(300);
 const adv=()=>E(()=>getComputedStyle(document.getElementById('es-adv-section')).display);
 const a0=await adv();await pg.click('#es-adv-toggle');await W(200);const a1=await adv();await E(()=>toggleEsAdv());await W(100);
 ok((a0==='none')!==(a1==='none')&&(await adv()==='none')===(a0==='none'),T+'opzioni avanzate: un tocco apre, uno chiude ('+a0+' → '+a1+')');
 await E(()=>closeMo());await W(200);

 // ── 6. calcolatore del massimale: stesso numero di Progressi ──
 await E(()=>{open1RMCalc('Panca','100','8');calcola1RM();});await W(200);await fin();
 const rm=await E(()=>({m:document.getElementById('rm-stima').textContent,a:document.getElementById('rm-avg').textContent,e:document.getElementById('rm-epley').textContent,p:fmtKg(rmStima(100,8).toFixed(1))+' kg'}));
 ok(rm.m===rm.p&&rm.e===rm.m&&/\d/.test(rm.a)&&rm.a!==rm.m,T+'massimale: calcolatore '+rm.m+' = Progressi '+rm.p+', la media resta nell\'elenco ('+rm.a+')');
 await pg.screenshot({path:__dirname+'/out/v64-massimale-'+theme+'-'+w+'.png'});
 ok(await E(()=>document.documentElement.scrollWidth<=innerWidth),T+'calcolatore: niente fuori schermo');
 await E(()=>{document.getElementById('rm-calc-reps').value='20';calcola1RM();});ok(/1 a 15/.test(await notif()),T+'massimale con 20 ripetizioni: avviso (come in Progressi)');
 await E(()=>closeMo());

 // ── 7. numeri e testi ──
 await E(()=>go('home'));await W(300);
 const hm=await E(()=>document.getElementById('pg-home').innerText.replace(/\u00a0/g,' '));
 ok(/\+1,25 kg/.test(hm),T+'Home, Esercizio in evidenza: +1,25 kg (prima +1,3)');
 ok(/10, 8, 6, 5/.test(hm)||!/10,8,6,5/.test(hm),T+'Home, prossimo allenamento: ripetizioni con lo spazio');
 ok(/7 settimane fa/.test(hm)&&!/8 settimane fa/.test(hm),T+'Home, volume: la prima delle 8 colonne e\' di 7 settimane fa');
 await E(()=>{go('progressi');document.querySelector('[data-ptab="1rm"]').click();});await W(400);
 ok(await E(()=>[...document.querySelectorAll('[onclick^="set1RMPeriod"]')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join())==='3 mesi,6 mesi,Sempre*',T+'1RM: periodi nello stesso ordine dei Carichi');
 await E(()=>{document.querySelector('[data-ptab="carichi"]')&&document.querySelector('[data-ptab="carichi"]').click();});await W(400);
 ok(await E(()=>/1,25/.test(document.getElementById('prog-stats').textContent)),T+'Progressi, carichi: differenza con due decimali');
 ok(await E(()=>{const p=S.sessioni;const m=[];for(let i=0;i<130;i++){const d=new Date();d.setDate(d.getDate()-i*7);m.push({id:'x'+i,data:ymd(d),esercizi:[]});}S.sessioni=m;S.settings.streakMinDays=1;const r=streakCount();S.sessioni=[];const z=streakCount();S.sessioni=p;S.settings.streakMinDays=3;return r===130&&z===0;}),T+'settimane di fila: 130 (prima si fermava a 104), senza allenamenti 0');

 // ── 8. allenamento: −15, trascinamento, dati salvati ──
 await E(()=>startSession('g1'));await W(500);await fin();
 // Rantu 2026-12-22: con meno di 15 secondi −15 porta il recupero a zero (prima della v64: 7 s − 15 = 10 s)
 const rec=(sec,gen)=>E(([sec,gen])=>{restSkip();window.__bip=0;const b0=window.__bip0||(window.__bip0=_timerEndBeep);window._timerEndBeep=()=>{window.__bip++;};
   if(gen){_restSec=sec;_restTotal=90;_restRunning=true;_restEndTime=Date.now()+sec*1000;_restStartInterval();updateRestBar();}else startExTimer(0,sec,'lav');},[sec,gen]);
 const st=()=>E(()=>[_restState(),_restSec,_restFinito,_activeExTimerKey,window.__bip,/Recupero finito/.test(document.getElementById('rest-bar').textContent)].join());
 for(const gen of [false,true]){const N=T+(gen?'recupero libero: ':'recupero dell\'esercizio: ');
  await rec(40,gen);await E(()=>restAdjust(-15));ok((await E(()=>_restSec))===25,N+'−15 con 40 secondi: 25');
  await rec(17,gen);await E(()=>restAdjust(-15));ok((await E(()=>_restSec+_restState()))==='2running',N+'−15 con 17 secondi: 2');
  for(const s of [15,7]){await rec(s,gen);await E(()=>restAdjust(-15));const x=await st();ok(x==='idle,0,true,,0,true',N+'−15 con '+s+' secondi: a zero, "Recupero finito", senza bip ('+x+')');}
  await rec(7,gen);await E(()=>restAdjust(15));ok((await E(()=>_restSec))===22,N+'+15 con 7 secondi: 22');
 }
 // in pausa e a schermo intero
 await rec(9,false);await E(()=>{restToggle();restAdjust(-15);});ok((await st())==='idle,0,true,,0,true',T+'−15 in pausa con 9 secondi: a zero');
 await rec(9,false);await E(()=>openTimerFullscreen('ex',0));await pg.click('.fs-adj');await W(200);
 ok((await st())==='idle,0,true,,0,true'&&await E(()=>!document.getElementById('rest-fs-overlay')),T+'−15 a schermo intero: a zero e si chiude');
 await E(()=>{window._timerEndBeep=window.__bip0;restSkip();});
 await E(()=>{_exTimers={};_activeExTimerKey=null;_restRunning=false;_restSec=90;updateRestBar();});
 const drag=await E(()=>{const ord=()=>_sess.esercizi.map(e=>e.nome).join(),c=i=>document.getElementById('sess-es-'+i).getBoundingClientRect(),p=ord(),out=[];
  const prova=(...tappe)=>{const k=document.getElementById('sess-es-0');_dragState={originalEi:0,currentEi:0,card:k,ghost:null,startX:0,startY:0};_startDrag(k,100,c(0).top+10);
   tappe.forEach(i=>_moveDrag(100,c(i).top+10));const bordo=[...document.querySelectorAll('[id^=sess-es-]')].filter(x=>x.style.outline).map(x=>x.id).join();_endDrag();_dragState=null;out.push(bordo+'|'+ord());};
  prova(1,0);prova(1);return {p,out};});
 ok(drag.out[0]==='|'+drag.p,T+'trascinato e riportato al suo posto: l\'ordine non cambia (prima si spostava)');
 ok(drag.out[1]==='sess-es-1|Croci,Panca,Dip',T+'trascinato sul secondo: va dove si vede il contorno ('+drag.out[1]+')');
 await E(()=>{const i=_sess.esercizi.findIndex(e=>e.nome==='Panca');_sess.data='2026-12-01';for(let k=0;k<3;k++){updSet(i,k,'peso','90');updSet(i,k,'rep','8');toggleSet(i,k);}});await W(300);
 await E(()=>endSession());await W(400);await E(()=>saveSession());await W(500);
 const sv=await E(()=>{const s=S.sessioni.find(x=>x.data==='2026-12-01');return {s:!!s,pr:S.pr.e1,k:s&&[...new Set(s.esercizi.flatMap(e=>Object.keys(e)))].filter(k=>/^(last|recordKg|canIncrease)/.test(k)),n:s&&JSON.stringify(s).length,serie:s&&s.esercizi.find(e=>e.nome==='Panca').serie.filter(x=>x.completata).length};});
 ok(sv.s&&sv.pr&&sv.pr.peso==90&&sv.pr.data==='2026-12-01',T+'record con la data dell\'allenamento, non di oggi');
 ok(sv.s&&!sv.k.length&&sv.serie===3,T+'Storico: niente copia dell\'allenamento precedente ('+sv.n+' caratteri)');
 await E(()=>{closeMo();go('storico');const s=S.sessioni.find(x=>x.data==='2026-12-01');openStoricoDetail(s.id);});await W(300);
 ok(await E(()=>/90/.test(document.getElementById('mo-storico-detail').textContent)),T+'e il dettaglio nello Storico si apre come prima');
 await E(()=>closeMo());

 // ── 9. ripristino con un allenamento interrotto non ancora ripreso ──
 await E(()=>{startSession('g1');});await W(400);
 await E(()=>{quickSaveSession();clearInterval(_autoSaveInterval);const r=localStorage.getItem('gymboard-active');_sess=null;document.getElementById('pg-session').classList.remove('on');localStorage.setItem('gymboard-active',r);openSettings('backup');});await W(300);
 const n0=await E(()=>S.sessioni.length);
 await E(()=>_bkRipristina({programmi:[{id:'p1',nome:'Altro',scheda:[]}],sessioni:[],peso:[],settings:{}}));await W(300);
 ok(await aperto('mo-choice')&&await E(()=>/interrotto/.test(document.getElementById('choice-msg').textContent))&&!await aperto('mo-confirm'),T+'backup con un allenamento interrotto: prima si riprende o si elimina');
 await E(()=>[...document.querySelectorAll('#choice-acts button')].find(b=>/Vai all/.test(b.textContent)).click());await W(500);
 ok(await E(()=>!!document.getElementById('rec-yes'))&&!await aperto('mo-settings')&&await E(()=>S.sessioni.length)===n0,T+'Vai all\'allenamento: Riprendi o Elimina, dati invariati');
 await E(()=>{document.getElementById('recovery-banner').remove();clearAutoSave();});

 // ── 10. backup preparato da altri: codice nei posti dove prima veniva eseguito ──
 const X=k=>`x"><img src=x onerror="window.__preso=(window.__preso||'')+'${k} '">`;
 const cattivo={schemaVersion:3,programmaAttivoId:X('att'),programmi:[{id:X('att'),nome:'P',scheda:[{id:X('g'),nome:'G',colore:'#f00',esercizi:[
   {id:X('e'),nome:'Panca',serie:3,rep:'8'},{id:'st',tipo:'stretching',nome:'S',voci:[{id:X('voce'),nome:'a',sec:30,lati:1}]},{id:'ci',tipo:'circuito',nome:'C',giri:2,esercizi:[{id:X('ci'),nome:'a',modo:'rip',rep:5,serie:1}]}]}]}],
  sessioni:[{id:X('s'),schedaId:X('g'),programmaId:X('att'),data:'2026-12-20',durata:50,esercizi:[{esercizioId:X('e'),nome:'Panca',serie:[{peso:50,rep:8,completata:true}]}]}],peso:[],
  settings:{livello:'avanzato',streakMinDays:X('obiettivo'),restTimer:X('rest'),altezza:'180'},pr:{[X('e')]:{peso:50,data:'2026-12-20'}},esDb:[],presaDb:[],
  profili:[{id:'p-altro',dati:{programmi:[{id:'q',nome:'Q',scheda:[{id:'gg',nome:'GG',esercizi:[{id:'st2',tipo:'stretching',voci:[{id:X('voce2'),nome:'b',sec:20}]}]}]}],sessioni:[],settings:{streakMinDays:X('ob2')}}}]};
 fs.writeFileSync(__dirname+'/out/v64-cattivo.json',JSON.stringify(cattivo));
 await E(()=>openSettings('backup'));await W(300);await pg.setInputFiles('#import-file-input',__dirname+'/out/v64-cattivo.json');await W(500);
 await E(()=>document.getElementById('confirm-ok').click());await W(700);
 const giro=async()=>{await E(()=>{closeMo();go('home');go('scheda');const g=getScheda()[0];const st=g.esercizi.find(isStretch),ci=g.esercizi.find(e=>e.tipo==='circuito');if(st)openStretch(g.id,st.id);closeMo();if(ci)openCircuito(g.id,ci.id);});await W(250);
  await E(()=>{closeMo();go('storico');go('progressi');document.querySelector('[data-ptab=frequenza]').click();});await W(250);
  await E(()=>{openSettings();});await W(150);await E(()=>closeMo());};
 await giro();
 const rip=await E(()=>({g:getScheda()[0],s:S.sessioni[0],a:S.programmaAttivoId,p:S.programmi[0],pr:Object.keys(S.pr),set:S.settings.streakMinDays,alt:S.settings.altezza,h:esHistory(getScheda()[0].esercizi[0].id,'Panca','').length}));
 ok(!await E(()=>window.__preso),T+'backup manomesso: nessun codice eseguito');
 ok(![rip.g.id,rip.s.id,rip.a,rip.pr[0],rip.g.esercizi[0].id].some(x=>/[<>"'= ]/.test(x)),T+'codici ripuliti ('+rip.g.id.slice(0,24)+'…)');
 ok(rip.a===rip.p.id&&rip.s.schedaId===rip.g.id&&rip.s.programmaId===rip.a&&rip.s.esercizi[0].esercizioId===rip.g.esercizi[0].id&&rip.pr[0]===rip.g.esercizi[0].id&&rip.h===1,T+'e i collegamenti restano giusti: giorno, esercizio, record e storico');
 ok(!(rip.set>7)&&typeof rip.set!=='string'&&rip.alt===180,T+'impostazioni: numeri veri ('+rip.set+', altezza '+rip.alt+')');
 await E(()=>_profUsa('p-altro'));await W(400);await giro();
 ok(await E(()=>_profAttivo()==='p-altro'&&!window.__preso),T+'anche negli altri profili del file');
 // dati gia' sul telefono (ripristinati con una versione di prima): nemmeno li' il codice parte
 await E(x=>{S.settings.streakMinDays=x;getScheda()[0].esercizi[0].voci[0].id=x;},X('gia'));await giro();
 ok(!await E(()=>window.__preso),T+'e nemmeno con dati rovinati gia\' presenti');
 ok(!errs.filter(e=>!/Content Security|ERR_FILE|Failed to load/.test(e)).length,T+'nessun errore'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 await ctx.close();}
 console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e);process.exit(2);});
