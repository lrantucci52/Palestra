// Profilo dell'avvio: CPU rallentata 6x (simile a un iPhone non recente), dati realistici (1 anno di allenamenti)
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
const URL=process.argv[2]||APP;
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:chartSrc}));
  await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{
    if(localStorage.getItem('gymboard-v1'))return;
    const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.toISOString().slice(0,10);};
    const G=['g1','g2','g3','g4'],sess=[];
    for(let n=365;n>=1;n-=2){const g=G[(n/2|0)%4];sess.push({id:'s'+n,schedaId:g,data:d(n),durata:60,esercizi:[0,1,2,3,4,5].map(i=>({esercizioId:g+'e'+i,nome:'Esercizio '+g+' '+i,presa:'',warmupSerie:[],serie:[0,1,2,3].map(k=>({peso:40+i*5+(365-n)/20,rep:'10',completata:true}))}))});}
    const scheda=G.map((g,gi)=>({id:g,nome:'Giorno '+'ABCD'[gi],colore:'#FF9F0A',esercizi:[0,1,2,3,4,5].map(i=>({id:g+'e'+i,nome:'Esercizio '+g+' '+i,serie:4,rep:'8-10',recupero:90}))}));
    const peso=[];for(let n=365;n>=0;n-=3)peso.push({data:d(n),kg:+(82-(365-n)/100).toFixed(1)});
    localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,nome:'Prova'},scheda,sessioni:sess,peso,pr:{},esDb:[],presaDb:[]}));
  });
  const cdp=await ctx.newCDPSession(pg);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:6});
  for(let run=0;run<2;run++){
    await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start');
    await pg.goto(URL,{waitUntil:'load'});await pg.waitForTimeout(1500);
    const {profile}=await cdp.send('Profiler.stop');
    const t=await pg.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];const p=performance.getEntriesByType('paint');return {dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),fcp:Math.round((p.find(x=>x.name==='first-contentful-paint')||{}).startTime||0)};});
    // tempo proprio per funzione
    const dt={};const byId={};profile.nodes.forEach(n=>byId[n.id]=n);
    profile.samples.forEach((s,i)=>{const n=byId[s];const k=n.callFrame.functionName+' '+(n.callFrame.url.split('/').pop()||'')+':'+n.callFrame.lineNumber;dt[k]=(dt[k]||0)+(profile.timeDeltas[i]||0)/1000;});
    // tempo totale per funzione (inclusi i figli)
    const parent={};profile.nodes.forEach(n=>(n.children||[]).forEach(c=>parent[c]=n.id));
    const tot={};profile.samples.forEach((s,i)=>{const seen=new Set();let id=s;while(id!==undefined){const n=byId[id];const k=n.callFrame.functionName+' '+(n.callFrame.url.split('/').pop()||'');if(!seen.has(k)){seen.add(k);tot[k]=(tot[k]||0)+(profile.timeDeltas[i]||0)/1000;}id=parent[id];}});
    console.log('giro',run+1,JSON.stringify(t));
    console.log('  piu\' pesanti (totale ms):',Object.entries(tot).filter(e=>!/^\(|^ $/.test(e[0])).sort((a,b)=>b[1]-a[1]).slice(0,14).map(e=>e[0].trim()+'='+Math.round(e[1])).join(' | '));
    console.log('  proprio:',Object.entries(dt).sort((a,b)=>b[1]-a[1]).slice(0,8).map(e=>e[0].trim()+'='+Math.round(e[1])).join(' | '));
  }
  console.log('errori:',errs.length?errs:'nessuno');await b.close();
})();
