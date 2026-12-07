// Correzioni v48 dal controllo esterno della v47: memoria piena su ogni salvataggio (lo schermo non mostra cose non
// salvate, i fogli restano aperti), due finestre (giorno salvato nel suo programma), ripetizioni "8.5", ordine di due
// allenamenti dello stesso giorno, conteggi dei grafici, password del backup annullata, ripristino con parti rovinate,
// accessibilita' (colori, Tab nei fogli), Salva nascosto in Account, sincronizzazione (giorni uniti uno per uno, uscita
// durante una sincronizzazione, Unisci con dati cambiati), barra del recupero a 320 px.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
const SER=(kg,rep)=>({peso:kg,rep:String(rep),completata:true});
const BASE={settings:{restTimer:90,nome:'Prova'},programmaAttivoId:'p1',
  programmi:[{id:'p1',nome:'Uno',scheda:[{id:'g1',nome:'Petto',colore:'#f97316',esercizi:[{id:'e1',nome:'Panca',serie:2,rep:'20'}]},
      {id:'g2',nome:'Schiena',colore:'#8b5cf6',esercizi:[{id:'e2',nome:'Rematore',serie:2,rep:'10'}]}]},
    {id:'p2',nome:'Due',scheda:[{id:'h1',nome:'Gambe',colore:'#10b981',esercizi:[{id:'e3',nome:'Squat',serie:2,rep:'8'}]}]}],
  sessioni:[{id:'s1',schedaId:'g1',programmaId:'p1',data:'2026-11-03',durata:30,esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:[SER(80,20)]}]}],
  peso:[],pr:{}};
(async()=>{const b=await chromium.launch();
try{
 const ctx=await b.newContext({...devices['iPhone 15 Pro']});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/pieno|sincronizzazione/.test(m.text()))errs.push(m.text());});
 await pg.addInitScript(base=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(base));},BASE);
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 const reset=()=>E(base=>{closeMo();localStorage.setItem('gymboard-v1',JSON.stringify(base));S=null;load();renderAll();},BASE);
 const pieno=()=>E(()=>{window.__orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='gymboard-v1'){const e=new Error('pieno');e.name='QuotaExceededError';throw e;}return window.__orig.call(this,k,v);};});
 const libero=()=>E(()=>{Storage.prototype.setItem=window.__orig;});
 const salvato=()=>E(()=>JSON.parse(localStorage.getItem('gymboard-v1')));
 const aperto=id=>E(id=>document.getElementById(id).classList.contains('open'),id);
 const uguale=async()=>E(()=>JSON.stringify(_sySnap?(()=>{const o=JSON.parse(JSON.stringify(S));delete o.scheda;return o;})():S)===(()=>{const o=JSON.parse(localStorage.getItem('gymboard-v1'));delete o.scheda;return JSON.stringify(o);})());

 // 1. memoria piena: nuovo giorno = foglio aperto con il nome scritto, il giorno non compare
 await E(()=>go('scheda'));await W(200);
 await E(()=>{openGiorno();document.getElementById('g-nome').value='Spalle';});await W(150);
 await pieno();await E(()=>{_submitLock=false;saveGiorno();});await W(250);await libero();
 ok(await aperto('mo-giorno')&&await E(()=>document.getElementById('g-nome').value==='Spalle'),'memoria piena, nuovo giorno: il foglio resta aperto con il nome scritto');
 ok(await E(()=>!getScheda().some(g=>g.nome==='Spalle')&&!/Spalle/.test(document.getElementById('scheda-list').textContent)),'memoria piena, nuovo giorno: non compare nella scheda (prima si vedeva e alla riapertura spariva)');
 await E(()=>{_submitLock=false;saveGiorno();});await W(250);
 ok(!(await aperto('mo-giorno'))&&(await salvato()).programmi[0].scheda.some(g=>g.nome==='Spalle'),'spazio liberato, Salva di nuovo: giorno salvato');
 // esercizio e Impostazioni
 await reset();
 await E(()=>{openEsercizio('g2','e2');document.getElementById('es-nome').value='Rematore manubrio';});await W(150);
 await pieno();await E(()=>{_submitLock=false;saveEsercizio();});await W(300);await libero();
 ok(await aperto('mo-esercizio')&&await E(()=>giornoById('g2').esercizi[0].nome==='Rematore'),'memoria piena, esercizio: foglio aperto, nome di prima nella scheda');
 await E(()=>closeMo());await W(200);
 await E(()=>{openSettings('profilo');document.getElementById('set-nome').value='Nuovo nome';});await W(200);
 await pieno();await E(()=>saveSettings());await W(300);await libero();
 ok(await aperto('mo-settings')&&await E(()=>S.settings.nome==='Prova'&&document.getElementById('set-nome').value==='Nuovo nome'),'memoria piena, Impostazioni: restano aperte con il nome scritto, i dati restano quelli salvati');
 await E(()=>closeMo());await W(200);
 // Annulla di un allenamento eliminato dallo Storico
 await E(()=>{go('storico');delSessione('s1');});await W(250);
 await E(()=>{const x=[...document.querySelectorAll('#mo-confirm button')].find(b=>b.textContent==='Elimina');if(x)x.click();});await W(300);
 await pieno();await E(()=>doUndo());await W(300);await libero();
 ok(await E(()=>!S.sessioni.some(s=>s.id==='s1'))&&!(await salvato()).sessioni.some(s=>s.id==='s1'),'memoria piena, Annulla dopo aver eliminato un allenamento: lo schermo non lo mostra se non e\' salvato');
 // eliminare un giorno con memoria piena: resta
 await reset();await E(()=>go('scheda'));
 await pieno();await E(()=>{delGiorno('g2');});await W(200);
 await E(()=>{const x=[...document.querySelectorAll('#mo-confirm button,#choice-acts button')].find(b=>/^Elimina/.test(b.textContent));if(x)x.click();});await W(300);await libero();
 ok(await E(()=>!!giornoById('g2')),'memoria piena, giorno eliminato: resta (nulla e\' stato tolto)');

 // 2. due finestre: aperto il giorno, nell'altra si cambia programma; Salva rinomina il giorno nel suo programma
 await reset();await E(()=>{closeMo();go('scheda');openGiorno('g1');document.getElementById('g-nome').value='Petto e tricipiti';});await W(200);
 await E(()=>{const d=JSON.parse(localStorage.getItem('gymboard-v1'));d.programmaAttivoId='p2';localStorage.setItem('gymboard-v1',JSON.stringify(d));load();renderAll();});
 await E(()=>{_submitLock=false;saveGiorno();});await W(250);
 const sv2=await salvato();
 ok(sv2.programmi[0].scheda.find(g=>g.id==='g1').nome==='Petto e tricipiti'&&sv2.programmi[0].scheda.find(g=>g.id==='g1').esercizi.length===1&&sv2.programmi[1].scheda.length===1,'due finestre: il giorno si rinomina nel suo programma, nessun doppione vuoto nell\'altro');

 // 3. ripetizioni: "8.5" incollato = 8, non 85
 await reset();await E(()=>{closeMo();startSession('g1');});await W(300);
 const rep=await E(()=>{const i=document.querySelector('#pg-session input[inputmode="numeric"]');i.value='8.5';i.dispatchEvent(new Event('input',{bubbles:true}));return [i.value,_sess.esercizi[0].serie[0].rep];});
 ok(rep[0]==='8'&&String(rep[1])==='8','ripetizioni "8.5" incollate: 8 (prima 85) — '+rep.join(' / '));
 await E(()=>{_sess=null;clearAutoSave();document.getElementById('pg-session').classList.remove('on');localStorage.removeItem('gymboard-active');});

 // 4. stesso giorno: l'ordine segue l'ora del salvataggio (anche se la sincronizzazione li mette al contrario)
 ok(await E(()=>{const a={id:'a',data:'2026-12-01',ora:2000},c={id:'c',data:'2026-12-01',ora:1000};return _perDataDesc([a,c])[0].id==='a'&&_perDataDesc([c,a])[0].id==='a';}),'due allenamenti nello stesso giorno: prima il piu\' recente, in qualunque ordine arrivino');
 await E(()=>{startSession('g1');updSet(0,0,'peso','70');updSet(0,0,'rep','20');toggleSet(0,0);restSkip();endSession();});await W(300);
 await E(()=>saveSession());await W(400);
 ok(await E(()=>{const s=S.sessioni[S.sessioni.length-1];return +s.ora>0&&Math.abs(s.ora-Date.now())<60000;}),'allenamento salvato con l\'ora del salvataggio');

 // 5. grafici: due allenamenti nello stesso giorno = 2 allenamenti (un punto); Volume: la colonna dice "2 allenamenti"
 await E(()=>{S.sessioni.push({id:'s9',schedaId:'g1',programmaId:'p1',data:today(),durata:20,ora:Date.now()+1,esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:[{peso:75,rep:'20',completata:true}]}]});save();go('progressi');buildChart(esKey('Panca',''));});await W(400);
 ok(await E(()=>/3Allenamenti/.test(document.getElementById('prog-stats').textContent.replace(/\s/g,''))&&progChart.data.datasets[0].data.length===2),'Carichi: 3 allenamenti in 2 giorni = "3 Allenamenti", 2 punti (prima contava i punti)');
 await E(()=>{_volMode='sessione';renderVolume();});await W(400);
 ok(await E(()=>{const d=volChart.data.datasets[0].data.find(x=>x.x===today());return d&&d.n===2;}),'Volume: la colonna del giorno con due allenamenti dice "2 allenamenti" nel dettaglio');

 // 6. password del backup: Annulla mentre si prepara la chiave = nessuna password
 await E(()=>{closeMo();_bkPwApri('nuova',null);document.getElementById('bkpw-1').value='segreta1';document.getElementById('bkpw-2').value='segreta1';_bkPwOk();_bkPwChiudi();});
 await W(3500);
 ok(await E(()=>!_bkHaPw()),'password del backup: Annulla durante il calcolo = non attivata (prima si attivava lo stesso)');

 // 7. ripristino: pesate o impostazioni rovinate si dicono, e le impostazioni non sostituite non si dichiarano sostituite
 await E(()=>{_bkRipristina({programmi:[{id:'p1',nome:'Uno',scheda:[]}],sessioni:[],peso:[{data:'2026-02-31',kg:80},{data:'2026-01-02',kg:81}],settings:'rotto'});});await W(300);
 const msg=await E(()=>document.getElementById('confirm-msg')?document.getElementById('confirm-msg').textContent:document.querySelector('#mo-confirm').textContent);
 ok(/rovinate/.test(msg)&&/Restano come sono le impostazioni/.test(msg),'ripristino: parti rovinate dette, "Restano come sono le impostazioni" ('+msg.slice(0,140)+')');
 await E(()=>closeMo());await W(200);

 // 8. accessibilita': colori con stato, Tab resta nel foglio; Account senza Salva
 await E(()=>{go('scheda');openGiorno('g1');});await W(200);
 ok(await E(()=>{const c=[...document.querySelectorAll('#g-cpc .co')];return c.filter(x=>x.getAttribute('aria-checked')==='true').length===1&&c.every(x=>x.hasAttribute('aria-checked'));}),'colori del giorno: uno solo "selezionato" per chi usa VoiceOver');
 await E(()=>{document.querySelectorAll('#g-cpc .co')[2].click();});
 ok(await E(()=>document.querySelectorAll('#g-cpc .co')[2].getAttribute('aria-checked')==='true'),'colore toccato: segnato come selezionato');
 await E(()=>document.getElementById('g-nome').focus());
 let fuori=0;for(let i=0;i<25;i++){await pg.keyboard.press('Tab');if(!(await E(()=>!!document.activeElement.closest('#mo-giorno'))))fuori++;}
 ok(fuori===0,'Tab nel foglio del giorno: si resta nel foglio ('+fuori+' uscite)');
 await E(()=>closeMo());await W(200);
 await E(()=>openSettings('account'));await W(250);
 ok(await E(()=>getComputedStyle(document.querySelector('#mo-settings .sh-r')).visibility==='hidden'),'Impostazioni › Account: niente Salva (non c\'e\' nulla da salvare)');
 await E(()=>setPnl('profilo'));
 ok(await E(()=>getComputedStyle(document.querySelector('#mo-settings .sh-r')).visibility==='visible'),'nelle altre sezioni Salva c\'e\'');
 await E(()=>closeMo());await W(200);

 // 9. sincronizzazione: giorni diversi cambiati su due dispositivi restano tutti e due
 const un=await E(()=>{
   const b={programmi:[{id:'p',nome:'P',scheda:[{id:'A',nome:'A',esercizi:[{id:'x',nome:'X'}]},{id:'B',nome:'B',esercizi:[]},{id:'C',nome:'C',esercizi:[]}]}],sessioni:[],peso:[],settings:{},pr:{}};
   const l=JSON.parse(JSON.stringify(b)),r=JSON.parse(JSON.stringify(b));
   l.programmi[0].scheda[0].nome='A qui';r.programmi[0].scheda[1].nome='B altrove';
   const o1=_syUnisci(b,l,r,true,'');const o2=_syUnisci(b,l,r,false,'');
   // ordine cambiato su un solo dispositivo; stesso esercizio cambiato da tutti e due = vince il piu' recente
   const l2=JSON.parse(JSON.stringify(b)),r2=JSON.parse(JSON.stringify(b));
   l2.programmi[0].scheda.reverse();r2.programmi[0].scheda[0].esercizi[0].nome='X altrove';l2.programmi[0].scheda[2].esercizi[0].nome='X qui';
   const o3=_syUnisci(b,l2,r2,true,'');
   const n=o=>o.programmi[0].scheda.map(g=>g.nome).join(',');
   return [n(o1),n(o2),n(o3),o3.programmi[0].scheda[2].esercizi[0].nome];});
 ok(un[0]==='A qui,B altrove,C'&&un[1]==='A qui,B altrove,C','sincronizzazione: giorno A cambiato qui e B altrove = tutti e due tenuti (prima uno tornava indietro) — '+un[0]);
 ok(un[2]==='C,B,A'&&un[3]==='X qui','sincronizzazione: ordine cambiato su un solo dispositivo tenuto; stesso esercizio cambiato da tutti e due = il piu\' recente — '+un[2]+' / '+un[3]);
 // uscita dall'account mentre la sincronizzazione aspetta il server: nulla si riscrive (prima si rientrava nell'account)
 const usc=await E(async()=>{
   localStorage.setItem(SY_KEY,JSON.stringify({u:'prova',a:'aa',k:'kk',ver:3}));
   let via,scritto=false;const p=new Promise(r=>{via=r;});const vero=window._syPost;
   window._syPost=function(op){if(op==='scrivi')scritto=true;return op==='leggi'?p:Promise.resolve({s:200,j:{ver:4}});};
   const sinc=_sySinc();await new Promise(r=>setTimeout(r,20));
   _syTogli();via({s:200,j:{ver:7}});const es=await sinc;window._syPost=vero;
   return {es,key:localStorage.getItem(SY_KEY),base:localStorage.getItem(SY_BASE),scritto};});
 ok(!usc.key&&!usc.base&&!usc.scritto,'uscito durante una sincronizzazione: resta fuori, nessuna base riscritta, nulla mandato ('+JSON.stringify(usc)+')');
 // Unisci i dati: se i dati di qui cambiano mentre il foglio e' aperto, si ricalcola e si chiede di ricontrollare
 const st=await E(async()=>{
   const rem={programmi:[{id:'q',nome:'Account',scheda:[{id:'Z',nome:'Z',esercizi:[]}]}],sessioni:[],peso:[{data:'2026-10-01',kg:70}],settings:{},pr:{}};
   unApri('prova',{busta:{S:rem},ch:{a:'aa',k:'kk'}},_sySnap());
   S.peso.push({data:'2026-12-05',kg:82});save();
   let fatto=false;const vero=window._syDopoAccesso;window._syDopoAccesso=function(){fatto=true;};
   unConferma();window._syDopoAccesso=vero;
   return {aperto:document.getElementById('mo-unisci').classList.contains('open'),fatto,nuova:_unCtx&&_unCtx.l.peso.some(p=>p.data==='2026-12-05'),
     dopo:_unCtx&&_unCtx.o&&_unCtx.o.peso.some(p=>p.data==='2026-12-05')};});
 ok(st.aperto&&!st.fatto&&st.nuova&&st.dopo,'Unisci i dati con una pesata nuova arrivata nel frattempo: si ricalcola e si ricontrolla, la pesata resta ('+JSON.stringify(st)+')');
 await E(()=>{_unCtx=null;closeMo();});

 ok(!errs.length,'nessun errore JS '+JSON.stringify(errs.slice(0,3)));
 await ctx.close();
}catch(e){console.log('INTERROTTO',e);fail++;}
await b.close();
console.log('RISULTATO',pass,'ok,',fail,'falliti');process.exit(fail?1:0);})();
