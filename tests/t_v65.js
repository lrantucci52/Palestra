// v65 ("app piu' semplice", 12 punti approvati da Rantu il 2026-12-22): una sezione per punto.
// 1 pulsanti del recupero, 2 trascinando verso il bordo la pagina scorre, 3 conto alla rovescia a telefono bloccato e ad app
// chiusa, 4 togliere un esercizio solo per oggi, 5 Modifica nello Storico (giorno, serie aggiunte e tolte), 6 ricerca per presa,
// 7 ripristino annullabile (http://localhost finto: la copia sta nella cache, che su file:// non c'e'), 8 Impostazioni ›
// Allenamento corta, 9 obiettivo fino a 7, 10 scritte e dimensione del testo, 11 nomi lunghi, 12 notifiche di base.
const fs=require('fs'),path=require('path'),R=path.resolve(__dirname,'..');fs.mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');
const API='https://gymboard-push.lrantucci52.workers.dev',HTTP='http://localhost:9465';
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
const es=(id,nome,o)=>Object.assign({id,nome,serie:3,rep:'8'},o);
const SCHEDA=[{id:'g1',nome:'Petto, spalle e tricipiti (pesante)',colore:'#f97316',esercizi:[
  es('e1','Panca Piana',{supersetGroup:'s1'}),es('e2','Croci ai cavi',{supersetGroup:'s1'}),es('e3','Squat'),
  {id:'k1',tipo:'cardio',nome:'Tapis roulant',minuti:20,parametri:[]},
  {id:'c1',tipo:'circuito',nome:'Finisher',giri:2,pausaEs:15,pausaUguale:true,pausaGiro:60,esercizi:[{id:'m2',nome:'Plank',modo:'tempo',sec:30,serie:1},{id:'m1',nome:'Burpees',modo:'rip',rep:'10',serie:1}]},
  {id:'st1',tipo:'stretching',nome:'',minuti:0,voci:[{id:'v1',nome:'Quadricipiti',sec:30,lati:2},{id:'v2',nome:'Schiena',sec:20,lati:1}]},
  es('e4','Curl'),es('e5','Lento Avanti'),es('e6','Alzate Laterali'),es('e7','Push Down')]}];
const sr=(p,r,c)=>({peso:p,rep:String(r),completata:c!==false,warmup:false,drops:[]});
const SESS=[
  {id:'s2',schedaId:'g1',data:d(2),ora:Date.now()-2*864e5,durata:50,note:'',esercizi:[
    {esercizioId:'e1',nome:'Panca Piana',presa:'Presa larga',serie:[sr(80,8),Object.assign(sr(80,8),{drops:[{peso:50,rep:'6',completata:true}]}),sr('','',false)]},
    {esercizioId:'e3',nome:'Squat',serie:[sr('','',false),sr('','',false)]},
    {tipo:'cardio',nome:'Tapis roulant',esercizioId:'k1',completata:true,minuti:20,parametri:[],serie:[]}]},
  {id:'s1',schedaId:'g1',data:d(9),ora:Date.now()-9*864e5,durata:45,note:'',esercizi:[{esercizioId:'e1',nome:'Panca Piana',presa:'Presa larga',serie:[sr(75,8)]},{esercizioId:'e9',nome:'Lat Machine',presa:'Presa stretta',serie:[sr(60,10)]}]}];
const DATI=o=>Object.assign({settings:{restTimer:90},scheda:SCHEDA,sessioni:SESS,peso:[],pr:{e1:{peso:80,data:d(2)},e9:{peso:60,data:d(9)}},esDb:[],presaDb:[]},o);
const SUB={endpoint:'https://web.push.apple.com/prova',expirationTime:null,keys:{p256dh:'B'.repeat(87),auth:'a'.repeat(22)}};
(async()=>{const b=await chromium.launch();
const apri=async(w,theme,dati,url,extra)=>{
  const ctx=await b.newContext({viewport:{width:w,height:w===320?568:780},colorScheme:theme,hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});
  const reqs=[];
  await ctx.route(API+'/**',r=>{const q=r.request();let j={};try{j=JSON.parse(q.postData()||'{}');}catch(e){}reqs.push(Object.assign({path:new URL(q.url()).pathname},j));r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}',headers:{'access-control-allow-origin':'*'}});});
  await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}',headers:{'access-control-allow-origin':'*'}}));
  await ctx.route(HTTP+'/**',r=>{const f=path.join(R,decodeURIComponent(new URL(r.request().url()).pathname));fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404,body:''});});
  const pg=await ctx.newPage(),errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(([s,x])=>{if(!localStorage.getItem('gymboard-v1')){localStorage.setItem('gymboard-v1',JSON.stringify(s));Object.keys(x||{}).forEach(k=>localStorage.setItem(k,x[k]));}},[dati,extra]);
  await pg.goto((url||'file://'+R)+'/Palestra.html');await pg.waitForTimeout(500);
  return {ctx,pg,errs,reqs,E:(f,a)=>pg.evaluate(f,a),W:ms=>pg.waitForTimeout(ms),U:async(f,ms)=>{for(let i=0;i<(ms||4000)/100;i++){if(await f())return true;await pg.waitForTimeout(100);}return false;}};
};
const uno=async(theme,w)=>{const T=theme+' '+w+': ';
  const {ctx,pg,errs,E,W}=await apri(w,theme,DATI());
  const chiudi=()=>E(()=>{closeMo();if(_sess)_chiudiSessione();}).then(()=>W(150));
  const undo=()=>E(()=>doUndo()).then(()=>W(200));

  // ── 11. nomi lunghi dei giorni e del programma ──
  await E(()=>{S.programmi[0].nome='Forza e ipertrofia inverno';go('scheda');renderAll();});await W(200);
  let v=await E(()=>{const t=document.querySelector('.day-t'),b=document.querySelector('.day-h [data-a=open-giorno]'),r=b.getBoundingClientRect(),m=document.querySelector('#prog-bar-wrap .row-t');
    return {righe:Math.round(t.getBoundingClientRect().height/parseFloat(getComputedStyle(t).lineHeight)),lb:b.getAttribute('aria-label'),dx:r.right<=innerWidth,prog:m.scrollWidth<=m.clientWidth,ico:!!b.querySelector('svg')&&!b.textContent.trim()};});
  ok(v.righe<=(w===320?3:2)&&v.ico&&v.dx&&/^Modifica Petto/.test(v.lb),T+'11. nome lungo del giorno su '+v.righe+' righe, matita al posto di “Modifica”');
  ok(v.prog,T+'11. riga Programma: “Programma” intero anche con un nome lungo');
  await pg.click('.day-h [data-a=open-giorno]');await W(300);ok(await E(()=>document.getElementById('mo-giorno').classList.contains('open')&&document.getElementById('g-id').value==='g1'),T+'11. la matita apre il foglio del giorno');
  await chiudi();

  // ── 10. barra in basso e dimensione del testo ──
  v=await E(()=>[...document.querySelectorAll('.bn-item')].map(i=>{const s=i.querySelector('span');return {f:parseFloat(getComputedStyle(i).fontSize),ok:s.scrollWidth<=s.clientWidth,l:i.getBoundingClientRect().width};}));
  ok(v.every(x=>x.ok&&x.f>=(w===320?9:10.5)&&Math.abs(x.l-v[0].l)<1),T+'10. barra in basso: scritte da '+v[0].f+' px, intere, voci larghe uguali');
  v=await E(()=>{const g=()=>({t:getComputedStyle(document.querySelector('.ex-row .row-t')).fontSize,n:getComputedStyle(document.querySelector('.bn-item')).fontSize,p:getComputedStyle(document.querySelector('.pg.on .pt')).fontSize}),o=[g()];
    const vero=_tsIphone;window._tsIphone=()=>23;const c=_testoIphone();o.push(g(),c,_testoIphone(),_ts);window._tsIphone=()=>13;_testoIphone();o.push(_ts);window._tsIphone=vero;_testoIphone();o.push(g(),_ts);return o;});
  const max=w===320?1.2:1.35;
  ok(v[0].t==='17px'&&Math.abs(parseFloat(v[1].t)-17*max)<.02&&v[1].n===v[0].n&&v[1].p===v[0].p,T+'10. testo grande sull’iPhone: 17 -> '+v[1].t+' (barra in basso e titoli fermi)');
  ok(v[2]===true&&v[3]===false&&v[4]===max&&v[5]===1&&v[6].t==='17px'&&v[7]===1,T+'10. mai piu’ piccolo di adesso; dove non si legge resta com’e’');

  // ── 1. pulsanti del recupero ──
  await E(()=>startSession('g1'));await W(500);
  await E(()=>{_restAperta=true;renderSessionPage();startExTimer(0,90);});await W(250);
  const mis=()=>E(()=>[...document.querySelectorAll('.rest-bar .rest-preset-btn,.rest-bar .rest-adj')].filter(x=>x.offsetParent).map(x=>{const r=x.getBoundingClientRect(),g=document.createRange();g.selectNodeContents(x);return {t:x.textContent.trim(),h:Math.round(r.height),fuori:g.getBoundingClientRect().width>r.width-2||r.right>innerWidth+1};}));
  v=await mis();
  ok(v.length>=2&&v.every(x=>x.h>=40&&!x.fuori)&&(w===320||v.filter(x=>/15/.test(x.t)).every(x=>x.h>=44)),T+'1. pulsanti della barra alti '+[...new Set(v.map(x=>x.h))].join('/')+' px, scritte intere ('+v.map(x=>x.t).join(' ')+')');
  await E(()=>restSkip());

  // ── 2. trascinando verso il bordo la pagina scorre ──
  await E(()=>{_sess.esercizi.forEach(e=>e.chiuso=true);renderSessionPage();document.getElementById('pg-session').scrollTop=0;});await W(100);
  v=await E(()=>{const c=document.getElementById('sess-es-0'),r=c.getBoundingClientRect();window.__t={c:c.querySelector('.ex-title')||c,x:r.left+60,y:r.top+20};
    window.__ev=(t,y)=>{const tt=new Touch({identifier:1,target:__t.c,clientX:__t.x,clientY:y});__t.c.dispatchEvent(new TouchEvent(t,{bubbles:true,cancelable:true,touches:/end|cancel/.test(t)?[]:[tt],targetTouches:/end|cancel/.test(t)?[]:[tt],changedTouches:[tt]}));};
    __ev('touchstart',__t.y);const p=document.getElementById('pg-session');return p.scrollHeight-p.clientHeight;});
  ok(v>150,T+'2. la pagina è più lunga dello schermo ('+v+' px)');
  await W(600);await E(()=>__ev('touchmove',innerHeight-12));await W(300);
  const s1=await E(()=>document.getElementById('pg-session').scrollTop);
  for(let i=0;i<40;i++){await W(100);if(await E(()=>{const p=document.getElementById('pg-session');return p.scrollTop>=p.scrollHeight-p.clientHeight-1;}))break;}
  v=await E(()=>{const p=document.getElementById('pg-session');return {s:p.scrollTop,m:p.scrollHeight-p.clientHeight};});
  ok(s1>0&&v.s>=v.m-1,T+'2. dito fermo vicino al fondo: scorre da sola fino in fondo ('+Math.round(s1)+' -> '+Math.round(v.s)+')');
  await E(()=>__ev('touchmove',innerHeight/2));await W(80);const f0=await E(()=>document.getElementById('pg-session').scrollTop);await W(300);
  ok(await E(x=>document.getElementById('pg-session').scrollTop===x,f0),T+'2. dito lontano dal bordo: si ferma');
  v=await E(()=>{const e=[...document.querySelectorAll('[id^=sess-es-]')].filter(x=>{const r=x.getBoundingClientRect();return r.height&&r.top<innerHeight-90;}).pop(),r=e.getBoundingClientRect();__ev('touchmove',r.top+r.height/2);__ev('touchend',r.top+r.height/2);return e.id;});
  await W(800);
  ok(await E(()=>_sess.esercizi[0].esercizioId!=='e1'&&_sess.esercizi.findIndex(e=>e.esercizioId==='e1')>3&&!_dragState&&!!_sess.riord),T+'2. lasciato: l’esercizio è dove l’hai messo');
  await chiudi();

  // ── 4. togliere un esercizio della scheda solo per oggi ──
  const nomi=()=>E(()=>_sess.esercizi.map(e=>e.nome).join('|'));
  await E(()=>startSession('g1'));await W(400);const tutti=await nomi();
  await E(()=>openSessEditEs(2));await W(250);ok(await E(()=>document.getElementById('es-del-btn').textContent==='Togli dall’allenamento'&&document.getElementById('es-del-btn').style.display===''),T+'4. matita di Squat: “Togli dall’allenamento”');
  await E(()=>document.getElementById('es-del-btn').click());await W(300);
  ok(!/Squat/.test(await nomi())&&await E(()=>!document.querySelector('.mo.open')&&giornoById('g1').esercizi.some(x=>x.id==='e3')),T+'4. niente segnato: tolto subito, la scheda non cambia');
  await undo();ok(await nomi()===tutti,T+'4. Annulla: torna al suo posto');
  // superset: tolto Panca, Croci resta da sola; Annulla li riunisce
  await E(()=>togliEs(0));await W(200);ok(await E(()=>_sess.esercizi[0].nome==='Croci ai cavi'&&!_sess.esercizi[0].supersetGroup&&!_sess.esercizi[0].chiuso),T+'4. tolto da un superset: il compagno resta da solo, e aperto');
  await undo();ok(await E(()=>_sess.esercizi[0].supersetGroup&&_sess.esercizi[0].supersetGroup===_sess.esercizi[1].supersetGroup),T+'4. Annulla: di nuovo in superset');
  // circuito intero e cardio, dal pulsante sotto la loro scheda
  await E(()=>{const i=_sess.esercizi.findIndex(e=>e.circuito);_sess.esercizi.forEach(e=>e.chiuso=false);renderSessionPage();document.querySelector('[data-a=togli-es][data-ei="'+i+'"]').click();});await W(250);
  ok(!/Plank|Burpees/.test(await nomi()),T+'4. circuito: si toglie intero');
  await E(()=>{const i=_sess.esercizi.findIndex(e=>e.tipo==='cardio');_sess.esercizi[i].completata=true;togliEs(i);});await W(250);
  ok(await E(()=>document.getElementById('mo-confirm').classList.contains('open')&&/Tapis roulant/.test(document.getElementById('confirm-title').textContent)&&document.getElementById('confirm-ok').classList.contains('destructive')),T+'4. con qualcosa di segnato chiede prima');
  await E(()=>document.getElementById('confirm-ok').click());await W(250);
  // bozza: gli esercizi tolti restano tolti e la domanda resta
  await E(()=>{_sess.esercizi[0].serie[0].peso='60';_sess.esercizi[0].serie[0].rep='8';_sess.esercizi[0].serie[0].completata=true;togliEs(_sess.esercizi.findIndex(e=>e.nome==='Curl'));});await W(200);
  v=await E(()=>JSON.parse(localStorage.getItem('gymboard-active')).sess.tolti.map(x=>x.nome).join());ok(v==='Finisher,Tapis roulant,Curl',T+'4. la bozza ricorda gli esercizi tolti ('+v+')');
  await E(()=>endSession());await W(300);
  v=await E(()=>_aggCorrenti.filter(a=>a.tipo==='tolto').map(a=>a.txt+':'+a.on+':'+a.sub));
  ok(v.length===3&&v.every(x=>/:false:/.test(x))&&/Circuito tolto/.test(v[0])&&/Cardio tolto/.test(v[1])&&/Esercizio tolto/.test(v[2]),T+'4. riepilogo: chiede se toglierli anche dalla scheda, spento ('+v.map(x=>x.split(':')[0])+')');
  await E(()=>document.getElementById('agg-'+_aggCorrenti.findIndex(a=>a.txt==='Curl')).click());await E(()=>saveSession());await W(350);
  v=await E(()=>({g:giornoById('g1').esercizi.map(x=>x.id).join(),s:S.sessioni[S.sessioni.length-1]}));
  ok(v.g==='e1,e2,e3,k1,c1,st1,e5,e6,e7',T+'4. acceso solo Curl: tolto dalla scheda; gli altri restano ('+v.g+')');
  ok(!('tolti' in v.s)&&!v.s.esercizi.some(e=>/Curl|Plank|Tapis/.test(e.nome)),T+'4. Storico: senza gli esercizi tolti e senza dati in più');
  await E(s=>{S.programmi[0].scheda=JSON.parse(JSON.stringify(s.scheda));S.scheda=getScheda();S.sessioni=JSON.parse(JSON.stringify(s.sessioni));S.pr=JSON.parse(JSON.stringify(s.pr));save();renderAll();},DATI());
  // tutti tolti: si puo' ancora uscire o aggiungere
  await E(()=>{startSession('g1');while(_sess.esercizi.length)togliEs(0);});await W(300);
  ok(await E(()=>!!document.querySelector('#pg-session [data-a=add-es-sess],#pg-session [onclick*=aggiungiInSess],#pg-session .btn')&&_sess.esercizi.length===0),T+'4. tolti tutti: l’allenamento resta aperto, senza errori');
  await chiudi();

  // ── 5. Storico: giorno, serie dimenticata, serie tolta ──
  const sess=()=>E(()=>JSON.parse(JSON.stringify(S.sessioni.find(s=>s.id==='s2'))));
  const prima=JSON.stringify(await sess()),prP=await E(()=>JSON.stringify(S.pr));
  await E(()=>{go('storico');openStoricoDetail('s2');});await W(300);await E(()=>sdModifica());await W(200);
  v=await E(()=>({d:document.getElementById('sd-data').value,max:document.getElementById('sd-data').max,add:document.querySelectorAll('[data-a=sd-aggiungi]').length,via:document.querySelectorAll('[data-a=sd-togli]').length,fuori:[...document.querySelectorAll('#storico-detail-content *')].some(e=>e.getBoundingClientRect().right>innerWidth+1)}));
  ok(v.d===d(2)&&v.max===d(0)&&v.add===2&&v.via===2&&!v.fuori,T+'5. Modifica: giorno (non futuro), “Aggiungi serie” su ogni esercizio con i pesi, × sulle serie fatte');
  const metti=(q,x)=>E(([q,x])=>{const el=typeof q==='string'?document.querySelector(q):[...document.querySelectorAll(q[0])].slice(q[1])[0];el.value=x;el.dispatchEvent(new Event('input',{bubbles:true}));},[q,x]);
  // domani: rifiutato
  await metti('#sd-data',d(-1));await E(()=>sdSalva());await W(150);ok(JSON.stringify(await sess())===prima&&await E(()=>document.getElementById('mo-storico-detail').classList.contains('sd-mod')),T+'5. un giorno futuro non si salva, il foglio resta aperto');
  // serie dimenticata su Panca (85 x 6), su Squat (100 x 5) e una riga lasciata vuota
  await metti('#sd-data',d(12));
  await E(()=>document.querySelectorAll('[data-a=sd-aggiungi]')[0].click());await W(80);
  ok(await E(()=>document.activeElement.closest('.sd-s')&&document.activeElement.dataset.t==='n'&&document.activeElement.dataset.c==='peso'),T+'5. Aggiungi serie: il cursore è già sul peso della riga nuova');
  await metti(['#sd-es-0 .det-in[data-t=n]',0],'85');await metti(['#sd-es-0 .det-in[data-t=n]',1],'6');
  await E(()=>{document.querySelectorAll('[data-a=sd-aggiungi]')[1].click();document.querySelectorAll('[data-a=sd-aggiungi]')[1].click();});
  await metti(['#sd-es-1 .det-in[data-t=n]',0],'100');await metti(['#sd-es-1 .det-in[data-t=n]',1],'5');
  // tolta la seconda di Panca (con il suo drop)
  await E(()=>document.querySelectorAll('#sd-es-0 [data-a=sd-togli]')[1].click());await W(60);
  v=await E(()=>({n:[...document.querySelectorAll('#sd-es-0 .sd-s .det-n')].map(x=>x.textContent).join(),dr:document.querySelectorAll('#sd-es-0 .drop').length,al:document.querySelectorAll('#sd-es-0 .sd-s')[1].querySelector('.det-in').getAttribute('aria-label')}));
  ok(v.n==='1,2'&&v.dr===0&&/serie 2$/.test(v.al),T+'5. × toglie la serie e il suo drop, le altre si rinumerano');
  await E(()=>sdSalva());await W(300);v=await sess();
  ok(v.data===d(12)&&v.esercizi[0].serie.map(x=>x.completata?x.peso+'x'+x.rep:'-').join()==='80x8,85x6,-'&&v.esercizi[0].serie[1].drops.every(x=>!x.completata),T+'5. salvato: giorno nuovo, serie tolta e serie aggiunta ('+v.esercizi[0].serie.map(x=>x.completata?x.peso+'x'+x.rep:'-').join()+')');
  ok(v.esercizi[1].serie.map(x=>x.completata?x.peso+'x'+x.rep:'-').join()==='100x5,-',T+'5. esercizio mai fatto: la serie dimenticata si aggiunge; la riga vuota no');
  ok(await E(x=>S.pr.e1.peso===85&&S.pr.e1.data===x&&S.pr.e3.peso===100&&S.pr.e3.data===x,d(12)),T+'5. record ricalcolati, con il giorno giusto');
  ok(await E(()=>/85/.test(document.getElementById('storico-detail-content').textContent)&&document.querySelectorAll('#storico-list .row').length===2),T+'5. dettaglio e Storico aggiornati');
  await undo();ok(JSON.stringify(await sess())===prima&&await E(()=>JSON.stringify(S.pr))===prP,T+'5. Annulla: allenamento e record com’erano');
  // memoria piena: resta in modifica con i campi scritti
  await E(()=>sdModifica());await W(100);await metti('#sd-data',d(3));
  await E(()=>{window.__s=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('piena','QuotaExceededError');};sdSalva();Storage.prototype.setItem=window.__s;});await W(200);
  ok(JSON.stringify(await sess())===prima&&await E(x=>document.getElementById('sd-data').value===x,d(3)),T+'5. memoria piena: niente cambia, i campi restano scritti');
  await chiudi();

  // ── 6. ricerca nello Storico: nome e presa ──
  const cerca=q=>E(q=>{document.getElementById('storico-search').value=q;renderStorico();return document.querySelectorAll('#storico-list .row').length+' '+document.getElementById('storico-sub').textContent;},q);
  ok(await cerca('larga')==='2 2 allenamenti trovati'&&await cerca('STRETTA lat')==='1 1 allenamento trovato'&&/^0/.test(await cerca('panca stretta'))&&await cerca('')==='2 2 allenamenti',T+'6. cerca per presa, o nome e presa insieme (dello stesso esercizio)');

  // ── 8. Impostazioni › Allenamento corta ──
  await E(()=>openSettings('allenamento'));await W(300);
  v=await E(()=>({n:[...document.querySelectorAll('#set-p-allenamento .cell')].filter(x=>x.offsetParent).length,h:document.getElementById('set-p-allenamento').scrollHeight}));
  ok(v.n===8,T+'8. Allenamento: 5 opzioni (dalla v66 anche i commenti) e 3 pagine (prima 17 righe)');
  for(const [id,tit,campo] of [['al-recupero','Recupero','set-timer-last'],['al-serie','Inserimento rapido','set-serie-pm'],['al-esercizi','Apertura esercizi','set-es-chiudibili']]){
    await E(()=>document.querySelector('#mo-settings .mb2').scrollTop=0);await pg.click('[data-a=set-pnl][data-id='+id+']');await W(300);
    v=await E(c=>{const t=document.getElementById('set-sh-t');return {t:t.textContent,l:document.getElementById('set-sh-l').textContent+'/'+document.getElementById('set-sh-l').getAttribute('aria-label'),c:!!document.getElementById(c).closest('.cell').offsetParent,in:t.scrollWidth<=t.clientWidth};},campo);
    ok(v.t===tit&&v.l==='Allenamento/Torna a Allenamento'&&v.c&&v.in,T+'8. '+tit+': titolo intero, si torna ad Allenamento');
    await pg.click('#set-sh-l');await W(300);ok(await E(()=>_setQui()==='allenamento'),T+'8. indietro: Allenamento');
  }
  // Salva da una pagina interna: salva e torna ad Allenamento
  await E(()=>{setPnl('al-serie');document.getElementById('set-serie-copia').checked=true;saveSettings();});await W(300);
  ok(await E(()=>S.settings.serieCopia===true&&_setQui()==='allenamento'&&document.getElementById('mo-settings').classList.contains('open')),T+'8. Salva da Inserimento rapido: salvato, si torna ad Allenamento');
  // gesto dal bordo e foglio tirato giu': una pagina alla volta
  const gesto=async(x0,y0,x1,y1)=>{await E(([x0,y0])=>{const el=document.elementFromPoint(x0,y0);window.__g=(t,x,y)=>{const tt=new Touch({identifier:2,target:el,clientX:x,clientY:y});el.dispatchEvent(new TouchEvent(t,{bubbles:true,cancelable:true,touches:t==='touchend'?[]:[tt],targetTouches:t==='touchend'?[]:[tt],changedTouches:[tt]}));};__g('touchstart',x0,y0);},[x0,y0]);
    for(let i=1;i<=6;i++){await E(([x,y])=>__g('touchmove',x,y),[x0+(x1-x0)*i/6,y0+(y1-y0)*i/6]);await W(16);}await E(([x,y])=>__g('touchend',x,y),[x1,y1]);await W(500);};
  await E(()=>setPnl('al-esercizi'));await W(300);const yy=await E(()=>document.querySelector('#mo-settings .mb2').getBoundingClientRect().top+140);
  await gesto(10,yy,w-40,yy);ok(await E(()=>_setQui()==='allenamento'),T+'8. dal bordo verso destra: Allenamento');
  await gesto(10,yy,w-40,yy);ok(await E(()=>_setQui()===''),T+'8. di nuovo: elenco delle Impostazioni');
  await E(()=>setPnl('al-recupero'));await W(500);await gesto(w/2,yy-110,w/2,yy+160);ok(await E(()=>_setQui()==='allenamento'&&document.getElementById('mo-settings').classList.contains('open')),T+'8. foglio tirato giù: una pagina indietro');
  // Principiante: niente pagine interne, e dalla Guida si arriva ad Allenamento
  await E(()=>{closeMo();S.settings.livello='principiante';save();openSettings('allenamento');});await W(300);
  v=await E(()=>({n:[...document.querySelectorAll('#set-p-allenamento .cell')].filter(x=>x.offsetParent).length,go:[...document.querySelectorAll('#set-p-allenamento .set-go')].filter(x=>x.offsetParent).length,g:_gdDove(['Impostazioni › Allenamento › Apertura esercizi','set:al-esercizi']).join('|')}));
  ok(v.n===4&&v.go===0&&v.g==='Impostazioni › Allenamento|set:allenamento',T+'8. Principiante: quattro opzioni, nessuna pagina interna, nemmeno dalla Guida');
  await E(()=>{closeMo();S.settings.livello='avanzato';save();});

  // ── 9. obiettivo settimanale fino a 7 ──
  await E(()=>openSettings('scheda'));await W(200);await pg.selectOption('#set-streak-days','7');await E(()=>saveSettings());await W(200);
  ok(await E(()=>S.settings.streakMinDays===7&&document.getElementById('set-streak-days').options.length===7),T+'9. obiettivo 7 allenamenti: salvato');
  ok(await E(()=>{_bvSett(7);const a=_bvG;_bvSett(8);const c=_bvG;return a===7&&c===3&&document.querySelectorAll('.bv-gopt').length===7;}),T+'9. anche nel benvenuto');
  ok(await E(()=>{closeMo();S.sessioni=[];for(let i=0;i<14;i++){const x=new Date(_lunedi());x.setDate(x.getDate()-14+i);S.sessioni.push({id:'z'+i,data:ymd(x),esercizi:[]});}return streakCount();})===2,T+'9. due settimane da 7 giorni: 2 settimane di fila');

  // ── 12. chi manda la notifica: GymBoard, se non si usa gia' ntfy ──
  v=await E(()=>{const p=(m,t,sub)=>{const s=S.settings;if(m)s.notifMode=m;else delete s.notifMode;s.ntfyTopic=t;if(sub)localStorage.setItem('gymboard-push',JSON.stringify(sub));else localStorage.removeItem('gymboard-push');return _notifMode();};
    const u={endpoint:'https://x/1',keys:{p256dh:'a',auth:'b'}};const o=[p('',''),p('ntfy',''),p('','canale'),p('ntfy','canale'),p('gymboard','canale'),p('ntfy','',u),p('','')];return o.join();});
  ok(v==='gymboard,gymboard,ntfy,ntfy,gymboard,ntfy,gymboard',T+'12. di base GymBoard; chi usa ntfy (o l’ha spenta apposta) resta com’era');
  await E(()=>openSettings('notifiche'));await W(200);ok(await E(()=>document.getElementById('notif-gymboard').offsetParent&&!document.getElementById('notif-ntfy').offsetParent&&document.querySelector('[data-notif-opt=gymboard]').classList.contains('on')),T+'12. Suono e notifiche: si apre su GymBoard');
  ok(!errs.length,T+'nessun errore JavaScript '+errs.join(' | '));
  await ctx.close();
};

// ── 3. conto alla rovescia: notifica a telefono bloccato, app chiusa ──
const conto=async()=>{const T='3. ';
  const {ctx,errs,reqs,E,W,U}=await apri(390,'light',DATI({settings:{restTimer:90,notifMode:'gymboard'}}),null,{'gymboard-push':JSON.stringify(SUB)});
  await E(()=>{window.__avv=[];const f=_avvisoTesto;window._avvisoTesto=(a,t,x)=>{__avv.push([a,t,!!x]);return f(a,t,x);};window.__bip=0;window.playBeep=()=>{__bip++;};startSession('g1');});await W(300);
  const iC=await E(()=>_sess.esercizi.findIndex(e=>e.nome==='Plank')),iS=await E(()=>_sess.esercizi.findIndex(e=>e.tipo==='stretching'));
  await E(i=>ciTempo(i,0),iC);await U(()=>reqs.length>=1);
  let end=await E(()=>_tempo.end),r=reqs[0];
  ok(r&&r.path==='/schedule'&&r.body==='Tempo finito.'&&Math.abs(r.at-end)<=5&&!/Plank/.test(JSON.stringify(reqs)),T+'circuito: notifica programmata all’ora di fine, al server solo il testo generico');
  ok(await E(()=>__avv.some(x=>x[1]==='Tempo finito: Plank.'&&!x[2])),T+'il nome dell’esercizio resta sul telefono');
  // app chiusa e riaperta: il conto continua dalla stessa ora
  const riapri=(f,a)=>E(([f,a])=>{quickSaveSession();const o=JSON.parse(localStorage.getItem('gymboard-active'));(new Function('o','a',f))(o,a);
    clearInterval(_tempo.iv);_tempo=null;_sess=null;document.getElementById('pg-session').classList.remove('on');localStorage.setItem('gymboard-active',JSON.stringify(o));_checkRecovery();const b=[...document.querySelectorAll('.rec-banner button')].find(x=>/Riprendi/.test(x.textContent));b.click();},[f,a]).then(()=>W(400));
  await riapri('');ok(await E(e=>_tempo&&_tempo.end===e&&/^0:(30|2)/.test(document.querySelector('.ci-play.run').textContent),end),T+'app chiusa e ripresa: il conto continua dall’ora giusta');
  // finito mentre era chiusa: i secondi vanno nel campo, senza bip, e la serie la segna l'utente
  await riapri('o.tempo.end=Date.now()-5000;');v=await E(i=>({t:_tempo,s:_sess.esercizi[i].serie[0],b:__bip}),iC);
  ok(!v.t&&String(v.s.sec)==='30'&&!v.s.completata&&v.b===0,T+'finito ad app chiusa: 30 secondi nel campo, serie da segnare, nessun bip in ritardo');
  // fermato: notifica annullata
  await W(300);reqs.length=0;await E(i=>{_sess.esercizi[i].serie[0].sec='';ciTempo(i,0);},iC);await U(()=>reqs.length>=1);await E(i=>ciTempo(i,0),iC);
  ok(await U(()=>reqs.some(x=>x.path==='/cancel'))&&await E(()=>!_tempo),T+'fermato: notifica annullata');
  // stretching per lato: due avvisi insieme, "Cambia lato" e la fine
  await W(300);reqs.length=0;await E(()=>{__avv.length=0;});await E(i=>stTempo(i,0),iS);await U(()=>reqs.filter(x=>x.path==='/schedule').length>=2);
  end=await E(()=>_tempo.end);const p=reqs.filter(x=>x.path==='/schedule');
  ok(p.length===2&&p.some(x=>x.body==='Cambia lato.'&&Math.abs(x.at-end)<=5&&x.slot!=='test')&&p.some(x=>x.body==='Tempo finito.'&&Math.abs(x.at-end-30000)<=5&&x.slot==='test'),T+'stretching per lato: “Cambia lato” e, 30 s dopo, la fine');
  ok(await E(()=>__avv.some(x=>x[1]==='Cambia lato: Quadricipiti.')&&__avv.some(x=>x[1]==='Tempo finito: Quadricipiti.'&&x[2])),T+'i nomi dello stretching restano sul telefono');
  // chiusa durante il primo lato, riaperta durante il secondo
  await riapri('o.tempo.end=Date.now()-10000;');v=await E(()=>_tempo&&{l:_tempo.lato,r:_tempo.end-Date.now()});
  ok(v&&v.l===2&&v.r>17000&&v.r<=20000,T+'riaperta 10 s dopo il primo lato: è nel secondo, con 20 s');
  await riapri('o.tempo.end=Date.now()-1000;');ok(await E(i=>!_tempo&&!_sess.esercizi[i].voci[0].fatto,iS),T+'finito anche il secondo: si ferma, la spunta la metti tu');
  // conto e recupero insieme: la notifica e' quella che scade prima
  await W(300);reqs.length=0;await E(i=>{stTempo(i,1);startExTimer(0,90);},iS);await U(()=>reqs.some(x=>x.path==='/schedule'&&x.body==='Tempo finito.'));
  ok((x=>x&&x.body==='Tempo finito.')(reqs.filter(x=>x.path==='/schedule').pop()),T+'con il recupero in corso: suona prima quello che finisce prima');
  reqs.length=0;await E(i=>stTempo(i,1),iS);ok(await U(()=>reqs.some(x=>x.path==='/schedule'&&/^Recupero finito/.test(x.body))),T+'fermato il conto: torna la notifica del recupero');
  // esercizio tolto o allenamento chiuso con il conto in corso: niente notifiche orfane
  await E(()=>restSkip());await W(400);reqs.length=0;await E(i=>stTempo(i,1),iS);await U(()=>reqs.length>=1);await E(i=>togliEs(i),iS);
  ok(await U(()=>reqs.some(x=>x.path==='/cancel'))&&await E(()=>!_tempo),T+'esercizio tolto con il conto in corso: conto e notifica annullati');
  ok(!errs.length,T+'nessun errore JavaScript '+errs.join(' | '));
  await ctx.close();
};
let v;

// ── 7. ripristino annullabile ──
const ripristino=async(theme,w)=>{const T='7. '+theme+' '+w+': ';
  const {ctx,pg,errs,E,W,U}=await apri(w,theme,DATI(),HTTP);
  const altro={programmi:[{id:'p9',nome:'Altra',scheda:[{id:'x1',nome:'Gambe',esercizi:[es('y1','Leg Press')]}]}],programmaAttivoId:'p9',sessioni:[],peso:[],pr:{},settings:{restTimer:60},esDb:[],presaDb:[]};
  const rip=()=>E(a=>_bkRipristina(JSON.parse(JSON.stringify(a))),altro).then(()=>W(250)).then(()=>E(()=>document.getElementById('confirm-ok').click())).then(()=>W(500));
  const dati=()=>E(()=>{const x=JSON.parse(localStorage.getItem('gymboard-v1'));return JSON.stringify([x.programmi,x.sessioni,x.pr,x.settings,x.peso]);});
  const pr=await dati();
  await rip();ok(await E(()=>getScheda()[0].nome==='Gambe'&&/Backup ripristinato/.test(document.querySelector('.undo').textContent)),T+'ripristinato, con “Annulla” in basso');
  await E(()=>{doUndo();go('scheda');});await W(300);ok(await dati()===pr&&await E(()=>/Petto/.test(document.querySelector('#scheda-list').textContent)),T+'Annulla: tutto com’era prima');
  await E(()=>openSettings('backup'));await W(500);ok(await E(()=>!document.getElementById('set-bk-prima').offsetParent),T+'annullato: la riga nelle Impostazioni non c’è');
  await E(()=>closeMo());
  // piu' tardi, dalle Impostazioni
  await rip();await E(()=>hideUndo());await E(()=>{S.sessioni.unshift({id:'n1',data:today(),ora:Date.now()+1000,esercizi:[]});save();});
  await E(()=>openSettings('backup'));await W(500);
  v=await E(()=>{const b=document.getElementById('set-bk-prima');b.scrollIntoView({block:'center'});return b.offsetParent?b.textContent:'';});ok(v==='Annulla l’ultimo ripristino',T+'Impostazioni › Backup: “'+v+'”');
  await pg.click('#set-bk-prima');await W(300);
  v=await E(()=>({t:document.getElementById('confirm-title').textContent,m:document.getElementById('confirm-msg').textContent,r:document.getElementById('confirm-ok').classList.contains('destructive')}));
  ok(v.t==='Annullare il ripristino?'&&/anche un allenamento salvato/.test(v.m)&&v.r,T+'chiede conferma e dice cosa si perde');
  await E(()=>document.getElementById('confirm-ok').click());await W(400);ok(await dati()===pr&&await E(()=>!document.querySelector('.mo.open')),T+'confermato: di nuovo i dati di prima');
  // dopo 30 giorni la copia non si offre piu'; con Cancella tutti i dati sparisce
  await rip();await E(()=>_primaLeggi().then(p=>{p.quando-=31*864e5;return caches.open('gb-prima').then(c=>c.put('./prima',new Response(JSON.stringify(p))));}));
  ok(await E(()=>_primaLeggi())===null&&await U(()=>E(()=>caches.open('gb-prima').then(c=>c.match('./prima')).then(r=>!r))),T+'dopo 30 giorni la copia si toglie da sola');
  // allenamento in corso: non si annulla il ripristino
  await rip();await E(()=>{startSession(getScheda()[0].id);});await W(300);
  ok(await E(()=>_primaLeggi().then(p=>_primaTorna(p)))===false&&await E(()=>getScheda()[0].nome==='Gambe'),T+'con un allenamento in corso non si annulla');
  await E(()=>_chiudiSessione());
  // app vuota (telefono nuovo): niente "Annulla", non c'e' nulla da riprendere
  await E(()=>_primaVia());await E(()=>{hideUndo();S.programmi=[{id:'p0',nome:'Programma 1',scheda:[]}];S.programmaAttivoId='p0';S.scheda=getScheda();S.sessioni=[];S.peso=[];save();});
  await rip();ok(await E(()=>!document.querySelector('.undo.on,.undo.show')&&_primaLeggi().then(p=>p===null)),T+'telefono nuovo: niente “Annulla”');
  ok(!errs.length,T+'nessun errore JavaScript '+errs.join(' | '));
  await ctx.close();
};
try{
  // parti indipendenti, insieme: ognuna nel suo contesto
  await Promise.all([uno('light',390),uno('dark',320),conto(),ripristino('light',390)]);
}catch(e){console.log('INTERROTTO',e.message);fail++;}
await b.close();
console.log('\nRISULTATO: '+pass+' superati, '+fail+' falliti');process.exit(fail?1:0);
})();
