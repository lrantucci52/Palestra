// v50, dal controllo esterno della v49: (1) Modifica nello Storico che riscriveva campi non toccati (due finestre) e
// sincronizzazione che teneva un solo lato di un allenamento cambiato su due dispositivi; (2) "80,5" che diventava 805
// (campi numerici di Chromium con certe lingue); (3) record vecchio dopo la sincronizzazione; (4) dato appena salvato in
// un'altra finestra perso da una sincronizzazione in corso, Impostazioni aperte che riscrivevano valori vecchi;
// (5) ripristino con un allenamento in corso o con le pesate illeggibili nel file; Annulla dopo una correzione.
const path=require('path'),fs=require('fs');const R=path.resolve(__dirname,'..');
const {chromium}=require('./pw');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
const SER=(kg,rep)=>({peso:kg,rep:String(rep),completata:true});
const BASE={settings:{restTimer:90,nome:'Prova'},programmaAttivoId:'p1',
  programmi:[{id:'p1',nome:'Uno',scheda:[{id:'g1',nome:'Petto',colore:'#f97316',esercizi:[{id:'e1',nome:'Panca',serie:2,rep:'8'}]}]}],
  sessioni:[{id:'s1',schedaId:'g1',programmaId:'p1',data:'2026-12-01',durata:40,ora:1,note:'',esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:[SER(800,8)]}]},
            {id:'s2',schedaId:'g1',programmaId:'p1',data:'2026-12-02',durata:45,ora:2,note:'',esercizi:[{esercizioId:'e1',nome:'Panca',presa:'',serie:[SER(700,8)]}]}],
  peso:[{data:'2026-12-01',kg:80}],pr:{e1:{peso:800,data:'2026-12-01'}}};
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
async function contesto(b,opz){
  const cx=await b.newContext(Object.assign({viewport:{width:390,height:844}},opz||{}));
  await cx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
  await cx.route('http://gymboard.test/**',r=>{const u=new URL(r.request().url()),f=path.join(R,decodeURIComponent(u.pathname));
    if(!f.startsWith(R)||!fs.existsSync(f))return r.fulfill({status:404,body:''});
    const t={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'}[path.extname(f)]||'application/octet-stream';
    r.fulfill({status:200,contentType:t,body:fs.readFileSync(f)});});
  await cx.addInitScript(base=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(base));},BASE);
  return cx;
}
const errs=[];
async function pagina(cx){const p=await cx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://gymboard.test/Palestra.html');await p.waitForTimeout(500);return p;}
(async()=>{const b=await chromium.launch();
try{
 // ── 1. due finestre: A corregge il peso, B (aperta prima) cambia solo la nota: restano tutti e due
 let cx=await contesto(b,{locale:'en-US'});
 const pa=await pagina(cx),pb=await pagina(cx);
 for(const p of [pa,pb])await p.evaluate(()=>{openStoricoDetail('s1');sdModifica();});
 await pa.click('#storico-detail-content .det-in[data-c="peso"]',{clickCount:3});await pa.keyboard.type('85,5');
 await pa.evaluate(()=>sdSalva());await pa.waitForTimeout(400);
 await pb.fill('#sd-nota','Spalla ok');await pb.evaluate(()=>sdSalva());await pb.waitForTimeout(400);
 let sv=await pa.evaluate(()=>JSON.parse(localStorage.getItem('gymboard-v1')));
 let s1=sv.sessioni.find(s=>s.id==='s1');
 ok(s1.esercizi[0].serie[0].peso===85.5&&s1.note==='Spalla ok','due finestre: peso corretto in A (85,5) e nota scritta in B restano tutti e due ('+s1.esercizi[0].serie[0].peso+', '+s1.note+')');
 // ── 2. "80,5" con la lingua del sistema in inglese: 80,5 (non 805), anche nell'allenamento e nel peso corporeo
 await pa.evaluate(()=>{closeMo();openStoricoDetail('s2');sdModifica();});
 ok(await pa.evaluate(()=>{const x=document.querySelector('#storico-detail-content .det-in[data-c="peso"]');return x.type==='text'&&x.inputMode==='decimal';}),'campo del peso: testo con la tastiera decimale (la virgola non si perde)');
 await pa.click('#storico-detail-content .det-in[data-c="peso"]',{clickCount:3});await pa.keyboard.type('80,5');
 await pa.evaluate(()=>sdSalva());await pa.waitForTimeout(300);
 ok(await pa.evaluate(()=>S.sessioni.find(s=>s.id==='s2').esercizi[0].serie[0].peso)===80.5,'Storico › Modifica, "80,5" scritto con la virgola: 80,5 kg');
 ok(await pa.evaluate(()=>document.querySelector('#storico-detail-content').textContent.indexOf('80,5 kg')>=0),'il dettaglio mostra 80,5 kg');
 await pa.evaluate(()=>{closeMo();startSession('g1');});await pa.waitForTimeout(600);
 await pa.click('#set-row-0-0 input[data-kg]');await pa.keyboard.type('62,5');
 ok(await pa.evaluate(()=>_sess.esercizi[0].serie[0].peso)===62.5,'allenamento, "62,5" con la virgola: 62,5 kg');
 await pa.click('#set-row-0-1 input[data-kg]');await pa.keyboard.type('7a0,2,55');
 ok(await pa.evaluate(()=>document.querySelector('#set-row-0-1 input[data-kg]').value)==='70,25','nel campo solo cifre e una virgola, due decimali ("7a0,2,55" -> 70,25)');
 await pa.evaluate(()=>renderSessionPage());
 ok(await pa.evaluate(()=>document.querySelector('#set-row-0-0 input[data-kg]').value)==='62,5','ridisegnato, il campo mostra 62,5 (con la virgola)');
 await pa.evaluate(()=>{_sess=null;localStorage.removeItem('gymboard-active');document.getElementById('pg-session').classList.remove('on');go('home');});await pa.waitForTimeout(400);
 const pq=await pa.$('#peso-quick');
 if(pq){await pq.click();await pa.keyboard.type('80,5');await pa.evaluate(()=>addPeso(1));await pa.waitForTimeout(300);
   ok(await pa.evaluate(()=>S.peso.some(p=>p.data===today()&&p.kg===80.5)),'peso corporeo dalla Home, "80,5": 80,5 kg');}
 else ok(false,'campo del peso nella Home non trovato');
 await cx.close();

 // ── 4. Impostazioni aperte in A, B salva il nome; A salva un'altra categoria: il nome di B resta
 cx=await contesto(b);
 const qa=await pagina(cx),qb=await pagina(cx);
 await qa.evaluate(()=>openSettings('allenamento'));
 await qb.evaluate(()=>{openSettings();document.getElementById('set-nome').value='Finestra B';saveSettings();});await qa.waitForTimeout(400);
 await qa.evaluate(()=>{document.getElementById('set-auto-spunta').checked=true;saveSettings();});await qa.waitForTimeout(300);
 sv=await qa.evaluate(()=>JSON.parse(localStorage.getItem('gymboard-v1')));
 ok(sv.settings.nome==='Finestra B'&&sv.settings.autoSpunta===true,'Impostazioni aperte prima: salvano il campo toccato, il nome salvato nell\'altra finestra resta ('+sv.settings.nome+', '+sv.settings.autoSpunta+')');
 // widget della Home spento e spostato in A (interruttori senza id): restano anche se nel frattempo B ha salvato
 await qa.evaluate(()=>{closeMo();openSettings('home');const w=document.getElementById('set-w-list'),r=w.querySelectorAll('.hw-row');
   window.__wid=r[0].dataset.id;r[0].querySelector('input').checked=false;w.appendChild(r[0]);});
 await qb.evaluate(()=>{openSettings();document.getElementById('set-nome').value='Finestra B2';saveSettings();});await qa.waitForTimeout(400);
 await qa.evaluate(()=>saveSettings());await qa.waitForTimeout(300);
 const hw=await qa.evaluate(()=>{const d=JSON.parse(localStorage.getItem('gymboard-v1')).settings,l=d.homeWidgets||[];return {nome:d.nome,ultimo:l[l.length-1],id:window.__wid};});
 ok(hw.nome==='Finestra B2'&&hw.ultimo&&hw.ultimo.id===hw.id&&hw.ultimo.on===false,'Impostazioni › Home aperte prima: widget spento e spostato in fondo resta, il nome dell\'altra finestra pure '+JSON.stringify(hw));
 // stesso campo toccato in A: vince A (l'ultimo che salva)
 await qa.evaluate(()=>{closeMo();openSettings();});
 await qb.evaluate(()=>{openSettings();document.getElementById('set-nome').value='B2';saveSettings();});await qa.waitForTimeout(400);
 await qa.evaluate(()=>{document.getElementById('set-nome').value='A2';saveSettings();});await qa.waitForTimeout(300);
 ok(await qa.evaluate(()=>JSON.parse(localStorage.getItem('gymboard-v1')).settings.nome)==='A2','stesso campo cambiato nelle due finestre: vale l\'ultimo salvato');
 // sincronizzazione in corso in A, B salva una pesata: dopo la sincronizzazione la pesata c'e' ancora
 await qa.evaluate(()=>closeMo());
 const pronta=await qa.evaluate(()=>{
   window._syOk=function(){return true;};   // http finto: niente crypto.subtle (non serve: cifratura finta)
   localStorage.setItem(SY_KEY,JSON.stringify({u:'prova',a:'aa',k:'kk',ver:3}));
   const base=_sySnap(),remoto=JSON.parse(JSON.stringify(base));remoto.sessioni.push({id:'altrove',schedaId:'g1',data:'2026-12-03',durata:30,esercizi:[]});
   window.__gate=new Promise(r=>{window.__apri=r;});
   window._syPost=async function(op){return op==='leggi'?{s:200,j:{ver:4,dati:'X'}}:{s:200,j:{ver:5}};};
   window._syDecifra=async function(){return {S:remoto,quando:1};};
   window._syCifra=async function(){return 'Y';};
   window._syBaseLeggi=async function(){await window.__gate;return base;};
   window._syBaseScrivi=async function(){};
   window.__esito=null;_sySinc({manuale:true}).then(e=>{window.__esito=e;});
   return true;});
 await qa.waitForTimeout(150);
 await qb.evaluate(()=>{S.peso.push({data:'2026-12-05',kg:79});save();});await qa.waitForTimeout(300);
 await qa.evaluate(()=>window.__apri());await qa.waitForTimeout(600);
 const fine=await qa.evaluate(()=>({e:window.__esito,pes:S.peso.map(p=>p.data),sal:JSON.parse(localStorage.getItem('gymboard-v1')).peso.map(p=>p.data),alt:S.sessioni.some(s=>s.id==='altrove')}));
 ok(pronta&&fine.sal.indexOf('2026-12-05')>=0&&fine.alt,'pesata salvata in un\'altra finestra durante la sincronizzazione: resta, e arriva anche l\'allenamento dell\'account '+JSON.stringify(fine));
 await cx.close();

 // ── 1b, 3. sincronizzazione: stesso allenamento cambiato su due dispositivi; record dopo l'unione
 cx=await contesto(b);const pu=await pagina(cx);
 const un=await pu.evaluate(()=>{
   const C=o=>JSON.parse(JSON.stringify(o));const b=C(S);b.pr={e1:{peso:800,data:'2026-12-01'}};
   const l=C(b),r=C(b);
   l.sessioni[0].esercizi[0].serie[0].peso=85.5;            // qui: peso corretto
   r.sessioni[0].note='Nota altrove';                        // altrove: nota
   const o1=_syUnisci(b,l,r,true,'');
   const l2=C(b),r2=C(b);
   l2.sessioni[0].esercizi[0].serie[0].peso=80;l2.pr.e1={peso:700,data:'2026-12-02'};   // 800 -> 80 qui (record 700)
   r2.sessioni[1].esercizi[0].serie[0].peso=90;                                          // 700 -> 90 altrove (record 800)
   const o2=_syUnisci(b,l2,r2,true,'');
   return {p:o1.sessioni[0].esercizi[0].serie[0].peso,n:o1.sessioni[0].note,pr:o2.pr.e1&&o2.pr.e1.peso,s:o2.sessioni.map(s=>s.esercizi[0].serie[0].peso)};});
 ok(un.p===85.5&&un.n==='Nota altrove','sincronizzazione: peso corretto qui e nota cambiata altrove nello stesso allenamento = tutti e due '+JSON.stringify(un));
 ok(un.pr===90&&un.s.join()==='80,90','sincronizzazione: corretti 800 -> 80 qui e 700 -> 90 altrove = record 90 (non 700) '+JSON.stringify(un));

 // ── 5. ripristino: con un allenamento in corso si chiede di finirlo; pesate illeggibili nel file = restano quelle di adesso
 const file=await pu.evaluate(()=>{const d=JSON.parse(JSON.stringify(S));d.sessioni=[];d.peso='rotto';return d;});
 await pu.evaluate(()=>startSession('g1'));await pu.waitForTimeout(500);
 await pu.evaluate(d=>_bkRipristina(d),file);await pu.waitForTimeout(300);
 ok(await pu.evaluate(()=>document.getElementById('mo-choice').classList.contains('open')&&document.getElementById('choice-title').textContent==='Allenamento in corso'&&S.sessioni.length===2),
   'ripristino con un allenamento in corso: "Allenamento in corso", niente ripristinato');
 await pu.evaluate(()=>{closeMo();_sess=null;localStorage.removeItem('gymboard-active');document.getElementById('pg-session').classList.remove('on');});
 await pu.evaluate(d=>_bkRipristina(d),file);await pu.waitForTimeout(300);
 const avv=await pu.evaluate(()=>document.querySelector('#mo-alert, .mo.open') ? document.querySelector('.mo.open').textContent : '');
 ok(/rovinate/.test(avv)&&/Restano come sono le pesate/.test(avv),'pesate illeggibili nel file: l\'avviso dice che restano quelle di adesso');
 await pu.evaluate(()=>{var b=[...document.querySelectorAll('.mo.open button')].find(x=>x.textContent==='Ripristina');b.click();});await pu.waitForTimeout(500);
 ok(await pu.evaluate(()=>S.sessioni.length===0&&S.peso.length===1&&S.peso[0].kg===80),'ripristinato: allenamenti del file (nessuno), pesate di adesso tenute');
 await cx.close();

 // ── Annulla dopo una correzione nello Storico, con il record che cambia
 cx=await contesto(b);const pv=await pagina(cx);
 await pv.evaluate(()=>{go('storico');openStoricoDetail('s1');sdModifica();});
 await pv.fill('#storico-detail-content .det-in[data-c="peso"]','80');await pv.evaluate(()=>sdSalva());await pv.waitForTimeout(300);
 ok(await pv.evaluate(()=>document.getElementById('undo-msg').textContent==='Record di Panca: da 800 a 700 kg'&&getComputedStyle(document.getElementById('undo-bar')).display!=='none'),
   'dopo Salva: "Record di Panca: da 800 a 700 kg" con Annulla');
 await pv.evaluate(()=>doUndo());await pv.waitForTimeout(300);
 sv=await pv.evaluate(()=>JSON.parse(localStorage.getItem('gymboard-v1')));
 ok(sv.sessioni.find(s=>s.id==='s1').esercizi[0].serie[0].peso===800&&sv.pr.e1.peso===800&&await pv.evaluate(()=>/Operazione annullata/.test(document.getElementById('notif').textContent)),
   'Annulla: allenamento e record tornano come prima (800)');
 ok(await pv.evaluate(()=>document.querySelector('#storico-detail-content').textContent.indexOf('800 kg')>=0),'il dettaglio aperto torna a 800 kg');
 await pv.evaluate(()=>{sdModifica();});await pv.fill('#sd-nota','Solo nota');await pv.evaluate(()=>sdSalva());await pv.waitForTimeout(300);
 ok(await pv.evaluate(()=>document.getElementById('undo-msg').textContent==='Allenamento aggiornato'),'correzione senza record cambiato: "Allenamento aggiornato" con Annulla');
 // cambiato altrove nel frattempo: Annulla non torna indietro e lo dice
 await pv.evaluate(()=>{S.sessioni.find(s=>s.id==='s1').durata=99;save();doUndo();});await pv.waitForTimeout(200);
 ok(await pv.evaluate(()=>/cambiato nel frattempo/.test(document.getElementById('notif').textContent)&&S.sessioni.find(s=>s.id==='s1').note==='Solo nota'),'cambiato nel frattempo: Annulla non riscrive e lo dice');
 await cx.close();
 ok(!errs.length,'nessun errore JS '+JSON.stringify(errs));
}catch(e){fail++;console.log('INTERROTTO',e.message);}
await b.close();console.log('RISULTATO',pass,'ok,',fail,'falliti');process.exit(fail?1:0);})();
