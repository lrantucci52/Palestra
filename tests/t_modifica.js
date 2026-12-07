// v49: Modifica di un allenamento salvato (Storico › dettaglio › Modifica): peso, ripetizioni o secondi delle serie fatte,
// durata e nota; stesso allenamento, record e grafici aggiornati (800 scritto per sbaglio al posto di 80), Annulla,
// chiusura col dito con modifiche, memoria piena, corpo libero, esercizi a tempo, cardio.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
const SER=(kg,rep,x)=>Object.assign({peso:kg,rep:String(rep),completata:true},x||{});
const BASE={settings:{restTimer:90,nome:'Prova'},programmaAttivoId:'p1',
  programmi:[{id:'p1',nome:'Uno',scheda:[{id:'g1',nome:'Petto',colore:'#f97316',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8'},{id:'e2',nome:'Trazioni',serie:2,rep:'8',corpoLibero:true}]}]}],
  sessioni:[
    {id:'s0',schedaId:'g1',programmaId:'p1',data:'2026-11-20',durata:40,ora:1,esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:[SER(75,8)]}]},
    {id:'s1',schedaId:'g1',programmaId:'p1',data:'2026-12-05',durata:52,ora:2,note:'Bene',esercizi:[
      {esercizioId:'e1',nome:'Panca',presa:'',serie:[SER(80,8),SER(800,8,{drops:[{peso:60,rep:'6',completata:true}]}),{peso:'',rep:'',completata:false}],warmupSerie:[{peso:40,rep:'10',completata:true}]},
      {esercizioId:'e2',nome:'Trazioni',presa:'',corpoLibero:true,serie:[SER(0,10),SER(10,8)]},
      {esercizioId:'e3',nome:'Plank',presa:'',modo:'tempo',serie:[{peso:0,sec:'60',completata:true}]},
      {tipo:'cardio',nome:'Tapis roulant',minuti:10,completata:true}]}],
  peso:[],pr:{e1:{peso:800,data:'2026-12-05'},e2:{peso:10,data:'2026-12-05'}}};
(async()=>{const b=await chromium.launch();
try{
 const ctx=await b.newContext({...devices['iPhone 15 Pro']});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/pieno/.test(m.text()))errs.push(m.text());});
 await pg.addInitScript(base=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(base));},BASE);
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 const salvato=()=>E(()=>JSON.parse(localStorage.getItem('gymboard-v1')));
 const campo=(sel,v)=>E(([sel,v])=>{const i=document.querySelector(sel);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));},[sel,v]);
 const IN=(ei,t,i,c,di)=>'#storico-detail-content .det-in[data-ei="'+ei+'"][data-t="'+t+'"][data-i="'+i+'"]'+(di!=null?'[data-di="'+di+'"]':':not([data-di])')+'[data-c="'+c+'"]';

 // 1. dettaglio: "Modifica" a sinistra, "Fine" a destra; in modifica Annulla / Salva, niente Elimina
 await E(()=>{go('storico');openStoricoDetail('s1');});await W(300);
 ok(await E(()=>document.getElementById('sd-l').textContent==='Modifica'&&document.getElementById('sd-r').textContent==='Fine'),'dettaglio: Modifica e Fine');
 await E(()=>document.getElementById('sd-l').click());await W(300);
 const st=await E(()=>({l:document.getElementById('sd-l').textContent,r:document.getElementById('sd-r').textContent,t:document.getElementById('storico-detail-title').textContent,
   del:getComputedStyle(document.getElementById('storico-del-btn')).display,n:document.querySelectorAll('#storico-detail-content .det-in[data-ei]').length,
   hd:[...document.querySelectorAll('.sd-hd')].map(h=>h.textContent).join('|')}));
 ok(st.l==='Annulla'&&st.r==='Salva'&&st.t==='Modifica'&&st.del==='none','in modifica: Annulla, Modifica, Salva; Elimina nascosto');
 // riscaldamento 2 + serie fatte 2x2 + drop 2 + trazioni 2x2 + plank 2 = 14 campi (la serie non fatta e il cardio no)
 ok(st.n===14,'campi solo per le serie fatte (riscaldamento, serie, drop; niente cardio ne\' serie non fatte): '+st.n);
 ok(/\+kg/.test(st.hd)&&/secondi/.test(st.hd),'corpo libero "+kg", esercizio a tempo "secondi": '+st.hd);
 // 2. Annulla: niente cambia
 await campo(IN(0,'s',1,'peso'),'80');
 await E(()=>document.getElementById('sd-l').click());await W(300);
 ok(await E(()=>document.getElementById('sd-l').textContent==='Modifica'&&S.sessioni[1].esercizi[0].serie[1].peso===800)&&(await salvato()).sessioni[1].esercizi[0].serie[1].peso===800,'Annulla: si torna al dettaglio, nulla cambiato');
 // 3. chiusura col dito con una modifica: chiede
 await E(()=>sdModifica());await W(200);await campo(IN(0,'s',1,'peso'),'80');
 await E(()=>_moChiudiFuori(document.getElementById('mo-storico-detail')));await W(250);
 ok(await E(()=>document.getElementById('mo-choice').classList.contains('open')&&document.getElementById('choice-title').textContent==='Ignorare le modifiche?'),'chiuso col dito con una modifica: "Ignorare le modifiche?"');
 await E(()=>{const x=[...document.querySelectorAll('#choice-acts button')].find(b=>b.textContent==='Continua a modificare');x.click();});await W(200);
 // 4. memoria piena: resta in modifica con il numero scritto, dati come prima
 await E(()=>{window.__o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='gymboard-v1'){const e=new Error('pieno');e.name='QuotaExceededError';throw e;}return window.__o.call(this,k,v);};sdSalva();Storage.prototype.setItem=window.__o;});await W(300);
 ok(await E(s=>document.getElementById('sd-r').textContent==='Salva'&&document.querySelector(s).value==='80'&&S.sessioni[1].esercizi[0].serie[1].peso===800&&S.pr.e1.peso===800,IN(0,'s',1,'peso')),'memoria piena: resta in modifica col numero scritto, i dati restano quelli salvati');
 // 5. correzione vera: 800 -> 80, drop, ripetizioni "8.5" -> 8, riscaldamento vuoto = 0, trazioni +12, plank 75 s, durata, nota
 await campo(IN(0,'s',1,'peso'),'80');await campo(IN(0,'s',1,'peso',0),'62.5');await campo(IN(0,'s',0,'rep'),'8.5');
 await campo(IN(0,'w',0,'peso'),'');await campo(IN(1,'s',1,'peso'),'12');await campo(IN(2,'s',0,'sec'),'75');
 await campo('#sd-dur','55');await E(()=>{document.getElementById('sd-nota').value='  Corretto  ';});
 await E(()=>document.getElementById('sd-r').click());await W(400);
 const sv=await salvato(),s1=sv.sessioni.find(s=>s.id==='s1');
 ok(sv.sessioni.length===2&&s1&&s1.ora===2,'stesso allenamento (stesso codice, nessun doppione)');
 ok(s1.esercizi[0].serie[1].peso===80&&s1.esercizi[0].serie[1].drops[0].peso===62.5&&s1.esercizi[0].serie[0].rep==='8'&&s1.esercizi[0].warmupSerie[0].peso===0,'serie corrette: 80, drop 62,5, "8.5" = 8, riscaldamento vuoto = 0');
 ok(s1.esercizi[1].serie[1].peso===12&&s1.esercizi[2].serie[0].sec==='75'&&s1.durata===55&&s1.note==='Corretto','corpo libero +12, plank 75 s, durata 55, nota');
 ok(s1.esercizi[0].serie[2].completata===false&&s1.esercizi[3].completata===true,'serie non fatta e cardio non toccati');
 ok(sv.pr.e1.peso===80&&sv.pr.e1.data==='2026-12-05'&&sv.pr.e2.peso===12,'record ricalcolati: Panca 800 -> 80, Trazioni 10 -> 12');
 ok(await E(()=>document.getElementById('sd-l').textContent==='Modifica'&&/max 80 kg/.test(document.getElementById('storico-detail-content').textContent)&&!/800/.test(document.getElementById('storico-detail-content').textContent)),'dopo Salva: il dettaglio mostra 80 (800 sparito)');
 await E(()=>closeMo());await W(250);
 // 6. 800 sparito ovunque: Storico, grafici, "Ultima volta"
 ok(await E(()=>!/800/.test(document.getElementById('pg-storico').textContent)),'Storico: 800 sparito');
 await E(()=>{go('progressi');buildChart(esKey('Panca',''));});await W(400);
 ok(await E(()=>Math.max(...progChart.data.datasets[0].data.map(d=>d.y))===80),'Carichi: il massimo e\' 80');
 ok(await E(()=>{const h=esHistory('e1','Panca','');return h.length&&Math.max(...h[0].ex.serie.filter(z=>z.completata&&!z.riscaldamento).map(z=>+z.peso||0))===80;}),'"Ultima volta": 80');
 // 7. Modifica senza cambiare nulla: nessun salvataggio, si torna al dettaglio
 await E(()=>{go('storico');openStoricoDetail('s0');sdModifica();window.__n=0;window.__o2=window.save;window.save=function(){window.__n++;return window.__o2();};sdSalva();window.save=window.__o2;});await W(250);
 ok(await E(()=>window.__n===0&&document.getElementById('sd-l').textContent==='Modifica'),'Salva senza cambiare nulla: niente da salvare, si torna al dettaglio');
 await E(()=>closeMo());

 ok(!errs.length,'nessun errore JS '+JSON.stringify(errs.slice(0,3)));
 await ctx.close();
}catch(e){console.log('INTERROTTO',e);fail++;}
await b.close();
console.log('RISULTATO',pass,'ok,',fail,'falliti');process.exit(fail?1:0);})();
