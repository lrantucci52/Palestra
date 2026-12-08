// Sicurezza: un backup manomesso non deve poter eseguire codice; i nomi "difficili" funzionano
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const X=k=>`x'"><img src=x onerror="window.__pwn=(window.__pwn||[]).concat('${k}')">\\');window.__pwn=['${k}js'];//`;
const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
const evil={schemaVersion:3,settings:{restTimer:X('rest'),nome:X('nome'),altezza:180,pesoObiettivo:X('goal'),pesoPeriodo:X('per'),notifMode:X('mode'),timerVolume:X('vol')},programmaAttivoId:'p1',
  programmi:[{id:'p1',nome:X('prog'),storico:X('st'),scheda:[{id:'g1',nome:X('giorno'),colore:'#f00;"><img src=x onerror="window.__pwn=[\'col\']">',desc:X('desc'),
    esercizi:[{id:'e1',nome:X('es'),serie:X('nser'),rep:X('rep'),recupero:X('rec'),note:X('note'),presa:X('presa'),contrPeak:true,contrPeakSec:X('cps'),obiettivo:100,corpoLibero:true},
      {id:'k1',tipo:'cardio',nome:X('cardio'),minuti:X('cmin'),note:X('cnote'),parametri:[{nome:X('cpn'),unita:X('cpu'),valore:X('cpv')}]},
      {id:'c1',tipo:'circuito',nome:X('circ'),giri:X('giri'),pausaEs:X('pes'),pausaUguale:false,pausaGiro:X('pgiro'),
        esercizi:[{id:'m1',nome:X('cm1'),modo:'rip',rep:X('cmrep'),serie:X('cmser'),pausa:X('cmp')},{id:'m2',nome:X('cm2'),modo:'tempo',sec:X('cmsec'),serie:1}]}]}]}],
  sessioni:[{id:X('sid'),schedaId:'g1',data:d(1),durata:X('dur'),note:X('snote'),esercizi:[{esercizioId:'e1',nome:X('ses'),presa:X('spresa'),contrPeak:true,contrPeakSec:X('lcp'),
    serie:[{peso:60,rep:X('srep'),completata:true,drops:[{peso:40,rep:X('drep'),completata:true}]}],warmupSerie:[{peso:20,rep:X('wrep'),completata:true}]},
    {esercizioId:'k1',nome:X('scardio'),tipo:'cardio',minutiPrevisti:X('smp'),minuti:X('smin'),completata:true,serie:[],parametri:[{nome:X('spn'),unita:X('spu'),previsto:X('spp'),valore:X('spv')}]},
    {esercizioId:'m1',nome:X('scm'),circuito:{id:'c1',nome:X('scirc'),giri:2,pausaEs:X('spes'),pausaGiro:X('spg')},serieGiro:1,modo:'tempo',secPrevisti:X('ssec'),
      serie:[{peso:'',rep:'',sec:X('ssv'),completata:true}]}]}],
  peso:[{data:X('pdata'),kg:80},{data:d(2),kg:79}],esDb:[X('esdb')],presaDb:[X('presadb')],pr:{}};
fs.writeFileSync(__dirname+'/out/evil-backup.json',JSON.stringify(evil));
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(APP);await pg.waitForTimeout(500);
  await pg.evaluate(()=>{_bvLivScegli('avanzato');bvFine();});await pg.waitForTimeout(400);   // prima apertura: schermata di benvenuto chiusa
  await pg.evaluate(()=>{openSettings();});await pg.waitForTimeout(200);
  await pg.setInputFiles('#import-file-input',__dirname+'/out/evil-backup.json');await pg.waitForTimeout(400);
  await pg.click('#confirm-ok');await pg.waitForTimeout(600);
  const E=(f,a)=>pg.evaluate(f,a);
  ok(await E(()=>getScheda()[0].esercizi.map(e=>e.tipo||'es').join()==='es,cardio,circuito'&&S.sessioni[0].esercizi.length===3),'backup manomesso importato con cardio e circuito (anche nello storico)');
  // visita ogni schermata che mostra i dati
  const views=[()=>go('home'),()=>go('scheda'),()=>go('storico'),()=>openStoricoDetail(S.sessioni[0].id),()=>{closeMo();go('progressi');},
    ()=>document.querySelector('[data-ptab=volume]').click(),()=>document.querySelector('[data-ptab=heatmap]').click(),()=>document.querySelector('[data-ptab="1rm"]').click(),
    ()=>{openSettings();renderEsDb();renderPresaDb();},()=>{closeMo();openProgrammi();},()=>{closeMo();openGiorno('g1');},()=>{closeMo();openEsercizio('g1','e1');},()=>{closeMo();openCardio('g1','k1');},()=>{closeMo();openCircuito('g1','c1');},
    ()=>{closeMo();S.settings.homeWidgets=HOME_WIDGET.map(w=>({id:w.id,on:true}));S.settings.homeEsercizio=S.settings.nome;go('home');renderHome();},()=>{openHomeWidget();},
    ()=>{closeMo();startSession('g1');},()=>{S.settings.esChiudibili=false;renderSessionPage();if(/NaN|undefined/.test(document.getElementById('pg-session').innerText))window.__nan=1;},()=>{openSessEditEs(0);},()=>{closeMo();openFlyExercise();const i=document.getElementById('es-nome');i.value='x';filterEsDb(i);const p=document.getElementById('es-presa');p.value='x';filterPresaDb(p);},
    ()=>{closeMo();minimizeSession();},()=>{go('home');},()=>{go('progressi');go('peso');},()=>{go('home');},()=>{restoreSession();},
    ()=>{closeMo();endSession();}];
  for(const v of views){await pg.evaluate(v).catch(e=>errs.push('vista: '+e.message));await pg.waitForTimeout(250);}
  // tocca il giorno nel calendario e la X della pesata manomessa
  await E(()=>{closeMo();_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();go('progressi');document.querySelector('[data-ptab=heatmap]').click();});await pg.waitForTimeout(300);
  await E(()=>{const c=document.querySelector('.cal-day.trained');if(c)c.click();});await pg.waitForTimeout(300);
  ok(await E(()=>document.getElementById('mo-storico-detail').classList.contains('open')),'calendario: il giorno con id manomesso apre comunque il dettaglio');
  await E(()=>{closeMo();go('progressi');go('peso');});await pg.waitForTimeout(300);
  await E(()=>{const bt=[...document.querySelectorAll('.peso-hist-del')].find(x=>x.getAttribute('aria-label').indexOf('NaN')>=0||true);bt.click();});await pg.waitForTimeout(300);
  ok(await E(()=>document.getElementById('mo-confirm').classList.contains('open')),'pagina Peso con una pesata manomessa: la X apre la conferma senza eseguire codice');
  ok(await E(()=>!/NaN/.test(document.getElementById('pg-peso').textContent+document.getElementById('pg-home').textContent)),'pesata con data non valida: ignorata (niente "NaN")');
  await E(()=>closeMo());
  ok(await E(()=>!window.__pwn),'NESSUN codice eseguito in nessuna schermata'+(await E(()=>window.__pwn?': '+window.__pwn.join(','):'')));
  ok(await E(()=>!window.__nan),'allenamento con valori manomessi: niente "NaN" o "undefined" (recupero, cardio, circuito)');
  ok(await E(()=>document.querySelectorAll('img[src="x"]').length===0),'nessun elemento iniettato nella pagina');
  // nomi difficili ma leciti: si scelgono e si tolgono
  const nome='L\'esercizio "V" <b>&amp; \\ fine';
  await E(n=>{S.esDb=[n];S.presaDb=[n];save();openSettings();renderEsDb();renderPresaDb();},nome);await pg.waitForTimeout(200);
  ok(await E(n=>document.querySelector('#esdb-list .esdb-tag').firstChild.textContent===n&&document.querySelector('#presadb-list .presadb-tag').firstChild.textContent===n,nome),'nome con apostrofo, virgolette, < >, & e \\ mostrato identico');
  await E(()=>{document.querySelector('#esdb-list .esdb-tag button').click();document.querySelector('#presadb-list .presadb-tag button').click();});
  ok(await E(()=>_tempEsDb.length===0&&_tempPresaDb.length===0),'e si toglie dagli elenchi con la X');
  await E(()=>closeMo());await pg.waitForTimeout(300);
  await E(n=>{S.esDb=[n];S.presaDb=[n];openEsercizio('g1','');const i=document.getElementById('es-nome');i.value='esercizio';filterEsDb(i);
    document.querySelector('#es-db-drop .esdb-opt').dispatchEvent(new MouseEvent('mousedown'));
    const p=document.getElementById('es-presa');p.value='';filterPresaDb(p);document.querySelector('#es-presa-drop .esdb-opt').dispatchEvent(new MouseEvent('mousedown'));},nome);
  ok(await E(n=>document.getElementById('es-nome').value===n&&document.getElementById('es-presa').value===n,nome),'autocompletamento: il nome scelto arriva identico nei campi');
  ok(errs.length===0,'nessun errore JS '+errs.join(' | '));
  console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();
})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);});
