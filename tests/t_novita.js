// Novita' della v57 (profili e livelli; prima v45, l'account) e backup con l'account.
// Chi usava gia' GymBoard: schermata delle novita' una volta sola (Continua, Crea un profilo), anche con l'account; non a chi e'
// nuovo (benvenuto), non con un allenamento da riprendere.
// Con l'account: promemoria del backup spento, niente riga del backup in Home, nota in Impostazioni › Backup; il backup
// resta usabile e il promemoria si riaccende. Uscendo dall'account torna la riga. Benvenuto: account creato
// dall'ultima pagina, il benvenuto continua. Impostazioni › Account: vantaggi e "facoltativo". Foto: tests/out/novita-*.png
const path=require('path'),fs=require('fs'),{chromium}=require('./pw');
const APP='file://'+path.resolve(__dirname,'..')+'/Palestra.html';fs.mkdirSync(__dirname+'/out',{recursive:true});
const SRV='https://gymboard-push.lrantucci52.workers.dev';
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{
  const mjs=path.join(__dirname,'out','worker-novita.mjs');fs.copyFileSync(path.join(__dirname,'..','server','worker.js'),mjs);
  const Wk=await import('file://'+mjs+'?'+Date.now());
  const env={DB:require('./d1_finto')()};
  const b=await chromium.launch();const errs=[];
  const scheda=require('./scheda_prova').SCHEDA;
  const DATI={settings:{restTimer:90,backupNotifica:true,notifMode:'gymboard'},scheda,
    sessioni:[{id:'s1',schedaId:'g1',data:'2026-11-20',durata:3000,esercizi:[{esercizioId:'e1',nome:'Panca Piana',serie:[{peso:60,rep:'8',completata:true}]}]}]};
  // novita: 'nuova' = mai vista (telefono aggiornato dalla v44); extra = altre chiavi della memoria
  async function apri(w,theme,dati,extra,nuova){
    const ctx=await b.newContext({viewport:{width:w,height:w===320?568:844},colorScheme:theme});
    await ctx.route(SRV+'/sync/**',async route=>{const q=route.request();
      const res=await Wk.default.fetch(new Request(q.url(),{method:'POST',headers:{Origin:'https://lrantucci52.github.io'},body:q.postData()}),env);
      route.fulfill({status:res.status,headers:{'content-type':'application/json','access-control-allow-origin':'*'},body:await res.text()});});
    await ctx.route(SRV+'/**',r=>r.request().url().includes('/sync/')?r.fallback():r.fulfill({status:200,body:'{}'}));
    await ctx.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{get:()=>true});});
    await ctx.addInitScript(([d,x,n])=>{if(sessionStorage.getItem('x'))return;sessionStorage.setItem('x','1');
      if(n)localStorage.removeItem('gymboard-novita');
      if(d)localStorage.setItem('gymboard-v1',JSON.stringify(d));for(const k in x)localStorage.setItem(k,x[k]);},[dati,extra||{},!!nuova]);
    const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(e.message));
    pg.on('console',m=>{if(m.type()==='error'&&!/chart|cdn|ERR_|Failed to load/.test(m.text()))errs.push('console: '+m.text());});
    await pg.goto(APP);await pg.waitForTimeout(900);return {ctx,pg,E:(f,a)=>pg.evaluate(f,a)};
  }
  const nvVis=E=>E(()=>{const n=document.getElementById('novita');return !n.hidden&&n.classList.contains('on')&&getComputedStyle(n).display!=='none';});
  for(const theme of ['light','dark'])for(const w of [390,320]){
    const T=theme+' '+w+': ';
    // 1. chi usava gia' GymBoard: la vede, sopra tutto; "Piu' tardi" la chiude per sempre
    let {ctx,pg,E}=await apri(w,theme,DATI,null,true);
    ok(await nvVis(E),T+'utente con dati, aggiornato: schermata delle novità');
    ok(await E(()=>{const n=document.getElementById('novita');return n.querySelector('.bv-t').textContent==='Profili e livelli'&&n.querySelectorAll('.bv-p').length===4&&
      /Il tuo profilo è Avanzato: tutto resta come prima/.test(n.textContent)&&/Impostazioni › Profili/.test(n.textContent)&&
      [...n.querySelectorAll('button')].map(x=>x.textContent).join('|')==='Continua|Crea un profilo';}),T+'testi: profili, livello (il tuo resta Avanzato), "Continua", "Crea un profilo"');
    ok(await E(()=>{const e=document.elementFromPoint(innerWidth/2,innerHeight/2);return !!e&&!!e.closest('#novita');}),T+'copre l\'app');
    ok(await E(()=>{const sc=document.querySelector('#novita .bv-sc');return document.documentElement.scrollWidth<=innerWidth&&sc.scrollWidth<=sc.clientWidth&&
      [...document.querySelectorAll('#novita .bv-bt button')].every(x=>{const r=x.getBoundingClientRect();return r.bottom<=innerHeight&&r.height>=44;});}),T+'niente fuori schermo, pulsanti in basso visibili e grandi');
    await pg.screenshot({path:__dirname+'/out/novita-'+theme+'-'+w+'.png'});
    await pg.click('#novita .bv-bt .bp');await pg.waitForTimeout(450);
    ok(!(await nvVis(E))&&await E(()=>document.getElementById('novita').hidden&&!document.body.classList.contains('bv-on')&&localStorage.getItem('gymboard-novita')==='57'&&!_livBase()),T+'"Continua": chiusa e segnata come vista, livello Avanzato');
    ok(await E(()=>{const e=document.elementFromPoint(innerWidth/2,innerHeight/2);return !!e&&!e.closest('#novita');}),T+'chiusa non copre i tocchi');
    await E(()=>{S=null;load();nvMostra();});await pg.waitForTimeout(300);
    ok(!(await nvVis(E)),T+'riaprendo GymBoard non ricompare');
    await ctx.close();
    if(w===320)continue;
    // 2. allenamento da riprendere: non ora (la prossima volta)
    ({ctx,pg,E}=await apri(w,theme,DATI,{'gymboard-active':JSON.stringify({savedAt:Date.now(),sess:{schedaId:'g1',esercizi:[]}})},true));
    ok(!(await nvVis(E))&&await E(()=>!localStorage.getItem('gymboard-novita')),T+'con un allenamento da riprendere: non si mostra (resta per la prossima apertura)');
    await ctx.close();
    // 3. nuovo utente: benvenuto, niente novita'; ultima pagina: crea l'account, il benvenuto continua
    ({ctx,pg,E}=await apri(w,theme,null,null,true));
    ok(await E(()=>document.body.classList.contains('bv-on')&&!document.getElementById('benvenuto').hidden&&document.getElementById('novita').hidden&&localStorage.getItem('gymboard-novita')==='57'),T+'nuovo utente: benvenuto, niente novità (segnata come vista)');
    await E(()=>{_bvLivScegli('principiante');bvVai(5);});await pg.waitForTimeout(350);
    await pg.click('#bv-acc-crea');await pg.waitForTimeout(400);
    ok(await E(()=>{const m=document.getElementById('mo-acc');if(!m.classList.contains('open'))return false;const r=document.getElementById('acc-ok').getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!e&&e.closest('#mo-acc');}),T+'benvenuto: "Crea un account" apre il foglio sopra il benvenuto');
    await pg.fill('#acc-u','nuovo'+theme);await pg.fill('#acc-p1','montagna-blu9');await pg.fill('#acc-p2','montagna-blu9');await pg.click('#acc-ok');
    await pg.waitForFunction(()=>!document.getElementById('mo-acc').classList.contains('open'),null,{timeout:15000}).catch(()=>{});await pg.waitForTimeout(400);
    ok(await E(()=>_syAttivo()&&document.body.classList.contains('bv-on')&&_bvN===5&&document.getElementById('bv-acc-crea').offsetParent===null&&
      /Account creato: nuovo/.test(document.getElementById('bv-acc-ok').textContent)&&document.getElementById('bv-acc-ok').offsetParent!==null&&document.getElementById('bv-avanti').textContent==='Crea la tua scheda'),
      T+'account creato: il benvenuto resta sull\'ultima pagina con "Account creato"');
    await pg.screenshot({path:__dirname+'/out/novita-benvenuto-creato-'+theme+'.png'});
    await pg.click('#bv-avanti');await pg.waitForTimeout(700);
    ok(await E(()=>!document.body.classList.contains('bv-on')&&!('benvenuto' in S.settings)&&curPage==='scheda'),T+'"Crea la tua scheda": benvenuto chiuso, Scheda aperta');
    await E(()=>closeMo());await ctx.close();
    // 4. Crea un account: backup: promemoria spento, niente riga in Home, nota; si riaccende
    ({ctx,pg,E}=await apri(w,theme,DATI));
    ok(await E(()=>!!document.querySelector('#home-bk .home-bk')),T+'senza account: riga del backup in Home');
    await E(()=>syApri('crea'));await pg.waitForTimeout(400);
    ok(await E(()=>document.getElementById('mo-acc').classList.contains('open')&&document.getElementById('acc-title').textContent==='Crea un account'),T+'"Crea un account" apre il foglio');
    await pg.fill('#acc-u','vecchio'+theme);await pg.fill('#acc-p1','montagna-blu9');await pg.fill('#acc-p2','montagna-blu9');await pg.click('#acc-ok');
    await pg.waitForFunction(()=>!document.getElementById('mo-acc').classList.contains('open'),null,{timeout:15000}).catch(()=>{});await pg.waitForTimeout(500);
    ok(await E(()=>_syAttivo()&&document.getElementById('novita').hidden&&!document.body.classList.contains('bv-on')),T+'account creato');
    ok(await E(()=>S.settings.backupNotifica===false&&JSON.parse(localStorage.getItem('gymboard-v1')).settings.backupNotifica===false),T+'con l\'account: promemoria del backup spento');
    ok(await E(()=>!document.querySelector('#home-bk .home-bk')),T+'con l\'account: niente riga del backup in Home');
    await E(()=>openSettings('backup'));await pg.waitForTimeout(400);
    ok(await E(()=>{const n=document.getElementById('set-bk-acc');return n.offsetParent!==null&&/già salvati online/.test(n.textContent)&&!document.getElementById('set-bk-notifica').checked&&
      [...document.querySelectorAll('#set-p-backup .cell-btn')].filter(x=>!x.hidden).map(x=>x.textContent).join('|')==='Salva backup|Ripristina da un backup|Esporta lo storico in CSV';}),T+'Impostazioni › Backup: nota sull\'account, backup sempre disponibile, promemoria spento');
    await pg.screenshot({path:__dirname+'/out/novita-backup-'+theme+'.png'});
    await E(()=>{document.getElementById('set-bk-notifica').checked=true;_bkUI();saveSettings();});await pg.waitForTimeout(400);
    ok(await E(()=>S.settings.backupNotifica===true),T+'il promemoria si riaccende a mano e resta acceso');
    await E(()=>{_syFineBenvenuto();});ok(await E(()=>S.settings.backupNotifica===true),T+'(sincronizzando non si rispegne)');
    await E(()=>{closeMo();_syTogli();});await pg.waitForTimeout(300);
    ok(await E(()=>!!document.querySelector('#home-bk .home-bk')),T+'uscito dall\'account: torna la riga del backup in Home');
    await ctx.close();
    // 5. novita' (anche senza dati, gia' passato dal benvenuto) e poi Accedi (account esistente)
    ({ctx,pg,E}=await apri(w,theme,{settings:{restTimer:90}},null,true));
    ok(await nvVis(E),T+'utente senza dati ma gia\' passato dal benvenuto: novità');
    await pg.click('#novita .bv-bt .bp');await pg.waitForTimeout(450);
    await E(()=>syApri('accedi'));await pg.waitForTimeout(400);
    await pg.fill('#acc-u','vecchio'+theme);await pg.fill('#acc-p1','montagna-blu9');await pg.click('#acc-ok');
    await pg.waitForFunction(()=>!document.getElementById('mo-acc').classList.contains('open'),null,{timeout:15000}).catch(()=>{});await pg.waitForTimeout(1500);
    ok(await E(()=>_syAttivo()&&document.getElementById('novita').hidden&&S.sessioni.length===1&&getScheda().length===3),T+'"Accedi" porta i dati dell\'account');
    await ctx.close();
    // 6. con l'account gia' attivo si mostra lo stesso (i profili sono per tutti); "Crea un profilo" apre il foglio
    ({ctx,pg,E}=await apri(w,theme,DATI,{'gymboard-sync':JSON.stringify({u:'x',a:'a',k:'k',ver:1})},true));
    ok(await nvVis(E),T+'con un account già attivo: novità');
    await pg.click('#novita .bv-ind');await pg.waitForTimeout(500);
    ok(await E(()=>document.getElementById('novita').hidden&&document.getElementById('mo-prof-nuovo').classList.contains('open')&&localStorage.getItem('gymboard-novita')==='57'),T+'"Crea un profilo": novità chiusa, foglio Nuovo profilo aperto');
    await ctx.close();
    // 7. Impostazioni › Account senza account: vantaggi e facoltativo
    ({ctx,pg,E}=await apri(w,theme,DATI));
    ok(!(await nvVis(E)),T+'novità già vista: non si mostra');
    await E(()=>openSettings('account'));await pg.waitForTimeout(400);
    ok(await E(()=>{const p=document.getElementById('acc-off');return p.offsetParent!==null&&p.querySelectorAll('.bv-p').length===3&&/facoltativo e gratuito/.test(p.textContent)&&/quando vuoi/.test(p.textContent);}),T+'Impostazioni › Account: vantaggi, facoltativo, si può fare quando si vuole');
    ok(await E(()=>{const p=document.getElementById('set-p-account');return p.scrollWidth<=p.clientWidth;}),T+'Account: niente fuori schermo');
    await pg.screenshot({path:__dirname+'/out/novita-account-'+theme+'.png'});
    await ctx.close();
  }
  // 320 px: Account e ultima pagina del benvenuto
  {const {ctx,pg,E}=await apri(320,'light',DATI);await E(()=>openSettings('account'));await pg.waitForTimeout(400);
    ok(await E(()=>{const p=document.getElementById('set-p-account');return document.documentElement.scrollWidth<=innerWidth&&p.scrollWidth<=p.clientWidth;}),'320: Account senza nulla fuori schermo');
    await pg.screenshot({path:__dirname+'/out/novita-account-320.png'});await ctx.close();}
  {const {ctx,pg,E}=await apri(320,'dark',null,null,true);await E(()=>bvVai(5));await pg.waitForTimeout(400);
    ok(await E(()=>{const sc=document.querySelector('#benvenuto .bv-sc');return sc.scrollWidth<=sc.clientWidth&&document.documentElement.scrollWidth<=innerWidth;}),'320: ultima pagina del benvenuto senza nulla fuori schermo');
    await pg.screenshot({path:__dirname+'/out/novita-benvenuto-320.png'});await ctx.close();}
  ok(errs.length===0,'nessun errore JS '+errs.join(' | '));
  console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();
})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);process.exit(1);});
