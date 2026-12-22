// v63: esercizi aggiunti durante l'allenamento. "Aggiungi esercizio" = Esercizio / Cardio / Stretching; ripetizioni di
// partenza 10 (non "8-10"); "Tieni nella scheda" scelto aggiungendo = voce gia' accesa nel riepilogo (anche cambiato con
// la matita); "Tieni tutte"; scelte ricordate (Indietro, bozza); "Togli dall'allenamento" con Annulla;
// la scheda cambia solo salvando, con lo stesso codice; niente dati in piu' nello Storico; niente fuori schermo
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 for(const [theme,w] of [['light',390],['dark',320]]){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],viewport:{width:w,height:w===320?568:844},colorScheme:theme});
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},scheda:[{id:'g1',nome:'Petto',esercizi:[
   {id:'e1',nome:'Panca',serie:3,rep:'8-10',recupero:120},{id:'e2',nome:'Croci',serie:3,rep:'12',recupero:60}]}],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);const T=theme+' '+w+': ';
 const fin=()=>E(()=>document.getAnimations().forEach(a=>a.finish()));
 const fuori=()=>E(()=>{var R=document.documentElement.clientWidth;return [...document.querySelectorAll('#pg-session *,.mo.open *')].filter(x=>x.offsetParent!==null&&x.getClientRects().length).filter(x=>{var r=x.getBoundingClientRect();return r.width>0&&(r.left<-0.5||r.right>R+0.5);}).map(x=>x.className||x.tagName).slice(0,3);});
 const scelte=()=>E(()=>[...document.querySelectorAll('#choice-acts button')].map(b=>b.textContent).join(','));
 const scegli=async t=>{await E(t=>[...document.querySelectorAll('#choice-acts button')].find(b=>b.textContent===t).click(),t);await W(350);await fin();};
 const voci=()=>E(()=>_aggCorrenti.map((a,i)=>a.txt+'|'+a.sub.replace(/\u00a0/g,' ')+'|'+document.getElementById('agg-'+i).checked));
 const foto=async n=>{await fin();await pg.screenshot({path:__dirname+'/out/incorsa-'+n+'-'+theme+'-'+w+'.png'});};

 // ── 0. Scheda: esercizio nuovo con serie e ripetizioni vuote (v66) ──
 await E(()=>{go('scheda');openEsercizio('g1','');});await W(300);
 ok(await E(()=>document.getElementById('es-rep').value===''&&document.getElementById('es-serie').value===''),T+'Scheda, esercizio nuovo: serie e ripetizioni vuote');
 await E(()=>closeMo());await W(250);

 await E(()=>startSession('g1'));await W(400);await fin();
 // ── 1. Aggiungi esercizio: scelta ──
 await pg.click('#pg-session .s-actions .bg2');await W(300);
 ok(await scelte()==='Esercizio,Cardio,Stretching,Annulla',T+'Aggiungi esercizio: Esercizio, Cardio, Stretching, Annulla');
 ok(await E(()=>document.getElementById('choice-title').textContent==='Aggiungi all’allenamento'),T+'titolo “Aggiungi all’allenamento”');
 await scegli('Annulla');ok(await E(()=>_sess.esercizi.length===2&&!document.querySelector('.mo.open')),T+'Annulla: niente aggiunto');

 // ── 2. Esercizio: 4 × 10, "Tieni nella scheda" acceso ──
 await pg.click('#pg-session .s-actions .bg2');await W(300);await scegli('Esercizio');
 ok(await E(()=>document.getElementById('es-mo-title').textContent==='Aggiungi esercizio'&&document.getElementById('es-rep').value===''&&document.getElementById('es-serie').value===''),T+'foglio: serie e ripetizioni vuote');
 ok(await E(()=>document.getElementById('es-plan-t').textContent==='Tieni nella scheda'&&!document.getElementById('es-save-to-plan').checked&&document.getElementById('es-del-btn').style.display==='none'),T+'riga “Tieni nella scheda” spenta, niente Elimina');
 ok(await E(()=>[...document.getElementById('es-superset').options].every(o=>!o.value||!_sess.esercizi[+o.value].tipo)),T+'superset: solo esercizi con i pesi');
 await pg.tap('#es-nome');await pg.keyboard.type('Dip');await pg.fill('#es-serie','4');await pg.fill('#es-rep','10');
 await E(()=>{var w=document.getElementById('es-save-plan-wrap');w.scrollIntoView({block:'center'});});await W(150);
 if(w===390)await foto('1-foglio');
 await pg.tap('#es-save-plan-wrap .sw');await W(150);
 await pg.tap('#mo-esercizio [data-a="save-esercizio"]');await W(400);await fin();
 ok(await E(()=>{var e=_sess.esercizi[2];return e.nome==='Dip'&&e.agg&&e.agg.tieni===true&&e.target.rep==='10'&&e.serie.length===4;}),T+'Dip aggiunto: 4 × 10, “Tieni nella scheda” ricordato');
 ok(await E(()=>giornoById('g1').esercizi.length===2),T+'la scheda non cambia subito');
 ok(await E(()=>{var n=document.getElementById('notif');return n.classList.contains('show')&&getComputedStyle(n).pointerEvents==='none';}),T+'il messaggio “Dip aggiunto” non ferma i tocchi (copriva “Aggiungi esercizio”)');

 // ── 3. Cardio ──
 await pg.click('#pg-session .s-actions .bg2');await W(300);await scegli('Cardio');
 ok(await E(()=>document.getElementById('mo-cardio').classList.contains('open')&&document.getElementById('cd-mo-title').textContent==='Nuovo cardio'&&!document.getElementById('cd-tieni-wrap').hidden&&!document.getElementById('cd-tieni').checked&&document.getElementById('cd-del').style.display==='none'),T+'Cardio: foglio “Nuovo cardio” con “Tieni nella scheda” spento');
 await pg.tap('#cd-nome');await pg.keyboard.type('Cyclette');await E(()=>{document.getElementById('cd-min').value='15';});
 await E(()=>document.activeElement.blur());await W(100);
 await pg.tap('#cd-tieni-wrap .sw');await W(120);
 if(w===390)await foto('2-cardio');
 await pg.tap('#mo-cardio [data-a="save-cardio"]');await W(400);await fin();
 ok(await E(()=>{var e=_sess.esercizi[3];return isCardio(e)&&e.nome==='Cyclette'&&e.minutiPrevisti===15&&e.agg.tieni===true&&e.agg.piano.tipo==='cardio'&&!e.chiuso;}),T+'Cyclette nell’allenamento, aperta, “Tieni” acceso');
 ok(await E(()=>!!document.querySelector('#sess-es-3 [data-a="togli-es"]')&&!document.querySelector('#sess-es-0 [data-a="togli-es"]')),T+'“Togli dall’allenamento” in fondo al cardio; gli esercizi con i pesi lo hanno nella matita');
 ok(await E(()=>giornoById('g1').esercizi.length===2),T+'scheda ancora uguale');
 // ── 4. Stretching (tieni spento), con un esercizio dall'elenco ──
 await pg.click('#pg-session .s-actions .bg2');await W(300);await scegli('Stretching');
 ok(await E(()=>document.getElementById('st-mo-title').textContent==='Nuovo stretching'&&!document.getElementById('st-tieni-wrap').hidden),T+'Stretching: foglio “Nuovo stretching”');
 ok(await E(()=>['st-mo-title','cd-mo-title','es-mo-title'].every(id=>{var h=document.getElementById(id);return h.scrollWidth<=h.clientWidth+1;})),T+'titoli dei fogli interi (anche a 320 px)');
 await E(()=>{var s=document.querySelector('#st-add select');s.value='Femorali';s.dispatchEvent(new Event('change'));});await W(150);
 if(w===390)await foto('3-stretching');
 await pg.tap('#mo-stretch [data-a="save-stretch"]');await W(400);await fin();
 ok(await E(()=>{var e=_sess.esercizi[4];return isStretch(e)&&e.nome==='Stretching'&&e.voci.length===1&&e.voci[0].nome==='Femorali'&&e.agg.tieni===false;}),T+'Stretching aggiunto con Femorali, “Tieni” spento');
 ok(await E(()=>!document.querySelector('.mo.open')),T+'fogli chiusi');
 await E(()=>{var b=document.querySelector('#sess-es-4 [data-a="toggle-stretch"]');b.click();});await W(200);
 ok(await E(()=>_sess.esercizi[4].completata),T+'stretching aggiunto: Segna tutto come fatto');
 ok((await fuori()).length===0,T+'allenamento: niente fuori schermo '+JSON.stringify(await fuori()));
 if(w===390||theme==='dark'){await E(()=>{var c=document.getElementById('sess-es-3');c.scrollIntoView({block:'start'});});await foto('4-allenamento');}

 // ── 5. Matita su Dip: scelta ricordata e cambiabile; Togli dall'allenamento nel foglio ──
 await E(()=>openSessEditEs(2));await W(300);
 ok(await E(()=>document.getElementById('es-plan-t').textContent==='Tieni nella scheda'&&document.getElementById('es-save-to-plan').checked),T+'matita su Dip: “Tieni nella scheda” acceso');
 ok(await E(()=>{var d=document.getElementById('es-del-btn');return d.style.display===''&&d.textContent==='Togli dall’allenamento';}),T+'matita su Dip: “Togli dall’allenamento”');
 await E(()=>{document.getElementById('es-save-to-plan').checked=false;saveEsercizio();});await W(300);
 ok(await E(()=>_sess.esercizi[2].agg.tieni===false&&giornoById('g1').esercizi.length===2),T+'spento con la matita: ricordato, scheda invariata');
 await E(()=>{openSessEditEs(2);document.getElementById('es-save-to-plan').checked=true;saveEsercizio();});await W(300);
 ok(await E(()=>_sess.esercizi[2].agg.tieni===true),T+'riacceso con la matita');
 await E(()=>openSessEditEs(0));await W(300);
 ok(await E(()=>document.getElementById('es-plan-t').textContent==='Salva anche nella scheda'&&!document.getElementById('es-save-to-plan').checked&&document.getElementById('es-del-btn').textContent==='Togli dall’allenamento'),T+'matita su Panca (della scheda): “Salva anche nella scheda” e, dalla v65, “Togli dall’allenamento”');
 await E(()=>closeMo());await W(250);
 await E(()=>{openEsercizio('g1','e1');});await W(250);
 ok(await E(()=>document.getElementById('es-del-btn').textContent==='Elimina esercizio'),T+'Scheda: il pulsante torna “Elimina esercizio”');
 await E(()=>closeMo());await W(250);

 // ── 6. Togli dall'allenamento: senza serie subito, con Annulla; con serie fatte chiede ──
 await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Sbagliato';document.getElementById('es-serie').value='4';document.getElementById('es-rep').value='10';document.getElementById('es-superset').value='1';saveEsercizio();});await W(300);
 ok(await E(()=>_sess.esercizi[5].supersetGroup&&_sess.esercizi[1].supersetGroup===_sess.esercizi[5].supersetGroup),T+'aggiunto in superset con Croci');
 await E(()=>{openSessEditEs(5);});await W(250);await E(()=>document.getElementById('es-del-btn').click());await W(350);
 ok(await E(()=>_sess.esercizi.length===5&&!_sess.esercizi.some(x=>x.nome==='Sbagliato')&&!_sess.esercizi[1].supersetGroup&&!document.querySelector('.mo.open')),T+'Togli: tolto subito, Croci non piu’ in superset');
 ok(await E(()=>/Sbagliato/.test(document.getElementById('undo-msg').textContent)),T+'Annulla offerto');
 await E(()=>doUndo());await W(250);
 ok(await E(()=>_sess.esercizi[5]&&_sess.esercizi[5].nome==='Sbagliato'&&_sess.esercizi[1].supersetGroup===_sess.esercizi[5].supersetGroup),T+'Annulla: rimesso al suo posto, di nuovo in superset');
 await E(()=>{updSet(5,0,'peso','20');updSet(5,0,'rep','10');toggleSet(5,0);restSkip();});await W(200);
 await E(()=>togliEs(5));await W(300);
 ok(await E(()=>document.getElementById('mo-confirm').classList.contains('open')&&document.getElementById('confirm-title').textContent==='Togliere “Sbagliato”?'&&document.getElementById('confirm-ok').classList.contains('destructive')),T+'con una serie fatta: chiede prima (“Togli” in rosso)');
 await E(()=>document.querySelector('#mo-confirm .btn-cancel, #mo-confirm [data-a="close-mo"], #confirm-no')?.click());await W(250);
 if(await E(()=>document.getElementById('mo-confirm').classList.contains('open')))await E(()=>closeMo());
 ok(await E(()=>_sess.esercizi.length===6),T+'Annulla della domanda: resta');
 await E(()=>togliEs(5));await W(250);await E(()=>document.getElementById('confirm-ok').click());await W(300);
 ok(await E(()=>_sess.esercizi.length===5),T+'confermato: tolto');
 // cardio aggiunto: Togli dalla sua scheda (poi Annulla)
 await E(()=>document.querySelector('#sess-es-3 [data-a="togli-es"]').click());await W(300);
 ok(await E(()=>_sess.esercizi.length===4&&!_sess.esercizi.some(isCardio)),T+'cardio aggiunto tolto dalla sua scheda');
 await E(()=>doUndo());await W(250);
 ok(await E(()=>isCardio(_sess.esercizi[3])&&_sess.esercizi[3].agg.tieni===true),T+'Annulla: cardio rimesso con la sua scelta');

 // ── 7. Riepilogo ──
 await E(()=>{updSet(0,0,'peso','80');updSet(0,0,'rep','8');toggleSet(0,0);updSet(2,0,'peso','30');updSet(2,0,'rep','10');toggleSet(2,0);toggleCardio(3);restSkip();});await W(200);
 await E(()=>{_aggiungiSerie(1,false);});   // Croci: 4 serie (voce spenta)
 await E(()=>endSession());await W(450);await fin();
 const v=await voci();console.log('     voci:',JSON.stringify(v));
 ok(v.includes('Dip|Esercizio aggiunto, 4 serie|true')&&v.includes('Cyclette|Cardio aggiunto, 15 min|true')&&v.includes('Stretching|Stretching aggiunto, 1 esercizio|false')&&v.includes('Croci|Serie: 3 → 4|false'),T+'voci: Dip e Cyclette accese (scelta fatta aggiungendoli), Stretching e Croci spente');
 const tt=()=>E(()=>document.getElementById('tieni-tutte').checked);
 ok(await E(()=>{var t=document.getElementById('tieni-tutte'),c=t.closest('.cell');return c===c.parentNode.firstElementChild&&c.textContent==='Tieni tutte'&&!t.checked;}),T+'“Tieni tutte” in cima, spento (non sono tutte accese)');
 await E(()=>{document.getElementById('agg-h').scrollIntoView({block:'start'});});await W(150);
 await foto('5-riepilogo');
 await pg.tap('label.sw:has(#tieni-tutte)');await W(200);
 ok((await voci()).every(x=>x.endsWith('|true'))&&await tt(),T+'Tieni tutte: tutte accese');
 await foto('6-tutte');
 await E(()=>document.getElementById('tieni-tutte').click());await W(150);
 ok((await voci()).every(x=>x.endsWith('|false'))&&!(await tt()),T+'Tieni tutte spento: tutte spente');
 await E(()=>{_aggCorrenti.forEach((a,i)=>{document.getElementById('agg-'+i).click();});});await W(150);
 ok(await tt(),T+'accese tutte a mano: “Tieni tutte” si accende da solo');
 // spengo solo Croci a mano
 await E(()=>{var i=_aggCorrenti.findIndex(a=>a.txt==='Croci');var c=document.getElementById('agg-'+i);c.click();});await W(150);
 ok(!(await tt()),T+'una spenta a mano: “Tieni tutte” si spegne');
 // Indietro e di nuovo Fine: le scelte restano
 await E(()=>closeMo());await W(300);await E(()=>endSession());await W(400);
 const v2=await voci();
 ok(v2.includes('Croci|Serie: 3 → 4|false')&&v2.includes('Stretching|Stretching aggiunto, 1 esercizio|true')&&v2.includes('Dip|Esercizio aggiunto, 4 serie|true'),T+'Indietro e Fine: le scelte restano');
 // bozza: chiusa e ripresa l'app, le scelte restano
 await E(()=>{closeMo();quickSaveSession();});await W(200);
 ok(await E(()=>{var d=JSON.parse(localStorage.getItem('gymboard-active'));var s=d.sess||d;return JSON.stringify(s).indexOf('"agg"')>=0&&!Object.keys(s.aggOn||{}).length;}),T+'bozza: scelte salvate (Croci spenta = nessuna voce in aggOn)');
 await E(()=>{_sess=null;document.getElementById('pg-session').classList.remove('on');S=null;load();_checkRecovery();});await W(300);
 await E(()=>document.getElementById('rec-yes').click());await W(500);await fin();
 await E(()=>endSession());await W(400);
 const v3=await voci();
 ok(JSON.stringify(v3)===JSON.stringify(v2),T+'allenamento ripreso: stesse scelte '+JSON.stringify(v3));
 ok((await fuori()).length===0,T+'riepilogo: niente fuori schermo');

 // ── 8. Salva: scheda aggiornata ──
 const ids=await E(()=>({dip:_sess.esercizi.find(x=>x.nome==='Dip').esercizioId,cy:_sess.esercizi.find(isCardio).esercizioId,st:_sess.esercizi.find(isStretch).esercizioId}));
 await pg.click('[data-a="save-session"]');await W(500);
 const g=await E(()=>JSON.parse(JSON.stringify(giornoById('g1'))));
 const D=g.esercizi.find(x=>x.nome==='Dip'),C=g.esercizi.find(x=>x.tipo==='cardio'),ST=g.esercizi.find(x=>x.tipo==='stretching'),CR=g.esercizi.find(x=>x.nome==='Croci');
 ok(D&&D.id===ids.dip&&D.serie===4&&D.rep==='10'&&D.warmupEnabled===false,T+'scheda: Dip 4 × 10, stesso codice');
 ok(C&&C.id===ids.cy&&C.nome==='Cyclette'&&C.minuti===15,T+'scheda: Cyclette 15 min, stesso codice');
 ok(ST&&ST.id===ids.st&&ST.voci.length===1&&ST.voci[0].nome==='Femorali',T+'scheda: Stretching con Femorali');
 ok(CR.serie===3,T+'scheda: Croci invariato (voce spenta)');
 ok(g.esercizi.map(x=>x.nome).join(',')==='Panca,Croci,Dip,Cyclette,Stretching',T+'ordine: in fondo, come nell’allenamento');
 ok(await E(()=>{var s=S.sessioni[S.sessioni.length-1];return !s.aggOn&&s.esercizi.every(e=>!('agg' in e));}),T+'Storico: niente dati di lavoro (agg, aggOn)');
 ok(await E(()=>/scheda aggiornata/.test(document.getElementById('notif').textContent)),T+'messaggio “scheda aggiornata”');
 // prossimo allenamento: tutto dalla scheda
 await E(()=>startSession('g1'));await W(400);
 ok(await E(()=>_sess.esercizi.length===5&&_sess.esercizi.every(e=>!e.agg)&&!_sess.tolti),T+'prossimo allenamento: 5 voci dalla scheda, nessuna “aggiunta”');
 await E(()=>{endSession();});await W(400);
 ok(await E(()=>!/Da tenere nella scheda/.test(document.getElementById('session-end-summary').textContent)),T+'uguale alla scheda: nessuna voce');
 await E(()=>closeMo());await W(200);
 // una sola voce: niente “Tieni tutte”
 await E(()=>{openFlyExercise();document.getElementById('es-nome').value='Pullover';document.getElementById('es-serie').value='4';document.getElementById('es-rep').value='10';saveEsercizio();endSession();});await W(400);
 ok(await E(()=>_aggCorrenti.length===1&&!document.getElementById('tieni-tutte')),T+'una voce sola: niente “Tieni tutte”');
 await E(()=>closeMo());await W(250);
 // ── 9. Matita su un aggiunto con una serie fatta: Togli › Annulla › Salva resta in allenamento ──
 await E(()=>{var i=_sess.esercizi.findIndex(x=>x.nome==='Pullover'),e=_sess.esercizi[i];updSet(i,0,'peso','20');updSet(i,0,'rep','10');toggleSet(i,0);restSkip();openSessEditEs(i);});await W(350);
 await E(()=>document.getElementById('es-del-btn').click());await W(300);
 await E(()=>document.getElementById('confirm-cancel').click());await W(300);
 ok(await E(()=>document.getElementById('mo-esercizio').classList.contains('open')&&+document.getElementById('es-sess-ei').value===_sess.esercizi.findIndex(x=>x.nome==='Pullover')),T+'Togli › Annulla: il foglio torna, sempre in allenamento');
 const nG=await E(()=>giornoById('g1').esercizi.length);
 await E(()=>{document.getElementById('es-serie').value='5';onSerieChange();saveEsercizio();});await W(350);
 ok(await E(n=>_sess.esercizi.find(x=>x.nome==='Pullover').serie.length===5&&giornoById('g1').esercizi.length===n,nG),T+'poi Salva: cambia l’allenamento, non la scheda');
 // ── 10. Superset scelto aggiungendo: resta nella scheda solo senza rompere un superset della scheda ──
 await E(()=>{var g=giornoById('g1');g.esercizi.find(x=>x.nome==='Panca').supersetGroup='ssP';g.esercizi.find(x=>x.nome==='Croci').supersetGroup='ssP';save();});
 await E(()=>{_chiudiSessione();startSession('g1');});await W(400);
 const iP=await E(()=>_sess.esercizi.findIndex(x=>x.nome==='Panca')),iD=await E(()=>_sess.esercizi.findIndex(x=>x.nome==='Dip'));
 await E(i=>{openFlyExercise();document.getElementById('es-nome').value='Alzate';document.getElementById('es-serie').value='4';document.getElementById('es-rep').value='10';document.getElementById('es-superset').value=String(i);document.getElementById('es-save-to-plan').checked=true;saveEsercizio();},iP);await W(300);
 await E(i=>{openFlyExercise();document.getElementById('es-nome').value='Curl';document.getElementById('es-serie').value='4';document.getElementById('es-rep').value='10';document.getElementById('es-superset').value=String(i);document.getElementById('es-save-to-plan').checked=true;saveEsercizio();},iD);await W(300);
 await E(()=>endSession());await W(400);
 const v4=await voci();
 ok(v4.includes('Alzate|Esercizio aggiunto, 4 serie|true')&&v4.includes('Curl|Esercizio aggiunto, 4 serie, in superset con Dip|true'),T+'riepilogo: “in superset con Dip” solo dove resta '+JSON.stringify(v4));
 await E(()=>saveSession());await W(400);
 ok(await E(()=>{var es=giornoById('g1').esercizi,f=n=>es.find(x=>x.nome===n);return f('Panca').supersetGroup==='ssP'&&f('Croci').supersetGroup==='ssP'&&!f('Alzate').supersetGroup&&f('Curl').supersetGroup&&f('Curl').supersetGroup===f('Dip').supersetGroup;}),T+'scheda: Panca e Croci intatti, Alzate da solo, Curl in superset con Dip');
 ok(errs.length===0,T+'nessun errore JS '+errs.join(' | '));
 await ctx.close();}
console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
