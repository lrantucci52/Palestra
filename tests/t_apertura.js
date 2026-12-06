// Allenamento: esercizi aperti all'inizio (solo il primo o il suo superset), apertura a gruppi, apertura del
// prossimo dopo un esercizio finito (Impostazioni: il successivo / il primo da finire), e pillola col peso
// dell'ultima volta sul campo kg vuoto (solo quella serie, solo il peso, annullabile)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const SEED=()=>{if(localStorage.getItem('gymboard-v1'))return;
  const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
  const ser=(a)=>a.map(([p,r,w])=>({peso:p,rep:String(r),completata:true,warmup:!!w}));
  localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},
    scheda:[{id:'g1',nome:'Petto',colore:'#f97316',esercizi:[
      {id:'e1',nome:'Panca',serie:4,rep:'8-10'},
      {id:'e2',nome:'Croci',serie:3,rep:'10',supersetGroup:'ss'},{id:'e3',nome:'Push down',serie:3,rep:'10',supersetGroup:'ss'},
      {id:'e4',nome:'Dip',serie:2,rep:'8'},{id:'e5',nome:'Lento',presa:'Manubri',serie:3,rep:'8'}]},
     {id:'g2',nome:'Superset primo',colore:'#3b82f6',esercizi:[{id:'f1',nome:'A',serie:2,rep:'8',supersetGroup:'x'},{id:'f2',nome:'B',serie:2,rep:'8',supersetGroup:'x'},{id:'f3',nome:'C',serie:2,rep:'8'}]}],
    sessioni:[
      // piu' vecchio: valori diversi (non devono essere usati)
      {id:'s0',schedaId:'g1',data:d(10),durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',serie:ser([[40,8],[40,8],[40,8],[40,8]])}]},
      // ultima volta utile: riscaldamento segnato in mezzo, pesi diversi per serie
      {id:'s1',schedaId:'g1',data:d(3),durata:60,esercizi:[
        {esercizioId:'e1',nome:'Panca',serie:ser([[40,10,1],[60,10],[60,10],[57.5,10],[57.5,9]])},
        {esercizioId:'e2',nome:'Croci',serie:ser([[20,10],[0,10],[20,10]])},
        // Lento con un'altra presa: non va usato per "Lento (Manubri)"
        {esercizioId:'zz',nome:'Lento',presa:'Bilanciere',serie:ser([[50,8],[50,8],[50,8]])}]},
      // dopo: un allenamento senza pesi per la Panca (non e' "utile")
      {id:'s2',schedaId:'g1',data:d(1),durata:20,esercizi:[{esercizioId:'e1',nome:'Panca',serie:[{peso:0,rep:'',completata:false}]}]}],peso:[]}));};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({...devices['iPhone 15 Pro'],colorScheme:theme});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(SEED);await pg.goto(APP);await pg.waitForTimeout(400);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),T=theme+': ';
const stato=()=>E(()=>_sess.esercizi.map(e=>e.chiuso?'C':'A').join(''));
const esci=()=>E(()=>{const c=confirmDel;confirmDel=(t,m,f)=>f();cancelSession();confirmDel=c;});
const finisci=ei=>E(ei=>{_sess.esercizi[ei].serie.forEach((s,i)=>{updSet(ei,i,'peso','50');updSet(ei,i,'rep','8');toggleSet(ei,i);});},ei);

// ── 1. Apertura degli esercizi ──
await E(()=>startSession('g1'));await W(300);
ok(await stato()==='ACCCC',T+'all\'inizio e\' aperto solo il primo esercizio ('+await stato()+')');
ok(await E(()=>getComputedStyle(document.querySelector('#sess-es-1 .ex-head')).display!=='none'&&/Da fare/.test(document.querySelector('#sess-es-1 .ex-sub').textContent)&&document.querySelector('#sess-es-1 .set-row-swipe').offsetParent===null),T+'gli altri: chiusi, con nome e stato delle serie');
await pg.tap('#sess-es-2 .ex-tg');await W(300);
ok(await stato()==='CAACC',T+'aprendo un esercizio del superset si apre tutto il superset (uno alla volta: Panca si chiude) ('+await stato()+')');
await pg.tap('#sess-es-4 .ex-tg');await W(300);
ok(await stato()==='CCCCA',T+'si puo\' aprire anche fuori ordine (uno alla volta: il superset si chiude) ('+await stato()+')');
// "Un esercizio aperto alla volta" spento: si aprono e chiudono uno per uno
await E(()=>{S.settings.esUnoAllaVolta=false;});
await pg.tap('#sess-es-0 .ex-tg');await W(300);await pg.tap('#sess-es-2 .ex-tg');await W(300);
ok(await stato()==='AAACA',T+'uno alla volta spento: si aprono senza chiudere gli altri ('+await stato()+')');
await pg.tap('#sess-es-1 .ex-tg');await W(300);
ok(await stato()==='ACACA',T+'chiudendo un esercizio si chiude solo quello ('+await stato()+')');
await E(()=>{delete S.settings.esUnoAllaVolta;});
await E(()=>{_sess.esercizi.forEach((e,i)=>{e.chiuso=i!==0;});renderSessionPage();});
await finisci(0);await W(1100);
ok(await stato()==='CAACC',T+'Panca finita: si chiude e si apre il superset successivo ('+await stato()+')');
await finisci(1);await finisci(2);await W(1100);
ok(await stato()==='CCCAC',T+'superset finito: si apre Dip ('+await stato()+')');
// il primo da finire / il successivo
await E(()=>{_sess.esercizi.forEach(e=>{e.chiuso=true;});_sess.esercizi[1].serie.forEach(s=>s.completata=false);_sess.esercizi[3].chiuso=false;renderSessionPage();});
await finisci(3);await W(1100);
ok(await stato()==='CCCCA',T+'"il successivo" (predefinito): dopo Dip si apre Lento, Croci lasciato indietro resta chiuso ('+await stato()+')');
await E(()=>{S.settings.esApriDopo='primo';_sess.esercizi.forEach(e=>{e.chiuso=true;});_sess.esercizi[4].chiuso=false;renderSessionPage();});
await finisci(4);await W(1100);
ok(await stato()==='CAACC',T+'"il primo da finire": dopo Lento si torna al superset non finito ('+await stato()+')');
await E(()=>{S.settings.esApriDopo='successivo';_sess.esercizi.forEach(e=>{e.chiuso=false;});_sess.esercizi[3].serie.forEach(s=>s.completata=false);renderSessionPage();});
ok(await E(()=>_apriProssimo(0)===-1),T+'se un esercizio da fare e\' gia\' aperto non se ne apre un altro');
await esci();
await E(()=>startSession('g2'));await W(300);
ok(await stato()==='AAC',T+'giorno che inizia con un superset: aperto tutto il superset ('+await stato()+')');
await esci();
await E(()=>{S.settings.esChiudibili=false;startSession('g1');});await W(300);
ok(await E(()=>document.querySelectorAll('#pg-session .ex-card.chiuso').length===0),T+'esercizi non chiudibili (Impostazioni): tutti aperti come prima');
await esci();await E(()=>{S.settings.esChiudibili=true;});
// Impostazioni: "Poi apri" visibile solo con la chiusura automatica, salvato con Salva
await E(()=>openSettings('allenamento'));await W(300);
ok(await E(()=>document.getElementById('set-es-dopo-row').style.display===''&&document.getElementById('set-es-dopo').value==='successivo'),T+'Impostazioni: "Poi apri" con "Il successivo" di base');
await pg.click('#set-es-auto-row .sw');await W(150);
ok(await E(()=>document.getElementById('set-es-dopo-row').style.display==='none'),T+'senza chiusura automatica "Poi apri" si nasconde');
await pg.click('#set-es-auto-row .sw');await E(()=>{document.getElementById('set-es-dopo').value='primo';saveSettings();});await W(300);
ok(await E(()=>S.settings.esApriDopo==='primo'),T+'Salva: "Il primo da finire" salvato');
await E(()=>{S.settings.esApriDopo='successivo';save();});

// ── 2. Peso dell'ultima volta sul campo kg vuoto ──
await E(()=>startSession('g1'));await W(300);
ok(await E(()=>JSON.stringify(_pesiLavoro([{peso:60,completata:true},{peso:60,completata:false},{peso:40,warmup:true,completata:true},{peso:57.5,completata:true},{peso:0,completata:true}]))==='[60,null,57.5,null]'),T+'pesi per posizione: serie non fatta o senza peso = vuota, riscaldamento escluso, le altre non slittano');
ok(await E(()=>JSON.stringify(_sess.esercizi[0].lastPesi)==='[60,60,57.5,57.5]'),T+'ultima volta utile: le 4 serie di lavoro (riscaldamento escluso, allenamento senza pesi saltato)');
const kg=(ei,si)=>'#set-row-'+ei+'-'+si+' input[data-kg]';
await E(()=>document.querySelector('#set-row-0-2').scrollIntoView({block:'center'}));await pg.focus(kg(0,2));await W(200);
ok(await E(()=>!!document.querySelector('.kg-sug')&&document.querySelector('.kg-sug').textContent==='Ultima volta57,5 kg'),T+'campo kg vuoto della 3a serie: pillola "Ultima volta 57,5 kg"');
ok(await E(()=>{const p=document.querySelector('.kg-sug').getBoundingClientRect(),i=document.querySelector('#set-row-0-2 input[data-kg]').getBoundingClientRect(),h=document.querySelector('#pg-session .s-top').getBoundingClientRect().bottom;return (p.bottom<=i.top||p.top>=i.bottom)&&p.top>=h&&p.left>=0&&p.right<=innerWidth;}),T+'la pillola sta sopra il campo (o sotto, se in alto c\'e\' la barra del recupero), dentro lo schermo');
await pg.tap('.kg-sug');await W(200);
const dopo=await E(()=>({v:document.activeElement===document.querySelector('#set-row-0-2 input[data-kg]'),val:document.querySelector('#set-row-0-2 input[data-kg]').value,s:_sess.esercizi[0].serie[2],altri:_sess.esercizi[0].serie.filter((x,i)=>i!==2).map(x=>x.peso).join(','),timer:_restRunning,ann:(document.querySelector('.kg-sug')||{}).textContent}));
ok(dopo.val==='57.5'&&dopo.s.peso===57.5&&dopo.s.rep===''&&!dopo.s.completata&&dopo.altri===',,'&&!dopo.timer&&dopo.v,T+'tocco: scritto 57,5 solo in quella serie; ripetizioni vuote, serie non segnata, nessun timer, tastiera ancora sul campo');
ok(dopo.ann==='Annulla',T+'la pillola diventa "Annulla"');
await pg.tap('.kg-sug');await W(200);
ok(await E(()=>document.querySelector('#set-row-0-2 input[data-kg]').value===''&&_sess.esercizi[0].serie[2].peso===''&&document.querySelector('.kg-sug').textContent==='Ultima volta57,5 kg'),T+'Annulla: il campo torna vuoto e la pillola torna a proporre il peso');
await pg.keyboard.type('55');await W(150);
ok(await E(()=>!document.querySelector('.kg-sug')&&_sess.esercizi[0].serie[2].peso===55),T+'scrivendo a mano la pillola sparisce');
await pg.focus(kg(0,2));await W(150);
ok(await E(()=>!document.querySelector('.kg-sug')),T+'campo gia\' compilato: nessuna pillola');
await pg.focus(kg(0,0));await W(150);
ok(await E(()=>document.querySelector('.kg-sug').textContent==='Ultima volta60 kg'),T+'1a serie: 60 kg (la serie di riscaldamento dell\'ultima volta non conta)');
await pg.tap('.kg-sug');await W(150);await pg.focus(kg(0,1));await W(150);
ok(await E(()=>!!document.querySelector('.kg-sug')&&document.querySelector('#set-row-0-0 input[data-kg]').value==='60'),T+'passando a un altro campo il valore scritto resta e compare la pillola del nuovo campo');
// serie di lavoro segnata come riscaldamento (dati di prima della v42, con la "W"), serie aggiunta, serie fatta: niente
await E(()=>{_sess.esercizi[0].serie[3].warmup=true;renderSessionPage();});await pg.focus(kg(0,3));await W(150);
ok(await E(()=>!document.querySelector('.kg-sug')),T+'serie segnata come riscaldamento (dati di prima, con la W): nessuna pillola');
await E(()=>{_sess.esercizi[0].serie[3].warmup=false;_aggiungiSerie(0,false);});await W(200);await pg.focus(kg(0,4));await W(150);
ok(await E(()=>!document.querySelector('.kg-sug')),T+'serie aggiunta oltre quelle dell\'ultima volta: nessuna pillola');
await E(()=>{updSet(0,3,'peso','50');updSet(0,3,'rep','8');toggleSet(0,3);});await W(300);
ok(await E(()=>document.querySelector(('#set-row-0-3 input[data-kg]')).disabled),T+'serie fatta: campo bloccato, nessuna pillola possibile');
// Croci: la seconda serie l'ultima volta era senza peso -> niente; altre si'
await E(()=>toggleEs(1));await W(200);
await pg.focus(kg(1,1));await W(150);ok(await E(()=>!document.querySelector('.kg-sug')),T+'ultima volta senza peso in quella serie: nessuna pillola');
await pg.focus(kg(1,2));await W(150);ok(await E(()=>document.querySelector('.kg-sug').textContent==='Ultima volta20 kg'),T+'stessa posizione con peso: 20 kg');
// Lento (Manubri): lo storico con un'altra presa non vale
await E(()=>toggleEs(4));await W(200);await pg.focus(kg(4,0));await W(150);
ok(await E(()=>!document.querySelector('.kg-sug')),T+'stesso esercizio ma presa diversa: nessuna pillola');
// riscaldamento e drop: senza pillola
ok(await E(()=>!document.querySelector('.wu-row input[data-kg],.drop-row input[data-kg]')),T+'riscaldamento e drop: senza pillola');
// grafica: pillola leggibile a 320 px
await pg.setViewportSize({width:320,height:700});await E(()=>{document.activeElement.blur();if(!_sess.esercizi[0].chiuso)toggleEs(0);toggleEs(0);document.querySelector('#sess-es-0').scrollIntoView();});await W(200);
await pg.focus(kg(0,1));await W(200);
const r320=await E(()=>{const p=document.querySelector('.kg-sug');if(!p)return 'nessuna '+(document.activeElement&&document.activeElement.outerHTML.slice(0,80));const r=p.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height<40&&r.top>=document.querySelector('#pg-session .s-top').getBoundingClientRect().bottom;});ok(r320===true,T+'320 px: pillola su una riga, dentro lo schermo e non sotto la barra in alto '+(r320===true?'':r320));
await pg.screenshot({path:__dirname+'/out/pillola-'+theme+'.png'});
await esci();
ok(errs.length===0,T+'nessun errore JS '+errs.join('|'));
await ctx.close();}
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
