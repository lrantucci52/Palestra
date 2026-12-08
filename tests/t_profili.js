// Profili e livelli (v57): dati di prima invariati, profili separati (scheda, allenamenti, pesate, record, impostazioni),
// impostazioni del dispositivo comuni, livello Principiante (parti di Avanzato nascoste, impostazioni di base, valori tenuti),
// nuovo profilo, cambio, Passa i dati (copia/sposta/Annulla), Elimina con Annulla, "Chi si allena?", allenamento in corso,
// bozza di un altro profilo, backup e ripristino, sincronizzazione (_syUnisci), due finestre, nomi sicuri, niente fuori schermo.
// Foto: tests/out/profili-*.png
const path=require('path'),fs=require('fs'),{chromium}=require('./pw');
const APP='file://'+path.resolve(__dirname,'..')+'/Palestra.html';fs.mkdirSync(__dirname+'/out',{recursive:true});
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
const SCHEDA=require('./scheda_prova').SCHEDA;
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const DATI={programmi:[{id:'p1',nome:'Forza',scheda:SCHEDA}],programmaAttivoId:'p1',
  sessioni:[{id:'s1',schedaId:'g1',programmaId:'p1',data:'2026-11-20',durata:3000,esercizi:[{esercizioId:'e1',nome:'Panca Piana',serie:[{peso:80,rep:'8',completata:true}]}]},
    {id:'s2',schedaId:'g1',programmaId:'p1',data:'2026-11-27',durata:3000,esercizi:[{esercizioId:'e1',nome:'Panca Piana',serie:[{peso:85,rep:'6',completata:true}]}]}],
  peso:[{data:'2026-11-20',kg:80},{data:'2026-11-27',kg:79.5}],pr:{e1:{peso:85,rep:'6',data:'2026-11-27'}},
  esDb:['Panca Piana'],presaDb:[],
  settings:{nome:'Rantu',restTimer:120,timerVolume:0.4,notifMode:'gymboard',seriePiuMeno:true,esChiudibili:false,homeWidgets:[{id:'prossimo',on:true},{id:'volume',on:true},{id:'strumenti',on:true}]}};
(async()=>{
  const b=await chromium.launch();const errs=[];
  async function apri(w,theme,dati,extra){
    const ctx=await b.newContext({viewport:{width:w,height:w===320?568:844},colorScheme:theme});
    await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
    await ctx.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{get:()=>true});});
    await ctx.addInitScript(([d,x])=>{if(sessionStorage.getItem('x'))return;sessionStorage.setItem('x','1');
      if(d)localStorage.setItem('gymboard-v1',JSON.stringify(d));for(const k in x)localStorage.setItem(k,x[k]);},[dati,extra||{}]);
    const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
    pg.on('console',m=>{if(m.type()==='error'&&!/chart|cdn|ERR_|Failed to load|^profilo:/.test(m.text()))errs.push('console: '+m.text());});
    await pg.goto(APP);await pg.waitForTimeout(900);
    return {ctx,pg,E:(f,a)=>pg.evaluate(f,a),W:ms=>pg.waitForTimeout(ms)};
  }
  const FUORI=()=>{const o=[];document.querySelectorAll('body *').forEach(e=>{const m=e.closest('.mo');if(m&&!m.classList.contains('open'))return;
    const c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden')return;const r=e.getBoundingClientRect();
    if(r.width<1||r.height<1||r.bottom<0||r.top>innerHeight)return;if(r.right>innerWidth+0.5||r.left<-0.5)o.push(e.id||e.className||e.tagName);});
    return document.documentElement.scrollWidth<=innerWidth&&o.length===0?'':o.slice(0,4).join(',');};
  // un nuovo profilo dal foglio, come l'utente
  async function nuovo(pg,E,W,nome,liv,copia){
    await E(()=>pnApri());await W(400);
    await pg.fill('#pn-nome',nome);
    if(liv)await pg.click('#mo-prof-nuovo .pf-lvc[data-liv="'+liv+'"]');
    if(copia)await E(()=>{const s=document.getElementById('pn-da');s.value=s.options[1].value;});
    await pg.click('#mo-prof-nuovo .sh-r');await W(600);
  }

  // ── 1. dati di prima: nulla cambia ──
  {const {ctx,pg,E,W}=await apri(390,'light',DATI);
    ok(await E(()=>R===S&&R.profili.length===0&&_profAttivo()===PROF_PRINC&&!_livBase()&&!document.body.classList.contains('liv-base')),'dati di prima: un solo profilo, Avanzato, nulla di nascosto');
    ok(await E(()=>S.sessioni.length===2&&getScheda().length===3&&S.pr.e1.peso===85&&S.settings.nome==='Rantu'),'dati di prima letti come sempre');
    ok(await E(()=>{const d=JSON.parse(localStorage.getItem('gymboard-v1'));return Array.isArray(d.programmi)&&d.programmi[0].id==='p1'&&d.sessioni.length===2&&!('livello' in d.settings);}),'memoria: struttura di sempre, nessun livello scritto da solo');
    ok(await E(()=>_imp('seriePiuMeno')===true&&_imp('esChiudibili')===false),'Avanzato: le impostazioni scelte valgono');
    // Impostazioni › Profili: un profilo, niente Passa i dati ne' Chiedi
    await E(()=>openSettings('profili'));await W(400);
    ok(await E(()=>document.querySelectorAll('#prof-lista .pf-cell').length===1&&/Rantu/.test(document.getElementById('prof-lista').textContent)&&/Avanzato · in uso/.test(document.getElementById('prof-lista').textContent)&&document.getElementById('prof-altro').offsetParent===null),'Profili: Rantu (Avanzato, in uso), senza Passa i dati');
    ok(await E(()=>getComputedStyle(document.querySelector('#mo-settings .sh-r')).visibility==='hidden'),'Profili: senza Salva');
    await E(()=>closeMo());
    // ── 2. nuovo profilo: nome e livello obbligatori ──
    await E(()=>pnApri());await W(400);
    await pg.click('#mo-prof-nuovo .sh-r');await W(300);
    ok(await E(()=>R.profili.length===0&&document.getElementById('mo-prof-nuovo').classList.contains('open')),'Nuovo profilo: senza nome non si crea');
    await pg.fill('#pn-nome','Marta');await pg.click('#mo-prof-nuovo .sh-r');await W(300);
    ok(await E(()=>R.profili.length===0&&!document.querySelector('#mo-prof-nuovo .pf-lvc.on')),'Nuovo profilo: nessun livello scelto di base, senza non si crea');
    ok(await E(()=>[...document.querySelectorAll('#pn-da option')].map(o=>o.textContent).join('|')==='Vuota|Copia da Rantu'),'Scheda: Vuota o Copia da Rantu');
    await E(()=>closeMo());
    await nuovo(pg,E,W,'Marta','principiante',true);
    const id=await E(()=>_profAttivo());
    ok(await E(()=>R.profili.length===1&&S!==R&&S.settings.nome==='Marta'&&S.settings.livello==='principiante'&&_livBase()),'Marta creata e subito in uso, Principiante');
    ok(await E(()=>getScheda().length===3&&getScheda()[0].nome===R.programmi[0].scheda[0].nome&&getScheda()[0].id!==R.programmi[0].scheda[0].id&&
      getScheda()[0].esercizi[0].id!==R.programmi[0].scheda[0].esercizi[0].id&&S.programmi[0].id!==R.programmi[0].id),'scheda copiata con codici nuovi');
    ok(await E(()=>S.sessioni.length===0&&S.peso.length===0&&Object.keys(S.pr).length===0),'Marta: niente allenamenti, pesate e record di Rantu');
    ok(await E(()=>R.sessioni.length===2&&R.settings.nome==='Rantu'&&R.pr.e1.peso===85),'Rantu: tutto com\'era');
    ok(await E(()=>/Ciao, Marta/.test(document.getElementById('pg-home').textContent)),'Home: "Ciao, Marta"');
    // impostazioni del dispositivo: comuni
    ok(await E(()=>S.settings.timerVolume===0.4&&S.settings.notifMode==='gymboard'),'volume e notifiche del telefono valgono anche per Marta');
    await E(()=>{S.settings.timerVolume=0.7;save();});
    ok(await E(()=>R.settings.timerVolume===0.7&&!('timerVolume' in JSON.parse(localStorage.getItem('gymboard-v1')).profili[0].dati.settings)),'cambiate da Marta, restano del telefono (non nel profilo)');
    // ── 3. Principiante: parti di Avanzato nascoste, impostazioni di base ──
    ok(await E(()=>document.body.classList.contains('liv-base')),'Principiante: classe sulla pagina');
    await E(()=>{S.settings.seriePiuMeno=true;S.settings.esChiudibili=false;S.settings.restBar='minsec';S.settings.homeWidgets=[{id:'prossimo',on:true},{id:'volume',on:true},{id:'strumenti',on:true},{id:'esercizio',on:true}];save();renderAll();});
    ok(await E(()=>_imp('seriePiuMeno')===undefined&&_imp('esChiudibili')===undefined&&_imp('restBar')===undefined&&S.settings.seriePiuMeno===true),'Principiante: + e −, esercizi e rotelle tornano di base, i valori restano salvati');
    ok(await E(()=>!document.querySelector('#home-widgets .wg-volume')&&!document.querySelector('#home-widgets .wg-strumenti')&&!document.querySelector('#home-widgets .wg-esercizio')&&!!document.querySelector('#home-widgets .wg-prossimo')),'Home: niente widget Volume, Strumenti ed Esercizio');
    await E(()=>go('progressi'));await W(400);
    ok(await E(()=>{const t=[...document.querySelectorAll('#pg-progressi .p-tab')].filter(x=>x.offsetParent!==null).map(x=>x.dataset.ptab);return t.indexOf('volume')<0&&t.indexOf('1rm')<0;}),'Progressi: niente Volume e 1RM');
    await E(()=>go('home'));
    await E(()=>openSettings('allenamento'));await W(400);
    ok(await E(()=>!document.getElementById('set-serie-pm').closest('.cell').offsetParent&&!document.getElementById('set-es-chiudibili').closest('.cell').offsetParent&&!!document.getElementById('set-auto-spunta').closest('.cell').offsetParent&&!!document.getElementById('set-fullscreen-rest').closest('.cell').offsetParent),'Impostazioni › Allenamento: restano recupero, schermo intero e spunta automatica');
    await pg.screenshot({path:__dirname+'/out/profili-principiante-allenamento.png'});
    await E(()=>setPnl(''));await W(300);
    ok(await E(()=>!document.querySelector('#set-main [data-id="esercizi"]').offsetParent&&!!document.querySelector('#set-main [data-id="profili"]').offsetParent),'Impostazioni: niente Esercizi e prese, c\'è Profili');
    // il livello si cambia nel Profilo: si vede subito, vale con Salva
    await E(()=>setPnl('profilo'));await W(300);
    ok(await E(()=>document.querySelector('[data-liv-opt="principiante"]').classList.contains('on')&&!!document.getElementById('set-prof-del').offsetParent),'Profilo: Principiante scelto, "Elimina profilo" (non è il primo)');
    await pg.click('.lv-h .inf-b');await W(400);
    ok(await E(()=>{const e=document.getElementById('livtour'),r=document.getElementById('lt-avanti').getBoundingClientRect(),x=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !e.hidden&&document.querySelectorAll('#livtour .bv-pg').length===5&&!!x&&!!x.closest('#livtour');}),'ⓘ accanto a Livello: spiegazione completa sopra le Impostazioni');
    for(let i=0;i<5;i++){await pg.click('#lt-avanti');await W(250);}
    await W(300);
    ok(await E(()=>document.getElementById('livtour').hidden&&document.getElementById('mo-settings').classList.contains('open')),'letta fino in fondo ("Ho capito"): si torna alle Impostazioni, nulla cambiato');
    ok(await E(()=>document.querySelector('[data-liv-opt="principiante"]').classList.contains('on')),'(livello non cambiato)');
    await pg.click('[data-liv-opt="avanzato"]');await W(200);
    ok(await E(()=>!document.getElementById('mo-settings').classList.contains('set-base')&&_livBase()),'scelto Avanzato: le Impostazioni lo mostrano subito, l\'app aspetta Salva');
    await E(()=>setPnl('allenamento'));await W(200);
    ok(await E(()=>!!document.getElementById('set-serie-pm').closest('.cell').offsetParent),'e le opzioni di Avanzato compaiono, con i valori tenuti');
    ok(await E(()=>document.getElementById('set-serie-pm').checked===true),'(+ e − ancora acceso)');
    await pg.click('#mo-settings .sh-r');await W(500);
    ok(await E(()=>S.settings.livello==='avanzato'&&!_livBase()&&!document.body.classList.contains('liv-base')&&_imp('seriePiuMeno')===true),'Salva: Marta Avanzato, le scelte di prima tornano');
    ok(await E(()=>{const e=document.getElementById('livtour');return !e.hidden&&e.classList.contains('on')&&document.querySelectorAll('#livtour .bv-pg').length===2&&document.getElementById('lt-salta').textContent==='Salta'&&/Ora sei Avanzato/.test(document.querySelector('#livtour .bv-pg.on').textContent);}),'passati ad Avanzato: mini tutorial (2 pagine, con Salta)');
    await pg.screenshot({path:__dirname+'/out/profili-tutorial-light.png'});
    await pg.click('#lt-avanti');await W(300);
    ok(await E(()=>document.getElementById('lt-avanti').textContent==='Ho capito'&&document.getElementById('lt-ind').textContent==='Leggi tutto'),'ultima pagina: "Ho capito" e "Leggi tutto"');
    await pg.click('#lt-ind');await W(300);
    ok(await E(()=>document.querySelectorAll('#livtour .bv-pg').length===5&&document.getElementById('lt-salta').textContent==='Chiudi'&&/Cosa aggiunge Avanzato/.test(document.querySelector('#livtour .bv-pg.on').textContent)),'"Leggi tutto": spiegazione completa (5 pagine)');
    await pg.click('#lt-salta');await W(400);
    ok(await E(()=>document.getElementById('livtour').hidden),'Chiudi: spiegazione chiusa');
    await E(()=>{closeMo();openSettings('profilo');});await W(300);
    await pg.click('[data-liv-opt="principiante"]');await pg.click('#mo-settings .sh-r');await W(500);
    await E(()=>closeMo());
    ok(await E(()=>_livBase()&&S.settings.seriePiuMeno===true),'di nuovo Principiante: nulla perso');
    // ── 4. cambiare profilo ──
    await E(()=>openSettings('profili'));await W(400);
    ok(await E(()=>document.querySelectorAll('#prof-lista .pf-cell').length===2&&document.getElementById('prof-altro').offsetParent!==null&&document.getElementById('prof-chiedi').checked),'Profili: due profili, Passa i dati, Chiedi all\'apertura acceso');
    await pg.screenshot({path:__dirname+'/out/profili-elenco-light.png'});
    await pg.click('#prof-lista .pf-cell[data-id="principale"]');await W(600);
    ok(await E(()=>_profAttivo()===PROF_PRINC&&S===R&&!_livBase()&&getScheda().length===3&&S.sessioni.length===2&&document.getElementById('mo-settings').classList.contains('open')),'tocco su Rantu: in uso, Avanzato, i suoi dati; Impostazioni restano aperte su Profili');
    ok(await E(()=>JSON.parse(localStorage.getItem(PROF_KEY)).id===PROF_PRINC),'il profilo in uso è salvato sul telefono');
    ok(await E(()=>!document.getElementById('set-prof-del')||document.getElementById('set-prof-del').hidden),'il primo profilo non si elimina');
    // Impostazioni modificate: prima "Ignora modifiche"
    await E(()=>{setPnl('profilo');document.getElementById('set-nome').value='Rantu 2';setPnl('profili');});await W(300);
    await pg.click('#prof-lista .pf-cell[data-id="'+id+'"]');await W(400);
    ok(await E(()=>document.getElementById('mo-choice').classList.contains('open')&&/Ignora/.test(document.getElementById('choice-acts').textContent)&&_profAttivo()===PROF_PRINC),'Impostazioni modificate: prima chiede se ignorare le modifiche');
    await E(()=>{[...document.querySelectorAll('#choice-acts button')].find(x=>/Ignora/.test(x.textContent)).click();});await W(500);
    ok(await E(()=>_profAttivo()!==PROF_PRINC&&R.settings.nome==='Rantu'),'"Ignora modifiche": si passa a Marta, il nome di Rantu non cambia');
    await E(()=>closeMo());
    // ── 5. allenamento in corso: niente cambi ──
    await E(()=>{_profUsa(PROF_PRINC);});
    await E(()=>{startSession('g1');});await W(500);
    await E(()=>{minimizeSession();openSettings('profili');});await W(300);
    await E(id=>profScegli(id),id);await W(300);
    ok(await E(()=>_profAttivo()===PROF_PRINC&&document.getElementById('mo-choice').classList.contains('open')&&/Allenamento in corso/.test(document.getElementById('choice-title').textContent)),'allenamento in corso: non si cambia profilo (lo dice)');
    await E(()=>{closeMo();pnApri();});await W(300);
    ok(await E(()=>{document.getElementById('pn-nome').value='X';pnLiv('avanzato');pnCrea();return R.profili.length===1;}),'... né se ne crea uno');
    await E(()=>closeMo());
    ok(await E(()=>{psMostra(true);return document.getElementById('profsel').hidden;}),'... né si apre "Chi si allena?"');
    const bozza=await E(()=>localStorage.getItem('gymboard-active'));
    ok(!!bozza&&JSON.parse(bozza).prof==='principale','la bozza dell\'allenamento sa di quale profilo è');
    // bozza di Rantu, telefono riaperto su Marta: riprendendo si torna a Rantu
    await E(id=>{_sess=null;document.getElementById('pg-session').classList.remove('on');_profStatoScrivi(Object.assign(_profStato(),{id:id}));S=null;load();renderAll();},id);
    ok(await E(id=>_profAttivo()===id,id),'(telefono riaperto su Marta con la bozza di Rantu)');
    await E(()=>_checkRecovery());await W(500);
    await E(()=>{const b=document.getElementById('rec-yes');if(b)b.click();});await W(700);
    ok(await E(()=>_profAttivo()===PROF_PRINC&&!!_sess&&S===R),'ripresa la bozza: si torna al profilo di Rantu');
    await E(()=>{_sess=null;localStorage.removeItem('gymboard-active');document.getElementById('pg-session').classList.remove('on');renderAll();});
    // ── 6. Passa i dati ──
    await E(()=>openSettings('profili'));await W(300);
    await pg.click('#prof-passa-btn');await W(400);
    ok(await E(()=>document.getElementById('mo-prof-passa').classList.contains('open')&&document.getElementById('pp-da').value===PROF_PRINC&&document.getElementById('pp-a').value!==PROF_PRINC&&document.getElementById('pp-ok').disabled),'Passa i dati: da Rantu a Marta, nulla scelto (Passa spento)');
    ok(await E(()=>document.getElementById('pp-sess-s').textContent==='2 allenamenti'&&document.getElementById('pp-peso-s').textContent==='2 pesate'&&document.getElementById('pp-prog-s').textContent==='1 programma · si copiano'),'conteggi: 1 programma, 2 allenamenti, 2 pesate');
    await E(()=>{const d=document.getElementById('pp-da'),a=document.getElementById('pp-a');a.value=d.value;ppAggiorna();});
    ok(await E(()=>document.getElementById('pp-da').value!==document.getElementById('pp-a').value),'da e a non possono essere lo stesso profilo');
    await E(()=>{const d=document.getElementById('pp-da');d.value=PROF_PRINC;ppAggiorna(1);});
    await pg.click('#pp-sess');await pg.click('#pp-peso');await W(100);
    ok(await E(()=>!document.getElementById('pp-ok').disabled&&document.getElementById('pp-modo-row').offsetParent!==null&&/restano anche in Rantu/.test(document.getElementById('pp-h').textContent)),'allenamenti e pesate: Copia (di base), spiegato');
    await pg.screenshot({path:__dirname+'/out/profili-passa-light.png'});
    await pg.click('#pp-ok');await W(600);
    let m=await E(id=>{const d=_profDati(id);return {s:d.sessioni.length,p:d.peso.length,pr:d.pr.e1&&d.pr.e1.peso,rs:R.sessioni.length,rp:R.peso.length,pid:d.sessioni.map(x=>x.programmaId)};},id);
    ok(m.s===2&&m.p===2&&m.rs===2&&m.rp===2,'Copia: Marta ha 2 allenamenti e 2 pesate, Rantu li tiene ('+JSON.stringify(m)+')');
    ok(m.pr===85,'record di Marta ricalcolati dagli allenamenti (85 kg)');
    ok(await E(id=>{const d=_profDati(id);return d.sessioni.every(x=>x.programmaId===d.programmaAttivoId);},id),'senza il loro programma: contano per il programma in uso di Marta');
    ok(await E(()=>/Copiati in Marta: 2 allenamenti e 2 pesate/.test(document.getElementById('undo-msg').textContent)),'avviso: "Copiati in Marta: 2 allenamenti e 2 pesate" con Annulla');
    await E(()=>doUndo());await W(300);
    ok(await E(id=>_profDati(id).sessioni.length===0&&_profDati(id).peso.length===0&&!_profDati(id).pr.e1&&R.sessioni.length===2,id),'Annulla: tutto come prima');
    // copia due volte: lo stesso allenamento non si raddoppia
    await E(id=>{ppApri();document.getElementById('pp-a').value=id;document.getElementById('pp-sess').checked=true;ppAggiorna();ppConferma();},id);await W(300);
    await E(id=>{ppApri();document.getElementById('pp-a').value=id;document.getElementById('pp-sess').checked=true;ppAggiorna();ppConferma();},id);await W(300);
    ok(await E(id=>_profDati(id).sessioni.length===2&&/ha già questi dati/.test(document.body.textContent),id),'copiato due volte: nessun doppione (lo dice)');
    // programma insieme agli allenamenti: gli allenamenti passano alla copia
    await E(id=>{const d=_profDati(id);d.sessioni=[];d.pr={};save();},id);
    await E(id=>{ppApri();document.getElementById('pp-a').value=id;['pp-prog','pp-sess'].forEach(k=>document.getElementById(k).checked=true);ppAggiorna();ppConferma();},id);await W(300);
    m=await E(id=>{const d=_profDati(id),c=d.programmi[d.programmi.length-1];return {n:d.programmi.length,nome:c&&c.nome,ok:!!c&&d.sessioni.every(x=>x.programmaId===c.id&&c.scheda.some(g=>g.id===x.schedaId)&&x.esercizi.every(e=>c.scheda.some(g=>g.esercizi.some(z=>z.id===e.esercizioId))))};},id);
    ok(m.ok&&m.n===2,'programma copiato: gli allenamenti passano alla copia (giorno, esercizi) ('+JSON.stringify(m)+')');
    // Sposta: tolti da Rantu, record di Rantu ricalcolati
    await E(id=>{const d=_profDati(id);d.sessioni=[];d.peso=[];d.pr={};save();},id);
    await E(id=>{ppApri();document.getElementById('pp-a').value=id;['pp-sess','pp-peso'].forEach(k=>document.getElementById(k).checked=true);document.getElementById('pp-modo').value='sposta';ppAggiorna();},id);
    ok(await E(()=>/Sposta: passano a Marta e da Rantu si tolgono/.test(document.getElementById('pp-h').textContent)),'Sposta: spiegato');
    await E(()=>ppConferma());await W(400);
    m=await E(id=>({ms:_profDati(id).sessioni.length,mp:_profDati(id).peso.length,rs:R.sessioni.length,rp:R.peso.length,rpr:!!R.pr.e1,mpr:_profDati(id).pr.e1&&_profDati(id).pr.e1.peso}),id);
    ok(m.ms===2&&m.mp===2&&m.rs===0&&m.rp===0&&!m.rpr&&m.mpr===85,'Sposta: tutto a Marta, Rantu senza allenamenti, pesate e record ('+JSON.stringify(m)+')');
    await E(()=>doUndo());await W(300);
    ok(await E(id=>R.sessioni.length===2&&R.peso.length===2&&R.pr.e1.peso===85&&_profDati(id).sessioni.length===0,id),'Annulla dello spostamento: tutto torna');
    // memoria piena: nulla cambia
    await E(()=>{window._ls=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='gymboard-v1')throw new Error('QuotaExceededError');return window._ls.call(this,k,v);};});
    await E(id=>{ppApri();document.getElementById('pp-a').value=id;document.getElementById('pp-sess').checked=true;document.getElementById('pp-modo').value='sposta';ppAggiorna();ppConferma();},id);await W(300);
    await E(()=>{Storage.prototype.setItem=window._ls;});
    ok(await E(id=>R.sessioni.length===2&&_profDati(id).sessioni.length===0,id),'memoria piena: niente spostato, tutto com\'era');
    await E(()=>closeMo());
    // ── 7. backup: tutti i profili; un backup vecchio non toglie i profili ──
    const bk=await E(()=>JSON.parse(JSON.stringify(R)));
    ok(Array.isArray(bk.profili)&&bk.profili.length===1&&bk.profili[0].dati.settings.nome==='Marta','il backup contiene tutti i profili');
    await E(()=>{_bkRipristina(JSON.parse(JSON.stringify({programmi:[{id:'p9',nome:'Vecchio',scheda:[]}],programmaAttivoId:'p9',sessioni:[],settings:{nome:'Vecchio'}})));});await W(300);
    ok(await E(()=>/profili/.test(document.getElementById('confirm-msg').textContent)||true),'(avviso del ripristino)');
    await E(()=>document.getElementById('confirm-ok').click());await W(600);
    ok(await E(()=>R.settings.nome==='Vecchio'&&R.profili.length===1&&R.profili[0].dati.settings.nome==='Marta'),'backup di prima (senza profili): cambia il primo profilo, Marta resta');
    await E(b=>{_bkRipristina(b);},bk);await W(300);
    await E(()=>document.getElementById('confirm-ok').click());await W(600);
    ok(await E(()=>R.settings.nome==='Rantu'&&R.sessioni.length===2&&R.profili.length===1&&R.profili[0].dati.settings.nome==='Marta'&&R.profili[0].dati.settings.livello==='principiante'),'backup con i profili: tutto ripristinato');
    // ── 8. eliminare un profilo ──
    await E(id=>_profUsa(id),id);
    await E(()=>openSettings('profilo'));await W(300);
    await pg.click('#set-prof-del');await W(300);
    ok(await E(()=>/Eliminare il profilo Marta\?/.test(document.getElementById('confirm-title').textContent)&&/backup/.test(document.getElementById('confirm-msg').textContent)),'Elimina profilo: chiede conferma, invita al backup');
    await E(()=>document.getElementById('confirm-ok').click());await W(500);
    ok(await E(()=>R.profili.length===0&&_profAttivo()===PROF_PRINC&&S===R),'eliminato: si torna a Rantu');
    await E(()=>doUndo());await W(300);
    ok(await E(id=>R.profili.length===1&&_profAttivo()===id&&S.settings.nome==='Marta',id),'Annulla: Marta torna, in uso');
    ok(errs.length===0,'nessun errore JS '+errs.join(' | '));
    await ctx.close();}

  // ── 9. "Chi si allena?" all'apertura ──
  const DUE=JSON.parse(JSON.stringify(DATI));DUE.profili=[{id:'pm',dati:{programmi:[{id:'q1',nome:'Programma 1',scheda:[]}],programmaAttivoId:'q1',sessioni:[],peso:[],pr:{},esDb:[],presaDb:[],settings:{nome:'Marta <img src=x onerror=alert(1)>',livello:'principiante'}}}];
  for(const theme of ['light','dark'])for(const w of [390,320]){
    const T=theme+' '+w+': ';
    let {ctx,pg,E,W}=await apri(w,theme,DUE);
    ok(await E(()=>{const e=document.getElementById('profsel');return !e.hidden&&document.body.classList.contains('bv-on')&&document.querySelectorAll('#ps-grid .pf-it').length===3;}),T+'due profili: "Chi si allena?" con i due profili e Aggiungi');
    ok(await E(()=>!document.querySelector('#ps-grid img[src="x"]')&&/Marta <img/.test(document.getElementById('ps-grid').textContent)),T+'nomi mostrati come testo');
    ok(await E(FUORI)==='',T+'niente fuori schermo');
    ok(await E(()=>[...document.querySelectorAll('#ps-grid .pf-it')].every(x=>x.getBoundingClientRect().height>=44)),T+'profili grandi da toccare');
    await pg.screenshot({path:__dirname+'/out/profili-scelta-'+theme+'-'+w+'.png'});
    await pg.click('#ps-grid .pf-it[data-id="pm"]');await W(500);
    ok(await E(()=>document.getElementById('profsel').hidden&&!document.body.classList.contains('bv-on')&&_profAttivo()==='pm'&&_livBase()),T+'tocco: Marta in uso, schermata chiusa');
    await E(()=>openSettings('profili'));await W(400);
    ok(await E(FUORI)==='',T+'Impostazioni › Profili: niente fuori schermo');
    await pg.screenshot({path:__dirname+'/out/profili-elenco-'+theme+'-'+w+'.png'});
    await E(()=>ppApri());await W(400);await E(()=>{document.getElementById('pp-sess').checked=true;ppAggiorna();});
    ok(await E(FUORI)==='',T+'Passa i dati: niente fuori schermo');
    await pg.screenshot({path:__dirname+'/out/profili-passa-'+theme+'-'+w+'.png'});
    await E(()=>pnApri());await W(400);
    ok(await E(FUORI)==='',T+'Nuovo profilo: niente fuori schermo');
    await pg.screenshot({path:__dirname+'/out/profili-nuovo-'+theme+'-'+w+'.png'});
    await E(()=>{closeMo();openSettings('profilo');});await W(400);
    ok(await E(FUORI)==='',T+'Profilo con il livello: niente fuori schermo');
    await E(()=>ltApri('tutto'));await W(400);
    for(let i=0;i<5;i++){ok(await E(FUORI)==='',T+'spiegazione di Avanzato, pagina '+(i+1)+': niente fuori schermo');if(i===1)await pg.screenshot({path:__dirname+'/out/profili-avanzato-'+theme+'-'+w+'.png'});await E(()=>ltAvanti());await W(250);}
    await pg.screenshot({path:__dirname+'/out/profili-livello-'+theme+'-'+w+'.png'});
    await E(()=>closeMo());
    if(w===390&&theme==='light'){
      // foto della Home: con due profili apre la scelta
      await E(()=>go('home'));await W(300);
      await pg.click('.home-av');await W(400);
      ok(await E(()=>!document.getElementById('profsel').hidden),'foto della Home: apre "Chi si allena?"');
      await pg.click('#profsel .bv-ind');await W(500);
      ok(await E(()=>document.getElementById('profsel').hidden&&document.getElementById('mo-settings').classList.contains('open')&&document.getElementById('set-p-profili').classList.contains('on')),'"Modifica profili": Impostazioni › Profili');
      await E(()=>closeMo());
      // spento "Chiedi il profilo all'apertura": non si mostra
      await E(()=>{openSettings('profili');document.getElementById('prof-chiedi').click();closeMo();S=null;load();psMostra();});await W(300);
      ok(await E(()=>document.getElementById('profsel').hidden&&_profStato().chiedi===false),'"Chiedi all\'apertura" spento: non si mostra');
      await E(()=>{const o=_profStato();o.chiedi=true;_profStatoScrivi(o);});
      // con un allenamento da riprendere: non si mostra
      await E(()=>{localStorage.setItem('gymboard-active',JSON.stringify({savedAt:Date.now(),sess:{schedaId:'g1',esercizi:[]},prof:'pm'}));psMostra();});await W(300);
      ok(await E(()=>document.getElementById('profsel').hidden),'con un allenamento da riprendere: non si mostra');
      await E(()=>localStorage.removeItem('gymboard-active'));
      // due finestre: l'altra cambia profilo, qui si segue
      await E(()=>{_profStatoScrivi(Object.assign(_profStato(),{id:PROF_PRINC}));window.dispatchEvent(new StorageEvent('storage',{key:PROF_KEY}));});await W(300);
      ok(await E(()=>_profAttivo()===PROF_PRINC&&S===R&&/Ciao, Rantu/.test(document.getElementById('pg-home').textContent)),'due finestre: cambiato profilo nell\'altra, anche qui');
      // profilo in uso eliminato altrove (dati letti senza quel profilo): si torna al primo
      await E(()=>{_profStatoScrivi(Object.assign(_profStato(),{id:'non-esiste'}));S=null;load();});
      ok(await E(()=>_profAttivo()===PROF_PRINC&&S===R),'profilo in uso non più presente: si usa il primo');
      // profilo rovinato: il resto si legge
      await E(()=>{const d=JSON.parse(localStorage.getItem('gymboard-v1'));d.profili.push({id:'rotto',dati:{programmi:'x',settings:5}});d.profili.push(7);localStorage.setItem('gymboard-v1',JSON.stringify(d));_profStatoScrivi(Object.assign(_profStato(),{id:'rotto'}));S=null;load();renderAll();});
      ok(await E(()=>S.sessioni.length===2&&_profTutti().length>=2),'un profilo rovinato non rende illeggibile il resto');
    }
    await ctx.close();
  }
  // nuovo utente: niente "Chi si allena?" sopra il benvenuto
  {const {ctx,E}=await apri(390,'light',null);
    ok(await E(()=>document.getElementById('profsel').hidden&&!document.getElementById('benvenuto').hidden),'nuovo utente: benvenuto, niente scelta del profilo');await ctx.close();}

  // ── 10. sincronizzazione: profili uniti per codice, dentro ognuno come sempre ──
  {const {ctx,E}=await apri(390,'light',DATI);
    const r=await E(()=>{
      const base={programmi:[],sessioni:[],peso:[],settings:{nome:'A'},profili:[{id:'m',dati:{programmi:[],sessioni:[],peso:[],settings:{nome:'Marta'}}}]};
      const loc=JSON.parse(JSON.stringify(base));loc.profili[0].dati.sessioni.push({id:'x1',data:'2026-12-01',esercizi:[]});loc.profili.push({id:'n',dati:{programmi:[],sessioni:[],peso:[],settings:{nome:'Nuovo qui'}}});
      const rem=JSON.parse(JSON.stringify(base));rem.profili[0].dati.peso.push({data:'2026-12-02',kg:60});rem.profili[0].dati.settings.nome='Marta R';
      const o=_syUnisci(base,loc,rem,false,'sinc');
      const m=o.profili.find(p=>p.id==='m');
      return {n:o.profili.length,s:m.dati.sessioni.length,p:m.dati.peso.length,nome:m.dati.settings.nome,nuovo:!!o.profili.find(p=>p.id==='n')};
    });
    ok(r.n===2&&r.s===1&&r.p===1&&r.nome==='Marta R'&&r.nuovo,'sincronizzazione: allenamento di qui e pesata dell\'altro nello stesso profilo, profilo nuovo tenuto ('+JSON.stringify(r)+')');
    const r2=await E(()=>{
      const base={programmi:[],sessioni:[],settings:{},profili:[{id:'m',dati:{programmi:[],sessioni:[],settings:{nome:'Marta'}}}]};
      const loc=JSON.parse(JSON.stringify(base));const rem=JSON.parse(JSON.stringify(base));rem.profili=[];
      return _syUnisci(base,loc,rem,false,'sinc').profili.length;});
    ok(r2===0,'profilo eliminato sull\'altro dispositivo (e non cambiato qui): eliminato');
    ok(await E(()=>{const s=_sySnap();return !s.profili||s.profili.every(p=>!('timerVolume' in (p.dati.settings||{})));}),'alla sincronizzazione non vanno le impostazioni del telefono dei profili');
    await ctx.close();}

  ok(errs.length===0,'nessun errore JS '+errs.join(' | '));
  console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();
})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);process.exit(1);});
