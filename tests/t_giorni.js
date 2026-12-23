// Scheda: riquadri dei giorni, giorno aperto con un tocco, riordino di giorni ed esercizi (≡ subito, oppure tenendo premuto)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
const ctx=await b.newContext({...devices['iPhone 15 Pro'],viewport:{width:393,height:1000},colorScheme:theme});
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
ok(d.ghost&&d.ind===1&&d.compact,'tenendo premuto il nome: intestazione che segue il dito, giorni in breve, riga di destinazione');
ok(await ordine()==='Giorno A,Giorno C,Giorno B','terzo giorno spostato al secondo posto ('+await ordine()+')');
ok(await pg.evaluate(()=>{const D=JSON.parse(localStorage.getItem('gymboard-v1'));return D.programmi.find(p=>p.id===D.programmaAttivoId).scheda.map(g=>g.nome).join(',');})==='Giorno A,Giorno C,Giorno B','ordine salvato');
ok(await pg.evaluate(()=>!document.querySelector('.sd-ghost')&&!document.querySelector('.sd-src')&&!document.getElementById('scheda-list').classList.contains('sd-compact')),'finito: niente fantasma, giorni di nuovo interi');
// 2. dal ≡: A in fondo, subito senza tenere premuto
d=await trascina('.day[data-id="g1"] .day-grip',{subito:true,verso:sotto('.day[data-id="g2"] .day-h')});
ok(d.ghost&&d.compact,'≡ del giorno: si trascina subito');
ok(await ordine()==='Giorno C,Giorno B,Giorno A','primo giorno spostato in fondo ('+await ordine()+')');
// 3. ≡ toccato senza spostare: nulla cambia e il giorno non si apre
const prima=await ordine(),aperto=()=>pg.evaluate(()=>document.getElementById('mo-giorno').classList.contains('open')?document.getElementById('g-id').value:'');
await trascina('.day[data-id="g1"] .day-grip',{subito:true});
ok(await ordine()===prima&&!await aperto(),'≡ toccato senza spostare: stesso ordine, nessun giorno aperto');
// 4. il riquadro: nome, quanti esercizi, quali, Inizia; il tocco apre quel giorno
ok(await pg.evaluate(()=>{const d=document.querySelector('.day[data-id="g1"]');return d.querySelector('.day-t').textContent==='Giorno A'&&d.querySelector('.day-s').textContent==='2 esercizi'&&d.querySelector('.day-es').textContent==='Panca, Croci'&&!!d.querySelector('.day-start')&&!document.querySelector('#scheda-list .ex-row');}),'riquadro: nome, 2 esercizi, i loro nomi, Inizia allenamento; niente righe degli esercizi');
await pg.screenshot({path:__dirname+'/out/giorni-elenco-'+theme+'.png'});
await pg.tap('.day[data-id="g1"] .day-tg');await W(450);
ok(await aperto()==='g1'&&await pg.evaluate(()=>[...document.querySelectorAll('#gio-list .ex-row')].map(r=>r.dataset.id).join()==='e1,e2'),'tocco sul giorno: si apre con i suoi esercizi soltanto');
await pg.screenshot({path:__dirname+'/out/giorni-aperto-'+theme+'.png'});
await pg.evaluate(()=>closeMo());await W(450);
// 5. tasto Invio sul nome (tastiera)
await pg.focus('.day[data-id="g3"] .day-tg');await pg.keyboard.press('Enter');await W(450);
ok(await aperto()==='g3','Invio sul nome: apre il giorno (accessibile da tastiera)');
await pg.evaluate(()=>closeMo());await W(450);
// 6. un giorno solo tra quelli in fondo: la riga "Aggiungi giorno"
await pg.evaluate(()=>document.querySelector('.day-new .row').scrollIntoView({block:'center'}));await W(150);
await pg.tap('.day-new .row');await W(500);
ok(await pg.evaluate(()=>document.getElementById('mo-giorno').classList.contains('open')&&document.getElementById('giorno-mo-title').textContent==='Nuovo giorno'&&document.activeElement.id==='g-nome'),'"Aggiungi giorno": giorno nuovo, pronto per scrivere il nome');
await pg.evaluate(()=>closeMo());await W(450);
// 7. esercizi, nel giorno aperto: dal ≡ subito, e tenendo premuto; il foglio resta fermo
await pg.evaluate(()=>openGiorno('g1'));await W(500);
const y0=await pg.evaluate(()=>document.querySelector('#mo-giorno .mb2').getBoundingClientRect().top);
await trascina('.ex-row[data-id="e1"] .grip',{subito:true,verso:sotto('.ex-row[data-id="e2"]')});
ok(await pg.evaluate(()=>giornoById('g1').esercizi.map(e=>e.nome).join(','))==='Croci,Panca','esercizio trascinato subito dal suo ≡');
await trascina('.ex-row[data-id="e1"]',{verso:sopra('.ex-row[data-id="e2"]')});
ok(await pg.evaluate(()=>giornoById('g1').esercizi.map(e=>e.nome).join(','))==='Panca,Croci','esercizio spostato tenendo premuto');
await trascina('.ex-row[data-id="e1"]',{verso:sotto('.ex-row[data-id="e2"]')});
ok(await pg.evaluate(()=>giornoById('g1').esercizi.map(e=>e.nome).join(','))==='Croci,Panca'&&await aperto()==='g1'&&await pg.evaluate(y=>document.querySelector('#mo-giorno .mb2').getBoundingClientRect().top===y,y0),'trascinato in giu’ tenendo premuto: si sposta l’esercizio, non il foglio');
await pg.evaluate(()=>{document.querySelector('[data-a=save-giorno]').click();});await W(500);
ok(!await aperto()&&await pg.evaluate(()=>document.querySelector('.day[data-id="g1"] .day-es').textContent)==='Croci, Panca','Salva: l’ordine nuovo si vede anche nel riquadro');
ok(errs.length===0,'nessun errore JS ('+theme+') '+errs.join(' | '));
await ctx.close();}
console.log(out.join('\n'));console.log('\nRISULTATO: '+pass+' superati, '+fail+' falliti');await b.close();})();
