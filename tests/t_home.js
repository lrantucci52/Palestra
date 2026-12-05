// Home: elenchi della settimana (divisi o unico), dettagli, nomi corti/lunghi, 1-7 allenamenti; 320/390; chiaro/scuro
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');const fs=require('fs');
const chartSrc=fs.readFileSync(__dirname+'/chart.umd.min.js','utf8');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;}else{fail++;out.push('  FAIL '+m);}}
const NOMI={corti:['A','B','C','D','E','F','G'],
  lunghi:['Petto, spalle e tricipiti con richiamo','Schiena e bicipiti (giorno pesante)','Gambe complete: quadricipiti e polpacci','Spalle e addome con circuito finale','Braccia superserie e avambracci','Full body di scarico settimanale','Cardio e mobilità per il recupero'],
  misti:['A','Schiena e bicipiti (giorno pesante)','Gambe','Petto, spalle e tricipiti con richiamo','Push','Quadricipitipolpaccieglutei','Cardio']};
const COL=['#FF9F0A','#0A84FF','#30D158','#BF5AF2','#FF375F','#64D2FF','#FFD60A'];
(async()=>{const b=await chromium.launch();let viste=0;
 for(const theme of ['dark','light'])for(const W of [320,390]){
  const ctx=await b.newContext({viewport:{width:W,height:800},colorScheme:theme});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},scheda:[],sessioni:[],peso:[]}));});
  await pg.goto(APP);await pg.waitForTimeout(300);
  for(const [tipo,nomi] of Object.entries(NOMI))for(let n=1;n<=7;n++)for(const fatti of [0,1,n])for(const div of [true,false])for(const det of [false,true]){
   if(fatti>n)continue;
   const r=await pg.evaluate(([nomi,n,fatti,div,det,COL])=>{
     const sch=getScheda();sch.length=0;
     for(let i=0;i<n;i++)sch.push({id:'g'+i,nome:nomi[i],colore:COL[i],esercizi:[{id:'e'+i,nome:'X',serie:3,rep:'8'}]});
     S.sessioni=[];for(let i=0;i<fatti;i++)S.sessioni.push({id:'s'+i,schedaId:'g'+i,data:ymd(new Date()),esercizi:[]});
     S.sessioni.push({id:'old',schedaId:'g'+(n-1),data:'2025-01-10',esercizi:[]});
     S.settings.homeDividi=div;S.settings.homeDettagli=det;S.settings.homeWidgets=[{id:'settimana',on:true}];go('home');
     const vw=document.documentElement.clientWidth,p=[];
     const tit=[...document.querySelectorAll('.wg-settimana .wg-sub')].map(x=>x.textContent);
     const rows=[...document.querySelectorAll('.wg-settimana .wk-row')];
     if(rows.length!==n)p.push('righe '+rows.length+' invece di '+n);
     const atteso=!div||fatti===n?[]:fatti?['Da fare','Già fatti']:['Da fare'];
     if(tit.join('|')!==atteso.join('|'))p.push('titoli '+tit.join('|'));
     if(fatti===n&&!document.querySelector('.wg-settimana .wg-fatto'))p.push('manca Tutti i giorni fatti');
     if(fatti<n&&document.querySelector('.wg-settimana .wg-num').textContent!==String(fatti))p.push('numero dei fatti');
     if(document.querySelectorAll('.wg-seg span').length!==n||document.querySelectorAll('.wg-seg span.on').length!==fatti)p.push('tacche');
     // ogni allenamento compare una sola volta, nell'ordine della scheda dentro ogni elenco
     const nomiRighe=rows.map(r=>r.querySelector('.row-t').textContent);if(new Set(nomiRighe).size!==n)p.push('doppioni');
     rows.forEach((r,i)=>{const rr=r.getBoundingClientRect();
       if(rr.left<15.5||rr.right>vw-15.5)p.push('riga '+i+' fuori dai margini');
       r.querySelectorAll('*').forEach(c=>{const cr=c.getBoundingClientRect();if(cr.width&&(cr.right>rr.right+.5||cr.bottom>rr.bottom+.5))p.push('riga '+i+': '+c.className+' esce');});
       const fatto=/Fatto/.test(r.textContent);const s=r.querySelector('.row-s');
       if(fatto&&!s.querySelector('.ok'))p.push('fatto non in verde');
       if(!fatto&&!!s!==det)p.push('dettagli '+(det?'mancanti':'presenti')+' riga '+i);
       if(det&&!fatto&&s&&!/^1 esercizio · (ultima volta|mai fatto)/.test(s.textContent))p.push('testo dettagli: '+s.textContent);
       const pl=r.querySelector('.row-play').getBoundingClientRect();if(pl.width<33)p.push('pulsante schiacciato');
     });
     return p;},[nomi,n,fatti,div,det,COL]);
   viste++;ok(r.length===0,`${theme} ${W}px ${tipo} n=${n} fatti=${fatti} ${div?'divisi':'unico'} ${det?'dettagli':''}: ${r.join('; ')}`);
   if((n===4&&fatti===1)||(n===3&&fatti===3))await pg.screenshot({path:`${__dirname}/out/h-${tipo}-${n}-${fatti}-${div?'v':'u'}${det?'d':''}-${W}-${theme}.png`,clip:{x:0,y:0,width:W,height:Math.min(800,await pg.evaluate(()=>document.querySelector('.wg-settimana').getBoundingClientRect().bottom+8))}});
  }
  ok(errs.length===0,'errori JS '+errs.join('|'));await ctx.close();}
 console.log(out.slice(0,30).join('\n'));console.log('viste: '+viste+'\nRISULTATO: '+pass+' superati, '+fail+' falliti');await b.close();})();
