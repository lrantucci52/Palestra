// Test "a caso": tocchi casuali su elementi visibili, valori casuali nei campi, controllo errori JS
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
function rng(seed){return function(){seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;};}
(async()=>{
  const b=await chromium.launch();const allErr=[];let actions=0;
  for(const seed of [11,23,47,91]){
    const R=rng(seed);
    const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true,hasTouch:true,colorScheme:seed%2?'dark':'light'});
    await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:require('fs').readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
    await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
    // account (Impostazioni › Account, benvenuto): mai il server vero; risponde come un server senza database
    await ctx.route('https://gymboard-push.lrantucci52.workers.dev/sync/**',r=>r.fulfill({status:503,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"error":"non_configurato"}'}));
    const pg=await ctx.newPage();
    pg.on('pageerror',e=>allErr.push(`seed ${seed}: `+e.message+' @ '+(e.stack||'').split('\n')[1]));
    pg.on('console',m=>{if(m.type()==='error'&&!/\/sync\//.test((m.location()||{}).url||''))allErr.push(`seed ${seed} console: `+m.text());});   // risposta del server finto degli account: non e' un errore dell'app
    pg.on('dialog',d=>d.accept());
    pg.on('filechooser',fc=>fc.setFiles([]).catch(()=>{}));
    await pg.goto(APP);await pg.waitForTimeout(500);
    const vals=['60','12.5','0','-5','abc','8','8-10','','999','3'];
    for(let i=0;i<350;i++){
      const n=await pg.evaluate(()=>{
        // elementi interattivi visibili nel livello in primo piano
        const top=document.querySelector('.mo.open')||document.getElementById('rest-fs-overlay')||document.getElementById('recovery-banner')||(document.getElementById('pg-session').classList.contains('on')?document.getElementById('pg-session'):document);
        const els=[...top.querySelectorAll('button,[data-a],[role=button],.bn-item,.p-tab,.vol-btn,input,select,textarea,.co,.sh-l,.sh-r')].filter(e=>{
          if(e.id==='import-file-input'||e.type==='file'||e.type==='hidden')return false;
          const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;
          const cs=getComputedStyle(e);return cs.visibility!=='hidden'&&cs.display!=='none'&&!e.disabled;});
        window.__els=els;return els.length;});
      if(!n)continue;
      const k=Math.floor(R()*n);const v=vals[Math.floor(R()*vals.length)];
      try{
        await pg.evaluate(([k,v])=>{
          const e=window.__els[k];if(!e)return;
          e.scrollIntoView({block:'center'});
          if(e.tagName==='INPUT'&&e.type!=='checkbox'&&e.type!=='range'){e.value=(e.type==='number'&&isNaN(+v))?'':v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}
          else if(e.tagName==='TEXTAREA'){e.value='nota '+v;e.dispatchEvent(new Event('input',{bubbles:true}));}
          else if(e.tagName==='SELECT'){const o=[...e.options].filter(x=>!x.disabled);if(o.length){e.value=o[Math.floor(Math.random()*o.length)].value;e.dispatchEvent(new Event('change',{bubbles:true}));}}
          else e.click();
        },[k,v]);
      }catch(x){}
      actions++;
      await pg.waitForTimeout(25+Math.floor(R()*40));
    }
    // l'app deve essere ancora sana dopo tutto questo
    const healthy=await pg.evaluate(()=>{try{document.querySelectorAll('.mo.open').forEach(m=>m.classList.remove('open'));
      if(_sess){_sess=null;document.getElementById('pg-session').classList.remove('on');}
      go('home');go('scheda');go('storico');go('progressi');go('home');
      return !!document.getElementById('home-widgets')&&homeWidgets().length===HOME_WIDGET.length&&Array.isArray(S.sessioni)&&JSON.parse(localStorage.getItem('gymboard-v1')).programmi.length>0;}catch(e){return 'ERR '+e.message;}});
    if(healthy!==true)allErr.push(`seed ${seed}: app non sana alla fine -> ${healthy}`);
    await ctx.close();
  }
  console.log('azioni casuali eseguite:',actions);
  console.log(allErr.length?[...new Set(allErr)].join('\n'):'NESSUN ERRORE');
  await b.close();
})();
