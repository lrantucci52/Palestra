// Scheda: giorni apribili/chiudibili, riordino di giorni ed esercizi (≡ subito, oppure tenendo premuto)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({...devices['iPhone 15 Pro'],viewport:{width:393,height:1000},colorScheme:theme});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:require('fs').readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},scheda:[
 {id:'g1',nome:'Giorno A',colore:'#FF9F0A',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8'},{id:'e2',nome:'Croci',serie:3,rep:'8'}]},
 {id:'g2',nome:'Giorno B',colore:'#0A84FF',esercizi:[{id:'e3',nome:'Lat',serie:3,rep:'8'}]},
 {id:'g3',nome:'Giorno C',colore:'#30D158',esercizi:[{id:'e4',nome:'Squat',serie:3,rep:'8'}]}],sessioni:[],peso:[]}));});
await pg.goto(APP);await pg.waitForTimeout(400);
await pg.evaluate(()=>go('scheda'));await pg.waitForTimeout(300);
const cdp=await ctx.newCDPSession(pg);
const touch=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const W=ms=>pg.waitForTimeout(ms);
const ordine=()=>pg.evaluate(()=>getScheda().map(g=>g.nome).join(','));
const box=async sel=>pg.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.left+r.width*0.35,cx:r.left+r.width/2,y:r.top+r.height/2,top:r.top,bottom:r.bottom,h:r.height};},sel);
// trascina: parte da "da" (tenendo premuto o dal ≡), poi porta il centro della riga trascinata su "verso" (calcolato DOPO l'avvio)
const trascina=async(da,{subito=false,verso,shot=false}={})=>{
  const s=await box(da);const x=subito?s.cx:s.x;
  await touch('touchStart',x,s.y);await W(subito?60:600);
  const g=await pg.evaluate(()=>{const e=document.querySelector('.sd-ghost');if(!e)return null;const r=e.getBoundingClientRect();return {top:r.top,h:r.height};});
  let durante={ghost:!!g,ind:0,compact:false};
  if(g&&verso){
    const ty=await verso();const dy=ty-(g.top+g.h/2);const n=12;
    for(let i=1;i<=n;i++){await touch('touchMove',x,s.y+dy*i/n);await W(25);}
    durante=await pg.evaluate(()=>({ghost:!!document.querySelector('.sd-ghost'),ind:document.querySelectorAll('.sd-above,.sd-below').length,compact:document.getElementById('scheda-list').classList.contains('sd-compact')}));
    if(shot)await pg.screenshot({path:__dirname+'/out/giorni-drag-'+theme+'.png'});
  }
  await touch('touchEnd');await W(900);   // dopo il rilascio i tocchi sono ignorati per 0,7 s
  return durante;};
const sopra=sel=>async()=>{const r=await box(sel);return r.top+r.h*0.25;};
const sotto=sel=>async()=>{const r=await box(sel);return r.top+r.h*0.75;};
// 1. tenendo premuto il nome: C al secondo posto
let d=await trascina('.day[data-id="g3"] .day-tg',{verso:sopra('.day[data-id="g2"] .day-h'),shot:true});
ok(d.ghost&&d.ind===1&&d.compact,'tenendo premuto il nome: intestazione che segue il dito, giorni chiusi, riga di destinazione');
ok(await ordine()==='Giorno A,Giorno C,Giorno B','terzo giorno spostato al secondo posto ('+await ordine()+')');
ok(await pg.evaluate(()=>{const D=JSON.parse(localStorage.getItem('gymboard-v1'));return D.programmi.find(p=>p.id===D.programmaAttivoId).scheda.map(g=>g.nome).join(',');})==='Giorno A,Giorno C,Giorno B','ordine salvato');
ok(await pg.evaluate(()=>!document.querySelector('.sd-ghost')&&!document.querySelector('.sd-src')&&!document.getElementById('scheda-list').classList.contains('sd-compact')),'finito: niente fantasma, giorni di nuovo aperti');
// 2. dal ≡: A in fondo, subito senza tenere premuto
d=await trascina('.day[data-id="g1"] .day-grip',{subito:true,verso:sotto('.day[data-id="g2"] .day-h')});
ok(d.ghost&&d.compact,'≡ del giorno: si trascina subito');
ok(await ordine()==='Giorno C,Giorno B,Giorno A','primo giorno spostato in fondo ('+await ordine()+')');
// 3. ≡ toccato senza spostare: nulla cambia, i giorni tornano come prima (anche quelli chiusi dall'utente)
await pg.tap('.day[data-id="g2"] .day-tg');await W(350);
const prima=await ordine();
await trascina('.day[data-id="g1"] .day-grip',{subito:true});
ok(await ordine()===prima&&await pg.evaluate(()=>!document.querySelector('.day[data-id="g1"]').classList.contains('chiuso')&&document.querySelector('.day[data-id="g2"]').classList.contains('chiuso')),'≡ toccato senza spostare: stesso ordine, ogni giorno aperto o chiuso come prima');
await pg.tap('.day[data-id="g2"] .day-tg');await W(350);
// 4. tocco sul nome: chiude/apre, ricordato alla riapertura
const st=()=>pg.evaluate(()=>{const d=document.querySelector('.day[data-id="g1"]');return {c:d.classList.contains('chiuso'),list:[...d.querySelectorAll('.list>*')].filter(x=>x.offsetParent).map(x=>x.classList.contains('day-start')?'inizia':'riga').join(','),aria:d.querySelector('.day-tg').getAttribute('aria-expanded'),sal:!!(S.settings.giorniChiusi||{}).g1,mo:!!document.querySelector('.mo.open')};});
await pg.tap('.day[data-id="g1"] .day-tg');await W(350);
let c=await st();ok(c.c&&c.list==='inizia'&&c.aria==='false'&&c.sal&&!c.mo&&await ordine()===prima,'tocco sul nome: giorno chiuso, restano il titolo e Inizia allenamento');
await pg.screenshot({path:__dirname+'/out/giorni-chiuso-'+theme+'.png'});
// riapertura: l'app rilegge tutto dalla memoria come all'avvio (la ricarica della pagina con file:// in Chromium
// a volte perde la memoria locale: problema del browser di prova, non dell'app)
await pg.evaluate(()=>{S=null;load();go('scheda');});await W(300);
c=await st();ok(c.c&&c.list==='inizia','riaperta l\'app: il giorno resta chiuso');
await pg.tap('.day[data-id="g1"] .day-tg');await W(350);
c=await st();ok(!c.c&&c.list==='inizia,riga,riga,riga'&&c.aria==='true'&&!c.sal,'secondo tocco: giorno di nuovo aperto');
// 5. tasto Invio sul nome (tastiera): apre/chiude
await pg.focus('.day[data-id="g1"] .day-tg');await pg.keyboard.press('Enter');await W(200);
c=await st();ok(c.c,'Invio sul nome: chiude (accessibile da tastiera)');
await pg.keyboard.press('Enter');await W(200);
// 6. Modifica: apre il foglio, tenerlo premuto non sposta
const mod=await box('.day[data-id="g3"] .day-h .btn-tx');
await touch('touchStart',mod.cx,mod.y);await W(600);for(let i=1;i<=6;i++){await touch('touchMove',mod.cx,mod.y+i*30);await W(25);}await touch('touchEnd');await W(900);
ok(await ordine()===prima,'tenendo premuto Modifica il giorno non si sposta');
await pg.evaluate(()=>closeMo());await W(400);
await pg.tap('.day[data-id="g3"] .day-h .btn-tx');await W(400);
ok(await pg.evaluate(()=>document.getElementById('mo-giorno').classList.contains('open')&&document.getElementById('g-id').value==='g3'),'Modifica: apre il foglio del giorno');
await pg.evaluate(()=>closeMo());await W(400);
// 7. esercizi: dal ≡ subito, e tenendo premuto
await pg.evaluate(()=>document.querySelector('.ex-row[data-id="e1"]').scrollIntoView({block:'center'}));await W(200);   // lontano dai bordi, dove la pagina scorre da sola
await trascina('.ex-row[data-id="e1"] .grip',{subito:true,verso:sotto('.ex-row[data-id="e2"]')});
ok(await pg.evaluate(()=>giornoById('g1').esercizi.map(e=>e.nome).join(','))==='Croci,Panca','esercizio trascinato subito dal suo ≡');
await trascina('.ex-row[data-id="e1"]',{verso:sopra('.ex-row[data-id="e2"]')});
ok(await pg.evaluate(()=>giornoById('g1').esercizi.map(e=>e.nome).join(','))==='Panca,Croci','esercizio spostato tenendo premuto');
ok(await pg.evaluate(()=>!document.getElementById('scheda-list').classList.contains('sd-compact')),'spostando esercizi i giorni non si chiudono');
// 8. giorno chiuso: il suo ≡ funziona lo stesso
await pg.tap('.day[data-id="g3"] .day-tg');await W(350);
await trascina('.day[data-id="g3"] .day-grip',{subito:true,verso:sotto('.day[data-id="g1"] .day-h')});
ok(await ordine()==='Giorno B,Giorno A,Giorno C'&&await pg.evaluate(()=>document.querySelector('.day[data-id="g3"]').classList.contains('chiuso')),'giorno chiuso spostato in fondo: resta chiuso ('+await ordine()+')');
ok(errs.length===0,'nessun errore JS ('+theme+') '+errs.join(' | '));
await ctx.close();}
console.log(out.join('\n'));console.log('\nRISULTATO: '+pass+' superati, '+fail+' falliti');await b.close();})();
