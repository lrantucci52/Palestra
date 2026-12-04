const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const res=[];
 for(const [w,h] of [[375,667],[390,844],[430,932],[320,568],[667,375],[844,390],[932,430]]){
  const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:require('fs').readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
  const pg=await ctx.newPage();await require('./scheda_prova').semina(pg);await pg.goto(APP);await pg.waitForTimeout(300);
  for(const nome of ['Panca piana','Esercizio con un nome davvero molto molto lungo per la prova']){
   await pg.evaluate(n=>{if(!_sess)startSession('g1');closeTimerFullscreen();_sess.esercizi[0].nome=n;openTimerFullscreen('ex',0);},nome);await pg.waitForTimeout(150);
   const r=await pg.evaluate(()=>{const ov=document.getElementById('rest-fs-overlay');const x=ov.querySelector('.fs-close').getBoundingClientRect();
     const kids=[...ov.children].filter(c=>!c.classList.contains('fs-close')).map(c=>c.getBoundingClientRect());
     const over=kids.some(k=>!(x.bottom<=k.top||x.top>=k.bottom||x.right<=k.left||x.left>=k.right));
     const out=kids.some(k=>k.top<0||k.bottom>innerHeight+0.5||k.left<0||k.right>innerWidth+0.5);
     return {over,out};});
   res.push(`${w}x${h} ${nome.length>15?'nome lungo':'nome corto'}: ${r.over?'SOVRAPPOSTO':'ok'} ${r.out?'FUORI SCHERMO':''}`);
  }
  if(w===667)await pg.screenshot({path:__dirname+'/out/fs-land.png'});
  await ctx.close();}
 console.log(res.join('\n'));await b.close();})();
