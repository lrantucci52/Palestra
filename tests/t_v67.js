// v67: la Scheda un giorno alla volta (js/scheda-giorno.js): riquadri, foglio del giorno, esercizi uno dopo l'altro, Annulla e Salva
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');
let pass=0,fail=0;const out=[];function ok(c,m){if(c)pass++;else fail++;out.push((c?'  ok   ':'  FAIL ')+m);}
const DATI={schemaVersion:3,programmaAttivoId:'p1',settings:{restTimer:90},peso:[],pr:{e1:{peso:80,data:'2026-12-01'}},esDb:['Panca','Croci','Lat'],presaDb:[],
 programmi:[{id:'p1',nome:'Uno',scheda:[
  {id:'g1',nome:'Petto',colore:'#8b5cf6',desc:'e tricipiti',esercizi:[{id:'e1',nome:'Panca',serie:4,rep:'8-10',repMode:'uniform',recupero:0},{id:'e2',nome:'Croci',serie:3,rep:'12',repMode:'uniform',recupero:60}]},
  {id:'g2',nome:'Schiena',colore:'#10b981',desc:'',esercizi:[{id:'e3',nome:'Lat',serie:3,rep:'10',repMode:'uniform',recupero:0}]}]}],
 sessioni:[{id:'s1',schedaId:'g1',programmaId:'p1',data:'2026-12-01',durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',serie:[{peso:80,rep:'8',completata:true}]}]}]};
(async()=>{const b=await chromium.launch();
// le quattro prove (misura e tema) insieme, ognuna nella sua finestra
await Promise.all([[390,844,'dark'],[390,844,'light'],[320,568,'dark'],[320,568,'light']].map(async([w,h,theme])=>{
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,isMobile:true}),pg=await c.newPage(),T=w+' '+theme+': ',errs=[];
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(([d,t])=>{localStorage.setItem('gymboard-theme',t);if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(d));},[DATI,theme]);
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),fin=()=>E(()=>document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}}));
 const poi=async()=>{await W(260);await fin();await W(60);};
 const tocca=async sel=>{await E(s=>{const x=document.querySelector(s);if(x)x.scrollIntoView({block:'nearest'});},sel);await pg.tap(sel);await poi();};
 const scrivi=async(sel,t)=>{await pg.focus(sel);await pg.fill(sel,t);};
 const salvato=()=>E(()=>JSON.parse(localStorage.getItem('gymboard-v1')));
 const scheda=async()=>(await salvato()).programmi[0].scheda;
 const aperti=()=>E(()=>[...document.querySelectorAll('.mo.open')].map(m=>m.id).join());
 const msg=()=>E(()=>{const n=document.getElementById('notif');return n.classList.contains('show')?n.textContent:'';});
 const scelta=async t=>{await E(t=>{[...document.querySelectorAll('.mo-alert.open button')].find(b=>b.textContent===t).click();},t);await poi();};
 const domanda=()=>E(()=>{const m=document.querySelector('.mo-alert.open');return m?m.textContent.replace(/\s+/g,' '):'';});
 const righe=()=>E(()=>[...document.querySelectorAll('#gio-list .ex-row .row-t')].map(x=>x.textContent).join());
 const senza=o=>{o=JSON.parse(JSON.stringify(o));delete o.scheda;return JSON.stringify(o);};
 const rimetti=async()=>{await E(d=>{_gio=null;while(document.querySelector('.mo.open'))closeMo();hideUndo();_submitLock=false;localStorage.setItem('gymboard-v1',JSON.stringify(d));load();go('scheda');},DATI);await W(300);await fin();};
 // niente fuori schermo, comandi alti almeno 40 px (non nei fogli di prima: cardio, stretching, circuito)
 const intero=async(sel,nome,alti=true)=>{const p=await E(([sel,alti])=>{const R=document.documentElement.clientWidth,o=[];if(document.documentElement.scrollWidth>R)o.push('pagina larga');
   document.querySelectorAll(sel+' *').forEach(x=>{const r=x.getBoundingClientRect();if(!r.width||getComputedStyle(x).visibility==='hidden')return;if(r.left<-.5||r.right>R+.5)o.push('fuori: '+(x.id||x.className));
     if(alti&&(x.tagName==='BUTTON'||x.getAttribute('role')==='button')&&r.height<40&&!x.closest('.sh-h')&&!x.classList.contains('inf-b'))o.push('basso: '+(x.id||x.className||x.textContent)+' '+Math.round(r.height));});return [...new Set(o)].slice(0,6);},[sel,alti]);
   ok(!p.length,T+nome+' tutto dentro lo schermo '+p.join('; '));};
 const foto=n=>pg.screenshot({path:__dirname+'/out/v67-'+n+'-'+w+'-'+theme+'.png'});

 // ── 1. Scheda: un riquadro per giorno ──
 await E(()=>go('scheda'));await poi();
 ok(await E(()=>[...document.querySelectorAll('#scheda-list .day')].map(d=>[d.querySelector('.day-t').textContent,d.querySelector('.day-s').textContent,d.querySelector('.day-es').textContent].join('/')).join('|'))==='Petto/2 esercizi, e tricipiti/Panca, Croci|Schiena/1 esercizio/Lat',T+'Scheda: per ogni giorno nome, descrizione e nomi degli esercizi');
 ok(await E(()=>document.querySelectorAll('#scheda-list .day-start').length===2&&!document.querySelector('#scheda-list .ex-row')&&document.querySelector('.day-new').textContent==='Aggiungi giorno'),T+'Inizia in ogni giorno, "Aggiungi giorno" in fondo');
 await intero('#scheda-list','Scheda');await foto('scheda');

 // ── 2. Aprire un giorno e chiuderlo senza toccare nulla ──
 const prima=await E(()=>localStorage.getItem('gymboard-v1'));
 await tocca('.day[data-id=g1] .day-tg');
 ok(await aperti()==='mo-giorno'&&await righe()==='Panca,Croci',T+'tocco: si apre solo quel giorno');
 ok(await E(()=>document.querySelector('.gio-id-t').textContent==='Petto'&&document.querySelector('.gio-id-s').textContent==='e tricipiti'&&document.getElementById('gio-campi').hidden&&document.activeElement.tagName!=='INPUT'),T+'in alto nome e descrizione, senza campi ne’ tastiera');
 await intero('#mo-giorno','giorno');await foto('giorno');
 await tocca('#mo-giorno .sh-l');
 ok(await aperti()===''&&await E(()=>localStorage.getItem('gymboard-v1'))===prima,T+'Annulla senza modifiche: si chiude subito, dati identici');
 await tocca('.day[data-id=g1] .day-tg');await tocca('#mo-giorno .sh-r');
 ok(await aperti()===''&&senza((await salvato()).programmi[0])===senza(JSON.parse(prima).programmi[0]),T+'Salva senza modifiche: la scheda resta identica');
 // fuori dal foglio e col dito
 await tocca('.day[data-id=g2] .day-tg');await E(()=>_moChiudiFuori(document.getElementById('mo-giorno')));await poi();
 ok(await aperti()==='',T+'tocco fuori senza modifiche: si chiude');

 // ── 3. Nome, descrizione e colore ──
 await rimetti();await tocca('.day[data-id=g1] .day-tg');await tocca('#gio-id');
 ok(await E(()=>!document.getElementById('gio-campi').hidden&&document.getElementById('gio-id').hidden&&document.getElementById('g-nome').value==='Petto'&&document.querySelector('#g-cpc .co.sel').dataset.c==='#8b5cf6'),T+'matita: campi con nome, descrizione e colore');
 await intero('#mo-giorno','campi del giorno');await foto('campi');
 await scrivi('#g-nome','Spinta');await tocca('#g-cpc .co[data-c="#ef4444"]');
 await E(()=>_moChiudiFuori(document.getElementById('mo-giorno')));await poi();
 ok(/Ignorare le modifiche/.test(await domanda()),T+'nome cambiato, tocco fuori: chiede');await scelta('Continua a modificare');
 ok(await E(()=>document.getElementById('g-nome').value)==='Spinta',T+'Continua a modificare: il nome scritto resta');
 await tocca('#mo-giorno .sh-r');let s=await scheda();
 ok(s[0].nome==='Spinta'&&s[0].colore==='#ef4444'&&s[0].desc==='e tricipiti'&&s[0].esercizi.length===2&&Object.keys(s[0]).sort().join()==='colore,desc,esercizi,id,nome',T+'Salva: nome e colore cambiati, stessi dati di prima (nessun campo nuovo)');
 await tocca('.day[data-id=g1] .day-tg');await tocca('#gio-id');await scrivi('#g-nome','');await tocca('#mo-giorno .sh-r');
 ok(await aperti()==='mo-giorno'&&await msg()==='Scrivi il nome del giorno'&&await E(()=>document.activeElement.id)==='g-nome',T+'senza nome: lo dice sul campo');
 await tocca('#mo-giorno .sh-l');ok(await aperti()===''&&(await scheda())[0].nome==='Spinta',T+'Annulla: resta il nome di prima');

 // ── 4. Giorno nuovo: esercizi uno dopo l'altro ──
 await rimetti();await tocca('.day-new .row');await W(120);
 ok(await E(()=>document.getElementById('giorno-mo-title').textContent==='Nuovo giorno'&&!document.getElementById('gio-campi').hidden&&document.activeElement.id==='g-nome'&&document.getElementById('g-del-btn').style.display==='none'),T+'Nuovo giorno: campi aperti, cursore sul nome, niente Elimina');
 await intero('#mo-giorno','giorno nuovo');await foto('nuovo');
 // si puo' aggiungere un esercizio anche prima del nome
 await tocca('#gio-list .add-row');
 ok(await aperti()==='mo-giorno,mo-esercizio'&&await E(()=>document.getElementById('mo-esercizio').classList.contains('mo-dentro')&&!document.getElementById('es-altro').hidden),T+'Aggiungi esercizio: subito il foglio, dentro il giorno, con "Salva e aggiungi un altro"');
 ok(await E(()=>{const a=document.querySelector('#mo-giorno .mb2').getBoundingClientRect(),b=document.querySelector('#mo-esercizio .mb2').getBoundingClientRect();return a.top===b.top&&a.height===b.height&&a.left===b.left;}),T+'stesso posto e stessa altezza del foglio del giorno');
 await intero('#mo-esercizio','esercizio nuovo');await foto('esercizio');
 // il pulsante in fondo: attaccato al foglio quando si scorre, e un campo portato in vista gli resta sopra
 ok(await E(()=>{const m=document.querySelector('#mo-esercizio .mb2'),b=document.getElementById('es-altro'),h=m.style.height;m.style.height='330px';document.getElementById('es-rep').scrollIntoView({block:'end'});
  const r=m.getBoundingClientRect(),q=b.getBoundingClientRect(),c=document.getElementById('es-rep').getBoundingClientRect(),g=q.bottom-r.bottom;m.style.height=h;m.scrollTop=0;return g>=0&&g<=1.5&&c.bottom<=q.top+1;}),T+'"Salva e aggiungi un altro" in fondo al foglio, senza coprire un campo portato in vista');
 await pg.keyboard.type('Squat');await pg.keyboard.press('Enter');
 ok(await E(()=>document.activeElement.id)==='es-serie',T+'Invio sul nome: si passa alle serie');
 await tocca('#es-altro button');ok(await aperti()==='mo-giorno,mo-esercizio'&&await msg()==='Scrivi quante serie',T+'un altro, ma mancano le serie: lo dice, il foglio resta');
 await scrivi('#es-serie','4');await scrivi('#es-rep','8');await tocca('#es-altro button');
 ok(await E(()=>document.getElementById('es-nome').value===''&&document.getElementById('es-serie').value===''&&document.getElementById('es-rep').value===''&&document.activeElement.id==='es-nome')&&await msg()==='“Squat” aggiunto',T+'Salva e aggiungi un altro: foglio vuoto, cursore sul nome, messaggio');
 s=await scheda();ok(s.length===3&&s[2].nome==='Nuovo giorno'&&s[2].esercizi.map(e=>e.nome).join()==='Squat',T+'gia’ in memoria: se il telefono chiude l’app non si perde');
 await scrivi('#es-nome','Affondi');await scrivi('#es-serie','3');await scrivi('#es-rep','12');await tocca('#es-altro button');
 await scrivi('#es-nome','Pressa');await scrivi('#es-serie','3');await scrivi('#es-rep','10');await tocca('#mo-esercizio .sh-r');
 ok(await aperti()==='mo-giorno'&&await righe()==='Squat,Affondi,Pressa',T+'Salva: si torna al giorno, tre esercizi in ordine');
 // cardio, stretching, circuito dai pulsanti
 for(const [tipo,mo] of [['cardio','mo-cardio'],['stretching','mo-stretch'],['circuito','mo-circuito']]){
  await tocca('.gio-altri [data-tipo='+tipo+']');ok(await aperti()==='mo-giorno,'+mo,T+'pulsante '+tipo+': si apre il suo foglio');await intero('#'+mo,tipo,false);
  if(tipo==='cardio'){await scrivi('#cd-nome','Bici');await tocca('#mo-cardio .sh-r');}
  else if(tipo==='stretching')await tocca('#mo-stretch .sh-r');
  else await tocca('#mo-circuito .sh-l');}
 ok(await E(()=>[...document.querySelectorAll('#gio-list .ex-row')].map(r=>r.dataset.a).join())==='open-esercizio,open-esercizio,open-esercizio,open-cardio,open-stretch',T+'cardio e stretching nel giorno; circuito annullato: si torna al giorno');
 await intero('#mo-giorno','giorno pieno');await foto('pieno');
 await tocca('#mo-giorno .sh-r');ok(await msg()==='Scrivi il nome del giorno',T+'Salva senza nome: lo chiede');
 await scrivi('#g-nome','Gambe');await tocca('#mo-giorno .sh-r');
 s=await scheda();ok(await aperti()===''&&s.length===3&&s[2].nome==='Gambe'&&s[2].esercizi.length===5&&s[2].colore==='#f97316',T+'Salva: giorno nuovo in fondo con i suoi esercizi');
 await W(500);ok(await E(()=>{const r=document.querySelectorAll('#scheda-list .day')[2].getBoundingClientRect();return r.top>=0&&r.top<innerHeight-100;}),T+'e la Scheda lo porta in vista');
 // colore: il primo che nessun altro giorno usa (viola e verde ci sono gia', poi anche l'arancione appena salvato)
 await tocca('.day-new .row');ok(await E(()=>document.querySelector('#g-cpc .co.sel').dataset.c)==='#ef4444',T+'altro giorno nuovo: un colore non ancora usato');
 await tocca('#mo-giorno .sh-l');
 await E(()=>{getScheda()[1].esercizi=[];renderAll();});ok(await E(()=>document.querySelectorAll('#scheda-list .day-s')[1].textContent)==='Nessun esercizio',T+'giorno vuoto: "Nessun esercizio"');

 // ── 5. Annulla rimette tutto ──
 await rimetti();await tocca('.day-new .row');await tocca('#gio-list .add-row');await tocca('#mo-esercizio .sh-l');
 ok(await aperti()==='mo-giorno',T+'Annulla nell’esercizio: si torna al giorno');
 await tocca('#mo-giorno .sh-l');ok(await aperti()===''&&await E(()=>getScheda().length)===2&&(await scheda()).length===2,T+'giorno nuovo lasciato vuoto: non resta nulla');
 await tocca('.day-new .row');await scrivi('#g-nome','Prova');await tocca('#gio-list .add-row');await scrivi('#es-nome','Dip');await scrivi('#es-serie','3');await scrivi('#es-rep','8');await tocca('#mo-esercizio .sh-r');
 await tocca('#mo-giorno .sh-l');
 ok(/Il giorno e i suoi esercizi non vengono salvati/.test(await domanda()),T+'giorno nuovo con un esercizio, Annulla: prima chiede');await foto('domanda');
 await scelta('Continua a modificare');ok(await aperti()==='mo-giorno'&&await righe()==='Dip',T+'Continua: tutto resta');
 await tocca('#mo-giorno .sh-l');await scelta('Ignora modifiche');
 ok(await aperti()===''&&JSON.stringify((await salvato()).programmi)===JSON.stringify(JSON.parse(prima).programmi)&&!(await salvato()).esDb.includes('Dip')&&await E(()=>document.querySelectorAll('#scheda-list .day').length)===2,T+'Ignora: nessun giorno in piu’, elenco esercizi com’era');
 // aggiunto e poi tolto: resta vuoto, si chiude senza lasciare un giorno
 await tocca('.day-new .row');await tocca('#gio-list .add-row');await scrivi('#es-nome','Dip');await scrivi('#es-serie','3');await scrivi('#es-rep','8');await tocca('#mo-esercizio .sh-r');
 await tocca('#gio-list .ex-row');await tocca('#es-del-btn');ok(await aperti()==='mo-giorno'&&await righe()==='',T+'esercizio eliminato: si torna al giorno vuoto');
 await tocca('#mo-giorno .sh-l');ok((await scheda()).length===2&&await E(()=>getScheda().length)===2,T+'giorno nuovo rimasto senza esercizi: non resta nella scheda');
 // un nome corretto anche nello storico, poi Annulla: torna anche lo storico
 await rimetti();const com=await E(()=>localStorage.getItem('gymboard-v1'));
 await tocca('.day[data-id=g1] .day-tg');await tocca('#gio-list .ex-row');await scrivi('#es-nome','Panca piana');await tocca('#mo-esercizio .sh-r');
 ok(/Anche gli allenamenti passati/.test(await domanda())&&await E(()=>document.getElementById('mo-giorno').classList.contains('open')),T+'nome cambiato: chiede dello storico, il giorno resta sotto');
 await scelta('Sì, correggi anche quelli');
 ok(await aperti()==='mo-giorno'&&(await salvato()).sessioni[0].esercizi[0].nome==='Panca piana',T+'corretto anche nello storico');
 await tocca('#mo-giorno .sh-l');ok(/Il giorno torna com’era prima di aprirlo/.test(await domanda()),T+'Annulla: chiede');await scelta('Ignora modifiche');
 let a=await salvato(),z=JSON.parse(com);ok(JSON.stringify(a.programmi)===JSON.stringify(z.programmi)&&JSON.stringify(a.sessioni)===JSON.stringify(z.sessioni)&&JSON.stringify(a.pr)===JSON.stringify(z.pr)&&JSON.stringify(a.esDb)===JSON.stringify(z.esDb),T+'Ignora: scheda, storico, record ed elenchi com’erano');
 // "No, e' un esercizio nuovo" e "Unisci": dopo la domanda si torna al giorno, non alla Scheda
 await tocca('.day[data-id=g1] .day-tg');await tocca('#gio-list .ex-row');await scrivi('#es-nome','Panca stretta');await tocca('#mo-esercizio .sh-r');await scelta('No, è un esercizio nuovo');
 ok(await aperti()==='mo-giorno'&&await righe()==='Panca stretta,Croci',T+'esercizio nuovo: si torna al giorno');
 await tocca('#gio-list .ex-row');await scrivi('#es-nome','Croci');await tocca('#mo-esercizio .sh-r');ok(/Unire gli esercizi/.test(await domanda()),T+'nome gia’ usato: propone di unire');
 await E(()=>document.querySelector('.mo-alert.open #cdel-ok,.mo-alert.open button:not(.cancel)').click());await poi();
 ok(await aperti()==='mo-giorno'&&await righe()==='Croci',T+'uniti: si torna al giorno');
 await tocca('#mo-giorno .sh-l');await scelta('Ignora modifiche');ok(JSON.stringify((await salvato()).programmi)===JSON.stringify(z.programmi),T+'e Annulla rimette tutto');
 // l'avviso annullato riporta al foglio dell'esercizio con quello che era scritto
 await tocca('.day[data-id=g1] .day-tg');await tocca('#gio-list .ex-row');await scrivi('#es-nome','Panca inclinata');await tocca('#mo-esercizio .sh-r');await scelta('Annulla');
 ok(await aperti()==='mo-giorno,mo-esercizio'&&await E(()=>document.getElementById('es-nome').value)==='Panca inclinata',T+'domanda annullata: si torna all’esercizio');
 await E(()=>_moChiudiFuori(document.getElementById('mo-esercizio')));await poi();await scelta('Ignora modifiche');
 ok(await aperti()==='mo-giorno'&&await righe()==='Panca,Croci',T+'Ignora nell’esercizio: si torna al giorno, che resta aperto');
 await tocca('#mo-giorno .sh-l');ok(await aperti()==='',T+'e il giorno si chiude senza chiedere');

 // ── 6. Togliere un esercizio (con Annulla), eliminare il giorno ──
 await rimetti();await tocca('.day[data-id=g1] .day-tg');await tocca('#gio-list .ex-row:nth-child(2)');await tocca('#es-del-btn');
 ok(await righe()==='Panca'&&await E(()=>{const u=document.getElementById('undo-bar').getBoundingClientRect(),e=document.elementFromPoint(u.left+20,u.top+u.height/2);return !!e&&!!e.closest('#undo-bar');}),T+'eliminato: "Annulla" visibile sopra il foglio');await foto('annulla');
 await pg.tap('#undo-bar .undo-btn');await poi();ok(await righe()==='Panca,Croci'&&await aperti()==='mo-giorno',T+'Annulla: l’esercizio torna nel giorno');
 await tocca('#g-del-btn');ok(/Hai un allenamento salvato/.test(await domanda()),T+'Elimina giorno: chiede dello storico');await scelta('Annulla');
 ok(await aperti()==='mo-giorno',T+'Annulla: il giorno resta aperto');
 await tocca('#g-del-btn');await scelta('Elimina solo il giorno');ok(await aperti()===''&&(await scheda()).length===1,T+'Elimina: foglio chiuso, giorno tolto');
 await pg.tap('#undo-bar .undo-btn');await poi();ok((await scheda()).map(g=>g.id).join()==='g1,g2',T+'Annulla: il giorno torna al suo posto');
 await tocca('.day[data-id=g2] .day-tg');await tocca('#g-del-btn');await scelta('Annulla');ok(await aperti()==='mo-giorno',T+'giorno senza storico: Annulla resta nel giorno');await E(()=>closeMo());await poi();

 // ── 7. Memoria piena ──
 await rimetti();const pieno=()=>E(()=>{window._si=Storage.prototype.setItem;Storage.prototype.setItem=function(){const e=new Error('piena');e.name='QuotaExceededError';throw e;};}),libero=()=>E(()=>{Storage.prototype.setItem=window._si;_submitLock=false;_saveErrAt=0;});
 await tocca('.day-new .row');await scrivi('#g-nome','Gambe');await tocca('#gio-list .add-row');await scrivi('#es-nome','Squat');await scrivi('#es-serie','4');await scrivi('#es-rep','8');
 await pieno();await tocca('#mo-esercizio .sh-r');await libero();
 ok(await aperti()==='mo-giorno,mo-esercizio'&&await E(()=>document.getElementById('es-nome').value)==='Squat',T+'memoria piena: il foglio resta aperto con quello che era scritto');
 await tocca('#mo-esercizio .sh-r');ok(await righe()==='Squat',T+'liberato spazio: si salva nel giorno nuovo');
 await pieno();await tocca('#mo-giorno .sh-r');await libero();ok(await aperti()==='mo-giorno'&&await E(()=>document.getElementById('g-nome').value)==='Gambe',T+'memoria piena sul giorno: resta aperto');
 await tocca('#mo-giorno .sh-r');s=await scheda();ok(await aperti()===''&&s[2].nome==='Gambe'&&s[2].esercizi.length===1,T+'poi si salva');

 // ── 8. Due finestre ──
 await rimetti();await tocca('.day[data-id=g1] .day-tg');
 await E(()=>{const d=JSON.parse(localStorage.getItem('gymboard-v1'));d.peso.push({data:'2026-12-10',kg:80});localStorage.setItem('gymboard-v1',JSON.stringify(d));dispatchEvent(new StorageEvent('storage',{key:'gymboard-v1',newValue:'x'}));});await W(80);
 await tocca('#gio-list .add-row');await scrivi('#es-nome','Dip');await scrivi('#es-serie','3');await scrivi('#es-rep','8');await tocca('#mo-esercizio .sh-r');await tocca('#mo-giorno .sh-l');await scelta('Ignora modifiche');
 a=await salvato();ok(a.peso.length===1&&JSON.stringify(a.programmi)===JSON.stringify(DATI.programmi),T+'dati cambiati in un’altra finestra: Annulla rimette solo il giorno');
 await tocca('.day[data-id=g2] .day-tg');
 await E(()=>{const d=JSON.parse(localStorage.getItem('gymboard-v1'));d.programmi[0].scheda.pop();localStorage.setItem('gymboard-v1',JSON.stringify(d));dispatchEvent(new StorageEvent('storage',{key:'gymboard-v1',newValue:'x'}));});await poi();
 ok(await aperti()===''&&/eliminato/.test(await msg()),T+'giorno eliminato altrove: il foglio si chiude e lo dice');

 // ── 9. Tastiera del computer: Esc e Tab ──
 await rimetti();await tocca('.day[data-id=g1] .day-tg');await tocca('#gio-list .ex-row');await pg.keyboard.press('Escape');await poi();ok(await aperti()==='mo-giorno',T+'Esc: si torna al giorno');
 let fuori=0;for(let i=0;i<20;i++){await pg.keyboard.press('Tab');if(!await E(()=>!!document.activeElement.closest('#mo-giorno')))fuori++;}ok(!fuori,T+'Tab resta nel foglio');
 await pg.keyboard.press('Escape');await poi();ok(await aperti()==='',T+'Esc di nuovo: si chiude il giorno');

 // ── 10. Col dito: giu' = si torna indietro di un passo ──
 await rimetti();const cdp=await c.newCDPSession(pg),dito=async(sel,dy)=>{const r=await E(s=>{const q=document.querySelector(s).getBoundingClientRect();return {x:q.left+q.width/2,y:q.top+q.height/2};},sel);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x,y:r.y}]});for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r.x,y:r.y+dy*i/8}]});await W(16);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await W(500);await fin();};
 await tocca('.day[data-id=g1] .day-tg');await tocca('#gio-list .ex-row');await W(500);
 await dito('#mo-esercizio .sh-t',300);ok(await aperti()==='mo-giorno',T+'esercizio trascinato giu’: si torna al giorno');
 await tocca('#gio-list .ex-row');ok(await E(()=>document.getElementById('mo-esercizio').classList.contains('mo-dentro')),T+'riaperto: entra di nuovo da destra');await tocca('#mo-esercizio .sh-l');await W(400);
 await dito('#giorno-mo-title',300);ok(await aperti()==='',T+'giorno trascinato giu’: si chiude');

 // ── 11. In allenamento e fuori dal giorno il foglio esercizio e' quello di sempre ──
 await E(()=>{startSession('g1');openSessEditEs(0);});await poi();
 ok(await E(()=>!document.getElementById('mo-esercizio').classList.contains('mo-dentro')&&!document.getElementById('mo-esercizio').classList.contains('con-altro')&&document.getElementById('es-altro').hidden),T+'matita in allenamento: foglio di sempre, senza "un altro"');
 await E(()=>{closeMo();const k=confirmDel;confirmDel=(t,m,f)=>f();cancelSession();confirmDel=k;});await poi();
 // profilo diverso dal primo: Annulla resta in quel profilo
 await E(d=>{const o=JSON.parse(JSON.stringify(d));o.profili=[{id:'px',dati:JSON.parse(JSON.stringify(Object.assign({},d,{programmi:[{id:'q1',nome:'Q',scheda:[{id:'h1',nome:'Mio',colore:'#ef4444',desc:'',esercizi:[]}]}],programmaAttivoId:'q1',sessioni:[],settings:{restTimer:60}})))}];
  localStorage.setItem('gymboard-v1',JSON.stringify(o));localStorage.setItem('gymboard-profilo',JSON.stringify({id:'px'}));load();go('scheda');},DATI);await poi();
 await tocca('.day[data-id=h1] .day-tg');await tocca('#gio-list .add-row');await scrivi('#es-nome','Dip');await scrivi('#es-serie','3');await scrivi('#es-rep','8');await tocca('#mo-esercizio .sh-r');
 ok((await salvato()).profili[0].dati.programmi[0].scheda[0].esercizi.length===1,T+'altro profilo: l’esercizio va nel suo giorno');
 await tocca('#mo-giorno .sh-l');await scelta('Ignora modifiche');a=await salvato();
 ok(a.profili[0].dati.programmi[0].scheda[0].esercizi.length===0&&JSON.stringify(a.programmi)===JSON.stringify(DATI.programmi)&&await E(()=>S!==R&&getScheda()[0].id==='h1'),T+'Annulla: com’era, sempre in quel profilo');
 ok(!errs.length,T+'nessun errore JS '+errs.join(' | '));
 await c.close();}));
console.log(out.join('\n'));console.log('\nRISULTATO: '+pass+' superati, '+fail+' falliti');await b.close();process.exit(fail?1:0);})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);process.exit(1);});
