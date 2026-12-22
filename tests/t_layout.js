// Controllo layout: nessun contenuto fuori schermo, nessun id duplicato, nessun errore, a varie larghezze e temi
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('./pw');const fs=require('fs');
(async()=>{
  const b=await chromium.launch();let problems=[];let checks=0;
  // v65: anche con il testo piu' grande scelto sull'iPhone (il massimo che l'app segue)
  const giri=[];for(const theme of ['dark','light'])for(const W of [320,375,430])giri.push([theme,W,17]);giri.push(['light',320,23],['dark',390,23]);
  // quattro alla volta (contesti separati)
  const giro=async([theme,W,testo])=>{
    const ctx=await b.newContext({viewport:{width:W,height:740},colorScheme:theme,hasTouch:true});
    await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
    const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
    await pg.addInitScript(()=>{
      const d=(n)=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
      const sess=(id,g,n,ex)=>({id,schedaId:g,data:d(n),durata:58,note:'Nota di prova abbastanza lunga per vedere come va a capo nel dettaglio',esercizi:ex.map((e,i)=>({esercizioId:e[0],nome:e[1],presa:e[3]||'',warmupSerie:i===0?[{peso:40,rep:'10',completata:true}]:[],serie:[0,1,2,3].map(k=>({peso:e[2]+(k>1?2.5:0),rep:'8',completata:true,warmup:false,drops:k===3&&i===0?[{peso:50,rep:'6',completata:true}]:[]}))}))});
      if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,nome:'Massimiliano',altezza:182,ntfyTopic:'gymboard-ab12cd34e'},esDb:['Panca Piana','Squat','Lat Machine','Rematore con bilanciere presa supina'],presaDb:['Presa larga','Presa neutra stretta'],
        sessioni:[sess('s1','g1',40,[['e1','Panca Piana',57.5]]),sess('s0','g1',20,[['e1','Panca Piana',60],['e2','Panca Inclinata',22]]),sess('s2','g2',7,[['e6','Lat Machine',55,'Presa larga']]),sess('s3','g3',5,[['e11','Squat',120]]),sess('s4','g1',2,[['e1','Panca Piana',102.5],['e2','Panca Inclinata con manubri molto lungo',24]])],
        peso:[{data:d(30),kg:79.4},{data:d(3),kg:78.1},{data:d(0),kg:77.8}],pr:{e1:{peso:105}}}));
    });
    await require('./scheda_prova').semina(pg);await pg.goto(APP);await pg.waitForTimeout(600);
    if(testo>17)await pg.evaluate(n=>{window._tsIphone=()=>n;_testoIphone();renderAll();},testo);
    const views=[
      ['home',()=>go('home')],['scheda',()=>go('scheda')],['storico',()=>go('storico')],
      ['progressi',()=>go('progressi')],['peso',()=>go('peso')],['peso-dal',()=>setPesoPeriodo(-1)],['progressi2',()=>go('progressi')],['volume',()=>document.querySelector('[data-ptab=volume]').click()],['frequenza',()=>document.querySelector('[data-ptab=frequenza]').click()],
      ['1rm',()=>document.querySelector('[data-ptab="1rm"]').click()],['calendario',()=>document.querySelector('[data-ptab=heatmap]').click()],
      ['impostazioni',()=>{openSettings();renderEsDb();renderPresaDb();}],['imp-profilo',()=>{openSettings('profilo');}],['imp-home',()=>{setPnl('home');}],['imp-allenamento',()=>{setPnl('allenamento');}],['imp-al-recupero',()=>{setPnl('al-recupero');}],['imp-al-serie',()=>{setPnl('al-serie');document.getElementById('set-serie-pm').checked=true;_setPassoVis();}],['imp-al-esercizi',()=>{setPnl('al-esercizi');}],['imp-notifiche',()=>{setPnl('notifiche');}],['imp-aspetto',()=>{setPnl('aspetto');}],['imp-esercizi',()=>{renderEsDb();renderPresaDb();setPnl('esercizi');}],['imp-backup',()=>{setPnl('backup');}],['giorno',()=>openGiorno('g1')],
      ['esercizio',()=>{openEsercizio('g1','e1');toggleEsAdv();var c=document.getElementById('es-contr-peak');c.checked=true;togglePeakUI(c);var d=document.getElementById('es-dropset');d.checked=true;toggleDropsetUI(d);var w=document.getElementById('es-warmup');w.checked=true;toggleWarmupUI(w);}],
      ['dettaglio',()=>openStoricoDetail('s4')],['programmi',()=>openProgrammi()],['1rm-calc',()=>{open1RMCalc('Panca Piana',100,5);calcola1RM();}],
      ['imc',()=>{openBMICalc();document.getElementById('bmi-peso').value=78;calcolaBMI();}],
      ['allenamento',()=>{startSession('g1');updSet(0,0,'peso','102.5');updSet(0,0,'rep','8');toggleSet(0,0);}],
      ['allenamento-minsec',()=>{S.settings.restBar='minsec';renderSessionPage();}],['allenamento-chiusi',()=>{_sess.esercizi.forEach(e=>e.chiuso=true);renderSessionPage();}],['allenamento-pulsanti',()=>{S.settings.restBar='pulsanti';_sess.esercizi.forEach(e=>e.chiuso=false);renderSessionPage();}],['fullscreen',()=>openTimerFullscreen('rest',-1)],
      ['fine',()=>{closeTimerFullscreen();endSession();}],
      ['scelta',()=>{closeMo();delGiorno('g1');}],
    ];
    for(const [n,f] of views){
      await pg.evaluate(()=>{document.querySelectorAll('.mo.open').forEach(m=>m.classList.remove('open'));});
      await pg.evaluate(f);await pg.waitForTimeout(350);
      const r=await pg.evaluate(()=>{
        const vw=document.documentElement.clientWidth;const out=[];
        const scope=document.querySelector('.mo.open .mb2, .mo.open .alert')||document.getElementById('rest-fs-overlay')||(document.getElementById('pg-session').classList.contains('on')?document.getElementById('pg-session'):document.querySelector('.pg.on'));
        scope.querySelectorAll('*').forEach(el=>{
          const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')return;
          if(el.closest('canvas,svg,select option'))return;
          const rc=el.getBoundingClientRect();if(!rc.width||!rc.height)return;
          if(rc.right>vw+1||rc.left<-1)out.push((el.id?'#'+el.id:el.tagName.toLowerCase()+'.'+[...el.classList].join('.'))+' ['+Math.round(rc.left)+','+Math.round(rc.right)+']');
          // testo che trabocca dal proprio contenitore senza ellissi
          if(el.children.length===0&&el.textContent.trim()&&el.scrollWidth>el.clientWidth+1&&cs.overflow==='visible'&&cs.textOverflow!=='ellipsis'&&el.clientWidth>0&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test(el.tagName))out.push('testo stretto: '+(el.className||el.tagName)+' "'+el.textContent.slice(0,30)+'"');
        });
        const ids={};document.querySelectorAll('[id]').forEach(e=>{ids[e.id]=(ids[e.id]||0)+1;});
        const dup=Object.keys(ids).filter(k=>ids[k]>1);
        return {out:out.slice(0,6),dup,hs:document.documentElement.scrollWidth>vw};
      });
      checks++;
      if(r.out.length||r.dup.length||r.hs)problems.push(`${theme} ${W}px${testo>17?' testo grande':''} ${n}: `+JSON.stringify(r));
    }
    if(errs.length)problems.push(`${theme} ${W}px ERRORI JS: `+errs.join(' | '));
    await ctx.close();
  };
  for(let i=0;i<giri.length;i+=4)await Promise.all(giri.slice(i,i+4).map(giro));
  console.log('viste controllate:',checks);
  console.log(problems.length?problems.join('\n'):'NESSUN PROBLEMA');
  await b.close();
})();
