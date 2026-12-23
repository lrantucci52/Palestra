// Controllo della struttura dei file (senza browser, pochi secondi; lo lancia tests/lint.sh, quindi anche esegui.sh).
// Prende gli errori che nessun test dell'app vedrebbe subito:
//  1. elenchi dei file: <script>/<link> di Palestra.html = JS_FILES/CSS_FILES di sw.js = file nelle cartelle js/ e css/
//     (un file dimenticato in sw.js non sarebbe disponibile offline);
//  2. versione: tutti i ?v= della pagina = V di sw.js; README con l'esempio della versione attuale; ogni indirizzo esterno
//     usato dal codice e' nella lista dei posti ammessi (CSP) della pagina;
//     niente codice scritto nella pagina (onclick…), ogni comando data-a / data-ev ha la sua voce in comandi.js e viceversa;
//  3. regole del codice condiviso (i file js/ sono script normali con le stesse variabili globali):
//     - nessun nome dichiarato due volte in cima ai file (una funzione doppia sostituirebbe l'altra senza avvisi);
//     - fuori da avvio.js solo dichiarazioni (funzioni e variabili): l'avvio vero sta in avvio.js, che va per ultimo;
//       eccezioni volute in ECCEZIONI;
//     - il valore iniziale di una variabile in cima a un file usa solo cio' che e' gia' caricato (file prima o righe
//       prima nello stesso file; le funzioni dello stesso file valgono ovunque).
// Cosi' spostare funzioni tra file (o in un file nuovo) non cambia il comportamento, purche' questo controllo passi.
const fs=require('fs'),path=require('path');
const R=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'..');   // argomento: un'altra copia dell'app
const espree=require(path.join(__dirname,'lint','node_modules','espree'));
const ECCEZIONI={'serie-rapide.js':["window.addEventListener('blur',function(){_pmFin=Date.now();});"]};
const err=[];const no=m=>err.push(m);
const html=fs.readFileSync(path.join(R,'Palestra.html'),'utf8'),sw=fs.readFileSync(path.join(R,'sw.js'),'utf8');
const V=(sw.match(/var V = '(\d+)';/)||[])[1];if(!V)no('sw.js: var V non trovata');
const lista=n=>{const m=sw.match(new RegExp('var '+n+' = \\[([^\\]]*)\\];'));return m?m[1].split(',').map(s=>s.trim().replace(/'/g,'')).filter(Boolean):[];};
const uguali=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
// 1. elenchi
const jsPag=[...html.matchAll(/<script src="js\/([a-z0-9-]+)\.js\?v=(\d+)"><\/script>/g)].map(m=>m[1]);
const cssPag=[...html.matchAll(/<link rel="stylesheet" href="css\/([a-z0-9-]+)\.css\?v=(\d+)"\/>/g)].map(m=>m[1]);
const jsDir=fs.readdirSync(path.join(R,'js')).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).sort();
const cssDir=fs.readdirSync(path.join(R,'css')).filter(f=>f.endsWith('.css')).map(f=>f.slice(0,-4)).sort();
if(!uguali(jsPag,lista('JS_FILES')))no('JS_FILES di sw.js diverso dai <script> di Palestra.html (stesso ordine)');
if(!uguali(cssPag,lista('CSS_FILES')))no('CSS_FILES di sw.js diverso dai <link> di Palestra.html (stesso ordine)');
if(!uguali([...jsPag].sort(),jsDir))no('file in js/ diversi da quelli della pagina: '+jsDir.join(',')+' / '+jsPag.join(','));
if(!uguali([...cssPag].sort(),cssDir))no('file in css/ diversi da quelli della pagina');
if(jsPag[jsPag.length-1]!=='avvio')no('avvio.js deve essere l\'ultimo file');
// 2. versione
const vs=[...html.matchAll(/\?v=(\d+)/g)].map(m=>m[1]);
if(vs.length!==jsPag.length+cssPag.length)no('numero di ?v= nella pagina: '+vs.length+', attesi '+(jsPag.length+cssPag.length));
if(vs.some(v=>v!==V))no('?v= della pagina diversi da V='+V+': '+[...new Set(vs)].join(','));
const readme=fs.readFileSync(path.join(R,'README.md'),'utf8');
if(readme.indexOf("var V = '"+V+"';")<0||readme.indexOf('?v='+V+'`')<0)no('README.md: l\'esempio della versione non e\' '+V);
// 2b. lista dei posti ammessi (CSP, v58): ogni indirizzo esterno scritto nel codice deve esserci (altrimenti il telefono lo blocca)
const csp=(html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)||[])[1];
if(!csp)no('Palestra.html: manca la lista dei posti ammessi (meta Content-Security-Policy)');
else for(const f of fs.readdirSync(path.join(R,'js')).filter(f=>f.endsWith('.js')))for(const m of fs.readFileSync(path.join(R,'js',f),'utf8').matchAll(/https:\/\/([a-z0-9.-]+)/gi))
  if(csp.indexOf('https://'+m[1])<0)no('js/'+f+': https://'+m[1]+' non e\' nella lista dei posti ammessi (CSP) di Palestra.html');
// 2d. niente codice nella pagina (v68): nessun onclick e simili, l'unico <script> scritto nella pagina e' quello con l'impronta nella CSP,
// e ogni comando (data-a, data-ev) esiste in comandi.js e ogni voce di comandi.js e' usata
const tuttiJs=fs.readdirSync(path.join(R,'js')).filter(f=>f.endsWith('.js')).map(f=>[f,fs.readFileSync(path.join(R,'js',f),'utf8').replace(/^\s*\/\/.*$/gm,'')]);
for(const [f,t] of [['Palestra.html',html],...tuttiJs])for(const m of t.matchAll(/[\s"'](on[a-z]+)=\\?["']/g))no(f+': codice scritto nella pagina ('+m[1]+'): va in comandi.js');
const scr=((csp||'').match(/script-src ([^;]*)/)||[])[1]||'';if(/unsafe-inline|unsafe-eval|unsafe-hashes/.test(scr))no('CSP: script-src ammette codice scritto nella pagina');
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))if(scr.indexOf("'sha256-"+require('crypto').createHash('sha256').update(m[1]).digest('base64')+"'")<0)no('CSP: manca l\'impronta dello <script> scritto nella pagina');
{const com=(tuttiJs.find(x=>x[0]==='comandi.js')||[])[1]||'',iC=com.indexOf('var CAMPI='),nomi=t=>new Set([...t.matchAll(/^  '([a-z0-9-]+)':/gm)].map(m=>m[1]));
  const COM=nomi(com.slice(0,iC)),CAM=nomi(com.slice(iC)),uA=new Set(),uE=new Set();
  for(const [f,t] of [['Palestra.html',html],...tuttiJs.filter(x=>x[0]!=='comandi.js')]){
    for(const m of t.matchAll(/data-a="([a-z0-9-]+)"/g)){uA.add(m[1]);if(!COM.has(m[1]))no(f+': data-a="'+m[1]+'" non e\' in COMANDI (comandi.js)');}
    for(const m of t.matchAll(/dataset\.a=(?:\w+\?)?'([a-z0-9-]+)'(?::'([a-z0-9-]+)')?/g))[m[1],m[2]].filter(Boolean).forEach(x=>{uA.add(x);if(!COM.has(x))no(f+': comando '+x+' non e\' in COMANDI (comandi.js)');});
    for(const m of t.matchAll(/data-ev="([^"]+)"/g))m[1].split(' ').forEach(x=>{const [e,n]=x.split(':');uE.add(n);if(!/^(input|change|focusin|focusout|keydown|mousedown)$/.test(e)||!CAM.has(n))no(f+': data-ev="'+x+'" non e\' in CAMPI (comandi.js)');});}
  COM.forEach(x=>{if(!uA.has(x))no('comandi.js: il comando '+x+' non e\' usato da nessuna parte');});CAM.forEach(x=>{if(!uE.has(x))no('comandi.js: '+x+' (CAMPI) non e\' usato da nessuna parte');});}
// 2c. nessuno script da altri siti (v64): Chart.js e' nel repository, identico all'originale, e nell'elenco di sw.js
for(const m of html.matchAll(/<(?:script|link)[^>]*(?:src|href)="(https?:[^"]*)"/g))no('Palestra.html carica un file da un altro sito: '+m[1]);
if(csp&&/script-src[^;]*https?:/.test(csp))no('CSP: script-src ammette un altro sito');
const lib='js/lib/chart-4.5.1.umd.min.js',sha='jb8JQMbMoBUzgWatfe6COACi2ljcDdZQ2OxczGA3bGNeWe+6DChMTBJemed7ZnvJ';
if(html.indexOf('<script defer src="'+lib+'"></script>')<0)no('Palestra.html: manca '+lib);
if(sw.indexOf("'./"+lib+"'")<0)no('sw.js: '+lib+' non e\' in APP_FILES (niente grafici offline)');
const impronta=fs.existsSync(path.join(R,lib))?require('crypto').createHash('sha384').update(fs.readFileSync(path.join(R,lib))).digest('base64'):'';
if(impronta!==sha)no(lib+': diverso dall\'originale (impronta '+(impronta||'nessun file')+')');
// 3. regole del codice
const decl=new Map();   // nome -> {file, i (posizione del file), riga, fn}
const sorgenti=jsPag.map((f,i)=>{const src=fs.readFileSync(path.join(R,'js',f+'.js'),'utf8');return {f:f+'.js',i,src,ast:espree.parse(src,{ecmaVersion:2022,loc:true,range:true})};});
for(const s of sorgenti)for(const n of s.ast.body){
  const nomi=n.type==='FunctionDeclaration'?[n.id.name]:n.type==='VariableDeclaration'?n.declarations.map(d=>d.id.name):[];
  for(const x of nomi){if(decl.has(x))no('nome dichiarato due volte: '+x+' ('+decl.get(x).file+' e '+s.f+':'+n.loc.start.line+')');
    else decl.set(x,{file:s.f,i:s.i,riga:n.loc.start.line,fn:n.type==='FunctionDeclaration'});}}
// identificatori letti da un pezzo di codice (non i nomi delle proprieta')
const letti=(node,out)=>{if(!node||typeof node.type!=='string')return out;
  for(const k of Object.keys(node)){if(k==='loc'||k==='range'||k==='parent')continue;const v=node[k];
    if(node.type==='MemberExpression'&&k==='property'&&!node.computed)continue;
    if(node.type==='Property'&&k==='key'&&!node.computed)continue;
    if(Array.isArray(v))v.forEach(c=>c&&typeof c.type==='string'&&letti(c,out));else if(v&&typeof v.type==='string')letti(v,out);}
  if(node.type==='Identifier')out.push(node.name);return out;};
const semplice=n=>!n||n.type==='Literal'||n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression'||(n.type==='UnaryExpression'&&n.argument.type==='Literal');
for(const s of sorgenti)for(const n of s.ast.body){
  if(n.type==='FunctionDeclaration')continue;
  const testo=s.src.slice(n.range[0],n.range[1]);
  if(n.type!=='VariableDeclaration'){
    if(s.f!=='avvio.js'&&!(ECCEZIONI[s.f]||[]).includes(testo))no(s.f+':'+n.loc.start.line+': istruzione eseguita al caricamento fuori da avvio.js: '+testo.slice(0,80));
    continue;}
  for(const d of n.declarations){if(semplice(d.init))continue;
    for(const x of letti(d.init,[])){const q=decl.get(x);if(!q)continue;
      const ok=q.i<s.i||(q.i===s.i&&(q.fn||q.riga<n.loc.start.line));
      if(!ok)no(s.f+':'+n.loc.start.line+': '+d.id.name+' usa '+x+', che si carica dopo ('+q.file+':'+q.riga+')');}}}
if(err.length){console.log('STRUTTURA: '+err.length+' problemi');err.forEach(e=>console.log('  FAIL',e));process.exit(1);}
