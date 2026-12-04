// Timer a schermo intero: riduzione con la freccia o trascinando verso il basso
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 15 Pro']});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:require('fs').readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90}}));});
await require('./scheda_prova').semina(pg);await pg.goto(APP);await pg.waitForTimeout(400);
const cdp=await ctx.newCDPSession(pg);
const touch=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const drag=async(x,y0,y1,ms)=>{await touch('touchStart',x,y0);const n=10;for(let i=1;i<=n;i++){await touch('touchMove',x,y0+(y1-y0)*i/n);await pg.waitForTimeout(ms/n);}await touch('touchEnd');};
const st=()=>pg.evaluate(()=>({ov:!!document.getElementById('rest-fs-overlay'),run:_restRunning,ex:_exTimers[0]&&_exTimers[0].running,tr:(document.getElementById('rest-fs-overlay')||{style:{}}).style.transform||''}));
await pg.evaluate(()=>{startSession('g1');updSet(0,0,'peso','60');toggleSet(0,0);openTimerFullscreen('ex',0);});await pg.waitForTimeout(500);
ok((await st()).ov,'schermo intero aperto');
// 1. trascinamento corto e lento: torna su
await drag(195,300,340,600);await pg.waitForTimeout(400);
let s=await st();ok(s.ov&&s.tr==='','1. trascinamento corto e lento: torna al suo posto ('+JSON.stringify(s)+')');
// 2. mentre si trascina il timer segue il dito
await touch('touchStart',195,300);await touch('touchMove',195,360);await touch('touchMove',195,420);
s=await st();ok(/translateY\(120px\)/.test(s.tr),'2. durante il trascinamento segue il dito ('+s.tr+')');
await touch('touchEnd');await pg.waitForTimeout(450);
s=await st();ok(!s.ov&&s.ex&&s.run,'3. lasciato a 120 px: si riduce, il recupero continua');
// 4. trascinamento veloce breve: si riduce
await pg.evaluate(()=>openTimerFullscreen('ex',0));await pg.waitForTimeout(500);
await drag(195,300,390,1500);await pg.waitForTimeout(450);
s=await st();ok(s.ov&&s.tr==='','4a. 90 px trascinati lentamente: torna al suo posto');
await touch('touchStart',195,300);for(const y of [325,350,375,390])await touch('touchMove',195,y);await touch('touchEnd');await pg.waitForTimeout(450);
s=await st();ok(!s.ov&&s.ex,'4b. colpetto veloce verso il basso (90 px): si riduce, recupero in corso');
// 5. trascinamento che parte dal pulsante Pausa: non mette in pausa
await pg.evaluate(()=>openTimerFullscreen('ex',0));await pg.waitForTimeout(500);
const tb=await pg.evaluate(()=>{const r=document.getElementById('rest-fs-toggle').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await drag(tb.x,tb.y,tb.y+250,300);await pg.waitForTimeout(450);
s=await st();ok(!s.ov&&s.ex,'5. trascinato partendo da "Pausa": si riduce e il recupero NON va in pausa');
// 6. tocco sulla freccia
await pg.evaluate(()=>openTimerFullscreen('ex',0));await pg.waitForTimeout(500);
await pg.tap('.fs-close');await pg.waitForTimeout(450);
s=await st();ok(!s.ov&&s.ex,'6. tocco sulla freccia: si riduce, recupero in corso');
// 7. i pulsanti funzionano ancora con un tocco normale
await pg.evaluate(()=>openTimerFullscreen('ex',0));await pg.waitForTimeout(500);
await pg.tap('#rest-fs-toggle');await pg.waitForTimeout(200);
s=await st();ok(s.ov&&!s.ex,'7. tocco su "Pausa": mette in pausa (schermo intero resta)');
await pg.tap('#rest-fs-toggle');await pg.waitForTimeout(200);
ok((await st()).ex,'7. tocco su "Riprendi": riparte');
// 8. salta: chiude e ferma
await pg.tap('.fs-skip');await pg.waitForTimeout(300);
s=await st();ok(!s.ov&&!s.ex&&!s.run,'8. "Salta il recupero": chiude e ferma il recupero');
// 9. la pagina sotto non scorre durante il trascinamento
await pg.evaluate(()=>{openTimerFullscreen('rest',-1);document.getElementById('pg-session').scrollTop=0;});await pg.waitForTimeout(500);
await touch('touchStart',195,500);await touch('touchMove',195,300);await touch('touchMove',195,100);await touch('touchEnd');await pg.waitForTimeout(400);
ok(await pg.evaluate(()=>document.getElementById('pg-session').scrollTop===0&&!!document.getElementById('rest-fs-overlay')),'9. trascinando verso l\'alto non succede niente (la pagina sotto non scorre)');
// 10. riaperto mentre sta ancora scendendo: si apre subito, un solo timer a schermo intero
await pg.evaluate(()=>{updSet(0,1,'peso','60');toggleSet(0,1);openTimerFullscreen('ex',0);});await pg.waitForTimeout(500);
await pg.evaluate(()=>{_fsDismiss();openTimerFullscreen('ex',0);});await pg.waitForTimeout(100);
ok(await pg.evaluate(()=>!!document.getElementById('rest-fs-overlay')&&document.querySelectorAll('[id=rest-fs-num]').length===1),'10. riaperto subito dopo averlo ridotto: si apre, nessun doppione');
await pg.waitForTimeout(400);
ok(await pg.evaluate(()=>document.querySelectorAll('.fs-ov').length===1&&document.getElementById('rest-fs-num').textContent===fmtSec(_exTimers[0].sec)),'10. dopo l\'animazione resta solo quello nuovo, che si aggiorna');
ok(errs.length===0,'nessun errore JS '+errs.join('|'));
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})();
