// Schermata di benvenuto: solo alla prima apertura (nessun dato salvato), mai a chi ha gia' dei dati.
// Pagine: come funziona, livello (v57, da scegliere), recupero, serie, settimana, i tuoi dati; "Crea la tua scheda" salva e apre il primo giorno, "Salta" (in ogni pagina) chiude.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{const b=await chromium.launch();
async function apri(theme,w,init){
  const ctx=await b.newContext({viewport:{width:w,height:w===320?568:844},colorScheme:theme});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  if(init)await ctx.addInitScript(init);
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(APP);await pg.waitForTimeout(800);return {ctx,pg,errs};
}
const visBv=pg=>pg.evaluate(()=>{const e=document.getElementById('benvenuto');return !e.hidden&&e.classList.contains('on');});
for(const theme of ['dark','light'])for(const w of [390,320]){
  const T=theme+' '+w+': ';
  // 1. prima apertura: si vede, niente esce dallo schermo, i pulsanti si raggiungono
  let {ctx,pg,errs}=await apri(theme,w);
  ok(await visBv(pg),T+'prima apertura: schermata di benvenuto');
  // 0. nel browser, prima di tutto: come installarla; non si salta, "Ho capito" dopo 6 secondi
  ok(await pg.evaluate(()=>_bvN===-1&&document.querySelector('#benvenuto .bv-pg.on').dataset.n==='-1'&&/Safari/.test(document.querySelector('#benvenuto .bv-pg.on').textContent)&&/Aggiungi alla schermata Home/.test(document.querySelector('#benvenuto .bv-pg.on').textContent)),T+'pagina "Installa" per prima (Safari, Condividi, Aggiungi alla schermata Home)');
  ok(await pg.evaluate(()=>{const b=document.getElementById('bv-avanti');return b.disabled&&/^Ho capito \(\d\)$/.test(b.textContent)&&getComputedStyle(document.getElementById('bv-salta')).visibility==='hidden'&&getComputedStyle(document.querySelector('.bv-dots')).visibility==='hidden';}),T+'senza Salta e pallini, "Ho capito" bloccato con i secondi');
  await pg.screenshot({path:__dirname+'/out/benvenuto-installa-'+theme+'-'+w+'.png'});
  if(theme==='dark'&&w===390){
    await pg.evaluate(()=>bvAvanti());await pg.waitForTimeout(200);
    ok(await pg.evaluate(()=>_bvN===-1),T+'prima dei 6 secondi non si va avanti');
    await pg.waitForTimeout(6300);
    ok(await pg.evaluate(()=>{const b=document.getElementById('bv-avanti');return !b.disabled&&b.textContent==='Ho capito';}),T+'dopo 6 secondi: "Ho capito"');
    await pg.click('#bv-avanti');await pg.waitForTimeout(350);
  }else await pg.evaluate(()=>bvVai(0));
  ok(await pg.evaluate(()=>_bvN===0&&getComputedStyle(document.getElementById('bv-salta')).visibility==='visible'),T+'poi "Come funziona", con Salta');
  ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.bv-sc').scrollWidth<=document.querySelector('.bv-sc').clientWidth),T+'niente fuori schermo di lato');
  ok(await pg.evaluate(()=>[...document.querySelectorAll('#benvenuto .bv-bt button')].every(x=>{const r=x.getBoundingClientRect();return r.bottom<=innerHeight&&r.height>=44;})),T+'Inizia e Salta visibili e grandi a sufficienza');
  await pg.screenshot({path:__dirname+'/out/benvenuto-'+theme+'-'+w+'.png'});
  ok(await pg.evaluate(()=>{const r=document.getElementById('bv-salta').getBoundingClientRect();return r.top>=0&&r.height>=44;}),T+'"Salta" in alto, raggiungibile');
  if(w===390){
    // 2. sei pagine: Continua / Indietro; le scelte restano tornando indietro; Inizia salva
    await pg.click('#bv-avanti');await pg.waitForTimeout(350);
    // il livello (v57): nessuno scelto di base, senza scelta non si va avanti e non si salta
    ok(await pg.evaluate(()=>_bvN===1&&document.querySelector('#benvenuto .bv-pg.on .bv-t').textContent==='Come vuoi iniziare?'&&document.querySelectorAll('.bv-dots i').length===6&&
      !document.querySelector('.bv-livopt.on')&&document.getElementById('bv-avanti').disabled&&getComputedStyle(document.getElementById('bv-salta')).visibility==='hidden'),T+'Continua: pagina del livello (6 pallini), nessuno scelto, Continua e Salta bloccati');
    await pg.screenshot({path:__dirname+'/out/benvenuto-'+theme+'-livello.png'});
    await pg.click('.bv-livopt[data-liv="avanzato"]');await pg.waitForTimeout(100);
    ok(await pg.evaluate(()=>!document.getElementById('bv-avanti').disabled&&getComputedStyle(document.getElementById('bv-salta')).visibility==='visible'&&document.querySelectorAll('.bv-livopt.on').length===1),T+'scelto Avanzato: Continua e Salta tornano');
    await pg.click('#bv-avanti');await pg.waitForTimeout(350);
    ok(await pg.evaluate(()=>_bvN===2&&document.querySelector('#benvenuto .bv-pg.on').dataset.n==='2'&&document.querySelector('#benvenuto .bv-pg.on .bv-t').textContent==='Il recupero'&&document.querySelectorAll('.bv-dots i.on').length===1),T+'Continua: pagina "Il recupero"');
    await pg.click('#bv-rest');await pg.waitForTimeout(400);
    ok(await pg.evaluate(()=>document.getElementById('tpick').classList.contains('open')),T+'il recupero si sceglie con le rotelle (sopra il benvenuto)');
    await pg.evaluate(()=>{_tpVai(document.getElementById('tp-m'),2,false);_tpVai(document.getElementById('tp-s'),0,false);});
    await pg.click('#tpick [data-tp="ok"]');await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>document.querySelector('.bv-fsopt[data-fs="0"]').getAttribute('aria-checked')==='true'),T+'di base: timer in alto');
    await pg.click('.bv-fsopt[data-fs="1"]');await pg.waitForTimeout(100);
    ok(await pg.evaluate(()=>document.querySelectorAll('.bv-fsopt.on').length===1),T+'una sola scelta');
    await pg.click('#bv-avanti');await pg.waitForTimeout(350);
    ok(await pg.evaluate(()=>_bvN===3&&document.querySelector('#benvenuto .bv-pg.on .bv-t').textContent==='Le serie'&&document.querySelector('.bv-spopt[data-sp="0"]').getAttribute('aria-checked')==='true'&&document.querySelector('.bv-esopt[data-es="1"]').getAttribute('aria-checked')==='true'),T+'pagina "Le serie": di base le segni tu, esercizi uno alla volta');
    await pg.click('.bv-esopt[data-es="0"]');await pg.waitForTimeout(100);
    ok(await pg.evaluate(()=>document.querySelectorAll('.bv-esopt.on').length===1&&document.querySelectorAll('.bv-spopt.on').length===1),T+'una sola scelta per gruppo');
    ok(await pg.evaluate(()=>{const sc=document.querySelector('.bv-sc'),c=[...document.querySelectorAll('#benvenuto .bv-pg.on .bv-opt')].pop().getBoundingClientRect();return c.bottom<=sc.getBoundingClientRect().bottom;}),T+'"Le serie": tutte le scelte si vedono senza scorrere');
    await pg.click('#bv-avanti');await pg.waitForTimeout(350);
    ok(await pg.evaluate(()=>_bvN===4&&document.getElementById('bv-avanti').textContent==='Continua'&&document.querySelector('.bv-opt[data-v="3"]').getAttribute('aria-checked')==='true'),T+'pagina "La tua settimana": 3 a settimana spuntato');
    await pg.click('#bv-ind');await pg.waitForTimeout(350);
    ok(await pg.evaluate(()=>_bvN===3&&document.querySelector('.bv-esopt.on').dataset.es==='0'),T+'Indietro: la scelta degli esercizi resta');
    await pg.click('#bv-ind');await pg.waitForTimeout(350);
    ok(await pg.evaluate(()=>_bvN===2&&minSecVal('bv-rest')===120&&document.querySelector('.bv-fsopt.on').dataset.fs==='1'),T+'Indietro: recupero e timer restano');
    await pg.click('#bv-avanti');await pg.waitForTimeout(350);
    await pg.click('#bv-avanti');await pg.waitForTimeout(350);
    await pg.click('.bv-opt[data-v="4"]');
    ok(await pg.evaluate(()=>document.querySelectorAll('.bv-gopt[aria-checked="true"]').length===1&&document.querySelector('.bv-gopt.on').dataset.v==='4'),T+'una sola scelta spuntata (4)');
    await pg.screenshot({path:__dirname+'/out/benvenuto-'+theme+'-settimana.png'});
    await pg.click('#bv-avanti');await pg.waitForTimeout(350);
    ok(await pg.evaluate(()=>{const p=document.querySelector('#benvenuto .bv-pg.on'),cr=document.getElementById('bv-acc-crea');
      return _bvN===5&&p.querySelector('.bv-t').textContent==='I tuoi dati'&&/anche senza account/.test(p.querySelector('.bv-s').textContent)&&
        p.querySelectorAll('.bv-p').length===3&&cr.offsetParent!==null&&cr.textContent==='Crea un account'&&document.getElementById('bv-acc-ok').offsetParent===null&&
        /più tardi, da Impostazioni › Account/.test(p.querySelector('.bv-acc-h').textContent)&&document.getElementById('bv-avanti').textContent==='Crea la tua scheda';}),
      T+'ultima pagina "I tuoi dati": account facoltativo, "Crea un account", si può fare dopo; pulsante "Crea la tua scheda"');
    await pg.screenshot({path:__dirname+'/out/benvenuto-'+theme+'-dati.png'});
    await pg.click('#bv-avanti');await pg.waitForTimeout(700);
    ok(!(await visBv(pg))&&await pg.evaluate(()=>document.getElementById('benvenuto').hidden),T+'"Crea la tua scheda" chiude la schermata');
    ok(await pg.evaluate(()=>curPage==='scheda'&&document.getElementById('mo-giorno').classList.contains('open')),T+'e apre la Scheda con il foglio "Nuovo giorno"');
    await pg.evaluate(()=>closeMo());await pg.waitForTimeout(300);
    const st=await pg.evaluate(()=>{const d=JSON.parse(localStorage.getItem('gymboard-v1'));const s=d.settings;return {r:s.restTimer,g:s.streakMinDays,f:'benvenuto' in s,lp:_lastPreset,fs:s.fullscreenOnRest,c:s.esChiudibili,a:s.esChiudiAuto,l:s.livello};});
    ok(st.r===120&&st.lp===120,T+'recupero 2:00 salvato e usato dal timer');
    ok(st.fs===true&&st.c===false,T+'timer a tutto schermo e esercizi tutti aperti salvati');
    ok(st.g===4,T+'4 allenamenti a settimana salvati');
    ok(st.l==='avanzato',T+'livello Avanzato salvato');
    ok(!st.f,T+'segno del benvenuto tolto');
    await pg.evaluate(()=>{S=null;load();bvMostra();});await pg.waitForTimeout(300);
    ok(!(await visBv(pg)),T+'alla riapertura non ricompare');
  }else{
    // 3. Salta (anche da una pagina interna): valori di base
    // 3. Salta senza livello scelto porta alla pagina del livello; poi Salta (anche da una pagina interna): valori di base
    await pg.click('#bv-salta');await pg.waitForTimeout(400);
    ok(await visBv(pg)&&await pg.evaluate(()=>_bvN===1&&document.getElementById('bv-avanti').disabled),T+'Salta senza livello: si va alla pagina del livello (da scegliere)');
    await pg.click('.bv-livopt[data-liv="principiante"]');await pg.waitForTimeout(100);
    for(let n=0;n<6;n++){await pg.evaluate(n=>bvVai(n),n);await pg.waitForTimeout(350);
      ok(await pg.evaluate(()=>{const sc=document.querySelector('#benvenuto .bv-sc');return sc.scrollWidth<=sc.clientWidth;}),T+'pagina '+(n+1)+': niente fuori schermo di lato');}
    ok(await pg.evaluate(()=>{bvVai(3);return [...document.querySelectorAll('#benvenuto .bv-es-av')].every(x=>x.offsetParent===null);}),T+'Principiante: niente scelta sull\'apertura degli esercizi');
    await pg.evaluate(()=>bvVai(2));await pg.waitForTimeout(300);
    await pg.click('#bv-salta');await pg.waitForTimeout(500);
    const st=await pg.evaluate(()=>{const d=JSON.parse(localStorage.getItem('gymboard-v1'));const s=d.settings;return {r:s.restTimer,g:s.streakMinDays,f:'benvenuto' in s,fs:s.fullscreenOnRest,c:s.esChiudibili!==false,a:s.esChiudiAuto!==false,l:s.livello};});
    ok(!(await visBv(pg))&&st.r===90&&st.g===3&&!st.f&&st.fs===false&&st.c&&st.a&&st.l==='principiante',T+'Salta: chiude e tiene i valori di base, livello Principiante');
    ok(await pg.evaluate(()=>document.body.classList.contains('liv-base')),T+'Principiante: l\'app nasconde le parti di Avanzato');
  }
  ok(errs.length===0,T+'nessun errore JS '+errs.join('|'));
  await ctx.close();
}
// 4. chi ha gia' dei dati (anche vecchi, senza programmi) non la vede
for(const [nome,dati] of [['dati attuali',{programmi:[{id:'p1',nome:'Mio',scheda:[]}],programmaAttivoId:'p1',sessioni:[],settings:{restTimer:60}}],['dati vecchi',{scheda:[],sessioni:[],settings:{restTimer:60}}]]){
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  await ctx.addInitScript(d=>{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('gymboard-v1',JSON.stringify(d));}},dati);
  const pg=await ctx.newPage();await pg.goto(APP);await pg.waitForTimeout(800);
  ok(!(await visBv(pg))&&await pg.evaluate(()=>!('benvenuto' in S.settings)),'utente con '+nome+': nessun benvenuto');
  ok(await pg.evaluate(()=>{const e=document.elementFromPoint(innerWidth/2,innerHeight/2);return !!e&&!e.closest('#benvenuto')&&getComputedStyle(document.getElementById('benvenuto')).display==='none';}),'utente con '+nome+': la schermata nascosta non copre i tocchi');
  await ctx.close();
}
// 4b. app aperta dall'icona della Home: niente pagina "Installa", si parte da "Come funziona"
{const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  await ctx.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{get:()=>true});});
  const pg=await ctx.newPage();await pg.goto(APP);await pg.waitForTimeout(800);
  ok(await visBv(pg)&&await pg.evaluate(()=>_bvN===0&&!document.getElementById('benvenuto').classList.contains('inst')),'app installata: subito "Come funziona", senza pagina Installa');
  await ctx.close();}
// 4c. passi dell'installazione: controllo a due voci iPhone / Android, all'inizio quello del telefono (dal computer iPhone);
//     si vedono solo i passi della voce scelta, e toccando l'altra voce si passa all'altro telefono
for(const [nome,ua,os] of [['iPhone','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1','ios'],
  ['Android','Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36','and'],['computer',null,'ios']]){
  for(const theme of ['dark','light']){
  const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:theme,...(ua?{userAgent:ua}:{})});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  const pg=await ctx.newPage();await pg.goto(APP);await pg.waitForTimeout(800);
  const stato=()=>pg.evaluate(()=>{const s=q=>{const e=document.querySelector(q);return !!e&&e.offsetParent!==null;};
    const sel=[...document.querySelectorAll('#benvenuto .bv-seg [role=tab]')].filter(t=>t.getAttribute('aria-selected')==='true').map(t=>t.dataset.os);
    return {ios:s('#bv-pan-ios'),and:s('#bv-pan-and'),seg:s('#benvenuto .bv-seg'),sel:sel.join(','),h:s('#bv-pan-ios .bv-avv')};});
  let v=await stato();
  ok(v.seg&&v.sel===os&&v.ios===(os==='ios')&&v.and===(os==='and')&&v.h===(os==='ios'),theme+' '+nome+': scelta iPhone/Android su '+(os==='ios'?'iPhone':'Android')+', solo quei passi');
  ok(await pg.evaluate(()=>{const sc=document.querySelector('.bv-sc');return sc.scrollWidth<=sc.clientWidth;}),theme+' '+nome+': niente fuori schermo di lato');
  await pg.screenshot({path:__dirname+'/out/benvenuto-installa-'+nome+'-'+theme+'.png'});
  const altro=os==='ios'?'and':'ios';
  await pg.click('#bv-os-'+altro);await pg.waitForTimeout(150);
  v=await stato();
  ok(v.sel===altro&&v.ios===(altro==='ios')&&v.and===(altro==='and'),theme+' '+nome+': toccando '+(altro==='ios'?'iPhone':'Android')+' si vedono i suoi passi');
  await ctx.close();}
}
// 5. dati illeggibili: niente benvenuto (si ripara, non e' una prima apertura)
{const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  await ctx.addInitScript(()=>{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('gymboard-v1','{rotto');}});
  const pg=await ctx.newPage();await pg.goto(APP);await pg.waitForTimeout(800);
  ok(!(await visBv(pg)),'dati illeggibili: nessun benvenuto');await ctx.close();}
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);process.exit(1);});
