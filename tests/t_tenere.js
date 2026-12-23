// "Da tenere nella scheda" (v64, chiesto da Rantu il 2026-12-22): a fine allenamento si chiede OGNI modifica fatta
// durante l'allenamento, perche' solo chi si allena sa se vale anche per le prossime volte: ordine degli esercizi, campi
// della matita, nota, superset, giri e pause dei circuiti. Spente di base; quelle accese vanno nella scheda.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
const SCHEDA=[{id:'g1',nome:'Petto',esercizi:[
  {id:'e1',nome:'Panca Piana',presa:'Larga',serie:3,rep:'8',recupero:90,obiettivo:100,note:'Scapole chiuse',supersetGroup:'s1'},
  {id:'e2',nome:'Croci ai cavi',serie:3,rep:'12',supersetGroup:'s1'},
  {id:'e3',nome:'Squat',serie:3,rep:'5',warmupEnabled:true,warmupCount:2,warmupRep:'10',warmupRecupero:45,warmupPreRest:90,
    dropset:true,dropsetConfig:[{enabled:false,count:2},{enabled:false,count:2},{enabled:true,count:2}],dropsetCount:2,
    contrPeak:true,contrPeakSec:2,contrPeakConfig:[{enabled:true,secs:2},{enabled:true,secs:2},{enabled:true,secs:2}]},
  {id:'k1',tipo:'cardio',nome:'Tapis roulant',minuti:20,parametri:[]},
  {id:'c1',tipo:'circuito',nome:'Finisher',giri:2,pausaEs:15,pausaUguale:true,pausaGiro:60,esercizi:[{id:'m1',nome:'Burpees',modo:'rip',rep:'10',serie:1},{id:'m2',nome:'Plank',modo:'tempo',sec:30,serie:1}]},
  {id:'c2',tipo:'circuito',nome:'Addome',giri:2,pausaEs:15,pausaUguale:false,pausaGiro:60,esercizi:[{id:'m3',nome:'Crunch',modo:'rip',rep:'15',serie:1,pausa:10},{id:'m4',nome:'Obliqui',modo:'rip',rep:'15',serie:1,pausa:20}]},
  {id:'st1',tipo:'stretching',nome:'',minuti:5,voci:[]},
  {id:'e4',nome:'Curl',serie:3,rep:'10'}]},
 {id:'g2',nome:'Gambe',esercizi:[{id:'e9',nome:'Leg Press',serie:3,rep:'10'}]}];
(async()=>{const b=await chromium.launch();
for(const [theme,w] of [['light',390],['dark',320]]){const T=theme+' '+w+': ';
 const ctx=await b.newContext({viewport:{width:w,height:780},colorScheme:theme,hasTouch:true,isMobile:true,deviceScaleFactor:2});
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(s=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,seriePiuMeno:true,seriePassoEs:true},scheda:s,sessioni:[],peso:[]}));},SCHEDA);
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
 const via=async()=>{await E(()=>{if(_sess){closeMo();_chiudiSessione();}});await W(150);};
 const rimetti=()=>E(s=>{const p=S.programmi.find(x=>x.id===S.programmaAttivoId);p.scheda=JSON.parse(JSON.stringify(s));S.scheda=getScheda();S.sessioni=[];S.pr={};save();},SCHEDA);
 const inizia=async()=>{await via();await rimetti();await E(()=>startSession('g1'));await W(120);};
 // una serie fatta (se no, prima del riepilogo, chiede "Allenamento vuoto")
 const voci=async()=>{await E(()=>{closeMo();const i=_sess.esercizi.findIndex(e=>e.esercizioId==='e1'),s=_sess.esercizi[i].serie[0];s.peso='60';s.rep='8';s.completata=true;endSession();});await W(120);return E(()=>_aggCorrenti.map(a=>a.txt+' | '+a.sub.replace(/\u00a0/g,' ')));};
 const accendi=txt=>E(t=>{const i=_aggCorrenti.findIndex(a=>(a.txt+' | '+a.sub.replace(/\u00a0/g,' ')).includes(t));document.getElementById('agg-'+i).click();},txt);
 const salva=async()=>{await E(()=>saveSession());await W(250);};
 const giorno=()=>E(()=>JSON.parse(JSON.stringify(giornoById('g1').esercizi)));
 const ordine=()=>E(()=>giornoById('g1').esercizi.map(x=>x.id).join());
 const matita=(ei,f,a)=>E(([ei,f,a])=>{openSessEditEs(ei);(new Function('a',f))(a);saveEsercizio();},[ei,f,a]).then(()=>W(80));
 const campo=(id,v)=>`document.getElementById('${id}').value=${JSON.stringify(v)};`;
 // trascinamento vero: dito tenuto sul nome dell'esercizio 'da' e portato su 'a'
 const trascina=async(da,a)=>{await W(450);   // l'allenamento ha finito di salire
  await E(([da,a])=>{_sess.esercizi.forEach(e=>e.chiuso=true);renderSessionPage();const c=document.getElementById('sess-es-'+da),d=document.getElementById('sess-es-'+a),pg=document.getElementById('pg-session');
   c.scrollIntoView({block:'center'});const r=c.getBoundingClientRect(),q=d.getBoundingClientRect();
   window.__t={c:c.querySelector('.ex-title')||c,x:r.left+60,y0:r.top+20,y1:q.top+q.height/2};
   window.__ev=(t,y)=>{const tt=new Touch({identifier:1,target:__t.c,clientX:__t.x,clientY:y});__t.c.dispatchEvent(new TouchEvent(t,{bubbles:true,cancelable:true,touches:t==='touchend'?[]:[tt],targetTouches:t==='touchend'?[]:[tt],changedTouches:[tt]}));};
   __ev('touchstart',__t.y0);},[da,a]);
  await W(480);await E(()=>{__ev('touchmove',__t.y1);__ev('touchend',__t.y1);});await W(750);};   // dopo un trascinamento i tocchi valgono di nuovo dopo 0,7 s

 // ── 1. niente cambiato: nessuna domanda ──
 await inizia();ok((await voci()).length===0,T+'allenamento uguale alla scheda: nessuna voce');
 // matita aperta e salvata senza toccare nulla: nemmeno
 await E(()=>closeMo());for(const i of [0,1,2,9])await matita(i,'');
 let v=await voci();ok(v.length===0,T+'matita salvata senza cambiare nulla: nessuna voce ('+v.join('; ')+')');
 await via();ok(JSON.stringify((await giorno()).map(x=>x.id))===JSON.stringify(SCHEDA[0].esercizi.map(x=>x.id)),T+'scheda com\'era');

 // ── 2. ordine ──
 await inizia();await trascina(1,0);
 ok(await E(()=>_sess.esercizi.map(e=>e.esercizioId).slice(0,3).join()==='e2,e1,e3'),T+'trascinato: Croci prima di Panca');
 v=await voci();ok(v.length===1&&v[0]==='Ordine degli esercizi | Croci ai cavi, Panca Piana, poi come prima',T+'riepilogo: chiede il nuovo ordine ('+v+')');
 ok(await E(()=>!document.getElementById('agg-0').checked),T+'spento di base');
 await salva();ok(await ordine()==='e1,e2,e3,k1,c1,c2,st1,e4',T+'lasciato spento: scheda nell\'ordine di prima');
 ok(await E(()=>S.sessioni[0].esercizi.map(e=>e.esercizioId).slice(0,2).join()==='e2,e1'&&!('riord' in S.sessioni[0])&&!('da' in S.sessioni[0])&&S.sessioni[0].esercizi.every(e=>!('da' in e)&&!('mat' in e))),T+'Storico: ordine vero dell\'allenamento, senza dati in piu\'');
 await inizia();await trascina(1,0);await voci();await accendi('Ordine');await E(()=>{closeMo();quickSaveSession();});
 v=await voci();ok(await E(()=>document.getElementById('agg-0').checked),T+'scelta ricordata tornando all\'allenamento');
 await salva();ok(await ordine()==='e2,e1,e3,k1,c1,c2,st1,e4',T+'acceso: la scheda prende il nuovo ordine ('+await ordine()+')');
 ok(await E(()=>/scheda aggiornata/.test(document.getElementById('notif').textContent)),T+'messaggio: scheda aggiornata');
 await E(()=>startSession('g1'));await W(100);ok(await E(()=>_sess.esercizi[0].esercizioId==='e2'),T+'il prossimo allenamento parte cosi\'');
 // riportato al posto di prima: niente da chiedere
 await inizia();await trascina(1,0);await trascina(1,0);v=await voci();
 ok(await E(()=>_sess.esercizi[0].esercizioId==='e1')&&v.length===0,T+'spostato e riportato al suo posto: nessuna domanda');
 // oltre cardio e circuiti (un circuito si muove intero)
 await inizia();await trascina(await E(()=>_sess.esercizi.length-1),2);v=await voci();
 ok(v.length===1&&v[0]==='Ordine degli esercizi | Dopo Croci ai cavi: Curl, Squat, Tapis roulant, Finisher, Addome, Stretching',T+'ordine con cardio, circuiti e stretching ('+v+')');
 await accendi('Ordine');await salva();ok(await ordine()==='e1,e2,e4,e3,k1,c1,c2,st1',T+'scheda: Curl prima di Squat, circuiti interi ('+await ordine()+')');
 // esercizio aggiunto e portato in alto: tenuto, va al posto dove l'hai messo
 for(const conOrdine of [true,false]){
  await inizia();await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Dip';document.getElementById('es-serie').value='4';document.getElementById('es-rep').value='10';document.getElementById('es-save-to-plan').checked=true;saveEsercizio();});await W(150);
  await trascina(await E(()=>_sess.esercizi.length-1),0);v=await voci();
  ok(v.some(x=>/^Dip \| Esercizio aggiunto/.test(x))&&v.some(x=>x.startsWith('Ordine degli esercizi | Dip, Panca Piana')),T+'aggiunto e portato in cima: due voci');
  if(conOrdine)await accendi('Ordine');await salva();
  const n=await E(()=>giornoById('g1').esercizi.map(x=>x.nome||x.id).join());
  ok(conOrdine?n.startsWith('Dip,Panca Piana,Croci'):n.startsWith('Panca Piana,Croci')&&n.endsWith('Curl,Dip'),T+(conOrdine?'ordine acceso: Dip in cima':'ordine spento: Dip in fondo')+' ('+n+')');
 }
 // aggiunto NON tenuto ma ordine si': la scheda non prende l'aggiunto
 await inizia();await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Dip';document.getElementById('es-serie').value='4';document.getElementById('es-rep').value='10';saveEsercizio();});await W(150);
 await trascina(await E(()=>_sess.esercizi.length-1),0);await voci();await accendi('Ordine');await salva();
 ok(await ordine()==='e1,e2,e3,k1,c1,c2,st1,e4'&&await E(()=>!/scheda aggiornata/.test(document.getElementById('notif').textContent)),T+'aggiunto non tenuto: la scheda resta com\'era, e il messaggio non dice il contrario');
 // la scheda riordinata mentre l'allenamento e' ridotto: non si chiede (non l'ha cambiata l'allenamento)
 await inizia();await E(()=>{const e=giornoById('g1').esercizi;e.unshift(e.pop());save();});v=await voci();ok(v.length===0,T+'ordine cambiato nella Scheda nel frattempo: nessuna domanda');

 // ── 3. matita: ogni campo ──
 await inizia();
 await matita(0,campo('es-nome','Panca Inclinata')+campo('es-presa','Stretta')+campo('es-obiettivo','110,5')+campo('es-note','Gomiti stretti')+campo('es-passo','1,25')+"document.getElementById('es-corpo').checked=true;");
 await matita(2,campo('es-warmup-rep','12')+campo('es-warmup-recupero','60')+campo('es-warmup-pre-rest','120')+
  "var d=document.querySelectorAll('#es-dropset-config .per-serie-row');d[1].querySelector('input[type=checkbox]').checked=true;d[1].querySelector('select').value='1';"+
  "var c=document.querySelectorAll('#es-contr-per-serie .per-serie-row');c.forEach(function(r){r.querySelector('input[type=number]').value='3';});");
 v=await voci();const att=['Panca Inclinata | Nome: Panca Piana → Panca Inclinata','Panca Inclinata | Presa: Larga → Stretta','Panca Inclinata | Obiettivo: 100 kg → 110,5 kg',
  'Panca Inclinata | Passo del peso: predefinito → 1,25 kg','Panca Inclinata | Ora a corpo libero','Panca Inclinata | Nota: “Gomiti stretti”',
  'Squat | Contrazione di picco: 3 s in ogni serie','Squat | Dropset: serie 2 (1 drop), serie 3 (2 drop)','Squat | Riscaldamento: 10 → 12 ripetizioni','Squat | Recupero nel riscaldamento: 45 s → 1 min','Squat | Recupero dopo il riscaldamento: 1:30 → 2 min'];
 ok(JSON.stringify(v)===JSON.stringify(att),T+'matita: una voce per ogni modifica'+(JSON.stringify(v)===JSON.stringify(att)?'':' ATTESE '+att.join('; ')+' AVUTE '+v.join('; ')));
 ok(await E(()=>_aggCorrenti.every((a,i)=>!document.getElementById('agg-'+i).checked)),T+'tutte spente di base');
 await E(()=>{document.getElementById('agg-h').scrollIntoView({block:'start'});});await W(250);
 await pg.screenshot({path:__dirname+'/out/tenere-'+theme+'-'+w+'.png'});
 ok(await E(()=>{const m=document.getElementById('mo-session-end');return document.documentElement.scrollWidth<=innerWidth&&[...m.querySelectorAll('.cell')].every(c=>{const l=c.querySelector('.cell-l').getBoundingClientRect(),s=c.querySelector('.sw');return !s||l.right<=s.getBoundingClientRect().left+1;});}),T+'niente fuori schermo, testi e interruttori non si toccano');
 await salva();ok(JSON.stringify((await giorno())[0])===JSON.stringify(await E(s=>{const x=JSON.parse(JSON.stringify(s[0].esercizi[0]));return x;},SCHEDA))||(await giorno())[0].nome==='Panca Piana',T+'spente: la scheda non cambia');
 // le stesse, tenute tutte
 await inizia();
 await matita(0,campo('es-nome','Panca Inclinata')+campo('es-presa','Stretta')+campo('es-obiettivo','110,5')+campo('es-note','Gomiti stretti')+campo('es-passo','1,25')+"document.getElementById('es-corpo').checked=true;");
 await matita(2,campo('es-warmup-rep','12')+campo('es-warmup-recupero','60')+campo('es-warmup-pre-rest','120')+
  "var d=document.querySelectorAll('#es-dropset-config .per-serie-row');d[1].querySelector('input[type=checkbox]').checked=true;d[1].querySelector('select').value='1';"+
  "var c=document.querySelectorAll('#es-contr-per-serie .per-serie-row');c.forEach(function(r){r.querySelector('input[type=number]').value='3';});");
 await voci();await pg.click('label:has(#tieni-tutte)');await W(80);await salva();
 let g=await giorno(),P=g[0],Q=g[2];
 ok(P.nome==='Panca Inclinata'&&P.presa==='Stretta'&&P.obiettivo===110.5&&P.passo===1.25&&P.corpoLibero===true&&P.note==='Gomiti stretti'&&P.id==='e1'&&P.rep==='8'&&P.serie===3,T+'Tieni tutte: Panca aggiornata nella scheda, stesso codice');
 ok(Q.warmupRep==='12'&&Q.warmupRecupero===60&&Q.warmupPreRest===120&&Q.contrPeakConfig.every(c=>c.secs===3)&&Q.dropsetConfig.map(c=>c.enabled?+c.count:0).join()==='0,1,2',T+'Tieni tutte: Squat aggiornato (riscaldamento, contrazione, drop)');
 ok(await E(()=>S.esDb.includes('Panca Inclinata')&&S.presaDb.includes('Stretta')),T+'nome e presa nuovi anche negli elenchi');
 await E(()=>startSession('g1'));await W(100);v=await voci();ok(v.length===0,T+'il prossimo allenamento parte dalla scheda nuova: nessuna domanda');
 // solo una tenuta
 await inizia();await matita(0,campo('es-obiettivo','110')+campo('es-presa','Stretta'));await voci();await accendi('Obiettivo');await salva();
 P=(await giorno())[0];ok(P.obiettivo===110&&P.presa==='Larga',T+'solo l\'obiettivo acceso: la presa resta Larga');
 // con "Salva anche nella scheda" gia' acceso nella matita: non si chiede due volte
 await inizia();await matita(0,campo('es-obiettivo','120')+campo('es-note','x')+"document.getElementById('es-save-to-plan').checked=true;");
 v=await voci();ok(v.length===0&&(await giorno())[0].obiettivo===120,T+'"Salva anche nella scheda": gia\' tenuto, nessuna domanda');
 // cambiato e rimesso com'era
 await inizia();await matita(0,campo('es-obiettivo','120'));await matita(0,campo('es-obiettivo','100'));ok((await voci()).length===0,T+'cambiato e rimesso com\'era: nessuna domanda');
 // cambiato nella Scheda mentre l'allenamento e' ridotto: non si chiede di tornare indietro
 await inizia();await E(()=>{const e=giornoById('g1').esercizi[0];e.obiettivo=130;e.note='Nuova';save();});await matita(0,'');ok((await voci()).length===0,T+'cambiato nella Scheda nel frattempo: nessuna domanda');
 // serie in piu' con drop e contrazione su tutte: solo la voce delle serie, e la serie nuova li ha
 await inizia();await E(()=>{const e=giornoById('g1').esercizi[2];e.dropsetConfig.forEach(c=>c.enabled=true);save();_chiudiSessione();startSession('g1');});await W(100);
 await matita(2,"var s=document.getElementById('es-serie');s.value='4';s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));");
 const dd=await E(()=>JSON.stringify([_dsSerie(_sess.esercizi[2]),_cpSerie(_sess.esercizi[2])]));v=await voci();
 if(dd==='[[2,2,2,2],[2,2,2,2]]'){ok(v.join()==='Squat | Serie: 3 → 4',T+'una serie in piu\' uguale alle altre: solo la voce delle serie ('+v+')');
  await accendi('Serie');await salva();Q=(await giorno())[2];ok(Q.serie===4&&Q.dropsetConfig.length===4&&Q.dropsetConfig[3].enabled&&Q.contrPeakConfig.length===4,T+'e la quarta serie della scheda ha drop e contrazione');}
 else{ok(v.some(x=>x==='Squat | Serie: 3 → 4'),T+'serie in piu\' con la matita ('+dd+'): '+v.join('; '));await salva();}
 // drop e contrazione spenti; nota tolta; riscaldamento nuovo con i suoi tempi
 await inizia();await matita(2,"['es-dropset','es-contr-peak'].forEach(function(i){var c=document.getElementById(i);c.checked=false;c.dispatchEvent(new Event('change',{bubbles:true}));});");
 await matita(0,campo('es-note','')+"var c=document.getElementById('es-warmup');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));"+campo('es-warmup-count','3')+campo('es-warmup-rep','15')+campo('es-warmup-recupero','30'));
 v=await voci();ok(v.join('; ')==='Panca Piana | Riscaldamento: 0 → 3 serie; Panca Piana | Nota tolta; Squat | Contrazione di picco: spenta; Squat | Dropset: spento',T+'spenti e tolti ('+v.join('; ')+')');
 await pg.click('label:has(#tieni-tutte)');await W(80);await salva();g=await giorno();
 ok(g[0].note===''&&g[0].warmupEnabled&&g[0].warmupCount===3&&g[0].warmupRep==='15'&&g[0].warmupRecupero===30&&!g[2].dropset&&!g[2].contrPeak,T+'tenuti: nota tolta, riscaldamento con ripetizioni e tempi, drop e contrazione spenti');

 // ── 4. nota scritta sotto l'esercizio e recuperi cambiati nella barra ──
 await inizia();await E(()=>{updEsNote(9,'Polsi fermi  ');startExTimer(2,45,'wu');restPreset(75);restSkip();startExTimer(2,90,'wupre');restPreset(180);restSkip();});
 v=await voci();ok(v.join('; ')==='Squat | Recupero nel riscaldamento: 45 s → 1:15; Squat | Recupero dopo il riscaldamento: 1:30 → 3 min; Curl | Nota: “Polsi fermi”',T+'nota e recuperi del riscaldamento ('+v.join('; ')+')');
 await pg.click('label:has(#tieni-tutte)');await W(80);await salva();g=await giorno();ok(g[2].warmupRecupero===75&&g[2].warmupPreRest===180&&g[7].note==='Polsi fermi',T+'tenuti nella scheda');
 await E(()=>openEsercizio('g1','e3'));await W(200);ok(await E(()=>document.getElementById('es-warmup-recupero').value==='75'&&document.getElementById('es-warmup-recupero').selectedOptions[0].textContent==='1:15'),T+'1:15 si vede nel foglio dell\'esercizio (prima diventava 45 s salvando)');await E(()=>closeMo());
 // nota lunga: accorciata nel riepilogo, intera nella scheda
 await inizia();const lunga='Scendi piano, tieni due secondi in basso e risali senza slancio, tenendo sempre la schiena ferma sulla panca';
 await E(t=>updEsNote(0,t),lunga);v=await voci();ok(v.length===1&&v[0].length<120&&v[0].endsWith('…”'),T+'nota lunga: accorciata');await accendi('Nota');await salva();ok((await giorno())[0].note===lunga,T+'nella scheda la nota intera');
 // testo con codice: solo testo
 await inizia();await E(()=>{window.__x=0;updEsNote(0,'<img src=x onerror="window.__x=1">');});await matita(1,campo('es-nome','<b onclick=1>Croci</b>'));await voci();await W(150);
 ok(await E(()=>window.__x===0&&!document.querySelector('#session-end-summary img,#session-end-summary b')),T+'testi mostrati come testo, mai eseguiti');
 // esercizio aggiunto: la nota scritta sotto si chiede a parte
 await inizia();await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Dip';document.getElementById('es-serie').value='4';document.getElementById('es-rep').value='10';saveEsercizio();updEsNote(_sess.esercizi.length-1,'Busto avanti');});await W(100);
 v=await voci();ok(v.join('; ')==='Dip | Esercizio aggiunto, 4 serie; Dip | Nota: “Busto avanti”',T+'aggiunto con una nota: due voci ('+v.join('; ')+')');
 await accendi('Nota');ok(await E(()=>!document.getElementById('agg-0').checked),T+'accendere la nota non accende l\'esercizio');
 await accendi('Esercizio aggiunto');await salva();ok(await E(()=>giornoById('g1').esercizi.find(x=>x.nome==='Dip').note==='Busto avanti'),T+'tenuti tutti e due: Dip nella scheda con la nota');

 // ── 5. superset ──
 await inizia();await matita(0,campo('es-superset','2'));   // Panca: da Croci a Squat
 v=await voci();ok(v.join()==='Superset | Panca Piana in superset con Squat; Panca Piana e Croci ai cavi non più in superset',T+'superset cambiato: una voce sola ('+v+')');
 await salva();g=await giorno();ok(g[0].supersetGroup==='s1'&&g[1].supersetGroup==='s1'&&!g[2].supersetGroup,T+'spento: superset della scheda come prima');
 await inizia();await matita(0,campo('es-superset','2'));await voci();await accendi('Superset');await salva();g=await giorno();
 ok(g[0].supersetGroup&&g[0].supersetGroup===g[2].supersetGroup&&!g[1].supersetGroup,T+'acceso: Panca con Squat, Croci da sola');
 await inizia();await matita(1,campo('es-superset',''));v=await voci();ok(v.join()==='Superset | Panca Piana e Croci ai cavi non più in superset',T+'superset sciolto ('+v+')');
 await accendi('Superset');await salva();g=await giorno();ok(!g[0].supersetGroup&&!g[1].supersetGroup,T+'acceso: sciolto anche nella scheda');

 // ── 6. circuiti: giri e pause ──
 await inizia();await E(()=>{const i=_sess.esercizi.findIndex(e=>e.esercizioId==='m1'),j=_sess.esercizi.findIndex(e=>e.esercizioId==='m3');ciAggiungiGiro(i);_circPausaCambia(i,'circ:es',30);_circPausaCambia(i,'circ:giro',90);_circPausaCambia(j,'circ:dopo',25);});
 v=await voci();ok(v.join('; ')==='Finisher | Giri: 2 → 3; Finisher | Pausa tra gli esercizi: 15 s → 30 s; Finisher | Pausa a fine giro: 1 min → 1:30; Addome | Pausa dopo: Crunch 10 s → 25 s',T+'circuiti ('+v.join('; ')+')');
 await E(()=>{quickSaveSession();const x=JSON.parse(localStorage.getItem('gymboard-active')).sess;_sess=x;});ok((await voci()).length===4,T+'anche riaprendo l\'app a meta\'');
 await pg.click('label:has(#tieni-tutte)');await W(80);await salva();g=await giorno();
 ok(g[4].giri===3&&g[4].pausaEs===30&&g[4].pausaGiro===90&&g[5].giri===2&&g[5].esercizi[0].pausa===25&&g[5].esercizi[1].pausa===20,T+'tenuti: giri e pause nella scheda, il resto com\'era');

 // ── 7. allenamento iniziato con la v63 (senza lo stato di partenza): niente errori ──
 await inizia();await matita(0,campo('es-obiettivo','120'));await E(()=>{delete _sess.da;_sess.esercizi.forEach(e=>{delete e.da;delete e.mat;});});
 await trascina(1,0);v=await voci();ok(v.length===1&&/^Ordine/.test(v[0]),T+'allenamento ripreso dalla versione di prima: si apre il riepilogo ('+v+')');await salva();
 // memoria piena: scheda e allenamento restano com'erano
 await inizia();await trascina(1,0);await voci();await accendi('Ordine');
 await E(()=>{window.__si=Storage.prototype.setItem;Storage.prototype.setItem=function(k,x){if(k==='gymboard-v1')throw new DOMException('piena','QuotaExceededError');return window.__si.call(this,k,x);};saveSession();});await W(250);
 ok(await E(()=>!!_sess&&giornoById('g1').esercizi[0].id==='e1'),T+'memoria piena: niente cambia, l\'allenamento resta aperto');
 await E(()=>{Storage.prototype.setItem=window.__si;closeMo();});await via();
 ok(errs.length===0,T+'nessun errore JS '+errs.slice(0,3).join(' | '));
 await ctx.close();}
await b.close();console.log('RISULTATO: '+pass+' superati, '+fail+' falliti');process.exit(fail?1:0);})().catch(e=>{console.log('INTERROTTO',e.message.slice(0,600));process.exit(1);});
