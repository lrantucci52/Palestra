const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
const PESI=[[400,95],[200,92],[100,90.5],[40,89],[20,88.4],[3,87.6]];
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 15 Pro'],colorScheme:'light'});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(p=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,altezza:180},peso:p}));},PESI.map(([n,k])=>({data:d(n),kg:k})));
 await pg.goto(APP);await pg.waitForTimeout(500);
 await pg.evaluate(()=>{go('progressi');go('peso');});await pg.waitForTimeout(300);
 const E=(f,a)=>pg.evaluate(f,a);
 const st=()=>E(()=>{const s=document.querySelectorAll('#peso-page .stat')[1];return {v:s.querySelector('.stat-v').textContent,l:s.querySelector('.stat-l').textContent,cls:s.querySelector('.stat-v').className,
   per:(()=>{const x=document.getElementById('peso-per-sel');return x?x.options[x.selectedIndex].text:'';})(),punti:window._pesoChart?window._pesoChart.data.datasets[0].data.length:0};});
 let r=await st();ok(r.v==='−2,9 kg'&&r.l==='In 3 mesi'&&r.per==='Ultimi 3 mesi'&&r.punti===4,'predefinito 3 mesi: da 90,5 kg (pesata prima dell\'inizio) a 87,6 = −2,9 kg, 4 punti');
 const casi=[[30,'−1,4 kg','In 1 mese',3],[180,'−4,4 kg','In 6 mesi',5],[365,'−7,4 kg','In 1 anno',6],[0,'−7,4 kg','Dall\u2019inizio',6]];
 for(const [g,v,l,n] of casi){await E(g=>setPesoPeriodo(g),g);await pg.waitForTimeout(150);r=await st();ok(r.v===v&&r.l===l&&r.punti===n,`periodo ${l}: ${r.v} (${r.punti} punti nel grafico)`);}
 ok(await E(()=>JSON.parse(localStorage.getItem('gymboard-v1')).settings.pesoPeriodo===0),'il periodo scelto viene ricordato');
 ok(await E(()=>document.querySelectorAll('#peso-page .vol-btn').length===0&&document.querySelectorAll('#peso-per-sel option').length===6),'periodo: niente fila di pulsanti, un menu con i 6 periodi (si vede solo quello scelto)');
 await pg.selectOption('#peso-per-sel','180');await pg.waitForTimeout(200);r=await st();
 ok(r.per==='Ultimi 6 mesi'&&r.l==='In 6 mesi'&&await E(()=>S.settings.pesoPeriodo===180),'scelto dal menu "Ultimi 6 mesi": confronto aggiornato e ricordato');
 await E(()=>{S=null;load();go('progressi');go('peso');});await pg.waitForTimeout(300);r=await st();   // riapertura: l'app rilegge la memoria come all'avvio
 ok(r.per==='Ultimi 6 mesi','riaperta l\'app: resta "Ultimi 6 mesi"');
 await E(()=>setPesoPeriodo(0));await pg.waitForTimeout(150);
 // solo pesate recenti: data vera di partenza
 await E(()=>{S.peso=S.peso.filter(p=>p.data>=ymd(new Date(Date.now()-25*864e5)));setPesoPeriodo(90);});await pg.waitForTimeout(150);r=await st();
 ok(/^Dal \d+ \w+$/.test(r.l)&&r.v==='−0,8 kg','pesate piu\' recenti del periodo: "'+r.l+'" e la variazione reale ('+r.v+')');
 // obiettivo
 await E(()=>{S.peso=[];});await E(p=>{S.peso=p;},PESI.map(([n,k])=>({data:d(n),kg:k})));
 await E(()=>{openSettings();document.getElementById('set-peso-obiettivo').value='85';saveSettings();});await pg.waitForTimeout(300);
 await E(()=>setPesoPeriodo(90));await pg.waitForTimeout(200);r=await st();
 ok(r.cls.indexOf(' gn')>0,'obiettivo 85 kg e peso in calo: variazione in verde');
 ok(await E(()=>document.querySelector('.peso-ob .ob-label').textContent)==='Obiettivo 85 kgmancano 2,6 kg','"Obiettivo 85 kg, mancano 2,6 kg"');
 ok(await E(()=>Math.abs(parseFloat(document.querySelector('.peso-ob .ob-fill').style.width)-74)<=1),'barra: 74% del percorso da 95 a 85 kg');
 ok(await E(()=>window._pesoChart.data.datasets.length===2&&window._pesoChart.data.datasets[1].borderDash.length===2),'linea tratteggiata dell\'obiettivo nel grafico');
 await E(()=>{S.settings.pesoObiettivo=100;renderPesoPage();});r=await st();ok(r.cls.indexOf(' rd')>0,'obiettivo piu\' alto e peso in calo: variazione in rosso');
 await E(()=>{S.settings.pesoObiettivo=88;renderPesoPage();});ok(await E(()=>document.querySelector('.peso-ob .ob-label').textContent)==='Obiettivo 88 kgraggiunto','obiettivo superato: "raggiunto"');
 await E(()=>{openSettings();document.getElementById('set-peso-obiettivo').value='';saveSettings();});await pg.waitForTimeout(300);
 ok(await E(()=>!document.querySelector('.peso-ob')&&S.settings.pesoObiettivo===0),'obiettivo tolto: niente barra');
 await E(()=>{S.peso=[S.peso[0]];renderPesoPage();});
 ok(await E(()=>document.querySelectorAll('#peso-page .stat')[1].querySelector('.stat-v').textContent==='–'&&/almeno due pesate/.test(document.getElementById('peso-page').textContent)),'una sola pesata: variazione "–" e spiegazione al posto del grafico');
 // pesata in una data passata, data futura rifiutata, stesso giorno aggiornato
 await E(p=>{S.peso=p;S.settings.pesoPeriodo=90;renderPesoPage();},PESI.map(([n,k])=>({data:d(n),kg:k})));
 const past=d(50),fut=d(-2);
 await E(([v])=>{document.getElementById('peso-inp').value='89.7';document.getElementById('peso-data').value=v;addPeso();},[past]);
 ok(await E(v=>S.peso.some(p=>p.data===v&&p.kg===89.7),past)&&/Pesata del \d+ \w+ salvata/.test(await E(()=>document.getElementById('notif').textContent)),'pesata in un giorno passato: salvata con quella data ("'+await E(()=>document.getElementById('notif').textContent)+'")');
 ok(await E(()=>document.getElementById('peso-data').value===ymd(new Date())&&document.getElementById('peso-data').max===ymd(new Date())),'dopo il salvataggio la data torna a oggi, e non si puo\' scegliere il futuro');
 const n0=await E(()=>S.peso.length);
 await E(([v])=>{document.getElementById('peso-inp').value='80';document.getElementById('peso-data').value=v;addPeso();},[fut]);
 ok(await E(()=>S.peso.length)===n0&&/giorno passato/.test(await E(()=>document.getElementById('notif').textContent)),'data futura: rifiutata con spiegazione');
 await E(([v])=>{document.getElementById('peso-inp').value='90.2';document.getElementById('peso-data').value=v;addPeso();},[past]);
 ok(await E(v=>S.peso.filter(p=>p.data===v).length===1&&S.peso.find(p=>p.data===v).kg===90.2,past),'stesso giorno: la pesata viene aggiornata, non duplicata');
 // periodo personalizzato
 await E(()=>setPesoPeriodo(-1));await pg.waitForTimeout(150);
 ok(await E(()=>!!document.getElementById('peso-dal-inp')&&document.getElementById('peso-per-sel').value==='-1'&&document.getElementById('peso-per-sel').options[document.getElementById('peso-per-sel').selectedIndex].text==='Da un giorno'),'"Dal\u2026": compare il giorno da scegliere');
 await E(v=>setPesoDal(v),d(30));await pg.waitForTimeout(150);r=await st();
 ok(r.v==='−1,4 kg'&&/^Dal \d+ \w+$/.test(r.l),'dal giorno scelto (30 gg fa): dalla pesata di quel giorno o prima (89 kg) -> '+r.v+', "'+r.l+'"');
 await E(v=>setPesoDal(v),d(-3));ok(/giorno passato/.test(await E(()=>document.getElementById('notif').textContent)),'giorno futuro per il confronto: rifiutato');
 await E(()=>{S.settings.pesoDal='<img src=x onerror=alert(1)>';renderPesoPage();});
 ok(await E(()=>!document.querySelector('#peso-page img')),'data di confronto manomessa: ignorata, niente codice');
 for(const w of [320,375]){await pg.setViewportSize({width:w,height:800});await pg.waitForTimeout(150);
   ok(await E(()=>{const c=document.querySelector('#peso-page .card').getBoundingClientRect();return [...document.querySelectorAll('#peso-page .peso-in > *, #peso-page .peso-cf-r > *')].every(x=>{const r=x.getBoundingClientRect();return r.left>=c.left-1&&r.right<=c.right+1&&x.scrollWidth<=x.clientWidth+1;});}),w+'px: peso, data, Salva e i 6 periodi entrano senza uscire');}
 // ── Home: riquadro del peso, pesata di oggi senza cambiare pagina, apertura della pagina e ritorno ──
 await pg.setViewportSize({width:393,height:852});
 await E(()=>go('home'));await pg.waitForTimeout(200);
 const hp=()=>E(()=>({v:document.querySelector('.wg-peso .wg-num').textContent,m:(document.querySelector('.wg-peso .wg-m')||{}).textContent,s:[...document.querySelectorAll('.wg-peso .wg-pv .wg-s')].map(x=>x.textContent)}));
 let h=await hp();ok(h.v.startsWith('87,6kg')&&h.s[0]==='−1,4 kg in 1 mese','Home: ultima pesata e variazione dell\'ultimo mese ('+h.v+' / '+h.s.join(' / ')+')');
 await pg.fill('#peso-quick','5');await pg.click('.wg-peso .hp-add .btn');await pg.waitForTimeout(200);
 ok(await E(()=>!S.peso.some(p=>p.data===ymd(new Date())))&&/non valido/.test(await E(()=>document.getElementById('notif').textContent)),'Home: peso non valido rifiutato');
 await pg.fill('#peso-quick','86,9'.replace(',','.'));await pg.click('.wg-peso .hp-add .btn');await pg.waitForTimeout(300);
 h=await hp();ok(await E(()=>S.peso.find(p=>p.data===ymd(new Date())).kg===86.9&&curPage==='home'&&document.getElementById('peso-quick').value==='')&&h.v==='86,9kg'&&h.m==='oggi','Home: peso di oggi registrato restando nella Home ('+h.v+')');
 await E(()=>{openSettings();document.getElementById('set-peso-obiettivo').value='85';saveSettings();});await pg.waitForTimeout(300);
 h=await hp();ok(h.s[1]==='Mancano 1,9 kg all’obiettivo'&&await E(()=>!!document.querySelector('.wg-peso .hp-dv.gn')),'Home: quanto manca all\'obiettivo, variazione in verde ('+h.s.join(' / ')+')');
 await pg.tap('.wg-peso .wg-h');await pg.waitForTimeout(300);
 ok(await E(()=>curPage==='peso'&&document.getElementById('peso-back-l').textContent==='Home'&&document.querySelector('.bn-item.on').dataset.pg==='home'&&scrollY===0),'tocco sul riquadro: pagina Peso, Indietro = "Home", Home resta evidenziata in basso');
 await pg.tap('#pg-peso .nav-back');await pg.waitForTimeout(300);
 ok(await E(()=>curPage==='home'),'Indietro: di nuovo nella Home');
 await pg.tap('.bn-item[data-pg=progressi]');await pg.waitForTimeout(300);
 ok(await E(()=>document.querySelector('#prog-peso-link .row-val').textContent==='86,9 kg'),'Progressi: riga Peso corporeo con l\'ultima pesata');
 await pg.tap('#prog-peso-link .row');await pg.waitForTimeout(300);
 ok(await E(()=>curPage==='peso'&&document.getElementById('peso-back-l').textContent==='Progressi'&&document.querySelector('.bn-item.on').dataset.pg==='progressi'),'da Progressi: Indietro = "Progressi", Progressi evidenziata');
 await pg.tap('#pg-peso .nav-back');await pg.waitForTimeout(300);
 ok(await E(()=>curPage==='progressi'&&!!document.querySelector('#pg-progressi.on')),'Indietro: di nuovo in Progressi');
 await E(()=>{go('peso');});await pg.tap('.bn-item[data-pg=home]');await pg.waitForTimeout(300);
 ok(await E(()=>curPage==='home'&&!document.querySelector('#pg-peso.on')),'dalla pagina Peso la barra in basso porta alle altre pagine');
 await E(()=>{S.peso=[];save();go('home');});await pg.waitForTimeout(200);
 ok(await E(()=>/Nessuna pesata/.test(document.querySelector('.wg-peso').textContent)&&!!document.getElementById('peso-quick')),'nessuna pesata: messaggio e campo per registrare');
 ok(errs.length===0,'nessun errore JS '+errs.join('|'));
 console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
