// Recupero a minuti e secondi (Impostazioni e barra) e chiusura automatica degli esercizi completati
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
for(const theme of ['dark','light']){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],viewport:{width:393,height:1000},colorScheme:theme});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},scheda:[
  {id:'g1',nome:'Petto',esercizi:[{id:'e1',nome:'Panca',serie:2,rep:'8'},{id:'e2',nome:'Croci',serie:2,rep:'12',dropset:true},{id:'e3',nome:'Dip',serie:2,rep:'10'}]}],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 const ruota=async(id,m,sec,fine=true)=>{await pg.tap('#'+id);await W(450);
   await E(([m,sec])=>{document.getElementById('tp-m').scrollTop=m*34;document.getElementById('tp-s').scrollTop=sec*34;},[m,sec]);await W(300);
   if(fine){await pg.tap('#tpick [data-tp="ok"]');await W(350);}};
 // ── Impostazioni: recupero predefinito a minuti e secondi ──
 await E(()=>openSettings('allenamento'));await W(300);
 ok(await E(()=>document.getElementById('set-rest').textContent==='1:30'),'Recupero predefinito 90 s: pillola "1:30"');
 await pg.tap('#set-rest');await W(450);
 ok(await E(()=>document.getElementById('tpick').classList.contains('open')&&document.getElementById('tp-m').getAttribute('aria-valuenow')==='1'&&document.getElementById('tp-s').getAttribute('aria-valuenow')==='30'&&document.getElementById('tp-t').textContent==='Recupero'),'tocco sulla pillola: si aprono le rotelle su 1 min 30 s');
 ok(await E(()=>{const r=document.querySelector('#tp-s .tp-i.sel').getBoundingClientRect(),b=document.querySelector('.tp-band').getBoundingClientRect();return Math.abs((r.top+r.bottom)/2-(b.top+b.bottom)/2)<2;}),'il valore scelto sta esattamente nella fascia centrale');
 ok(await E(()=>['tp-m','tp-s'].every(id=>{const w=document.getElementById(id);w.scrollLeft=40;const cs=getComputedStyle(w);return w.scrollLeft===0&&cs.overflowX==='hidden'&&cs.touchAction==='pan-y';})),'le rotelle non si spostano di lato (solo su e giu\')');
 await E(()=>{document.getElementById('tp-s').scrollTop=34*45+12;});await W(400);
 ok(await E(()=>document.getElementById('tp-s').getAttribute('aria-valuenow')==='45'),'scorrendo la rotella dei secondi: si ferma su 45');
 const tr=await E(()=>{const a=document.querySelector('#tp-s .tp-i[data-v="45"]').style,b=document.querySelector('#tp-s .tp-i[data-v="47"]').style;return {a:a.transform,b:b.transform,ob:+b.opacity};});
 ok(/rotateX\(-?0(\.\d+)?deg\)/.test(tr.a)&&/rotateX\(-4\d/.test(tr.b)&&tr.ob<0.6,'effetto rotella: al centro diritto, lontano inclinato e sbiadito ('+tr.b+')');
 await pg.tap('#tp-s .tp-i[data-v="15"]');await W(700);
 ok(await E(()=>document.getElementById('tp-s').getAttribute('aria-valuenow')==='15'),'tocco su un numero: la rotella ci va (15)');
 await pg.focus('#tp-m');await pg.keyboard.press('ArrowDown');await W(500);await pg.keyboard.press('ArrowUp');await W(500);
 ok(await E(()=>document.getElementById('tp-m').getAttribute('aria-valuenow')==='1'),'frecce della tastiera: su e giu\' di un minuto');
 await pg.tap('#tpick [data-tp="ok"]');await W(350);
 ok(await E(()=>!document.getElementById('tpick').classList.contains('open')&&document.getElementById('set-rest').textContent==='1:15'&&document.getElementById('mo-settings').classList.contains('open')),'Fine: la pillola mostra 1:15, le Impostazioni restano aperte');
 // scrittura a mano: tocco sul numero al centro
 await pg.tap('#set-rest');await W(450);
 await pg.tap('#tp-m .tp-i.sel');await W(250);
 ok(await E(()=>document.activeElement.id==='tp-m-in'&&document.getElementById('tp-m-in').inputMode==='numeric'&&document.querySelector('#tp-m').parentNode.classList.contains('edit')),'tocco sul numero al centro dei minuti: si scrive (tastiera numerica)');
 if(theme==='dark')await pg.screenshot({path:__dirname+'/out/tp-scrivi.png'});
 await pg.keyboard.type('2');await W(250);
 ok(await E(()=>document.activeElement.id==='tp-s-in'&&document.getElementById('tp-m').getAttribute('aria-valuenow')==='2'),'scritto "2" nei minuti: passa da solo ai secondi');
 await pg.keyboard.type('4x5');await W(400);
 ok(await E(()=>document.getElementById('tp-s').getAttribute('aria-valuenow')==='45'&&document.activeElement.id!=='tp-s-in'),'scritto "45" nei secondi (le lettere sono ignorate): rotella su 45');
 await pg.tap('#tpick [data-tp="ok"]');await W(350);
 ok(await E(()=>document.getElementById('set-rest').textContent==='2:45'),'Fine: 2:45');
 await pg.tap('#set-rest');await W(450);await pg.tap('#tp-m .tp-i.sel');await W(200);await pg.keyboard.type('4');await W(200);
 ok(await E(()=>document.activeElement.id==='tp-s-in'&&document.getElementById('tp-m').getAttribute('aria-valuenow')==='4'),'"4" minuti: completo (massimo 15), passa subito ai secondi');
 await pg.keyboard.press('Escape');await W(350);
 await pg.tap('#set-rest');await W(450);await pg.tap('#tp-m .tp-i.sel');await W(200);await pg.keyboard.type('12');await W(200);await pg.keyboard.type('9');await W(100);
 await pg.tap('#tpick [data-tp="ok"]');await W(350);
 ok(await E(()=>document.getElementById('set-rest').textContent==='12:09'),'"12" minuti e "9" secondi confermati con Fine senza chiudere la tastiera: 12:09');
 await pg.tap('#set-rest');await W(450);await pg.tap('#tp-m .tp-i.sel');await W(200);await pg.keyboard.type('19');await W(200);await pg.keyboard.type('75');await W(300);
 await pg.tap('#tpick [data-tp="ok"]');await W(350);
 ok(await E(()=>document.getElementById('set-rest').textContent==='15:59'),'oltre i limiti (19 min, 75 s): diventa il massimo, 15:59');
 await pg.tap('#set-rest');await W(450);await pg.tap('#tp-s .tp-i.sel');await W(200);await pg.keyboard.type('3');await W(100);await pg.keyboard.press('Escape');await W(350);
 ok(await E(()=>document.getElementById('set-rest').textContent==='15:59'&&!document.getElementById('tpick').classList.contains('open')),'Esc mentre si scrive: niente cambia');
 await ruota('set-rest',1,15);
 await ruota('set-rest',3,0,false);await pg.tap('#tpick [data-tp="no"].sh-l');await W(350);
 ok(await E(()=>document.getElementById('set-rest').textContent==='1:15'),'Annulla: il valore non cambia');
 await ruota('set-rest',3,0,false);await pg.keyboard.press('Escape');await W(350);
 ok(await E(()=>document.getElementById('set-rest').textContent==='1:15'&&document.getElementById('mo-settings').classList.contains('open')),'Esc: chiude solo le rotelle (le Impostazioni restano)');
 await ruota('set-rest',3,0,false);await pg.mouse.click(200,40);await W(350);
 ok(await E(()=>document.getElementById('set-rest').textContent==='1:15'&&!document.getElementById('tpick').classList.contains('open')),'tocco fuori dal foglio: chiude senza cambiare');
 await pg.tap('#set-sh-l');await W(300);
 ok(await E(()=>!document.querySelector('#set-main .cell-v')&&document.querySelector('[data-id=allenamento] .cell-t').textContent==='Allenamento'),'tornati alle categorie: solo i nomi, nessun valore accanto');
 await pg.tap('#mo-settings .sh-r');await W(400);
 ok(await E(()=>S.settings.restTimer===75&&_lastPreset===75),'Salva: recupero predefinito 75 s, usato subito');
 await E(()=>openSettings('allenamento'));await W(300);
 await ruota('set-rest',0,5);await pg.tap('#mo-settings .sh-r');await W(300);
 ok(await E(()=>S.settings.restTimer===75&&document.getElementById('mo-settings').classList.contains('open')&&/almeno 10 secondi/.test(document.getElementById('notif').textContent)),'5 secondi: rifiutato con spiegazione, niente salvato');
 await ruota('set-rest',7,35);await pg.tap('#mo-settings .sh-r');await W(400);
 ok(await E(()=>S.settings.restTimer===455),'7 min 35 s: salvato (455 s)');
 // ── barra del recupero: pulsanti (predefinito) ──
 await E(()=>startSession('g1'));await W(300);
 ok(await E(()=>!!document.getElementById('rest-t')&&!document.querySelector('.rest-presets')&&!document.getElementById('rest-ms')),'di base: barra ferma su una riga, con il tempo da toccare');
 await pg.tap('#rest-t');await W(250);
 ok(await E(()=>!!document.querySelector('.rest-presets')&&document.getElementById('rest-t').getAttribute('aria-expanded')==='true'),'tocco sul tempo: compaiono i tempi veloci');
 await pg.tap('#rest-t');await W(250);
 ok(await E(()=>!document.querySelector('.rest-presets')),'secondo tocco: si richiudono');
 await E(()=>{cancelSession&&0;});
 // ── barra: minuti e secondi ──
 await E(()=>{minimizeSession();openSettings('allenamento');});await W(300);
 ok(await E(()=>document.querySelector('[data-restbar-opt="pulsanti"]').classList.contains('on')),'Impostazioni: "Pulsanti" selezionato di base');
 await pg.tap('[data-restbar-opt="minsec"]');await pg.tap('#mo-settings .sh-r');await W(300);
 ok(await E(()=>S.settings.restBar==='minsec'),'"Minuti e secondi" salvato');
 await E(()=>restoreSession());await W(300);
 ok(await E(()=>!!document.getElementById('rest-ms')&&!document.querySelector('.rest-presets')&&document.querySelector('#rest-ms .ms-v').textContent==='7:35'),'allenamento in corso: il tempo della barra (7:35) apre le rotelle, niente pulsanti veloci');
 await ruota('rest-ms',2,30);
 ok(await E(()=>_lastPreset===150&&document.querySelector('#rest-ms .ms-v').textContent==='2:30'),'scelto 2:30 nella barra: il prossimo recupero diventa 2:30');
 await ruota('rest-ms',0,0);
 ok(await E(()=>_lastPreset===5&&document.querySelector('#rest-ms .ms-v').textContent==='5 s'),'0:00 non e\' possibile: diventa 5 s');
 await ruota('rest-ms',1,0);
 await E(()=>restToggle());await W(1200);
 ok(await E(()=>_restRunning&&_restSec<=60&&_restSec>=58),'Avvia: il recupero scorre dal tempo scelto ('+await E(()=>_restSec)+' s)');
 await E(()=>restSkip());await W(200);
 // ── chiusura automatica degli esercizi completati ──
 const st=i=>E(i=>({chiuso:document.getElementById('sess-es-'+i).classList.contains('chiuso'),st:(document.querySelector('#sess-es-'+i+' .ex-st')||{}).textContent||''}),i);
 await E(()=>{updSet(0,0,'peso','60');updSet(0,0,'rep','8');toggleSet(0,0);restSkip();});await W(900);
 ok(!(await st(0)).chiuso,'una serie su due: resta aperto');
 await E(()=>{updSet(0,1,'peso','60');updSet(0,1,'rep','8');toggleSet(0,1);restSkip();});
 ok(!(await st(0)).chiuso,'ultima serie fatta: per un attimo resta aperto (si vede la spunta)');
 await W(900);
 let s0=await st(0);ok(s0.chiuso&&/Completato/.test(s0.st),'poi si chiude da solo: "Completato"');
 // riaperto a mano: resta aperto
 await pg.tap('#sess-es-0 .ex-tg');await W(900);
 ok(!(await st(0)).chiuso,'riaperto a mano: resta aperto');
 // drop ancora da fare: non si chiude finche' non e' finito anche il drop
 const ci=await E(()=>_sess.esercizi.findIndex(e=>e.nome==='Croci'));
 // un esercizio aperto alla volta (di base): riaprendo la Panca si e' chiuso Croci; lo si riapre toccandolo, come sul telefono
 await E(ci=>{if(_sess.esercizi[ci].chiuso)toggleEs(ci);},ci);await W(200);
 ok(!(await st(ci)).chiuso&&(await st(0)).chiuso,'uno alla volta: aperto Croci, la Panca si chiude');
 await E(ci=>{const e=_sess.esercizi[ci];e.serie[1].drops=[{peso:'',rep:'',completata:false}];renderSessionPage();
   [0,1].forEach(i=>{updSet(ci,i,'peso','15');updSet(ci,i,'rep','12');toggleSet(ci,i);});restSkip();},ci);await W(1000);
 ok(!(await st(ci)).chiuso,'ultima serie con drop ancora da fare: resta aperto (il drop non va nascosto)');
 await E(ci=>{updDrop(ci,1,0,'peso','10');updDrop(ci,1,0,'rep','10');toggleDrop(ci,1,0);restSkip();},ci);await W(1000);
 ok((await st(ci)).chiuso,'drop fatto: ora si chiude');
 // si sta scrivendo: non si chiude sotto le dita
 const di=await E(()=>_sess.esercizi.findIndex(e=>e.nome==='Dip'));
 await E(di=>{updSet(di,0,'peso','0');updSet(di,0,'rep','10');toggleSet(di,0,true);updSet(di,1,'peso','0');updSet(di,1,'rep','10');toggleSet(di,1,true);restSkip();esNota(di);},di);await W(1000);   // "Nota": si apre il campo e si scrive
 ok(!(await st(di)).chiuso,'completato mentre si scrive una nota: non si chiude');
 await E(()=>document.activeElement.blur());
 // interruttore spento
 await E(di=>{toggleSet(di,1);},di);await W(200);
 await E(()=>{minimizeSession();openSettings('allenamento');});await W(300);
 ok(await E(()=>document.getElementById('set-es-auto').checked&&document.getElementById('set-es-auto-row').style.display===''),'"Chiudi gli esercizi completati" attivo di base');
 await E(()=>{document.getElementById('set-es-auto').checked=false;saveSettings();restoreSession();});await W(300);
 await E(di=>{toggleSet(di,1,true);restSkip();},di);await W(1000);
 ok(!(await st(di)).chiuso,'spento: l\'esercizio completato resta aperto');
 // esercizi apribili spenti: la riga sparisce
 await E(()=>{minimizeSession();openSettings('allenamento');});await W(300);
 await pg.tap('#set-es-chiudibili');await W(150);
 ok(await E(()=>document.getElementById('set-es-auto-row').style.display==='none'),'"Esercizi da aprire e chiudere" spento: l\'opzione di chiusura automatica si nasconde');
 await pg.tap('#set-es-chiudibili');await W(150);
 ok(await E(()=>document.getElementById('set-es-auto-row').style.display===''),'riacceso: ricompare');
 await E(()=>closeMo());await W(300);
 ok(errs.length===0,'nessun errore JS ('+theme+') '+errs.join(' | '));
 await ctx.close();}
console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
