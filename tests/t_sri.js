// Grafici dentro l'app (v64): Chart.js sta nel repository, la pagina non chiede nulla ad altri siti e, se il file non si
// carica, l'app resta utilizzabile. (Che il file sia identico all'originale lo controlla t_struttura.js.)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 for(const lbl of ['vero','mancante']){
  const ctx=await b.newContext(),fuori=[];const pg=await ctx.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));
  pg.on('request',r=>{if(/^https?:/.test(r.url()))fuori.push(r.url());});
  if(lbl==='mancante')await ctx.route('**/js/lib/**',r=>r.abort());
  await pg.goto(APP);await pg.waitForTimeout(800);
  const chart=await pg.evaluate(()=>typeof Chart);
  if(lbl==='vero'){ok(chart==='function'&&await pg.evaluate(()=>Chart.version)==='4.5.1','Chart.js 4.5.1 caricato dai file dell\'app');
    ok(fuori.length===0,'all\'apertura nessuna richiesta ad altri siti'+(fuori.length?' ('+fuori.join(' ')+')':''));}
  else{ok(chart==='undefined','file dei grafici mancante: Chart.js assente');
    await pg.evaluate(()=>go('progressi'));await pg.waitForTimeout(300);
    ok(errs.length===0&&await pg.evaluate(()=>document.querySelector('#pg-progressi.on')!==null),'l\'app resta utilizzabile anche senza grafici');}
  await ctx.close();}
 console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})();
