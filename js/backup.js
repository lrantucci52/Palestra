// GymBoard — Backup: promemoria, backup cifrato, Cancella tutti i dati, ripristino (Impostazioni › Backup)
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// BACKUP: ultimo backup, promemoria scritto e (facoltativa) notifica settimanale alle 9:00 del giorno scelto
// ══════════════════════════════════════════
// Memoria 'gymboard-backup' (solo su questo telefono, non nei backup): ultimo = quando e' stato scaricato l'ultimo
// backup; imp = impronta dei dati in quel momento (dati diversi = "dati nuovi da salvare"); push/pushEp = ora del
// promemoria programmato sul server e per quale iscrizione. Al server va solo l'ora: niente scheda, pesi o storico.
var BK_KEY='gymboard-backup',BK_SETTIMANA=7*864e5,_bkImp=null,_bkT=0,_bkReq=0;
function _bkLeggi(){try{var b=JSON.parse(localStorage.getItem(BK_KEY)||'null');return b&&typeof b==='object'?b:{};}catch(e){return {};}}
// true se scritto davvero (false: memoria piena): chi dice "fatto" all'utente lo controlla
function _bkScrivi(b){if(_azzerato)return false;try{localStorage.setItem(BK_KEY,JSON.stringify(b));return true;}catch(e){return false;}}
// impronta dei dati (allenamenti, pesate, schede, record, elenchi): cambia se cambia qualcosa da salvare
// tutto=true: anche le impostazioni (serve per dire se l'ultimo backup contiene proprio tutto, Cancella tutti i dati)
function _bkImpronta(tutto){
  // tutti i profili (v57): un backup li contiene tutti
  var t=JSON.stringify(_profTutti().map(function(p){var d=p.dati;return [p.id,d.programmi,d.sessioni,d.peso,d.pr,d.esDb,d.presaDb].concat(tutto?[d.settings]:[]);})),h=5381;
  for(var i=0;i<t.length;i++)h=(h*33+t.charCodeAt(i))|0;
  return t.length+'.'+(h>>>0).toString(36);
}
// mai fatto un backup: si conta dalla prima registrazione utile (primo allenamento o prima pesata)
function _bkPrimo(){
  var m='';
  _profTutti().forEach(function(p){(p.dati.sessioni||[]).concat(p.dati.peso||[]).forEach(function(x){var d=x&&String(x.data||'');if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&(!m||d<m))m=d;});});
  return m?new Date(m+'T00:00:00').getTime():0;
}
function _bkStato(){
  var b=_bkLeggi(),ha=_profTutti().some(function(p){return (p.dati.sessioni||[]).length>0||(p.dati.peso||[]).length>0;});
  if(_bkImp===null)_bkImp=_bkImpronta();
  var ultimo=+b.ultimo||0,base=ultimo||_bkPrimo(),nuovi=ha&&_bkImp!==b.imp;
  return {ultimo:ultimo,nuovi:nuovi,base:base,dovuto:nuovi&&base>0&&Date.now()>=base+BK_SETTIMANA};
}
// dopo ogni salvataggio (raggruppati): si ricalcola l'impronta, il promemoria e la riga della Home
function _bkDopoSalva(){
  clearTimeout(_bkT);
  _bkT=setTimeout(function(){_bkImp=_bkImpronta();_bkAggiorna();},800);
}
// f = file consegnato: conta il contenuto del file (preparato prima), non i dati di adesso
function _bkFatto(f){
  var b=_bkLeggi();b.ultimo=Date.now();
  b.imp=f&&f._imp?f._imp:_bkImpronta();b.impT=f&&f._impT?f._impT:_bkImpronta(true);
  _bkImp=_bkImpronta();_bkScrivi(b);_bkAggiorna();
}
// dati appena ripristinati da un file di backup: sono gia' salvati in quel file
function _bkImportato(){var b=_bkLeggi();b.imp=_bkImp=_bkImpronta();b.impT=_bkImpronta(true);_bkScrivi(b);_bkAggiorna();}
function _bkAggiorna(){_bkPush();_bkUI();_bkHome();}
function _bkData(ts){var d=new Date(ts);return d.getDate()+' '+['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][d.getMonth()]+' '+d.getFullYear();}
// Home: una riga discreta, solo quando serve
function _bkHome(){
  var el=document.getElementById('home-bk');if(!el)return;
  // con l'account i dati sono gia' salvati sul server: niente riga (il backup resta, in Impostazioni › Backup)
  var st=_bkStato(),acc=typeof _syAttivo==='function'&&_syAttivo();
  if(acc){el.innerHTML='';return;}
  el.innerHTML=st.dovuto?'<button class="home-bk" type="button" data-a="export-data">'+
    '<span class="hb-ic" aria-hidden="true">'+ic('backup')+'</span>'+
    '<span class="hb-t">'+(st.ultimo?'Dati nuovi da salvare':'Nessun backup ancora')+'</span><span class="hb-a">Salva</span></button>':'';
  if(st.dovuto)_bkPreparaPoi();
}
// Impostazioni › Backup
function _bkUI(){
  var st=_bkStato(),t=document.getElementById('set-bk-t'),v=document.getElementById('set-bk-v'),s=document.getElementById('set-bk-s');
  if(t)t.textContent=st.ultimo?'Ultimo backup':'Nessun backup ancora';
  if(v)v.textContent=st.ultimo?_bkData(st.ultimo):'';
  if(s){s.hidden=!st.dovuto;s.textContent=st.dovuto?'Dati nuovi da salvare':'';}
  var ac=document.getElementById('set-bk-acc');if(ac)ac.hidden=!(typeof _syAttivo==='function'&&_syAttivo());
  var c=document.getElementById('set-bk-notifica'),h=document.getElementById('set-bk-push'),g=document.getElementById('set-bk-giorno-row');
  if(h)h.hidden=!(c&&c.checked&&!_pushActive());
  if(g)g.style.display=c&&c.checked?'':'none';
  _primaUI();   // "Annulla l'ultimo ripristino", se c'e' la copia dei dati di prima
}
// (con modifiche non salvate in un foglio aperto si chiede prima, v64)
function _bkApri(){
  var vai=function(){closeMo();setTimeout(function(){openSettings('backup');},60);};
  var m=[].slice.call(document.querySelectorAll('.mo.open')).filter(function(x){return _moModificato(x.id);})[0];
  if(m)_moChiediIgnora(m.id,vai);else vai();
}
// Giorno della settimana scelto (0 = domenica ... 6 = sabato; di base lunedi') alle 9:00, ora del telefono,
// a partire da t: lo stesso giorno se e' quel giorno prima delle 9
function _bkGiorno(){var g=parseInt(S.settings.backupGiorno,10);return g>=0&&g<=6?g:1;}
function _bkProssimo(t,dow){
  var d=new Date(t);d.setHours(9,0,0,0);d.setDate(d.getDate()+(dow-d.getDay()+7)%7);
  if(d.getTime()<t)d.setDate(d.getDate()+7);
  return d.getTime();
}
// Se il promemoria viene ignorato e GymBoard non si riapre, si ripete per altre 3 settimane, sempre alle 9 del
// giorno scelto (calcolate qui, con l'ora legale giusta); riaprendo GymBoard tutto si riprogramma da capo
function _bkPoi(at){var o=[],t=at;for(var i=0;i<3;i++){t=_bkProssimo(t+60000,_bkGiorno());o.push(t);}return o;}
// Notifica facoltativa (Impostazioni › Backup): il server la manda alle 9 del giorno scelto anche con GymBoard chiusa,
// solo se allora e' passata almeno una settimana dall'ultimo backup e ci sono dati nuovi; fatto il backup si annulla.
function _bkPush(){
  var sub=_pushSub(),b=_bkLeggi(),st=_bkStato();
  var at=S.settings.backupNotifica===true&&sub&&st.nuovi&&st.base>0?_bkProssimo(Math.max(Date.now(),st.base+BK_SETTIMANA),_bkGiorno()):0;
  var ep=sub?sub.endpoint:'';
  if((+b.push||0)===at&&(!at||b.pushEp===ep))return;   // gia' a posto
  if(!sub){b.push=0;_bkScrivi(b);return;}              // iscrizione revocata dall'iPhone: niente da annullare qui
  var gen=++_bkReq;
  fetch(PUSH_SERVER+(at?'/schedule':'/cancel'),{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},
    body:JSON.stringify(at?{sub:sub,slot:'backup',at:at,poi:_bkPoi(at)}:{sub:sub,slot:'backup'})})
    .then(function(r){
      if(!r.ok)throw new Error('HTTP '+r.status);
      if(gen!==_bkReq)return;
      var b2=_bkLeggi();b2.push=at;b2.pushEp=ep;_bkScrivi(b2);
    }).catch(function(){});   // senza rete: si riprova al prossimo salvataggio o alla prossima apertura
}
// All'avvio: stato iniziale, apertura dalla notifica (#backup) o dal tocco con GymBoard gia' aperta
function _bkInit(){
  _bkImp=_bkImpronta();_bkHome();
  var hash=function(){
    if(location.hash!=='#backup')return;
    try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
    setTimeout(_bkApri,300);
  };
  hash();window.addEventListener('hashchange',hash);
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',function(e){if(e.data&&e.data.gymboard==='apri-backup')_bkApri();});
  setTimeout(_bkPush,1500);   // dopo il riallineamento dell'iscrizione alle notifiche
}
function exportCSV(){
  try{
    // una riga per ogni serie, con il suo tipo: riscaldamento, lavoro, drop (dopo la sua serie: "1 D2" = secondo drop della
    // serie 1; "1.2" Excel lo prende per una data), cardio, stretching
    var rows=[['Data','Giorno','Esercizio','Tipo','Serie','Peso(kg)','Rep','Completata']];
    _perDataDesc(S.sessioni).slice().reverse().forEach(function(sess){
      var gNome=(giornoAnyById(sess.schedaId)||{}).nome||'';
      (sess.esercizi||[]).forEach(function(e){
        var riga=function(tipo,n,x){rows.push([sess.data,gNome,e.nome,tipo,n,_kgIn(x.peso||''),e.modo==='tempo'&&tipo!=='drop'?(x.sec?x.sec+' s':''):(x.rep||''),x.completata?'si':'no']);};
        // cardio e stretching: una riga con quanto fatto (al posto delle ripetizioni)
        if(isCardio(e)){rows.push([sess.data,gNome,e.nome,'cardio','','',_cardioTesto(e),e.completata?'si':'no']);return;}
        if(isStretch(e)){rows.push([sess.data,gNome,e.nome,'stretching','','',_stTesto(e)||(e.completata?'Fatto':''),e.completata?'si':'no']);return;}
        (e.warmupSerie||[]).forEach(function(w,wi){riga('riscaldamento','W'+(wi+1),w);});
        var n=0;
        (e.serie||[]).forEach(function(s){
          if(s.warmup){riga('riscaldamento','W',s);return;}
          n++;riga('lavoro',n,s);
          (s.drops||[]).forEach(function(d,di){riga('drop',n+' D'+(di+1),d);});
        });
      });
    });
    // testo che inizia con = + - @ (o tab, a capo): Excel lo prenderebbe per una formula; un apostrofo lo lascia testo
    var cella=function(v){v=String(v);if(/^[=+\-@\t\r]/.test(v)&&!/^[-+]?\d+([.,]\d+)?$/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
    // per Excel in italiano (v64): colonne separate da punto e virgola, segno iniziale (BOM) per le lettere accentate
    var csv='\uFEFF'+rows.map(function(r){return r.map(cella).join(';');}).join('\r\n');
    var b=new Blob([csv],{type:'text/csv;charset=utf-8;'});
    var a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download='gymboard-storico-'+today()+'.csv';a.click();
    ping('CSV scaricato');
  }catch(e){ping('Errore export CSV','err');}
}
// ══════════════════════════════════════════
// BACKUP CIFRATO: password scelta dall'utente, file salvato con la condivisione dell'iPhone (Salva in File › iCloud)
// ══════════════════════════════════════════
// Il file cifrato: {gymboard:'backup-cifrato',v:1,kdf:{nome,giri,sale},iv,dati}; dati = AES-GCM 256 del backup (JSON),
// chiave derivata dalla password con PBKDF2-SHA256. Sul telefono (in 'gymboard-backup', mai nei backup) si tiene solo la
// chiave derivata e il suo sale (ck, cs), non la password: cosi' "Salva" non la richiede ogni volta.
var BK_GIRI=310000,_bkPronto=null;
function _b64(u){var s='',i;u=new Uint8Array(u);for(i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}
function _unb64(t){var s=atob(String(t||'')),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}
function _bkCryptoOk(){return !!(window.crypto&&crypto.subtle&&window.TextEncoder);}
function _bkDeriva(pw,sale,giri){
  return crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits'])
    .then(function(k){return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:sale,iterations:giri},k,256);});
}
function _bkChiave(raw,uso){return crypto.subtle.importKey('raw',raw,'AES-GCM',false,[uso]);}
// Password nuova (backup e account): '' se va bene, altrimenti cosa non va. Chi trova il file puo' provare milioni di
// password: contano la lunghezza e che non sia una di quelle che si provano per prime. Le password gia' scelte restano valide.
var PW_MIN=10,PW_COMUNI=['password','passwd','qwerty','asdfgh','zxcvbn','qwertyuiop','qazwsx','iloveyou','tiamo','amoremio','ciaociao','juventus','napoli','milan','inter',
  'italia','palestra','gymboard','allenamento','benvenuto','welcome','admin','letmein','monkey','dragon','football','calcio','francesco','alessandro','andrea','abc','abcd'];
function _pwDebole(pw,nome){
  if(pw.length<PW_MIN)return 'Usa almeno '+PW_MIN+' caratteri';
  var p=pw.toLowerCase(),let_=p.replace(/[^a-z\u00e0-\u00ff]/g,''),facile='Password troppo facile da indovinare: usa tre o quattro parole a caso';
  if(/^\d+$/.test(p))return 'Non usare solo numeri: aggiungi delle parole';
  if(p.split('').filter(function(c,i,a){return a.indexOf(c)===i;}).length<5)return facile;   // aaaaaaaaaa, 1212121212ab
  var n=String(nome||'').toLowerCase();
  if(n.length>=3&&p.indexOf(n)>=0&&p.length-n.length<6)return 'Non usare il nome utente nella password';
  // tolti numeri e segni resta una parola comune (Password123!), anche ripetuta, o tasti in fila (qwertyuiop1)
  var com=PW_COMUNI.some(function(w){return let_===w||(let_.length>w.length&&let_.split(w).join('')==='');});
  var fila=['qwertyuiopasdfghjklzxcvbnm','abcdefghijklmnopqrstuvwxyz','1234567890','0987654321','1q2w3e4r5t6y7u8i9o0p'].some(function(f){return f.indexOf(p)>=0||(let_.length>=4&&f.indexOf(let_)>=0);});
  return com||fila?facile:'';
}
function _bkHaPw(){var b=_bkLeggi();return !!(b.ck&&b.cs);}
// testo del backup -> testo del file cifrato
function _bkCifra(testo){
  var b=_bkLeggi(),iv=crypto.getRandomValues(new Uint8Array(12));
  return _bkChiave(_unb64(b.ck),'encrypt')
    .then(function(k){return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(testo));})
    .then(function(c){return JSON.stringify({gymboard:'backup-cifrato',v:1,kdf:{nome:'PBKDF2-SHA256',giri:+b.cg||BK_GIRI,sale:b.cs},iv:_b64(iv),dati:_b64(c)});});
}
function _bkDecifra(f,raw){
  return _bkChiave(raw,'decrypt')
    .then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:_unb64(f.iv)},k,_unb64(f.dati));})
    .then(function(t){return JSON.parse(new TextDecoder().decode(t));});
}
function _bkNomeFile(){return 'gymboard-backup-'+today()+'.json';}
// Prepara il file in anticipo (Home con promemoria, sezione Backup): al tocco su "Salva" la condivisione si apre
// subito, ancora dentro al tocco (Safari la rifiuta se passa troppo tempo dal tocco).
var _bkPT=0;
function _bkPreparaPoi(){clearTimeout(_bkPT);_bkPT=setTimeout(function(){if(!_bkFileValido())_bkPrepara().catch(function(){});},600);}
function _bkPrepara(){
  var testo=JSON.stringify(R,null,2),cifra=_bkHaPw()&&_bkCryptoOk();
  var p=cifra?_bkCifra(testo):Promise.resolve(testo);
  var pr={testo:testo,cifra:cifra,ck:cifra?_bkLeggi().ck:'',file:null},imp=_bkImpronta(),impT=_bkImpronta(true);_bkPronto=pr;
  return p.then(function(t){pr.file=new File([t],_bkNomeFile(),{type:'application/json'});pr.file._imp=imp;pr.file._impT=impT;return pr;});
}
function _bkFileValido(){
  var p=_bkPronto;
  // stessa password (anche se cambiata da un'altra finestra), stesso giorno, stessi dati
  return p&&p.file&&p.cifra===(_bkHaPw()&&_bkCryptoOk())&&(!p.cifra||p.ck===_bkLeggi().ck)&&p.file.name===_bkNomeFile()&&p.testo===JSON.stringify(R,null,2)?p.file:null;
}
function _bkPuoCondividere(f){try{return !!(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}));}catch(e){return false;}}
// consegna: condivisione dell'iPhone (Salva in File) se c'e', altrimenti download (computer)
function _bkConsegna(f){
  if(_bkPuoCondividere(f)){
    navigator.share({files:[f]}).then(function(){ping('Backup salvato');_bkFatto(f);},function(e){
      if(e&&e.name==='NotAllowedError')_bkProntoChiedi(f);   // troppo tempo dal tocco: si chiede un tocco nuovo
      else if(!e||e.name!=='AbortError')_bkScarica(f);       // condivisione non riuscita: si scarica il file
    });
    return;
  }
  _bkScarica(f);
}
function _bkScarica(f){
  var a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},60000);
  ping('Backup scaricato');_bkFatto(f);
}
// avviso con scelte che, finito, riapre i fogli che erano aperti (es. Impostazioni)
function _bkChiedi(t,m,btns){
  var prima=[].slice.call(document.querySelectorAll('.mo.open')).map(function(x){return x.id;});
  askChoice(t,m,btns.map(function(b){return {label:b.label,kind:b.kind,fn:function(){
    prima.forEach(function(id){var el=document.getElementById(id);if(el)el.classList.add('open');});
    if(b.fn)b.fn();}};}));
}
function _bkProntoChiedi(f){
  _bkChiedi('Backup pronto','Tocca Salva, poi “Salva in File” e scegli una cartella di iCloud Drive.',
    [{label:'Salva',fn:function(){_bkConsegna(f);}},{label:'Annulla',kind:'cancel'}]);
}
// "Salva backup" (Impostazioni e riga della Home)
function exportData(){
  try{
    if(!_bkHaPw()&&!_bkLeggi().noPw&&_bkCryptoOk()){
      _bkChiedi('Proteggere il backup?','Con una password il file si apre solo con GymBoard e solo con quella password.',[
        {label:'Scegli una password',fn:function(){_bkPwApri('nuova',function(){_bkPrepara().then(function(p){_bkProntoChiedi(p.file);});});}},
        {label:'Salva senza password',fn:function(){var b=_bkLeggi();b.noPw=1;
          if(!_bkScrivi(b)){ping('Memoria piena: scelta non salvata','err');return;}exportData();}},
        {label:'Annulla',kind:'cancel'}]);
      return;
    }
    var f=_bkFileValido();
    if(f){_bkConsegna(f);return;}
    _bkPrepara().then(function(p){_bkConsegna(p.file);}).catch(function(){ping('Errore nel backup','err');});
  }catch(e){ping('Errore nel backup','err');}
}
// Password del backup: foglio con due campi (nuova) o uno (per aprire un file cifrato)
var _bkPwCb=null,_bkPwPrima=[];
function _bkPwApri(modo,cb){
  _bkPwPrima=[].slice.call(document.querySelectorAll('.mo.open')).map(function(m){return m.id;});
  document.querySelectorAll('.mo.open').forEach(function(m){m.classList.remove('open');});
  _bkPwCb=cb;
  var mo=document.getElementById('mo-bkpw');mo.dataset.modo=modo;
  var apri=modo==='apri';
  document.getElementById('bkpw-title').textContent=apri?'Backup protetto':(_bkHaPw()?'Cambia password':'Password');
  document.getElementById('bkpw-ok').textContent=apri?'Apri':'Salva';
  document.getElementById('bkpw-2-wrap').style.display=apri?'none':'';
  document.getElementById('bkpw-1-l').textContent=apri?'Password':'Nuova password';
  document.getElementById('bkpw-hint').textContent=apri?'Scrivi la password scelta quando hai salvato questo backup.':
    'Almeno '+PW_MIN+' caratteri. Servirà per ripristinare il backup su un altro telefono: se la dimentichi, il backup non si può aprire.';
  document.getElementById('bkpw-togli').style.display=!apri&&_bkHaPw()?'':'none';
  ['bkpw-1','bkpw-2'].forEach(function(id){var i=document.getElementById(id);i.value='';i.autocomplete=apri?'current-password':'new-password';});
  document.getElementById('bkpw-err').textContent='';
  openMo('mo-bkpw');
}
function _bkPwChiudi(){
  document.getElementById('mo-bkpw').classList.remove('open');
  var ae=document.activeElement;if(ae&&ae.blur)ae.blur();_kbCheck();
  _bkPwPrima.forEach(function(id){var el=document.getElementById(id);if(el&&id!=='mo-bkpw')el.classList.add('open');});
  _bkPwPrima=[];
}
function _bkPwErr(t){document.getElementById('bkpw-err').textContent=t;}
function _bkPwOk(){
  var mo=document.getElementById('mo-bkpw'),btn=document.getElementById('bkpw-ok');
  if(btn.disabled)return;
  var p1=document.getElementById('bkpw-1').value,p2=document.getElementById('bkpw-2').value,cb=_bkPwCb;
  if(mo.dataset.modo==='apri'){
    if(!p1){_bkPwErr('Scrivi la password');return;}
    btn.disabled=true;
    Promise.resolve(cb&&cb(p1)).then(function(ok){
      btn.disabled=false;
      if(ok===false){_bkPwErr('Password sbagliata');return;}
      _bkPwChiudi();
    },function(){btn.disabled=false;_bkPwErr('Password sbagliata');});
    return;
  }
  var debole=_pwDebole(p1);if(debole){_bkPwErr(debole);return;}
  if(p1!==p2){_bkPwErr('Le due password non coincidono');return;}
  btn.disabled=true;
  var sale=crypto.getRandomValues(new Uint8Array(16));
  _bkDeriva(p1,sale,BK_GIRI).then(function(raw){
    btn.disabled=false;
    // Annulla toccato mentre si preparava la chiave (circa un secondo): la password non si attiva
    if(!mo.classList.contains('open')||document.getElementById('bkpw-1').value!==p1)return;
    var b=_bkLeggi();b.ck=_b64(raw);b.cs=_b64(sale);b.cg=BK_GIRI;delete b.noPw;
    // memoria piena: la password NON e' salvata e lo si dice (il prossimo backup sarebbe senza protezione)
    if(!_bkScrivi(b)){_bkPwErr('Memoria del telefono piena: password non salvata');return;}
    _bkPronto=null;_bkPwChiudi();_bkPwUI();_bkPreparaPoi();
    ping('Password salvata');
    if(cb)cb();
  },function(){btn.disabled=false;_bkPwErr('Non è stato possibile salvare la password');});
}
function _bkPwTogli(){
  askChoice('Togliere la password?','I prossimi backup si potranno aprire senza password. Quelli già salvati restano protetti dalla password attuale.',[
    {label:'Togli la password',kind:'destructive',fn:function(){
      var b=_bkLeggi();delete b.ck;delete b.cs;delete b.cg;b.noPw=1;
      if(!_bkScrivi(b)){ping('Memoria piena: password non tolta','err');openMo('mo-bkpw');return;}
      _bkPronto=null;
      _bkPwPrima=_bkPwPrima.filter(function(id){return id!=='mo-bkpw';});
      _bkPwPrima.forEach(function(id){var el=document.getElementById(id);if(el)el.classList.add('open');});_bkPwPrima=[];
      _bkPwUI();_bkPreparaPoi();ping('Password tolta');}},
    {label:'Annulla',kind:'cancel',fn:function(){openMo('mo-bkpw');}}]);
}
function _bkPwUI(){var v=document.getElementById('set-bk-pw-v');if(v)v.textContent=_bkHaPw()?'Attiva':'Nessuna';}
// ══ CANCELLA TUTTI I DATI (Impostazioni › Backup): GymBoard torna come alla prima apertura ══
// Avviso con tre scelte: "Salva prima un backup" (per poter rimettere tutto com'era), "Cancella tutti i dati" (si puo'
// toccare solo dopo AZ_ATTESA secondi, per non cancellare per sbaglio) e "Annulla".
// Si cancellano: dati (scheda, storico, pesate, impostazioni), allenamento in corso, copia dei dati illeggibili, tema,
// stato del backup e promemoria sul server. Restano: l'iscrizione alle notifiche di questo telefono (vale per il
// telefono, non per i dati) e la chiave della password del backup, cosi' i backup protetti gia' salvati si
// ripristinano anche senza ricordare la password.
var AZ_ATTESA=5,_azT=0;
function azzeraChiedi(){
  _bkPreparaPoi();   // file del backup pronto: "Salva prima un backup" apre subito la condivisione
  _bkImp=_bkImpronta();   // impronta di adesso (quella in memoria si aggiorna poco dopo ogni salvataggio)
  // l'ultimo backup contiene tutto solo se i dati (impostazioni comprese) sono identici a quelli del file consegnato
  var st=_bkStato(),bk=_bkLeggi(),coperto=st.ultimo&&bk.impT&&bk.impT===_bkImpronta(true);
  var ha=S.sessioni.length>0||(S.peso||[]).length>0||(S.programmi||[]).some(function(p){return (p.scheda||[]).length>0;});
  var msg='Scheda, allenamenti, pesate e impostazioni verranno cancellati da questo telefono. '+
    (coperto?'Il tuo ultimo backup ('+_bkData(st.ultimo)+') contiene tutti i dati: ripristinandolo torna tutto com\u2019era.':
      ha?'Prima salva un backup: ripristinandolo torna tutto com\u2019era.':'')+
    (_sess||_bozzaSalvata()?' L\u2019allenamento in corso non \u00e8 nel backup e verr\u00e0 perso: finiscilo prima.':'')+
    (_syAttivo()?' Questo dispositivo esce dall\u2019account: i dati nel cloud restano e tornano accedendo di nuovo.':'');
  askChoice('Cancellare tutti i dati?',msg.trim(),[
    {label:'Salva prima un backup',kind:'',fn:function(){openMo('mo-settings');exportData();}},
    {label:'Cancella tutti i dati',kind:'destructive',fn:_azzera},
    {label:'Annulla',kind:'cancel',fn:function(){openMo('mo-settings');}}]);
  // il pulsante rosso si attiva dopo qualche secondo (conto alla rovescia scritto accanto)
  var b=[].slice.call(document.querySelectorAll('#choice-acts button')).filter(function(x){return x.className==='destructive';})[0];
  if(!b)return;
  var t=AZ_ATTESA;clearInterval(_azT);
  var conta=function(){
    if(!b.isConnected){clearInterval(_azT);return;}
    if(t>0){b.disabled=true;b.textContent='Cancella tutti i dati ('+t+')';t--;}
    else{b.disabled=false;b.textContent='Cancella tutti i dati';clearInterval(_azT);}
  };
  conta();_azT=setInterval(conta,1000);
}
var _azzerato=false;   // dati cancellati, in attesa di ricaricare: niente piu' salvataggi
function _azzera(){
  clearInterval(_azT);
  try{
    // allenamento in corso: timer fermi, avviso di fine recupero annullato
    if(_sess){try{_ntfyCancel();}catch(e){}clearAutoSave();_sess=null;}
    // promemoria del backup gia' programmato sul server: si annulla
    var sub=_pushSub(),b=_bkLeggi();
    if(sub&&+b.push)fetch(PUSH_SERVER+'/cancel',{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body:JSON.stringify({sub:sub,slot:'backup'})}).catch(function(){});
    // account: si esce da questo dispositivo (i dati nel cloud restano: accedendo di nuovo tornano)
    [KEY,KEY+'-guasto','gymboard-active','gymboard-theme','gymboard-sync','gymboard-sync-base',PROF_KEY].forEach(function(k){localStorage.removeItem(k);});
    try{_avvisoTesto(0,'');_avvisoTesto(0,'',true);_primaVia();}catch(e){}   // testi delle ultime notifiche, dati di prima di un ripristino
    var tieni={};['ck','cs','cg'].forEach(function(k){if(b[k]!=null)tieni[k]=b[k];});
    if(tieni.ck)_bkScrivi(tieni);else localStorage.removeItem(BK_KEY);
    _azzerato=true;
  }catch(e){ping('Non \u00e8 stato possibile cancellare i dati','err');_azzerato=false;return;}
  // come alla prima apertura: si ricarica GymBoard (benvenuto, nessun dato)
  setTimeout(function(){location.reload();},400);
}
// ══ RIPRISTINA (file normale o cifrato) ══
function importData(file){
  if(!file)return;
  var reader=new FileReader();
  reader.onload=function(e){
    var data;
    try{data=JSON.parse(e.target.result);}catch(err){ping('Questo file non è un backup di GymBoard','err');return;}
    if(data&&data.gymboard==='backup-cifrato')_bkApriCifrato(data);else _bkRipristina(data);
  };
  reader.onerror=function(){ping('Impossibile leggere il file','err');};
  reader.readAsText(file);
}
function _bkApriCifrato(f){
  if(!_bkCryptoOk()||!f.kdf||!f.iv||!f.dati){ping('Questo backup non si può aprire qui','err');return;}
  var sale;
  try{sale=_unb64(f.kdf.sale);_unb64(f.iv);_unb64(f.dati);}catch(e){ping('Questo backup \u00e8 danneggiato: i dati restano com\u2019erano','err');return;}
  // protezione minima 100.000 giri (GymBoard ne usa 310.000): un file con meno non e' di GymBoard e la sua chiave debole
  // finirebbe nei backup successivi
  var giri=Math.round(+f.kdf.giri||BK_GIRI),b=_bkLeggi();
  if(!(giri>=1e5&&giri<=5e6)){ping('Questo backup \u00e8 danneggiato: i dati restano com\u2019erano','err');return;}
  var conPw=function(pw){
    var chiave=null;
    return _bkDeriva(pw,sale,giri).then(function(raw){chiave={ck:_b64(raw),cs:f.kdf.sale,cg:giri};return _bkDecifra(f,raw);})
      .then(function(d){setTimeout(function(){_bkRipristina(d,chiave);},300);return true;},function(){return false;});
  };
  // stesso telefono e stessa password: si apre senza chiederla. Stesso sale (nuovo a ogni password scelta) = la chiave
  // e' proprio quella del file: se non si apre, il file e' rovinato (chiedere la password direbbe "Password sbagliata")
  if(b.ck&&b.cs===f.kdf.sale&&(+b.cg||BK_GIRI)===giri){
    _bkDecifra(f,_unb64(b.ck)).then(_bkRipristina,function(){ping('Questo backup è danneggiato: i dati restano com’erano','err');});
    return;
  }
  _bkPwApri('apri',conPw);
}
// Backup letto dal file -> dati puliti, tutti insieme (un file danneggiato non lascia i dati a meta': errore e nulla cambia)
// scartati = pezzi rovinati lasciati fuori (elenchi non validi, voci non leggibili, date impossibili): si dice prima di ripristinare
function _bkDataOk(d){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;
  var t=new Date(d+'T12:00:00');return !isNaN(t)&&ymd(t)===d;   // es. 2026-02-31 non esiste
}
// Codici e numeri del file: finiscono nella pagina e un file preparato da altri potrebbe metterci del codice (v64). I
// codici tengono solo lettere, numeri e . _ : | - (stessa sostituzione ovunque: i collegamenti restano giusti), i numeri
// delle impostazioni diventano numeri. Vale per tutto il file, profili compresi.
var BK_COD=['id','schedaId','programmaId','programmaAttivoId','esercizioId','supersetGroup'];
var BK_NUM=['streakMinDays','restTimer','altezza','pesoObiettivo','timerVolume','backupGiorno','seriePasso','pesoPeriodo'];
function _bkCodici(o,liv){
  var cod=function(x){return typeof x==='string'?x.replace(/[^\w.:|-]/g,'_'):typeof x==='number'?x:undefined;};
  if(!o||typeof o!=='object'||(liv||0)>12)return o;
  if(Array.isArray(o)){o.forEach(function(x){_bkCodici(x,(liv||0)+1);});return o;}
  Object.keys(o).forEach(function(k){
    var v=o[k];
    if(BK_COD.indexOf(k)>=0){if(v==null||v==='')return;v=cod(v);if(v===undefined)delete o[k];else o[k]=v;return;}
    if(k==='fonti'&&Array.isArray(v)){o[k]=v.map(cod).filter(function(x){return x!==undefined;});return;}
    if((k==='pr'||k==='giorniChiusi')&&v&&typeof v==='object'&&!Array.isArray(v)){
      var n={};Object.keys(v).forEach(function(c){var x=cod(c);if(x!=='__proto__')n[x]=v[c];});o[k]=n;return;}
    if(k==='settings'&&v&&typeof v==='object')BK_NUM.forEach(function(s){
      if(v[s]==null)return;if(typeof v[s]==='object'||!isFinite(+v[s]))delete v[s];else v[s]=+v[s];});
    _bkCodici(v,(liv||0)+1);
  });
  return o;
}
function _bkPulisci(data){
  var sc=0;
  var obj=function(x){return !!x&&typeof x==='object'&&!Array.isArray(x);};
  var arr=function(x){if(x!=null&&!Array.isArray(x))sc++;return Array.isArray(x)?x:[];};
  var tieni=function(a,f){var r=a.filter(f);sc+=a.length-r.length;return r;};
  var giorni=function(sch){return tieni(arr(sch),obj).map(function(g){g.esercizi=tieni(arr(g.esercizi),obj);if(!g.id)g.id=uid();return g;});};
  var progs=Array.isArray(data.programmi)&&data.programmi.length?data.programmi.filter(obj):[{id:'p1',nome:'Programma 1',scheda:data.scheda}];
  if(!progs.length)throw new Error('nessun programma');
  progs.forEach(function(p){if(!p.id)p.id=uid();if(!p.nome)p.nome='Programma';p.scheda=giorni(p.scheda);});
  var attivo=progs.some(function(p){return p.id===data.programmaAttivoId;})?data.programmaAttivoId:progs[0].id;
  var sess=tieni(arr(data.sessioni),function(x){return obj(x)&&_bkDataOk(String(x.data||''));}).map(function(x){
    x.esercizi=tieni(arr(x.esercizi),obj);x.esercizi.forEach(function(e){if(isStretch(e))e.voci=tieni(arr(e.voci),obj);if(!isCardio(e))e.serie=tieni(arr(e.serie),obj);});
    return x.id?x:Object.assign({},x,{id:uid()});
  });
  return {programmi:progs,programmaAttivoId:attivo,sessioni:sess,scartati:sc};
}
// ── Dati di prima dell'ultimo ripristino (v65) ──
// Un ripristino si puo' annullare: subito, dalla barra "Annulla", o entro PRIMA_GIORNI da Impostazioni › Backup. La copia sta
// nella cache del telefono ('gb-prima'), non nella memoria dei dati (piccola): due archivi insieme la riempirebbero.
// Una copia sola, dell'ultimo ripristino; via con Annulla e con Cancella tutti i dati. p = {quando, dati, u, base, ver}:
// base e ver = stato della sincronizzazione di prima (vuoti senza account)
var PRIMA_GIORNI=30;
function _primaCache(f){return (window.caches?f():Promise.resolve(null)).catch(function(){return null;});}
function _primaVia(){return _primaCache(function(){return caches.delete('gb-prima');});}
function _primaLeggi(){
  // (has prima di open: aprirla la creerebbe vuota a chi non ha mai ripristinato)
  return _primaCache(function(){return caches.has('gb-prima').then(function(c){return c?caches.open('gb-prima'):null;})
    .then(function(c){return c?c.match('./prima'):null;}).then(function(r){return r?r.json():null;});}).then(function(p){
    if(p&&!(Date.now()-p.quando<PRIMA_GIORNI*864e5)){_primaVia();return null;}
    return p;
  });
}
// riga "Annulla l'ultimo ripristino" in Impostazioni › Backup, solo se c'e' la copia
function _primaUI(){
  var b=document.getElementById('set-bk-prima');if(!b)return Promise.resolve();
  return _primaLeggi().then(function(p){b.hidden=!p;});
}
function _primaChiedi(){
  _primaLeggi().then(function(p){
    if(!p)return _primaUI();
    if(_sess||_bozzaSalvata())return _bkChiedi('Allenamento non finito','Prima di annullare il ripristino, finisci o elimina l\u2019allenamento in corso.',[{label:'OK',kind:''}]);
    var n=_profTutti().reduce(function(a,x){return a+(x.dati.sessioni||[]).filter(function(s){return +s.ora>p.quando;}).length;},0);
    confirmDel('Annullare il ripristino?','Scheda, storico, pesate e impostazioni tornano com\u2019erano prima del ripristino del '+_bkData(p.quando)+'. Quello che hai fatto dopo andr\u00e0 perso'+
      (n?', anche '+(n===1?'un allenamento salvato':n+' allenamenti salvati'):'')+'.',function(){if(_primaTorna(p)){closeMo();ping('Ripristino annullato');}},'Conferma');
  });
}
function _primaTorna(p){
  if(_sess||_bozzaSalvata()){ping('Prima finisci l\u2019allenamento in corso','err');return false;}
  var ora=JSON.stringify(R);
  _profRadice(JSON.parse(p.dati));
  if(!save()){_profRadice(JSON.parse(ora));renderAll();return false;}
  // account: se il ripristino non era ancora arrivato online, la sincronizzazione riparte da dov'era; se era arrivato, la
  // prossima lo toglie anche da li' (la base e' quella con i dati ripristinati)
  var st=_syLeggi();
  if(st.u&&st.u===p.u&&st.modo==='ripristino'&&p.base){
    try{localStorage.setItem(SY_BASE,p.base);st.ver=p.ver;delete st.modo;_syScrivi(st);}catch(e){}
  }
  _bkRidisegna();
  var fb=document.getElementById('import-feedback');if(fb)fb.style.display='none';
  _primaVia().then(_primaUI);
  return true;
}
// dati sostituiti tutti insieme (ripristino o suo annullamento): si rileggono e tutto si ridisegna
function _bkRidisegna(){
  try{
    load();migrateEsDb();
    _lastPreset=S.settings.restTimer||90;_restSec=_lastPreset;_restTotal=_lastPreset;
    renderAll();
  }catch(e){console.error('dopo il ripristino:',e);}
}
// chiave = {ck,cs,cg} del backup protetto appena aperto con la password (vedi _bkApriCifrato), altrimenti nulla
function _bkRipristina(data,chiave){
    var _v=data&&typeof data==='object'&&(Array.isArray(data.scheda)||Array.isArray(data.programmi));
    if(!_v){ping('Questo file non \u00e8 un backup di GymBoard','err');return;}
    // allenamento in corso: prima si finisce (o si elimina), altrimenti finirebbe in dati diversi da quelli in cui e' iniziato
    // (anche se interrotto e non ancora ripreso, v64: riprendendolo dopo, finirebbe nella scheda sbagliata)
    if(!_sess&&_bozzaSalvata()){_bkChiedi('Allenamento non finito','C\u2019\u00e8 un allenamento interrotto: prima di ripristinare un backup, riprendilo e salvalo oppure eliminalo.',[
      {label:'Vai all\u2019allenamento',kind:'',fn:function(){if(document.getElementById('mo-settings').classList.contains('open'))closeMo();_checkRecovery();}},
      {label:'Annulla',kind:'cancel'}]);return;}
    data=_bkCodici(JSON.parse(JSON.stringify(data)));
    if(_sess){askChoice('Allenamento in corso','Prima di ripristinare un backup, finisci o elimina l\u2019allenamento in corso.',[{label:'OK',kind:'',fn:null}]);return;}
    // il file si controlla e si pulisce prima di chiedere: i numeri detti sono quelli che verranno ripristinati
    var pul;
    try{pul=_bkPulisci(JSON.parse(JSON.stringify(data)));}
    catch(e){console.error('backup:',e);ping('Questo backup \u00e8 danneggiato: i dati restano com\u2019erano','err');return;}
    var _pesiOk=function(x){return x&&_bkDataOk(String(x.data||''))&&+x.kg>0;};
    // altri profili nel file (v57): ognuno pulito allo stesso modo; uno rovinato si tralascia (e lo si dice)
    var _obj=function(x){return !!x&&typeof x==='object'&&!Array.isArray(x);},profPul=null,profVia=0;
    if(Array.isArray(data.profili)){profPul=[];var _visti={};data.profili.forEach(function(p){
      if(!_obj(p)||typeof p.id!=='string'||!p.id||p.id===PROF_PRINC||_visti[p.id]||!_obj(p.dati)){profVia++;return;}
      try{
        var d=JSON.parse(JSON.stringify(p.dati)),q=_bkPulisci(JSON.parse(JSON.stringify(d)));
        d.programmi=q.programmi;d.programmaAttivoId=q.programmaAttivoId;d.sessioni=q.sessioni;delete d.scheda;
        d.peso=Array.isArray(d.peso)?d.peso.filter(_pesiOk):[];
        if(!_obj(d.settings))d.settings={};
        PROF_LOCALI.forEach(function(k){delete d.settings[k];});
        if(!_obj(d.pr))d.pr=_prTutti(d);
        ['esDb','presaDb'].forEach(function(k){if(!Array.isArray(d[k]))d[k]=[];});
        _visti[p.id]=1;profPul.push({id:p.id,dati:d});
      }catch(e){profVia++;}
    });}
    var nSess=pul.sessioni.length,nGiorni=pul.programmi.reduce(function(a,p){return a+p.scheda.length;},0);
    (profPul||[]).forEach(function(p){nSess+=p.dati.sessioni.length;nGiorni+=p.dati.programmi.reduce(function(a,x){return a+x.scheda.length;},0);});
    var conta=nGiorni+(nGiorni===1?' giorno e ':' giorni e ')+nSess+(nSess===1?' allenamento':' allenamenti')+
      (profPul&&profPul.length?' in '+(profPul.length+1)+' profili':'');
    // si sostituisce solo cio' che il file contiene (un backup completo contiene tutto)
    var _has=function(k){return Object.prototype.hasOwnProperty.call(data,k);};
    var _keep=[];
    // pesate e impostazioni rovinate: si tralasciano, e lo si dice (le impostazioni allora restano quelle di adesso)
    var _pesiVia=!_has('peso')||data.peso==null?0:Array.isArray(data.peso)?data.peso.filter(function(x){return !_pesiOk(x);}).length:1;
    var _setOk=!!data.settings&&typeof data.settings==='object'&&!Array.isArray(data.settings);
    var _setVia=_has('settings')&&data.settings!=null&&!_setOk;
    // una parte illeggibile (es. le pesate non sono un elenco) non cancella quella di adesso: resta com'e'
    var _pesiLeggo=_has('peso')&&Array.isArray(data.peso);
    if(!_pesiLeggo)_keep.push('le pesate');
    if(!_setOk)_keep.push('le impostazioni');
    confirmDel(
      'Ripristinare il backup?',
      'Contiene '+conta+', che sostituiscono scheda e storico attuali.'+
        (pul.scartati||_pesiVia||_setVia||profVia?' Alcune parti del file sono rovinate e verranno tralasciate.':'')+
        (_keep.length?' Restano come sono '+_keep.join(' e ')+'.':' Anche pesate e impostazioni verranno sostituite.')+
        (profPul?(R.profili.length?' Anche gli altri profili verranno sostituiti.':''):(R.profili.length?' Gli altri profili restano come sono.':'')),
      function(){
        // si ripristina tutto (tutti i profili): si lavora sul principale, poi si torna al profilo in uso se c'e' ancora
        var prima=JSON.stringify(R),_sy=_syLeggi(),_base='';
        try{_base=_sy.u&&localStorage.getItem(SY_BASE)||'';}catch(e){}
        // vuoto = appena installata (niente da rimettere): il ripristino non si offre di annullarlo
        var _vuoto=_profTutti().every(function(p){var d=p.dati;return !(d.sessioni||[]).length&&!(d.peso||[]).length&&!(d.programmi||[]).some(function(x){return (x.scheda||[]).length;});});
        S=R;S.scheda=getScheda();
        S.programmi=pul.programmi;S.programmaAttivoId=pul.programmaAttivoId;S.scheda=getScheda();
        S.sessioni=pul.sessioni;
        if(_setOk)S.settings=data.settings;
        if(S.settings)delete S.settings.benvenuto;   // ripristinato dal benvenuto: e' gia' fatto
        // record illeggibili nel file: si ricalcolano dagli allenamenti ripristinati
        if(data.pr&&typeof data.pr==='object'&&!Array.isArray(data.pr))S.pr=data.pr;
        else if(_has('pr')){S.pr={};var _ids={};S.sessioni.forEach(function(x){(x.esercizi||[]).forEach(function(e){if(e&&e.esercizioId)_ids[e.esercizioId]=1;});});_prRicalcola(_ids);}
        if(_pesiLeggo)S.peso=data.peso.filter(_pesiOk);
        if(Array.isArray(data.esDb))S.esDb=data.esDb;
        if(Array.isArray(data.presaDb))S.presaDb=data.presaDb;
        if(Array.isArray(data.esDbHidden))S.esDbHidden=data.esDbHidden;
        if(profPul)R.profili=profPul;
        if(!save()){
          // memoria piena: tutto resta com'era (anche in memoria) e lo si dice chiaramente
          _profRadice(JSON.parse(prima));renderAll();
          askChoice('Backup non ripristinato','La memoria del telefono \u00e8 piena: i dati restano com\u2019erano.',[{label:'OK',kind:'',fn:null}]);
          return;
        }
        _bkRidisegna();
        if(!_keep.length)_bkImportato();   // backup completo: questi dati sono gia' salvati nel file
        _syDopoRipristino();   // account: nel cloud non si cancella nulla, vincono i dati ripristinati
        // backup protetto aperto con la password su un telefono senza password: la si tiene per i prossimi backup
        // (solo la chiave, mai la password; non se su questo telefono si e' scelto di salvare senza password)
        if(chiave){var bk=_bkLeggi();if(!(bk.ck&&bk.cs)&&!bk.noPw){bk.ck=chiave.ck;bk.cs=chiave.cs;bk.cg=chiave.cg;if(_bkScrivi(bk)){_bkPronto=null;_bkPwUI();}}}
        closeMo();
        var fb=document.getElementById('import-feedback');
        if(fb){fb.textContent='Ripristinati '+conta;fb.style.display='block';}
        if(_vuoto)ping('Backup ripristinato');
        else{
          var p={quando:Date.now(),dati:prima,u:_sy.u||'',base:_base,ver:_sy.ver};
          _primaCache(function(){return caches.open('gb-prima').then(function(c){return c.put('./prima',new Response(JSON.stringify(p)));});}).then(_primaUI);
          showUndo('Backup ripristinato',function(){return _primaTorna(p);});
        }
        if(document.body.classList.contains('bv-on'))_bvChiudi();
      },'Ripristina'
    );
}
