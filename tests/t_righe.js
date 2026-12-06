// Barra del recupero: in ogni stato (ferma, tempi aperti, in corso, in pausa, finito, minuti e secondi) niente si
// sovrappone o esce dal riquadro e le scritte sono intere, da 320 a 430 px
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
for(const W of [320,340,360,375,390,430]){
 const ctx=await b.newContext({viewport:{width:W,height:800}});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},scheda:[{id:'g1',nome:'A',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8',recupero:90}]}],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(300);
 await pg.evaluate(()=>startSession('g1'));await pg.waitForTimeout(300);
 // ogni passo parte dallo stato lasciato dal precedente
 const stati=[
  ['ferma',()=>{}],
  ['ferma, tempi aperti',()=>{restTempo();}],
  ['in corso',()=>{restTempo();restToggle();}],
  ['in corso, tocco sul tempo',()=>{restTempo();}],
  ['in pausa',()=>{restToggle();}],
  ['recupero finito',()=>{restTempo();restSkip();_restFinito=true;updateRestBar();}],
  ['recupero finito, tempi aperti',()=>{restTempo();}],
  ['minuti e secondi, ferma',()=>{restTempo();S.settings.restBar='minsec';updateRestBar();}],
  ['minuti e secondi, in corso',()=>{restToggle();}],
  ['minuti e secondi, in corso, tocco sul tempo',()=>{restTempo();}],
 ];
 for(const [nome,f] of stati){
   await pg.evaluate(f);await pg.waitForTimeout(150);
   const r=await pg.evaluate(()=>{
     const p=[],bar=document.getElementById('rest-bar');if(!bar)return ['barra assente'];
     const B=bar.getBoundingClientRect(),vis=el=>{const s=getComputedStyle(el);const q=el.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&q.width>0&&q.height>0;};
     const nome=el=>(el.getAttribute('aria-label')||el.textContent||el.className).trim().slice(0,24);
     const ov=(a,b)=>a.right>b.left+.5&&b.right>a.left+.5&&a.bottom>b.top+.5&&b.bottom>a.top+.5;
     // pulsanti, scritte e numero: dentro la barra e senza sovrapporsi
     const els=[...bar.querySelectorAll('button,.rest-lbl,div.rest-num')].filter(vis).filter(el=>!el.parentElement.closest('button'));
     els.forEach(el=>{const q=el.getBoundingClientRect();if(q.left<B.left-.5||q.right>B.right+.5)p.push('"'+nome(el)+'" esce dalla barra');});
     for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
       if(els[i].contains(els[j])||els[j].contains(els[i]))continue;
       if(ov(els[i].getBoundingClientRect(),els[j].getBoundingClientRect()))p.push('"'+nome(els[i])+'" sopra "'+nome(els[j])+'"');}
     // scritte intere: il contenuto (testo e icone) sta dentro il suo riquadro, nei pulsanti con un po' di margine
     // (non scrollWidth: le aree di tocco allargate con ::after lo aumentano senza tagliare nulla)
     els.forEach(el=>{
       const rg=document.createRange();rg.selectNodeContents(el);const t=rg.getBoundingClientRect(),q=el.getBoundingClientRect();
       const cs=getComputedStyle(el),fondo=!/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)||parseFloat(cs.borderTopWidth)>0;
       const m=el.tagName==='BUTTON'&&fondo?2:-.5;   // margine solo nei pulsanti che si vedono (con fondo o bordo)
       if(t.width&&(t.left<q.left+m||t.right>q.right-m))p.push('"'+nome(el)+'" tagliata o attaccata al bordo');});
     // la barra non esce dallo schermo
     if(B.left<-.5||B.right>innerWidth+.5)p.push('barra fuori dallo schermo');
     return p;});
   ok(r.length===0,W+' px, '+nome+': '+r.join('; '));
   if(nome==='in corso, tocco sul tempo')await pg.screenshot({path:__dirname+'/out/righe-'+W+'.png',clip:{x:0,y:0,width:W,height:260}});
 }
 ok(errs.length===0,W+' px: nessun errore JS '+errs.join(' | '));
 await ctx.close();}
console.log('RISULTATO: '+pass+' superati, '+fail+' falliti');await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
