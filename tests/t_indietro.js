// v46: Impostazioni, dentro una sezione: trascinare giu' e il gesto dal bordo sinistro tornano all'elenco;
// fogli con la tastiera aperta (iPhone): velo e foglio nella parte visibile, testata sotto la barra di stato.
// La tastiera si imita con un visualViewport finto (Chromium non ha la tastiera dell'iPhone).
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
// visualViewport finto: height/offsetTop si cambiano dal test con __vv(h,top)
const finto=()=>{
  const t=new EventTarget();let h=window.innerHeight,o=0;
  const vv={get height(){return h;},get offsetTop(){return o;},get width(){return window.innerWidth;},get offsetLeft(){return 0;},scale:1,pageTop:0,pageLeft:0,
    addEventListener:(...a)=>t.addEventListener(...a),removeEventListener:(...a)=>t.removeEventListener(...a)};
  Object.defineProperty(window,'visualViewport',{value:vv,configurable:true});
  window.__vv=(nh,no)=>{h=nh;o=no;t.dispatchEvent(new Event('resize'));};
};
(async()=>{const b=await chromium.launch();
for(const [nome,dev] of [['390',devices['iPhone 15 Pro']],['320',{...devices['iPhone SE'],viewport:{width:320,height:568}}]]){
const ctx=await b.newContext({...dev});await ctx.addInitScript(finto);
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await require('./scheda_prova').semina(pg);await pg.goto(APP);await pg.waitForTimeout(400);
const E=(f,a)=>pg.evaluate(f,a),W=ms=>pg.waitForTimeout(ms);
const cdp=await ctx.newCDPSession(pg);const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
const muovi=async(x,y,dx,dy,passi,ms)=>{await touch('touchStart',x,y);for(let i=1;i<=passi;i++){await touch('touchMove',x+dx*i/passi,y+dy*i/passi);await W(ms);}await touch('touchEnd');await W(500);};
const aperto=id=>E(id=>document.getElementById(id).classList.contains('open'),id);
const sezione=()=>E(()=>{const p=document.querySelector('#mo-settings .set-pnl.on');return p?p.id:'';});
const titolo=()=>E(()=>document.getElementById('set-sh-t').textContent);
const P='['+nome+'] ';

// ── 1. trascinare giu' dentro una sezione: torna all'elenco, le Impostazioni restano aperte e i valori pure ──
await E(()=>{openSettings('allenamento');});await W(400);
await E(()=>{const c=document.getElementById('set-auto-spunta');c.checked=!c.checked;});
let h=await E(()=>{const r=document.querySelector('#mo-settings .sh-t').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await muovi(h.x,h.y,0,260,10,25);
ok(await aperto('mo-settings')&&await sezione()==='set-main'&&await titolo()==='Impostazioni'&&!(await aperto('mo-choice')),
  P+'sezione Allenamento, trascinata giu\': torna all\'elenco, Impostazioni aperte, nessuna domanda');
ok(await E(()=>!document.querySelector('#mo-settings .mb2').style.transform),P+'il foglio torna al suo posto');
ok(await E(()=>document.getElementById('set-auto-spunta').checked!==(S.settings.autoSpunta===true)),P+'l\'interruttore cambiato resta cambiato (si salva con Salva)');
// dall'elenco, trascinata giu': con la modifica non salvata si chiede, come prima
await muovi(h.x,h.y,0,260,10,25);
ok(await aperto('mo-choice')&&await E(()=>document.getElementById('choice-title').textContent==='Ignorare le modifiche?'),P+'dall\'elenco, con modifiche: si chiede come prima');
await E(()=>{[...document.querySelectorAll('#choice-acts button')].find(b=>b.textContent==='Ignora modifiche').click();});await W(400);
ok(!(await aperto('mo-settings')),P+'Ignora modifiche: Impostazioni chiuse');
// dall'elenco senza modifiche: si chiude
await E(()=>openSettings());await W(400);
await muovi(h.x,h.y,0,260,10,25);
ok(!(await aperto('mo-settings')),P+'dall\'elenco, senza modifiche: trascinata giu\' si chiude');

// ── 2. gesto dal bordo sinistro verso destra ──
await E(()=>{openSettings('aspetto');});await W(400);
const bordo=await E(()=>{const r=document.querySelector('#mo-settings .mb2').getBoundingClientRect();return {x:r.left+6,y:r.top+r.height/2,w:r.width};});
// corto: la pagina rientra
await muovi(bordo.x,bordo.y,60,4,6,30);
ok(await sezione()==='set-p-aspetto'&&await E(()=>{const p=document.getElementById('set-p-aspetto');return !p.style.transform&&!p.style.opacity;}),P+'dal bordo, corto e lento: la sezione rientra');
// oltre un terzo: torna all'elenco
await muovi(bordo.x,bordo.y,bordo.w*.5,6,10,25);
ok(await sezione()==='set-main'&&await titolo()==='Impostazioni'&&await aperto('mo-settings'),P+'dal bordo oltre un terzo: torna all\'elenco');
ok(await E(()=>[...document.querySelectorAll('#mo-settings .set-pnl')].every(p=>!p.style.transform&&!p.style.opacity&&!p.style.minHeight&&!p.style.top&&!p.classList.contains('sw-cur')&&!p.classList.contains('sw-sotto'))),P+'nessuno spostamento rimasto sulle sezioni');
// a meta' gesto: la sezione segue il dito, sotto rientra l'elenco; nessuna animazione di entrata dopo il ritorno
await E(()=>setPnl('aspetto'));await W(400);
await touch('touchStart',bordo.x,bordo.y);for(let i=1;i<=5;i++){await touch('touchMove',bordo.x+i*20,bordo.y);await W(90);}
const meta=await E(()=>{const a=document.getElementById('set-p-aspetto'),m=document.getElementById('set-main'),ra=a.getBoundingClientRect(),rm=m.getBoundingClientRect();
  return {ax:ra.left,mx:rm.left,vis:getComputedStyle(m).display!=='none',ab:ra.bottom,mh:rm.bottom,sot:!!document.elementFromPoint(ra.left-20,ra.top+30)&&!!document.elementFromPoint(ra.left-20,ra.top+30).closest('#set-main,.mb2')};});
await touch('touchEnd');await W(500);
ok(meta.vis&&meta.ax>60&&meta.mx<16&&meta.ab>=meta.mh-1,P+'a metà gesto: la sezione segue il dito, sotto l\'elenco rientra da sinistra ('+Math.round(meta.ax)+' / '+Math.round(meta.mx)+')');
ok(await sezione()==='set-p-aspetto',P+'gesto corto lasciato: si resta nella sezione');
await muovi(bordo.x,bordo.y,bordo.w*.6,0,10,25);
const an=await E(()=>getComputedStyle(document.getElementById('set-main')).animationName);ok(await sezione()==='set-main'&&an==='none',P+'tornati col gesto: l\'elenco non rifà l\'animazione di entrata');
await E(()=>setPnl('aspetto'));await W(50);await E(()=>setPnl(''));await W(50);
ok(await E(()=>getComputedStyle(document.getElementById('set-main')).animationName==='setBack'),P+'poi, tornando con “Impostazioni”, l\'animazione c\'è come prima');
// scatto veloce, anche se corto
await E(()=>setPnl('notifiche'));await W(400);
await muovi(bordo.x,bordo.y,70,0,3,8);
ok(await sezione()==='set-main',P+'scatto veloce dal bordo: torna all\'elenco');
// non dal bordo: niente (si puo' scorrere e toccare come prima)
await E(()=>setPnl('aspetto'));await W(400);
await muovi(bordo.x+80,bordo.y,bordo.w*.5,0,10,25);
ok(await sezione()==='set-p-aspetto',P+'partendo lontano dal bordo: nessun ritorno');
// verticale dal bordo: e' uno scorrimento, non un ritorno
await muovi(bordo.x,bordo.y,4,-120,8,25);
ok(await sezione()==='set-p-aspetto',P+'dal bordo ma in verticale: nessun ritorno');
// nell'elenco principale il gesto non fa nulla (non chiude)
await E(()=>setPnl(''));await W(400);
await muovi(bordo.x,bordo.y,bordo.w*.5,0,10,25);
ok(await aperto('mo-settings')&&await sezione()==='set-main',P+'nell\'elenco il gesto dal bordo non chiude nulla');
// il gesto non scorre il foglio di lato
ok(await E(()=>document.querySelector('#mo-settings .mb2').scrollLeft===0),P+'il foglio non si e\' spostato di lato');
await E(()=>closeMo());await W(400);

// ── 3. tastiera aperta: foglio "Crea un account" sopra la tastiera, testata visibile ──
const ih=await E(()=>window.innerHeight),st=await E(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0);
const kb=nome==='320'?260:340;
await E(()=>{openSettings('account');});await W(300);
await E(()=>{syApri('crea');});await W(400);
await E(()=>document.getElementById('acc-p2').focus());await W(100);
// Safari sposta la parte visibile per mostrare il campo: la pagina sale della stessa misura della tastiera
await E(([h,o])=>window.__vv(h,o),[ih-kb,kb]);await W(400);
const m=await E(()=>{const mo=document.getElementById('mo-acc'),mb=mo.querySelector('.mb2'),r=mb.getBoundingClientRect(),hd=mo.querySelector('.sh-h').getBoundingClientRect(),
  f=document.getElementById('acc-p2').getBoundingClientRect();
  return {kb:mo.classList.contains('kb-vv'),top:parseFloat(mo.style.top),hgt:parseFloat(mo.style.height),mt:r.top,mb:r.bottom,ht:hd.top,hb:hd.bottom,ft:f.top,fb:f.bottom};});
ok(m.kb&&m.top===kb&&m.hgt===ih-kb,P+'velo del foglio solo nella parte visibile (sopra la tastiera)');
ok(m.mb<=kb+(ih-kb)+0.5&&m.ht>=kb+st+7,P+'foglio dentro la parte visibile: testata sotto la barra di stato ('+Math.round(m.ht-kb)+' px dal bordo visibile)');
ok(m.ft>=m.hb&&m.fb<=m.mb,P+'campo “Ripeti la password” visibile dentro il foglio');
// tastiera chiusa: tutto come prima
await E(([h])=>window.__vv(h,0),[ih]);await W(400);
ok(await E(()=>{const mo=document.getElementById('mo-acc');return !mo.classList.contains('kb-vv')&&!mo.style.top&&!mo.style.height;}),P+'tastiera chiusa: il foglio torna in fondo, come prima');
await E(()=>syChiudi());await W(300);await E(()=>closeMo());await W(300);

// ── 4. foglio alto (Impostazioni › Profilo) con la tastiera: testata raggiungibile, il campo si vede ──
await E(()=>{openSettings('profilo');});await W(400);
await E(()=>document.getElementById('set-nome').focus());await W(100);
await E(([h,o])=>window.__vv(h,o),[ih-kb,kb]);await W(400);
const m2=await E(()=>{const mo=document.getElementById('mo-settings'),mb=mo.querySelector('.mb2'),r=mb.getBoundingClientRect(),hd=mo.querySelector('.sh-h').getBoundingClientRect(),
  f=document.getElementById('set-nome').getBoundingClientRect(),sv=mo.querySelector('[data-a="save-settings"]').getBoundingClientRect();
  return {mt:r.top,mb:r.bottom,ht:hd.top,hb:hd.bottom,ft:f.top,fb:f.bottom,sv:sv.top};});
ok(m2.ht>=kb+st+7&&m2.mb<=ih+0.5,P+'Impostazioni con la tastiera: testata (con Salva) visibile');
ok(m2.ft>=m2.hb-1&&m2.fb<=m2.mb,P+'campo del nome visibile dentro il foglio');
await E(([h])=>window.__vv(h,0),[ih]);await W(300);
await E(()=>{document.activeElement.blur();closeMo();});await W(300);

// ── 5. avvisi (conferme) con la tastiera: al centro della parte visibile ──
await E(()=>askChoice('Prova','Messaggio',[{label:'Ok',kind:'',fn:null}]));await W(200);
await E(([h,o])=>window.__vv(h,o),[ih-kb,kb]);await W(400);
ok(await E(([kb,ih])=>{const r=document.querySelector('#mo-choice .alert').getBoundingClientRect();return r.top>=kb&&r.bottom<=ih;},[kb,ih]),P+'avviso con la tastiera: dentro la parte visibile');
await E(([h])=>window.__vv(h,0),[ih]);await W(300);await E(()=>closeMo());await W(300);
// zoom con due dita (non tastiera): nulla cambia
await E(()=>openSettings());await W(300);
await E(()=>{Object.defineProperty(window.visualViewport,'scale',{value:2,configurable:true});});
await E(([h,o])=>window.__vv(h,o),[ih/2,100]);await W(300);
ok(await E(()=>!document.getElementById('mo-settings').classList.contains('kb-vv')),P+'zoom con due dita: il foglio non cambia');
await E(()=>{Object.defineProperty(window.visualViewport,'scale',{value:1,configurable:true});});
await E(([h])=>window.__vv(h,0),[ih]);await W(300);await E(()=>closeMo());await W(300);
// ── 6. allenamento con la tastiera: barra in alto visibile, il campo dei kg non salta ed e' visibile ──
await E(()=>{S.settings.esChiudibili=false;startSession('g1');});await W(600);
// come Safari: il campo e' gia' nella parte che restera' visibile (pagina spostata della misura della tastiera)
await E(([kb,ih])=>{const ss=document.getElementById('pg-session'),ins=[...ss.querySelectorAll('input[data-kg]')],i=ins[ins.length-1];
  ss.scrollTop+=i.getBoundingClientRect().top-(kb+(ih-kb)*.6);},[kb,ih]);await W(200);
const y0=await E(()=>{const ins=[...document.querySelectorAll('#pg-session input[data-kg]')];const i=ins[ins.length-1];i.focus();return i.getBoundingClientRect().top;});await W(100);
await E(([h,o])=>window.__vv(h,o),[ih-kb,kb]);await W(400);
const m3=await E(()=>{const ss=document.getElementById('pg-session'),ins=[...ss.querySelectorAll('input[data-kg]')],i=ins[ins.length-1],r=i.getBoundingClientRect(),t=ss.querySelector('.s-top').getBoundingClientRect();
  return {kb:ss.classList.contains('kb-vv'),top:parseFloat(ss.style.top),it:r.top,ib:r.bottom,tt:t.top,tb:t.bottom,att:document.activeElement===i};});
ok(m3.kb&&m3.top===kb&&m3.tt>=kb-0.5,P+'allenamento con la tastiera: barra in alto (recupero) nella parte visibile');
ok(m3.att&&m3.it>=m3.tb&&m3.ib<=ih,P+'campo dei kg visibile, sotto la barra e sopra la tastiera');
ok(Math.abs(m3.it-y0)<2,P+'il campo dei kg non salta ('+Math.round(y0)+' → '+Math.round(m3.it)+')');
await E(([h])=>window.__vv(h,0),[ih]);await W(400);
ok(await E(()=>{const ss=document.getElementById('pg-session');return !ss.classList.contains('kb-vv')&&!ss.style.top&&!ss.style.height;}),P+'tastiera chiusa: l\'allenamento torna a schermo intero');
await E(()=>{document.activeElement.blur();_fermaTimer();_sess=null;localStorage.removeItem('gymboard-active');go('home');});await W(300);
ok(!errs.length,P+'nessun errore'+(errs.length?': '+errs.join(' | '):''));
await ctx.close();
}
await b.close();
console.log(out.join('\n'));console.log('RISULTATO: '+pass+' ok, '+fail+' falliti');process.exit(fail?1:0);
})().catch(e=>{console.error('INTERROTTO',e);process.exit(2);});
