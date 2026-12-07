// Protezione dei dati e dello storico: memoria piena, cambio di nome/presa, unione di esercizi, due finestre,
// (nei test il blocco contro il doppio tocco, 0,7 s, si azzera prima di ogni Salva: `_submitLock=false`)
// serie tolte durante l'allenamento, "Salva anche nella scheda", tempo scelto nella barra, grafico Carichi.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
const SER=(kg,rep)=>({peso:kg,rep:String(rep),completata:true});   // (solo qui in node, non nella pagina)
const BASE={settings:{restTimer:90,esChiudibili:false},programmaAttivoId:'p1',
  programmi:[{id:'p1',nome:'Uno',scheda:[{id:'g1',nome:'Giorno A',colore:'#f97316',esercizi:[
      {id:'l1',nome:'Lat Machine',presa:'Presa larga',serie:3,rep:'10'},{id:'pp',nome:'Panca Piana',serie:4,rep:'8',recupero:90},
      {id:'la',nome:'Lento Avanti',serie:3,rep:'10'},{id:'pi',nome:'Panca Inclinata',serie:3,rep:'10'},{id:'cu',nome:'Curl',serie:3,rep:'12',recupero:60}]}]},
    {id:'p2',nome:'Due',scheda:[{id:'h1',nome:'Giorno X',colore:'#0a84ff',esercizi:[{id:'l2',nome:'Lat Machine',presa:'Presa larga',serie:3,rep:'10'}]}]}],
  sessioni:[{id:'s1',schedaId:'g1',data:d(6),durata:40,esercizi:[{esercizioId:'l1',nome:'Lat Machine',presa:'Presa larga',serie:[SER(50,10)]},
      {esercizioId:'pp',nome:'Panca Piana',serie:[SER(80,8)]},{esercizioId:'pi',nome:'Panca Inclinata',serie:[SER(60,10)]}]},
    {id:'s2',schedaId:'h1',data:d(3),durata:30,esercizi:[{esercizioId:'l2',nome:'Lat Machine',presa:'Presa larga',serie:[SER(55,10)]}]}],peso:[]};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(base=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(base));},BASE);
await pg.goto(APP);await pg.waitForTimeout(500);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
const reset=()=>E(base=>{closeMo();_sess=null;document.getElementById('pg-session').classList.remove('on');localStorage.removeItem('gymboard-active');
  localStorage.setItem('gymboard-v1',JSON.stringify(base));S=null;load();renderAll();},BASE);
const aperto=id=>E(id=>document.getElementById(id).classList.contains('open'),id);
const scelta=lbl=>E(l=>{const bt=[...document.querySelectorAll('#choice-acts button')].find(x=>x.textContent===l);if(bt)bt.click();return !!bt;},lbl);
const salvato=()=>E(()=>JSON.parse(localStorage.getItem('gymboard-v1')));

// ── 1. memoria piena al salvataggio dell'allenamento ──
await reset();
await E(()=>{startSession('g1');_sess.esercizi[1].serie[0].peso='82.5';_sess.esercizi[1].serie[0].rep='8';toggleSet(1,0);_aggiungiSerie(1,false);endSession();});await W(300);
const schedaPrima=await E(()=>JSON.stringify(S.programmi));
await E(()=>{window.__orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='gymboard-v1'){const e=new Error('pieno');e.name='QuotaExceededError';throw e;}return window.__orig.call(this,k,v);};
  document.querySelectorAll('[id^=agg-]').forEach(c=>c.checked=true);document.getElementById('session-note').value='Nota lunga';saveSession();});await W(300);
let st=await E(()=>({n:S.sessioni.length,sess:!!_sess,bozza:!!localStorage.getItem('gymboard-active'),tit:document.getElementById('mo-choice').classList.contains('open')?document.getElementById('choice-title').textContent:'',
  pag:document.getElementById('pg-session').classList.contains('on')}));
ok(st.n===2&&st.sess&&st.bozza&&st.pag&&st.tit==='Allenamento non salvato','memoria piena: "Allenamento non salvato", allenamento ancora aperto, bozza intatta, niente nello Storico '+JSON.stringify(st));
ok(await E(p=>JSON.stringify(S.programmi)===p,schedaPrima),'memoria piena: la scheda non cambia (le aggiunte scelte non vengono applicate a meta\')');
await E(()=>{Storage.prototype.setItem=window.__orig;});await scelta('OK');await W(300);
ok(await aperto('mo-session-end')&&await E(()=>document.getElementById('session-note').value==='Nota lunga'),'OK: torna il riepilogo, con la nota ancora scritta');
await E(()=>saveSession());await W(400);
let sv=await salvato();
ok(sv.sessioni.length===3&&sv.sessioni[2].note==='Nota lunga'&&!(await E(()=>!!_sess||!!localStorage.getItem('gymboard-active'))),'spazio liberato e Salva: salvato una volta sola, bozza tolta');

// ── 2. cambio di presa: "No, e' un esercizio nuovo" / "Si', correggi" — mai lo storico di un altro esercizio ──
await reset();
await E(()=>{openEsercizio('g1','l1');document.getElementById('es-presa').value='Presa stretta';_submitLock=false;saveEsercizio();});await W(300);
ok(await E(()=>document.getElementById('choice-title').textContent==='Anche gli allenamenti passati?'),'presa cambiata su un esercizio con storico: chiede se vale anche per gli allenamenti passati');
await scelta('No, è un esercizio nuovo');await W(300);
sv=await salvato();
let lat=sv.programmi[0].scheda[0].esercizi[0];
ok(lat.presa==='Presa stretta'&&lat.id!=='l1'&&sv.sessioni[0].esercizi[0].presa==='Presa larga'&&sv.sessioni[1].esercizi[0].presa==='Presa larga','"esercizio nuovo": la scheda dice stretta, gli allenamenti passati restano a presa larga');
await reset();
await E(()=>{openEsercizio('g1','l1');document.getElementById('es-presa').value='Presa stretta';_submitLock=false;saveEsercizio();});await W(300);
await scelta('Sì, correggi anche quelli');await W(300);
sv=await salvato();
ok(sv.sessioni[0].esercizi[0].presa==='Presa stretta'&&sv.sessioni[1].esercizi[0].presa==='Presa larga'&&sv.programmi[1].scheda[0].esercizi[0].presa==='Presa larga','"correggi": cambia solo lo storico di questo esercizio; la Lat Machine dell\'altro programma e il suo storico restano a presa larga');
await reset();
await E(()=>{openEsercizio('g1','cu');document.getElementById('es-nome').value='Curl manubri';_submitLock=false;saveEsercizio();});await W(300);
ok(!(await aperto('mo-choice'))&&(await salvato()).programmi[0].scheda[0].esercizi[4].nome==='Curl manubri','esercizio senza storico: rinominato senza domande');

// ── 3. unione di due esercizi, in tutte le posizioni ──
const perm=a=>a.length<=1?[a]:a.flatMap((x,i)=>perm(a.slice(0,i).concat(a.slice(i+1))).map(p=>[x].concat(p)));
let unOk=0;const unKo=[];
for(const ord of perm(['pp','la','pi'])){
  await reset();
  await E(o=>{const g=getScheda()[0];const m={};g.esercizi.forEach(e=>m[e.id]=e);g.esercizi=o.map(i=>m[i]).concat([m.l1,m.cu]);save();_submitLock=false;openEsercizio('g1','pi');document.getElementById('es-nome').value='Panca Piana';_submitLock=false;saveEsercizio();},ord);
  await W(250);await E(()=>document.getElementById('confirm-ok').click());await W(300);
  sv=await salvato();const lista=sv.programmi[0].scheda[0].esercizi.map(e=>e.id+':'+e.nome).join(',');
  const att=ord.filter(i=>i!=='pp').map(i=>i==='pi'?'pi:Panca Piana':'la:Lento Avanti').concat(['l1:Lat Machine','cu:Curl']).join(',');
  const stor=sv.sessioni[0].esercizi.filter(e=>e.nome==='Panca Piana').every(e=>e.esercizioId==='pi');
  if(lista===att&&stor)unOk++;else unKo.push(ord.join('-')+' -> '+lista);
}
ok(unOk===6,'Unisci (Panca Inclinata -> Panca Piana) in tutti i 6 ordini: Lento Avanti resta, nessun doppione, storico unito'+(unKo.length?' — '+unKo.join(' | '):''));

// ── 4. due finestre: quella aperta prima non cancella cio' che l'altra ha salvato ──
// (su un indirizzo http finto servito dai file: con file:// Chromium a volte da' a una finestra nuova una memoria tutta sua)
{const path=require('path'),R=path.resolve(__dirname,'..');
const cx=await b.newContext({viewport:{width:390,height:844}});
await cx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
await cx.route('http://gymboard.test/**',r=>{const u=new URL(r.request().url()),f=path.join(R,decodeURIComponent(u.pathname));
  if(!f.startsWith(R)||!fs.existsSync(f))return r.fulfill({status:404,body:''});
  const t={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'}[path.extname(f)]||'application/octet-stream';
  r.fulfill({status:200,contentType:t,body:fs.readFileSync(f)});});
const pa=await cx.newPage();await pa.addInitScript(base=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(base));},BASE);
await pa.goto('http://gymboard.test/Palestra.html');await pa.waitForTimeout(500);
const pg2=await cx.newPage();await pg2.goto('http://gymboard.test/Palestra.html');await pg2.waitForTimeout(500);
await pa.evaluate(()=>{S.sessioni.push({id:'nuova',schedaId:'g1',data:today(),durata:20,esercizi:[]});save();});await pa.waitForTimeout(300);
await pg2.evaluate(()=>{openSettings();document.getElementById('set-nome').value='Finestra B';saveSettings();});await pa.waitForTimeout(400);
sv=await pa.evaluate(()=>JSON.parse(localStorage.getItem('gymboard-v1')));
ok(sv.settings.nome==='Finestra B'&&sv.sessioni.some(s=>s.id==='nuova'),'due finestre: B salva il nome e l\'allenamento salvato in A resta');
await cx.close();}

// ── 5. serie tolte durante l'allenamento ──
await reset();
await E(()=>{startSession('g1');const s=_sess.esercizi[1].serie[3];s.peso='77.5';s.rep='7';toggleSet(1,3);});
await E(()=>{openSessEditEs(1);});await W(300);
ok(await E(()=>document.getElementById('es-serie').value==='4'),'modifica in allenamento: mostra le serie vere (4)');
await E(()=>{document.getElementById('es-serie').value='3';_submitLock=false;saveEsercizio();});await W(300);
st=await E(()=>({dom:document.getElementById('mo-choice').classList.contains('open'),ser:_sess.esercizi[1].serie.map(s=>s.completata?s.peso+'x'+s.rep:'-').join(',')}));
ok(!st.dom&&st.ser==='-,-,77.5x7','4 -> 3 serie con la quarta gia\' fatta: si toglie una serie vuota, la 77,5 x 7 resta ('+st.ser+')');
await E(()=>{const s=_sess.esercizi[1].serie[0];s.peso='60';s.rep='8';toggleSet(1,0);openSessEditEs(1);});await W(300);
await E(()=>{document.getElementById('es-serie').value='1';_submitLock=false;saveEsercizio();});await W(300);
st=await E(()=>({t:document.getElementById('choice-title').textContent,m:document.getElementById('choice-msg').textContent}));
ok(st.t==='Togliere una serie già fatta?'&&/^Passando a 1 serie si perde la serie 3 \(77,5 kg × 7\)\.$/.test(st.m),'3 -> 1 con due serie fatte: chiede, e dice quale si perde ('+st.m+')');
await scelta('Annulla');await W(300);
ok(await aperto('mo-esercizio')&&await E(()=>_sess.esercizi[1].serie.length===3),'Annulla: nulla tolto, foglio ancora aperto');
await E(()=>{_submitLock=false;saveEsercizio();});await W(300);await scelta('Togli');await W(400);
st=await E(()=>_sess.esercizi[1].serie.map(s=>s.completata?s.peso+'x'+s.rep:'-').join(','));
ok(st==='60x8','Togli: resta solo la prima serie ('+st+')');
await E(()=>{_aggiungiSerie(2,false);_aggiungiSerie(2,false);openSessEditEs(2);});await W(300);
await E(()=>{document.getElementById('es-recupero')&&_setRecSel(120);_submitLock=false;saveEsercizio();});await W(300);
ok(await E(()=>_sess.esercizi[2].serie.length===5),'serie aggiunte in allenamento (5) e poi modificato solo il recupero: restano 5');

// ── 6. "Salva anche nella scheda": nome, superset e recupero ──
await reset();
await E(()=>{startSession('g1');openSessEditEs(4);document.getElementById('es-nome').value='Curl bilanciere';document.getElementById('es-superset').value='2';_setRecSel(120);document.getElementById('es-save-to-plan').checked=true;_submitLock=false;saveEsercizio();});await W(400);
sv=await salvato();const g=sv.programmi[0].scheda[0].esercizi;const cu=g.find(e=>e.id==='cu'),la=g.find(e=>e.id==='la');
ok(cu.nome==='Curl bilanciere'&&cu.recupero===120&&cu.supersetGroup&&cu.supersetGroup===la.supersetGroup&&g.filter(e=>e.supersetGroup===cu.supersetGroup).length===2,'"Salva anche nella scheda": nome, recupero e superset (con Lento Avanti) arrivano nella scheda');
await E(()=>{openSessEditEs(4);document.getElementById('es-superset').value='';document.getElementById('es-save-to-plan').checked=true;_submitLock=false;saveEsercizio();});await W(400);
sv=await salvato();
ok(sv.programmi[0].scheda[0].esercizi.every(e=>!e.supersetGroup)&&await E(()=>_sess.esercizi.every(e=>!e.supersetGroup)),'superset tolto: nessuno resta "in gruppo" da solo, ne\' in allenamento ne\' nella scheda');
ok(await E(()=>[...document.querySelectorAll('#es-superset option')].length>0),'(menu superset presente)');

// ── 7. tempo scelto nella barra durante un recupero ──
await E(()=>{startExTimer(0,90);restPreset(30);});await W(1300);
st=await E(()=>({ex:_exTimers[0].sec,bar:_restSec,txt:document.getElementById('rest-num')?document.getElementById('rest-num').textContent:''}));
ok(st.ex<=30&&st.ex>=28&&st.bar===st.ex,'recupero in corso (90 s), tocco "30s": il recupero diventa 30 s e resta 30 (non torna a 1:29) '+JSON.stringify(st));
await E(()=>_fermaTimer());

// ── 8. grafico Carichi con lo stesso esercizio due volte nell'allenamento ──
await reset();
await E(()=>{S.sessioni=[{id:'x',schedaId:'g1',data:today(),durata:30,esercizi:[{esercizioId:'pp',nome:'Panca Piana',serie:[{peso:'',rep:'',completata:false}]},
  {esercizioId:'pp',nome:'Panca Piana',serie:[{peso:70,rep:'8',completata:true}]}]}];save();go('progressi');});await W(900);
st=await E(()=>{buildChart(esKey('Panca Piana',''));return {vuoto:document.getElementById('prog-empty').style.display!=='none',pts:progChart?progChart.data.datasets[0].data.length:0,
  ult:esHistory('pp','Panca Piana','')[0].ex.serie[0].peso};});
ok(!st.vuoto&&st.pts===1&&st.ult===70,'Carichi: conta la prestazione (70 kg) anche se prima c\'e\' la stessa panca vuota; "Ultima volta" idem '+JSON.stringify(st));
ok(errs.length===0,'nessun errore JS '+errs.join('|'));
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);process.exit(1);});
