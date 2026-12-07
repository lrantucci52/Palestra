// GymBoard — Dati: modello, lettura e salvataggio in memoria, annulla
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, circuiti, recupero, impostazioni, avvio.

// ══════════════════════════════════════════
// DATA MODEL
// ══════════════════════════════════════════
const KEY='gymboard-v1';
let S={scheda:[],sessioni:[],settings:{restTimer:90,nome:''},pr:{},peso:[]};
var _loadMigrated=false;   // true se load() ha convertito dati da salvare
function load(){
  try{
    const d=localStorage.getItem(KEY);
    if(d){S=JSON.parse(d);}
    // ── Multi-programma migration ──
    if(!S.programmi||!S.programmi.length){
      _loadMigrated=true;
      // prima apertura: scheda vuota, i giorni e gli esercizi li crea l'utente (dati vecchi: si tiene la loro scheda)
      S.programmi=[{id:'p1',nome:'Programma 1',scheda:(S.scheda&&S.scheda.length)?S.scheda:[]}];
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
    // prima apertura in assoluto (nessun dato salvato): da mostrare la schermata di benvenuto (tolto quando la si chiude)
    if(!d)S.settings.benvenuto=true;
    // numeri usati nei calcoli: un valore non valido (es. backup modificato a mano) torna a quello di base
    var _rt=Math.round(+S.settings.restTimer);S.settings.restTimer=_rt>0&&_rt<=3600?_rt:90;
    var _tv=+S.settings.timerVolume;S.settings.timerVolume=S.settings.timerVolume!=null&&_tv>=0&&_tv<=1?_tv:1.0;
    if(!S.pr) S.pr={};
    if(!S.peso) S.peso=[];
    if(!S.esDb) S.esDb=[];
    if(!S.presaDb) S.presaDb=[];
    if(!S.settings.altezza) S.settings.altezza=0;
  }catch(err){
    // dati salvati illeggibili: prima di ripartire se ne tiene una copia a parte (il prossimo salvataggio li
    // sovrascriverebbe), cosi' restano recuperabili
    // Se la copia non si puo' fare (memoria piena) l'originale NON si sovrascrive: nessun salvataggio finche' la copia
    // non riesce (si riprova a ogni salvataggio) o finche' non si sceglie Cancella tutti i dati.
    _guastoDaCopiare=!_copiaGuasto();
    S={programmi:[{id:'p1',nome:'Programma 1',scheda:[]}],programmaAttivoId:'p1',sessioni:[],peso:[],pr:{},esDb:[],presaDb:[],
      settings:{restTimer:90,nome:'',autoTimerLastEx:true,altezza:0,fullscreenOnRest:false,streakMinDays:3,timerVolume:1}};
    S.scheda=getScheda();
    setTimeout(function(){if(typeof ping==='function')ping(_guastoDaCopiare?'I dati salvati non si leggono e la memoria \u00e8 piena: restano com\u2019erano, niente verr\u00e0 salvato sopra':
      'I dati salvati non si leggono: ne \u00e8 stata tenuta una copia a parte','err');},800);
  }
}
// Copia dei dati illeggibili in KEY-guasto (una sola volta: una copia gia' fatta non si sovrascrive). true = al sicuro.
var _guastoDaCopiare=false;
function _copiaGuasto(){
  try{var _raw=localStorage.getItem(KEY);if(_raw&&!localStorage.getItem(KEY+'-guasto'))localStorage.setItem(KEY+'-guasto',_raw);return true;}
  catch(e){return false;}
}
// Restituisce true se i dati sono stati scritti davvero (false: memoria piena, navigazione privata...)
function save(){
  if(typeof _azzerato!=='undefined'&&_azzerato)return false;   // dati appena cancellati (Impostazioni › Backup): si sta ricaricando
  // dati illeggibili non ancora copiati a parte: non si scrive sopra (si riprova la copia)
  if(_guastoDaCopiare){
    if(!_copiaGuasto()){_saveErrAt=Date.now();ping('Memoria piena: i dati non sono stati salvati. I vecchi dati illeggibili restano com\u2019erano','err');return false;}
    _guastoDaCopiare=false;
  }
  try{
    if(!S.schemaVersion)S.schemaVersion=3;
    _dataVer++;
    var _data=JSON.stringify(S);
    localStorage.setItem(KEY,_data);
    if(typeof _bkDopoSalva==='function')_bkDopoSalva();   // backup: ci sono dati nuovi da salvare?
    if(typeof _syDopoSalva==='function')_syDopoSalva();   // account: si sincronizza poco dopo
    // Stima spazio usato
    var _kb=Math.round(_data.length/1024);
    // Avvisa se supera 3MB (su 5MB tipici)
    if(_kb>3000&&!_saveWarnShown){_saveWarnShown=true;ping('Memoria quasi piena ('+_kb+' KB): scarica un backup dalle Impostazioni','yw');}
    return true;
  }catch(e){
    _saveErrAt=Date.now();   // per qualche secondo nessun "salvato" copre questo errore (ping)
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
var _saveWarnShown=false,_saveErrAt=0;
// Salva una modifica; se non si puo' scrivere (memoria piena) i dati in uso tornano quelli salvati, cosi' lo schermo
// non mostra cose che alla prossima apertura non ci sarebbero. false = non salvato: chi chiama lascia il foglio aperto
// (i campi scritti restano, si puo' riprovare). Chi rimette a posto da se' (es. saveSession) usa save().
function salvaSicuro(){
  if(save())return true;
  try{
    if(!(typeof _azzerato!=='undefined'&&_azzerato)&&!_guastoDaCopiare&&localStorage.getItem(KEY)){load();renderAll();}
  }catch(e){}
  return false;
}
// Record (S.pr) dopo aver tolto allenamenti o esercizi dallo storico: per gli esercizi toccati il record non puo'
// superare il peso piu' alto rimasto (es. 800 scritto per sbaglio al posto di 80, poi l'allenamento eliminato);
// senza piu' serie con peso il record si toglie. Non ne crea di nuovi. tolti = allenamenti (o pezzi) tolti.
function _prDopoTolti(tolti){
  if(!S.pr)return;
  var ids={};(tolti||[]).forEach(function(s){(s&&s.esercizi||[]).forEach(function(e){if(e&&e.esercizioId&&S.pr[e.esercizioId])ids[e.esercizioId]=1;});});
  Object.keys(ids).forEach(function(id){
    var mx=0,dt='';
    S.sessioni.forEach(function(s){(s.esercizi||[]).forEach(function(e){if(!e||e.esercizioId!==id)return;
      (e.serie||[]).forEach(function(z){if(z&&z.completata&&!z.warmup&&+z.peso>mx){mx=+z.peso;dt=s.data||'';}});});});
    if(!(mx>0))delete S.pr[id];else if(+S.pr[id].peso>mx)S.pr[id]={peso:mx,data:dt};
  });
}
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
  // chi annulla puo' rispondere false (non annullato: ha gia' detto perche')
  if(fn&&fn()===false)return;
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
