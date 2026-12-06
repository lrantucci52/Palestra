// Account e sincronizzazione: server (server/worker.js con un D1 finto su SQLite) e app su due "dispositivi" (due
// contesti del browser con memorie separate) collegati allo stesso server simulato.
// Server: crea, nome gia' usato, sale finto per nomi inesistenti, chiave sbagliata (401) e blocco dopo 10 errori (429),
// lettura solo se la versione e' cambiata, scrittura condizionata (409), storia di 5 versioni, password cambiata,
// elimina, dati troppo grandi (413), senza database (503), dati mai in chiaro.
// App: unione a tre vie (regole), crea account dalle Impostazioni, accesso dal benvenuto su un dispositivo nuovo,
// aggiunte e cancellazioni che passano da un dispositivo all'altro, doppia modifica (vince la piu' recente), scritture
// incrociate (409 e nuova unione, nessun dato perso), impostazioni del solo dispositivo, niente sincronizzazione durante
// l'allenamento, senza rete, password sbagliata, password cambiata altrove, primo accesso con dati gia' presenti,
// ripristino di un backup, Cancella tutti i dati, Elimina account. Foto: tests/out/sync-*.png
const path=require('path'),fs=require('fs'),{chromium}=require('playwright');
const APP='file://'+path.resolve(__dirname,'..')+'/Palestra.html';fs.mkdirSync(__dirname+'/out',{recursive:true});
const SRV='https://gymboard-push.lrantucci52.workers.dev';
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{
  const mjs=path.join(__dirname,'out','worker-sync.mjs');fs.copyFileSync(path.join(__dirname,'..','server','worker.js'),mjs);
  const W=await import('file://'+mjs+'?'+Date.now());
  const DB=require('./d1_finto')();const env={DB};
  const call=async(op,body,e)=>{const r=await W.default.fetch(new Request(SRV+'/sync/'+op,{method:'POST',headers:{Origin:'https://lrantucci52.github.io'},body:JSON.stringify(body)}),e||env);return {s:r.status,j:await r.json()};};
  const k32=n=>Buffer.alloc(32,n).toString('base64');
  // ══ 1. SERVER ══
  let r=await call('crea',{u:'Prova',a:k32(1),sale:'c2FsZXNhbGVzYWxlc2FsZQ==',giri:600000,dati:'BUSTA-1'});
  ok(r.s===200&&r.j.ver===1,'server: account creato (versione 1)');
  r=await call('crea',{u:'prova',a:k32(2),sale:'c2FsZXNhbGVzYWxlc2FsZQ==',giri:600000,dati:'X'});
  ok(r.s===409&&r.j.error==='nome_preso','server: stesso nome (anche con maiuscole diverse): rifiutato');
  r=await call('crea',{u:'a b',a:k32(2),sale:'c2FsZXNhbGVzYWxlc2FsZQ==',giri:600000,dati:'X'});ok(r.s===400,'server: nome non valido rifiutato');
  r=await call('sale',{u:'prova'});ok(r.s===200&&r.j.sale==='c2FsZXNhbGVzYWxlc2FsZQ=='&&r.j.giri===600000,'server: sale e giri dell\'account');
  const f1=await call('sale',{u:'nessuno'}),f2=await call('sale',{u:'nessuno'});
  ok(f1.s===200&&f1.j.sale===f2.j.sale&&f1.j.sale!=='c2FsZXNhbGVzYWxlc2FsZQ==','server: nome inesistente: sale finto ma sempre uguale (non si scopre chi esiste)');
  r=await call('leggi',{u:'prova',a:k32(9),ver:-1});ok(r.s===401,'server: chiave sbagliata: 401');
  r=await call('leggi',{u:'prova',a:k32(1),ver:-1});ok(r.s===200&&r.j.dati==='BUSTA-1'&&r.j.ver===1,'server: chiave giusta: busta e versione');
  r=await call('leggi',{u:'prova',a:k32(1),ver:1});ok(r.s===200&&r.j.ver===1&&!('dati' in r.j),'server: versione gia\' nota: niente busta (meno traffico)');
  r=await call('scrivi',{u:'prova',a:k32(1),base:1,dati:'BUSTA-2'});ok(r.s===200&&r.j.ver===2,'server: scrittura dalla versione giusta: versione 2');
  r=await call('scrivi',{u:'prova',a:k32(1),base:1,dati:'VECCHIA'});ok(r.s===409&&r.j.ver===2,'server: scrittura da una versione superata: 409, nulla sovrascritto');
  r=await call('leggi',{u:'prova',a:k32(1),ver:0});ok(r.j.dati==='BUSTA-2','server: resta la busta giusta');
  for(let v=2;v<9;v++)await call('scrivi',{u:'prova',a:k32(1),base:v,dati:'BUSTA-'+(v+1)});
  r=await call('storia',{u:'prova',a:k32(1)});
  ok(r.s===200&&r.j.versioni.length===5&&r.j.versioni[0].ver===8&&r.j.versioni[4].ver===4,'server: tenute le 5 versioni precedenti ('+r.j.versioni.map(x=>x.ver).join(',')+')');
  r=await call('versione',{u:'prova',a:k32(1),ver:6});ok(r.s===200&&r.j.dati==='BUSTA-6','server: una versione precedente si rilegge');
  r=await call('scrivi',{u:'prova',a:k32(1),base:9,dati:'x'.repeat(1900001)});ok(r.s===413,'server: busta oltre 1,9 MB: 413 (D1 accetta righe fino a 2 MB)');
  r=await call('password',{u:'prova',a:k32(1),a2:k32(7),sale:'bnVvdm9zYWxlbnVvdm9zYWxl',giri:600000,base:9,dati:'CIFRATA-NUOVA'});
  ok(r.s===200&&r.j.ver===10,'server: password cambiata (nuova chiave, nuovo sale, busta cifrata di nuovo)');
  ok((await call('leggi',{u:'prova',a:k32(1),ver:-1})).s===401&&(await call('leggi',{u:'prova',a:k32(7),ver:-1})).j.dati==='CIFRATA-NUOVA','server: vecchia chiave rifiutata, nuova accettata');
  r=await call('storia',{u:'prova',a:k32(7)});ok(r.j.versioni.length===0,'server: le versioni con la vecchia cifratura si tolgono (non si aprirebbero piu\')');
  // blocco dopo 10 errori di fila
  for(let i=0;i<10;i++)await call('leggi',{u:'prova',a:k32(8),ver:-1});
  r=await call('leggi',{u:'prova',a:k32(7),ver:-1});ok(r.s===429,'server: dopo 10 accessi sbagliati di fila: pausa di 15 minuti (anche con la chiave giusta)');
  DB._db.exec("UPDATE utenti SET blocco=0");
  r=await call('leggi',{u:'prova',a:k32(7),ver:-1});ok(r.s===200,'server: finita la pausa si entra');
  r=await call('elimina',{u:'prova',a:k32(7)});
  ok(r.s===200&&DB._db.prepare('SELECT count(*) n FROM utenti').get().n===0&&DB._db.prepare('SELECT count(*) n FROM storia').get().n===0,'server: elimina: account e storia cancellati');
  r=await call('leggi',{u:'prova',a:k32(1),ver:-1},{});ok(r.s===503&&r.j.error==='non_configurato','server: senza database collegato: 503 (le notifiche funzionano lo stesso)');
  const t0=Date.now();for(let i=0;i<50;i++)await call('leggi',{u:'nessuno',a:k32(1),ver:-1});
  out.push('  info tempo medio per richiesta (in locale): '+((Date.now()-t0)/50).toFixed(2)+' ms');
  DB._conta.letture=0;DB._conta.scritture=0;

  // ══ 2. APP SU DUE DISPOSITIVI ══
  const b=await chromium.launch();
  let rete=true;const errs=[];
  async function dispositivo(nome,w,theme,seme){
    const ctx=await b.newContext({viewport:{width:w,height:780},colorScheme:theme,timezoneId:'Europe/Rome'});
    await ctx.route(SRV+'/sync/**',async route=>{
      if(!rete)return route.abort('internetdisconnected');
      const q=route.request();
      const res=await W.default.fetch(new Request(q.url(),{method:'POST',headers:{Origin:'https://lrantucci52.github.io'},body:q.postData()}),env);
      route.fulfill({status:res.status,headers:{'content-type':'application/json','access-control-allow-origin':'*'},body:await res.text()});
    });
    // app installata sulla Home (niente pagina "Installa" nel benvenuto)
    await ctx.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{get:()=>true});});
    const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(nome+': '+e.message));
    if(seme)await pg.addInitScript(s=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(s));},seme);
    await pg.goto(APP);await pg.waitForTimeout(1500);
    return pg;
  }
  const scheda=require('./scheda_prova').SCHEDA;
  const sess=(id,data,kg)=>({id,schedaId:'g1',data,durata:3000,esercizi:[{esercizioId:'e1',nome:'Panca Piana',serie:[{peso:kg,rep:'8',completata:true}]}]});
  const A=await dispositivo('A',390,'light',{settings:{restTimer:90,nome:'Rantu',timerVolume:0.4},scheda,sessioni:[sess('s1','2026-11-20',60)],peso:[{data:'2026-11-21',kg:81.3}]});
  const EA=(f,a)=>A.evaluate(f,a);
  // ── 2a. regole di unione (dentro la pagina, sulla funzione vera)
  const u=await EA(()=>{
    const s=(id,x)=>({id,data:'2026-11-0'+x,esercizi:[]});
    const base={sessioni:[s('a',1),s('b',2)],peso:[{data:'2026-11-01',kg:80}],programmi:[{id:'p1',nome:'P',scheda:[{id:'g1'}]}],programmaAttivoId:'p1',settings:{restTimer:90,nome:'X'},pr:{e1:{peso:100}},esDb:['Panca'],presaDb:[]};
    const loc=JSON.parse(JSON.stringify(base)),rem=JSON.parse(JSON.stringify(base));
    loc.sessioni.push(s('c',3));rem.sessioni.push(s('d',4));            // aggiunte da tutte e due le parti
    loc.sessioni=loc.sessioni.filter(x=>x.id!=='a');                     // tolta qui, non toccata la': si toglie
    rem.sessioni.find(x=>x.id==='b').nota='modificata';                  // modificata la': arriva
    loc.peso.push({data:'2026-11-05',kg:79});rem.peso[0].kg=80.5;
    loc.settings.restTimer=120;rem.settings.nome='Y';loc.settings.nome='Z';  // nome cambiato da tutte e due: vince il piu' recente
    loc.settings.timerVolume=0.2;rem.settings.timerVolume=0.9;           // solo del dispositivo: non si unisce
    rem.esDb.push('Squat');loc.esDb=[];                                  // tolta qui, aggiunta la'
    const m1=_syUnisci(base,loc,rem,true),m2=_syUnisci(base,loc,rem,false);
    // prima unione (nessuna base): niente si cancella; programma con giorni diverso: copia "(questo dispositivo)"
    const l2={programmi:[{id:'p1',nome:'Mio',scheda:[{id:'gx'}]}],sessioni:[s('z',9)],settings:{nome:'Q'}};
    const r2={programmi:[{id:'p1',nome:'Cloud',scheda:[{id:'gy'}]}],sessioni:[s('y',8)],settings:{nome:'R'}};
    const m3=_syUnisci(null,l2,r2,false,'accesso');
    const l3={programmi:[{id:'p1',nome:'Programma 1',scheda:[]}],settings:{}};
    const m4=_syUnisci(null,l3,r2,false,'accesso');
    const m5=_syUnisci(null,l2,r2,false,'ripristino');
    return {s1:m1.sessioni.map(x=>x.id).sort().join(','),nota:m1.sessioni.find(x=>x.id==='b').nota,peso:JSON.stringify(m1.peso),
      rt:m1.settings.restTimer,n1:m1.settings.nome,n2:m2.settings.nome,tv:'timerVolume' in m1.settings,es:m1.esDb.join(','),pr:m1.pr.e1.peso,
      m3p:m3.programmi.map(p=>p.nome).join('|'),m3s:m3.sessioni.map(x=>x.id).sort().join(','),m3n:m3.settings.nome,
      m4p:m4.programmi.map(p=>p.nome).join('|'),m5p:m5.programmi.map(p=>p.nome).join('|'),m5n:m5.settings.nome};
  });
  ok(u.s1==='b,c,d','unione: aggiunte da tutte e due le parti tenute, tolta da una parte sola tolta ('+u.s1+')');
  ok(u.nota==='modificata','unione: modifica fatta su un solo dispositivo arriva');
  ok(u.peso==='[{"data":"2026-11-01","kg":80.5},{"data":"2026-11-05","kg":79}]','unione: pesate per giorno, in ordine di data');
  ok(u.rt===120&&u.n1==='Z'&&u.n2==='Y','unione: impostazioni per voce; cambiata da tutte e due: vince il dispositivo modificato per ultimo');
  ok(!u.tv,'unione: impostazioni del solo dispositivo (volume, notifiche...) escluse');
  ok(u.es==='Squat'&&u.pr===100,'unione: elenco esercizi e record per voce');
  ok(u.m3p==='Cloud|Mio (questo dispositivo)'&&u.m3s==='y,z'&&u.m3n==='R','primo accesso con dati: nessuna scheda persa (copia "questo dispositivo"), allenamenti uniti, impostazioni dell\'account');
  ok(u.m4p==='Cloud','primo accesso da nuovo: il programma vuoto di partenza lascia il posto a quello dell\'account');
  ok(u.m5p==='Mio'&&u.m5n==='Q','dopo un ripristino: in caso di differenze vincono i dati ripristinati');

  // ── 2b. A crea l'account dalle Impostazioni
  await EA(()=>openSettings());await A.waitForTimeout(300);
  ok(await EA(()=>!!document.querySelector('#set-main [data-id=account]')),'Impostazioni: categoria "Account" nell\'elenco');
  await A.click('#set-main [data-id=account]');await A.waitForTimeout(400);
  ok(await EA(()=>!document.getElementById('acc-off').hidden&&document.getElementById('acc-on').hidden),'Account: senza account, "Crea un account" e "Accedi"');
  await A.screenshot({path:__dirname+'/out/sync-account-vuoto.png'});
  await A.click('text=Crea un account');await A.waitForTimeout(400);
  ok(await EA(()=>document.getElementById('mo-acc').classList.contains('open')&&document.getElementById('acc-p2-wrap').style.display===''),'Crea: foglio con nome utente e due password');
  await A.screenshot({path:__dirname+'/out/sync-crea.png'});
  const errF=pg=>pg.evaluate(()=>document.getElementById('acc-err-f').textContent);
  await A.fill('#acc-u','Ra');await A.fill('#acc-p1','abc');await A.click('#acc-ok');await A.waitForTimeout(200);
  ok(/da 3 a 32/.test(await errF(A)),'Crea: nome troppo corto: avviso');
  await A.fill('#acc-u','Rantu.prova');await A.fill('#acc-p1','abc');await A.fill('#acc-p2','abc');await A.click('#acc-ok');await A.waitForTimeout(200);
  ok(/almeno 8/.test(await errF(A)),'Crea: password corta: avviso');
  await A.fill('#acc-p1','segreta123');await A.fill('#acc-p2','segreta124');await A.click('#acc-ok');await A.waitForTimeout(200);
  ok(/non coincidono/.test(await errF(A)),'Crea: password diverse: avviso');
  await A.fill('#acc-p2','segreta123');await A.click('#acc-ok');await A.waitForTimeout(3000);
  const stA=await EA(()=>JSON.parse(localStorage.getItem('gymboard-sync')));
  ok(stA&&stA.u==='rantu.prova'&&stA.ver===1&&!JSON.stringify(stA).includes('segreta'),'creato: nome in minuscolo, versione 1, sul telefono solo le chiavi (mai la password)');
  ok(await EA(()=>!document.getElementById('mo-acc').classList.contains('open')&&document.getElementById('mo-settings').classList.contains('open')&&!document.getElementById('acc-on').hidden),'creato: si torna ad Account, ora con nome e sincronizzazione');
  ok(await EA(()=>document.getElementById('acc-u-v').textContent==='rantu.prova'&&/^Oggi alle/.test(document.getElementById('acc-sinc-v').textContent)),'Account: nome utente e "Oggi alle ..."');
  await A.screenshot({path:__dirname+'/out/sync-account.png'});
  const riga=DB._db.prepare("SELECT * FROM utenti WHERE u='rantu.prova'").get();
  ok(riga&&!/Panca|Rantu|81\.3|segreta/.test(riga.dati+riga.h+riga.sale),'sul server solo dati cifrati: nessun esercizio, nome, peso o password leggibile');
  ok(riga.dati.length<20000,'busta compressa e cifrata: '+(riga.dati.length/1024).toFixed(1)+' KB per una scheda di 15 esercizi');
  await EA(()=>closeMo());

  // ── 2c. B: dispositivo nuovo, accesso dal benvenuto
  const B=await dispositivo('B',320,'dark',null);const EB=(f,a)=>B.evaluate(f,a);
  ok(await EB(()=>document.body.classList.contains('bv-on')),'B (nuovo): schermata di benvenuto');
  ok(await EB(()=>!!document.querySelector('.bv-acc')),'benvenuto: "Hai un account? Accedi"');
  await B.screenshot({path:__dirname+'/out/sync-benvenuto.png'});
  await B.click('.bv-acc');await B.waitForTimeout(400);
  ok(await EB(()=>document.getElementById('mo-acc').classList.contains('open')&&document.getElementById('acc-p2-wrap').style.display==='none'),'Accedi: nome utente e una password, sopra il benvenuto');
  await B.screenshot({path:__dirname+'/out/sync-accedi.png'});
  await B.fill('#acc-u','rantu.prova');await B.fill('#acc-p1','sbagliata1');await B.click('#acc-ok');await B.waitForTimeout(2500);
  ok(/sbagliati/.test(await errF(B)),'password sbagliata: "Nome utente o password sbagliati"');
  await B.fill('#acc-p1','segreta123');await B.click('#acc-ok');await B.waitForTimeout(3500);
  const bs=await EB(()=>({bv:document.body.classList.contains('bv-on'),g:getScheda().length,s:S.sessioni.length,p:S.peso.length,n:S.settings.nome,tv:S.settings.timerVolume,benv:!!S.settings.benvenuto}));
  ok(!bs.bv&&!bs.benv,'accesso fatto: il benvenuto si chiude');
  ok(bs.g===3&&bs.s===1&&bs.p===1&&bs.n==='Rantu','B ha la scheda, gli allenamenti, le pesate e il nome di A');
  ok(bs.tv===1,'volume del timer: resta quello di B (impostazione del solo dispositivo)');
  ok(await EB(()=>JSON.parse(localStorage.getItem('gymboard-sync')).ver)>=1,'B: sincronizzato');
  // ── 2d. modifiche incrociate
  const sinc=pg=>pg.evaluate(()=>_sySinc({manuale:true}));
  await EA(()=>{S.sessioni.push({id:'s2',schedaId:'g2',data:'2026-11-25',durata:2800,esercizi:[]});save();});
  await EB(()=>{S.peso.push({data:'2026-11-26',kg:80.9});save();});
  ok(await sinc(A)==='ok'&&await sinc(B)==='ok'&&await sinc(A)==='ok','tre sincronizzazioni riuscite');
  const due=async pg=>pg.evaluate(()=>S.sessioni.map(x=>x.id).sort().join(',')+'|'+S.peso.map(x=>x.data).join(','));
  ok(await due(A)==='s1,s2|2026-11-21,2026-11-26'&&await due(B)==='s1,s2|2026-11-21,2026-11-26','allenamento aggiunto su A e pesata aggiunta su B: ora su tutti e due');
  // cancellazione
  await EB(()=>{S.sessioni=S.sessioni.filter(x=>x.id!=='s1');save();});
  await sinc(B);await sinc(A);
  ok(await EA(()=>!S.sessioni.some(x=>x.id==='s1')),'allenamento eliminato su B: sparisce anche su A');
  // doppia modifica: vince l'ultima
  await EA(()=>{S.programmi[0].nome='Nome da A';save();});await A.waitForTimeout(30);
  await EB(()=>{S.programmi[0].nome='Nome da B';save();});
  await sinc(A);await sinc(B);await sinc(A);
  ok(await EA(()=>S.programmi[0].nome)==='Nome da B'&&await EB(()=>S.programmi[0].nome)==='Nome da B','stessa scheda cambiata su tutti e due: vince la modifica piu\' recente (B)');
  // scritture incrociate: A legge, B scrive nel frattempo, A riceve 409 e riunisce
  await EA(()=>{S.sessioni.push({id:'s3',schedaId:'g1',data:'2026-11-27',durata:1000,esercizi:[]});save();});
  await EB(()=>{S.sessioni.push({id:'s4',schedaId:'g1',data:'2026-11-28',durata:1000,esercizi:[]});save();});
  const [ra,rb]=await Promise.all([sinc(A),sinc(B)]);await sinc(A);await sinc(B);
  ok(ra==='ok'&&rb==='ok'&&await due(A)===await due(B)&&/s3,s4/.test(await due(A)),'sincronizzazioni contemporanee: nessun dato perso ('+(await due(A))+')');
  // automatica dopo un salvataggio (senza chiamarla)
  await EB(()=>{S.peso.push({data:'2026-11-29',kg:80.2});save();});await B.waitForTimeout(6500);
  await EA(()=>{_syUltimaProva=0;document.dispatchEvent(new Event('visibilitychange'));});await A.waitForTimeout(2500);
  ok(await EA(()=>S.peso.some(x=>x.data==='2026-11-29')),'da sola: B manda dopo il salvataggio, A riceve tornando nell\'app');
  // niente sincronizzazione durante l'allenamento
  await EB(()=>{startSession('g1');});await B.waitForTimeout(600);
  await EA(()=>{S.settings.restTimer=75;save();});await sinc(A);
  ok(await sinc(B)==='occupato'&&await EB(()=>S.settings.restTimer)!==75,'allenamento in corso su B: aspetta (i dati non cambiano sotto le dita)');
  await EB(()=>{_sess=null;clearAutoSave&&clearAutoSave();localStorage.removeItem('gymboard-active');closeMo();});
  ok(await sinc(B)==='ok'&&await EB(()=>S.settings.restTimer)===75,'finito l\'allenamento: arriva');
  // senza rete
  rete=false;await EA(()=>{S.peso.push({data:'2026-11-30',kg:80});save();});
  ok(await sinc(A)==='rete','senza rete: nessun errore, si riprova dopo');
  await EA(()=>openSettings('account'));await A.waitForTimeout(300);
  ok(await EA(()=>/Nessuna connessione/.test(document.getElementById('acc-err').textContent)&&!document.getElementById('acc-err').hidden),'Account: "Nessuna connessione: si sincronizza appena torna la rete"');
  rete=true;await A.click('#acc-sinc-btn');await A.waitForTimeout(2500);
  ok(await EA(()=>document.getElementById('acc-err').hidden),'tornata la rete, "Sincronizza adesso": a posto');
  await EA(()=>closeMo());await sinc(B);
  ok(await EB(()=>S.peso.some(x=>x.data==='2026-11-30')),'la pesata fatta senza rete arriva su B');
  // password cambiata su A: B deve accedere di nuovo, senza perdere cio' che non aveva ancora mandato
  await EA(()=>openSettings('account'));await A.waitForTimeout(300);
  await A.click('text=Cambia password');await A.waitForTimeout(300);
  await A.fill('#acc-p1','nuovapass9');await A.fill('#acc-p2','nuovapass9');await A.click('#acc-ok');await A.waitForTimeout(4000);
  ok(await EA(()=>!document.getElementById('mo-acc').classList.contains('open')),'password cambiata su A');
  await EA(()=>closeMo());
  await EB(()=>{S.sessioni.push({id:'s5',schedaId:'g1',data:'2026-12-01',durata:900,esercizi:[]});save();});
  ok(await sinc(B)==='accesso','B: la vecchia password non vale piu\'');
  await EB(()=>openSettings('account'));await B.waitForTimeout(300);
  ok(await EB(()=>!document.getElementById('acc-rientra').hidden&&/accedi di nuovo/.test(document.getElementById('acc-err').textContent)),'B: "Accedi di nuovo" in Account');
  await B.click('#acc-rientra');await B.waitForTimeout(300);
  ok(await EB(()=>document.getElementById('acc-u').value)==='rantu.prova','Accedi di nuovo: nome utente gia\' scritto');
  await B.fill('#acc-p1','nuovapass9');await B.click('#acc-ok');await B.waitForTimeout(4000);
  await sinc(A);
  ok(await EA(()=>S.sessioni.some(x=>x.id==='s5'))&&await EB(()=>!JSON.parse(localStorage.getItem('gymboard-sync')).err),'B rientrato: l\'allenamento non ancora mandato arriva anche su A');
  await EB(()=>closeMo());
  // ripristino di un backup su B: nel cloud non si cancella nulla
  const prima=await due(A);
  await EB(()=>{_bkRipristina({programmi:[{id:'p1',nome:'Dal backup',scheda:[{id:'g9',nome:'G',esercizi:[]}]}],programmaAttivoId:'p1',sessioni:[{id:'s0',schedaId:'g9',data:'2026-10-01',durata:500,esercizi:[]}],peso:[]});});
  await B.waitForTimeout(400);await B.click('#confirm-ok');await B.waitForTimeout(500);
  await sinc(B);await sinc(A);
  const dopo=await EA(()=>({s:S.sessioni.map(x=>x.id),p:S.programmi[0].nome}));
  ok(dopo.s.includes('s0')&&prima.split('|')[0].split(',').every(id=>dopo.s.includes(id))&&dopo.p==='Dal backup','ripristino su B: si aggiunge, nessun allenamento del cloud cancellato, vince la scheda ripristinata');
  // Cancella tutti i dati su A: esce dall'account (il cloud resta)
  await EA(()=>_azzera());await A.waitForTimeout(1500);
  ok(await EA(()=>!localStorage.getItem('gymboard-sync')&&!localStorage.getItem('gymboard-sync-base')),'Cancella tutti i dati: questo dispositivo esce dall\'account');
  ok(DB._db.prepare("SELECT count(*) n FROM utenti").get().n===1,'... e i dati nel cloud restano');
  // primo accesso con dati gia' presenti: domanda
  await EA(()=>{S.programmi[0].scheda=[{id:'gq',nome:'Mio',esercizi:[]}];S.scheda=getScheda();delete S.settings.benvenuto;save();_bvChiudi&&_bvChiudi();});
  await EA(()=>openSettings('account'));await A.waitForTimeout(300);
  await A.click('#acc-off >> text=Accedi');await A.waitForTimeout(300);
  await A.fill('#acc-u','rantu.prova');await A.fill('#acc-p1','nuovapass9');await A.click('#acc-ok');await A.waitForTimeout(3500);
  ok(await EA(()=>document.getElementById('mo-choice').classList.contains('open')&&/Unire i dati/.test(document.getElementById('choice-title').textContent)),'accesso con una scheda gia\' su questo dispositivo: "Unire i dati?"');
  await A.screenshot({path:__dirname+'/out/sync-unire.png'});
  await A.click('#mo-choice button:has-text("Unisci i dati")');await A.waitForTimeout(3500);
  ok(await EA(()=>S.programmi.length===2&&S.programmi.some(p=>/questo dispositivo/.test(p.nome))&&S.sessioni.some(x=>x.id==='s0')),'Unisci: scheda dell\'account + quella di qui come copia, allenamenti dell\'account');
  // Elimina account
  await EA(()=>openSettings('account'));await A.waitForTimeout(300);
  await A.click('text=Elimina account');await A.waitForTimeout(300);
  await A.click('#mo-choice button:has-text("Elimina account")');await A.waitForTimeout(1500);
  ok(DB._db.prepare("SELECT count(*) n FROM utenti").get().n===0&&await EA(()=>!localStorage.getItem('gymboard-sync')&&S.sessioni.length>0),'Elimina account: cancellato dal cloud, i dati restano sul dispositivo');
  ok(await sinc(B)==='accesso','B: account non piu\' esistente: chiede di accedere');
  ok(!errs.length,'nessun errore nella pagina'+(errs.length?': '+errs.slice(0,3).join(' / '):''));
  out.push('  info righe D1 lette/scritte in tutta la prova app: '+DB._conta.letture+'/'+DB._conta.scritture);
  await b.close();
  console.log(out.join('\n'));console.log('RISULTATO '+pass+' ok, '+fail+' falliti');process.exit(fail?1:0);
})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e);process.exit(2);});
