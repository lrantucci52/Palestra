// v40: "Segna la serie da sola" (Impostazioni › Allenamento e benvenuto, spenta di base): la serie si segna solo con
// peso e ripetizioni scritti E la tastiera chiusa (passando da un campo all'altro si aspetta); riscaldamento e drop
// uguali; a corpo libero bastano le ripetizioni; il tocco sulla spunta subito dopo non la toglie.
// "Ultima volta" da un altro programma (stesso nome e presa) finche' l'esercizio non si fa in quello attuale.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
const SER=(kg,rep)=>({peso:kg,rep:String(rep),completata:true});
const BASE={settings:{restTimer:90,esChiudibili:false,autoSpunta:true},programmaAttivoId:'p2',
  programmi:[{id:'p1',nome:'Vecchio',scheda:[{id:'g1',nome:'Giorno A',colore:'#f97316',esercizi:[
      {id:'pp',nome:'Panca Piana',serie:4,rep:'8'},{id:'sq',nome:'Squat',presa:'Bilanciere',serie:3,rep:'5'}]}]},
    {id:'p2',nome:'Nuovo',storico:'proprio',scheda:[{id:'h1',nome:'Giorno X',colore:'#0a84ff',esercizi:[
      {id:'pn',nome:'Panca Piana',serie:3,rep:'10',warmupEnabled:true,warmupCount:1,dropset:true,dropsetSerie:'all',dropsetCount:1},
      {id:'tr',nome:'Trazioni',serie:3,rep:'8',corpoLibero:true},{id:'sq2',nome:'Squat',presa:'Multipower',serie:3,rep:'8'}]}]}],
  sessioni:[{id:'s1',schedaId:'g1',data:d(5),durata:40,esercizi:[{esercizioId:'pp',nome:'Panca Piana',serie:[SER(70,8),SER(72.5,8),SER(75,6),SER(75,6)]},
      {esercizioId:'sq',nome:'Squat',presa:'Bilanciere',serie:[SER(100,5)]}]}],peso:[]};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
await ctx.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{get:()=>true});});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(base=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(base));},BASE);
await pg.goto(APP);await pg.waitForTimeout(600);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
const nuovo=()=>E(()=>{closeMo();_sess=null;localStorage.removeItem('gymboard-active');document.getElementById('pg-session').classList.remove('on');startSession('h1');});
const kg=(ei,si)=>`#set-row-${ei}-${si} input[data-kg]`,rip=(ei,si)=>`#set-row-${ei}-${si} input:not([data-kg])`;
const fatta=(ei,si)=>E(([a,b])=>!!_sess.esercizi[a].serie[b].completata,[ei,si]);
const chiudiTastiera=async()=>{await E(()=>{var a=document.activeElement;if(a&&a.blur)a.blur();});await W(250);};
const scrivi=async(sel,v)=>{await pg.click(sel);await pg.fill(sel,v);};

await nuovo();await W(400);
// solo il peso, tastiera chiusa: niente
await scrivi(kg(0,0),'80');await chiudiTastiera();
ok(!await fatta(0,0),'solo il peso scritto: la serie non si segna');
// peso e ripetizioni, ma si passa a un altro campo: si aspetta
await scrivi(rip(0,0),'10');await pg.click(kg(0,1));await W(250);
ok(!await fatta(0,0),'peso e ripetizioni, tastiera ancora aperta su un altro campo: si aspetta');
await chiudiTastiera();
ok(await fatta(0,0),'tastiera chiusa: la serie si segna da sola');
ok(await E(()=>_sess.esercizi[0].serie[0].peso===80&&_sess.esercizi[0].serie[0].rep==='10'),'valori quelli scritti (80 x 10)');
ok(await E(()=>!!document.querySelector('#set-row-0-0 .set-chk.on')),'spunta accesa nella pagina');
// drop della serie fatta
await scrivi('#drop-row-0-0-0 input[data-dec]','60');await scrivi('#drop-row-0-0-0 input:not([data-dec])','6');await chiudiTastiera();
ok(await E(()=>!!_sess.esercizi[0].serie[0].drops[0].completata),'drop: si segna da solo');
// riscaldamento
await scrivi('#wu-row-0-0 input[data-dec]','40');await scrivi('#wu-row-0-0 input:not([data-dec])','12');await chiudiTastiera();
ok(await E(()=>!!_sess.esercizi[0].warmupSerie[0].completata),'riscaldamento: si segna da solo');
// "10" scritto un carattere alla volta: nessuna spunta a "1"
await scrivi(kg(0,1),'80');await pg.click(rip(0,1));await pg.keyboard.type('1');await W(150);
ok(!await fatta(0,1),'scrivendo "1" di "10": non si segna');
await pg.keyboard.type('0');await W(150);ok(!await fatta(0,1),'scrivendo "10" (tastiera aperta): non si segna');
await chiudiTastiera();ok(await E(()=>_sess.esercizi[0].serie[1].completata&&_sess.esercizi[0].serie[1].rep==='10'),'chiusa la tastiera: 80 x 10 segnata');
// tocco sulla spunta subito dopo (il tocco chiude la tastiera): resta segnata
await scrivi(kg(0,2),'82.5');await scrivi(rip(0,2),'8');await pg.click(`#set-row-0-2 .set-chk`);await W(400);
ok(await fatta(0,2),'tocco sulla spunta dopo aver scritto: la serie resta segnata (non si toglie)');
// la spunta si toglie a mano normalmente
await W(1100);await pg.click(`#set-row-0-2 .set-chk`);await W(300);
ok(!await fatta(0,2),'piu\' tardi la spunta si toglie a mano come sempre');
// corpo libero: bastano le ripetizioni
await scrivi(rip(1,0),'8');await chiudiTastiera();
ok(await fatta(1,0),'corpo libero: bastano le ripetizioni');
// impostazione spenta: niente
await E(()=>{S.settings.autoSpunta=false;});
await scrivi(kg(2,0),'60');await scrivi(rip(2,0),'8');await chiudiTastiera();
ok(!await fatta(2,0),'impostazione spenta: la serie non si segna da sola');
// Impostazioni: interruttore spento di base, si salva
await E(()=>{closeMo();delete S.settings.autoSpunta;openSettings('allenamento');});await W(400);
ok(await E(()=>document.getElementById('set-auto-spunta').checked===false),'Impostazioni: "Segna la serie da sola" spento di base');
await E(()=>{document.getElementById('set-auto-spunta').checked=true;saveSettings();});await W(300);
ok(await E(()=>S.settings.autoSpunta===true&&JSON.parse(localStorage.getItem('gymboard-v1')).settings.autoSpunta===true),'Impostazioni: acceso e salvato');
await E(()=>closeMo());
// benvenuto: domanda nella pagina "Le serie", di base "Le segni tu"
await E(()=>{S.settings.benvenuto=true;delete S.settings.autoSpunta;bvMostra();_bvLivScegli('avanzato');bvVai(3);});await W(500);
ok(await E(()=>document.querySelector('#benvenuto .bv-spopt[data-sp="0"]').classList.contains('on')),'benvenuto: di base "Le segni tu"');
await pg.click('#benvenuto .bv-spopt[data-sp="1"]');await E(()=>bvFine());await W(400);
ok(await E(()=>S.settings.autoSpunta===true),'benvenuto: "Si segnano da sole" accende l\'impostazione');
await pg.setViewportSize({width:320,height:640});
await E(()=>{S.settings.benvenuto=true;bvMostra();_bvLivScegli('avanzato');bvVai(3);});await W(500);
ok(await E(()=>{var el=document.querySelector('#benvenuto .bv-spopt[data-sp="1"]'),r=el.getBoundingClientRect();return r.right<=320&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1;}),'benvenuto a 320 px: la scelta sta nello schermo, senza scorrere');
await pg.screenshot({path:__dirname+'/out/spunta-bv-320.png'});
await E(()=>bvFine());await pg.setViewportSize({width:390,height:844});

// ── "Ultima volta" da un altro programma
await E(()=>{S.settings.autoSpunta=false;save();});await nuovo();await W(300);
ok(await E(()=>_sess.esercizi[0].lastSerie.length===4&&_sess.esercizi[0].lastProg==='Vecchio'),'mai fatto qui: "Ultima volta" dal programma Vecchio');
ok(/Vecchio/.test(await E(()=>document.querySelector('#sess-es-0 .ultima-h').textContent)),'nella pagina: "Ultima volta" con il nome del programma');
ok(await E(()=>document.querySelector(`#set-row-0-0 input[data-kg]`).placeholder==='70'),'numero in grigio: 70 (dal programma Vecchio)');
ok(await E(()=>_sess.esercizi[0].recordKg===0&&_sess.esercizi[0].canIncrease===''),'record e "Obiettivo raggiunto" ripartono da zero');
ok(await E(()=>_sess.esercizi[2].lastSerie.length===0),'presa diversa (Squat Multipower): niente');
// fatto una volta nel programma nuovo: da allora vale solo quello
await E(()=>{_sess.esercizi[0].serie[0].peso=50;_sess.esercizi[0].serie[0].rep='10';toggleSet(0,0);endSession();closeMo();saveSession();});await W(300);
await nuovo();await W(300);
ok(await E(()=>_sess.esercizi[0].lastSerie[0].peso===50&&!_sess.esercizi[0].lastProg),'fatto qui una volta: "Ultima volta" di questo programma');
ok(await E(()=>S.sessioni[S.sessioni.length-1].esercizi.every(function(e){return !('lastProg' in e);})),'il nome del programma non resta nell\'allenamento salvato');

ok(!errs.length,'nessun errore JavaScript '+JSON.stringify(errs.slice(0,3)));
console.log(out.join('\n'));console.log('RISULTATO: '+pass+' superati, '+fail+' falliti');
await b.close();process.exit(fail?1:0);})().catch(e=>{console.log('INTERROTTO',e);process.exit(1);});
