// Le schermate dell'app con dati di prova: servono a p_snap.js (foto prima e dopo) e a t_testi.js (testi tagliati).
// Ogni voce: [nome, funzione da eseguire nella pagina], in ordine: ognuna parte da dove lascia la precedente.
module.exports={
 // dati di prova (da passare ad addInitScript)
 dati:()=>{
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
  },
 viste:[
   ['home',()=>go('home')],['scheda',()=>go('scheda')],['storico',()=>go('storico')],
   ['progressi',()=>go('progressi')],['volume',()=>document.querySelector('[data-ptab=volume]').click()],['frequenza',()=>document.querySelector('[data-ptab=frequenza]').click()],
   ['1rm',()=>document.querySelector('[data-ptab="1rm"]').click()],['calendario',()=>document.querySelector('[data-ptab=heatmap]').click()],
   ['peso',()=>go('peso')],['peso-dal',()=>setPesoPeriodo(-1)],
   ['imp',()=>{setPesoPeriodo(90);go('home');openSettings();}],['imp-profilo',()=>setPnl('profilo')],['imp-home',()=>setPnl('home')],['imp-allen',()=>setPnl('allenamento')],['imp-al-rec',()=>setPnl('al-recupero')],['imp-al-serie',()=>setPnl('al-serie')],['imp-al-es',()=>setPnl('al-esercizi')],
   ['imp-notif',()=>setPnl('notifiche')],['imp-aspetto',()=>setPnl('aspetto')],['imp-eserc',()=>{renderEsDb();renderPresaDb();setPnl('esercizi');}],['imp-backup',()=>setPnl('backup')],
   ['rotelle',()=>{setPnl('allenamento');msApri(document.getElementById('set-rest'));}],
   ['giorno',()=>{_tpChiudi();closeMo();go('scheda');openGiorno('g1');}],['giorno-campi',()=>gioCampi(true)],['giorno-misto',()=>{closeMo();openGiorno('g3');}],
   ['giorno-es',()=>openEsercizio('g3','')],['giorno-nuovo',()=>{closeMo();closeMo();openGiorno('');}],
   ['esercizio',()=>{closeMo();closeMo();openEsercizio('g1','e1');toggleEsAdv();}],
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
  ],
 // fogli e pagine in piu' (v66)
 viste2:[
 ['imp-profili',()=>{closeMo();_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();S.settings.esChiudibili=true;go('home');openSettings('profili');}],
 ['imp-al-eser',()=>setPnl('al-esercizi')],['imp-scheda',()=>setPnl('scheda')],['imp-account',()=>setPnl('account')],['imp-guida',()=>setPnl('guida')],
 ['acc-crea',()=>{syApri('crea');}],['acc-accedi',()=>{closeMo();syApri('accedi');}],['bkpw',()=>{closeMo();_bkPwApri('nuova',()=>{});}],
 ['prof-nuovo',()=>{closeMo();pnApri();}],['prog-nuovo',()=>{closeMo();openEditProgramma('');}],['widget',()=>{closeMo();go('home');openHomeWidget();}],
 ['es-nuovo',()=>{closeMo();go('scheda');openEsercizio('g1','');toggleEsAdv();document.getElementById('es-rep-int').click();document.getElementById('es-warmup').click();document.getElementById('es-dropset').click();}],
 ['es-perserie',()=>{document.getElementById('es-serie').value='4';onSerieChange();document.getElementById('es-rep-uniform-toggle').click();}],
 ['stretch',()=>{closeMo();openStretch('g1','');}],['cardio-n',()=>{closeMo();openCardio('g1','');}],['circ-n',()=>{closeMo();openCircuito('g1','');}],
 ['aggiungi',()=>{closeMo();aggiungiScheda();}],
 ['modifica-sto',()=>{closeMo();go('storico');openStoricoDetail('s3');sdModifica();}],['note',()=>{closeMo();stVista('note');}],
 ['matita',()=>{stVista('all');startSession('g1');openSessEditEs(0);}],['corsa',()=>{closeMo();openFlyExercise();}],
 ['tenere',()=>{closeMo();restPreset(75);_sess.esercizi[1].target.rep='6-8';updSet(0,0,'peso','90');updSet(0,0,'rep','8');toggleSet(0,0);togliEs(1);endSession();}],
]};
