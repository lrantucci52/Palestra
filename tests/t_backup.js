// Backup: "Ultimo backup" / "Nessun backup ancora", promemoria scritto (Home e Impostazioni) quando ci sono dati
// nuovi ed e' passata una settimana, notifica settimanale facoltativa (giorno scelto, 9:00) programmata sul server
// con la sola ora, annullata dopo il backup; apertura della sezione Backup dalla notifica.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const API='https://gymboard-push.lrantucci52.workers.dev';
const SUB={endpoint:'https://web.push.apple.com/prova',keys:{p256dh:'B'.repeat(87),auth:'A'.repeat(22)}};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:theme,timezoneId:'Europe/Rome',acceptDownloads:true});
const reqs=[];
await ctx.route(API+'/**',r=>{const q=r.request();reqs.push({path:new URL(q.url()).pathname,body:JSON.parse(q.postData()||'{}')});
  r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}',headers:{'access-control-allow-origin':'*'}});});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(sub=>{if(localStorage.getItem('gymboard-v1'))return;
  const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
  localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,notifMode:'gymboard'},
    scheda:[{id:'g1',nome:'A',colore:'#f97316',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8'}]}],
    sessioni:[{id:'s1',schedaId:'g1',data:d(12),durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',serie:[{peso:60,rep:'8',completata:true}]}]}],peso:[]}));
  localStorage.setItem('gymboard-push',JSON.stringify(sub));},SUB);
await pg.goto(APP);await pg.waitForTimeout(2200);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),T=theme+': ';
const bk=()=>E(()=>JSON.parse(localStorage.getItem('gymboard-backup')||'{}'));
const home=()=>E(()=>(document.querySelector('#home-bk .home-bk')||{}).textContent||'');

// 1. mai fatto un backup: si conta dal primo allenamento (12 giorni fa)
ok(/Nessun backup ancora/.test(await home()),T+'mai fatto, primo allenamento 12 giorni fa: riga discreta in Home ("Nessun backup ancora")');
ok(reqs.length===0,T+'notifica spenta di base: nessuna richiesta al server');
ok(/Salva$/.test(await home()),T+'la riga ha il tasto "Salva"');
await pg.click('#home-bk .home-bk');await W(400);
ok(await E(()=>document.getElementById('mo-choice').classList.contains('open')&&document.getElementById('choice-title').textContent==='Proteggere il backup?'),T+'tocco sulla riga, nessuna password: chiede se proteggere il backup');
await pg.click('#choice-acts .cancel');await W(300);
await E(()=>openSettings('backup'));await W(400);
ok(await E(()=>document.getElementById('mo-settings').classList.contains('open')&&document.getElementById('set-p-backup').classList.contains('on')),T+'Impostazioni › Backup');
ok(await E(()=>document.getElementById('set-bk-t').textContent==='Nessun backup ancora'&&document.getElementById('set-bk-v').textContent===''&&!document.getElementById('set-bk-s').hidden),T+'Backup: "Nessun backup ancora" e "Dati nuovi da salvare"');
ok(await E(()=>!document.getElementById('set-bk-notifica').checked&&document.getElementById('set-bk-giorno-row').style.display==='none'),T+'notifica spenta di base, il giorno compare solo accendendola');
// 2. accendo la notifica, scelgo il giorno: richiesta con la sola ora, alle 9 di quel giorno
await pg.click('#set-p-backup .sw');await W(150);
ok(await E(()=>document.getElementById('set-bk-giorno-row').style.display===''&&document.getElementById('set-bk-giorno').value==='1'),T+'accesa: compare "Giorno" (lunedi\' di base)');
await E(()=>{document.getElementById('set-bk-giorno').value='3';saveSettings();});await W(1500);
const r1=reqs[reqs.length-1]||{body:{}};
const quando=await E(at=>{const d=new Date(at);return [d.getDay(),d.getHours(),d.getMinutes(),at>Date.now(),at-Date.now()<=7*864e5+60000];},r1.body.at||0);
ok(r1.path==='/schedule'&&r1.body.slot==='backup'&&JSON.stringify(Object.keys(r1.body).sort())==='["at","poi","slot","sub"]',T+'al server solo iscrizione, "backup" e orari: niente scheda, pesi o storico ('+Object.keys(r1.body).join(',')+')');
const rip=await E(([at,poi])=>poi.map((t,i)=>{const d=new Date(t);return d.getDay()===3&&d.getHours()===9&&d.getMinutes()===0&&Math.round((t-(i?poi[i-1]:at))/864e5)===7;}),[r1.body.at||0,r1.body.poi||[]]);
ok(rip.length===3&&rip.every(x=>x),T+'se ignorato si ripete per 3 settimane, sempre mercoledi\' alle 9 '+JSON.stringify(rip));
ok(quando[0]===3&&quando[1]===9&&quando[2]===0&&quando[3]&&quando[4],T+'programmata il prossimo mercoledi\' alle 9:00 (ora del telefono) '+JSON.stringify(quando));
ok((await bk()).push===r1.body.at,T+'ora programmata ricordata sul telefono');
const n1=reqs.length;await E(()=>{_bkPush();});await W(400);
ok(reqs.length===n1,T+'nulla di nuovo: nessuna richiesta ripetuta');
// 3. backup fatto: data visibile, riga sparita, notifica annullata
await E(()=>{closeMo();openSettings('backup');});await W(300);
await pg.click('#set-p-backup [data-a=export-data]');await W(400);
const dl=pg.waitForEvent('download');await pg.click('#choice-acts button:nth-child(2)');await dl;await W(1200);
ok(await E(()=>document.getElementById('mo-settings').classList.contains('open')&&JSON.parse(localStorage.getItem('gymboard-backup')).noPw===1),T+'"Salva senza password": scaricato, Impostazioni ancora aperte, non lo chiede piu\'');
ok(await E(()=>document.getElementById('set-bk-t').textContent==='Ultimo backup'&&/^\d{1,2} [a-z]{3} \d{4}$/.test(document.getElementById('set-bk-v').textContent)&&document.getElementById('set-bk-s').hidden),T+'dopo il backup: "Ultimo backup" con la data ('+await E(()=>document.getElementById('set-bk-v').textContent)+')');
ok(reqs[reqs.length-1].path==='/cancel'&&reqs[reqs.length-1].body.slot==='backup'&&(await bk()).push===0,T+'notifica annullata sul server');
await E(()=>{closeMo();go('home');});await W(200);
ok(await home()==='',T+'Home: nessuna riga');
// 4. dati nuovi ma backup recente: nessun promemoria; un cambio solo di interfaccia non conta
await E(()=>{S.settings.giorniChiusi={g1:true};save();});await W(1200);
ok((await E(()=>_bkStato().nuovi))===false,T+'cambio solo d\'interfaccia (giorno chiuso): non sono dati nuovi');
await E(()=>{document.getElementById('peso-quick').value='80';addPeso(1);});await W(1300);
let st=await E(()=>_bkStato());
ok(st.nuovi&&!st.dovuto&&await home()==='',T+'pesata nuova, backup di oggi: dati nuovi ma nessun promemoria');
ok(reqs[reqs.length-1].path==='/schedule',T+'notifica riprogrammata per quando sara\' passata una settimana');
const at2=reqs[reqs.length-1].body.at;
ok(await E(at=>at>=+JSON.parse(localStorage.getItem('gymboard-backup')).ultimo+7*864e5&&new Date(at).getDay()===3&&new Date(at).getHours()===9,at2),T+'non prima di una settimana dall\'ultimo backup, sempre mercoledi\' alle 9');
// 5. ultimo backup 9 giorni fa con dati nuovi: promemoria scritto
await E(()=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));b.ultimo=Date.now()-9*864e5;localStorage.setItem('gymboard-backup',JSON.stringify(b));renderHome();});
ok(/Dati nuovi da salvare/.test(await home()),T+'ultimo backup 9 giorni fa e dati nuovi: "Dati nuovi da salvare"');
// 6. stessi dati di un backup vecchio: niente promemoria
await E(()=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));b.imp=_bkImpronta();localStorage.setItem('gymboard-backup',JSON.stringify(b));renderHome();});
ok(await home()===''&&!(await E(()=>_bkStato().dovuto)),T+'nessun dato nuovo dall\'ultimo backup (anche se vecchio): niente promemoria');
// 7. giorno e ora: casi limite (ora del telefono, cambio dell'ora legale)
const g=await E(()=>{const f=(s,dow)=>{const t=_bkProssimo(new Date(s).getTime(),dow),d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()+' '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');};
  return [f('2026-12-07T08:00:00',1),f('2026-12-07T09:30:00',1),f('2026-12-06T22:00:00',1),f('2027-03-24T12:00:00',1),f('2027-10-30T12:00:00',0),f('2026-12-09T08:59:00',3)];});
ok(JSON.stringify(g)==='["2026-12-7 9:00","2026-12-14 9:00","2026-12-7 9:00","2027-3-29 9:00","2027-10-31 9:00","2026-12-9 9:00"]',T+'prossimo giorno scelto alle 9: stesso giorno prima delle 9, settimana dopo se passate, anche col cambio dell\'ora legale '+JSON.stringify(g));
// 8. apertura dalla notifica: #backup all'avvio e messaggio dal service worker con GymBoard aperta
await E(()=>{closeMo();navigator.serviceWorker&&navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{gymboard:'apri-backup'}}));});await W(500);
ok(await E(()=>document.getElementById('mo-settings').classList.contains('open')&&document.getElementById('set-p-backup').classList.contains('on')),T+'tocco sulla notifica con GymBoard aperta: sezione Backup');
await E(()=>closeMo());await pg.goto(APP+'#backup');await W(900);
ok(await E(()=>document.getElementById('set-p-backup').classList.contains('on')&&document.getElementById('mo-settings').classList.contains('open')&&location.hash===''),T+'aperta dalla notifica (#backup): sezione Backup, indirizzo ripulito');
// 9. notifica spenta: annullata; iscrizione assente: nessuna richiesta
await E(()=>{const b=JSON.parse(localStorage.getItem('gymboard-backup'));b.imp='altro';localStorage.setItem('gymboard-backup',JSON.stringify(b));});
await E(()=>{S.settings.backupNotifica=true;_bkPush();});await W(500);
const nPrima=reqs.length;
await E(()=>{openSettings('backup');document.getElementById('set-bk-notifica').checked=false;saveSettings();});await W(1500);
ok(reqs.length>nPrima&&reqs[reqs.length-1].path==='/cancel',T+'notifica spenta: annullata sul server');
await E(()=>{localStorage.removeItem('gymboard-push');S.settings.backupNotifica=true;});const nSub=reqs.length;await E(()=>_bkPush());await W(400);
ok(reqs.length===nSub,T+'senza notifiche GymBoard attive: nessuna richiesta');
await E(()=>openSettings('backup'));await W(300);
ok(await E(()=>!document.getElementById('set-bk-push').hidden),T+'e un avviso spiega di attivarle in Suono e notifiche');
await pg.screenshot({path:__dirname+'/out/backup-'+theme+'.png'});
ok(errs.length===0,T+'nessun errore JS '+errs.join('|'));
await ctx.close();}
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
