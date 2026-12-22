// Fotografa tutte le schermate di una copia dell'app (per il confronto pixel per pixel prima/dopo la pulizia)
// (le foto vanno nella cartella indicata)
// uso: node p_snap.js <cartella app> <cartella foto>
const {chromium}=require('./pw');const fs=require('fs');
const APP=process.argv[2],OUT=process.argv[3];fs.mkdirSync(OUT,{recursive:true});
const chartSrc=fs.readFileSync(__dirname+'/../js/lib/chart-4.5.1.umd.min.js','utf8');
(async()=>{const b=await chromium.launch();const errsAll=[];let n=0;
 for(const theme of ['dark','light'])for(const W of [390,320]){
  const ctx=await b.newContext({viewport:{width:W,height:844},colorScheme:theme,hasTouch:true,deviceScaleFactor:1});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  await pg.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
  await pg.addInitScript(()=>{
    const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
    const ex=(id,nome,kg,presa)=>({esercizioId:id,nome,presa:presa||'',warmupSerie:[{peso:20,rep:'10',completata:true}],serie:[0,1,2].map(k=>({peso:kg,rep:String(8+k),completata:true,drops:k===2?[{peso:kg-10,rep:'6',completata:true}]:undefined}))});
    if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,nome:'Massimiliano Rossi',altezza:182,pesoObiettivo:76,ntfyTopic:'gymboard-ab12cd34e',notifMode:'ntfy'},
      esDb:['Panca Piana','Squat','Lat Machine'],presaDb:['Presa larga'],
      scheda:[{id:'g1',nome:'Petto e tricipiti',colore:'#FF9F0A',desc:'Spinta',esercizi:[{id:'e1',nome:'Panca Piana',serie:3,rep:'8-10',recupero:120,obiettivo:110,warmupEnabled:true},{id:'e2',nome:'Croci ai cavi',serie:3,rep:'12',dropset:true,contrPeak:true}]},
        {id:'g2',nome:'Schiena e bicipiti (giorno pesante)',colore:'#0A84FF',esercizi:[{id:'e6',nome:'Lat Machine',presa:'Presa larga',serie:4,rep:'10'}]},
        {id:'g3',nome:'Gambe',colore:'#30D158',esercizi:[{id:'e11',nome:'Squat',serie:4,rep:'8'},{id:'e12',nome:'Trazioni',serie:3,rep:'8',corpoLibero:true},
          {id:'k1',tipo:'cardio',nome:'Tapis roulant',minuti:20,parametri:[{nome:'Velocità',unita:'km/h',valore:'10'},{nome:'Pendenza',unita:'%',valore:'2'}]},
          {id:'c1',tipo:'circuito',nome:'Finisher',giri:2,pausaEs:15,pausaUguale:true,pausaGiro:60,esercizi:[{id:'m1',nome:'Burpees',modo:'rip',rep:10,serie:1},{id:'m2',nome:'Plank',modo:'tempo',sec:30,serie:1}]}]}],
      sessioni:[{id:'s1',schedaId:'g1',data:d(9),durata:58,note:'Nota di prova',esercizi:[ex('e1','Panca Piana',95),ex('e2','Croci ai cavi',20)]},
        {id:'s2',schedaId:'g2',data:d(5),durata:50,esercizi:[ex('e6','Lat Machine',55,'Presa larga')]},
        {id:'s3',schedaId:'g1',data:d(1),durata:61,esercizi:[ex('e1','Panca Piana',100),ex('e2','Croci ai cavi',22)]}],
      peso:[{data:d(80),kg:82.4},{data:d(40),kg:80.1},{data:d(10),kg:79.2},{data:d(2),kg:78.6}],pr:{e1:{peso:100}}}));
  });
  await pg.goto('file://'+APP+'/Palestra.html');await pg.waitForTimeout(700);
  await pg.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'});
  const views=[
   ['home',()=>go('home')],['scheda',()=>go('scheda')],['scheda-chiuso',()=>{toggleGiorno('g2');}],['storico',()=>{toggleGiorno('g2');go('storico');}],
   ['progressi',()=>go('progressi')],['volume',()=>document.querySelector('[data-ptab=volume]').click()],['frequenza',()=>document.querySelector('[data-ptab=frequenza]').click()],
   ['1rm',()=>document.querySelector('[data-ptab="1rm"]').click()],['calendario',()=>document.querySelector('[data-ptab=heatmap]').click()],
   ['peso',()=>go('peso')],['peso-dal',()=>setPesoPeriodo(-1)],
   ['imp',()=>{setPesoPeriodo(90);go('home');openSettings();}],['imp-profilo',()=>setPnl('profilo')],['imp-home',()=>setPnl('home')],['imp-allen',()=>setPnl('allenamento')],['imp-al-rec',()=>setPnl('al-recupero')],['imp-al-serie',()=>setPnl('al-serie')],['imp-al-es',()=>setPnl('al-esercizi')],
   ['imp-notif',()=>setPnl('notifiche')],['imp-aspetto',()=>setPnl('aspetto')],['imp-eserc',()=>{renderEsDb();renderPresaDb();setPnl('esercizi');}],['imp-backup',()=>setPnl('backup')],
   ['rotelle',()=>{setPnl('allenamento');msApri(document.getElementById('set-rest'));}],
   ['giorno',()=>{_tpChiudi();closeMo();openGiorno('g1');}],
   ['esercizio',()=>{closeMo();openEsercizio('g1','e1');toggleEsAdv();}],
   ['dettaglio',()=>{closeMo();openStoricoDetail('s3');}],['programmi',()=>{closeMo();openProgrammi();}],
   ['1rm-calc',()=>{closeMo();open1RMCalc('Panca Piana',100,5);calcola1RM();}],['imc',()=>{closeMo();openBMICalc();document.getElementById('bmi-peso').value=78;calcolaBMI();}],
   ['allenamento',()=>{closeMo();startSession('g1');updSet(0,0,'peso','102.5');updSet(0,0,'rep','8');toggleSet(0,0);}],
   ['allen-chiusi',()=>{_sess.esercizi[1].chiuso=true;renderSessionPage();}],
   ['allen-minsec',()=>{S.settings.restBar='minsec';renderSessionPage();}],
   ['fullscreen',()=>openTimerFullscreen('rest',-1)],
   ['ridotto',()=>{closeTimerFullscreen();minimizeSession();}],
   ['fine',()=>{restoreSession();endSession();}],
   ['cardio-foglio',()=>{closeMo();_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();go('scheda');openCardio('g3','k1');}],
   ['circuito-foglio',()=>{closeMo();openCircuito('g3','c1');}],
   ['allen-circuito',()=>{closeMo();startSession('g3');S.settings.esChiudibili=false;updSet(1,0,'rep','8');toggleSet(1,0);renderSessionPage();}],
   ['allen-circuito-giu',()=>{window.scrollTo(0,99999);}],
  ];
  for(const [name,f] of views){
    await pg.evaluate(f).catch(e=>errs.push(name+': '+e.message));await pg.waitForTimeout(250);
    await pg.screenshot({path:`${OUT}/${theme}-${W}-${String(n%100).padStart(2,'0')}-${name}.png`,fullPage:false});n++;
  }
  errsAll.push(...errs.map(e=>theme+W+' '+e));await ctx.close();}
 console.log('foto:',n,'errori:',errsAll.length?errsAll:'nessuno');await b.close();})();
