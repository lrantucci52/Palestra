// Verifica funzionale completa di GymBoard (primo avvio -> allenamento -> storico -> scheda -> impostazioni -> backup)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const fs=require('fs');
let pass=0,fail=0;const results=[];
function ok(cond,msg){if(cond){pass++;results.push('  ok   '+msg);}else{fail++;results.push('  FAIL '+msg);}}
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true,hasTouch:true,colorScheme:'dark'});
  const ntfy=[];
  await ctx.route('https://ntfy.sh/**',r=>{const q=r.request();ntfy.push(q.method()+' '+q.url().replace('https://ntfy.sh',''));r.fulfill({status:200,body:'{}',headers:{'access-control-allow-origin':'*'}});});
  const pg=await ctx.newPage();const errs=[];
  pg.on('pageerror',e=>errs.push('pageerror: '+e.message));
  pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text());});
  pg.on('dialog',d=>d.accept());
  const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
  const url=APP;

  // ── 1. Primo avvio, app vuota ──
  await pg.goto(url);await W(600);
  ok(await E(()=>getScheda().length===0&&S.sessioni.length===0&&/Crea la tua scheda/.test(document.getElementById('pg-home').textContent)),'primo avvio: nessuna scheda d\'esempio (la crea l\'utente), nessuna sessione');
  // schermata di benvenuto (prima apertura): si chiude con Salta
  ok(await E(()=>!document.getElementById('benvenuto').hidden),'primo avvio: schermata di benvenuto');
  await E(()=>bvVai(0));await W(200);await pg.click('#bv-salta');await W(450);
  ok(await E(()=>!document.getElementById('benvenuto').hidden&&_bvN===1),'Salta senza livello: prima si sceglie il livello');
  await pg.click('.bv-livopt[data-liv="avanzato"]');await pg.click('#bv-salta');await W(450);
  ok(await E(()=>document.getElementById('benvenuto').hidden&&S.settings.restTimer===90&&S.settings.livello==='avanzato'),'Salta: chiusa, valori di base, livello Avanzato');
  // da qui: una scheda di tre giorni, come se l'avesse creata l'utente
  await E(s=>{getScheda().push(...s);migrateEsDb();save();renderAll();},require('./scheda_prova').SCHEDA);   // (esercizi anche nell'elenco salvato, come creandoli)await W(300);
  ok(await E(()=>document.querySelector('#home-widgets .wg').dataset.w==='prossimo'&&document.querySelector('.wg-prossimo .wg-un-t').textContent===getScheda()[0].nome&&!!document.querySelector('.wg-prossimo .wg-go')),'Home: per primo "Prossimo allenamento", con il primo giorno e il grande Inizia');
  ok(await E(()=>!document.querySelector('.wg-settimana')&&document.querySelectorAll('.wg-giorni .wd.on').length===0),'Home: "Allenamenti" spento di base; nessun allenamento ancora fatto questa settimana');
  ok(await E(()=>document.documentElement.getAttribute('data-theme')==='dark'&&localStorage.getItem('gymboard-theme')===null),'tema automatico di default: iPhone scuro -> app scura');
  await pg.emulateMedia({colorScheme:'light'});await W(150);
  ok(await E(()=>document.documentElement.getAttribute('data-theme')==='light'),'tema automatico: l\'iPhone passa al chiaro -> l\'app lo segue');
  await pg.emulateMedia({colorScheme:'dark'});await W(150);

  // ── 2. Allenamento ──
  await pg.click('.wg-prossimo .wg-go');await W(300);
  ok(await E(()=>!!_sess&&_sess.schedaId===getScheda()[0].id&&document.getElementById('pg-session').classList.contains('on')),'allenamento avviato dal pulsante principale (Inizia)');
  ok(await E(()=>localStorage.getItem('gymboard-active')!==null),'salvataggio automatico attivo');
  await pg.fill('#set-row-0-0 .set-inp >> nth=0','60');await pg.fill('#set-row-0-0 .set-inp >> nth=1','8');
  await pg.click('#set-row-0-0 .set-chk');await W(300);
  ok(await E(()=>_sess.esercizi[0].serie[0].completata&&+_sess.esercizi[0].serie[0].peso===60&&_sess.esercizi[0].serie[0].rep==='8'),'serie 1 registrata (60 kg x 8)');
  ok(await E(()=>_restRunning&&_exTimers[0].running&&document.querySelector('[data-a="rest-toggle"]').textContent==='Pausa'),'timer di recupero partito e pulsante "Pausa"');
  ok(ntfy.length===0,'app aperta: nessuna richiesta a ntfy (nessun canale impostato)');
  await pg.click('[data-a="rest-plus"]');await W(150);
  ok(await E(()=>_exTimers[0].sec>=100),'+15 s sul recupero');
  await pg.click('[data-a="rest-toggle"]');await W(150);
  ok(await E(()=>!_exTimers[0].running&&document.querySelector('[data-a="rest-toggle"]').textContent==='Riprendi'),'pausa del recupero');
  await pg.click('[data-a="rest-skip"]');await W(150);
  ok(await E(()=>_exTimers[0].sec===0&&!_restRunning),'salta recupero');
  // serie senza peso: avviso dell'app (non quello del browser)
  await E(()=>toggleSet(0,3));await W(250);
  ok(await E(()=>document.getElementById('mo-choice').classList.contains('open')&&!_sess.esercizi[0].serie[3].completata),'serie senza peso: avviso "Manca il peso"');
  await pg.click('#choice-acts button.cancel');await W(250);
  ok(await E(()=>!_sess.esercizi[0].serie[3].completata),'avviso: Annulla non segna la serie');
  await E(()=>toggleSet(0,3));await W(250);
  await pg.click('#choice-acts button >> nth=0');await W(300);
  ok(await E(()=>_sess.esercizi[0].serie[3].completata),'avviso: "Segna come fatta" segna la serie');
  await E(()=>{toggleSet(0,3,true);restSkip();});await W(150);
  // serie di riscaldamento (Aggiungi serie › Serie di riscaldamento: niente piu' "W" nelle serie di lavoro), aggiungi serie
  ok(await E(()=>!document.querySelector('#sess-es-0 .set-w')&&!document.querySelector('#sess-es-0 [id^="wb-"]')),'serie di lavoro senza il pulsante W');
  await pg.click('#sess-es-0 [data-a="add-set"]');await W(250);await pg.click('#choice-acts button >> text=/^Serie di riscaldamento$/');await W(250);
  ok(await E(()=>(_sess.esercizi[0].warmupSerie||[]).length===1&&!!document.getElementById('wu-row-0-0')&&_sess.esercizi[0].serie.length===4),'serie di riscaldamento aggiunta sopra le serie di lavoro');
  await pg.click('#sess-es-0 [data-a="add-set"]');await W(250);await pg.click('#choice-acts button >> text=/^Serie$/');await W(250);
  ok(await E(()=>_sess.esercizi[0].serie.length===5),'aggiungi serie');
  // modifica esercizio in sessione: dropset + riscaldamento + contrazione
  await pg.click('#sess-es-1 [data-a="sess-edit-es"]');await W(300);
  await E(()=>{const c=document.getElementById('es-dropset');c.checked=true;toggleDropsetUI(c);const w=document.getElementById('es-warmup');w.checked=true;toggleWarmupUI(w);document.getElementById('es-warmup-rep').value='12';const p=document.getElementById('es-contr-peak');p.checked=true;togglePeakUI(p);});
  await pg.click('#mo-esercizio .sh-r');await W(400);
  ok(await E(()=>{const e=_sess.esercizi[1];return e.dropset&&e.serie[0].drops.length===2&&e.warmupSerie.length===2&&e.contrPeakConfig[0].enabled===true;}),'modifica in allenamento: dropset, riscaldamento e contrazione applicati');
  ok(await E(()=>document.querySelectorAll('#sess-es-1 .drop-row').length>=2&&document.querySelectorAll('#sess-es-1 .wu-row').length===2),'righe di drop e riscaldamento visibili');
  // aggiungi esercizio al volo
  await E(()=>openFlyExercise());await W(200);
  await pg.fill('#es-nome','Croci ai cavi');await pg.fill('#es-serie','2');await pg.fill('#es-rep','10');
  ok(await pg.inputValue('#es-recupero')===await E(()=>String(S.settings.restTimer))&&await E(()=>document.getElementById('es-adv-section').style.display==='none'),'esercizio al volo: recupero predefinito scritto con il suo tempo, opzioni avanzate chiuse');
  await pg.selectOption('#es-recupero','45');
  await pg.click('#mo-esercizio .sh-r');await W(400);
  ok(await E(()=>_sess.esercizi[_sess.esercizi.length-1].nome==='Croci ai cavi'&&_sess.esercizi[_sess.esercizi.length-1].serie.length===2),'esercizio aggiunto al volo');
  // superset: il recupero parte dopo entrambi e usa il piu' lungo
  await E(()=>{var a=_sess.esercizi[2],b2=_sess.esercizi[3];a.supersetGroup='T';b2.supersetGroup='T';a.recupero=60;b2.recupero=120;restSkip();});
  await E(()=>{updSet(2,0,'peso','10');toggleSet(2,0);});await W(150);
  ok(await E(()=>!(_exTimers[2]&&_exTimers[2].running)),'superset: dopo il primo esercizio il recupero non parte');
  await E(()=>{updSet(3,0,'peso','10');toggleSet(3,0);});await W(150);
  ok(await E(()=>_exTimers[3]&&_exTimers[3].running&&_exTimers[3].total===120),'superset: dopo il secondo parte il recupero piu\' lungo (120 s)');
  await E(()=>restSkip());await W(100);
  // ntfy: l'avviso si programma appena parte il recupero (con l'app aperta), mai cancellazioni
  await E(()=>{S.settings.ntfyTopic='test-canale';});
  await E(()=>{toggleSet(0,2,true);});await W(300);
  ok(ntfy.length===1&&/^POST \/test-canale\/gymboard-timer\?delay=\d+&title=GymBoard&priority=5$/.test(ntfy[0]),'ntfy: inizio recupero con app aperta -> avviso con suono programmato subito');
  const nH=ntfy.length;
  await E(()=>{Object.defineProperty(document,'visibilityState',{get:()=>'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});await W(200);
  await E(()=>{Object.defineProperty(document,'visibilityState',{get:()=>'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'));});await W(200);
  ok(ntfy.length===nH,'ntfy: blocco e ritorno -> nessuna richiesta (avviso gia\' sul server)');
  await E(()=>restSkip());await W(300);
  ok(/priority=1$/.test(ntfy[ntfy.length-1])&&!ntfy.some(x=>x.includes('/delete')),'ntfy: skip -> avviso reso silenzioso, nessuna cancellazione');
  // fine -> indietro -> la sessione continua
  const t0=await E(()=>_sessSec);
  await pg.click('.s-nav [data-a="end-session"]');await W(300);
  ok(await E(()=>document.getElementById('mo-session-end').classList.contains('open')),'riepilogo di fine allenamento aperto');
  await pg.fill('#session-note','Ottimo allenamento');
  await pg.click('#mo-session-end .sh-l');await W(1300);
  ok(await E(()=>!!_sess&&localStorage.getItem('gymboard-active')!==null),'"Indietro": allenamento ancora attivo e salvato');
  ok(await E(t=>_sessSec>t,t0),'"Indietro": il cronometro continua');
  await pg.click('.s-nav [data-a="end-session"]');await W(300);
  ok(await pg.inputValue('#session-note')==='Ottimo allenamento','la nota non si perde tornando indietro');
  await pg.click('#mo-session-end .sh-r');await W(500);
  ok(await E(()=>S.sessioni.length===1&&S.sessioni[0].note==='Ottimo allenamento'&&!_sess),'allenamento salvato con la nota');
  ok(await E(()=>localStorage.getItem('gymboard-active')===null),'salvataggio automatico ripulito');
  ok(await E(()=>curPage==='storico'&&document.querySelectorAll('#storico-list .row').length===1),'vai allo storico: 1 allenamento');
  await pg.click('#storico-list .row');await W(300);
  ok(await E(()=>{const ss=S.sessioni[0];let n=0;ss.esercizi.forEach(e=>{(e.warmupSerie||[]).forEach(w=>{if(w.completata)n++;});e.serie.forEach(z=>{if(z.completata){n++;(z.drops||[]).forEach(d=>{if(d.completata)n++;});}});});
    return document.getElementById('mo-storico-detail').classList.contains('open')&&n>0&&document.querySelectorAll('#storico-detail-content .det-row').length===n;}),'dettaglio aperto: tante righe quante le serie fatte salvate');
  ok(await E(()=>document.querySelector('#storico-detail-content .det-kg').textContent==='60 kg'&&document.querySelector('#storico-detail-content .det-note').textContent==='Ottimo allenamento'),'dettaglio: peso 60 kg e nota corretti');
  await pg.click('#mo-storico-detail .sh-r');await W(300);

  // ── 3. Home dopo l'allenamento (cache ordinamento) ──
  await E(()=>go('home'));await W(200);
  ok(await E(()=>document.querySelectorAll('.wg-giorni .wd.on').length===1&&!!document.querySelector('.wg-giorni .wd.oggi.on')),'Home: giorno fatto questa settimana segnato');
  ok(await E(()=>document.querySelector('.wg-riepilogo .t-wk .wg-tile-v').textContent==='1'&&document.querySelector('.wg-prossimo .wg-un-t').textContent===getScheda()[1].nome),'Home: 1 allenamento questa settimana, il prossimo e\' il secondo giorno');

  // ── 4. Scheda ──
  await E(()=>go('scheda'));await W(200);
  await pg.click('#pg-scheda .ph [data-a="add-scheda"]');await W(300);   // "+": Nuovo giorno / Nuovo programma
  await pg.click('#choice-acts button:nth-child(1)');await W(300);
  await pg.fill('#g-nome','Giorno D — Full');await pg.click('#g-cpc .co[data-c="#10b981"]');
  await pg.click('#mo-giorno .sh-r');await W(400);
  ok(await E(()=>getScheda().length===4&&getScheda()[3].colore==='#10b981'),'nuovo giorno con colore verde');
  await E(()=>openGiorno(getScheda()[3].id));await W(200);
  ok(await E(()=>document.querySelector('#g-cpc .co.sel').dataset.c==='#10b981'),'riaprendo il giorno il colore resta selezionato (bug corretto)');
  await pg.click('#mo-giorno .sh-r');await W(400);
  ok(await E(()=>getScheda()[3].colore==='#10b981'),'salvando di nuovo il colore non torna arancione');
  const firstName=await E(()=>getScheda()[0].esercizi[0].nome);
  await E(()=>openGiorno(getScheda()[0].id));await W(450);
  const pos=await E(()=>{const rows=document.querySelectorAll('#gio-list .ex-row');const a=rows[0].getBoundingClientRect(),c=rows[2].getBoundingClientRect();return {x:a.left+40,y:a.top+a.height/2,ty:c.top+c.height*0.75};});
  await E(p=>{const row=document.querySelector('#gio-list .ex-row');
    const T=(y)=>new Touch({identifier:1,target:row,clientX:p.x,clientY:y});
    row.dispatchEvent(new TouchEvent('touchstart',{touches:[T(p.y)],changedTouches:[T(p.y)],bubbles:true,cancelable:true}));},pos);
  await W(600);
  ok(await E(()=>!!document.querySelector('.sd-ghost')),'tieni premuto: l\'esercizio si solleva');
  await E(p=>{const row=document.querySelector('.sd-src');const T=(y)=>new Touch({identifier:1,target:row,clientX:p.x,clientY:y});
    for(let k=1;k<=6;k++){const y=p.y+(p.ty-p.y)*k/6;document.getElementById('gio-list').dispatchEvent(new TouchEvent('touchmove',{touches:[T(y)],changedTouches:[T(y)],bubbles:true,cancelable:true}));}
    document.getElementById('gio-list').dispatchEvent(new TouchEvent('touchend',{touches:[],changedTouches:[T(p.ty)],bubbles:true,cancelable:true}));},pos);
  await W(150);
  ok(await E(n=>getScheda()[0].esercizi[2].nome===n&&!document.querySelector('.sd-ghost'),firstName),'trascinamento: esercizio spostato in terza posizione');
  await E(()=>document.querySelectorAll('#gio-list .ex-row')[0].click());await W(200);
  ok(await E(()=>!document.getElementById('mo-esercizio').classList.contains('open')),'dopo il trascinamento il dito non apre l\'esercizio');
  await W(700);await pg.click('#mo-giorno .sh-r');await W(400);
  ok(await E(n=>!document.querySelector('.mo.open')&&getScheda()[0].esercizi[2].nome===n,firstName),'Salva: giorno chiuso, ordine tenuto');
  await E(()=>openEsercizio(getScheda()[0].id,getScheda()[0].esercizi[0].id));await W(200);
  await pg.click('#es-del-btn');await W(300);
  ok(await E(()=>getScheda()[0].esercizi.length===4&&document.getElementById('undo-bar').style.display==='block'),'esercizio eliminato, barra "Annulla" visibile');
  await pg.click('#undo-bar .undo-btn');await W(300);
  ok(await E(()=>getScheda()[0].esercizi.length===5),'annulla eliminazione');

  // recupero dei nuovi esercizi: di base quello delle Impostazioni, scritto con il suo tempo (v66); si salva senza sceglierlo
  await E(()=>openEsercizio(getScheda()[0].id,''));await W(250);
  ok(await E(()=>document.getElementById('es-recupero').selectedOptions[0].textContent===fmtDur(S.settings.restTimer))&&/^30 s\|45 s\|1 min\|.*1:30.*\|2 min\|3 min\|4 min$/.test(await E(()=>[...document.getElementById('es-recupero').options].map(o=>o.textContent).join('|'))),'nuovo esercizio: recupero delle Impostazioni con il suo tempo, tempi scritti come altrove');
  await pg.fill('#es-nome','Dip');await pg.fill('#es-serie','4');await pg.fill('#es-rep','10');await pg.click('#mo-esercizio .sh-r');await W(400);
  ok(await E(()=>!document.getElementById('mo-esercizio').classList.contains('open')&&getScheda()[0].esercizi.some(e=>e.nome==='Dip'&&!e.recupero)),'senza toccare il recupero si salva (come nelle impostazioni)');
  await E(()=>{const g=getScheda()[0];openEsercizio(g.id,g.esercizi.find(e=>e.nome==='Dip').id);});await W(250);
  await pg.selectOption('#es-recupero','60');await pg.click('#mo-esercizio .sh-r');await W(400);
  ok(await E(()=>getScheda()[0].esercizi.some(e=>e.nome==='Dip'&&e.recupero===60)),'con il recupero scelto salva');
  await E(()=>{const g=getScheda()[0];openEsercizio(g.id,g.esercizi.find(e=>e.nome==='Panca Inclinata').id);});await W(200);
  ok(await E(()=>_recLeggi()===0&&document.getElementById('es-recupero').value===String(S.settings.restTimer)),'esercizio esistente: mantiene il suo recupero');
  await E(()=>closeMo());await W(250);
  // eliminare un giorno con allenamenti: scelta dell'utente
  const gA=await E(()=>S.sessioni[0].schedaId);
  await E(id=>delGiorno(id),gA);await W(250);
  ok(await E(()=>document.getElementById('mo-choice').classList.contains('open')&&document.querySelectorAll('#choice-acts button').length===3),'elimina giorno con storico: 3 scelte');
  await pg.click('#choice-acts button >> nth=0');await W(300);
  ok(await E(id=>!giornoById(id)&&S.sessioni.length===1,gA),'"Elimina solo il giorno": lo storico resta');
  await pg.click('#undo-bar .undo-btn');await W(300);
  ok(await E(id=>!!giornoById(id),gA),'annulla: il giorno torna');
  await E(id=>delGiorno(id),gA);await W(250);
  await pg.click('#choice-acts button >> nth=1');await W(300);
  ok(await E(id=>!giornoById(id)&&S.sessioni.length===0,gA),'"Elimina giorno e storico": spariscono entrambi');
  await pg.click('#undo-bar .undo-btn');await W(300);
  ok(await E(id=>!!giornoById(id)&&S.sessioni.length===1,gA),'annulla: tornano giorno e storico');

  // ── 5. Programmi ──
  await pg.click('#prog-bar-wrap .row');await W(300);
  await pg.click('#mo-programmi [data-a="add-programma"]');await W(400);
  await pg.fill('#new-prog-nome','Forza');await pg.click('#mo-new-prog .sh-r');await W(400);
  ok(await E(()=>!document.getElementById('mo-choice').classList.contains('open')),'nuovo programma: nessuna domanda (record e grafici si scelgono nel foglio, di base solo da questo)');
  ok(await E(()=>S.programmi.length===2&&getScheda().length===0&&S.programmi[1].storico==='proprio'),'nuovo programma creato e attivo (vuoto, storico da zero)');
  ok(await E(()=>document.getElementById('home-prog-badge')!==null),'badge programma presente');
  await E(()=>{openProgrammi();});await W(200);
  await pg.click('#prog-list-mo .row >> nth=0');await W(300);
  ok(await E(()=>getScheda().length===4),'torna al primo programma');

  // ── 6. Impostazioni, tema, peso ──
  await E(()=>{closeMo();go('home');});await W(250);
  await pg.click('.bn-item[data-a="open-settings"]');await W(300);
  ok(await E(()=>document.querySelector('#set-main.on')&&!document.querySelector('#set-p-profilo.on')&&document.getElementById('set-sh-t').textContent==='Impostazioni'),'Impostazioni: si aprono sulle categorie');
  await pg.click('#set-main [data-id="profilo"]');await W(350);
  ok(await E(()=>document.querySelector('#set-p-profilo.on')&&document.getElementById('set-sh-t').textContent==='Profilo'&&document.getElementById('set-sh-l').dataset.a==='set-back'),'Profilo: pagina aperta, titolo e "Impostazioni" per tornare');
  await pg.fill('#set-nome','Luca');await pg.fill('#set-altezza','180');
  await pg.click('#set-sh-l');await W(350);
  ok(await E(()=>document.querySelector('#set-main.on')&&document.getElementById('set-prof-n').textContent==='Luca'&&S.settings.nome!=='Luca'),'tornati alle categorie: il nome appare accanto a Profilo (non ancora salvato)');
  await pg.click('#mo-settings .sh-r');await W(400);
  ok(await E(()=>S.settings.nome==='Luca'&&S.settings.altezza===180&&document.getElementById('home-title').textContent==='Ciao, Luca'),'impostazioni salvate, saluto aggiornato');
  await pg.fill('#peso-quick','78.4');await pg.click('.wg-peso .hp-add .btn');await W(300);
  ok(await E(()=>S.peso.length===1&&S.peso[0].kg===78.4),'pesata salvata');
  await E(()=>go('peso'));await W(200);ok(await E(()=>document.querySelector('#peso-page .imc-bar')!==null),'IMC mostrato nella pagina Peso (altezza impostata)');await E(()=>go('home'));await W(200);
  await E(()=>setThemeMode('light'));await W(150);
  ok(await E(()=>localStorage.getItem('gymboard-theme')==='light'&&document.documentElement.getAttribute('data-theme')==='light'),'tema chiaro scelto e salvato');
  await pg.emulateMedia({colorScheme:'dark'});await W(100);
  ok(await E(()=>document.documentElement.getAttribute('data-theme')==='light'),'tema scelto a mano: non cambia con l\'iPhone');

  // esercizio tolto dall'elenco salvato con storico: scelta dell'utente
  const exName=await E(()=>S.sessioni[0].esercizi[0].nome);
  await E(n=>{openSettings();renderEsDb();delEsDb(n);},exName);await W(150);
  await pg.click('#mo-settings .sh-r');await W(300);
  ok(await E(()=>document.getElementById('mo-choice').classList.contains('open')),'esercizio tolto con storico: domanda all\'utente');
  await pg.click('#choice-acts button.cancel');await W(300);
  ok(await E(n=>S.sessioni[0].esercizi.some(e=>e.nome===n)&&!S.esDb.some(x=>x.toLowerCase()===n.toLowerCase()),exName),'"Tieni lo storico": serie conservate, nome fuori dall\'elenco');
  await E(()=>{load();migrateEsDb();});
  ok(await E(n=>!S.esDb.some(x=>x.toLowerCase()===n.toLowerCase()),exName),'alla riapertura il nome tolto non ricompare');
  await E(()=>{closeMo();go('home');});await W(250);

  // ── 7. Progressi ──
  await E(()=>go('progressi'));await W(400);
  ok(await E(()=>document.getElementById('prog-sel').value.length>0&&!!progChart),'Progressi: esercizio con dati selezionato e grafico creato');
  for(const t of ['volume','frequenza','1rm','heatmap']){await pg.click(`.p-tab[data-ptab="${t}"]`);await W(250);}
  ok(await E(()=>!!volChart&&!!freqChart&&document.querySelector('#prog-heatmap .cal-g')!==null),'Progressi: volume, frequenza e calendario resi');
  await E(()=>calPrev());await W(100);
  ok(await E(()=>document.querySelector('#prog-heatmap .cal-m').textContent.length>0),'calendario: mese precedente');

  // ── 8. Backup e ripristino ──
  const [dl]=await Promise.all([pg.waitForEvent('download'),E(()=>{const k='gymboard-backup',b=JSON.parse(localStorage.getItem(k)||'{}');b.noPw=1;localStorage.setItem(k,JSON.stringify(b));exportData();})]);
  const backup=fs.readFileSync(await dl.path(),'utf8');
  ok(JSON.parse(backup).peso.length===1,'backup scaricato con le pesate');
  await E(()=>{S.peso=[];S.pr={};save();});
  await pg.setInputFiles('#import-file-input',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(backup)});await W(300);
  await pg.click('#confirm-ok');await W(400);
  ok(await E(()=>S.peso.length===1&&S.sessioni.length===1&&Object.keys(S.pr).length>0),'ripristino: pesate, sessioni e record tornano');

  // ── 9. Ripresa dopo chiusura improvvisa ──
  await E(()=>{closeMo();go('home');startSession(getScheda()[1].id);updSet(0,0,'peso','50');toggleSet(0,0);quickSaveSession();});await W(200);
  // app riaperta (come gli altri test: con file:// Chromium a volte perde la memoria locale ricaricando la pagina)
  await E(()=>{clearInterval(_autoSaveInterval);_stopSessionTicker();_sess=null;S=null;load();renderAll();document.getElementById('pg-session').classList.remove('on');
    document.getElementById('session-content').innerHTML='';_checkRecovery();});await W(600);
  ok(await E(()=>document.getElementById('recovery-banner')!==null),'riapertura: proposta di riprendere l\'allenamento');
  await pg.click('#rec-yes');await W(300);
  ok(await E(()=>!!_sess&&_sess.esercizi[0].serie[0].completata),'allenamento ripreso con la serie fatta');
  ok(await E(()=>document.documentElement.getAttribute('data-theme')==='light'),'tema chiaro mantenuto dopo la riapertura');

  // ── 10. Conferma eliminazione sessione + annulla ──
  await E(()=>{_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();go('storico');});await W(200);
  const sid=await E(()=>S.sessioni[0].id);
  await E(id=>delSessione(id),sid);await W(200);
  ok(await E(()=>document.getElementById('mo-confirm').classList.contains('open')),'conferma di eliminazione in stile iOS');
  await pg.click('#confirm-ok');await W(300);
  ok(await E(()=>S.sessioni.length===0&&lastSessForGiorno(getScheda()[0].id)===null),'sessione eliminata (e la cache di ordinamento si aggiorna)');
  await pg.click('#undo-bar .undo-btn');await W(300);
  ok(await E(()=>S.sessioni.length===1&&lastSessForGiorno(S.sessioni[0].schedaId)!==null),'annulla: sessione ripristinata');

  // ── 11. Correzioni della revisione finale ──
  // tutti gli esercizi aperti (l'apertura iniziale la prova t_apertura; il tasto Invio salta gli esercizi chiusi)
  await E(()=>{closeMo();go('home');startSession(getScheda()[0].id);_sess.esercizi.forEach(e=>{e.chiuso=false;});renderSessionPage();});await W(200);
  await E(()=>{updSet(0,0,'peso','50');toggleSet(0,0);});await W(200);
  ok(await E(()=>_exTimers[0]&&_exTimers[0].running),'riordino in allenamento: recupero partito sul primo esercizio');
  await E(()=>{_dragState={originalEi:0,currentEi:2,card:document.getElementById('sess-es-0'),ghost:null};_endDrag();_dragState=null;});await W(1200);
  ok(await E(()=>_exTimers[2]&&_exTimers[2].running&&!_exTimers[0]&&_activeExTimerKey===2),'il recupero segue l\'esercizio spostato (posizione 3)');
  ok(await E(()=>!document.querySelector('.ex-timer')&&document.getElementById('rest-bar').classList.contains('running')),'nessun timer dentro gli esercizi: il recupero si vede nella barra in alto');
  ok(await E(()=>document.querySelector('#sess-es-2 .ex-title').textContent.indexOf(_sess.esercizi[2].nome)>=0&&_sess.esercizi[2].serie[0].completata),'esercizio e serie fatta spostati insieme');
  await E(()=>restSkip());await W(100);
  // Invio: segna la prossima serie da fare (non toglie la spunta alla prima)
  await E(()=>{document.activeElement&&document.activeElement.blur();});
  await E(()=>{updSet(0,0,'peso','40');});
  await pg.keyboard.press('Enter');await W(300);
  ok(await E(()=>_sess.esercizi[2].serie[0].completata&&_sess.esercizi[0].serie[0].completata),'tasto Invio: segna la prima serie non fatta, non toglie quelle fatte');
  await E(()=>{restSkip();_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();});
  // volume: "Questa settimana" anche nella vista mensile
  await E(()=>go('progressi'));await W(300);
  await pg.click('.p-tab[data-ptab="volume"]');await W(300);
  const vSess=await E(()=>document.querySelector('#vol-stats .stat-v').textContent);
  await E(()=>setVolMode('mese',document.querySelectorAll('#pnl-volume .vol-btn')[2]));await W(300);
  const vMese=await E(()=>document.querySelector('#vol-stats .stat-v').textContent);
  ok(vSess===vMese&&!/^0/.test(vMese),'volume "Questa settimana" uguale in vista allenamento e mese ('+vMese+')');
  // canale ntfy non valido: non si salva e si avvisa
  await E(()=>{go('home');openSettings();renderEsDb();renderPresaDb();});await W(300);
  const prevTopic=await E(()=>S.settings.ntfyTopic||'');
  await pg.click('#set-main [data-id="profilo"]');await W(300);await pg.fill('#set-nome','Mario');await pg.click('#set-sh-l');await W(300);
  await pg.click('#set-main [data-id="notifiche"]');await W(300);await E(()=>setNotifOpt('ntfy'));await pg.fill('#set-ntfy-topic','canale prova');
  await pg.click('#mo-settings .sh-r');await W(300);
  ok(await E(t=>document.getElementById('mo-settings').classList.contains('open')&&(S.settings.ntfyTopic||'')===t&&S.settings.nome!=='Mario',prevTopic),'canale ntfy non valido: impostazioni non salvate, foglio resta aperto');
  await pg.fill('#set-ntfy-topic','canale-prova_2');await pg.click('#mo-settings .sh-r');await W(400);
  ok(await E(()=>S.settings.ntfyTopic==='canale-prova_2'&&S.settings.nome==='Mario'),'canale valido: salvato');
  // svuota l'elenco esercizi: resta vuoto anche alla riapertura
  await E(()=>{openSettings();renderEsDb();clearEsDb();});await W(250);
  await pg.click('#confirm-ok');await W(300);
  ok(await E(()=>S.esDb.length===0),'elenco esercizi svuotato');
  await E(()=>{load();migrateEsDb();});
  ok(await E(()=>S.esDb.length===0&&S.sessioni.length>0),'riaprendo l\'app l\'elenco resta vuoto e lo storico c\'e\'');
  // backup: porta anche i nomi tolti dall'elenco
  const [dl2]=await Promise.all([pg.waitForEvent('download'),E(()=>{const k='gymboard-backup',b=JSON.parse(localStorage.getItem(k)||'{}');b.noPw=1;localStorage.setItem(k,JSON.stringify(b));exportData();})]);
  const bk2=fs.readFileSync(await dl2.path(),'utf8');
  await E(()=>{S.esDbHidden=[];save();});
  await pg.setInputFiles('#import-file-input',{name:'b2.json',mimeType:'application/json',buffer:Buffer.from(bk2)});await W(300);
  await pg.click('#confirm-ok');await W(400);
  ok(await E(()=>S.esDbHidden.length>0&&S.esDb.length===0),'ripristino: i nomi tolti restano tolti');

  // storico con piu' programmi: gli allenamenti dell'altro programma mantengono nome e colore
  await E(()=>{closeMo();S.programmi.push({id:'pX',nome:'Altro',scheda:[]});S.programmaAttivoId='pX';S.scheda=getScheda();save();go('storico');});await W(300);
  const nomeSt=await E(()=>document.querySelector('#storico-list .row .row-t').textContent);
  const nomeAtteso=await E(()=>giornoAnyById(S.sessioni[0].schedaId).nome);
  ok(nomeSt===nomeAtteso&&nomeSt!=='Allenamento','storico con un altro programma attivo: nome del giorno corretto ('+nomeSt+')');
  const [dl3]=await Promise.all([pg.waitForEvent('download'),E(()=>exportCSV())]);
  const csv=fs.readFileSync(await dl3.path(),'utf8');
  ok(csv.split('\n')[1].indexOf('"'+nomeAtteso+'"')>=0,'CSV: nome del giorno presente anche da un altro programma');

  console.log(results.join('\n'));
  console.log('\nERRORI JS:',errs.length?errs:'nessuno');
  console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);
  await b.close();
})().catch(e=>{console.log(results.join('\n'));console.log('TEST INTERROTTO:',e.message);process.exit(1);});
