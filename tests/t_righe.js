// Barra del recupero e timer dell'esercizio: nessuna sovrapposizione o uscita dal riquadro, con ogni scritta, 320-430 px
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
for(const W of [320,340,360,375,390,430]){
 const ctx=await b.newContext({viewport:{width:W,height:800}});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 const pg=await ctx.newPage();
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},scheda:[{id:'g1',nome:'A',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8',recupero:90}]}],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(300);
 await pg.evaluate(()=>startSession('g1'));await pg.waitForTimeout(300);
 const stati={'Avvia':()=>{},'Pausa':()=>{restToggle();},'Riprendi':()=>{restToggle();},'Reimposta':()=>{restSkip();}};
 for(const [lbl,f] of Object.entries(stati)){
   await pg.evaluate(f);await pg.waitForTimeout(150);
   // timer dell'esercizio con la stessa scritta
   await pg.evaluate(l=>{document.querySelectorAll('.ext-btn.main').forEach(b=>b.textContent=l);document.querySelectorAll('.ext-num').forEach(n=>n.textContent=l==='Reimposta'?'Vai':'01:30');},lbl);
   const r=await pg.evaluate(()=>{const p=[];const ov=(a,b)=>a.right>b.left+.5&&b.right>a.left+.5;
     const num=document.getElementById('rest-num').getBoundingClientRect();const bts=[...document.querySelectorAll('.rest-actions button')].map(x=>x.getBoundingClientRect());
     const bar=document.getElementById('rest-bar').getBoundingClientRect();
     bts.forEach((x,i)=>{if(ov(num,x))p.push('numero sovrapposto al pulsante '+i);if(x.right>bar.right+.5||x.left<bar.left-.5)p.push('pulsante '+i+' fuori');});
     for(let i=1;i<bts.length;i++)if(ov(bts[i-1],bts[i]))p.push('pulsanti sovrapposti');
     const lab=document.querySelector('.rest-toggle-btn');{const r=document.createRange();r.selectNodeContents(lab);const tr=r.getBoundingClientRect(),br=lab.getBoundingClientRect();if(tr.left<br.left+4||tr.right>br.right-4)p.push('scritta tagliata');}
     const t=document.querySelector('.ex-timer').getBoundingClientRect(),card=document.querySelector('.ex-card').getBoundingClientRect();
     if(t.right>card.right-1)p.push('timer esercizio esce dal riquadro');
     const eb=[...document.querySelectorAll('.ex-timer > *')].filter(x=>getComputedStyle(x).display!=='none').map(x=>x.getBoundingClientRect());
     eb.forEach(x=>{if(x.right>t.right+.5)p.push('elemento del timer esercizio fuori');});
     for(let i=1;i<eb.length;i++)if(eb[i].width&&eb[i-1].width&&ov(eb[i-1],eb[i]))p.push('elementi del timer esercizio sovrapposti');
     const tw=el=>{const r=document.createRange();r.selectNodeContents(el);const tr=r.getBoundingClientRect(),br=el.getBoundingClientRect(),cs=getComputedStyle(el);return tr.left>=br.left+parseFloat(cs.paddingLeft)-1.5&&tr.right<=br.right-parseFloat(cs.paddingRight)+1.5;};
     if(!tw(document.querySelector('.ext-btn.main')))p.push('scritta del timer esercizio tagliata');
     return p;});
   ok(r.length===0,W+'px "'+lbl+'": '+r.join('; '));
 }
 await pg.screenshot({path:__dirname+'/out/righe-'+W+'.png',clip:{x:0,y:0,width:W,height:700}});
 await ctx.close();}
console.log('RISULTATO: '+pass+' superati, '+fail+' falliti');await b.close();})();
