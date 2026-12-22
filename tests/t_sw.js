// Service worker: cache completa, apertura offline, aggiornamento di versione
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const fs=require('fs');
const D=process.argv[2];
const V=+fs.readFileSync(D+'/sw.js','utf8').match(/var V = '(\d+)'/)[1],V2=V+1;
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  const U='http://localhost:8778/Palestra.html';
  await pg.goto(U);await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForTimeout(1500);
  const keys=await pg.evaluate(async()=>{const k=await caches.keys();const c=await caches.open(k[0]);return {names:k,urls:(await c.keys()).map(r=>r.url)};});
  ok(JSON.stringify(keys.names)==='["gymboard-v'+V+'"]','una sola cache: '+keys.names);
  const html=fs.readFileSync(D+'/Palestra.html','utf8');
  const refs=[...html.matchAll(/(?:href|src)="((?:css|js)\/[^"]+)"/g)].map(m=>m[1]).filter(r=>r.indexOf('js/lib/')!==0);   // Chart.js: controllato sotto
  // tutti i file delle cartelle css/ e js/ sono citati dalla pagina e sono in cache (un file nuovo dimenticato si nota)
  const nFile=fs.readdirSync(D+'/css').filter(f=>f.endsWith('.css')).length+fs.readdirSync(D+'/js').filter(f=>f.endsWith('.js')).length;
  ok(refs.length===nFile&&refs.every(r=>keys.urls.some(u=>u.endsWith('/'+r))),'in cache tutti i '+nFile+' file css/js, tutti citati da Palestra.html ('+refs.length+')');
  ok(['Palestra.html','manifest.webmanifest','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png'].every(f=>keys.urls.some(u=>u.endsWith('/'+f)))&&keys.urls.some(u=>u.endsWith('/js/lib/chart-4.5.1.umd.min.js')),'in cache pagina, manifest, icone e Chart.js ('+keys.urls.length+' file)');
  // dati di prova, poi OFFLINE
  await pg.evaluate(()=>{S.peso.push({data:'2026-12-02',kg:77.7});save();});
  await ctx.setOffline(true);
  await pg.reload();await pg.waitForTimeout(1200);
  const st=await pg.evaluate(()=>({ctrl:!!navigator.serviceWorker.controller,on:document.querySelector('.pg.on')&&document.querySelector('.pg.on').id,
    bg:getComputedStyle(document.body).backgroundColor,fns:['esc','load','renderHome','renderScheda','renderStorico','renderProgressi','startSession','circuitoHTML','_ntfySync','openSettings','importData'].every(f=>typeof window[f]==='function'),
    chart:typeof Chart,peso:S.peso.length,home:document.getElementById('pg-home').innerText.length}));
  ok(st.ctrl,'offline: pagina servita dal service worker');
  ok(st.on==='pg-home'&&st.home>50,'offline: Home visualizzata');
  ok(st.bg!=='rgba(0, 0, 0, 0)','offline: stili caricati (sfondo '+st.bg+')');
  ok(st.fns,'offline: tutti i file js caricati (funzioni presenti)');
  ok(st.chart==='function','offline: Chart.js dalla cache');
  ok(st.peso===1,'offline: dati conservati');
  await pg.evaluate(()=>{startSession(getScheda()[0]?getScheda()[0].id:null);});await pg.waitForTimeout(200);
  await pg.evaluate(()=>{_sess=null;document.getElementById('pg-session').classList.remove('on');clearAutoSave();});
  await pg.evaluate(()=>go('progressi'));await pg.waitForTimeout(300);
  await pg.goto(U+'?da=offline');await pg.waitForTimeout(800);
  ok(await pg.evaluate(()=>document.querySelector('.pg.on').id==='pg-home'),'offline: apertura anche con parametri nell\'indirizzo');
  await ctx.setOffline(false);
  // AGGIORNAMENTO: V=10 in sw.js e ?v=10 in Palestra.html, con una modifica visibile in un file
  fs.writeFileSync(D+'/sw.js',fs.readFileSync(D+'/sw.js','utf8').replace("var V = '"+V+"';","var V = '"+V2+"';"));
  fs.writeFileSync(D+'/Palestra.html',html.split('?v='+V+'"').join('?v='+V2+'"'));
  fs.appendFileSync(D+'/js/home.js','\nwindow.__NUOVA_VERSIONE=true;\n');
  await pg.reload();await pg.waitForTimeout(2500); // 1a apertura: versione in cache, aggiornamento in background
  await pg.reload();await pg.waitForTimeout(1500); // 2a apertura: versione nuova
  const k2=await pg.evaluate(async(V2)=>{const k=await caches.keys();const c=await caches.open('gymboard-v'+V2);return {names:k,n:(await c.keys()).filter(r=>r.url.endsWith('?v='+V2)).length};},V2);
  ok(JSON.stringify(k2.names)==='["gymboard-v'+V2+'"]','aggiornamento: cache nuova, quella vecchia eliminata ('+k2.names+')');
  ok(k2.n===nFile,'aggiornamento: tutti i '+nFile+' file css/js nuovi in cache ('+k2.n+')');
  ok(await pg.evaluate(()=>window.__NUOVA_VERSIONE===true),'aggiornamento: alla riapertura gira il codice nuovo');
  ok(await pg.evaluate(()=>S.peso.length===1),'aggiornamento: dati conservati');
  // AGGIORNAMENTO A META': un file dell'app non si scarica -> resta la versione completa in uso (anche offline)
  const V3=V2+1;
  fs.writeFileSync(D+'/sw.js',fs.readFileSync(D+'/sw.js','utf8').replace("var V = '"+V2+"';","var V = '"+V3+"';"));
  fs.writeFileSync(D+'/Palestra.html',fs.readFileSync(D+'/Palestra.html','utf8').split('?v='+V2+'"').join('?v='+V3+'"'));
  await ctx.route('**/js/allenamento.js?v='+V3,r=>r.fulfill({status:500,body:''}));
  await pg.reload();await pg.waitForTimeout(2500);
  const k3=await pg.evaluate(async()=>{const k=await caches.keys();const c=await caches.open(k[0]);return {names:k,n:(await c.keys()).length};});
  ok(JSON.stringify(k3.names)==='["gymboard-v'+V2+'"]'&&k3.n>=nFile,'download a meta\': la versione completa resta in cache, niente cache nuova incompleta ('+k3.names+', '+k3.n+' file)');
  await ctx.setOffline(true);await pg.reload();await pg.waitForTimeout(1500);
  ok(await pg.evaluate(()=>typeof startSession==='function'&&typeof circuitoHTML==='function'&&typeof _ntfySync==='function'&&S.peso.length===1),'e senza rete l\'app si apre completa (si puo\' iniziare l\'allenamento), dati conservati');
  await ctx.setOffline(false);
  // con la rete e l'aggiornamento che continua a non riuscire: i file nuovi del server (che non guarda ?v=) non devono
  // finire sotto i nomi vecchi (fino alla v63 si': pagina di prima con il codice nuovo)
  fs.appendFileSync(D+'/js/home.js','\nwindow.__MESCOLATA=true;\n');
  for(let i=0;i<3;i++){await pg.reload();await pg.waitForTimeout(1500);}
  ok(await pg.evaluate(()=>window.__MESCOLATA===undefined&&typeof startSession==='function'),'aggiornamento non riuscito e tre aperture con la rete: niente file nuovi con la pagina di prima');
  await ctx.unroute('**/js/allenamento.js?v='+V3);
  // PAGINA VECCHIA con file nuovi (subito dopo una pubblicazione il server puo' dare ancora la pagina di prima):
  // l'aggiornamento non si attiva, resta la versione completa in uso
  const V4=V3+1,htmlV2=fs.readFileSync(D+'/Palestra.html','utf8').split('?v='+V3+'"').join('?v='+V2+'"');
  fs.writeFileSync(D+'/sw.js',fs.readFileSync(D+'/sw.js','utf8').replace("var V = '"+V3+"';","var V = '"+V4+"';"));
  fs.writeFileSync(D+'/Palestra.html',htmlV2.split('?v='+V2+'"').join('?v='+V4+'"'));
  await ctx.route('**/Palestra.html*',r=>r.fulfill({status:200,contentType:'text/html',body:htmlV2}));
  await pg.reload();await pg.waitForTimeout(2500);
  const k4=await pg.evaluate(async()=>(await caches.keys()));
  ok(JSON.stringify(k4)==='["gymboard-v'+V2+'"]','pagina vecchia con i file nuovi: aggiornamento rimandato, resta la versione in uso ('+k4+')');
  await ctx.unroute('**/Palestra.html*');
  await ctx.setOffline(true);await pg.reload();await pg.waitForTimeout(1500);
  ok(await pg.evaluate(()=>typeof startSession==='function'&&typeof _ntfySync==='function'&&S.peso.length===1),'e offline l\'app si apre (prima restava ferma: pagina e file di versioni diverse)');
  await ctx.setOffline(false);
  ok(errs.filter(e=>!/ERR_INTERNET_DISCONNECTED|Failed to fetch|net::|status code 500|Failed to load resource|ServiceWorker|service worker/i.test(e)).length===0,'nessun errore JS'+(errs.length?' (rete: '+errs.join(' | ')+')':''));
  console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);
  await b.close();
})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);});
