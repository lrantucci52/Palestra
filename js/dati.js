// GymBoard — Dati: modello, lettura e salvataggio in memoria, annulla
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, circuiti, recupero, impostazioni, avvio.

// ══════════════════════════════════════════
// DATA MODEL
// ══════════════════════════════════════════
const KEY='gymboard-v1';
const DEFAULT_SCHEDA=[
  {id:'g1',nome:'Giorno A — Push',colore:'#f97316',esercizi:[
    {id:'e1',nome:'Panca Piana',serie:4,rep:'8-10',note:''},
    {id:'e2',nome:'Panca Inclinata',serie:3,rep:'10-12',note:''},
    {id:'e3',nome:'Lento Avanti',serie:4,rep:'8-10',note:''},
    {id:'e4',nome:'Alzate Laterali',serie:3,rep:'12-15',note:''},
    {id:'e5',nome:'Push Down Tricipiti',serie:3,rep:'12-15',note:''}
  ]},
  {id:'g2',nome:'Giorno B — Pull',colore:'#8b5cf6',esercizi:[
    {id:'e6',nome:'Lat Machine',serie:4,rep:'8-10',note:'Presa larga'},
    {id:'e7',nome:'Rematore Bilanciere',serie:4,rep:'8-10',note:''},
    {id:'e8',nome:'Pulley Basso',serie:3,rep:'10-12',note:''},
    {id:'e9',nome:'Curl Bilanciere',serie:4,rep:'8-10',note:''},
    {id:'e10',nome:'Curl Manubri',serie:3,rep:'10-12',note:''}
  ]},
  {id:'g3',nome:'Giorno C — Legs',colore:'#10b981',esercizi:[
    {id:'e11',nome:'Squat',serie:4,rep:'8-10',note:''},
    {id:'e12',nome:'Leg Press',serie:4,rep:'10-12',note:''},
    {id:'e13',nome:'Leg Curl',serie:3,rep:'12-15',note:''},
    {id:'e14',nome:'Leg Extension',serie:3,rep:'12-15',note:''},
    {id:'e15',nome:'Calf Raises',serie:4,rep:'15-20',note:''}
  ]}
];
let S={scheda:[],sessioni:[],settings:{restTimer:90,nome:''},pr:{},peso:[]};
var _loadMigrated=false;   // true se load() ha convertito dati da salvare
function load(){
  try{
    const d=localStorage.getItem(KEY);
    if(d){S=JSON.parse(d);}
    // ── Multi-programma migration ──
    if(!S.programmi||!S.programmi.length){
      _loadMigrated=true;
      const es=(S.scheda&&getScheda().length)?S.scheda:JSON.parse(JSON.stringify(DEFAULT_SCHEDA));
      S.programmi=[{id:'p1',nome:'Programma 1',scheda:es}];
      S.programmaAttivoId='p1';
    }
    if(!S.programmaAttivoId||!S.programmi.find(p=>p.id===S.programmaAttivoId))
      S.programmaAttivoId=S.programmi[0].id;
    S.scheda=getScheda();
    if(!S.sessioni) S.sessioni=[];
    S.sessioni.forEach(function(s){if(!s.id){s.id=uid();_loadMigrated=true;}});
    if(!S.settings) S.settings={restTimer:90,nome:'',autoTimerLastEx:true,altezza:0,fullscreenOnRest:false};
    if(typeof S.settings.autoTimerLastEx==='undefined')S.settings.autoTimerLastEx=true;
    if(typeof S.settings.fullscreenOnRest==='undefined')S.settings.fullscreenOnRest=false;
    if(typeof S.settings.streakMinDays==='undefined')S.settings.streakMinDays=3;
    // numeri usati nei calcoli: un valore non valido (es. backup modificato a mano) torna a quello di base
    var _rt=Math.round(+S.settings.restTimer);S.settings.restTimer=_rt>0&&_rt<=3600?_rt:90;
    var _tv=+S.settings.timerVolume;S.settings.timerVolume=S.settings.timerVolume!=null&&_tv>=0&&_tv<=1?_tv:1.0;
    if(!S.pr) S.pr={};
    if(!S.peso) S.peso=[];
    if(!S.esDb) S.esDb=[];
    if(!S.presaDb) S.presaDb=[];
    if(!S.settings.altezza) S.settings.altezza=0;
  }catch(err){
    S.programmi=[{id:'p1',nome:'Programma 1',scheda:JSON.parse(JSON.stringify(DEFAULT_SCHEDA))}];
    S.programmaAttivoId='p1';S.scheda=S.programmi[0].scheda;
    S.sessioni=[];S.settings={restTimer:90,nome:'',autoTimerLastEx:true,altezza:0,fullscreenOnRest:false};
  }
}
// Restituisce true se i dati sono stati scritti davvero (false: memoria piena, navigazione privata...)
function save(){
  try{
    if(!S.schemaVersion)S.schemaVersion=3;
    _dataVer++;
    var _data=JSON.stringify(S);
    localStorage.setItem(KEY,_data);
    if(typeof _bkDopoSalva==='function')_bkDopoSalva();   // backup: ci sono dati nuovi da salvare?
    // Stima spazio usato
    var _kb=Math.round(_data.length/1024);
    // Avvisa se supera 3MB (su 5MB tipici)
    if(_kb>3000&&!_saveWarnShown){_saveWarnShown=true;ping('Memoria quasi piena ('+_kb+' KB): scarica un backup dalle Impostazioni','yw');}
    return true;
  }catch(e){
    if(e.name==='QuotaExceededError'||e.code===22||e.code===1014){
      ping('Memoria piena: i dati non sono stati salvati. Scarica un backup ed elimina vecchi allenamenti','err');
    } else if(e.name==='SecurityError'){
      ping('Salvataggio bloccato: disattiva la navigazione privata','err');
    } else {
      ping('Salvataggio non riuscito: '+e.message,'err');
    }
    return false;
  }
}
var _saveWarnShown=false;
// Sistema Undo
var _undoState=null;
var _UNDO_MS=5500;
function showUndo(msg,restoreFn){
  if(_undoState&&_undoState.timeout){clearTimeout(_undoState.timeout);_undoState=null;}
  var bar=document.getElementById('undo-bar');
  var msgEl=document.getElementById('undo-msg');
  var prog=document.getElementById('undo-progress');
  if(!bar||!msgEl||!prog)return;
  msgEl.textContent=msg;
  bar.style.display='block';
  // Animazione progress bar CSS
  prog.style.transition='none';
  prog.style.width='100%';
  requestAnimationFrame(function(){
    requestAnimationFrame(function(){
      prog.style.transition='width '+(_UNDO_MS/1000)+'s linear';
      prog.style.width='0%';
    });
  });
  _undoState={
    msg:msg,
    restore:restoreFn,
    timeout:setTimeout(function(){
      _undoState=null;
      var b=document.getElementById('undo-bar');
      if(b)b.style.display='none';
    },_UNDO_MS)
  };
}
function doUndo(){
  if(!_undoState)return;
  clearTimeout(_undoState.timeout);
  var fn=_undoState.restore;
  _undoState=null;
  var bar=document.getElementById('undo-bar');
  if(bar)bar.style.display='none';
  if(fn)fn();
  ping('\u21A9 Operazione annullata','ok');
}
function hideUndo(){
  if(_undoState){clearTimeout(_undoState.timeout);_undoState=null;}
  var bar=document.getElementById('undo-bar');
  if(bar)bar.style.display='none';
}
var _tempEsDb=null;
var _tempPresaDb=null;
// ══════════════════════════════════════════

function migrateEsDb(){
  try{
    // salva anche se i dati arrivano da una versione vecchia (conversioni fatte in load())
    var _changed=!S.esDb||!S.schemaVersion||_loadMigrated;
    if(!S.esDb) S.esDb=[];
    var _seen={};
    S.esDb.forEach(function(n){_seen[(n||'').toLowerCase().trim()]=true;});
    (S.esDbHidden||[]).forEach(function(k){_seen[k]=true;}); // tolti dall'utente: restano fuori
    var _add=function(nome){
      var k=(nome||'').trim().toLowerCase();
      if(k&&!_seen[k]){_seen[k]=true;S.esDb.push((nome||'').trim());_changed=true;}
    };
    (S.programmi||[]).forEach(function(p){
      (p.scheda||[]).forEach(function(g){
        esPiatti(g).forEach(function(e){_add(e.nome);});
      });
    });
    (S.sessioni||[]).forEach(function(s){
      (s.esercizi||[]).forEach(function(e){_add(e.nome);});
    });
    if(_changed)save();
  }catch(err){console.error('migrateEsDb:',err);}
}
