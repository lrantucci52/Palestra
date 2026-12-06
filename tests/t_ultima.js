// "Recupero anche dopo l'ultima serie": attivo = riparte da capo; spento = nessun timer (si ferma anche quello in corso)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 const ctx=await b.newContext({...devices['iPhone 15 Pro']});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 const reqs=[];await ctx.route('https://ntfy.sh/**',r=>{reqs.push(r.request().url());r.fulfill({status:200,body:'{}'});});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,ntfyTopic:'gymboard-provaxyz',notifMode:'ntfy'},scheda:[{id:'g1',nome:'Petto',esercizi:[
   {id:'e1',nome:'Panca',serie:3,rep:'8',recupero:120},{id:'e2',nome:'Croci',serie:2,rep:'12',recupero:60},{id:'e3',nome:'Dip',serie:2,rep:'10',dropset:true}]}],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 const fai=(ei,si)=>E(([ei,si])=>{updSet(ei,si,'peso','50');updSet(ei,si,'rep','8');toggleSet(ei,si);},[ei,si]);
 const tim=()=>E(()=>({run:Object.keys(_exTimers).filter(k=>_exTimers[k]&&_exTimers[k].running).map(Number),t:Object.fromEntries(Object.keys(_exTimers).map(k=>[k,[_exTimers[k].sec,_exTimers[k].total,_exTimers[k].running]])),bar:_restRunning,rs:_restSec,lbl:(document.querySelector('.rest-toggle-btn,.rest-go')||{}).textContent,fs:!!document.querySelector('.fs-ov'),pend:_ntfy.pending}));
 // ── attivo (predefinito) ──
 await E(()=>startSession('g1'));await W(300);
 await fai(0,0);await W(2200);
 let t=await tim();ok(t.run.join()==='0'&&t.t[0][0]<=119,'serie 1: parte il recupero di Panca (2:00) e scorre');
 await fai(0,1);await fai(0,2);await W(300);
 t=await tim();ok(t.run.join()==='0'&&t.t[0][0]>=119&&t.t[0][1]===120,'attivo, ultima serie: il recupero riparte da capo (2:00)');
 // un altro esercizio con timer in corso, poi finisco questo: riparte quello giusto
 await fai(1,0);await W(1500);
 t=await tim();ok(t.run.join()==='1','Croci serie 1: ora scorre il recupero di Croci, quello di Panca si ferma');
 await fai(1,1);await W(200);
 t=await tim();ok(t.run.join()==='1'&&t.t[1][0]>=59&&t.t[1][1]===60,'attivo, ultima serie di Croci: riparte da capo il suo (1:00)');
 await E(()=>{_fermaTimer();cancelSession&&0;_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();localStorage.removeItem('gymboard-active');});
 // ── spento ──
 await E(()=>{S.settings.autoTimerLastEx=false;save();startSession('g1');});await W(300);
 await fai(0,0);await W(1500);
 t=await tim();ok(t.run.join()==='0'&&t.bar,'spento, serie 1: il recupero parte come sempre');
 await fai(0,1);await W(1500);
 t=await tim();ok(t.run.join()==='0','spento, serie 2: recupero di nuovo');
 const pendPrima=(await tim()).pend;
 await fai(0,2);await W(400);
 t=await tim();ok(t.run.length===0&&!t.bar&&t.lbl==='Avvia'&&!t.fs,'spento, ultima serie: nessun timer, e quello che scorreva si e\' fermato (barra su "Avvia")');
 ok(pendPrima&&!t.pend,'spento: la notifica di fine recupero gia\' programmata viene annullata');
 ok(t.t[0][0]===t.t[0][1],'spento: il timer di Panca torna a riposo (niente "Vai" ne\' bip)');
 // ordine sparso: prima l'ultima per posizione, poi la prima
 await fai(1,1);await W(600);
 t=await tim();ok(t.run.join()==='1','spento, serie segnate in ordine sparso: la serie in fondo non finisce l\'esercizio, il recupero parte');
 await fai(1,0);await W(300);
 t=await tim();ok(t.run.length===0&&!t.bar,'...e la serie che finisce l\'esercizio (la prima) ferma tutto');
 // drop: si decide quando anche il drop e' fatto
 await E(()=>{const e=_sess.esercizi[2];e.serie[1].drops=[{peso:'',rep:'',completata:false}];renderSessionPage();});
 await fai(2,0);await W(500);
 await fai(2,1);await W(300);
 t=await tim();ok(t.run.join()==='2','ultima serie con un drop ancora da fare: il recupero della serie prima continua');
 await E(()=>{updDrop(2,1,0,'peso','30');updDrop(2,1,0,'rep','8');toggleDrop(2,1,0);});await W(300);
 t=await tim();ok(t.run.length===0&&!t.bar,'drop fatto (esercizio finito), recupero dopo l\'ultima serie spento: tutto fermo');
 ok(errs.length===0,'nessun errore JS '+errs.join(' | '));
 console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
