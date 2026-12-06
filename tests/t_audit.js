// Correzioni della v41 (controllo della v40 con il motore di Safari, WebKit, a 320 px): campo kg svuotato (resta vuoto,
// non 0), spunta automatica che non torna da sola su una serie tolta a mano, "nuovo record" solo se batte un peso gia'
// fatto, corpo libero "+10 kg" nel riepilogo, recupero dell'esercizio nella barra (v42), backup cifrato rovinato sullo
// stesso telefono ("danneggiato", non "Password sbagliata").
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const BASE={settings:{restTimer:90,esChiudibili:false,autoSpunta:true},programmaAttivoId:'p1',
  programmi:[{id:'p1',nome:'Uno',scheda:[{id:'g1',nome:'Giorno A',colore:'#f97316',esercizi:[
      {id:'pp',nome:'Panca Piana',serie:3,rep:'8',recupero:120},{id:'tr',nome:'Trazioni',serie:2,rep:'8',corpoLibero:true}]}]}],
  sessioni:[],peso:[]};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
await ctx.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{get:()=>true});});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(base=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify(base));},BASE);
await pg.goto(APP);await pg.waitForTimeout(600);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
const nuovo=()=>E(()=>{closeMo();_sess=null;localStorage.removeItem('gymboard-active');document.getElementById('pg-session').classList.remove('on');startSession('g1');});
const kg=(ei,si)=>`#set-row-${ei}-${si} input[data-kg]`,rip=(ei,si)=>`#set-row-${ei}-${si} input:not([data-kg])`;
const fatta=(ei,si)=>E(([a,c])=>!!_sess.esercizi[a].serie[c].completata,[ei,si]);
const chiudiTastiera=async()=>{await E(()=>{var a=document.activeElement;if(a&&a.blur)a.blur();});await W(250);};
const scrivi=async(sel,v)=>{await pg.click(sel);await pg.fill(sel,v);};
const notif=()=>E(()=>document.getElementById('notif').textContent);

await nuovo();await W(400);
// ── barra del recupero ferma: mostra il recupero dell'esercizio in corso (2 min), non quello generale (1:30)
// (nella v41 era il timer nella scheda dell'esercizio, tolto nella v42: il recupero sta solo nella barra)
const barT=()=>E(()=>(document.querySelector('#rest-t .ms-v')||{}).textContent);
ok(await barT()==='2 min','barra ferma: il recupero dell\'esercizio in corso (2 min), non quello generale (1:30)');
await E(()=>document.querySelector('#sess-es-1 .set-inp').focus());await W(150);
ok(await barT()==='1:30','scrivendo in un esercizio senza recupero suo: quello generale (1:30)');
await E(()=>{document.activeElement.blur();document.querySelector('#sess-es-0 .set-inp').focus();});await W(150);
await E(()=>document.activeElement.blur());await W(150);
ok(await barT()==='2 min','di nuovo sulla Panca: 2 min');
await E(()=>restToggle());await W(200);
ok(await E(()=>_exTimers[0]&&_exTimers[0].running&&_exTimers[0].total===120&&_restTotal===120),'"Avvia": parte il recupero della Panca, 2 min');
await E(()=>restSkip());await W(150);
ok(await E(()=>!_restRunning&&_activeExTimerKey===null)&&await barT()==='2 min','"Salta": la barra torna ferma su 2 min');
await E(()=>{_exTimers={};_activeExTimerKey=null;_restRunning=false;renderSessionPage();});

// ── campo kg svuotato: resta vuoto (non 0), anche dopo che la pagina si ridisegna
await scrivi(kg(0,0),'80');await pg.fill(kg(0,0),'');await W(100);
ok(await E(()=>_sess.esercizi[0].serie[0].peso===''),'kg scritto e cancellato: il dato e\' vuoto (non 0)');
await chiudiTastiera();await E(()=>renderSessionPage());await W(100);
ok(await E(()=>document.querySelector('#set-row-0-0 input[data-kg]').value===''),'dopo un ridisegno il campo resta vuoto (niente "0")');
await scrivi(kg(0,0),'0');await chiudiTastiera();
ok(await E(()=>_sess.esercizi[0].serie[0].peso===0),'"0" scritto apposta resta 0');
await pg.fill(kg(0,0),'');await chiudiTastiera();

// ── spunta automatica: serie segnata a mano con la tastiera aperta (iPhone: il tocco sul pulsante non chiude la
//    tastiera), poi tolta: non si risegna da sola quando si scrive in un'altra serie
// (come WebKit/iPhone: il campo attivo tolto dalla pagina quando si ridisegna non manda "change" ne' "focusout";
//  Chromium li manda: qui si fermano, solo durante il ridisegno)
await E(()=>{window._rsp=renderSessionPage;window._inR=false;renderSessionPage=function(){window._inR=true;try{return window._rsp.apply(this,arguments);}finally{window._inR=false;}};
  window._comeWebKit=e=>{if(window._inR)e.stopImmediatePropagation();};
  ['focusout','change','blur'].forEach(n=>window.addEventListener(n,window._comeWebKit,true));});
await scrivi(kg(0,0),'62.5');await pg.click(rip(0,0));await pg.keyboard.type('8');await W(300);
await E(()=>document.querySelector('#set-row-0-0 .set-chk').click());await W(200);
ok(await fatta(0,0)&&await E(()=>_sess.esercizi[0].serie[0].peso===62.5),'segnata a mano (tastiera aperta): 62,5 x 8');
await W(1100);await pg.click('#set-row-0-0 .set-chk');await W(200);
ok(!await fatta(0,0),'tolta a mano');
await scrivi(kg(0,1),'60');await chiudiTastiera();
ok(!await fatta(0,0),'scritto in un\'altra serie e chiusa la tastiera: la serie tolta resta tolta');
ok(!await fatta(0,1),'la serie con solo il peso non si segna');
await scrivi(rip(0,1),'8');await chiudiTastiera();
ok(await fatta(0,1)&&!await fatta(0,0),'la serie completata si segna da sola, quella tolta no');
await E(()=>{['focusout','change','blur'].forEach(n=>window.removeEventListener(n,window._comeWebKit,true));renderSessionPage=window._rsp;});

// ── prima volta: il record si salva ma non si annuncia come "nuovo record"; poi si'
await scrivi(rip(1,0),'8');await scrivi(kg(1,1),'10');await scrivi(rip(1,1),'6');await chiudiTastiera();
await E(()=>{endSession();});await W(300);
const riep=await E(()=>document.getElementById('session-end-summary').textContent);
ok(/\+10 kg il peso massimo/.test(riep),'corpo libero nel riepilogo: "+10 kg il peso massimo"');
ok(/60 kg il peso massimo/.test(riep)&&!/Record/.test(riep),'riepilogo della prima volta: niente "Record"');
await E(()=>saveSession());await W(200);
ok(await E(()=>S.sessioni.length===1&&S.pr.pp&&S.pr.pp.peso===60&&S.pr.tr&&S.pr.tr.peso===10),'record salvati (60 kg, +10 kg)');
ok(!/record/.test(await notif()),'prima volta: il messaggio non parla di "nuovi record" ('+await notif()+')');
await nuovo();await W(300);
await scrivi(kg(0,0),'65');await scrivi(rip(0,0),'8');await chiudiTastiera();
await E(()=>{endSession();saveSession();});await W(200);
ok(/1 nuovo record/.test(await notif()),'peso piu\' alto della volta prima: "1 nuovo record" ('+await notif()+')');

// ── backup cifrato rovinato, sullo stesso telefono: "danneggiato", niente richiesta della password
await E(async()=>{const sale=crypto.getRandomValues(new Uint8Array(16));const raw=await _bkDeriva('segreta1',sale,BK_GIRI);
  const k=_bkLeggi();k.ck=_b64(raw);k.cs=_b64(sale);k.cg=BK_GIRI;_bkScrivi(k);});
const testo=await E(async()=>{const p=await _bkPrepara();return await p.file.text();});
ok(JSON.parse(testo).gymboard==='backup-cifrato','file cifrato preparato');
const rovinato=(()=>{const f=JSON.parse(testo);const x=Buffer.from(f.dati,'base64');x[20]^=0xff;f.dati=x.toString('base64');return JSON.stringify(f);})();
const prima=await E(()=>localStorage.getItem('gymboard-v1'));
await E(()=>{closeMo();openSettings('backup');});await W(300);
await pg.setInputFiles('#import-file-input',{name:'rovinato.json',mimeType:'application/json',buffer:Buffer.from(rovinato)});await W(1200);
ok(/danneggiato/.test(await notif()),'stesso telefono, file rovinato: "Questo backup è danneggiato"');
ok(await E(()=>!document.getElementById('mo-bkpw').classList.contains('open')&&!document.getElementById('mo-confirm').classList.contains('open')),'nessuna richiesta di password, nessuna conferma');
ok(await E(()=>localStorage.getItem('gymboard-v1'))===prima,'dati come prima');
await pg.setInputFiles('#import-file-input',{name:'buono.json',mimeType:'application/json',buffer:Buffer.from(testo)});await W(1200);
ok(await E(()=>document.getElementById('mo-confirm').classList.contains('open')),'lo stesso file non rovinato: si apre senza password (conferma del ripristino)');
await E(()=>closeMo());

ok(!errs.length,'nessun errore JavaScript '+JSON.stringify(errs.slice(0,3)));
console.log(out.join('\n'));console.log('RISULTATO: '+pass+' ok, '+fail+' falliti');
await b.close();process.exit(fail?1:0);})().catch(e=>{console.log('INTERROTTO',e);process.exit(1);});
