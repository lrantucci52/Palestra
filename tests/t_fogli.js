// Fogli (Impostazioni, esercizio, circuito...): si chiudono trascinandoli verso il basso, come sull'iPhone
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({...devices['iPhone 15 Pro']});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await require('./scheda_prova').semina(pg);await pg.goto(APP);await pg.waitForTimeout(400);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
const cdp=await ctx.newCDPSession(pg);const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const trascina=async(x,y,dy,passi,ms)=>{await touch('touchStart',x,y);for(let i=1;i<=passi;i++){await touch('touchMove',x,y+dy*i/passi);await W(ms);}await touch('touchEnd');await W(500);};
const aperto=id=>E(id=>document.getElementById(id).classList.contains('open'),id);
const testa=id=>E(id=>{const r=document.querySelector('#'+id+' .sh-t').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};},id);
// 1. Impostazioni: dalla barra in alto, oltre la soglia -> si chiude (come Annulla)
await E(()=>{openSettings();document.getElementById('set-nome').value='Prova';});await W(400);
let h=await testa('mo-settings');
await trascina(h.x,h.y,40,4,30);
ok(await aperto('mo-settings')&&await E(()=>!document.querySelector('#mo-settings .mb2').style.transform),'trascinamento corto: il foglio torna al suo posto');
await trascina(h.x,h.y,260,10,25);
ok(!(await aperto('mo-settings'))&&await E(()=>S.settings.nome!=='Prova'),'trascinato in basso: Impostazioni chiuse, le modifiche non salvate (come Annulla)');
// 2. scatto veloce anche se corto
await E(()=>openSettings());await W(400);h=await testa('mo-settings');
await trascina(h.x,h.y,90,3,8);
ok(!(await aperto('mo-settings')),'scatto veloce verso il basso: si chiude');
// 3. contenuto scorso: il dito sul contenuto lo fa scorrere, non chiude
await E(()=>{openSettings('allenamento');});await W(400);
await E(()=>{document.querySelector('#mo-settings .mb2').scrollTop=200;});
const c=await E(()=>{const r=document.querySelector('#set-p-allenamento .cells:nth-of-type(3)')||document.querySelector('#set-p-allenamento .cells');const b=r.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+20};});
await trascina(c.x,c.y,200,8,25);
ok(await aperto('mo-settings'),'foglio non all\'inizio: trascinando il contenuto si scorre, non si chiude');
await E(()=>closeMo());await W(300);
// 4. avvisi (conferme): non si chiudono col gesto
await E(()=>askChoice('Prova','Messaggio',[{label:'Ok',kind:'',fn:null}]));await W(300);
const a=await E(()=>{const r=document.querySelector('#mo-choice .alert, #mo-choice > div').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+10};});
await trascina(a.x,a.y,250,8,25);
ok(await aperto('mo-choice'),'avvisi e conferme: il gesto non li chiude');
await E(()=>closeMo());await W(300);
// 5. foglio del circuito: dal ≡ si sposta l'esercizio, il foglio resta
await E(()=>{openCircuito(getScheda()[0].id,'');});await W(400);
const g=await E(()=>{const r=document.querySelectorAll('#ci-list .hw-grip')[0].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await trascina(g.x,g.y,120,6,30);await W(400);
ok(await aperto('mo-circuito'),'dal simbolo ≡ si sposta l\'esercizio: il foglio non si chiude');
// 6. dopo il gesto i tocchi non arrivano alla pagina sotto
await E(()=>closeMo());await W(400);
await E(()=>{openSettings();});await W(400);h=await testa('mo-settings');
await trascina(h.x,h.y,300,10,20);
ok(!(await aperto('mo-settings'))&&await E(()=>Date.now()<_sdBlockClick+500),'chiuso: per un attimo i tocchi sono ignorati (il dito che si alza non preme sotto)');
ok(errs.length===0,'nessun errore JS '+errs.join('|'));
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>console.log('INTERROTTO',e.message));
