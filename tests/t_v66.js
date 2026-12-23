// v66: ripetizioni con un numero o un intervallo (minimo e massimo), recupero scritto sempre con il suo tempo, serie e
// ripetizioni vuote all'inizio con la tastiera dei numeri, "Minimo e obiettivo raggiunto" disattivabile.
const {chromium}=require('./pw');const path=require('path');const FILE='file://'+path.join(__dirname,'..','Palestra.html');
let ok_=0,ko=0;const ok=(c,m)=>{if(c)ok_++;else{ko++;console.log('FAIL',m);}};
const gg=n=>{const d=new Date(Date.now()-n*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const fatto=(id,nome,rep,fatte,sid,g)=>({esercizioId:id,nome,presa:'',target:{serie:fatte.length,rep,repMode:'uniform'},serie:fatte.map(r=>({peso:50,rep:r,completata:true}))});
const DATI={programmi:[{id:'p1',nome:'P',scheda:[{id:'g1',nome:'Petto',esercizi:[
   {id:'e1',nome:'Panca',serie:3,rep:'8-10',recupero:0},{id:'e2',nome:'Croci',serie:3,rep:'12',recupero:120},
   {id:'e3',nome:'Dip',serie:3,rep:'8\u201310,8,max',repMode:'per_serie',recupero:0},
   {id:'e4',nome:'Plank',serie:2,rep:'max',warmupEnabled:true,warmupCount:1,warmupRep:'12-15'}]},{id:'g2',nome:'Gambe',esercizi:[]}]}],programmaAttivoId:'p1',
  sessioni:[{id:'s1',data:gg(3),schedaId:'g1',durata:40,esercizi:[fatto('e1','Panca','8-10',[8,9,8]),fatto('e2','Croci','12',[12,12,12])]}],peso:[],settings:{nome:'A',restTimer:90}};
(async()=>{
const b=await chromium.launch();
for(const [w,h,theme] of [[390,844,'dark'],[320,568,'light']]){
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,isMobile:true}),pg=await c.newPage(),T=w+' '+theme+': ',errs=[];
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(([d,t])=>{localStorage.setItem('gymboard-theme',t);if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(d));},[DATI,theme]);
 await pg.goto(FILE);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms),fin=()=>E(()=>document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}}));
 const V=id=>E(id=>document.getElementById(id).value,id),es=i=>E(i=>giornoById('g1').esercizi[i],i);
 const msg=()=>E(()=>{const n=document.getElementById('notif');return n.classList.contains('show')?n.textContent:'';});
 const attivo=()=>E(()=>{const a=document.activeElement;return a.id||a.getAttribute('aria-label')||'';});
 const riga=nome=>E(nome=>{const r=[...document.querySelectorAll('#gio-list .ex-row')].find(x=>x.querySelector('.row-t').textContent===nome);return r?r.querySelector('.row-s').textContent:'';},nome);
 const salva=async()=>{await pg.tap('#mo-esercizio [data-a="save-esercizio"]');await W(380);await fin();};
 const aperto=()=>E(()=>document.getElementById('mo-esercizio').classList.contains('open'));
 const intervallo=async()=>{await E(()=>document.getElementById('es-rep-int').closest('.cell').scrollIntoView({block:'center'}));await W(60);await pg.tap('.cell:has(#es-rep-int) .sw');await W(120);};
 const scrivi=async(sel,t)=>{await E(s=>{const x=document.querySelector(s);x.scrollIntoView({block:'center'});x.focus();x.select&&x.select();},sel);await pg.keyboard.press('Backspace');await pg.keyboard.type(t);};
 // niente fuori dal foglio, niente sovrapposto, campi da toccare grandi
 const foglio=async nome=>{const p=await E(()=>{const m=document.querySelector('#mo-esercizio .mb2'),R=m.getBoundingClientRect(),o=[];
   if(m.scrollWidth>m.clientWidth+1)o.push('scorre di lato');
   m.querySelectorAll('input:not([type=checkbox]):not([type=hidden]),select').forEach(x=>{const r=x.getBoundingClientRect();if(!r.width)return;
     if(r.left<R.left||r.right>R.right+.5)o.push('fuori: '+(x.id||x.getAttribute('aria-label')));if(x.classList.contains('fi')&&r.height<43)o.push('basso: '+x.id);
     const cs=getComputedStyle(x),cv=document.createElement('canvas').getContext('2d');cv.font=cs.font;
     const t=x.value||x.placeholder;if(x.tagName==='INPUT'&&(x.dataset.si||x.dataset.sx||/^es-rep|^es-serie/.test(x.id))&&cv.measureText(t).width>x.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)+.5)o.push('testo tagliato: '+t);});
   return o;});ok(!p.length,T+nome+': '+p.join('; '));};

 // ── 1. Esercizio nuovo: tutto vuoto, tastiera dei numeri, recupero con il suo tempo ──
 await E(()=>{go('scheda');openGiorno('g2');openEsercizio('g2','');});await W(300);await fin();
 ok(await V('es-serie')===''&&await V('es-rep')===''&&!await E(()=>document.getElementById('es-rep-int').checked),T+'nuovo: serie e ripetizioni vuote, un numero solo');
 ok(await E(()=>['es-serie','es-rep','es-rep-max','es-warmup-rep'].every(i=>document.getElementById(i).inputMode==='numeric')),T+'tastiera dei soli numeri in serie, ripetizioni, massimo e riscaldamento');
 ok(await E(()=>{const s=document.getElementById('es-recupero');return s.selectedOptions[0].textContent==='1:30'&&![...s.options].some(o=>/impostazioni/i.test(o.textContent));}),T+'recupero: 1:30, niente “Come nelle impostazioni”');
 ok(await E(()=>document.getElementById('es-rep-max').offsetWidth===0),T+'un numero solo: il massimo non si vede');
 await foglio('foglio nuovo');
 await scrivi('#es-nome','Pressa');await salva();
 ok(await aperto()&&await msg()==='Scrivi quante serie'&&await attivo()==='es-serie',T+'senza serie: lo dice sul campo ('+await msg()+')');
 await scrivi('#es-serie','4');await salva();
 ok(await aperto()&&await msg()==='Scrivi le ripetizioni'&&await attivo()==='es-rep',T+'senza ripetizioni: lo dice sul campo');
 await scrivi('#es-rep','a1-0,');ok(await V('es-rep')==='1'||await V('es-rep')==='10',T+'nel campo entrano solo cifre: '+await V('es-rep'));
 await scrivi('#es-rep','0');await salva();ok(await aperto()&&await msg()==='Scrivi le ripetizioni',T+'0 ripetizioni: non valide');
 await scrivi('#es-rep','10');await salva();
 let g2=await E(()=>giornoById('g2').esercizi);
 ok(!await aperto()&&g2.length===1&&g2[0].serie===4&&g2[0].rep==='10'&&g2[0].recupero===0,T+'salvato 4 × 10 (il recupero segue le impostazioni)');
 ok(await riga('Pressa')==='4 × 10, recupero 1:30',T+'nella Scheda: '+await riga('Pressa'));

 // ── 2. Intervallo ──
 await E(()=>openEsercizio('g2',''));await W(300);await scrivi('#es-nome','Affondi');await scrivi('#es-serie','3');
 await intervallo();
 ok(await E(()=>document.getElementById('es-rep-max').offsetWidth>40&&document.getElementById('es-rep').placeholder==='Min'&&document.getElementById('es-rep-max').placeholder==='Max'),T+'intervallo: due campi, Min e Max');
 await foglio('intervallo vuoto');
 await scrivi('#es-rep','8');await salva();
 ok(await aperto()&&await msg()==='Scrivi il minimo e il massimo delle ripetizioni'&&await attivo()==='es-rep-max',T+'manca il massimo: lo dice sul massimo');
 await scrivi('#es-rep-max','10');await foglio('intervallo scritto');await pg.screenshot({path:__dirname+'/out/v66-intervallo-'+theme+'-'+w+'.png'});await salva();
 ok(await E(()=>giornoById('g2').esercizi[1].rep==='8-10')&&/^3 × 8-10, recupero 1:30$/.test(await riga('Affondi')),T+'salvato 8-10: '+await riga('Affondi'));
 await E(()=>openEsercizio('g2',giornoById('g2').esercizi[1].id));await W(300);
 ok(await V('es-rep')==='8'&&await V('es-rep-max')==='10'&&await E(()=>document.getElementById('es-rep-int').checked),T+'riaperto: minimo 8, massimo 10');
 await scrivi('#es-rep','12');await salva();ok(await E(()=>giornoById('g2').esercizi[1].rep==='10-12'),T+'scritti al contrario: si scambiano (10-12)');
 await E(()=>openEsercizio('g2',giornoById('g2').esercizi[1].id));await W(300);await scrivi('#es-rep','12');await salva();
 ok(await E(()=>giornoById('g2').esercizi[1].rep==='12'),T+'minimo e massimo uguali: un numero solo');
 await E(()=>openEsercizio('g2',giornoById('g2').esercizi[1].id));await W(300);
 ok(!await E(()=>document.getElementById('es-rep-int').checked)&&await V('es-rep')==='12',T+'riaperto con un numero solo');
 await intervallo();await scrivi('#es-rep-max','15');await intervallo();await salva();
 ok(await E(()=>giornoById('g2').esercizi[1].rep==='12'),T+'intervallo spento prima di salvare: resta il numero');

 // ── 3. Serie per serie ──
 await E(()=>{openEsercizio('g2','');toggleEsAdv();const t=document.getElementById('es-rep-uniform-toggle');t.checked=false;toggleRepMode(t);});await W(300);
 ok(await E(()=>document.getElementById('es-rep-per-serie-wrap').textContent.trim()==='Scrivi prima quante serie'),T+'serie per serie senza serie: lo dice');
 await scrivi('#es-nome','Hack squat');await scrivi('#es-serie','2');
 ok(await E(()=>document.querySelectorAll('#es-rep-per-serie-wrap .rep-riga').length===2&&[...document.querySelectorAll('#es-rep-per-serie-wrap input')].every(x=>x.value===''&&x.inputMode==='numeric')),T+'due righe vuote, con la tastiera dei numeri');
 await scrivi('input[data-si="0"]','10');await salva();
 ok(await aperto()&&await msg()==='Scrivi le ripetizioni di ogni serie'&&await attivo()==='Serie 2, ripetizioni',T+'manca la seconda: lo dice lì');
 await intervallo();await foglio('serie per serie, intervallo');
 await scrivi('input[data-sx="0"]','12');await scrivi('input[data-si="1"]','6');await scrivi('input[data-sx="1"]','6');
 await E(()=>document.querySelector('#es-rep-per-serie-wrap').scrollIntoView({block:'center'}));await pg.screenshot({path:__dirname+'/out/v66-perserie-'+theme+'-'+w+'.png'});await salva();
 ok(await E(()=>{const e=giornoById('g2').esercizi[2];return e.rep==='10-12,6'&&e.repMode==='per_serie';})&&await riga('Hack squat')==='2 × 10-12, 6, recupero 1:30',T+'salvato 10-12 e 6: '+await riga('Hack squat'));
 await E(()=>openEsercizio('g2',giornoById('g2').esercizi[2].id));await W(300);
 ok(await E(()=>[...document.querySelectorAll('#es-rep-per-serie-wrap input')].map(x=>x.value).join()==='10,12,6,6'),T+'riaperto: 10–12 e 6–6');
 await E(()=>{const s=document.getElementById('es-serie');s.value='';onSerieChange();});ok(await E(()=>document.querySelectorAll('#es-rep-per-serie-wrap .rep-riga').length===2),T+'cancellando le serie per riscriverle le righe restano');
 await E(()=>closeMo());await W(300);

 // ── 4. Dati di prima: niente cambia salvando senza toccare ──
 for(const i of [0,1,2,3]){const p=await es(i);await E(i=>openEsercizio('g1',giornoById('g1').esercizi[i].id),i);await W(250);await salva();
   const d=await es(i),rep=String(p.rep).replace(/\u2013/g,'-');
   ok(!await aperto()&&d.rep===rep&&+d.recupero===(+p.recupero||0)&&(!p.warmupRep||d.warmupRep===p.warmupRep),T+p.nome+' aperto e salvato resta uguale: '+d.rep+', '+d.recupero+(d.warmupEnabled?', risc. '+d.warmupRep:''));}
 await E(()=>{closeMo();openGiorno('g1');});await W(300);
 ok(await riga('Croci')==='3 × 12, recupero 2 min'&&await riga('Panca')==='3 × 8-10, recupero 1:30',T+'recupero suo e predefinito, tutti e due scritti');
 // riscaldamento acceso senza ripetizioni
 await E(()=>{openEsercizio('g1','e1');toggleEsAdv();const c=document.getElementById('es-warmup');c.checked=true;toggleWarmupUI(c);});await W(250);
 ok(await V('es-warmup-rep')==='',T+'riscaldamento: ripetizioni vuote');await salva();
 ok(await aperto()&&await msg()==='Scrivi le ripetizioni del riscaldamento'&&await attivo()==='es-warmup-rep',T+'riscaldamento senza ripetizioni: lo dice');
 await E(()=>closeMo());await W(300);

 // ── 5. Recupero predefinito cambiato: chi non ne ha scelto un altro lo segue ──
 await E(()=>{S.settings.restTimer=100;_lastPreset=100;save();renderAll();});
 ok(await riga('Panca')==='3 × 8-10, recupero 1:40'&&await riga('Croci')==='3 × 12, recupero 2 min',T+'predefinito a 1:40: Panca lo segue, Croci no');
 await E(()=>openEsercizio('g1','e1'));await W(250);
 ok(await E(()=>document.getElementById('es-recupero').selectedOptions[0].textContent==='1:40'),T+'nel foglio 1:40, anche se non è nell’elenco');
 await pg.selectOption('#es-recupero','60');await salva();ok((await es(0)).recupero===60,T+'scelto 1 min: resta suo');
 await E(()=>openEsercizio('g1','e1'));await W(250);await pg.selectOption('#es-recupero','100');await salva();ok((await es(0)).recupero===0,T+'rimesso 1:40: segue di nuovo le impostazioni');
 await E(()=>{giornoById('g1').esercizi[1].recupero=100;openEsercizio('g1','e2');});await W(250);await salva();ok((await es(1)).recupero===100,T+'un tempo suo uguale al predefinito resta suo se non si tocca');
 await E(()=>{S.settings.restTimer=90;_lastPreset=90;giornoById('g1').esercizi[1].recupero=120;save();renderAll();closeMo();});

 // ── 6. In allenamento: commenti, matita, aggiunta ──
 await E(()=>startSession('g1'));await W(450);await fin();await E(()=>{_sess.esercizi.forEach(e=>{e.chiuso=false;});renderSessionPage();});
 const pill=i=>E(i=>{const x=document.getElementById('sess-es-'+i);return (x.querySelector('.ci-pill')?'min':'')+(x.querySelector('.can-inc')?'max':'');},i);
 ok(await pill(0)==='min'&&await pill(1)==='max',T+'Panca (8, 9, 8 su 8-10) minimo, Croci (12 su 12) obiettivo: '+await pill(0)+' '+await pill(1));
 await E(()=>{S.settings.commentiRip=false;renderSessionPage();});ok(await pill(0)===''&&await pill(1)===''&&await E(()=>document.querySelectorAll('#sess-es-0 .ultima-c').length===3),T+'spento: niente commenti, i numeri dell’ultima volta restano');
 await E(()=>{S.settings.commentiRip=true;renderSessionPage();});ok(await pill(0)==='min',T+'riacceso: torna');
 await E(()=>openSessEditEs(0));await W(300);
 ok(await V('es-rep')==='8'&&await V('es-rep-max')==='10'&&await E(()=>document.getElementById('es-recupero').selectedOptions[0].textContent==='1:30'),T+'matita: 8 e 10, recupero 1:30');
 await salva();ok(await E(()=>_sess.esercizi[0].recupero===0&&_sess.esercizi[0].target.rep==='8-10'),T+'matita senza toccare: niente cambia');
 await E(()=>openSessEditEs(0));await W(300);await pg.selectOption('#es-recupero','180');await scrivi('#es-rep','6');await salva();
 const voci=()=>E(()=>_aggiunte().map(a=>a.txt+'|'+a.sub));
 ok((await voci()).includes('Panca|Recupero: 1:30 → 3 min')&&(await voci()).includes('Panca|Ripetizioni: 8-10 → 6-10'),T+'da tenere: con i tempi veri: '+(await voci()).join(' / '));
 // recupero cambiato dalla barra: solo per l'esercizio in corso, gli altri tengono il loro; a fine allenamento si chiede
 await E(()=>{_esUltimo=_sess.esercizi[2];_sess.esercizi[2].chiuso=false;updateRestBar();restPreset(45);});await W(250);
 ok(await E(()=>_sess.esercizi.map((e,i)=>_recEs(i)).join()==='180,120,45,90'),T+'barra a 45 s: solo Dip: '+await E(()=>_sess.esercizi.map((e,i)=>_recEs(i)).join()));
 ok((await voci()).includes('Dip|Recupero: 1:30 → 45 s')&&!(await voci()).some(v=>/^Croci\|Recupero/.test(v)),T+'da tenere: Dip da 1:30 a 45 s, Croci no');
 await E(()=>openSessEditEs(2));await W(300);
 ok(await E(()=>document.getElementById('es-recupero').selectedOptions[0].textContent==='45 s'),T+'la matita dice 45 s');
 await pg.selectOption('#es-recupero','90');await salva();ok(await E(()=>_recEs(2)===90),T+'rimesso 1:30 con la matita');
 ok(!(await voci()).some(v=>/^Dip\|Recupero/.test(v)),T+'come nella scheda (1:30): non si chiede');
 await E(()=>{restPreset(60);restPreset(90);});ok(await E(()=>_sess.esercizi[2].recupero===0),T+'rimesso 1:30 dalla barra: come nella scheda');
 await E(()=>openFlyExercise());await W(350);await fin();
 ok(await V('es-serie')===''&&await V('es-rep')===''&&await E(()=>document.getElementById('es-recupero').selectedOptions[0].textContent==='1:30'),T+'aggiunto in corsa: vuoti, recupero 1:30');
 await scrivi('#es-nome','Pushup');await salva();ok(await aperto()&&await msg()==='Scrivi quante serie',T+'in corsa: senza serie lo dice');
 await scrivi('#es-serie','2');await intervallo();await scrivi('#es-rep','15');await scrivi('#es-rep-max','20');await salva();
 ok(await E(()=>{const e=_sess.esercizi[_sess.esercizi.length-1];return e.nome==='Pushup'&&e.serie.length===2&&e.target.rep==='15-20'&&e.recupero===0;}),T+'in corsa: 2 × 15-20');
 // serie in piu' in un esercizio con ripetizioni diverse: la riga nuova prende quelle dell'ultima
 await E(()=>{_sess.esercizi[2].target={serie:2,rep:'10,8',repMode:'per_serie'};openSessEditEs(2);});await W(300);
 ok(await E(()=>[...document.querySelectorAll('#es-rep-per-serie-wrap input[data-si]')].map(x=>x.value).join()==='10,8,8'),T+'terza serie come la seconda');
 await E(()=>{closeMo();_chiudiSessione();go('scheda');});await W(400);
 // un tempo scelto nella barra vale per quell'allenamento: il prossimo riparte da quello scritto nella Scheda
 await E(()=>{_lastPreset=45;startSession('g1');});await W(400);ok(await E(()=>_lastPreset===90&&_prossimoRec().sec===90),T+'allenamento dopo: il recupero riparte da 1:30');
 await E(()=>{_chiudiSessione();go('scheda');});await W(400);

 // ── 7. Impostazioni: l'interruttore, il suo esempio, Principiante ──
 await E(()=>openSettings('allenamento'));await W(400);await fin();
 ok(await E(()=>document.getElementById('set-commenti').checked&&document.getElementById('set-commenti').offsetParent!==null),T+'Impostazioni: acceso di base');
 await E(()=>document.querySelector('[data-id="commentiRip"]').click());await W(400);await fin();
 ok(await E(()=>/Minimo raggiunto/.test(document.getElementById('infpick').textContent)&&/Obiettivo raggiunto/.test(document.getElementById('infpick').textContent)),T+'ⓘ: l’esempio mostra i due commenti');
 await pg.screenshot({path:__dirname+'/out/v66-esempio-'+theme+'-'+w+'.png'});
 await E(()=>{_infChiudi();});await W(200);
 await E(()=>{closeMo();openSettings('allenamento');document.getElementById('set-commenti').checked=false;saveSettings();});await W(300);ok(await E(()=>S.settings.commentiRip===false&&!_commentiOn()),T+'spento e salvato');
 await E(()=>{closeMo();S.settings.livello='principiante';save();openSettings('allenamento');});await W(350);
 ok(await E(()=>document.getElementById('set-commenti').getBoundingClientRect().width>0||document.getElementById('set-commenti').closest('.cell').offsetHeight>0),T+'c’è anche con Principiante');
 await E(()=>closeMo());await W(300);

 // ── 8. Circuito: giri e ripetizioni si scrivono ──
 await E(()=>openCircuito('g2',''));await W(300);
 ok(await V('ci-giri')===''&&await E(()=>document.querySelector('.ci-v').inputMode==='numeric'),T+'circuito: giri vuoti, tastiera dei numeri');
 await E(()=>{document.querySelector('.ci-n').value='Burpees';saveCircuito();});await W(100);ok(await msg()==='Scrivi quanti giri',T+'senza giri: lo dice');
 await E(()=>{document.getElementById('ci-giri').value='3';saveCircuito();});await W(100);ok(await msg()==='Scrivi le ripetizioni di Burpees',T+'senza ripetizioni: lo dice (prima salvava 10)');
 await E(()=>{document.querySelector('.ci-v').value='12';saveCircuito();});await W(300);ok(await E(()=>{const c=giornoById('g2').esercizi.find(e=>e.tipo==='circuito');return c&&c.giri===3&&c.esercizi[0].rep==='12';}),T+'circuito salvato');
 ok(!errs.length,T+'nessun errore JS '+errs.join(' | '));
 await c.close();
}
await b.close();console.log('RISULTATO: '+ok_+' superati, '+ko+' falliti');process.exit(ko?1:0);
})().catch(e=>{console.log('INTERROTTO',e);process.exit(1);});
