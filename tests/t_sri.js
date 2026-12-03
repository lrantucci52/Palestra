const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
const real=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 for(const [lbl,body] of [['vero',real],['alterato',real.replace('Chart.js v4.5.1','Chart.js v4.5.l')+'\nwindow.__evil=1;']]){
  const ctx=await b.newContext();let url='';
  await ctx.route('https://cdn.jsdelivr.net/**',r=>{url=r.request().url();r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body});});
  const pg=await ctx.newPage();const errs=[],cons=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>cons.push(m.text()));
  await pg.goto(APP);await pg.waitForTimeout(800);
  const r=await pg.evaluate(()=>({chart:typeof Chart,evil:!!window.__evil}));
  if(lbl==='vero'){ok(url.indexOf('chart.js@4.5.1/')>0,'richiesta la versione fissa 4.5.1');ok(r.chart==='function','file vero: Chart.js caricato');}
  else{ok(r.chart==='undefined'&&!r.evil,'file alterato: rifiutato, il suo codice NON viene eseguito');ok(cons.some(t=>/integrity|digest/i.test(t)),'il browser segnala l\'impronta non valida');
    await pg.evaluate(()=>go('progressi'));await pg.waitForTimeout(300);ok(errs.length===0&&await pg.evaluate(()=>document.querySelector('#pg-progressi.on')!==null),'l\'app resta utilizzabile anche senza grafici');}
  await ctx.close();}
 console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})();
