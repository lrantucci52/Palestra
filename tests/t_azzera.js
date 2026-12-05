// "Cancella tutti i dati" (Impostazioni › Backup): avviso con invito al backup, pulsante rosso attivo solo dopo 5 s,
// dopo: GymBoard come alla prima apertura (benvenuto), restano solo iscrizione alle notifiche e chiave del backup.
// "Hai gia' un backup? Ripristinalo" nel benvenuto riporta tutto (record ed elenco compresi).
// E poi: record corretti togliendo un allenamento (e con Annulla), programma eliminato con Annulla, bozza vecchia
// di un allenamento sempre recuperabile (Elimina chiede conferma), ripristino con memoria piena o file danneggiato.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const API='https://gymboard-push.lrantucci52.workers.dev';
const SUB={endpoint:'https://web.push.apple.com/prova',keys:{p256dh:'B'.repeat(87),auth:'A'.repeat(22)}};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:theme,timezoneId:'Europe/Rome'});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
const reqs=[];
await ctx.route(API+'/**',r=>{const q=r.request();reqs.push({path:new URL(q.url()).pathname,body:JSON.parse(q.postData()||'{}')});
  r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}',headers:{'access-control-allow-origin':'*'}});});
// aperta dall'icona della Home (niente pagina "Installa"); dati di partenza solo se non ce ne sono
await ctx.addInitScript(sub=>{Object.defineProperty(navigator,'standalone',{get:()=>true});
  if(localStorage.getItem('gymboard-v1')||sessionStorage.getItem('az-fatto'))return;sessionStorage.setItem('az-fatto','1');
  const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
  const g=(id,nome,es)=>({id,nome,colore:'#f97316',esercizi:es});
  localStorage.setItem('gymboard-v1',JSON.stringify({
    programmi:[{id:'p1',nome:'Base',scheda:[g('g1','Petto',[{id:'e1',nome:'Panca',serie:3,rep:'8'},{id:'e2',nome:'Croci',serie:3,rep:'12',presa:'Presa larga'}])]},
      {id:'p2',nome:'Forza',scheda:[g('g2','Gambe',[{id:'e3',nome:'Squat',serie:5,rep:'5'}]),g('g3','Schiena',[{id:'e4',nome:'Stacco',serie:3,rep:'5'}])]}],
    programmaAttivoId:'p1',
    sessioni:[{id:'s1',schedaId:'g1',data:d(10),durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',serie:[{peso:100,rep:'8',completata:true},{peso:60,rep:'10',completata:true,warmup:true}]}]},
      {id:'s2',schedaId:'g1',data:d(3),durata:45,esercizi:[{esercizioId:'e1',nome:'Panca',serie:[{peso:140,rep:'8',completata:true},{peso:150,rep:'8',completata:false}]}]}],
    pr:{e1:{peso:140,data:d(3)}},peso:[{data:d(2),kg:78.4}],esDb:['Panca','Croci','Squat','Stacco'],presaDb:['Presa larga'],esDbHidden:['curl'],
    settings:{nome:'Prova',restTimer:120,notifMode:'gymboard',streakMinDays:4,backupNotifica:true}}));
  localStorage.setItem('gymboard-push',JSON.stringify(sub));localStorage.setItem('gymboard-theme','light');
  localStorage.setItem('gymboard-backup',JSON.stringify({ultimo:Date.now()-86400000,imp:'x',ck:'QUFBQQ',cs:'c2FsZQ',cg:600000,push:Date.now()+86400000,pushEp:sub.endpoint}));
},SUB);
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(APP);await pg.waitForTimeout(1500);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),T=theme+': ';
const conferma=()=>E(()=>({open:document.getElementById('mo-confirm').classList.contains('open'),t:document.getElementById('confirm-title').textContent,
  m:document.getElementById('confirm-msg').textContent,ok:document.getElementById('confirm-ok').textContent,rosso:document.getElementById('confirm-ok').classList.contains('destructive')}));
const scelta=()=>E(()=>({open:document.getElementById('mo-choice').classList.contains('open'),t:document.getElementById('choice-title').textContent,
  m:document.getElementById('choice-msg').textContent,b:[...document.querySelectorAll('#choice-acts button')].map(x=>({t:x.textContent,dis:x.disabled,cls:x.className}))}));
ok(await E(()=>S.sessioni.length===2&&S.pr.e1.peso===140&&!document.body.classList.contains('bv-on')),T+'dati di partenza caricati, niente benvenuto');

// 1. record: togliendo l'allenamento con il peso piu' alto il record torna a quello vero; Annulla lo rimette
await E(()=>delSessione('s2'));await W(300);
let c=await conferma();
ok(c.open&&c.t==='Eliminare l’allenamento?'&&/sparisce dallo Storico/.test(c.m)&&c.ok==='Elimina'&&c.rosso,T+'togliere un allenamento: avviso chiaro, "Elimina" in rosso');
await pg.click('#confirm-ok');await W(300);
ok(await E(()=>S.sessioni.length===1&&S.pr.e1&&S.pr.e1.peso===100),T+'record ricalcolato: 140 kg (solo in quell\'allenamento) -> 100 kg (riscaldamento e serie non fatte non contano)');
ok(await E(()=>JSON.parse(localStorage.getItem('gymboard-v1')).pr.e1.peso===100),T+'record corretto anche nei dati salvati');
await E(()=>doUndo());await W(300);
ok(await E(()=>S.sessioni.length===2&&S.pr.e1.peso===140),T+'Annulla: allenamento e record tornano com\'erano');
await E(()=>{S.sessioni=S.sessioni.filter(s=>s.id!=='s1');S.pr.e1={peso:140,data:S.sessioni[0].data};save();});
await E(()=>delSessione('s2'));await W(200);await pg.click('#confirm-ok');await W(300);
ok(await E(()=>S.sessioni.length===0&&!S.pr.e1),T+'tolto l\'unico allenamento con quell\'esercizio: il record sparisce');
await E(()=>doUndo());await W(300);
ok(await E(()=>S.sessioni.length===1&&S.pr.e1.peso===140),T+'Annulla: torna anche il record');

// 2. programma eliminato: avviso con il nome e i giorni, poi si puo' annullare
await E(()=>{document.getElementById('new-prog-id').value='p2';delProgramma();});await W(300);
c=await conferma();
ok(c.open&&c.t==='Eliminare “Forza”?'&&/I suoi 2 giorni spariscono/.test(c.m)&&/restano nello Storico/.test(c.m),T+'eliminare un programma: nome, numero di giorni, lo Storico resta');
await pg.click('#confirm-ok');await W(300);
ok(await E(()=>S.programmi.length===1&&S.programmaAttivoId==='p1'&&document.getElementById('undo-bar').style.display!=='none'),T+'programma tolto, compare "Annulla"');
await E(()=>doUndo());await W(300);
ok(await E(()=>S.programmi.map(p=>p.id).join()==='p1,p2'&&S.programmi[1].scheda.length===2),T+'Annulla: il programma torna al suo posto con i suoi giorni');

// 3. bozza di un allenamento di ieri (piu' di 3 ore fa): si offre sempre, Elimina chiede conferma
await E(()=>{startSession('g1');});await W(500);
await E(()=>{_sessSec=1800;quickSaveSession();clearAutoSave&&0;});
await E(()=>{const r=JSON.parse(localStorage.getItem('gymboard-active'));r.savedAt=Date.now()-20*3600000;r.sess.data=(d=>{d.setDate(d.getDate()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})(new Date());
  localStorage.setItem('gymboard-active',JSON.stringify(r));clearInterval(_autoSaveInterval);_stopSessionTicker();_sess=null;
  document.getElementById('pg-session').classList.remove('on');document.getElementById('session-content').innerHTML='';_checkRecovery();});await W(300);
let rb=await E(()=>{const d=document.getElementById('recovery-banner');return d&&{t:d.querySelector('.rec-t').textContent,s:d.querySelector('.rec-s').textContent,vis:d.offsetParent!==null||getComputedStyle(d).display!=='none'};});
ok(rb&&rb.t==='Allenamento non salvato'&&/^Petto di ieri\. Riprendilo per finirlo e salvarlo, oppure eliminalo\.$/.test(rb.s),T+'bozza di ieri: "Allenamento non salvato", "Petto di ieri" ('+(rb&&rb.s)+')');
await pg.click('#rec-no');await W(300);
c=await conferma();
ok(c.open&&c.t==='Eliminare l’allenamento?'&&c.ok==='Elimina'&&await E(()=>document.getElementById('recovery-banner').style.display==='none'),T+'Elimina: prima chiede conferma');
await pg.click('#confirm-cancel');await W(500);
ok(await E(()=>document.getElementById('recovery-banner').style.display===''&&!!localStorage.getItem('gymboard-active')),T+'Annulla: l\'avviso torna, la bozza resta');
await pg.click('#rec-yes');await W(500);
ok(await E(()=>!!_sess&&document.getElementById('pg-session').classList.contains('on')&&Math.abs(_sessSec-1800)<5),T+'Riprendi: allenamento riaperto con la durata salvata (30 min), non con le ore passate');
await E(()=>cancelSession());await W(300);
c=await conferma();
ok(c.open&&c.t==='Uscire senza salvare?'&&c.ok==='Esci'&&c.rosso,T+'uscire senza salvare: "Esci" in rosso');
await pg.click('#confirm-ok');await W(300);
ok(await E(()=>!_sess&&!localStorage.getItem('gymboard-active')),T+'uscito: niente allenamento, niente bozza');
// bozza recente: "interrotto", Elimina + conferma la cancella
await E(()=>{startSession('g1');});await W(400);
await E(()=>{quickSaveSession();const r=JSON.parse(localStorage.getItem('gymboard-active'));r.savedAt=Date.now()-10*60000;localStorage.setItem('gymboard-active',JSON.stringify(r));
  clearInterval(_autoSaveInterval);_stopSessionTicker();_sess=null;document.getElementById('pg-session').classList.remove('on');_checkRecovery();});await W(300);
rb=await E(()=>{const d=document.getElementById('recovery-banner');return d&&{t:d.querySelector('.rec-t').textContent,s:d.querySelector('.rec-s').textContent};});
ok(rb&&rb.t==='Allenamento interrotto'&&/salvato 10 minuti fa/.test(rb.s),T+'bozza di 10 minuti fa: "Allenamento interrotto, salvato 10 minuti fa"');
await pg.click('#rec-no');await W(250);await pg.click('#confirm-ok');await W(500);
ok(await E(()=>!document.getElementById('recovery-banner')&&!localStorage.getItem('gymboard-active')),T+'Elimina confermato: bozza cancellata, avviso sparito');

// 4. ripristino: memoria piena = nulla cambia e lo dice; file danneggiato = nulla cambia
const bk=await E(()=>JSON.stringify(S));
const bkFile=__dirname+'/out/az-backup.json';fs.writeFileSync(bkFile,bk);
const piu=JSON.parse(bk);piu.sessioni.push({id:'s9',schedaId:'g1',data:'2026-01-05',durata:30,esercizi:[]});
fs.writeFileSync(__dirname+'/out/az-piu.json',JSON.stringify(piu));
await E(()=>{window._ss=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='gymboard-v1')throw new DOMException('piena','QuotaExceededError');return window._ss.call(this,k,v);};});
await pg.setInputFiles('#import-file-input',__dirname+'/out/az-piu.json');await W(500);
c=await conferma();
ok(c.open&&c.t==='Ripristinare il backup?'&&/^Contiene 3 giorni e 2 allenamenti, che sostituiscono/.test(c.m)&&c.ok==='Ripristina'&&c.rosso,T+'ripristino: conta giusta, pulsante "Ripristina" in rosso ('+c.m.slice(0,60)+')');
await pg.click('#confirm-ok');await W(500);
let sc=await scelta();
ok(sc.open&&sc.t==='Backup non ripristinato'&&/memoria del telefono è piena/.test(sc.m),T+'memoria piena: "Backup non ripristinato", detto chiaramente');
ok(await E(()=>S.sessioni.length===1&&JSON.parse(localStorage.getItem('gymboard-v1')).sessioni.length===1),T+'memoria piena: dati in uso e salvati restano com\'erano');
await E(()=>{Storage.prototype.setItem=window._ss;});await pg.click('#choice-acts button');await W(300);
for(const [nome,dati] of [['nessun programma valido',{programmi:[null,5],sessioni:[]}],['programmi non validi',{programmi:['x'],scheda:[]}]]){
  fs.writeFileSync(__dirname+'/out/az-rotto.json',JSON.stringify(dati));
  await pg.setInputFiles('#import-file-input',__dirname+'/out/az-rotto.json');await W(500);
  ok(await E(()=>!document.getElementById('mo-confirm').classList.contains('open')&&/danneggiato/.test(document.getElementById('notif').textContent)&&S.sessioni.length===1),T+'file danneggiato ('+nome+'): avviso, nessuna domanda, nulla cambia');
  await W(2600);
}
// file con parti rovinate: si ripristina solo cio' che e' valido (e la conta lo dice)
fs.writeFileSync(__dirname+'/out/az-meta.json',JSON.stringify({programmi:[{id:'px',nome:'X',scheda:[{nome:'G',esercizi:[null,{id:'q',nome:'Q',serie:3,rep:'8'}]},'x']}],
  sessioni:[{data:'non una data'},null,{id:'k',schedaId:'zz',data:'2026-01-02',esercizi:[{nome:'Q',serie:null},7]}],peso:[{data:'2026-01-02',kg:80},{data:'ieri',kg:3},null]}));
await pg.setInputFiles('#import-file-input',__dirname+'/out/az-meta.json');await W(500);
c=await conferma();
ok(c.open&&/^Contiene 1 giorno e 1 allenamento,/.test(c.m)&&/Restano come sono le impostazioni\./.test(c.m),T+'file in parte rovinato: conta solo cio\' che e\' valido ('+c.m.slice(0,40)+')');
await pg.click('#confirm-ok');await W(600);
ok(await E(()=>S.programmi.length===1&&S.scheda.length===1&&!!S.scheda[0].id&&S.scheda[0].esercizi.length===1&&S.sessioni.length===1&&Array.isArray(S.sessioni[0].esercizi[0].serie)&&S.sessioni[0].esercizi.length===1&&S.peso.length===1&&S.settings.nome==='Prova'),T+'ripristinato solo il valido (giorno con codice, serie vuote, pesata valida), impostazioni tenute');
for(const p of ['home','scheda','storico','progressi'])await E(p=>go(p),p);await W(300);
ok(errs.length===0,T+'nessun errore aprendo le pagine dopo il ripristino ('+errs.join(' | ')+')');
// si rimette il backup completo
await pg.setInputFiles('#import-file-input',bkFile);await W(500);await pg.click('#confirm-ok');await W(600);
ok(await E(()=>S.sessioni.length===1&&S.programmi.length===2&&S.pr.e1.peso===140),T+'backup completo ripristinato');
await E(()=>go('home'));await W(300);

// 5. Cancella tutti i dati
await E(()=>openSettings('backup'));await W(400);
const btn=await E(()=>{const x=document.querySelector('#set-p-backup [data-a="azzera"]');return x&&{t:x.textContent,vis:x.offsetParent!==null,cls:x.className,
  h:(x.nextElementSibling||{}).textContent,col:getComputedStyle(x).color};});
ok(btn&&btn.vis&&btn.t==='Cancella tutti i dati'&&/prima apertura/.test(btn.h||'')&&/backup/.test(btn.h||''),T+'Backup: in fondo "Cancella tutti i dati" con la spiegazione');
await pg.click('#set-p-backup [data-a="azzera"]');await W(300);
sc=await scelta();const rosso=x=>x.b.find(y=>/destructive/.test(y.cls));
ok(sc.open&&sc.t==='Cancellare tutti i dati?'&&/Il tuo ultimo backup \(\d+ \w+ \d{4}\) contiene tutti i dati/.test(sc.m)&&sc.b.map(x=>x.t.replace(/ \(\d\)$/,'')).join('|')==='Salva prima un backup|Cancella tutti i dati|Annulla',T+'avviso: backup gia\' aggiornato (lo dice con la data) e tre scelte ('+sc.m.slice(90)+')');
ok(rosso(sc)&&rosso(sc).dis&&rosso(sc).t==='Cancella tutti i dati (5)',T+'pulsante rosso spento, conto alla rovescia (5)');
await W(2100);sc=await scelta();
ok(rosso(sc).dis&&/\((3|2)\)$/.test(rosso(sc).t),T+'dopo 2 s ancora spento ('+rosso(sc).t+')');
await E(()=>{[...document.querySelectorAll('#choice-acts button')].find(x=>/destructive/.test(x.className)).click();});await W(200);
ok(await E(()=>!!localStorage.getItem('gymboard-v1')&&document.getElementById('mo-choice').classList.contains('open')),T+'toccato prima del tempo: non succede nulla');
await W(3300);sc=await scelta();
ok(!rosso(sc).dis&&rosso(sc).t==='Cancella tutti i dati',T+'dopo 5 s si puo\' toccare');
await pg.screenshot({path:__dirname+'/out/azzera-'+theme+'.png'});
await pg.click('#choice-acts .cancel');await W(400);
ok(await E(()=>document.getElementById('mo-settings').classList.contains('open')&&S.sessioni.length===1&&!!localStorage.getItem('gymboard-v1')),T+'Annulla: si torna alle Impostazioni, dati intatti');
// dati nuovi dopo l'ultimo backup: l'avviso invita a salvarne uno
await E(()=>{S.peso.push({data:today(),kg:79});save();_bkAggiorna();});
await pg.click('#set-p-backup [data-a="azzera"]');await W(300);
sc=await scelta();
ok(/Prima salva un backup: ripristinandolo torna tutto com’era\.$/.test(sc.m),T+'dati nuovi: "Prima salva un backup" ('+sc.m.slice(90)+')');
await W(5100);
reqs.length=0;
const nav=pg.waitForEvent('load');
await E(()=>{[...document.querySelectorAll('#choice-acts button')].find(x=>/destructive/.test(x.className)).click();});
const dopo=await E(()=>({v1:localStorage.getItem('gymboard-v1'),act:localStorage.getItem('gymboard-active'),th:localStorage.getItem('gymboard-theme'),
  push:localStorage.getItem('gymboard-push'),bk:JSON.parse(localStorage.getItem('gymboard-backup')||'null'),az:_azzerato,sv:save()}));
ok(dopo.v1===null&&dopo.act===null&&dopo.th===null,T+'cancellati dati, bozza e tema');
ok(!!dopo.push&&dopo.bk&&Object.keys(dopo.bk).sort().join()==='cg,ck,cs',T+'restano solo l\'iscrizione alle notifiche e la chiave della password del backup');
ok(dopo.az===true&&dopo.sv===false,T+'in attesa di ricaricare: nessun salvataggio rimette i dati');
await W(150);
ok(reqs.some(r=>r.path==='/cancel'&&r.body.slot==='backup'),T+'promemoria del backup annullato sul server');
await nav;await W(1500);
ok(await E(()=>document.body.classList.contains('bv-on')&&S.settings.benvenuto===true&&S.sessioni.length===0&&getScheda().length===0&&!S.pr.e1),T+'ricaricato: benvenuto, nessun dato, come alla prima apertura');
const rip=await E(()=>{const x=document.querySelector('#benvenuto .bv-rip');return x&&x.offsetParent!==null&&x.textContent;});
ok(rip==='Hai già un backup? Ripristinalo',T+'benvenuto: "Hai già un backup? Ripristinalo"');
await pg.screenshot({path:__dirname+'/out/azzera-benvenuto-'+theme+'.png'});
// ripristino dal benvenuto: l'avviso sta sopra il benvenuto, poi il benvenuto si chiude
const fc=pg.waitForEvent('filechooser');await pg.click('#benvenuto .bv-rip');const ch=await fc;await ch.setFiles(bkFile);await W(500);
ok(await E(()=>{const r=document.getElementById('confirm-ok').getBoundingClientRect();const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return el&&el.id==='confirm-ok';}),T+'l\'avviso del ripristino si vede sopra il benvenuto');
await pg.click('#confirm-ok');await W(800);
ok(await E(()=>!document.body.classList.contains('bv-on')&&S.sessioni.length===1&&S.programmi.length===2&&S.pr.e1.peso===140&&S.esDbHidden.indexOf('curl')>=0&&S.settings.nome==='Prova'&&S.settings.streakMinDays===4&&!('benvenuto' in S.settings)),T+'ripristinato: benvenuto chiuso, tutto com\'era (record, elenchi, impostazioni)');
await E(()=>{S=null;load();bvMostra();});await W(300);
ok(await E(()=>!document.body.classList.contains('bv-on')&&S.sessioni.length===1),T+'riaprendo GymBoard: niente benvenuto, dati presenti');
ok(errs.length===0,T+'nessun errore ('+errs.join(' | ')+')');
await ctx.close();}
// 6. righe di numeri: ogni numero su una riga sola (anche 117,5 kg a 320 px)
for(const w of [320,390]){
  const ctx=await b.newContext({viewport:{width:w,height:740}});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  await ctx.addInitScript(()=>{if(localStorage.getItem('gymboard-v1'))return;const ses=[];
    [60,80,117.5].forEach((p,i)=>ses.push({id:'s'+i,data:'2026-11-0'+(i+1),schedaId:'g1',durata:60,esercizi:[{esercizioId:'e1',nome:'Panca',serie:[{peso:p,rep:'10',completata:true}]}]}));
    localStorage.setItem('gymboard-v1',JSON.stringify({scheda:[{id:'g1',nome:'Petto',colore:'#f97316',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'10'}]}],sessioni:ses,
      peso:[{data:'2026-11-01',kg:118.45},{data:'2026-11-08',kg:104.95}],settings:{altezza:180,pesoObiettivo:90}}));});
  const pg=await ctx.newPage();await pg.goto(APP);await pg.waitForTimeout(800);
  const righe=async dove=>pg.evaluate(()=>[...document.querySelectorAll('.stats,.sum-stats')].filter(r=>r.offsetWidth).map(r=>[...r.querySelectorAll('.stat-v')].map(v=>{
    const lh=parseFloat(getComputedStyle(v).lineHeight)||parseFloat(getComputedStyle(v).fontSize)*1.1;
    return {t:v.textContent,una:v.getBoundingClientRect().height<lh*1.5,dentro:v.scrollWidth<=v.clientWidth+1,f:parseFloat(getComputedStyle(v).fontSize)};})));
  for(const [nome,fn] of [['Progressi',()=>go('progressi')],['Peso corporeo',()=>go('peso')],['Storico',()=>{go('storico');openStoricoDetail('s2');}]]){
    await pg.evaluate(fn);await pg.waitForTimeout(500);
    const r=(await righe()).flat();
    ok(r.length>0&&r.every(v=>v.una&&v.dentro&&v.f>=17),w+' px, '+nome+': numeri su una riga e dentro la colonna ('+r.map(v=>v.t+' '+v.f+'px').join(', ')+')');
  }
  await ctx.close();
}
await b.close();
console.log(out.join('\n'));console.log('RISULTATO: '+pass+' superati, '+fail+' falliti');
})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO: '+e.message);process.exit(1);});
