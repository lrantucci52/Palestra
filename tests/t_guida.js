// v52: esempi delle opzioni (ⓘ nelle Impostazioni) e Guida (Impostazioni › Guida); nota di un esercizio nello Storico.
// ⓘ: ogni pulsante ha il suo esempio e ogni esempio il suo pulsante; si apre dalla scelta di adesso (anche non salvata),
// Spenta/Accesa cambiano solo l'esempio (mai l'opzione), il foglio non cambia altezza, niente fuori dal riquadro a 320 e
// 390 px, Fine/Esc/velo chiudono e il fuoco torna al pulsante, "Altro nella Guida" apre la domanda giusta.
// Guida: domande uniche e complete (niente virgolette dritte, percorsi validi), ricerca (maiuscole, accenti, finali delle
// parole, tutte le parole, conteggio, pezzo di risposta, nessun risultato), percorsi (pagina delle Impostazioni, pagina
// dell'app, "Ignora modifiche" con campi cambiati), niente Salva nella Guida.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const {semina}=require('./scheda_prova');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
try{
 const html=fs.readFileSync(__dirname+'/../Palestra.html','utf8');
 const btnKeys=[...html.matchAll(/data-a="inf" data-id="([A-Za-z]+)"/g)].map(m=>m[1]);
 for(const W of [390,320]){
  const ctx=await b.newContext({viewport:{width:W,height:W===320?568:844},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  await semina(pg);await pg.goto(APP);await pg.waitForTimeout(400);
  const E=(f,a)=>pg.evaluate(f,a);const Wt=ms=>pg.waitForTimeout(ms);
  const fermo=()=>E(()=>document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}}));
  console.log('== '+W+' px');
  if(W===390){
   const infKeys=await E(()=>Object.keys(INF));
   ok(btnKeys.length===infKeys.length&&infKeys.every(k=>btnKeys.includes(k))&&new Set(btnKeys).size===btnKeys.length,
     'ogni ⓘ ha il suo esempio e ogni esempio il suo ⓘ ('+btnKeys.length+')');
   // ogni pulsante sta accanto all'ultima parola, con un nome per VoiceOver
   ok(await E(()=>[].every.call(document.querySelectorAll('[data-a="inf"]'),function(b){return b.type==='button'&&(b.classList.contains('inf-lk')||(/^Esempio: /.test(b.getAttribute('aria-label'))&&b.parentNode.classList.contains('inf-w')));})),
     'i pulsanti ⓘ: attaccati all’ultima parola, con “Esempio: …” per VoiceOver');
  }
  // l'esempio parte dalla scelta scritta nelle Impostazioni (anche non ancora salvata) e non la cambia
  await E(()=>openSettings('allenamento'));await Wt(400);
  const prima=await E(()=>{var c=document.getElementById('set-auto-spunta');c.checked=true;return JSON.stringify(S.settings);});
  await E(()=>document.querySelector('[data-id="autoSpunta"]').click());await Wt(400);
  ok(await E(()=>_inf&&_inf.v===1&&document.querySelectorAll('#inf-seg .vol-btn')[1].classList.contains('on')),'l’esempio parte da “Accesa”, come l’interruttore (non ancora salvato)');
  await E(()=>_infScegli(0));
  ok(await E(p=>document.getElementById('set-auto-spunta').checked===true&&JSON.stringify(S.settings)===p,prima),'Spenta/Accesa cambiano solo l’esempio: interruttore e impostazioni come prima');
  await E(()=>document.getElementById('inf-ok').click());await Wt(400);
  ok(await E(()=>!document.getElementById('infpick').classList.contains('open')&&document.activeElement&&document.activeElement.dataset.id==='autoSpunta'),'Fine chiude e il fuoco torna al pulsante ⓘ');
  await E(()=>{document.getElementById('set-auto-spunta').checked=false;closeMo();});await Wt(400);
  // tutti gli esempi: si aprono, stessa altezza nei due stati, niente fuori dal riquadro, nessun pulsante dell'esempio raggiungibile
  const rep=await E(async()=>{
    var out=[];openSettings();
    for(var k in INF){
      infApri(k);var d=INF[k],sh=document.querySelector('#infpick .tp-sh'),prev=document.getElementById('inf-prev');
      var hs=[],fuori=[],seg=document.getElementById('inf-seg');
      for(var v=0;v<(d.c.length>1?2:1);v++){
        _infScegli(v);hs.push(Math.round(sh.getBoundingClientRect().height));
        var q=prev.getBoundingClientRect();
        prev.querySelectorAll('*').forEach(function(e){var r=e.getBoundingClientRect();if(r.width&&(r.right>q.right+1||r.left<q.left-1))fuori.push(e.className);});
        if(!document.getElementById('inf-cap').textContent.trim())fuori.push('spiegazione vuota');
      }
      var segOk=d.c.length>1?!seg.hidden&&getComputedStyle(seg).display!=='none':getComputedStyle(seg).display==='none';
      var fuocabili=[].filter.call(prev.querySelectorAll('button,input,textarea,select'),function(e){return !e.closest('[inert]');}).length;
      var tit=document.getElementById('inf-t').textContent===d.t;
      out.push({k:k,hs:hs,fuori:fuori.slice(0,3),segOk:segOk,fuocabili:fuocabili,tit:tit,alto:sh.getBoundingClientRect().top>=0});
      _infChiudi(true);
    }
    closeMo();return out;});
  const male=rep.filter(r=>r.hs.length>1&&Math.abs(r.hs[0]-r.hs[1])>1);
  ok(!male.length,'il foglio non cambia altezza tra Spenta e Accesa '+JSON.stringify(male.map(r=>r.k+':'+r.hs)));
  const fuori=rep.filter(r=>r.fuori.length);
  ok(!fuori.length,'niente fuori dal riquadro dell’esempio, spiegazioni scritte '+JSON.stringify(fuori));
  ok(rep.every(r=>r.segOk&&r.tit&&r.alto),'titolo giusto, scelte solo dove ci sono due esempi, foglio dentro lo schermo');
  ok(rep.every(r=>!r.fuocabili),'l’esempio è solo da guardare: nessun pulsante o campo raggiungibile');
  // Esc e tocco sul velo chiudono; trascinando giù si chiude
  await E(()=>{openSettings('notifiche');infApri('notifMode',document.querySelector('[data-id="notifMode"]'));});await Wt(350);
  await pg.keyboard.press('Escape');await Wt(350);
  ok(await E(()=>!document.getElementById('infpick').classList.contains('open')&&document.getElementById('mo-settings').classList.contains('open')),'Esc chiude solo l’esempio (le Impostazioni restano aperte)');
  await E(()=>infApri('notifMode'));await Wt(350);
  await E(()=>document.querySelector('#infpick .tp-bg').click());await Wt(350);
  ok(await E(()=>!document.getElementById('infpick').classList.contains('open')),'un tocco fuori dal foglio chiude l’esempio');
  // "Altro nella Guida": Guida con la domanda aperta e in vista; Salva nascosto
  await E(()=>{infApri('notifMode');document.querySelector('#infpick .inf-more').click();});await Wt(500);await fermo();await Wt(200);
  ok(await E(()=>{var it=document.getElementById('gd-rec-bloccato'),mb=document.querySelector('#mo-settings .mb2'),r=it&&it.getBoundingClientRect(),m=mb.getBoundingClientRect();
      return document.getElementById('set-p-guida').classList.contains('on')&&it.classList.contains('on')&&!it.querySelector('.gd-a').hidden&&r.top>=m.top&&r.top<m.bottom-60;}),
    '“Altro nella Guida” apre la Guida con la sua domanda aperta e in vista');
  ok(await E(()=>{var s=document.querySelector('#mo-settings [data-a="save-settings"]');return !!s&&(s.hidden||s.disabled||getComputedStyle(s).visibility==='hidden'||getComputedStyle(s).display==='none');}),'nella Guida non c’è Salva');
  if(W===390){
   // contenuto della Guida
   const g=await E(()=>{var ids={},err=[],n=0;
     GUIDA.forEach(function(gr){if(!gr.g||!gr.d.length)err.push('gruppo vuoto');gr.d.forEach(function(x){n++;
       if(ids[x.id])err.push('doppia '+x.id);ids[x.id]=1;
       if(!x.q||!/\?$/.test(x.q))err.push('domanda '+x.id);
       if(!x.a||!x.a.length||x.a.some(function(p){return !p.trim();}))err.push('risposta vuota '+x.id);
       var t=[x.q].concat(x.a,x.dove?[x.dove[0]]:[]).join(' ');
       if(/['"]/.test(t))err.push('virgolette dritte '+x.id);
       if(/\s[,.;:](?!5)|  /.test(t))err.push('spazi '+x.id);
       if(x.dove){var m=/^(set|pg):(.+)$/.exec(x.dove[1]);
         if(!m)err.push('percorso '+x.id);
         else if(m[1]==='set'&&m[2]!=='main'&&!document.getElementById('set-p-'+m[2]))err.push('pagina impostazioni '+x.id);
         else if(m[1]==='pg'&&!document.getElementById('pg-'+m[2]))err.push('pagina '+x.id);}
     });});
     Object.keys(INF).forEach(function(k){if(INF[k].g&&!ids[INF[k].g])err.push('esempio '+k+' -> '+INF[k].g);});
     return {n:n,err:err};});
   ok(g.n>=70&&!g.err.length,'Guida: '+g.n+' domande, uniche, complete, senza virgolette dritte, percorsi validi '+JSON.stringify(g.err));
  }
  // ricerca
  const cerca=async t=>{await E(t=>{var q=document.getElementById('gd-q');q.value=t;q.dispatchEvent(new Event('input'));},t);
    return E(()=>({n:document.getElementById('gd-n').textContent,nh:document.getElementById('gd-n').hidden,ids:[].map.call(document.querySelectorAll('#gd-lista .gd-it'),function(x){return x.id.slice(3);}),
      sn:document.querySelectorAll('#gd-lista .gd-sn').length,mk:document.querySelectorAll('#gd-lista mark').length,nulla:!!document.querySelector('#gd-lista .gd-nulla')}));};
  await E(()=>{guidaApri();});await Wt(300);
  ok(await E(()=>document.querySelectorAll('#gd-lista .gd-it').length===GUIDA.reduce(function(a,g){return a+g.d.length;},0)&&!document.querySelector('#gd-lista .gd-it.on')&&document.getElementById('gd-n').hidden),'Guida: tutte le domande, chiuse, senza conteggio');
  let r=await cerca('RECUPERI');
  ok(r.ids.includes('rec-quando')&&r.ids.includes('rec-cambia')&&r.mk>0&&!r.nh&&r.n===r.ids.length+(r.ids.length===1?' domanda':' domande'),'“RECUPERI” trova le domande sul recupero (maiuscole e finali), con il conteggio '+r.n);
  r=await cerca('perche backup');
  ok(r.ids.includes('pp-safari')&&r.ids.every(id=>/^(pp-|bk-|acc-|st-|pb-)/.test(id)),'“perche backup”: senza accento, tutte le parole ('+r.ids.join(', ')+')');
  r=await cerca('ntfy');
  ok(r.ids.includes('rec-bloccato')&&r.sn>0,'una parola solo nella risposta: sotto la domanda il pezzo di risposta');
  r=await cerca('zzzqqq');
  ok(r.nulla&&!r.ids.length&&r.nh,'parola che non c’è: “Nessun risultato”, senza conteggio');
  r=await cerca('l’IMC');
  ok(r.ids.includes('pr-imc'),'apostrofo tipografico nella ricerca: trova l’IMC');
  await E(()=>document.getElementById('gd-x').click());await Wt(100);
  ok(await E(()=>document.getElementById('gd-q').value===''&&document.getElementById('gd-x').hidden&&document.querySelectorAll('#gd-lista .gd-it').length>70),'la × cancella la ricerca');
  // aprire e chiudere una risposta
  await E(()=>document.querySelector('#gd-pp-breve .gd-q').click());
  ok(await E(()=>!document.getElementById('gd-a-pp-breve').hidden&&document.querySelector('#gd-pp-breve .gd-q').getAttribute('aria-expanded')==='true'),'tocco sulla domanda: la risposta si apre');
  await E(()=>document.querySelector('#gd-pp-breve .gd-q').click());
  ok(await E(()=>document.getElementById('gd-a-pp-breve').hidden),'di nuovo: si chiude');
  // percorso verso una pagina delle Impostazioni
  await E(()=>{guidaApri('bk-salva');document.querySelector('#gd-bk-salva .gd-dove').click();});await Wt(400);
  ok(await E(()=>document.getElementById('set-p-backup').classList.contains('on')),'percorso “Impostazioni › Backup”: apre Backup');
  // percorso verso una pagina dell'app: le Impostazioni si chiudono
  await E(()=>{guidaApri('st-trova');document.querySelector('#gd-st-trova .gd-dove').click();});await Wt(500);
  ok(await E(()=>curPage==='storico'&&!document.getElementById('mo-settings').classList.contains('open')),'percorso “Storico”: chiude le Impostazioni e apre lo Storico');
  // con un campo cambiato si chiede prima "Ignora modifiche"
  await E(()=>{openSettings('profilo');document.getElementById('set-nome').value='Altro nome';guidaApri('pr-peso');document.querySelector('#gd-pr-peso .gd-dove').click();});await Wt(400);
  ok(await E(()=>document.getElementById('mo-settings').classList.contains('open')&&/Ignora/.test(document.body.innerText)),'campi cambiati: prima di lasciare le Impostazioni chiede “Ignora modifiche”');
  await E(()=>{var b=[].find.call(document.querySelectorAll('#choice-acts button'),function(x){return /Ignora/.test(x.textContent);});b.click();});await Wt(500);
  ok(await E(()=>curPage==='peso'&&!document.getElementById('mo-settings').classList.contains('open')&&S.settings.nome!=='Altro nome'),'“Ignora modifiche”: apre Peso corporeo, il nome non cambia');
  // con un allenamento aperto: il percorso lo riduce (non si perde)
  await E(()=>{startSession(getScheda()[0].id);});await Wt(500);
  await E(()=>{openSettings();guidaApri('pp-scheda');document.querySelector('#gd-pp-scheda .gd-dove').click();});await Wt(600);
  ok(await E(()=>curPage==='scheda'&&!!_sess&&!document.getElementById('pg-session').classList.contains('on')&&document.getElementById('sess-mini').offsetHeight>0),'allenamento aperto: il percorso lo riduce a capsula (continua)');
  await E(()=>{_sess=null;clearAutoSave();_renderMini();renderAll();});
  if(W===390){
   // nota di un esercizio scritta in allenamento: nello Storico, sotto le sue serie
   await E(()=>{var g=getScheda()[0];S.sessioni.push({id:'sn1',schedaId:g.id,data:today(),durata:30,ora:Date.now(),esercizi:[
      {esercizioId:'x1',nome:'Panca',presa:'',nota:'Sedile al 4',serie:[{peso:80,rep:'8',completata:true}]},
      {esercizioId:'x2',nome:'Croci',presa:'',nota:'',serie:[{peso:20,rep:'12',completata:true}]},
      {esercizioId:'x3',nome:'Dip',presa:'',nota:'Saltato: spalla',serie:[{peso:0,rep:'',completata:false}]}]});save();openStoricoDetail('sn1');});await Wt(400);
   ok(await E(()=>{var n=document.querySelectorAll('#storico-detail-content .det-ex-nota');return n.length===2&&n[0].textContent==='Sedile al 4'&&n[0].closest('.det-ex').textContent.indexOf('Panca')>=0;}),
     'Storico: la nota scritta su un esercizio si legge sotto le sue serie');
   ok(await E(()=>{var n=document.querySelectorAll('#storico-detail-content .det-ex-nota')[1];var b=n&&n.closest('.det-ex');return !!b&&n.textContent==='Saltato: spalla'&&b.textContent.indexOf('Dip')>=0&&!b.querySelector('.det-row');}),
     'Storico: un esercizio non fatto ma con una nota mostra nome e nota');
   await E(()=>{document.querySelector('#mo-storico-detail [data-a="close-mo"]').click();});await Wt(300);
   // nota della scheda copiata nell'allenamento: non si ripete
   ok(await E(()=>{var g=getScheda()[0],x=esPiatti(g)[0];x.note='Busto a 45';var r1=_notaEs({esercizioId:x.id,nome:x.nome,nota:'Busto a 45'}),r2=_notaEs({esercizioId:x.id,nome:x.nome,nota:'Busto a 30'});x.note='';return r1===''&&r2==='Busto a 30';}),
     'la nota della scheda copiata nell’allenamento non si ripete; una cambiata sì');
   // Storico › Note: solo gli allenamenti con note, con le note e il nome dell'esercizio; ricerca; un tocco apre l'allenamento
   await E(()=>{S.sessioni.push({id:'sn2',schedaId:getScheda()[0].id,data:today(),durata:20,ora:Date.now()+1,note:'Spalla ok',esercizi:[]});save();go('storico');stVista('note');});await Wt(300);
   ok(await E(()=>{var r=document.querySelectorAll('#storico-list .row');var t=document.getElementById('storico-list').textContent;
       return r.length===2&&t.indexOf('Sedile al 4')>=0&&t.indexOf('Spalla ok')>=0&&document.querySelector('#storico-list .st-nota b').textContent==='Panca'&&document.getElementById('storico-sub').textContent==='3 note'&&document.getElementById('storico-search').placeholder==='Cerca nelle note';}),
     'Storico › Note: solo gli allenamenti con una nota, con il nome dell’esercizio e il conteggio');
   await E(()=>{var q=document.getElementById('storico-search');q.value='sedile';renderStorico();});
   ok(await E(()=>document.querySelectorAll('#storico-list .row').length===1&&document.getElementById('storico-sub').textContent==='1 nota trovata'&&document.getElementById('storico-list').textContent.indexOf('Saltato')<0),'Note: la ricerca cerca nelle note e mostra solo quelle trovate');
   await E(()=>document.querySelector('#storico-list .row').click());await Wt(400);
   ok(await E(()=>document.getElementById('mo-storico-detail').classList.contains('open')&&_sdId==='sn1'),'Note: un tocco apre il suo allenamento');
   await E(()=>{closeMo();var q=document.getElementById('storico-search');q.value='';stVista('all');});
   ok(await E(()=>document.querySelectorAll('#storico-list .row').length===S.sessioni.length&&document.getElementById('storico-search').placeholder==='Cerca un esercizio'),'Allenamenti: di nuovo tutti');
  }
  ok(!errs.filter(e=>!/ERR_|net::/.test(e)).length,'nessun errore JS '+JSON.stringify(errs));
  await ctx.close();
 }
}catch(e){fail++;console.log('INTERROTTO',e.message);}
await b.close();console.log('RISULTATO',pass,'ok,',fail,'falliti');process.exit(fail?1:0);})();
