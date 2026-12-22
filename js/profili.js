// GymBoard — Profili e livelli (v57): piu' profili sullo stesso telefono (e nello stesso account), ognuno con scheda,
// allenamenti, pesate, record e impostazioni suoi; ogni profilo e' Principiante o Avanzato.
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).
//
// Dove stanno i dati: vedi dati.js (R = tutto, S = il profilo in uso, PROF_KEY = profilo in uso su questo dispositivo).
// - Il primo profilo (PROF_PRINC) sono i dati di sempre: non si elimina. Gli altri si creano, si eliminano, si usano.
// - Livello (S.settings.livello): 'principiante' o 'avanzato' (assente = avanzato: chi aveva gia' GymBoard non vede
//   cambiare nulla). In Principiante ci si allena con tutte le funzioni; restano nascoste solo le cose che migliorano
//   l'esperienza (inserimento rapido, opzioni dell'allenamento, Volume e 1RM, alcuni widget, fonti dei programmi,
//   Esercizi e prese): classi solo-av (app, body.liv-base) e set-av (Impostazioni, secondo il livello nei campi); le
//   impostazioni nascoste valgono quelle di base (_imp in dati.js), il valore scelto resta salvato.
// - Mai con un allenamento in corso o da riprendere: non si cambia profilo, non si elimina, non si passano dati.

// ── Livello ──
function _livApplica(){
  var b=_livBase();
  document.body.classList.toggle('liv-base',b);
  // Progressi aperti su Volume o 1RM: si torna ai Carichi
  if(b){var t=document.querySelector('.p-tab.on.solo-av'),c=document.querySelector('.p-tab[data-ptab="esercizi"]');if(t&&c)c.click();}
}
var LIV_TESTO={
  principiante:'Ti alleni con tutte le funzioni, con meno impostazioni. Inserimento rapido delle serie, allenamento su misura, volume e massimale stimato tornano passando ad Avanzato: nessun dato si perde.',
  avanzato:'Tutte le funzioni e tutte le impostazioni. Passando a Principiante restano solo quelle essenziali: le scelte fatte qui restano salvate e tornano quando ripassi ad Avanzato.'
};
// controllo a due voci in Impostazioni › Profilo: vale con Salva; intanto le Impostazioni mostrano gia' cosa cambia
function setLivOpt(v){
  v=v==='principiante'?'principiante':'avanzato';
  var h=document.getElementById('set-livello');if(h)h.value=v;
  document.querySelectorAll('[data-liv-opt]').forEach(function(b){var on=b.dataset.livOpt===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});
  var t=document.getElementById('set-liv-h');if(t)t.textContent=LIV_TESTO[v];
  var mo=document.getElementById('mo-settings');if(mo)mo.classList.toggle('set-base',v==='principiante');
}

// ── Nomi, foto, elenco ──
var PROF_COLORI=[['#FFB340','#F27A00'],['#64D2FF','#0A84FF'],['#5EE07E','#24A148'],['#DA8FFF','#9F44D3'],['#FF8AA0','#E0294F'],['#7DD8D0','#30B0C7']];
// senza nome (il primo profilo di chi non l'ha mai scritto): "Profilo 1"
function _profNome(d){var n=d&&d.settings&&String(d.settings.nome||'').trim();return n||(d===R?'Profilo 1':'Senza nome');}
function _profLivTxt(d){return _livBase(d)?'Principiante':'Avanzato';}
// foto del profilo, o le iniziali su un colore (diverso per ogni profilo, sempre lo stesso)
function _profAvatar(el,p,i){
  if(!el)return;
  var st=p.dati.settings||{};
  renderAvatar(el,st.foto,st.nome);
  var c=PROF_COLORI[i%PROF_COLORI.length];
  el.style.background=fotoOk(st.foto)?'':'linear-gradient(180deg,'+c[0]+','+c[1]+')';
}
function _profBozza(){try{return !!localStorage.getItem('gymboard-active');}catch(e){return false;}}
// allenamento in corso o da riprendere: niente cambi di profilo (lo si dice)
function _profOccupato(){
  if(!_sess&&!_profBozza())return false;
  askChoice('Allenamento in corso','Prima salva o elimina l’allenamento in corso: appartiene al profilo in uso.',[{label:'OK',kind:'',fn:null}]);
  return true;
}
function _profChiedi(){return _profStato().chiedi!==false;}
function profChiediSet(on){var o=_profStato();o.chiedi=!!on;if(!_profStatoScrivi(o))ping('Memoria piena: scelta non salvata','err');}

// Impostazioni › Profili: elenco (tocco = si usa quel profilo), Aggiungi, Passa i dati, Chiedi all'apertura
function _profListaUI(){
  var l=document.getElementById('prof-lista');if(!l)return;
  var att=_profAttivo(),tutti=_profTutti(),h='';
  tutti.forEach(function(p,i){
    var on=p.id===att;
    h+='<button class="cell bv-opt pf-cell'+(on?' on':'')+'" type="button" role="radio" aria-checked="'+on+'" data-id="'+esc(p.id)+'" onclick="profScegli(this.dataset.id)">'+
      '<span class="avatar md" aria-hidden="true"></span><span class="cell-l"><span class="cell-t">'+esc(_profNome(p.dati))+'</span>'+
      '<span class="cell-s">'+_profLivTxt(p.dati)+(on?' · in uso':'')+'</span></span>'+
      '<span class="bv-ck" aria-hidden="true">'+ic('check')+'</span></button>';
  });
  h+='<button class="cell cell-btn" type="button" onclick="pnApri()">Aggiungi profilo</button>';
  l.innerHTML=h;
  l.querySelectorAll('.pf-cell .avatar').forEach(function(a,i){_profAvatar(a,tutti[i],i);});
  var due=tutti.length>1;
  document.getElementById('prof-altro').hidden=!due;
  var c=document.getElementById('prof-chiedi');if(c)c.checked=_profChiedi();
}
function profScegli(id){
  if(id===_profAttivo())return;
  if(!_profDati(id)&&id!==PROF_PRINC)return;
  if(_profOccupato())return;
  var vai=function(){if(_profUsa(id)){openSettings('profili');ping('Ora usi il profilo '+_profNome(S));}};
  if(_moModificato('mo-settings'))_moChiediIgnora('mo-settings',vai);else vai();
}
// si passa al profilo id: si rileggono i dati e si ridisegna tutto (false = non riuscito)
function _profUsa(id){
  if(_sess)return false;
  if(!_profStatoScrivi(Object.assign(_profStato(),{id:id}))){ping('Memoria piena: profilo non cambiato','err');return false;}
  hideUndo();
  load();_dataVer++;
  try{migrateEsDb();}catch(e){}
  try{_lastPreset=S.settings.restTimer||90;if(_restState()==='idle'){_restSec=_lastPreset;_restTotal=_lastPreset;}}catch(e){}
  try{renderAll();}catch(e){console.error('profilo:',e);}
  return true;
}

// ── Nuovo profilo ──
// Impostazioni aperte con modifiche non salvate: prima si chiede (come cambiando profilo)
function _profDopoImp(vai){if(document.getElementById('mo-settings').classList.contains('open')&&_moModificato('mo-settings'))_moChiediIgnora('mo-settings',vai);else vai();}
function pnApri(){_profDopoImp(_pnMostra);}
function _pnMostra(){
  var n=document.getElementById('pn-nome');n.value='';
  pnLiv('');
  var sel=document.getElementById('pn-da'),h='<option value="">Vuota</option>';
  _profTutti().forEach(function(p){
    var g=(p.dati.programmi||[]).some(function(x){return x&&x.scheda&&x.scheda.length;});
    if(g)h+='<option value="'+esc(p.id)+'">Copia da '+esc(_profNome(p.dati))+'</option>';
  });
  sel.innerHTML=h;sel.value='';
  closeMo();openMo('mo-prof-nuovo');_moSegna('mo-prof-nuovo');
}
function pnLiv(v){
  v=v==='principiante'||v==='avanzato'?v:'';
  document.getElementById('pn-livello').value=v;
  document.querySelectorAll('#mo-prof-nuovo .pf-lvc').forEach(function(b){var on=b.dataset.liv===v;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false');});
}
function _profVuoto(nome,liv){
  var pid=uid();
  return {programmi:[{id:pid,nome:'Programma 1',scheda:[]}],programmaAttivoId:pid,sessioni:[],peso:[],pr:{},esDb:[],presaDb:[],
    settings:{nome:nome,livello:liv,restTimer:90,autoTimerLastEx:true,fullscreenOnRest:false,streakMinDays:3,altezza:0}};
}
function pnCrea(){
  var n=document.getElementById('pn-nome'),nome=n.value.trim(),liv=document.getElementById('pn-livello').value,da=document.getElementById('pn-da').value;
  if(!nome){n.classList.add('err');setTimeout(function(){n.classList.remove('err');},1600);return ping('Scrivi il nome del profilo','err');}
  if(!liv)return ping('Scegli il livello: Principiante o Avanzato','err');
  if(_profOccupato())return;
  var d=_profVuoto(nome,liv),src=da?_profDati(da):null;
  if(src){
    // scheda copiata con codici nuovi: i due profili restano indipendenti (nessun allenamento, pesata o record)
    var progs=(src.programmi||[]).filter(function(p){return p&&p.scheda&&p.scheda.length;}),att='';
    if(progs.length){
      d.programmi=progs.map(function(p){var c=_syCopiaProg(p);if(p.id===src.programmaAttivoId)att=c.id;delete c.fonti;delete c.storico;return c;});
      d.programmaAttivoId=att||d.programmi[0].id;
    }
    d.esDb=(src.esDb||[]).slice();d.presaDb=(src.presaDb||[]).slice();
  }
  var id=uid();
  R.profili.push({id:id,dati:d});
  if(!save()){R.profili.pop();return;}
  closeMo();
  if(_profUsa(id))ping('Profilo creato: ora usi '+nome);
}

// ── Eliminare un profilo (non il principale): da Impostazioni › Profilo, in fondo ──
function profElimina(){
  var id=_profAttivo();if(id===PROF_PRINC)return;
  if(_profOccupato())return;
  var nome=_profNome(S),acc=typeof _syAttivo==='function'&&_syAttivo();
  confirmDel('Eliminare il profilo '+nome+'?',
    'Scheda, allenamenti, pesate e impostazioni di questo profilo verranno cancellati'+(acc?' anche dagli altri dispositivi collegati all’account':' da questo telefono')+
      '. Se vuoi tenerne una copia, prima salva un backup.',
    function(){
      var i=R.profili.findIndex(function(p){return p.id===id;});if(i<0)return;
      var via=R.profili.splice(i,1)[0];
      if(!save()){R.profili.splice(i,0,via);return;}
      _profUsa(PROF_PRINC);closeMo();
      var ver=_dataVer;
      showUndo('Profilo '+nome+' eliminato',function(){
        if(_dataVer!==ver||_sess){ping('I dati sono cambiati nel frattempo: profilo non ripristinato','err');return false;}
        R.profili.splice(Math.min(i,R.profili.length),0,via);
        if(!save()){R.profili.splice(R.profili.indexOf(via),1);return false;}
        _profUsa(id);
      });
    },'Elimina');
}

// ── Passare i dati da un profilo a un altro ──
function ppApri(){if(_profTutti().length>1)_profDopoImp(_ppMostra);}
function _ppMostra(){
  var opt=_profTutti().map(function(p){return '<option value="'+esc(p.id)+'">'+esc(_profNome(p.dati))+'</option>';}).join('');
  var da=document.getElementById('pp-da'),a=document.getElementById('pp-a');
  da.innerHTML=opt;a.innerHTML=opt;da.value=_profAttivo();
  ['pp-prog','pp-sess','pp-peso'].forEach(function(k){document.getElementById(k).checked=false;});
  document.getElementById('pp-modo').value='copia';
  ppAggiorna(1);
  closeMo();openMo('mo-prof-passa');_moSegna('mo-prof-passa');
}
function _ppN(n,uno,tanti){return n+' '+(n===1?uno:tanti);}
function ppAggiorna(daCambiato){
  var da=document.getElementById('pp-da'),a=document.getElementById('pp-a');
  if(da.value===a.value){
    var altro=[].filter.call(a.options,function(o){return o.value!==da.value;})[0];
    if(daCambiato||!altro){if(altro)a.value=altro.value;}
    else{var d2=[].filter.call(da.options,function(o){return o.value!==a.value;})[0];if(d2)da.value=d2.value;}
  }
  var src=_profDati(da.value)||{},nDa=_profNome(src),nA=_profNome(_profDati(a.value));
  var np=(src.programmi||[]).filter(function(p){return p&&p.scheda&&p.scheda.length;}).length;
  document.getElementById('pp-prog-s').textContent=_ppN(np,'programma','programmi')+' · si copiano';
  document.getElementById('pp-sess-s').textContent=_ppN((src.sessioni||[]).length,'allenamento','allenamenti');
  document.getElementById('pp-peso-s').textContent=_ppN((src.peso||[]).length,'pesata','pesate');
  var p=document.getElementById('pp-prog').checked,s=document.getElementById('pp-sess').checked,w=document.getElementById('pp-peso').checked;
  var sposta=document.getElementById('pp-modo').value==='sposta';
  document.getElementById('pp-modo-row').hidden=!(s||w);
  document.getElementById('pp-ok').disabled=!(p||s||w);
  var t=[];
  if(p)t.push('I programmi si copiano con codici nuovi: i due profili restano indipendenti.');
  if(s||w){
    t.push(sposta?'Sposta: passano a '+nA+' e da '+nDa+' si tolgono.':'Copia: restano anche in '+nDa+'.');
    t.push('Lo stesso allenamento non si raddoppia; con due pesate nello stesso giorno resta quella di '+nA+'.');
    if(s)t.push('I record di '+nA+' si ricalcolano dagli allenamenti.');
  }
  if(!t.length)t.push('Scegli cosa passare da '+nDa+' a '+nA+'.');
  document.getElementById('pp-h').textContent=t.join(' ');
}
// nome libero tra quelli usati: "Forza", altrimenti "Forza (da Rantu)", "Forza (da Rantu 2)"...
function _ppNome(nome,da,usati){
  var low=function(x){return String(x||'').trim().toLowerCase();},n=nome,i=2;
  var c=function(x){return usati.some(function(u){return low(u)===low(x);});};
  if(!c(n))return n;
  n=nome+' (da '+da+')';
  while(c(n))n=nome+' (da '+da+' '+(i++)+')';
  return n;
}
// il lavoro vero: src e dst sono i dati di due profili (dentro R). Restituisce cosa e' passato.
function _ppEsegui(src,dst,o){
  var clone=function(x){return JSON.parse(JSON.stringify(x));};
  var fatto={prog:0,sess:0,peso:0},mp={},mg={},me={};
  if(o.prog){
    var progs=(src.programmi||[]).filter(function(p){return p&&p.scheda&&p.scheda.length;});
    // il programma vuoto di partenza del profilo che riceve non serve piu'
    var vuoto=(dst.programmi||[]).length===1&&!(dst.programmi[0].scheda||[]).length&&!(dst.sessioni||[]).some(function(x){return x.programmaId===dst.programmi[0].id;});
    progs.forEach(function(p){
      var m={g:{},e:{}},c=_syCopiaProg(p,m);mp[p.id]=c.id;Object.assign(mg,m.g);Object.assign(me,m.e);
      delete c.fonti;delete c.storico;
      c.nome=_ppNome(p.nome||'Programma',_profNome(src),dst.programmi.map(function(x){return x.nome;}));
      dst.programmi.push(c);fatto.prog++;
    });
    if(fatto.prog&&vuoto){dst.programmi.shift();dst.programmaAttivoId=dst.programmi[0].id;}
    var nomi=function(k){var v={};(dst[k]||[]).forEach(function(x){v[String(x).trim().toLowerCase()]=1;});
      (src[k]||[]).forEach(function(x){var n=String(x).trim().toLowerCase();if(n&&!v[n]){v[n]=1;dst[k].push(x);}});};
    nomi('esDb');nomi('presaDb');
  }
  var tolti=[];
  if(o.sess){
    var ci={};(dst.sessioni||[]).forEach(function(x){if(x&&x.id)ci[x.id]=1;});
    var gp={};(src.programmi||[]).forEach(function(p){(p.scheda||[]).forEach(function(g){if(g)gp[g.id]=p.id;});});
    var resta=[];
    (src.sessioni||[]).forEach(function(x){
      if(!x||ci[x.id]){resta.push(x);return;}   // gia' nel profilo che riceve: non si raddoppia (e non si toglie)
      var c=clone(x),pid=x.programmaId||gp[x.schedaId]||'';
      if(mp[pid]){
        // programma copiato: l'allenamento passa alla copia (giorno, esercizi, programma)
        c.programmaId=mp[pid];if(mg[x.schedaId])c.schedaId=mg[x.schedaId];
        (c.esercizi||[]).forEach(function(e){if(e&&me[e.esercizioId])e.esercizioId=me[e.esercizioId];});
      }else c.programmaId=dst.programmaAttivoId;   // senza il suo programma: conta per quello in uso (stesso nome e presa)
      dst.sessioni.push(c);fatto.sess++;
      if(o.sposta)tolti.push(x);else resta.push(x);
    });
    if(o.sposta)src.sessioni=resta;
    dst.sessioni.sort(function(a,b){return a.data<b.data?-1:a.data>b.data?1:0;});
    // record: il peso piu' alto tra quelli di prima e gli allenamenti arrivati
    var pr=_prTutti(dst);if(!dst.pr||typeof dst.pr!=='object')dst.pr={};
    Object.keys(pr).forEach(function(k){if(!dst.pr[k]||+pr[k].peso>+dst.pr[k].peso)dst.pr[k]=pr[k];});
    if(tolti.length&&src.pr){
      var ids={};tolti.forEach(function(x){(x.esercizi||[]).forEach(function(e){if(e&&e.esercizioId)ids[e.esercizioId]=1;});});
      var rest=_prTutti(src);
      Object.keys(ids).forEach(function(k){if(!src.pr[k])return;if(!rest[k])delete src.pr[k];else if(+src.pr[k].peso>+rest[k].peso)src.pr[k]=rest[k];});
    }
  }
  if(o.peso){
    var giorni={};(dst.peso||[]).forEach(function(x){if(x&&x.data)giorni[x.data]=1;});
    var rp=[];
    (src.peso||[]).forEach(function(x){
      if(!x||giorni[x.data]){rp.push(x);return;}   // stesso giorno: resta quella del profilo che riceve
      dst.peso.push(clone(x));giorni[x.data]=1;fatto.peso++;
      if(!o.sposta)rp.push(x);
    });
    if(o.sposta)src.peso=rp;
    dst.peso.sort(function(a,b){return a.data<b.data?-1:a.data>b.data?1:0;});
  }
  return fatto;
}
function ppConferma(){
  var da=document.getElementById('pp-da').value,a=document.getElementById('pp-a').value;
  var o={prog:document.getElementById('pp-prog').checked,sess:document.getElementById('pp-sess').checked,peso:document.getElementById('pp-peso').checked,
    sposta:document.getElementById('pp-modo').value==='sposta'};
  if(!(o.prog||o.sess||o.peso)||da===a)return;
  if(_profOccupato())return;
  var src=_profDati(da),dst=_profDati(a);if(!src||!dst)return;
  var prima=JSON.stringify(R),nA=_profNome(dst);
  var f=_ppEsegui(src,dst,o);
  if(!save()){_profRadice(JSON.parse(prima));renderAll();return;}
  load();_dataVer++;renderAll();closeMo();
  var p=[];if(f.prog)p.push(_ppN(f.prog,'programma','programmi'));if(f.sess)p.push(_ppN(f.sess,'allenamento','allenamenti'));if(f.peso)p.push(_ppN(f.peso,'pesata','pesate'));
  var cosa=p.length>1?p.slice(0,-1).join(', ')+' e '+p[p.length-1]:p[0];
  if(!cosa){ping('Niente da passare: '+nA+' ha già questi dati','yw');return;}
  var ver=_dataVer;
  showUndo((o.sposta&&(f.sess||f.peso)?'Spostati a ':'Copiati in ')+nA+': '+cosa,function(){
    if(_dataVer!==ver||_sess){ping('I dati sono cambiati nel frattempo: operazione non annullata','err');return false;}
    var ora=JSON.stringify(R);
    _profRadice(JSON.parse(prima));
    if(!save()){_profRadice(JSON.parse(ora));return false;}
    load();_dataVer++;renderAll();
  });
}

// ── "Chi si allena?" all'apertura: con due o piu' profili e l'opzione accesa; non con un allenamento da riprendere
// e non al primo avvio (benvenuto) ──
// subito = dalla foto della Home: sempre (con due o piu' profili e senza allenamento)
function psMostra(subito){
  var el=document.getElementById('profsel');if(!el)return;
  if(_profTutti().length<2||_profBozza()||_sess)return;
  if(!subito){
    if(!_profChiedi()||(R.settings&&R.settings.benvenuto===true)||location.hash==='#backup')return;
  }
  _psDisegna();
  el.hidden=false;document.body.classList.add('bv-on');
  requestAnimationFrame(function(){el.classList.add('on');var t=document.getElementById('ps-t');if(t)t.focus({preventScroll:true});});
}
function _psAperta(){var el=document.getElementById('profsel');return !!el&&!el.hidden;}
function _psDisegna(){
  var g=document.getElementById('ps-grid'),tutti=_profTutti(),h='';
  tutti.forEach(function(p){
    h+='<button class="pf-it" type="button" data-id="'+esc(p.id)+'" onclick="psScegli(this.dataset.id)"><span class="avatar" aria-hidden="true"></span>'+
      '<span class="pf-n">'+esc(_profNome(p.dati))+'</span><span class="pf-l">'+_profLivTxt(p.dati)+'</span></button>';
  });
  h+='<button class="pf-it pf-add" type="button" onclick="psChiudi();pnApri()"><span class="avatar" aria-hidden="true">'+ic('plus')+'</span>'+
    '<span class="pf-n">Aggiungi</span><span class="pf-l"></span></button>';
  g.innerHTML=h;
  g.querySelectorAll('.pf-it:not(.pf-add) .avatar').forEach(function(a,i){_profAvatar(a,tutti[i],i);});
}
function psScegli(id){
  if(id!==_profAttivo())_profUsa(id);
  psChiudi();
}
function psChiudi(){
  var el=document.getElementById('profsel');if(!el||el.hidden)return;
  el.classList.remove('on');document.body.classList.remove('bv-on');
  setTimeout(function(){el.hidden=true;},300);
}
function psModifica(){psChiudi();openSettings('profili');}

// ── Livello Avanzato spiegato (v57) ──
// 'tutto' = spiegazione completa, pagina per pagina (ⓘ accanto a Livello, benvenuto, Guida);
// 'breve' = mini tutorial quando si passa ad Avanzato (si salta; in fondo "Leggi tutto" apre la spiegazione completa).
// Sopra le Impostazioni e il benvenuto (z-index in css/07), senza cambiare nulla: solo da leggere.
var _LTC={ser:'#FF9F0A',mis:'#5E5CE6',num:'#30D158',pro:'#0A84FF',ok:'#8E8E93'};
var LT_TUTTO=[
  {k:'Livello Avanzato',t:'Cosa aggiunge Avanzato',s:'Con Principiante ti alleni già con tutto: scheda, superset, dropset, contrazione di picco, ripetizioni diverse per ogni serie, cardio, stretching, circuiti e più programmi. Avanzato aggiunge strumenti per andare più veloce e adattare l’app a te.',
    p:[['bolt','ser','Serie più veloci','Copia dall’ultima volta e pulsanti + e − per scrivere peso e ripetizioni con meno tocchi.'],
      ['gear','mis','Allenamento su misura','Decidi come si aprono gli esercizi e come si cambia il recupero.'],
      ['chart','num','Più numeri','Volume e massimale stimato in Progressi, tre widget in più nella Home.'],
      ['ciclo','ok','Nessun rischio','Torni a Principiante quando vuoi: le scelte fatte restano salvate e tornano con Avanzato.']]},
  {k:'1 di 4',t:'Serie più veloci',s:'In Impostazioni › Allenamento › Inserimento rapido. Sono spenti finché non li accendi.',
    p:[['list','ser','Copia dall’ultima volta','Tocca un riquadro di “Ultima volta”: peso e ripetizioni vanno nella stessa serie di oggi. La serie non si segna da sola, e c’è Annulla.'],
      ['plus','ser','Pulsanti + e −','Toccando peso o ripetizioni si apre un pannello con − e +, già pronto a scrivere. “Avanti” passa alle ripetizioni, poi segna la serie.'],
      ['scale','ser','Passo del peso e tasto ,5','Scegli di quanto cambia il peso a ogni tocco (di base 1 kg) e aggiungi o togli il mezzo chilo con un tocco.'],
      ['pencil','ser','Modifica il numero','Scrivendo, il numero resta con il cursore in fondo: aggiungi ,5 o cancelli una cifra senza riscriverlo tutto.']]},
  {k:'2 di 4',t:'Allenamento su misura',s:'In Impostazioni › Allenamento.',
    p:[['timer','mis','Recupero dopo l’ultima serie','Scegli se il recupero parte anche finito un esercizio, prima di passare al successivo.'],
      ['timer','mis','Recupero con le rotelle','Nella barra del recupero, minuti e secondi con le rotelle al posto dei tempi rapidi.'],
      ['chevdown','mis','Apertura degli esercizi','Tutti aperti, oppure da aprire e chiudere: uno alla volta, chiusi da soli quando finiti, e quale aprire dopo.'],
      ['flame','mis','Cardio veloce','Solo il pulsante “Fatto”, senza minuti e parametri da controllare.']]},
  {k:'3 di 4',t:'Progressi e Home',s:'Più modi di vedere come stai andando.',
    p:[['chart','num','Volume','In Progressi: il lavoro fatto (peso × ripetizioni) per allenamento, settimana o mese.'],
      ['up','num','1RM','Il massimale stimato di ogni esercizio, allenamento per allenamento.'],
      ['home','num','Tre widget','Esercizio in evidenza, Volume settimanale e Strumenti (massimale e IMC), da aggiungere alla Home.']]},
  {k:'4 di 4',t:'Programmi ed elenchi',s:'Per chi usa più programmi o vuole tenere in ordine i nomi.',
    p:[['link','pro','Da quali programmi','Con più programmi, nel foglio del programma scegli da quali prendere record, “Ultima volta” e grafici.'],
      ['list','pro','Esercizi e prese','In Impostazioni: i nomi proposti mentre scrivi un esercizio. Puoi aggiungerne, toglierne o svuotare l’elenco.'],
      ['user','ok','Come si cambia','Impostazioni › Profilo › Livello, poi Salva. Vale solo per il profilo in uso.']]}
];
var LT_BREVE=[
  {k:'Livello Avanzato',t:'Ora sei Avanzato',s:'Gli allenamenti restano come prima, con qualche strumento in più.',
    p:[['bolt','ser','Serie più veloci','Copia dall’ultima volta e pulsanti + e −, in Impostazioni › Allenamento › Inserimento rapido.'],
      ['gear','mis','Allenamento su misura','Apertura degli esercizi, recupero e cardio, in Impostazioni › Allenamento.'],
      ['chart','num','Più numeri','Volume e 1RM in Progressi; Esercizio in evidenza, Volume e Strumenti nella Home.']]},
  {k:'Da dove iniziare',t:'Le novità sono spente',s:'Accendi solo quello che ti serve: il resto dell’app non cambia.',
    p:[['plus','ser','Prova i pulsanti + e −','Comodi in palestra: si scrive con un tocco, anche con le mani sudate.'],
      ['home','num','Aggiungi un widget','Nella Home tocca Modifica, in fondo, e accendi quelli nuovi.'],
      ['ciclo','ok','Puoi tornare indietro','Ripassando a Principiante non perdi nulla.']]}
];
var _lt=null;
function ltApri(modo){
  var el=document.getElementById('livtour');if(!el)return;
  _lt={modo:modo==='breve'?'breve':'tutto',n:0};
  var P=_lt.modo==='breve'?LT_BREVE:LT_TUTTO;
  document.getElementById('lt-sc').innerHTML=P.map(function(pg,i){
    return '<section class="bv-pg" data-n="'+i+'" aria-labelledby="lt-t'+i+'"><div class="bv-imp">'+esc(pg.k)+'</div>'+
      '<h2 class="bv-t" id="lt-t'+i+'" tabindex="-1">'+esc(pg.t)+'</h2><p class="bv-s">'+esc(pg.s)+'</p><div class="bv-ps">'+
      pg.p.map(function(x){return '<div class="bv-p"><span class="row-ic" style="background:'+_LTC[x[1]]+'" aria-hidden="true">'+ic(x[0])+'</span><div><div class="bv-pt">'+esc(x[2])+'</div><div class="bv-pd">'+esc(x[3])+'</div></div></div>';}).join('')+
      '</div></section>';
  }).join('');
  document.getElementById('lt-salta').textContent=_lt.modo==='breve'?'Salta':'Chiudi';
  document.getElementById('lt-dots').innerHTML=P.map(function(){return '<i></i>';}).join('');
  el.hidden=false;
  _ltVai(0);
  requestAnimationFrame(function(){el.classList.add('on');});
}
function _ltPagine(){return _lt&&_lt.modo==='breve'?LT_BREVE.length:LT_TUTTO.length;}
function _ltVai(n){
  if(!_lt)return;
  var N=_ltPagine();_lt.n=Math.max(0,Math.min(N-1,n));
  document.querySelectorAll('#livtour .bv-pg').forEach(function(p){p.classList.toggle('on',+p.dataset.n===_lt.n);});
  document.querySelectorAll('#lt-dots i').forEach(function(d,i){d.classList.toggle('on',i===_lt.n);});
  var ult=_lt.n===N-1,av=document.getElementById('lt-avanti'),ind=document.getElementById('lt-ind');
  av.textContent=ult?'Ho capito':'Continua';
  // ultima pagina del mini tutorial: sotto, "Leggi tutto" (la spiegazione completa); altrove Indietro
  if(_lt.modo==='breve'&&ult){ind.textContent='Leggi tutto';ind.style.visibility='';}
  else{ind.textContent='Indietro';ind.style.visibility=_lt.n?'':'hidden';}
  document.getElementById('lt-salta').style.visibility=ult?'hidden':'';
  var sc=document.getElementById('lt-sc');if(sc)sc.scrollTop=0;
  var t=document.querySelector('#livtour .bv-pg.on .bv-t');if(t)t.focus({preventScroll:true});
}
function ltAvanti(){if(!_lt)return;if(_lt.n<_ltPagine()-1)_ltVai(_lt.n+1);else ltChiudi();}
function ltIndietro(){
  if(!_lt)return;
  if(_lt.modo==='breve'&&_lt.n===_ltPagine()-1){ltApri('tutto');return;}
  _ltVai(_lt.n-1);
}
function _ltAperto(){var el=document.getElementById('livtour');return !!el&&!el.hidden;}
function ltChiudi(){
  var el=document.getElementById('livtour');if(!el||el.hidden)return;
  _lt=null;el.classList.remove('on');
  setTimeout(function(){if(!_lt)el.hidden=true;},300);
}
