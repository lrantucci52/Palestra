// Fogli (Impostazioni, esercizio, circuito...): si chiudono trascinandoli verso il basso, come sull'iPhone
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({...devices['iPhone 15 Pro']});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await require('./scheda_prova').semina(pg);await pg.goto(APP);await pg.waitForTimeout(400);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
const cdp=await ctx.newCDPSession(pg);const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const trascina=async(x,y,dy,passi,ms)=>{await touch('touchStart',x,y);for(let i=1;i<=passi;i++){await touch('touchMove',x,y+dy*i/passi);await W(ms);}await touch('touchEnd');await W(500);};
const aperto=id=>E(id=>document.getElementById(id).classList.contains('open'),id);
const testa=id=>E(id=>{const r=document.querySelector('#'+id+' .sh-t').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};},id);
// 1. Impostazioni: dalla barra in alto, oltre la soglia -> si chiude (come Annulla)
await E(()=>{openSettings();document.getElementById('set-nome').value='Prova';});await W(400);
let h=await testa('mo-settings');
await trascina(h.x,h.y,40,4,30);
ok(await aperto('mo-settings')&&await E(()=>!document.querySelector('#mo-settings .mb2').style.transform),'trascinamento corto: il foglio torna al suo posto');
// con modifiche non salvate il foglio torna su e si chiede (come sull'iPhone): Continua a modificare / Ignora modifiche
const domanda=()=>E(()=>{const c=document.getElementById('mo-choice');return c.classList.contains('open')&&c.classList.contains('mo-su')?[...c.querySelectorAll('#choice-acts button')].map(b=>b.textContent+'|'+b.className).join(','):'';});
const scegli=t=>E(t=>{[...document.querySelectorAll('#choice-acts button')].find(b=>b.textContent===t).click();},t);
await trascina(h.x,h.y,260,10,25);
ok(await aperto('mo-settings')&&await domanda()==='Ignora modifiche|destructive,Continua a modificare|cancel'&&await E(()=>document.getElementById('choice-title').textContent==='Ignorare le modifiche?'),
  'trascinato in basso con modifiche: il foglio resta e si chiede "Ignora modifiche" (rosso) / "Continua a modificare" (grassetto)');
ok(await E(()=>{const r=document.querySelector('#mo-choice .alert').getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height-10);return !!(e&&e.closest('#mo-choice'));})&&
  await E(()=>!document.querySelector('#mo-settings .mb2').style.transform),'la domanda sta sopra il foglio, che e\' tornato al suo posto');
await scegli('Continua a modificare');await W(300);
ok(await aperto('mo-settings')&&!(await aperto('mo-choice'))&&await E(()=>document.getElementById('set-nome').value==='Prova'),'Continua a modificare: foglio aperto, quello che hai scritto resta');
await trascina(h.x,h.y,260,10,25);
ok(!!(await domanda()),'trascinato di nuovo: si chiede ancora');
await scegli('Ignora modifiche');await W(300);
ok(!(await aperto('mo-settings'))&&!(await aperto('mo-choice'))&&await E(()=>S.settings.nome!=='Prova'),'Ignora modifiche: Impostazioni chiuse, le modifiche non salvate (come Annulla)');
// toccando fuori: stessa domanda; toccando fuori dalla domanda = continua a modificare
await E(()=>{openSettings('allenamento');});await W(300);
await E(()=>{const c=document.getElementById('set-auto-spunta');c.checked=!c.checked;});
const fuori=id=>E(id=>{document.getElementById(id).dispatchEvent(new MouseEvent('click',{bubbles:true}));},id);
await fuori('mo-settings');await W(300);
ok(await aperto('mo-settings')&&!!(await domanda()),'toccando fuori con un interruttore cambiato: si chiede');
await fuori('mo-choice');await W(300);
ok(await aperto('mo-settings')&&!(await aperto('mo-choice')),'toccando fuori dalla domanda: si continua a modificare');
await E(()=>{const c=document.getElementById('set-auto-spunta');c.checked=!c.checked;});
await fuori('mo-settings');await W(300);
ok(!(await aperto('mo-settings'))&&!(await domanda()),'rimesso com\'era: nessuna modifica, si chiude senza chiedere');
// foto, elenchi, rotelle, ricerca (non conta)
await E(()=>{openSettings('esercizi');});await W(300);
await E(()=>{const i=document.getElementById('esdb-search-inp');i.value='pan';renderEsDb();});
await fuori('mo-settings');await W(300);
ok(!(await aperto('mo-settings')),'scrivere nella ricerca non e\' una modifica');
await E(()=>{openSettings('esercizi');});await W(300);
await E(()=>{delEsDb(S.esDb[0]);});
await fuori('mo-settings');await W(300);
ok(!!(await domanda()),'esercizio tolto dall\'elenco (non ancora salvato): si chiede');
await scegli('Ignora modifiche');await W(300);
await E(()=>{openSettings('allenamento');});await W(300);
await E(()=>{const b=document.getElementById('set-rest');b.dataset.sec=String(+b.dataset.sec+15);});
await fuori('mo-settings');await W(300);
ok(!!(await domanda()),'recupero cambiato con le rotelle: si chiede');
await scegli('Ignora modifiche');await W(300);
// Annulla: scelta esplicita, chiude senza chiedere
await E(()=>{openSettings();document.getElementById('set-nome').value='Altro';});await W(300);
await E(()=>{document.querySelector('#mo-settings [data-a="close-mo"]').click();});await W(300);
ok(!(await aperto('mo-settings'))&&!(await domanda()),'Annulla chiude senza chiedere');
// giorno (colore), cardio (parametro), circuito (ordine), esercizio in allenamento (resta nell'allenamento)
const gid=await E(()=>getScheda()[0].id);
await E(gid=>{openGiorno(gid);},gid);await W(300);
await E(()=>{const cs=[...document.querySelectorAll('#g-cpc .co')];const n=cs.find(c=>!c.classList.contains('sel'));cs.forEach(c=>c.classList.remove('sel'));n.classList.add('sel');});
await fuori('mo-giorno');await W(300);
ok(await aperto('mo-giorno')&&!!(await domanda()),'giorno: colore cambiato, si chiede');
await scegli('Ignora modifiche');await W(300);
await E(gid=>{openCardio(gid,'');},gid);await W(300);
await fuori('mo-cardio');await W(300);
ok(!(await aperto('mo-cardio')),'cardio nuovo senza scrivere nulla: si chiude senza chiedere');
await E(gid=>{openCardio(gid,'');},gid);await W(300);
await E(()=>{const s=document.querySelector('#cd-par select');s.value=s.options[1].value;cdAggiungi(s);});
await fuori('mo-cardio');await W(300);
ok(!!(await domanda()),'cardio: parametro aggiunto, si chiede');
await scegli('Ignora modifiche');await W(300);
await E(gid=>{openCircuito(gid,'');},gid);await W(300);
await E(()=>{const l=document.getElementById('ci-list');l.appendChild(l.firstElementChild);});
await fuori('mo-circuito');await W(300);
ok(!!(await domanda()),'circuito: ordine degli esercizi cambiato, si chiede');
await scegli('Ignora modifiche');await W(300);
await E(gid=>{startSession(gid);},gid);await W(400);
await E(()=>{openSessEditEs(0);});await W(300);
const sei=await E(()=>document.getElementById('es-sess-ei').value);
await E(()=>{document.getElementById('es-note').value='Gomiti stretti';});
await fuori('mo-esercizio');await W(300);
ok(!!(await domanda()),'esercizio in allenamento: nota scritta, si chiede');
await scegli('Continua a modificare');await W(300);
ok(await aperto('mo-esercizio')&&await E(()=>document.getElementById('es-sess-ei').value)===sei&&sei==='0','Continua a modificare: il foglio resta quello dell\'allenamento');
await E(()=>{_submitLock=false;saveEsercizio();});await W(400);
ok(await E(()=>_sess.esercizi[0].nota==='Gomiti stretti'),'Salva dopo la domanda: la nota va nell\'allenamento');
await E(()=>{_fermaTimer();_sess=null;localStorage.removeItem('gymboard-active');go('home');});await W(300);
await E(()=>openSettings());await W(400);h=await testa('mo-settings');
// 2. scatto veloce anche se corto (nessuna modifica: si chiude subito)
await trascina(h.x,h.y,90,3,8);
ok(!(await aperto('mo-settings')),'scatto veloce verso il basso: si chiude');
// 3. contenuto scorso: il dito sul contenuto lo fa scorrere, non chiude
await E(()=>{openSettings('allenamento');});await W(400);
await E(()=>{document.querySelector('#mo-settings .mb2').scrollTop=200;});
const c=await E(()=>{const r=document.querySelector('#set-p-allenamento .cells:nth-of-type(3)')||document.querySelector('#set-p-allenamento .cells');const b=r.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+20};});
await trascina(c.x,c.y,200,8,25);
ok(await aperto('mo-settings'),'foglio non all\'inizio: trascinando il contenuto si scorre, non si chiude');
await E(()=>closeMo());await W(300);
// 4. avvisi (conferme): non si chiudono col gesto
await E(()=>askChoice('Prova','Messaggio',[{label:'Ok',kind:'',fn:null}]));await W(300);
const a=await E(()=>{const r=document.querySelector('#mo-choice .alert, #mo-choice > div').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+10};});
await trascina(a.x,a.y,250,8,25);
ok(await aperto('mo-choice'),'avvisi e conferme: il gesto non li chiude');
await E(()=>closeMo());await W(300);
// 5. foglio del circuito: dal ≡ si sposta l'esercizio, il foglio resta
await E(()=>{openCircuito(getScheda()[0].id,'');});await W(400);
const g=await E(()=>{const r=document.querySelectorAll('#ci-list .hw-grip')[0].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await trascina(g.x,g.y,120,6,30);await W(400);
ok(await aperto('mo-circuito'),'dal simbolo ≡ si sposta l\'esercizio: il foglio non si chiude');
// 6. dopo il gesto i tocchi non arrivano alla pagina sotto
await E(()=>closeMo());await W(400);
await E(()=>{openSettings();});await W(400);h=await testa('mo-settings');
await trascina(h.x,h.y,300,10,20);
ok(!(await aperto('mo-settings'))&&await E(()=>Date.now()<_sdBlockClick+500),'chiuso: per un attimo i tocchi sono ignorati (il dito che si alza non preme sotto)');
// 7. avvisi: in grassetto solo "Annulla" (o l'unico pulsante), come su iPhone
await E(()=>closeMo());await W(300);
const pesi=sel=>E(s=>[...document.querySelectorAll(s+' .alert-a button')].map(b=>b.textContent+':'+getComputedStyle(b).fontWeight).join(','),sel);
await E(()=>askChoice('Prova','Tre scelte',[{label:'Nuovo giorno',kind:'',fn:null},{label:'Nuovo programma',kind:'',fn:null},{label:'Annulla',kind:'cancel',fn:null}]));await W(300);
let pz=await pesi('#mo-choice');ok(pz==='Nuovo giorno:400,Nuovo programma:400,Annulla:600','avviso a tre voci: in grassetto solo Annulla ('+pz+')');
await E(()=>closeMo());await W(250);
await E(()=>askChoice('Prova','Una voce',[{label:'OK',kind:'',fn:null}]));await W(300);
pz=await pesi('#mo-choice');ok(pz==='OK:600','un solo pulsante (OK): in grassetto ('+pz+')');
await E(()=>closeMo());await W(250);
await E(()=>confirmDel('Eliminare?','Prova',function(){}));await W(300);
pz=await pesi('#mo-confirm');ok(pz==='Annulla:600,Elimina:400'&&await E(()=>document.getElementById('confirm-ok').classList.contains('destructive')),'conferma: Annulla in grassetto, Elimina rosso e normale ('+pz+')');
await E(()=>document.getElementById('confirm-cancel').click());await W(250);
ok(errs.length===0,'nessun errore JS '+errs.join('|'));
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
