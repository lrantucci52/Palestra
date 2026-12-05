// Correzioni della v39 (verifica di un controllo esterno): backup e password con memoria piena, file preparato con
// un'altra password, "Cancella tutti i dati" che dice il vero, copia dei dati illeggibili, ripristino con date
// impossibili e file cifrati rovinati, bozza non sovrascritta ne' salvata due volte (con nota e recupero), tempo della
// barra con recupero libero in corso, due allenamenti nello stesso giorno, filtro dello Storico, obiettivo in Scheda,
// volume dei drop, massimale con 1 ripetizione, pesi negativi, solo riscaldamento, CSV, pulsante rosso in Backup.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
const SER=(kg,rep)=>({peso:kg,rep:String(rep),completata:true});
const BASE={settings:{restTimer:90,esChiudibili:false},programmaAttivoId:'p1',
  programmi:[{id:'p1',nome:'Uno',scheda:[{id:'g1',nome:'Giorno A',colore:'#f97316',esercizi:[
      {id:'pp',nome:'Panca Piana',serie:3,rep:'8',obiettivo:80},{id:'cu',nome:'Curl',serie:3,rep:'12'}]},
      {id:'g2',nome:'Giorno B',colore:'#0a84ff',esercizi:[{id:'pp2',nome:'Panca Piana',presa:'Presa stretta',serie:3,rep:'8'}]}]}],
  sessioni:[{id:'s1',schedaId:'g1',data:d(1),durata:40,esercizi:[{esercizioId:'pp',nome:'Panca Piana',serie:[SER(60,8)]}]},
    {id:'s2',schedaId:'g1',data:d(1),durata:30,esercizi:[{esercizioId:'pp',nome:'Panca Piana',serie:[SER(80,8)]}]},
    {id:'s3',schedaId:'g2',data:d(0),durata:30,esercizi:[{esercizioId:'pp2',nome:'Panca Piana',presa:'Presa stretta',serie:[SER(100,5)]}]},
    {id:'s4',schedaId:'g1',data:d(9),durata:30,esercizi:[{esercizioId:'vecchio',nome:'Croci',serie:[SER(20,12)]}]}],peso:[]};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
await ctx.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{get:()=>true});});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(base=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(base));},BASE);
await pg.goto(APP);await pg.waitForTimeout(600);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
const reset=()=>E(base=>{closeMo();_sess=null;document.getElementById('pg-session').classList.remove('on');localStorage.removeItem('gymboard-active');
  localStorage.removeItem('gymboard-backup');var rb=document.getElementById('recovery-banner');if(rb)rb.remove();
  localStorage.setItem('gymboard-v1',JSON.stringify(base));S=null;load();renderAll();},BASE);
const aperto=id=>E(id=>document.getElementById(id).classList.contains('open'),id);
const scelta=lbl=>E(l=>{const bt=[...document.querySelectorAll('#choice-acts button')].find(x=>x.textContent===l);if(bt)bt.click();return !!bt;},lbl);
// memoria piena per una chiave (setItem lancia l'errore vero del browser)
const blocca=k=>E(k=>{window._siOrig=window._siOrig||Storage.prototype.setItem;Storage.prototype.setItem=function(a,v){if(a===k){var e=new Error('piena');e.name='QuotaExceededError';throw e;}return window._siOrig.call(this,a,v);};},k);
const sblocca=()=>E(()=>{if(window._siOrig)Storage.prototype.setItem=window._siOrig;});

// ── Pulsante "Cancella tutti i dati": non copre il testo sotto (390 e 320 px)
for(const w of [390,320]){
  await pg.setViewportSize({width:w,height:700});
  await E(()=>{openSettings('backup');});await W(500);
  const r=await E(()=>{var bt=document.querySelector('[data-a="azzera"]'),h=bt.nextElementSibling;return [bt.getBoundingClientRect().bottom,h.getBoundingClientRect().top];});
  ok(r[1]>=r[0]+4,w+' px: testo sotto "Cancella tutti i dati" non coperto ('+r.map(Math.round)+')');
  await E(()=>closeMo());await W(300);
}
await pg.setViewportSize({width:390,height:844});

// ── Password del backup con memoria piena: non si dice "salvata", nessuna password attiva
await reset();
await E(()=>{_bkPwApri('nuova');document.getElementById('bkpw-1').value='segreta1';document.getElementById('bkpw-2').value='segreta1';});
await blocca('gymboard-backup');await E(()=>_bkPwOk());await W(1500);await sblocca();
ok(await E(()=>!_bkHaPw()&&/non salvata/.test(document.getElementById('bkpw-err').textContent)&&document.getElementById('mo-bkpw').classList.contains('open')),
  'password con memoria piena: avviso, foglio aperto, nessuna password');
await E(()=>_bkPwOk());await W(1500);
ok(await E(()=>_bkHaPw()&&!document.getElementById('mo-bkpw').classList.contains('open')),'riprovando con memoria libera: password salvata');
// file preparato con una password, poi cambiata (es. da un'altra finestra): non vale piu'
await E(()=>_bkPrepara());await W(800);
ok(await E(()=>!!_bkFileValido()),'file del backup preparato e valido');
await E(()=>{var b=_bkLeggi();b.ck=_b64(crypto.getRandomValues(new Uint8Array(32)));localStorage.setItem('gymboard-backup',JSON.stringify(b));});
ok(await E(()=>!_bkFileValido()),'password cambiata altrove: il file preparato non si usa');
// "Togli la password" con memoria piena: resta
await blocca('gymboard-backup');
await E(()=>{_bkPwApri('nuova');_bkPwTogli();});await W(300);await scelta('Togli la password');await W(300);await sblocca();
ok(await E(()=>_bkHaPw()),'togli password con memoria piena: la password resta');
await E(()=>closeMo());

// ── Cancella tutti i dati: "contiene tutti i dati" solo se il backup e' davvero uguale (anche scheda e impostazioni)
await reset();
await E(()=>{S.sessioni=[];S.peso=[];save();_bkFatto();});
await E(()=>azzeraChiedi());await W(300);
ok(/contiene tutti i dati/.test(await E(()=>document.getElementById('choice-msg').textContent)),'subito dopo un backup: "contiene tutti i dati"');
await E(()=>{closeMo();getScheda()[0].nome='Rinominato';save();azzeraChiedi();});await W(300);
let m=await E(()=>document.getElementById('choice-msg').textContent);
ok(!/contiene tutti i dati/.test(m)&&/Prima salva un backup/.test(m),'giorno rinominato dopo il backup (senza allenamenti): invita a un nuovo backup');
await E(()=>{closeMo();_bkFatto();S.settings.streakMinDays=5;save();azzeraChiedi();});await W(300);
ok(!/contiene tutti i dati/.test(await E(()=>document.getElementById('choice-msg').textContent)),'impostazioni cambiate dopo il backup: non "contiene tutti i dati"');
// file consegnato prima di un nuovo allenamento: conta il contenuto del file, non i dati di adesso
await E(()=>{closeMo();});
await E(()=>_bkPrepara().then(function(p){S.sessioni.push({id:'nuova',schedaId:'g1',data:today(),esercizi:[]});save();_bkFatto(p.file);}));await W(300);
await E(()=>azzeraChiedi());await W(300);
ok(!/contiene tutti i dati/.test(await E(()=>document.getElementById('choice-msg').textContent)),'allenamento salvato durante la condivisione: non coperto dal backup');
await E(()=>{closeMo();localStorage.setItem('gymboard-active',JSON.stringify({sess:{schedaId:'g1',data:today(),esercizi:[]},savedAt:Date.now()}));azzeraChiedi();});await W(300);
ok(/in corso non è nel backup/.test(await E(()=>document.getElementById('choice-msg').textContent)),'allenamento in corso: detto che non e\' nel backup');
await E(()=>{closeMo();clearInterval(_azT);});

// ── Dati illeggibili e memoria piena: l'originale non si sovrascrive
await reset();
await E(()=>{localStorage.removeItem('gymboard-v1-guasto');localStorage.setItem('gymboard-v1','{rotto');});
await blocca('gymboard-v1-guasto');
await E(()=>{S=null;load();});
ok(await E(()=>_guastoDaCopiare===true),'copia non riuscita: segnata');
ok(await E(()=>save()===false&&localStorage.getItem('gymboard-v1')==='{rotto'),'save() rifiuta di scrivere sopra ai dati illeggibili');
await sblocca();
ok(await E(()=>save()===true&&localStorage.getItem('gymboard-v1-guasto')==='{rotto'&&_guastoDaCopiare===false),'memoria libera: prima la copia, poi il salvataggio');
await E(()=>localStorage.removeItem('gymboard-v1-guasto'));

// ── Ripristino: data impossibile e parti rovinate dette prima; file cifrato rovinato senza errori
await reset();
await E(()=>_bkRipristina({programmi:[{id:'p1',nome:'P',scheda:[{id:'g1',nome:'G',esercizi:'rotto'}]}],
  sessioni:[{id:'a',schedaId:'g1',data:'2026-02-31',esercizi:[]},{id:'b',schedaId:'g1',data:'2026-02-27',esercizi:[]}]}));await W(300);
m=await E(()=>document.getElementById('mo-confirm').textContent);
ok(/1 allenamento/.test(m)&&/rovinate/.test(m),'ripristino: 31 febbraio scartato e parti rovinate dette prima ('+m.replace(/\s+/g,' ').slice(0,140)+')');
await E(()=>closeMo());
const nErr=errs.length;
await E(()=>_bkApriCifrato({gymboard:'backup-cifrato',v:1,kdf:{nome:'PBKDF2-SHA256',giri:1000,sale:'%%%'},iv:'@@',dati:'!!'}));await W(400);
ok(errs.length===nErr&&/danneggiato/.test(await E(()=>(document.getElementById('notif')).textContent)),'file cifrato rovinato: avviso, nessun errore');

// ── Bozza: un nuovo allenamento non la cancella senza chiedere; stessa bozza non salvata due volte; nota e recupero
await reset();
await E(()=>localStorage.setItem('gymboard-active',JSON.stringify({sess:{id:'bz',schedaId:'g1',data:today(),note:'nota bozza',
  esercizi:[{esercizioId:'pp',nome:'Panca Piana',serie:[{peso:86,rep:'8',completata:true}]}]},sessSec:600,sessStartTime:Date.now()-600000,savedAt:Date.now(),
  rest:{ei:0,end:Date.now()+40000,tot:90}})));
await E(()=>startSession('g2'));await W(300);
ok(await aperto('mo-choice')&&/non finito/.test(await E(()=>document.getElementById('choice-title').textContent)),'inizio con una bozza: si chiede');
ok(await E(()=>!_sess&&JSON.parse(localStorage.getItem('gymboard-active')).sess.id==='bz'),'la bozza resta finche\' non si sceglie');
await scelta('Riprendi quello');await W(400);
ok(await E(()=>_sess&&_sess.id==='bz'&&_sess.esercizi[0].serie[0].peso===86),'Riprendi quello: torna la bozza con le sue serie');
ok(await E(()=>document.getElementById('session-note').value==='nota bozza'),'la nota della bozza torna');
ok(await E(()=>_restRunning&&_restSec>30&&_restSec<=40&&_restTotal===90),'il recupero in corso riparte con il tempo che mancava');
await E(()=>{endSession();});await W(300);
await E(()=>{closeMo();saveSession();});await W(300);
const n1=await E(()=>S.sessioni.filter(x=>x.id==='bz').length);
// la stessa bozza (rimasta in un'altra finestra) salvata ancora
await E(()=>{_sess=JSON.parse(localStorage.getItem('gymboard-v1')).sessioni.find(x=>x.id==='bz');_sess.esercizi.forEach(function(e){e.serie=e.serie||[];});saveSession();});await W(300);
ok(n1===1&&await E(()=>S.sessioni.filter(x=>x.id==='bz').length===1&&!_sess),'stessa bozza salvata due volte: un solo allenamento');
// Elimina e inizia
await reset();
await E(()=>localStorage.setItem('gymboard-active',JSON.stringify({sess:{id:'bz2',schedaId:'g1',data:today(),esercizi:[]},savedAt:Date.now()})));
await E(()=>startSession('g2'));await W(300);await scelta('Elimina e inizia');await W(400);
ok(await E(()=>_sess&&_sess.schedaId==='g2'&&_sess.id!=='bz2'&&JSON.parse(localStorage.getItem('gymboard-active')).sess.id===_sess.id),'Elimina e inizia: nuovo allenamento');
// nota scritta nel riepilogo: nella bozza
await E(()=>{var n=document.getElementById('session-note');n.value='ciao';n.dispatchEvent(new Event('input'));quickSaveSession();});
ok(await E(()=>JSON.parse(localStorage.getItem('gymboard-active')).sess.note==='ciao'),'nota del riepilogo salvata nella bozza');
// pesi negativi: 0
await E(()=>{updSet(0,0,'peso','-5');});
ok(await E(()=>_sess.esercizi[0].serie[0].peso===0),'peso -5: vale 0');
// tempo della barra con un recupero libero in corso: continua
await E(()=>{_activeExTimerKey=null;_exTimers={};_restSec=90;_restTotal=90;_restRunning=false;restToggle();restPreset(30);});await W(1200);
ok(await E(()=>_restRunning&&_restSec<=30&&_restSec>=27),'recupero libero in corso, 30 s scelti: continua da 30 s');
await E(()=>{restToggle();});
// solo riscaldamento: non "vuoto"
await reset();
await E(()=>{startSession('g1');_sess.esercizi[0].warmupSerie=[{peso:40,rep:'10',completata:true}];endSession();});await W(300);
ok(await aperto('mo-session-end'),'solo riscaldamento: riepilogo senza "Allenamento vuoto"');
await E(()=>{saveSession();});await W(300);
await E(()=>{var s=S.sessioni[S.sessioni.length-1];openStoricoDetail(s.id);});await W(300);
ok(/W1/.test(await E(()=>document.getElementById('storico-detail-content').textContent)),'solo riscaldamento: la serie si vede nel dettaglio');

// ── Due allenamenti nello stesso giorno, Storico, calendario, obiettivo, volume, massimale
await reset();
ok(await E(()=>_sessByDateDesc()[1].id==='s2'&&lastEsPerf(esHistory('pp','Panca Piana','')).serie[0].peso===80),'stesso giorno: "ultima volta" e\' l\'ultimo salvato (80 kg)');
await E(()=>calApri(S.sessioni[0].data));await W(300);
ok(await E(()=>document.querySelectorAll('#choice-acts button').length===3),'calendario: due allenamenti nello stesso giorno, si sceglie');
await E(()=>closeMo());
await E(()=>{go('storico');var f=document.getElementById('storico-filter-giorno');f.value='g1';renderStorico();});await W(300);
ok(/3 allenamenti/.test(await E(()=>document.getElementById('storico-sub')?document.getElementById('storico-sub').textContent:document.getElementById('pg-storico').textContent)),'filtro per giorno: anche gli allenamenti con esercizi poi cambiati');
await E(()=>{document.getElementById('storico-filter-giorno').value='';go('scheda');renderScheda&&renderScheda();});await W(300);
ok(await E(()=>/100%|raggiunto/.test(document.querySelector('.ob-wrap').textContent)&&/raggiunto/.test(document.querySelector('.ob-wrap').textContent)),'obiettivo 80 kg: raggiunto con 80 kg dello stesso esercizio');
await E(()=>{S.sessioni=S.sessioni.filter(x=>x.id!=='s2');save();renderAll();});await W(200);
ok(await E(()=>/75%/.test(document.querySelector('.ob-wrap').textContent)),'obiettivo: i 100 kg con un\'altra presa non contano (60 di 80 = 75%)');
ok(await E(()=>esVolume({serie:[{peso:0,rep:'8',completata:true,drops:[{peso:60,rep:'8',completata:true}]}]})===480),'drop da 60x8 con serie principale senza peso: 480 kg di volume');
ok(await E(()=>rmStima(100,1)===100&&Math.round(rmStima(100,10))===133&&rmStima(100,20)===0),'massimale: 1 ripetizione = il peso, oltre 15 nessuna stima');
await E(()=>{S.sessioni.push({id:'rm',schedaId:'g1',data:today(),esercizi:[{esercizioId:'cu',nome:'Curl',serie:[{peso:30,rep:'1',completata:true}]}]});save();go('progressi');render1RM(esKey('Curl',''));});await W(300);
ok(!/nessuna stima/.test(await E(()=>document.getElementById('rm-content').textContent)),'tab 1RM: con 1 ripetizione c\'e\' la stima');
// ripristino "vuoto": niente grafico vecchio
await E(()=>{S.sessioni=[];getScheda().forEach(function(g){g.esercizi=[];});save();renderProgressi();});await W(300);
ok(await E(()=>{var c=document.getElementById('prog-chart');return c.style.display==='none'&&!document.getElementById('prog-stats').textContent.trim();}),'nessun esercizio: niente grafico ne\' numeri vecchi');

// ── CSV: riscaldamento e drop con il loro tipo
await reset();
await E(()=>{S.sessioni=[{id:'c',schedaId:'g1',data:today(),esercizi:[{nome:'Panca Piana',warmupSerie:[{peso:40,rep:'10',completata:true}],
  serie:[{peso:80,rep:'8',completata:true,drops:[{peso:60,rep:'6',completata:true}]}]}]}];save();});
const [dl]=await Promise.all([pg.waitForEvent('download'),E(()=>exportCSV())]);
const csv=fs.readFileSync(await dl.path(),'utf8');
ok(/"Tipo"/.test(csv)&&/"riscaldamento","W1","40"/.test(csv)&&/"lavoro","1","80"/.test(csv)&&/"drop","1.1","60"/.test(csv),'CSV: riscaldamento, lavoro e drop su righe proprie');

// ── Annulla dopo aver cambiato programma: il giorno torna nel suo programma; allenamento rimesso al suo posto
await reset();
await E(()=>{S.programmi.push({id:'p9',nome:'Altro',scheda:[{id:'z1',nome:'Z',esercizi:[]}]});save();delGiorno('g2');});await W(300);
await E(()=>{S.programmaAttivoId='p9';S.scheda=getScheda();save();renderAll();doUndo();});await W(300);
ok(await E(()=>S.programmi[0].scheda.some(g=>g.id==='g2')&&!S.programmi[1].scheda.some(g=>g.id==='g2')),'giorno eliminato, cambiato programma, Annulla: torna nel programma giusto');
await reset();
await E(()=>{delSessione('s1');});await W(200);await E(()=>{var b=[...document.querySelectorAll('#mo-confirm button')].find(x=>/Elimina/.test(x.textContent));if(b)b.click();});await W(300);
await E(()=>doUndo());await W(200);
ok(await E(()=>S.sessioni.map(x=>x.id).join()==='s1,s2,s3,s4'),'allenamento eliminato e Annulla: torna al suo posto ('+await E(()=>S.sessioni.map(x=>x.id).join())+')');
await reset();
await E(()=>{S.programmi.push({id:'p9',nome:'Altro',scheda:[]});save();openEsercizio('g1','cu');delEsercizio('cu');S.programmaAttivoId='p9';S.scheda=getScheda();doUndo();});await W(300);
ok(await E(()=>S.programmi[0].scheda[0].esercizi.some(e=>e.id==='cu')),'esercizio eliminato, cambiato programma, Annulla: torna');
ok(!errs.length,'nessun errore JavaScript '+JSON.stringify(errs.slice(0,3)));
console.log(out.join('\n'));console.log('RISULTATO: '+pass+' ok, '+fail+' falliti');
await b.close();process.exit(fail?1:0);})().catch(e=>{console.log('INTERROTTO',e);process.exit(1);});
