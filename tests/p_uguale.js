// Prova che un riordino del codice non cambia l'app (usata per la v58). Uso: node p_uguale.js <copia di prima> <copia di dopo>
// (copia di prima: es. git archive <commit> | tar -x -C /tmp/prima). Controlla:
//  1. stesso testo: le istruzioni in cima ai file js/ (funzioni intere, variabili) sono le stesse, solo distribuite
//     diversamente tra i file, e le variabili e le istruzioni eseguite al caricamento restano nello stesso ordine;
//  2. stessa app caricata (Chromium, senza dati e con dati): ogni funzione e variabile globale identica (testo delle
//     funzioni, valori), stessa memoria locale, stessa pagina a parte i <script>, nessun errore.
// Non sostituisce esegui.sh ne' il confronto delle foto (p_snap.js + p_cmp.py): si aggiunge.
const fs=require('fs'),path=require('path');
const espree=require(path.join(__dirname,'lint','node_modules','espree'));
const {chromium}=require('./pw');
const A=path.resolve(process.argv[2]||''),B=path.resolve(process.argv[3]||'');
if(!process.argv[3]){console.log('uso: node p_uguale.js <copia di prima> <copia di dopo>');process.exit(2);}
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log(c?'  ok  ':'  FAIL',m);};
const files=d=>[...fs.readFileSync(d+'/Palestra.html','utf8').matchAll(/<script src="js\/([a-z0-9-]+)\.js/g)].map(m=>d+'/js/'+m[1]+'.js');
const istr=d=>files(d).flatMap(f=>{const s=fs.readFileSync(f,'utf8');return espree.parse(s,{ecmaVersion:2022,range:true}).body.map(n=>s.slice(n.range[0],n.range[1]));});
const stesse=(a,b)=>{const x=[...a].sort(),y=[...b].sort();return x.length===y.length&&x.every((v,i)=>v===y[i]);};
const ia=istr(A),ib=istr(B);
ok(stesse(ia,ib),'stesse istruzioni in cima ai file ('+ia.length+' / '+ib.length+')');
// ordine relativo di cio' che non e' una funzione: conta solo per le variabili con valori calcolati e per le istruzioni
const V1="[\\w$]+(=(-?[\\d.e]+|'[^'\\n]*'|\"[^\"\\n]*\"|null|true|false|\\[\\]|\\{\\}))?";   // nome, con un valore fisso o senza
const calc=t=>!/^function /.test(t)&&!new RegExp('^(var|let|const) '+V1+'(,'+V1+')*;$').test(t);
const oa=ia.filter(calc),pos=new Map(ib.map((t,i)=>[t,i]));let inv=[];
for(let i=1;i<oa.length;i++)if(pos.get(oa[i])<pos.get(oa[i-1]))inv.push(oa[i].slice(0,80));
ok(inv.length===0,'variabili calcolate e istruzioni nello stesso ordine'+(inv.length?': '+inv.join(' | '):''));
const chartSrc=fs.readFileSync(__dirname+'/../js/lib/chart-4.5.1.umd.min.js','utf8');
const dati=JSON.stringify({settings:{restTimer:90,nome:'Prova'},scheda:[{id:'g1',nome:'A',esercizi:[{id:'e1',nome:'Panca',serie:3,rep:'8'}]}],
  sessioni:[{id:'s1',schedaId:'g1',data:'2026-12-01',durata:50,esercizi:[{esercizioId:'e1',nome:'Panca',serie:[{peso:80,rep:'8',completata:true}]}]}],peso:[],pr:{}});
const foto=async(b,dir,seme)=>{const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:chartSrc}));
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
  if(seme)await pg.addInitScript(s=>{localStorage.setItem('gymboard-v1',s);},seme);
  await pg.goto('file://'+dir+'/Palestra.html');await pg.waitForTimeout(1500);
  const r=await pg.evaluate(()=>{const ifr=document.createElement('iframe');document.body.appendChild(ifr);
    const pulito=new Set(Object.getOwnPropertyNames(ifr.contentWindow));ifr.remove();const g={};
    for(const k of Object.getOwnPropertyNames(window)){if(pulito.has(k)||k==='Chart')continue;let v;try{v=window[k];}catch(e){v='?';}
      if(typeof v==='function')g[k]='F:'+v.toString();
      else{try{g[k]=typeof v+':'+JSON.stringify(v,(kk,vv)=>vv instanceof Node?'[Node]':vv);}catch(e){g[k]=typeof v+':?';}}}
    const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);ls[k]=localStorage.getItem(k);}
    return {g,ls,html:document.body.innerHTML.replace(/<script src="js\/[^"]*"><\/script>\n?/g,'')};});
  r.errs=errs;await ctx.close();return r;};
(async()=>{const b=await chromium.launch();
  for(const [n,s] of [['senza dati',null],['con dati',dati]]){
    const x=await foto(b,A,s),y=await foto(b,B,s);
    const nomi=[...new Set([...Object.keys(x.g),...Object.keys(y.g)])],div=nomi.filter(k=>x.g[k]!==y.g[k]);
    ok(div.length===0,n+': '+nomi.length+' globali ('+nomi.filter(k=>(x.g[k]||'').startsWith('F:')).length+' funzioni) identici'+(div.length?'; diversi: '+div.slice(0,10).join(' '):''));
    ok(JSON.stringify(x.ls)===JSON.stringify(y.ls),n+': stessa memoria locale');
    ok(x.html===y.html,n+': stessa pagina (a parte i <script>)');
    ok(!x.errs.length&&!y.errs.length,n+': nessun errore '+x.errs.concat(y.errs).join('; '));}
await b.close();console.log('\nRISULTATO: '+(ko?ko+' falliti':'0 falliti'));process.exit(ko?1:0);})();
