// Allenamento: "Un esercizio aperto alla volta" (Impostazioni › Allenamento, acceso di base con gli esercizi da aprire
// e chiudere): aprendone uno si chiude quello aperto; superset e circuiti contano come uno; l'esercizio toccato resta
// sotto il dito; serie o esercizio aggiunti; ripresa dopo la chiusura dell'app; spento = come prima.
// In piu': "Ultima volta" con un riquadro per serie (come nella v41), leggibile e dentro lo schermo anche a 320 px.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const SEED=()=>{if(localStorage.getItem('gymboard-v1'))return;
  const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
  const ser=a=>a.map(([p,r])=>({peso:p,rep:String(r),completata:true}));
  localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},
    scheda:[{id:'g1',nome:'Petto',colore:'#f97316',esercizi:[
      {id:'e1',nome:'Panca',serie:5,rep:'8'},
      {id:'e2',nome:'Croci',serie:3,rep:'10',supersetGroup:'ss'},{id:'e3',nome:'Push down',serie:3,rep:'10',supersetGroup:'ss'},
      {id:'e4',nome:'Dip',serie:2,rep:'8'},
      {id:'c1',tipo:'circuito',nome:'Addome',giri:2,pausaEs:15,pausaGiro:60,esercizi:[{id:'k1',nome:'Crunch',modo:'rip',rep:15,serie:1},{id:'k2',nome:'Plank',modo:'tempo',sec:30,serie:1}]},
      {id:'d1',tipo:'cardio',nome:'Tapis roulant',minuti:10,parametri:[]}]}],
    sessioni:[{id:'s1',schedaId:'g1',data:d(3),durata:60,esercizi:[
      {esercizioId:'e1',nome:'Panca',serie:ser([[102.5,8],[102.5,8],[100,7],[97.5,7],[95,6]])}]}],peso:[]}));};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({...devices['iPhone 15 Pro'],colorScheme:theme});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:require('fs').readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
await pg.addInitScript(SEED);await pg.goto(APP);await pg.waitForTimeout(400);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),T=theme+': ';
// stato: A aperto, C chiuso, per ogni esercizio dell'allenamento (il circuito sono 2 esercizi, il cardio 1)
const stato=()=>E(()=>_sess.esercizi.map(e=>e.chiuso?'C':'A').join(''));
const esci=()=>E(()=>{const c=confirmDel;confirmDel=(t,m,f)=>f();cancelSession();confirmDel=c;});
const tocca=async sel=>{await E(s=>document.querySelector(s).scrollIntoView({block:'center'}),sel);await W(100);await pg.tap(sel);await W(350);};

// ── 1. Impostazioni ──
await E(()=>openSettings('allenamento'));await W(300);
const riga=()=>E(()=>({vis:document.getElementById('set-es-uno-row').style.display!=='none'&&document.getElementById('set-es-uno-row').offsetParent!==null,on:document.getElementById('set-es-uno').checked,t:document.querySelector('#set-es-uno-row .cell-t').textContent}));
let r=await riga();ok(r.vis&&r.on&&r.t==='Un esercizio aperto alla volta',T+'Impostazioni › Allenamento: "Un esercizio aperto alla volta", acceso di base');
ok(await E(()=>{const a=document.getElementById('set-es-chiudibili').closest('.cell'),b=document.getElementById('set-es-uno-row');return a.nextElementSibling===b;}),T+'sta subito sotto "Esercizi da aprire e chiudere"');
await pg.click('#set-es-chiudibili + .sw-track').catch(async()=>{await E(()=>{const c=document.getElementById('set-es-chiudibili');c.checked=!c.checked;c.dispatchEvent(new Event('change'));});});await W(150);
ok(!(await riga()).vis,T+'esercizi sempre aperti: la riga si nasconde (non avrebbe senso)');
await E(()=>{const c=document.getElementById('set-es-chiudibili');c.checked=true;c.dispatchEvent(new Event('change'));});await W(150);
ok((await riga()).vis,T+'riattivati: la riga ricompare');
await E(()=>{document.getElementById('set-es-uno').checked=false;saveSettings();});await W(300);
ok(await E(()=>S.settings.esUnoAllaVolta===false&&JSON.parse(localStorage.getItem('gymboard-v1')).settings.esUnoAllaVolta===false),T+'Salva: spento e salvato');
await E(()=>openSettings('allenamento'));await W(300);
ok((await riga()).on===false,T+'riaprendo le Impostazioni resta spento');
await E(()=>{document.getElementById('set-es-uno').checked=true;saveSettings();});await W(300);
ok(await E(()=>S.settings.esUnoAllaVolta===true),T+'Salva: di nuovo acceso');
await E(()=>{closeMo&&closeMo();});await W(200);

// ── 2. Un esercizio alla volta ──
await E(()=>startSession('g1'));await W(400);
ok(await stato()==='ACCCCCC',T+'all\'inizio: aperto solo il primo ('+await stato()+')');
await tocca('#sess-es-3 .ex-tg');
ok(await stato()==='CCCACCC',T+'aprendo Dip si chiude Panca ('+await stato()+')');
await tocca('#sess-es-2 .ex-tg');
ok(await stato()==='CAACCCC',T+'aprendo un esercizio del superset si apre tutto il superset e si chiude Dip ('+await stato()+')');
await tocca('#sess-circ-4 .ex-tg');
ok(await stato()==='CCCCAAC',T+'aprendo il circuito si apre tutto (conta come uno) e si chiude il superset ('+await stato()+')');
await tocca('#sess-es-6 .ex-tg');
ok(await stato()==='CCCCCCA',T+'aprendo il cardio si chiude il circuito ('+await stato()+')');
await tocca('#sess-es-6 .ex-tg');
ok(await stato()==='CCCCCCC',T+'toccando quello aperto si chiude: possono restare tutti chiusi ('+await stato()+')');
await E(()=>document.querySelector('#sess-es-1 .ex-tg').focus());await pg.keyboard.press('Enter');await W(300);
ok(await stato()==='CAACCCC',T+'con la tastiera (Invio sul nome) funziona allo stesso modo ('+await stato()+')');
// l'esercizio toccato resta sotto il dito anche se sopra se ne chiude uno lungo
await E(()=>{_sess.esercizi.forEach((e,i)=>{e.chiuso=i!==0;});renderSessionPage();document.getElementById('pg-session').scrollTop=0;});await W(200);
const y0=await E(()=>{const t=document.querySelector('#sess-es-3 .ex-tg'),sc=document.getElementById('pg-session');
  // Dip a 200 px dall'alto, Panca (aperto, lungo) sopra e fuori schermo
  sc.scrollTop+=t.getBoundingClientRect().top-200;return t.getBoundingClientRect().top;});
const altP=await E(()=>document.getElementById('sess-es-0').getBoundingClientRect().height);
await pg.tap('#sess-es-3 .ex-tg');await W(350);
const y1=await E(()=>document.querySelector('#sess-es-3 .ex-tg').getBoundingClientRect().top);
ok(await stato()==='CCCACCC'&&Math.abs(y1-y0)<=2,T+'sopra si chiude Panca ('+Math.round(altP)+' px): Dip resta sotto il dito ('+Math.round(y0)+' -> '+Math.round(y1)+')');
await pg.screenshot({path:__dirname+'/out/unoalla-'+theme+'.png'});
// serie aggiunta a un esercizio chiuso: si apre lui solo
await E(()=>_aggiungiSerie(0,false));await W(300);
ok(await stato()==='ACCCCCC'&&await E(()=>_sess.esercizi[0].serie.length===6),T+'serie aggiunta a Panca (chiuso): si apre Panca e si chiude Dip ('+await stato()+')');
// esercizio aggiunto durante l'allenamento: si apre lui solo
await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Alzate';document.getElementById('es-serie').value='3';const r=document.getElementById('es-recupero');r.value=[...r.options].find(o=>o.value).value;saveEsercizio();});await W(400);
ok(await stato()==='CCCCCCCA'&&await E(()=>_sess.esercizi[7].nome==='Alzate'),T+'esercizio aggiunto: si apre solo quello nuovo ('+await stato()+')');
// finito un esercizio (chiusura automatica): si apre il prossimo, uno solo
await E(()=>{_sess.esercizi.forEach((e,i)=>{e.chiuso=i!==3;});renderSessionPage();
  _sess.esercizi[3].serie.forEach((s,i)=>{updSet(3,i,'peso','50');updSet(3,i,'rep','8');toggleSet(3,i);});});await W(1200);
ok(await stato()==='CCCCAAC'+'C',T+'Dip finito: si chiude e si apre il circuito, nient\'altro ('+await stato()+')');
// ripresa dopo la chiusura dell'app: lo stesso esercizio aperto
await E(()=>{restSkip&&restSkip();quickSaveSession();_sess=null;document.getElementById('pg-session').classList.remove('on');document.getElementById('session-content').innerHTML='';_checkRecovery();});await W(400);
await pg.click('#rec-yes');await W(400);
ok(await stato()==='CCCCAACC',T+'app riaperta e allenamento ripreso: aperto lo stesso ('+await stato()+')');
// spento: si apre senza chiudere gli altri (come prima)
await E(()=>{S.settings.esUnoAllaVolta=false;save();renderSessionPage();});await W(200);
await tocca('#sess-es-0 .ex-tg');
ok(await stato()==='ACCCAACC',T+'impostazione spenta: Panca si apre e il circuito resta aperto ('+await stato()+')');
await tocca('#sess-es-1 .ex-tg');
ok(await stato()==='AAACAACC',T+'impostazione spenta: il superset si apre insieme, gli altri restano ('+await stato()+')');
await E(()=>_aggiungiSerie(3,false));await W(300);
ok(await stato()==='AAAAAACC',T+'impostazione spenta: serie aggiunta a Dip, si apre senza chiudere gli altri ('+await stato()+')');
// esercizi sempre aperti: l'impostazione non conta
await E(()=>{S.settings.esUnoAllaVolta=true;S.settings.esChiudibili=false;save();renderSessionPage();});await W(200);
ok(await E(()=>!document.querySelector('#pg-session .ex-card.chiuso')&&!document.querySelector('#pg-session .ex-tg')),T+'esercizi sempre aperti: tutti aperti, niente da toccare');
await E(()=>_aggiungiSerie(2,false));await W(300);
ok(await E(()=>!document.querySelector('#pg-session .ex-card.chiuso')),T+'esercizi sempre aperti: una serie aggiunta non chiude gli altri');
await E(()=>{S.settings.esChiudibili=true;delete S.settings.esUnoAllaVolta;save();});
await esci();

// ── 3. Ultima volta: un riquadro per serie ──
for(const w of [390,320]){
  await pg.setViewportSize({width:w,height:844});
  await E(()=>startSession('g1'));await W(400);
  const u=await E(()=>{const v=document.querySelector('#sess-es-0 .ultima-v'),cs=[...v.querySelectorAll('.ultima-c')],card=document.getElementById('sess-es-0').getBoundingClientRect();
    const st=getComputedStyle(cs[0]),bg=st.backgroundColor;
    const righe=new Set(cs.map(c=>Math.round(c.getBoundingClientRect().top))).size;
    const sovr=cs.some((a,i)=>cs.some((b2,j)=>{if(i>=j)return false;const x=a.getBoundingClientRect(),y=b2.getBoundingClientRect();return x.left<y.right-0.5&&y.left<x.right-0.5&&x.top<y.bottom-0.5&&y.top<x.bottom-0.5;}));
    return {n:cs.length,sep:!!v.querySelector('.ultima-sep'),bg:bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent',rad:parseFloat(st.borderRadius),
      testo:cs.map(c=>c.textContent).join('|'),dentro:cs.every(c=>{const x=c.getBoundingClientRect();return x.left>=card.left&&x.right<=card.right+0.5;}),
      unaRiga:cs.every(c=>c.getBoundingClientRect().height<40),righe,sovr,fuori:document.documentElement.scrollWidth>innerWidth};});
  ok(u.n===5&&!u.sep&&u.bg&&u.rad>=8&&u.testo==='102,5 × 8|102,5 × 8|100 × 7|97,5 × 7|95 × 6',T+w+' px: "Ultima volta" con un riquadro per serie, senza puntini ('+u.testo+')');
  ok(u.dentro&&u.unaRiga&&!u.sovr&&!u.fuori,T+w+' px: riquadri interi dentro la scheda, ognuno su una riga, nessuno sovrapposto ('+u.righe+' righe)');
  await E(()=>document.getElementById('sess-es-0').scrollIntoView());await W(150);
  await pg.screenshot({path:__dirname+'/out/ultima-'+w+'-'+theme+'.png'});
  await esci();
}
ok(errs.length===0,T+'nessun errore JS '+errs.join(' | '));
await ctx.close();}
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
