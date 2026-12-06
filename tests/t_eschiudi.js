// Allenamento: esercizi apribili/chiudibili con stato delle serie; interruttore nelle Impostazioni.
// Qui ogni esercizio si apre e chiude per conto suo ("Un esercizio aperto alla volta" spento: quello lo prova t_unoalla)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],viewport:{width:393,height:1000},colorScheme:theme});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,esUnoAllaVolta:false},scheda:[
  {id:'g1',nome:'Petto',colore:'#FF9F0A',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8',recupero:60},{id:'e2',nome:'Croci',serie:3,rep:'12'},{id:'e3',nome:'Dip',serie:2,rep:'10'}]}],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 await E(()=>startSession('g1'));await W(400);
 // qui si parte con tutti gli esercizi aperti (l'apertura iniziale, solo il primo, la prova t_apertura)
 await E(()=>{_sess.esercizi.forEach(e=>{e.chiuso=false;});renderSessionPage();});await W(200);
 const card=i=>E(i=>{const c=document.getElementById('sess-es-'+i);const vis=s=>{const e=c.querySelector(s);return !!e&&getComputedStyle(e).display!=='none';};
   return {chiuso:c.classList.contains('chiuso'),serie:vis('.set-hdr'),piede:vis('.ex-piede'),note:vis('.ex-notes'),prog:vis('.ex-prog'),st:(c.querySelector('.ex-st')||{}).textContent||'',stc:(c.querySelector('.ex-st')||{className:''}).className,aria:(c.querySelector('.ex-tg')||{getAttribute:()=>null}).getAttribute('aria-expanded'),chev:!!c.querySelector('.ex-chev')};},i);
 let c=await card(0);ok(!c.chiuso&&c.serie&&c.chev&&c.aria==='true','all\'inizio: esercizi aperti, con la freccina sul nome');
 // 1. tocco sul nome: chiuso, "Da fare"
 await pg.tap('#sess-es-0 .ex-tg');await W(300);
 c=await card(0);ok(c.chiuso&&!c.serie&&!c.piede&&!c.note&&c.prog&&c.st==='Da fare'&&/todo/.test(c.stc)&&c.aria==='false','chiuso: restano nome, "Da fare" e barra di avanzamento; serie, "Aggiungi serie" e nota nascoste');
 // 2. serie fatte da chiuso (es. da schermo intero): lo stato si aggiorna
 await E(()=>{updSet(0,0,'peso','60');updSet(0,0,'rep','8');toggleSet(0,0);restSkip();});await W(300);
 c=await card(0);ok(c.chiuso&&c.st==='1 di 3 serie fatte'&&/part/.test(c.stc),'serie fatta: "1 di 3 serie fatte" in arancione, resta chiuso');
 await E(()=>{[1,2].forEach(i=>{updSet(0,i,'peso','60');updSet(0,i,'rep','8');toggleSet(0,i);});restSkip();closeTimerFullscreen&&closeTimerFullscreen();});await W(300);
 c=await card(0);ok(c.chiuso&&/Completato/.test(c.st)&&/ok/.test(c.stc),'tutte le serie: "Completato" in verde');
 ok(await E(()=>!document.querySelector('#sess-es-0 .ex-title .ok')),'chiuso e completato: una sola spunta (nello stato), non doppia');
 // 3. riapre
 await pg.tap('#sess-es-0 .ex-tg');await W(300);
 c=await card(0);ok(!c.chiuso&&c.serie&&c.piede&&c.aria==='true','secondo tocco: di nuovo aperto con le serie e "Aggiungi serie"');
 ok(await E(()=>!!document.querySelector('#sess-es-0 .ex-title .ok')),'aperto e completato: spunta verde accanto al nome come prima');
 // 4. tastiera
 await pg.focus('#sess-es-1 .ex-tg');await pg.keyboard.press('Enter');await W(250);
 ok((await card(1)).chiuso,'Invio sul nome: chiude (accessibile)');
 // 5. ripresa dopo chiusura dell'app: resta chiuso
 await E(()=>quickSaveSession());
 // app chiusa e riaperta: allenamento tolto dalla memoria, poi lo stesso controllo dell'avvio (rilegge la memoria salvata)
 await E(()=>{_sess=null;document.getElementById('pg-session').classList.remove('on');document.getElementById('session-content').innerHTML='';_checkRecovery();});await W(400);
 await pg.click('#rec-yes');await W(400);
 ok((await card(1)).chiuso&&!(await card(0)).chiuso,'app riaperta e allenamento ripreso: ogni esercizio aperto o chiuso come prima');
 // 6. tenere premuto il nome per spostare l'esercizio non lo apre/chiude
 const cdp=await ctx.newCDPSession(pg);const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const r=await E(()=>{const t=document.querySelector('#sess-es-2 .ex-title').getBoundingClientRect();return {x:t.left+40,y:t.top+t.height/2};});
 const before=await card(2);
 await touch('touchStart',r.x,r.y);await W(550);for(let i=1;i<=6;i++){await touch('touchMove',r.x,r.y-i*40);await W(30);}await touch('touchEnd');await W(200);
 await pg.mouse.click(r.x,r.y-240).catch(()=>{});await W(300);
 const nomi=await E(()=>_sess.esercizi.map(e=>e.nome).join(','));
 ok(nomi!=='Panca,Croci,Dip','tenendo premuto il nome l\'esercizio si sposta ('+nomi+')');
 const dip=await E(()=>_sess.esercizi.findIndex(e=>e.nome==='Dip'));
 ok((await card(dip)).chiuso===before.chiuso,'dopo lo spostamento l\'esercizio non si e\' aperto/chiuso da solo');
 await W(800);
 // 7. impostazione spenta: tutti aperti, niente freccina, il tocco sul nome non chiude
 await E(()=>{minimizeSession();openSettings('allenamento');});await W(300);
 ok(await E(()=>document.getElementById('set-es-chiudibili').checked===true),'Impostazioni › Allenamento: "Esercizi da aprire e chiudere" attivo di base');
 await E(()=>{document.getElementById('set-es-chiudibili').checked=false;saveSettings();restoreSession();});await W(400);
 ok(await E(()=>!document.querySelector('#pg-session .ex-card.chiuso')&&!document.querySelector('#pg-session .ex-chev')&&!document.querySelector('#pg-session .ex-tg')),'spento: tutti gli esercizi aperti, nessuna freccina');
 await pg.tap('#sess-es-0 .ex-title');await W(300);
 ok(!(await card(0)).chiuso,'spento: il tocco sul nome non chiude');
 await E(()=>{S.settings.esChiudibili=true;save();renderSessionPage();});await W(300);
 const ci=await E(()=>_sess.esercizi.findIndex(e=>e.nome==='Croci'));
 ok((await card(ci)).chiuso,'riacceso: torna com\'era (Croci chiuso)');
 // 8. allenamento salvato: nello storico nessuna traccia di aperto/chiuso
 await E(()=>{endSession();});await W(500);await E(()=>saveSession());await W(500);
 ok(await E(()=>S.sessioni.length===1&&S.sessioni[0].esercizi.every(e=>!('chiuso' in e))),'storico: salvato senza lo stato aperto/chiuso');
 ok(errs.length===0,'nessun errore JS ('+theme+') '+errs.join(' | '));
 await ctx.close();}
console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
