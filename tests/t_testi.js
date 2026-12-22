// Testi (v66): in ogni schermata (schermate.js), a 390 e 320 px, anche con il testo dell'iPhone al massimo: niente parole
// tagliate, esempi dei campi e menu interi, punteggiatura che non va a capo da sola, comandi abbastanza grandi, contrasto.
// Le parole scritte dall'utente (nomi lunghi) possono finire con i puntini: PUNTINI.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';
const {chromium}=require('./pw');const D=require('./schermate');
const PUNTINI=/^(row-t|row-val|set-prof-n|wg-pe-n|wg-un-t|wg-pr-t|wg-m|cell-v)/;
// contrasto: eccezioni volute (CLAUDE.md: giorni futuri del calendario, rosso di Elimina nello scuro) e i numeri non scelti delle rotelle
const CONTRASTO_SI=/^(cal-|hm-|gg-|tp-i)|(^| )(btn-del|btn-tx-del|destructive)( |$)/;
function controlla(ts){
  const out=[],top=[...document.querySelectorAll('.tp.open,.mo.open')].pop()||document.querySelector('#pg-session.on')||document.querySelector('.pg.on');
  const vis=e=>{for(let q=e;q&&q!==document.documentElement;q=q.parentElement){const c=getComputedStyle(q);if(c.display==='none'||c.visibility==='hidden'||+c.opacity===0)return false;}const r=e.getBoundingClientRect();return r.width>1&&r.height>1;};
  const nome=e=>(typeof e.className==='string'&&e.className)||e.id||e.tagName;
  const cv=window.__cv||(window.__cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}));
  const largo=(t,c)=>{cv.font=c.fontWeight+' '+c.fontSize+' '+c.fontFamily;return cv.measureText(t).width+(parseFloat(c.letterSpacing)||0)*t.length;};
  const posto=(e,c)=>e.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight);
  const rgba=s=>{const m=(s.match(/[\d.]+/g)||[0,0,0,0]).map(Number);return [m[0],m[1],m[2],m[3]===undefined?1:m[3]];};
  const sopra=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
  const fondo=e=>{const L=[];for(let q=e;q;q=q.parentElement){const c=getComputedStyle(q);if(c.backgroundImage!=='none')return null;const x=rgba(c.backgroundColor);if(x[3]>0){L.push(x);if(x[3]===1)break;}}let b=[255,255,255,1];if(!L.length)return null;b=L.pop();if(b[3]<1)return null;while(L.length)b=sopra(L.pop(),b);return b;};
  const lum=c=>{const f=[0,1,2].map(i=>{const v=c[i]/255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*f[0]+.7152*f[1]+.0722*f[2];};
  const radici=[top];if(top&&top.classList.contains('pg'))radici.push(document.querySelector('.bot-nav'));
  radici.filter(Boolean).forEach(R=>R.querySelectorAll('*').forEach(e=>{
    if(e.closest('svg,canvas')||!vis(e))return;
    const c=getComputedStyle(e),testo=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
    if(testo){
      if((c.overflowX!=='visible')&&e.scrollWidth>e.clientWidth+1)out.push('tagliato|'+nome(e)+'|'+e.textContent.trim().slice(0,50));
      for(let p=e.parentElement;p&&p!==R;p=p.parentElement){const o=getComputedStyle(p).overflowX;if(o==='hidden'||o==='clip'){const a=e.getBoundingClientRect(),b=p.getBoundingClientRect();if(a.right>b.right+1||a.left<b.left-1)out.push('oltre il bordo|'+nome(p)+'|'+testo.slice(0,50));break;}}
      const f=!e.closest(':disabled,[aria-disabled=true],[inert]')&&fondo(e);let op=1;for(let q=e;q;q=q.parentElement)op*=+getComputedStyle(q).opacity;
      if(f){const k=rgba(c.color);k[3]*=op;const t=sopra(k,f),a=lum(t),b=lum(f),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),px=parseFloat(c.fontSize),grande=px>=24||(px>=18.66&&+c.fontWeight>=700);
        if(r<(grande?3:4.5)-.02)out.push('contrasto '+r.toFixed(2)+'|'+nome(e)+'|'+testo.slice(0,40));}
    }
    if(e.matches('select')&&e.selectedOptions[0]&&largo(e.selectedOptions[0].textContent,c)>posto(e,c)+1)out.push('menu tagliato|'+(e.id||nome(e))+'|'+e.selectedOptions[0].textContent);
    // con il testo grande un esempio lungo finisce con i puntini
    if(ts===1&&e.matches('input')&&e.placeholder&&!e.value&&/text|number|search/.test(e.type)&&largo(e.placeholder,c)>posto(e,c)+1)out.push('esempio tagliato|'+(e.id||nome(e))+'|'+e.placeholder);
    e.childNodes.forEach(n=>{if(n.nodeType!==3||!/^[.,;:)!?”]/.test(n.textContent)||!n.previousSibling)return;
      const g=document.createRange();g.setStart(n,0);g.setEnd(n,1);const h=document.createRange();h.selectNode(n.previousSibling);const L=h.getClientRects(),u=L[L.length-1];
      if(u&&g.getBoundingClientRect().top>u.bottom-4)out.push('punteggiatura a capo|'+nome(e)+'|'+(n.previousSibling.textContent||'').slice(-30));});
    if(e.matches('button,a[href],select,[role=button]')){const r=e.getBoundingClientRect(),area=['::before','::after'].some(x=>{const s=getComputedStyle(e,x);return s.content!=='none'&&s.position==='absolute';});
      if((r.height<28||r.width<26)&&!area&&c.display!=='inline')out.push('comando piccolo '+Math.round(r.width)+' x '+Math.round(r.height)+'|'+nome(e)+'|'+(testo||e.getAttribute('aria-label')||'').slice(0,30));}
  }));
  if(document.documentElement.scrollWidth>innerWidth+1)out.push('pagina larga|'+document.documentElement.scrollWidth+'|');
  return [...new Set(out)];
}
(async()=>{const b=await chromium.launch(),tutti={},errs=[];let n=0;
  for(const [W,ts,tema] of [[390,1,'light'],[390,1,'dark'],[320,1,'light'],[320,1.2,'dark'],[390,1.35,'light']]){
    const ctx=await b.newContext({viewport:{width:W,height:844},colorScheme:tema,hasTouch:true});
    await ctx.route('https://**',r=>r.fulfill({status:200,body:'{}'}));
    const pg=await ctx.newPage(),dove=W+(ts>1?' testo grande':'')+' '+tema;pg.on('pageerror',e=>errs.push(dove+': '+e.message));
    await pg.addInitScript(D.dati);await pg.goto(APP);await pg.waitForTimeout(600);
    await pg.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
    for(const [nm,f] of [...D.viste,...D.viste2]){
      await pg.evaluate(f).catch(e=>errs.push(nm+': '+e.message.slice(0,120)));
      if(ts>1)await pg.evaluate(t=>document.documentElement.style.setProperty('--ts',t),ts);
      await pg.waitForTimeout(120);n++;
      (await pg.evaluate(controlla,ts)).forEach(x=>{const [cosa,cl]=x.split('|');
        if(cosa==='tagliato'&&PUNTINI.test(cl))return;if(/^contrasto/.test(cosa)&&CONTRASTO_SI.test(cl))return;
        (tutti[x]=tutti[x]||[]).push(nm+' '+dove);});
    }
    await ctx.close();
  }
  await b.close();
  const k=Object.keys(tutti);k.forEach(x=>console.log('  FAIL '+x.split('|').join(' · ')+'  ('+tutti[x].slice(0,3).join('; ')+(tutti[x].length>3?'; …':'')+')'));errs.forEach(e=>console.log('  FAIL errore: '+e));
  console.log('RISULTATO: '+(n-k.length-errs.length)+' superati, '+(k.length+errs.length)+' falliti');process.exit(k.length+errs.length?1:0);
})();
