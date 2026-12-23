// Fotografa tutte le schermate di una copia dell'app (per il confronto pixel per pixel prima/dopo la pulizia)
// (le foto vanno nella cartella indicata)
// uso: node p_snap.js <cartella app> <cartella foto>
const {chromium}=require('./pw');const fs=require('fs');const D=require('./schermate');
const APP=process.argv[2],OUT=process.argv[3];fs.mkdirSync(OUT,{recursive:true});
const chartSrc=fs.readFileSync(__dirname+'/../js/lib/chart-4.5.1.umd.min.js','utf8');
(async()=>{const b=await chromium.launch();const errsAll=[];let n=0;
 for(const theme of ['dark','light'])for(const W of [390,320]){
  const ctx=await b.newContext({viewport:{width:W,height:844},colorScheme:theme,hasTouch:true,deviceScaleFactor:1});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  await pg.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
  await pg.addInitScript(D.dati);
  await pg.goto('file://'+APP+'/Palestra.html');await pg.waitForTimeout(700);
  await pg.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'});
  const views=[...D.viste,...D.viste2];
  for(const [name,f] of views){
    await pg.evaluate(f).catch(e=>errs.push(name+': '+e.message));await pg.waitForTimeout(250);
    await pg.screenshot({path:`${OUT}/${theme}-${W}-${String(n%100).padStart(2,'0')}-${name}.png`,fullPage:false});n++;
  }
  errsAll.push(...errs.map(e=>theme+W+' '+e));await ctx.close();}
 console.log('foto:',n,'errori:',errsAll.length?errsAll:'nessuno');await b.close();})();
