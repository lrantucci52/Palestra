// GymBoard — Impostazioni: preferenze, elenchi esercizi e prese, backup, tema, installazione
// Caricato da Palestra.html nell'ordine: utils, dati, home, scheda, storico, progressi, allenamento, impostazioni, avvio.

// ══════════════════════════════════════════
// SETTINGS
// ══════════════════════════════════════════
function openSettings(){
  if(!S.settings)S.settings={restTimer:90,nome:'',autoTimerLastEx:true,altezza:0,fullscreenOnRest:false};
  var nEl=document.getElementById('set-nome');
  if(nEl)nEl.value=S.settings.nome||'';
  var rEl=document.getElementById('set-rest');
  if(rEl)rEl.value=String(S.settings.restTimer||90);
  var aEl2=document.getElementById('set-altezza');
  if(aEl2)aEl2.value=S.settings.altezza||'';
  var _tlEl=document.getElementById('set-timer-last');
  if(_tlEl){
    var _tlOn=S.settings.autoTimerLastEx!==false;
    _tlEl.checked=_tlOn;
    var _tlt=document.getElementById('set-tl-track'),_tlth=document.getElementById('set-tl-thumb');
    if(_tlt)_tlt.style.background=_tlOn?'var(--or)':'rgba(255,255,255,.1)';
    if(_tlth)_tlth.style.transform=_tlOn?'translateX(20px)':'none';
    _tlEl.onchange=function(){var on=_tlEl.checked;if(_tlt)_tlt.style.background=on?'var(--or)':'rgba(255,255,255,.1)';if(_tlth)_tlth.style.transform=on?'translateX(20px)':'none';};
  }
  var _fsEl=document.getElementById('set-fullscreen-rest');
  if(_fsEl){
    var _fsOn=S.settings.fullscreenOnRest===true;
    _fsEl.checked=_fsOn;
    var _fsTrk=document.getElementById('set-fs-track'),_fsThb=document.getElementById('set-fs-thumb');
    if(_fsTrk)_fsTrk.style.background=_fsOn?'var(--or)':'rgba(255,255,255,.1)';
    if(_fsThb)_fsThb.style.transform=_fsOn?'translateX(20px)':'none';
    _fsEl.onchange=function(){var on=_fsEl.checked;if(_fsTrk)_fsTrk.style.background=on?'var(--or)':'rgba(255,255,255,.1)';if(_fsThb)_fsThb.style.transform=on?'translateX(20px)':'none';};
  }
  var _sdEl=document.getElementById('set-streak-days');
  if(_sdEl)_sdEl.value=String((S.settings&&S.settings.streakMinDays)||3);
  var _volEl=document.getElementById('set-timer-volume');
  var _volLbl=document.getElementById('set-vol-label');
  var _volVal=S.settings&&S.settings.timerVolume!=null?S.settings.timerVolume:1.0;
  if(_volEl){_volEl.value=_volVal;}
  if(_volLbl){_volLbl.textContent=Math.round(_volVal*100)+'%';}
  var _ntEl=document.getElementById('set-ntfy-topic');
  if(_ntEl)_ntEl.value=S.settings.ntfyTopic||'';
  _tempEsDb=S.esDb?S.esDb.slice():[];
  _tempPresaDb=S.presaDb?S.presaDb.slice():[];
  openMo('mo-settings');
  setTimeout(function(){var el=document.getElementById('set-nome');if(el)el.focus();},80);
}
function previewVolume(inp){
  var v=+inp.value;
  var lbl=document.getElementById('set-vol-label');
  if(lbl)lbl.textContent=Math.round(v*100)+'%';
  // l'anteprima suona con playBeep(valore): il volume in uso cambia solo con Salva
}
function saveSettings(){
  var _ntS=document.getElementById('set-ntfy-topic');
  if(_ntS){
    var _nt=_ntS.value.trim();
    // ntfy accetta solo lettere, numeri, - e _ (max 64): altrimenti le notifiche fallirebbero in silenzio
    if(_nt&&!/^[-_A-Za-z0-9]{1,64}$/.test(_nt)){
      _ntS.classList.add('err');_ntS.focus();setTimeout(function(){_ntS.classList.remove('err');},1600);
      return ping('Il canale pu\u00f2 contenere solo lettere, numeri, - e _','err');
    }
  }
  if(!S.settings)S.settings={restTimer:90,nome:'',autoTimerLastEx:true,altezza:0,fullscreenOnRest:false};
  var nEl=document.getElementById('set-nome');
  var rEl=document.getElementById('set-rest');
  S.settings.nome=(nEl&&nEl.value.trim())||'';
  S.settings.restTimer=+(rEl&&rEl.value)||90;
  var aEl3=document.getElementById('set-altezza');
  S.settings.altezza=+(aEl3&&aEl3.value)||0;
  var _tlS=document.getElementById('set-timer-last');
  S.settings.autoTimerLastEx=_tlS?_tlS.checked:true;
  var _fsS=document.getElementById('set-fullscreen-rest');
  S.settings.fullscreenOnRest=_fsS?_fsS.checked:false;
  var _sdS=document.getElementById('set-streak-days');
  S.settings.streakMinDays=_sdS?+_sdS.value:3;
  var _volS=document.getElementById('set-timer-volume');
  S.settings.timerVolume=_volS?+_volS.value:1.0;
  if(_ntS)S.settings.ntfyTopic=_ntS.value.trim();
  _lastPreset=S.settings.restTimer;
  _restTotal=_lastPreset;
  _restSec=_lastPreset;
  // Esercizi tolti dall'elenco: se hanno serie nello storico, decide l'utente se eliminarle
  var _removedNorm=[],_removedNames=[],_affSess=0;
  if(_tempEsDb!==null){
    (S.esDb||[]).forEach(function(n){
      if(!_tempEsDb.some(function(m){return m.toLowerCase()===n.toLowerCase();})){_removedNames.push(n);_removedNorm.push(n.toLowerCase().trim());}
    });
    if(_removedNorm.length)S.sessioni.forEach(function(sess){
      if((sess.esercizi||[]).some(function(e){return _removedNorm.indexOf((e.nome||'').trim().toLowerCase())>=0;}))_affSess++;
    });
  }
  var finish=function(delHist){
    if(_tempEsDb!==null){
      var _removedCount=0;
      if(delHist){
        S.sessioni.forEach(function(sess){
          if(sess.esercizi){
            var before=sess.esercizi.length;
            sess.esercizi=sess.esercizi.filter(function(e){return _removedNorm.indexOf((e.nome||'').trim().toLowerCase())<0;});
            _removedCount+=before-sess.esercizi.length;
          }
        });
      }
      // i nomi tolti non vengono piu' reinseriti in automatico all'avvio
      if(!S.esDbHidden)S.esDbHidden=[];
      _removedNorm.forEach(function(k){if(S.esDbHidden.indexOf(k)<0)S.esDbHidden.push(k);});
      S.esDb=_tempEsDb.slice();
      var _vis={};S.esDb.forEach(function(n){_vis[n.toLowerCase().trim()]=1;});
      S.esDbHidden=S.esDbHidden.filter(function(k){return !_vis[k];});
      _tempEsDb=null;
      if(_removedCount>0){save();closeMo();renderAll();ping(_removedCount+(_removedCount===1?' esercizio eliminato':' esercizi eliminati')+' dallo storico','yw');
        if(_tempPresaDb!==null){S.presaDb=_tempPresaDb.slice();_tempPresaDb=null;save();}
        return;}
    }
    if(_tempPresaDb!==null){S.presaDb=_tempPresaDb.slice();_tempPresaDb=null;}
    save();closeMo();renderAll();ping('Impostazioni salvate');
  };
  if(_affSess>0){
    var _lbl=_removedNames.length===1?'\u201C'+_removedNames[0]+'\u201D':_removedNames.length+' esercizi';
    askChoice('Eliminare anche lo storico?',
      'Hai tolto '+_lbl+' dall\u2019elenco. '+(_affSess===1?'Un allenamento salvato contiene':_affSess+' allenamenti salvati contengono')+' le sue serie: puoi tenerle oppure eliminarle.',
      [{label:'Elimina anche lo storico',kind:'destructive',fn:function(){finish(true);}},
       {label:'Tieni lo storico',kind:'cancel',fn:function(){finish(false);}}]);
  } else finish(false);
}
function exportCSV(){
  try{
    var rows=[['Data','Giorno','Esercizio','Serie','Peso(kg)','Rep','Warmup','Completata']];
    S.sessioni.forEach(function(sess){
      var gNome=(giornoAnyById(sess.schedaId)||{}).nome||'';
      (sess.esercizi||[]).forEach(function(e){
        (e.serie||[]).forEach(function(s,si){
          rows.push([
            sess.data,gNome,e.nome,(si+1),
            s.peso||'',s.rep||'',
            s.warmup?'si':'no',
            s.completata?'si':'no'
          ]);
        });
      });
    });
    var csv=rows.map(function(r){return r.map(function(v){return '"'+String(v).replace(/"/g,'""')+'"';}).join(',');}).join('\n');
    var b=new Blob([csv],{type:'text/csv;charset=utf-8;'});
    var a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download='gymboard-storico-'+today()+'.csv';a.click();
    ping('CSV scaricato');
  }catch(e){ping('Errore export CSV','err');}
}
function exportData(){
  try{
    var json=JSON.stringify(S,null,2);
    var b=new Blob([json],{type:'application/json'});
    var a=document.createElement('a');
    a.href=URL.createObjectURL(b);
    a.download='gymboard-backup-'+today()+'.json';
    a.click();
    ping('Backup scaricato');
  }catch(e){ping('Errore export','err');}
}
// ══ IMPORTA JSON ══
function importData(file){
  if(!file)return;
  var reader=new FileReader();
  reader.onload=function(e){
    try{
      var data=JSON.parse(e.target.result);
      // Validazione minima
      var _v10=data.scheda&&Array.isArray(data.scheda);var _v11=data.programmi&&Array.isArray(data.programmi);if(!_v10&&!_v11)throw new Error('File non valido');
      var nSess=(data.sessioni&&data.sessioni.length)||0;
      var nGiorni=(data.scheda&&data.scheda.length)||(data.programmi&&data.programmi.reduce(function(a,p){return a+((p.scheda&&p.scheda.length)||0);},0))||0;
      // si sostituisce solo cio' che il file contiene (un backup completo contiene tutto)
      var _has=function(k){return Object.prototype.hasOwnProperty.call(data,k);};
      var _keep=[];
      if(!_has('peso'))_keep.push('le pesate');
      if(!_has('settings'))_keep.push('le impostazioni');
      confirmDel(
        'Ripristinare il backup?',
        'Contiene '+nGiorni+' giorni e '+nSess+' allenamenti, che sostituiscono scheda e storico attuali.'+
          (_keep.length?' Restano come sono '+_keep.join(' e ')+'.':' Anche pesate e impostazioni verranno sostituite.'),
        function(){
          if(data.programmi){S.programmi=data.programmi;S.programmaAttivoId=data.programmaAttivoId||data.programmi[0].id;}else{S.programmi=[{id:'p1',nome:'Programma 1',scheda:data.scheda||[]}];S.programmaAttivoId='p1';}S.scheda=getScheda();
          S.sessioni=(data.sessioni||[]).map(function(s){return s.id?s:Object.assign({},s,{id:uid()});});
          if(data.settings)S.settings=data.settings;
          if(_has('pr'))S.pr=data.pr||{};
          if(_has('peso'))S.peso=data.peso||[];
          if(_has('esDb'))S.esDb=data.esDb||[];
          if(_has('presaDb'))S.presaDb=data.presaDb||[];
          if(_has('esDbHidden'))S.esDbHidden=data.esDbHidden||[];
          save();load();migrateEsDb();
          _lastPreset=S.settings.restTimer||90;_restSec=_lastPreset;_restTotal=_lastPreset;
          renderAll();
          closeMo();
          var fb=document.getElementById('import-feedback');
          if(fb){fb.textContent='Ripristinati '+nGiorni+' giorni e '+nSess+' allenamenti';fb.style.display='block';}
          ping('Backup ripristinato');
        }
      );
    }catch(err){
      ping('Questo file non \u00e8 un backup di GymBoard','err');
      console.error('import error:',err);
    }
  };
  reader.onerror=function(){ping('Impossibile leggere il file','err');};
  reader.readAsText(file);
}
function renderEsDb(){
  var list=document.getElementById('esdb-list');
  var emp=document.getElementById('esdb-empty');
  if(!list)return;
  var q=((document.getElementById('esdb-search-inp')||{}).value||'').trim().toLowerCase();
  var db=(_tempEsDb!==null?_tempEsDb:(S.esDb||[])).slice().sort(function(a,b){return a.localeCompare(b);});
  var filtered=q?db.filter(function(n){return n.toLowerCase().indexOf(q)>=0;}):db;
  if(!filtered.length){
    list.innerHTML='';
    if(emp){emp.style.display='';emp.textContent=q&&db.length?'Nessun risultato per "'+q+'"':'Nessun esercizio nel database ancora.';}
    return;
  }
  if(emp)emp.style.display='none';
  list.innerHTML=filtered.map(function(n){
    var useCount=_esDbUseCount(n);
    // nome come testo della pagina e come stringa JS dentro onclick (virgolette, apostrofi, < >)
    var js=esc(n.replace(/\\/g,'\\\\').replace(/'/g,"\\'"));
    return '<span class="esdb-tag">'+esc(n)+(useCount>0?'<span class="esdb-count">in scheda</span>':'')+
      '<button onclick="delEsDb(\''+js+'\');event.stopPropagation()" title="Rimuovi" aria-label="Rimuovi '+esc(n)+'">&#x2715;</button></span>';
  }).join('');
}
function _esDbUseCount(nome){
  var norm=nome.trim().toLowerCase(),cnt=0;
  getScheda().forEach(function(g){(g.esercizi||[]).forEach(function(e){if((e.nome||'').trim().toLowerCase()===norm)cnt++;});});
  return cnt;
}
function addEsDbManual(){
  var inp=document.getElementById('esdb-add-inp');
  if(!inp)return;
  var val=inp.value.trim();
  if(!val)return ping('Inserisci un nome esercizio','err');
  if(_tempEsDb===null)_tempEsDb=(S.esDb&&S.esDb.length)?S.esDb.slice():[];
  var norm=val.toLowerCase();
  if(_tempEsDb.some(function(n){return n.toLowerCase()===norm;}))
    return ping('Esercizio gi\xe0 presente nel database','yw');
  _tempEsDb.push(val);
  inp.value='';
  renderEsDb();
  ping('Aggiunto. Tocca Salva in alto per confermare','ok');
}
function clearEsDb(){
  if(!(S.esDb&&S.esDb.length))return ping('Database già vuoto','err');
  confirmDel('Svuota database','Rimuovere tutti i '+S.esDb.length+' esercizi dal database?',function(){
    // i nomi svuotati non vengono reinseriti in automatico alla riapertura (lo storico resta)
    if(!S.esDbHidden)S.esDbHidden=[];
    S.esDb.forEach(function(n){var k=n.toLowerCase().trim();if(S.esDbHidden.indexOf(k)<0)S.esDbHidden.push(k);});
    S.esDb=[];_tempEsDb=null;
    save();renderEsDb();ping('Elenco svuotato');
  });
}
// ══════════════════════════════════════════
// DATABASE PRESE
// ══════════════════════════════════════════
function renderPresaDb(){
  var list=document.getElementById('presadb-list');
  var emp=document.getElementById('presadb-empty');
  if(!list)return;
  var q=((document.getElementById('presadb-search-inp')||{}).value||'').trim().toLowerCase();
  var db=(_tempPresaDb!==null?_tempPresaDb:(S.presaDb||[])).slice().sort(function(a,b){return a.localeCompare(b);});
  var filtered=q?db.filter(function(n){return n.toLowerCase().indexOf(q)>=0;}):db;
  if(!filtered.length){
    list.innerHTML='';
    if(emp){emp.style.display='';emp.textContent=q&&db.length?'Nessun risultato per "'+q+'"':'Nessuna presa salvata ancora.';}
    return;
  }
  if(emp)emp.style.display='none';
  list.innerHTML=filtered.map(function(n){
    var js=esc(n.replace(/\\/g,'\\\\').replace(/'/g,"\\'"));
    return '<span class="presadb-tag">'+esc(n)+'<button onclick="delPresaDb(\''+js+'\')" title="Rimuovi" aria-label="Rimuovi '+esc(n)+'">&#x2715;</button></span>';
  }).join('');
}
function delPresaDb(nome){
  if(_tempPresaDb===null)_tempPresaDb=(S.presaDb&&S.presaDb.length)?S.presaDb.slice():[];
  _tempPresaDb=_tempPresaDb.filter(function(n){return n.toLowerCase()!==nome.toLowerCase();});
  renderPresaDb();ping('Rimossa. Tocca Salva in alto per confermare','yw');
}
function clearPresaDb(){
  if(!(S.presaDb&&S.presaDb.length))return ping('Database prese già vuoto','err');
  confirmDel('Svuota prese','Rimuovere tutte le '+S.presaDb.length+' prese salvate?',function(){
    S.presaDb=[];_tempPresaDb=null;
    save();renderPresaDb();ping('Elenco svuotato');
  });
}
function addPresaDbManual(){
  var inp=document.getElementById('presadb-add-inp');
  if(!inp)return;
  var val=inp.value.trim();
  if(!val)return ping('Inserisci una presa','err');
  if(_tempPresaDb===null)_tempPresaDb=(S.presaDb&&S.presaDb.length)?S.presaDb.slice():[];
  var norm=val.toLowerCase();
  if(_tempPresaDb.some(function(p){return p.toLowerCase()===norm;}))
    return ping('Presa già presente','yw');
  _tempPresaDb.push(val);
  inp.value='';
  renderPresaDb();ping('Aggiunta. Tocca Salva in alto per confermare','ok');
}
function delEsDb(nome){
  if(_tempEsDb===null)_tempEsDb=S.esDb?S.esDb.slice():[];
  _tempEsDb=_tempEsDb.filter(function(n){return n.toLowerCase()!==nome.toLowerCase();});
  renderEsDb();ping('Rimosso. Tocca Salva in alto per confermare','yw');
}
// ════════════════════════════════════════════════════════════════
// TEMA CHIARO/SCURO — GymBoard v42
// ════════════════════════════════════════════════════════════════
// Tema: 'auto' segue l'impostazione dell'iPhone, 'light'/'dark' la forzano
// Nota: _initTheme() viene chiamata prima che questa parte dello script sia eseguita,
// quindi niente inizializzazioni a livello globale qui (le sovrascriverebbero).
var _themeMode,_mqDarkObj;
function _mqDark(){if(_mqDarkObj===undefined)_mqDarkObj=(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)'))||null;return _mqDarkObj;}
function _resolveTheme(mode){var mq=_mqDark();return mode==='light'||mode==='dark'?mode:(mq&&!mq.matches?'light':'dark');}
function _applyTheme(mode){
  _themeMode=(mode==='light'||mode==='dark')?mode:'auto';
  var theme=_resolveTheme(_themeMode);
  var prev=document.documentElement.getAttribute('data-theme');
  document.documentElement.setAttribute('data-theme', theme);
  var mc=document.getElementById('meta-theme-color');
  if(mc) mc.setAttribute('content', theme==='light'?'#F2F2F7':'#000000');
  document.querySelectorAll('[data-theme-opt]').forEach(function(b){
    var on=b.dataset.themeOpt===_themeMode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
  // i grafici leggono i colori del tema: ridisegna la pagina se il tema e' cambiato
  if(prev&&prev!==theme&&typeof renderAll==='function'){try{renderAll();}catch(e){}}
}
function setThemeMode(mode){
  _applyTheme(mode);
  try{if(_themeMode==='auto')localStorage.removeItem('gymboard-theme');else localStorage.setItem('gymboard-theme',_themeMode);}catch(e){}
}
function _initTheme(){
  var saved=null;
  try{saved=localStorage.getItem('gymboard-theme');}catch(e){}
  _applyTheme(saved||'auto');
  var mq=_mqDark();
  if(mq&&!mq._gbBound){
    mq._gbBound=true;
    var onChange=function(){if((_themeMode||'auto')==='auto')_applyTheme('auto');};
    if(mq.addEventListener)mq.addEventListener('change',onChange);else if(mq.addListener)mq.addListener(onChange);
  }
}
// ════════════════════════════════════════════════════════════════
// PWA — manifest blob + service worker blob + install prompt
// ════════════════════════════════════════════════════════════════
var _deferredInstall=null;
function _initPWA(){
  // Service worker (file sw.js): permette di aprire l'app anche senza connessione
  if('serviceWorker' in navigator&&location.protocol==='https:'){
    navigator.serviceWorker.register('./sw.js').catch(function(e){console.warn('SW:',e);});
  }
  // Chiede al browser di non cancellare mai i dati salvati
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});}catch(e){}
}
function installPWA(){
  if(!_deferredInstall){
    ping('Usa il menu del browser → "Aggiungi a schermata Home"','ok');return;
  }
  _deferredInstall.prompt();
  _deferredInstall.userChoice.then(function(r){
    _deferredInstall=null;
    var btn=document.getElementById('btn-install-pwa-wrap');
    if(btn)btn.style.display='none';
  });
}
