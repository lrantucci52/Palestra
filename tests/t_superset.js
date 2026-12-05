// Recupero nei superset, con i drop e da soli: una sola regola. Il recupero parte quando il GIRO e' completo
// (la stessa serie di lavoro, drop compresi, fatta in tutti gli esercizi del gruppo), in qualunque ordine,
// e dura quanto il recupero piu' lungo del gruppo. Prova tutti i 24 ordini di 2 esercizi da 2 serie
// e tutti gli 8 ordini di un giro con 2 drop.
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium}=require('playwright');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
const perm=a=>a.length<=1?[a]:a.flatMap((x,i)=>perm(a.slice(0,i).concat(a.slice(i+1))).map(p=>[x].concat(p)));
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{if(localStorage.getItem('gymboard-v1'))return;
  localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,esChiudibili:false},
    scheda:[{id:'g1',nome:'A',colore:'#f97316',esercizi:[
      {id:'a',nome:'Panca',serie:2,rep:'8',recupero:60,supersetGroup:'a_ss_b'},{id:'b',nome:'Rematore',serie:2,rep:'8',recupero:120,supersetGroup:'a_ss_b'},
      {id:'c',nome:'Curl',serie:2,rep:'10',recupero:45}]},
      {id:'g2',nome:'B',colore:'#0a84ff',esercizi:[
      {id:'d',nome:'Lento',serie:1,rep:'8',recupero:60,supersetGroup:'d_ss_e',dropset:true,dropsetConfig:[{enabled:true,count:2}]},
      {id:'e',nome:'Alzate',serie:1,rep:'12',recupero:120,supersetGroup:'d_ss_e'}]}],sessioni:[],peso:[]}));});
await pg.goto(APP);await pg.waitForTimeout(500);
const E=(f,a)=>pg.evaluate(f,a);
// spia: ogni recupero avviato viene annotato (esercizio, secondi)
const avvia=()=>E(()=>{window.__rec=[];if(!window.__spia){window.__spia=1;const o=window.startExTimer;window.startExTimer=function(ei,sec){window.__rec.push([ei,sec]);return o.apply(this,arguments);};}});
// ── 1. superset A (60 s) + B (120 s), 2 serie ciascuno: tutti i 24 ordini ──
const passi=[['A',0],['A',1],['B',0],['B',1]];let giusti=0;const sbagliati=[];
for(const ord of perm(passi)){
  await E(()=>{_sess=null;localStorage.removeItem('gymboard-active');startSession('g1');});await avvia();
  const ris=await E(o=>{const fatte={A:[0,0],B:[0,0]},att=[],vis=[];
    for(const [x,k] of o){const ei=x==='A'?0:1;_sess.esercizi[ei].serie[k].peso='50';_sess.esercizi[ei].serie[k].rep='8';window.__rec=[];toggleSet(ei,k);
      fatte[x][k]=1;att.push(fatte.A[k]&&fatte.B[k]?120:null);vis.push(window.__rec.length?window.__rec[window.__rec.length-1][1]:null);}
    return {att,vis};},ord);
  if(JSON.stringify(ris.att)===JSON.stringify(ris.vis))giusti++;else sbagliati.push(ord.map(p=>p[0]+(p[1]+1)).join('-')+' '+JSON.stringify(ris));
}
ok(giusti===24,'superset: tutti i 24 ordini, il recupero (120 s, il piu\' lungo) parte solo quando il giro e\' completo'+(sbagliati.length?' — sbagliati: '+sbagliati.slice(0,3).join(' | '):''));
// ── 2. esercizio da solo: dopo ogni serie, il suo recupero ──
await E(()=>{_sess=null;localStorage.removeItem('gymboard-active');startSession('g1');});await avvia();
let r=await E(()=>{const v=[];[1,0].forEach(k=>{_sess.esercizi[2].serie[k].peso='10';window.__rec=[];toggleSet(2,k);v.push(window.__rec.map(x=>x[1]).join());});return v;});
ok(JSON.stringify(r)==='["45","45"]','esercizio da solo: 45 s dopo ogni serie, in qualunque ordine ('+r+')');
// ── 3. superset con drop: giro = Lento (2 drop) + Alzate; tutti gli 8 ordini consentiti ──
const g3=[['S'],['D',0],['D',1],['B']];let ok3=0;const sb3=[];
for(const ord of perm(g3)){
  const iS=ord.findIndex(p=>p[0]==='S');if(ord.findIndex(p=>p[0]==='D')<iS)continue;   // i drop dopo la loro serie
  await E(()=>{_sess=null;localStorage.removeItem('gymboard-active');startSession('g2');});await avvia();
  const ris=await E(o=>{const v=[];let n=0;
    for(const p of o){window.__rec=[];
      if(p[0]==='S'){_sess.esercizi[0].serie[0].peso='40';toggleSet(0,0);}
      else if(p[0]==='D'){_sess.esercizi[0].serie[0].drops[p[1]].peso='30';toggleDrop(0,0,p[1]);}
      else{_sess.esercizi[1].serie[0].peso='8';toggleSet(1,0);}
      n++;v.push(window.__rec.map(x=>x[1]).join()||'-');}
    return v;},ord);
  const att=['-','-','-','120'];
  if(JSON.stringify(ris)===JSON.stringify(att))ok3++;else sb3.push(ord.map(p=>p.join('')).join(' ')+' '+ris.join(','));
}
ok(ok3===8,'superset con dropset: in tutti gli 8 ordini il recupero parte una volta sola, a giro finito (ultimo drop compreso), con 120 s'+(sb3.length?' — '+sb3.join(' | '):''));
// ── 4. "Recupero anche dopo l'ultima serie" spento: a gruppo finito nessun recupero ──
await E(()=>{S.settings.autoTimerLastEx=false;_sess=null;localStorage.removeItem('gymboard-active');startSession('g1');});await avvia();
r=await E(()=>{const v=[];[[0,0],[1,0],[0,1],[1,1]].forEach(([ei,k])=>{_sess.esercizi[ei].serie[k].peso='50';window.__rec=[];toggleSet(ei,k);v.push(window.__rec.map(x=>x[1]).join()||'-');});return v;});
ok(JSON.stringify(r)==='["-","120","-","-"]','recupero dopo l\'ultima serie spento: 120 s dopo il primo giro, niente dopo l\'ultimo ('+r+')');
await E(()=>{S.settings.autoTimerLastEx=true;});
// ── 5. togliere la spunta e rimetterla: si ricalcola ──
await E(()=>{_sess=null;localStorage.removeItem('gymboard-active');startSession('g1');});await avvia();
r=await E(()=>{const v=[],t=(ei,k)=>{_sess.esercizi[ei].serie[k].peso='50';window.__rec=[];toggleSet(ei,k);v.push(window.__rec.map(x=>x[1]).join()||'-');};
  t(0,0);t(1,0);t(1,0);t(1,0);return v;});
ok(JSON.stringify(r)==='["-","120","-","120"]','spunta tolta e rimessa: il giro torna completo e il recupero riparte ('+r+')');
ok(errs.length===0,'nessun errore JS '+errs.join('|'));
console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log(out.join('\n'));console.log('INTERROTTO',e.message);});
