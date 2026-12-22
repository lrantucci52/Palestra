// Backup cifrato: password del backup (due volte, almeno 10 caratteri, non facile), file cifrato (AES-GCM, chiave PBKDF2) senza dati
// in chiaro, condivisione dell'iPhone (Salva in File) o download, ripristino sullo stesso telefono senza password e su un
// altro telefono con la password (sbagliata: avviso), password tolta, prima volta senza password: domanda.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const fs=require('fs'),{chromium}=require('./pw'),{webcrypto}=require('crypto');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
async function decifra(f,pw){
  const k=await webcrypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
  const key=await webcrypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:Buffer.from(f.kdf.sale,'base64'),iterations:f.kdf.giri},k,{name:'AES-GCM',length:256},false,['decrypt']);
  return JSON.parse(new TextDecoder().decode(await webcrypto.subtle.decrypt({name:'AES-GCM',iv:Buffer.from(f.iv,'base64')},key,Buffer.from(f.dati,'base64'))));
}
(async()=>{const b=await chromium.launch();
for(const [theme,w] of [['dark',390],['light',320]]){
const ctx=await b.newContext({viewport:{width:w,height:780},colorScheme:theme,timezoneId:'Europe/Rome',acceptDownloads:true});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{if(localStorage.getItem('gymboard-v1'))return;
  localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},
    scheda:[{id:'g1',nome:'Petto',colore:'#f97316',esercizi:[{id:'e1',nome:'Panca piana',serie:3,rep:'8'}]}],
    sessioni:[{id:'s1',schedaId:'g1',data:'2026-11-20',durata:50,esercizi:[{esercizioId:'e1',nome:'Panca piana',serie:[{peso:62.5,rep:'8',completata:true}]}]}],peso:[{data:'2026-11-21',kg:81.3}]}));});
await pg.goto(APP);await pg.waitForTimeout(1800);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),T=theme+' '+w+': ';
const open=id=>E(id=>document.getElementById(id).classList.contains('open'),id);
const errTx=()=>E(()=>document.getElementById('bkpw-err').textContent);
await E(()=>openSettings('backup'));await W(400);
ok(await E(()=>document.getElementById('set-bk-pw-v').textContent)==='Nessuna',T+'Password del backup: "Nessuna"');
await pg.click('[data-a=bk-pw]');await W(400);
ok(await open('mo-bkpw')&&!(await open('mo-settings')),T+'tocco: foglio della password');
ok(await E(()=>document.getElementById('bkpw-title').textContent==='Password'&&document.getElementById('bkpw-2-wrap').style.display===''&&document.getElementById('bkpw-togli').style.display==='none'),T+'due campi, niente "Togli"');
await pg.screenshot({path:__dirname+'/out/bkpw-'+theme+'-'+w+'.png'});
await pg.fill('#bkpw-1','abc');await pg.fill('#bkpw-2','abc');await pg.click('#bkpw-ok');await W(200);
ok(/almeno 10/.test(await errTx()),T+'troppo corta: avviso');
await pg.fill('#bkpw-1','Password2026');await pg.fill('#bkpw-2','Password2026');await pg.click('#bkpw-ok');await W(200);
ok(/troppo facile/.test(await errTx()),T+'troppo facile: avviso (v64)');
await pg.fill('#bkpw-1','segreta1-lunga');await pg.fill('#bkpw-2','segreta2-lunga');await pg.click('#bkpw-ok');await W(200);
ok(/non coincidono/.test(await errTx()),T+'diverse: avviso');
await pg.fill('#bkpw-2','segreta1-lunga');await pg.click('#bkpw-ok');await W(1500);
ok(!(await open('mo-bkpw'))&&await open('mo-settings')&&await E(()=>document.getElementById('set-bk-pw-v').textContent)==='Attiva',T+'salvata: torna a Backup, "Attiva"');
const bk=await E(()=>JSON.parse(localStorage.getItem('gymboard-backup')));
ok(bk.ck&&bk.cs&&!JSON.stringify(bk).includes('segreta1-lunga'),T+'sul telefono solo la chiave derivata, non la password');
ok(!(await E(()=>localStorage.getItem('gymboard-v1'))).includes(bk.ck),T+'la chiave non e\' nei dati (quindi non nei backup)');
// salva: download (niente condivisione in Chromium), file cifrato
await W(800);
let dl=pg.waitForEvent('download');await pg.click('#set-p-backup [data-a=export-data]');let d=await dl;
const testo=fs.readFileSync(await d.path(),'utf8'),f=JSON.parse(testo);
ok(d.suggestedFilename().startsWith('gymboard-backup-')&&d.suggestedFilename().endsWith('.json'),T+'nome del file '+d.suggestedFilename());
ok(f.gymboard==='backup-cifrato'&&f.kdf.giri>=300000&&!/Panca|Petto|81\.3|62\.5/.test(testo),T+'file cifrato: nessun dato leggibile');
const chiaro=await decifra(f,'segreta1-lunga').catch(()=>null);
ok(chiaro&&JSON.stringify(chiaro)===await E(()=>JSON.stringify(S)),T+'decifrato con la password (fuori dall\'app): uguale ai dati');
ok(await decifra(f,'sbagliata').then(()=>false,()=>true),T+'con un\'altra password non si apre');
await W(600);
ok(await E(()=>document.getElementById('set-bk-t').textContent==='Ultimo backup'),T+'"Ultimo backup" aggiornato');
const fp=__dirname+'/out/bk-cifrato-'+theme+'.json';fs.writeFileSync(fp,testo);
// ripristino sullo stesso telefono: niente password
await E(()=>{S.sessioni=[];S.peso=[];save();});
await pg.setInputFiles('#import-file-input',fp);await W(900);
ok(await open('mo-confirm')&&!(await open('mo-bkpw')),T+'stesso telefono: conferma del ripristino senza chiedere la password');
await pg.click('#confirm-ok');await W(500);
ok(await E(()=>S.sessioni.length===1&&S.peso.length===1&&S.peso[0].kg===81.3),T+'ripristinato');
// altro telefono: senza chiave salvata
await E(()=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));delete b.ck;delete b.cs;delete b.cg;localStorage.setItem('gymboard-backup',JSON.stringify(b));S.sessioni=[];save();closeMo();openSettings('backup');});await W(400);
await pg.setInputFiles('#import-file-input',fp);await W(600);
ok(await open('mo-bkpw')&&await E(()=>document.getElementById('bkpw-title').textContent==='Backup protetto'&&document.getElementById('bkpw-2-wrap').style.display==='none'&&document.getElementById('bkpw-ok').textContent==='Apri'),T+'altro telefono: chiede la password (un campo, "Apri")');
await pg.screenshot({path:__dirname+'/out/bkpw-apri-'+theme+'-'+w+'.png'});
await pg.fill('#bkpw-1','sbagliata');await pg.click('#bkpw-ok');await W(1500);
ok(/sbagliata/.test(await errTx())&&await open('mo-bkpw'),T+'password sbagliata: avviso, il foglio resta');
await pg.fill('#bkpw-1','segreta1-lunga');await pg.click('#bkpw-ok');await W(1600);
ok(await open('mo-confirm'),T+'password giusta: conferma del ripristino');
await pg.click('#confirm-ok');await W(500);
ok(await E(()=>S.sessioni.length===1&&S.sessioni[0].esercizi[0].serie[0].peso===62.5),T+'ripristinato con la password');
// la password resta per i prossimi backup (solo la chiave, come quando la si sceglie)
ok(await E(s=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));return !!b.ck&&b.cs===s&&!JSON.stringify(b).includes('segreta1-lunga');},f.kdf.sale)&&
  await E(()=>{closeMo();openSettings('backup');return document.getElementById('set-bk-pw-v').textContent;})==='Attiva',T+'dopo il ripristino con la password: Password "Attiva", sul telefono solo la chiave');
const f2=await E(async()=>JSON.parse(await _bkCifra(JSON.stringify({prova:1}))));
ok(JSON.stringify(await decifra(f2,'segreta1-lunga').catch(()=>null))==='{"prova":1}',T+'il backup successivo si apre con la stessa password');
// telefono dove si e' scelto di salvare senza password: la scelta resta
await E(()=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));delete b.ck;delete b.cs;delete b.cg;b.noPw=1;localStorage.setItem('gymboard-backup',JSON.stringify(b));S.sessioni=[];save();closeMo();openSettings('backup');});await W(400);
await pg.setInputFiles('#import-file-input',fp);await W(600);
await pg.fill('#bkpw-1','segreta1-lunga');await pg.click('#bkpw-ok');await W(1600);
await pg.click('#confirm-ok');await W(500);
ok(await E(()=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));return S.sessioni.length===1&&!b.ck&&b.noPw===1;}),T+'scelto "senza password" su questo telefono: ripristinato, la scelta resta');
// annulla sul foglio: torna alle Impostazioni (di nuovo come un altro telefono)
await E(()=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));delete b.noPw;localStorage.setItem('gymboard-backup',JSON.stringify(b));closeMo();openSettings('backup');});await W(300);
await pg.setInputFiles('#import-file-input',fp);await W(600);
await pg.click('#mo-bkpw .sh-l');await W(300);
ok(!(await open('mo-bkpw'))&&await open('mo-settings'),T+'Annulla: di nuovo in Backup');
// condivisione dell'iPhone (simulata): Salva in File
await E(()=>{window._cond=[];navigator.canShare=d=>!!(d.files&&d.files.length);navigator.share=d=>{window._cond.push(d.files[0]);return Promise.resolve();};
  const b=JSON.parse(localStorage.getItem('gymboard-backup'));b.ultimo=0;localStorage.setItem('gymboard-backup',JSON.stringify(b));});
await pg.click('[data-a=bk-pw]');await W(300);
await pg.fill('#bkpw-1','altra-pass');await pg.fill('#bkpw-2','altra-pass');await pg.click('#bkpw-ok');await W(2000);
const sync=await E(()=>{window._cond=[];document.querySelector('#set-p-backup [data-a=export-data]').click();return window._cond.length;});
ok(sync===1,T+'file preparato in anticipo: la condivisione si apre subito, dentro al tocco');
await W(300);
const c=await E(async()=>{const f=window._cond[0];return {n:f.name,t:f.type,j:JSON.parse(await f.text()).gymboard};});
ok(c.n.endsWith('.json')&&c.j==='backup-cifrato',T+'condiviso il file cifrato '+JSON.stringify(c));
ok(await E(()=>+JSON.parse(localStorage.getItem('gymboard-backup')).ultimo>0),T+'condiviso: backup segnato come fatto');
// dati cambiati: si prepara al tocco; se Safari rifiuta (troppo tardi), "Backup pronto" con Salva
await E(()=>{S.peso.push({data:'2026-11-30',kg:80.9});save();navigator.share=d=>{window._cond.push(d.files[0]);return window._cond.length>1?Promise.resolve():Promise.reject(new DOMException('no','NotAllowedError'));};window._cond=[];});
await pg.click('#set-p-backup [data-a=export-data]');await W(800);
ok(await open('mo-choice')&&await E(()=>document.getElementById('choice-title').textContent==='Backup pronto'),T+'condivisione rifiutata: "Backup pronto"');
await pg.click('#choice-acts button:first-child');await W(400);
ok(await E(()=>window._cond.length===2)&&await open('mo-settings'),T+'Salva: condiviso, Impostazioni di nuovo aperte');
const ultimo=await E(async()=>JSON.parse(await window._cond[1].text()));
ok(JSON.stringify(await decifra(ultimo,'altra-pass'))===await E(()=>JSON.stringify(S)),T+'con la pesata nuova, nuova password');
// condivisione annullata: non conta come backup
await E(()=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));b.ultimo=0;localStorage.setItem('gymboard-backup',JSON.stringify(b));navigator.share=()=>Promise.reject(new DOMException('x','AbortError'));});
await pg.click('#set-p-backup [data-a=export-data]');await W(600);
ok(await E(()=>!+JSON.parse(localStorage.getItem('gymboard-backup')).ultimo)&&!(await open('mo-choice')),T+'condivisione annullata: nessun backup segnato, nessun avviso');
// togli la password
await pg.click('[data-a=bk-pw]');await W(300);
ok(await E(()=>document.getElementById('bkpw-title').textContent==='Cambia password'&&document.getElementById('bkpw-togli').style.display===''),T+'con password: "Cambia password" e "Togli la password"');
await pg.click('#bkpw-togli');await W(300);
await pg.click('#choice-acts .destructive');await W(400);
ok(await open('mo-settings')&&await E(()=>document.getElementById('set-bk-pw-v').textContent)==='Nessuna',T+'tolta: "Nessuna"');
await E(()=>{window._cond=[];navigator.share=d=>{window._cond.push(d.files[0]);return Promise.resolve();};});
await pg.click('#set-p-backup [data-a=export-data]');await W(600);
ok(await E(async()=>{const f=window._cond[0];return !!f&&!!JSON.parse(await f.text()).programmi;}),T+'senza password: file normale, senza domanda');
// prima volta, nessuna password: "Scegli una password" porta al foglio e poi a "Backup pronto"
await E(()=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));delete b.noPw;localStorage.setItem('gymboard-backup',JSON.stringify(b));window._cond=[];});
await pg.click('#set-p-backup [data-a=export-data]');await W(400);
await pg.click('#choice-acts button:first-child');await W(400);
ok(await open('mo-bkpw'),T+'"Scegli una password": foglio della password');
await pg.fill('#bkpw-1','terza-pass');await pg.fill('#bkpw-2','terza-pass');await pg.click('#bkpw-ok');await W(2000);
ok(await open('mo-choice')&&await E(()=>document.getElementById('choice-title').textContent==='Backup pronto'),T+'poi "Backup pronto"');
await pg.click('#choice-acts button:first-child');await W(500);
ok(await E(async()=>{const f=window._cond[0];return !!f&&JSON.parse(await f.text()).gymboard==='backup-cifrato';})&&await open('mo-settings'),T+'salvato cifrato, di nuovo in Backup');
await pg.screenshot({path:__dirname+'/out/bk-panel-'+theme+'-'+w+'.png'});
// file non valido
await E(()=>{closeMo();openSettings('backup');});fs.writeFileSync(__dirname+'/out/bk-rotto.json','{"gymboard":"backup-cifrato","kdf":{"sale":"AAAA"},"iv":"AAAA","dati":"AAAA"}');
await pg.setInputFiles('#import-file-input',__dirname+'/out/bk-rotto.json');await W(500);
await pg.fill('#bkpw-1','qualcosa');await pg.click('#bkpw-ok');await W(800);
ok(/sbagliata/.test(await errTx()),T+'file rovinato: non si apre (avviso)');
await E(()=>_bkPwChiudi());
ok(errs.length===0,T+'nessun errore JS '+errs.join('|'));
await ctx.close();}
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
