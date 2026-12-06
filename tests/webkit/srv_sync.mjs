// Server degli account in locale per la prova in WebKit: server/worker.js con il D1 finto, su http://127.0.0.1:PORTA
// Uso: node srv_sync.mjs PORTA  (risponde a tutte le origini: e' solo per la prova)
import http from 'node:http';import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';
const require=createRequire(import.meta.url),qui=path.dirname(new URL(import.meta.url).pathname);
const mjs=path.join(qui,'..','out','worker-wk.mjs');fs.mkdirSync(path.dirname(mjs),{recursive:true});
fs.copyFileSync(path.join(qui,'..','..','server','worker.js'),mjs);
const W=await import('file://'+mjs);const env={DB:require('../d1_finto.js')()};
http.createServer((q,s)=>{let b='';q.on('data',c=>b+=c);q.on('end',async()=>{
  const h={'access-control-allow-origin':'*','access-control-allow-headers':'Content-Type','content-type':'application/json'};
  if(q.method==='OPTIONS'){s.writeHead(204,h);return s.end();}
  const r=await W.default.fetch(new Request('https://gymboard-push.example'+q.url,{method:q.method,headers:{Origin:'https://lrantucci52.github.io'},body:q.method==='POST'?b:undefined}),env);
  s.writeHead(r.status,h);s.end(await r.text());});}).listen(+process.argv[2],'127.0.0.1');
