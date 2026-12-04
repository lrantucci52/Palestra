// Barra in basso: pillola, scorrimento per pagina, tocco sulla pagina aperta, tastiera, volume unico
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 15 Pro']});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:require('fs').readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{if(localStorage.getItem('gymboard-v1'))return;const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
 const ss=[];for(let i=0;i<30;i++)ss.push({id:'s'+i,schedaId:'g'+(1+i%3),data:d(i*2+1),durata:60,esercizi:[{esercizioId:'e1',nome:'Panca Piana',serie:[{peso:60,rep:'8',completata:true,drops:[{peso:40,rep:'6',completata:true},{peso:30,rep:'5',completata:false}]},{peso:50,rep:'10',completata:true,warmup:true},{peso:70,rep:'5',completata:false}]}]});
 localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},sessioni:ss,peso:[{data:d(3),kg:80}]}));});
await pg.goto(APP);await pg.waitForTimeout(500);
const E=f=>pg.evaluate(f);// pillola: posizione e larghezza prese dalla voce della pagina aperta (_navPill); restituisce la pagina sotto la pillola
const I=()=>E(()=>{const bar=document.querySelector('.bn-items'),cs=getComputedStyle(bar),l=parseFloat(cs.getPropertyValue('--pl')),w=parseFloat(cs.getPropertyValue('--pw'));
  const it=[...bar.querySelectorAll('.bn-item')].find(n=>Math.abs(n.offsetLeft-l)<=1&&Math.abs(n.offsetWidth-w)<=1);return it?it.dataset.pg||it.dataset.a:'nessuna';});
ok(await I()==='home','pillola su Home all\'avvio');
await pg.tap('.bn-item[data-pg=progressi]');await pg.waitForTimeout(500);
ok(await I()==='progressi','pillola sotto Progressi');
const px=await E(()=>{const a=document.querySelector('.bn-item.on').getBoundingClientRect(),p=document.querySelector('.bn-items').getBoundingClientRect(),st=getComputedStyle(document.querySelector('.bn-items'),'::before');return [Math.round(a.left-p.left),Math.round(parseFloat(st.left)),Math.round(a.width),Math.round(parseFloat(st.width))];});
ok(Math.abs(px[0]-px[1])<=1&&Math.abs(px[2]-px[3])<=1,'la pillola e la voce attiva sono allineate ('+px+')');
// barra simmetrica: voci tutte larghe uguali con l'icona al centro; "Impostazioni" intera e staccata dai bordi
ok(await E(()=>{const it=[...document.querySelectorAll('.bn-item')],w=it.map(x=>x.getBoundingClientRect().width);
  return Math.max(...w)-Math.min(...w)<0.5&&it.every(x=>{const a=x.getBoundingClientRect(),c=x.querySelector('svg').getBoundingClientRect();return Math.abs((c.left+c.width/2)-(a.left+a.width/2))<0.5;});}),'barra simmetrica: voci della stessa larghezza, icone al centro');
ok(await E(()=>[...document.querySelectorAll('.bn-item span')].every(sp=>{const r=sp.getBoundingClientRect(),it=sp.closest('.bn-item').getBoundingClientRect();return r.left-it.left>=5&&it.right-r.right>=5&&sp.scrollWidth<=sp.clientWidth+1;})),'scritte della barra intere e staccate dai bordi');
await pg.tap('.bn-item[data-a=open-settings]');await pg.waitForTimeout(400);
ok(await I()==='progressi'&&await E(()=>document.getElementById('mo-settings').classList.contains('open')),'Impostazioni: si apre il foglio, la pillola resta sulla pagina');
await E(()=>closeMo());await pg.waitForTimeout(300);
// scorrimento ricordato per pagina
await pg.tap('.bn-item[data-pg=storico]');await pg.waitForTimeout(300);
await E(()=>window.scrollTo(0,900));await pg.waitForTimeout(200);
await pg.tap('.bn-item[data-pg=home]');await pg.waitForTimeout(300);
ok(await E(()=>scrollY)===0,'Home si apre dall\'inizio');
await pg.tap('.bn-item[data-pg=storico]');await pg.waitForTimeout(300);
ok(await E(()=>scrollY)===900,'tornando allo Storico lo ritrovi dove l\'avevi lasciato (900)');
// tocco sulla pagina gia' aperta: torna in cima
await pg.tap('.bn-item[data-pg=storico]');await pg.waitForTimeout(1200);
ok(await E(()=>scrollY)===0,'tocco su Storico gia\' aperto: torna in cima');
// tastiera
await pg.tap('#storico-search');await pg.waitForTimeout(400);
ok(await E(()=>document.body.classList.contains('kb-on')&&getComputedStyle(document.querySelector('.bot-nav')).pointerEvents==='none'),'scrivendo nella ricerca la barra si nasconde');
await E(()=>document.activeElement.blur());await pg.waitForTimeout(400);
ok(await E(()=>!document.body.classList.contains('kb-on')),'chiusa la tastiera la barra torna');
await pg.tap('.bn-item[data-pg=home]');await pg.waitForTimeout(300);
await pg.tap('#peso-quick');await pg.fill('#peso-quick','79,5'.replace(',','.'));await pg.waitForTimeout(200);
ok(await E(()=>document.body.classList.contains('kb-on')),'campo peso: barra nascosta');
await pg.tap('.wg-peso .hp-add .btn');await pg.waitForTimeout(500);
ok(await E(()=>!document.body.classList.contains('kb-on')),'Salva peso (il campo viene ridisegnato): la barra torna');
await E(()=>{openSettings();});await pg.waitForTimeout(400);
await E(()=>document.querySelector('#mo-settings [data-a=close-mo]').click());await pg.waitForTimeout(400);
ok(await E(()=>!document.body.classList.contains('kb-on')),'Impostazioni aperte e chiuse con Annulla: la barra resta');
// volume unico: serie 60x8 + drop 40x6 (fatto) ; drop non fatto, riscaldamento e serie non fatta esclusi = 480+240 = 720
await pg.tap('.bn-item[data-pg=storico]');await pg.waitForTimeout(300);
ok(await E(()=>document.querySelector('#storico-list .row .row-s').textContent.indexOf('720 kg')>=0),'Storico elenco: volume 720 kg (drop compresi)');
await E(()=>openStoricoDetail('s0'));await pg.waitForTimeout(300);
ok(await E(()=>document.querySelector('#storico-detail-content .sum-stats').textContent.indexOf('720')>=0),'Storico dettaglio: 720 kg');
await E(()=>closeMo());
ok(await E(()=>sessVolume(S.sessioni[0])===720),'calcolo unico: 720');
ok(errs.length===0,'nessun errore JS '+errs.join('|'));
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})();
