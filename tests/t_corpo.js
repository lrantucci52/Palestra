// Esercizi "A corpo libero" (peso facoltativo, solo quello aggiunto: "+kg", niente avviso "Manca il peso"),
// Salva dentro una categoria delle Impostazioni (torna all'elenco), "+" della Scheda (giorno o programma).
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:theme,hasTouch:true});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{if(localStorage.getItem('gymboard-v1'))return;
  localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,esChiudibili:false},
    scheda:[{id:'g1',nome:'A',colore:'#f97316',esercizi:[{id:'e1',nome:'Trazioni',serie:2,rep:'8'},{id:'e2',nome:'Panca',serie:2,rep:'8'}]}],sessioni:[],peso:[]}));});
await pg.goto(APP);await pg.waitForTimeout(600);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),T=theme+': ';
const scelta=()=>E(()=>document.getElementById('mo-choice').classList.contains('open')?document.getElementById('choice-title').textContent:'');

// ── 1. Scheda: interruttore nel foglio dell'esercizio ──
await E(()=>{go('scheda');openGiorno('g1');openEsercizio('g1','e1');});await W(400);
ok(await E(()=>{const c=document.getElementById('es-corpo');return !!c&&!c.checked&&/A corpo libero/.test(c.closest('.cell').textContent);}),T+'foglio esercizio: "A corpo libero", spento di base');
await E(()=>document.getElementById('es-corpo').closest('.cell').scrollIntoView({block:'center'}));
await pg.click('#mo-esercizio .cell:has(#es-corpo) .sw');await W(150);
ok(await E(()=>document.getElementById('es-corpo').checked),T+'tocco sull\'interruttore: acceso');
await E(()=>saveEsercizio());await W(300);
ok(await E(()=>getScheda()[0].esercizi[0].corpoLibero===true&&!getScheda()[0].esercizi[1].corpoLibero),T+'salvato solo su Trazioni');
ok(await E(()=>{const r=[...document.querySelectorAll('#gio-list .pill')].map(p=>p.textContent);return r.filter(t=>t==='Corpo libero').length===1;}),T+'Scheda: etichetta "Corpo libero" (una sola)');
await E(()=>openEsercizio('g1','e1'));await W(300);
ok(await E(()=>document.getElementById('es-corpo').checked),T+'riaperto: acceso');
await E(()=>openEsercizio('g1','e2'));await W(300);
ok(await E(()=>!document.getElementById('es-corpo').checked),T+'un altro esercizio: spento');
await E(()=>closeMo());await W(300);

// ── 2. Allenamento ──
await E(()=>startSession('g1'));await W(500);
ok(await E(()=>_sess.esercizi[0].corpoLibero===true&&_sess.esercizi[1].corpoLibero===false),T+'allenamento: Trazioni a corpo libero, Panca no');
const c0=await E(()=>{const c=document.querySelectorAll('#pg-session .ex-card')[0];return {hdr:c.querySelector('.set-hdr').textContent,ph:c.querySelector('input[data-kg]').placeholder,pill:[...c.querySelectorAll('.pill')].map(p=>p.textContent).join('|'),aria:c.querySelector('input[data-kg]').getAttribute('aria-label')};});
ok(/\+kg/.test(c0.hdr)&&c0.ph==='+kg'&&/Corpo libero/.test(c0.pill)&&/Peso aggiunto/.test(c0.aria),T+'scheda dell\'esercizio: colonna "+kg", campo "+kg", etichetta "Corpo libero" '+JSON.stringify(c0));
ok(await E(()=>{const c=document.querySelectorAll('#pg-session .ex-card')[1];return /^Seriekg/.test(c.querySelector('.set-hdr').textContent)&&c.querySelector('input[data-kg]').placeholder==='kg';}),T+'Panca: tutto come prima ("kg")');
await E(()=>{updSet(0,0,'rep','8');toggleSet(0,0);});await W(300);
ok(await scelta()===''&&await E(()=>_sess.esercizi[0].serie[0].completata&&+_sess.esercizi[0].serie[0].peso===0),T+'serie senza peso: segnata subito, nessun avviso "Manca il peso" (0 kg aggiunti)');
await E(()=>{updSet(0,1,'peso','10');updSet(0,1,'rep','6');toggleSet(0,1);});await W(300);
ok(await E(()=>_sess.esercizi[0].serie[1].completata&&+_sess.esercizi[0].serie[1].peso===10),T+'serie con zavorra: +10 kg');
await E(()=>{updSet(1,0,'rep','8');toggleSet(1,0);});await W(300);
ok(await scelta()==='Manca il peso',T+'Panca senza peso: l\'avviso resta');
await E(()=>closeMo());await W(300);
await E(()=>{updSet(1,0,'peso','60');toggleSet(1,0);});await W(200);
await E(()=>{endSession();});await W(500);await E(()=>saveSession());await W(500);
const sid=await E(()=>S.sessioni[S.sessioni.length-1].id);
ok(await E(()=>S.sessioni[S.sessioni.length-1].esercizi[0].corpoLibero===true),T+'allenamento salvato: Trazioni a corpo libero');

// ── 3. Storico ──
await E(s=>{go('storico');openStoricoDetail(s);},sid);await W(400);
const det=await E(()=>{const x=[...document.querySelectorAll('#storico-detail-content .det-ex')].find(d=>/Trazioni/.test(d.textContent));return {kg:[...x.querySelectorAll('.det-kg')].map(k=>k.textContent).join('|'),pill:/Corpo libero/.test(x.textContent),max:(x.querySelector('.det-ex-v')||{}).textContent};});
ok(det.kg==='–|+10 kg'&&det.pill&&det.max==='max +10 kg',T+'Storico: "–" e "+10 kg", etichetta "Corpo libero", "max +10 kg" '+JSON.stringify(det));
await E(()=>closeMo());await W(300);

// ── 4. La volta dopo: ultima volta, suggerimento del peso aggiunto ──
await E(()=>startSession('g1'));await W(500);
const ult=await E(()=>[...document.querySelectorAll('#pg-session .ex-card')[0].querySelectorAll('.ultima-c')].map(c=>c.textContent).join('|'));
ok(ult==='8 rip.|+10 × 6',T+'Ultima volta: "8 rip." (senza zavorra) e "+10 × 6" ('+ult+')');
ok(await E(()=>{const i=document.querySelectorAll('#pg-session .ex-card')[0].querySelectorAll('input[data-kg]');return i[0].placeholder==='+kg'&&i[1].placeholder==='+10';}),T+'campi: "+kg" e "+10"');
ok(await E(()=>/Record \+10 kg/.test(document.querySelectorAll('#pg-session .ex-card')[0].querySelector('.ex-sub').textContent)),T+'record: "+10 kg"');
await E(()=>{const i=document.querySelectorAll('#pg-session .ex-card')[0].querySelectorAll('input[data-kg]')[1];i.scrollIntoView({block:'center'});i.focus();});await W(300);
ok(await E(()=>{const p=document.querySelector('.kg-sug');return !!p&&/Ultima volta\s*\+10 kg/.test(p.textContent);}),T+'pillola: "Ultima volta +10 kg"');
await pg.screenshot({path:__dirname+'/out/corpo-'+theme+'.png'});
// modifica durante l'allenamento: si spegne
await E(()=>{document.activeElement.blur();openSessEditEs(0);});await W(400);
ok(await E(()=>document.getElementById('es-corpo').checked),T+'modifica in allenamento: interruttore acceso');
await E(()=>{document.getElementById('es-corpo').checked=false;saveEsercizio();});await W(400);
ok(await E(()=>_sess.esercizi[0].corpoLibero===false&&document.querySelectorAll('#pg-session .ex-card')[0].querySelector('input[data-kg]').placeholder==='kg'),T+'spento in allenamento: torna "kg"');
await E(()=>{_sess=null;localStorage.removeItem('gymboard-active');document.getElementById('pg-session').classList.remove('on');go('home');});await W(300);

// ── 5. Impostazioni: Salva dentro una categoria torna all'elenco; dall'elenco chiude ──
await E(()=>openSettings('home'));await W(400);
ok(await E(()=>document.getElementById('mo-settings').classList.contains('set-sub')),T+'Impostazioni › Home aperta');
await pg.click('#mo-settings [data-a=save-settings]').catch(()=>E(()=>saveSettings()));await W(500);
ok(await E(()=>document.getElementById('mo-settings').classList.contains('open')&&!document.getElementById('mo-settings').classList.contains('set-sub')),T+'Salva nella categoria: si torna all\'elenco delle Impostazioni');
await E(()=>{document.getElementById('set-nome').value='Prova';saveSettings();});await W(500);
ok(await E(()=>!document.getElementById('mo-settings').classList.contains('open')&&S.settings.nome==='Prova'),T+'Salva dall\'elenco: salvato e chiuso');

// ── 6. Scheda: "+" chiede giorno o programma ──
await E(()=>go('scheda'));await W(300);
await pg.click('#pg-scheda [data-a=add-scheda]');await W(400);
ok(await E(()=>[...document.querySelectorAll('#choice-acts button')].map(b=>b.textContent).join('|'))==='Nuovo giorno|Nuovo programma|Annulla',T+'"+": Nuovo giorno / Nuovo programma / Annulla');
await pg.screenshot({path:__dirname+'/out/corpo-piu-'+theme+'.png'});
await pg.click('#choice-acts button:nth-child(1)');await W(400);
ok(await E(()=>document.getElementById('mo-giorno').classList.contains('open')),T+'Nuovo giorno: foglio del giorno');
await E(()=>closeMo());await W(300);
await pg.click('#pg-scheda [data-a=add-scheda]');await W(400);
await pg.click('#choice-acts button:nth-child(2)');await W(500);
ok(await E(()=>document.getElementById('mo-new-prog').classList.contains('open')),T+'Nuovo programma: foglio del programma');
await E(()=>closeMo());await W(300);
ok(errs.length===0,T+'nessun errore JS '+errs.join('|'));
await ctx.close();}
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message.slice(0,300));process.exit(1);});
