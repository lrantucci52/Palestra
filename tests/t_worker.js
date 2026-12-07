// Server delle notifiche (server/worker.js) provato qui, senza Cloudflare: promemoria del backup (slot "backup")
// e recupero (slot "timer"). Si controlla cosa riceve il server, cosa programma, cosa manda ad Apple (cifrato).
const fs=require('fs'),path=require('path'),crypto=require('crypto');
let pass=0,fail=0;const out=[];function ok(c,m){if(c){pass++;out.push('  ok   '+m);}else{fail++;out.push('  FAIL '+m);}}
(async()=>{
  const dir=path.join(__dirname,'out');fs.mkdirSync(dir,{recursive:true});
  const mjs=path.join(dir,'worker-prova.mjs');fs.copyFileSync(path.join(__dirname,'..','server','worker.js'),mjs);
  const W=await import('file://'+mjs);
  // chiavi VAPID di prova (non quelle vere del server)
  const vk=crypto.generateKeyPairSync('ec',{namedCurve:'P-256'});
  const jwk=vk.privateKey.export({format:'jwk'});const pub=Buffer.from(vk.publicKey.export({format:'der',type:'spki'})).subarray(-65).toString('base64url');
  // "Durable Object" finto: memoria e sveglia per ogni nome
  const objs={},names=[];
  const env={VAPID_JWK:JSON.stringify(jwk),VAPID_PUBLIC:pub,TIMER:{idFromName:n=>{names.push(n);return n;},get:id=>{
    if(!objs[id]){const mem=new Map();let alarm=null;
      const state={storage:{get:async k=>mem.get(k),put:async(k,v)=>{mem.set(k,JSON.parse(JSON.stringify(v)));},delete:async k=>{mem.delete(k);},
        setAlarm:async t=>{alarm=t;},deleteAlarm:async()=>{alarm=null;},getAlarm:async()=>alarm}};
      const t=new W.Timer(state,env);objs[id]={t,mem,alarm:()=>alarm};}
    return {fetch:(u,o)=>objs[id].t.fetch(new Request(u,o))};}}};
  // iscrizione di prova "Apple"
  const ua=crypto.createECDH('prime256v1');ua.generateKeys();const auth=crypto.randomBytes(16);
  const sub={endpoint:'https://web.push.apple.com/prova-'+crypto.randomBytes(4).toString('hex'),keys:{p256dh:ua.getPublicKey().toString('base64url'),auth:auth.toString('base64url')}};
  const req=(p,body,origin)=>W.default.fetch(new Request('https://gymboard-push.example'+p,{method:'POST',headers:{'Content-Type':'text/plain',Origin:origin||'https://lrantucci52.github.io'},body:JSON.stringify(body)}),env);
  // invii ad Apple intercettati
  const sent=[];globalThis.fetch=async(u,o)=>{sent.push({u:String(u),h:o.headers,b:Buffer.from(o.body)});return new Response('',{status:201});};
  const decifra=b=>{const salt=b.subarray(0,16),idl=b[20],as=b.subarray(21,21+idl),c=b.subarray(21+idl);
    const sec=ua.computeSecret(as);const info=Buffer.concat([Buffer.from('WebPush: info\0'),ua.getPublicKey(),as]);
    const ikm=Buffer.from(crypto.hkdfSync('sha256',sec,auth,info,32));
    const cek=Buffer.from(crypto.hkdfSync('sha256',ikm,salt,Buffer.from('Content-Encoding: aes128gcm\0'),16));
    const iv=Buffer.from(crypto.hkdfSync('sha256',ikm,salt,Buffer.from('Content-Encoding: nonce\0'),12));
    const d=crypto.createDecipheriv('aes-128-gcm',cek,iv);d.setAuthTag(c.subarray(c.length-16));
    const p=Buffer.concat([d.update(c.subarray(0,c.length-16)),d.final()]);return JSON.parse(p.subarray(0,p.lastIndexOf(2)).toString());};
  const giorno=864e5;
  // 1. promemoria del backup: tra 10 giorni va bene, tra 20 no; il recupero resta limitato a 3 ore
  let r=await req('/schedule',{sub,slot:'backup',at:Date.now()+10*giorno,title:'X',body:'scheda segreta'});
  ok(r.status===200,'backup tra 10 giorni: accettato');
  const ob=objs[sub.endpoint+'|backup'];
  ok(!!ob&&names.includes(sub.endpoint+'|backup'),'il promemoria ha un suo timer, separato da quello del recupero');
  const job=await ob.t.state.storage.get('job');
  ok(job&&job.backup===true&&job.title==='GymBoard'&&job.body==='Ci sono dati nuovi da salvare: fai un backup.'&&!JSON.stringify(job).includes('segreta'),'testo fisso scritto dal server: quello mandato dal telefono e\' ignorato');
  ok(Math.abs(ob.alarm()-(Date.now()+10*giorno))<5000,'sveglia all\'ora chiesta');
  r=await req('/schedule',{sub,slot:'backup',at:Date.now()+20*giorno});ok(r.status===400,'backup tra 20 giorni: rifiutato');
  r=await req('/schedule',{sub,at:Date.now()+10*giorno});ok(r.status===400,'recupero tra 10 giorni: rifiutato (resta il limite di 3 ore)');
  r=await req('/schedule',{sub:{endpoint:'https://esempio.it/x',keys:sub.keys},slot:'backup',at:Date.now()+giorno});ok(r.status===400,'indirizzo che non e\' un servizio di notifiche: rifiutato');
  // 2. invio del promemoria: cifrato, valido 12 ore, apre la sezione Backup
  await ob.t.alarm();
  const s1=sent[sent.length-1],m1=decifra(s1.b);
  ok(s1.u===sub.endpoint&&s1.h.TTL==='43200'&&s1.h.Urgency==='normal'&&/^vapid t=/.test(s1.h.Authorization),'inviato ad Apple: valido 12 ore (arriva anche se il telefono era spento), firma VAPID');
  ok(m1.title==='GymBoard'&&m1.tag==='gymboard-backup'&&m1.url==='./Palestra.html#backup'&&/backup/.test(m1.body),'contenuto (decifrato): testo, tag del backup e apertura della sezione Backup');
  ok(!(await ob.t.state.storage.get('job')),'dopo l\'invio non resta nulla in attesa (una sola notifica)');
  // 2b. ripetizioni settimanali: dopo l'invio si passa alla settimana dopo; orari sbagliati o troppo lontani scartati
  const set=7*giorno,t0=Date.now()+2*giorno;
  r=await req('/schedule',{sub,slot:'backup',at:t0,poi:[t0+set,t0+2*set,t0-5,t0+3*set,t0+9*set,'x',t0+4*set,t0+5*set]});
  let j=await ob.t.state.storage.get('job');
  ok(r.status===200&&JSON.stringify(j.poi)===JSON.stringify([t0+set,t0+2*set,t0+3*set]),'ripetizioni: al massimo 4 voci, solo orari crescenti entro 6 settimane ('+(j.poi||[]).length+' tenute)');
  const nPrima=sent.length;j.at=Date.now()-1000;j.poi=j.poi.map(t=>t);await ob.t.state.storage.put('job',j);
  await ob.t.alarm();j=await ob.t.state.storage.get('job');
  ok(sent.length===nPrima+1&&j&&j.at===t0+set&&j.poi.length===2&&ob.alarm()===t0+set,'promemoria ignorato: mandato, e riprogrammato per la settimana dopo');
  r=await req('/schedule',{sub,at:Date.now()+90000,slot:'timer',poi:[Date.now()+set]});
  ok(!((await objs[sub.endpoint+'|timer'].t.state.storage.get('job')).poi||[]).length,'il recupero non si ripete mai');
  await req('/cancel',{sub,slot:'timer'});
  // 3. annullato (backup fatto): niente invio
  await req('/schedule',{sub,slot:'backup',at:Date.now()+3*giorno});
  r=await req('/cancel',{sub,slot:'backup'});
  ok(r.status===200&&!(await ob.t.state.storage.get('job'))&&ob.alarm()===null,'annullato: niente in attesa, sveglia tolta');
  // 4. recupero invariato
  r=await req('/schedule',{sub,at:Date.now()+90000,title:'GymBoard',body:'Recupero finito.'});
  const ot=objs[sub.endpoint+'|timer'];await ot.t.alarm();
  const s2=sent[sent.length-1],m2=decifra(s2.b);
  ok(r.status===200&&s2.h.TTL==='120'&&s2.h.Urgency==='high'&&m2.body==='Recupero finito.'&&!m2.tag,'recupero: come prima (valido 2 minuti, urgente, testo del telefono)');
  ok(!(await ob.t.state.storage.get('job')),'il recupero non tocca il promemoria del backup');
  // 5. invio lento (rete): nel frattempo arriva un recupero nuovo o si annulla il promemoria; l'invio vecchio non li tocca
  const lento=()=>{let via;const p=new Promise(r=>{via=r;});const f0=globalThis.fetch;
    globalThis.fetch=async(u,o)=>{await p;return f0(u,o);};return ()=>{via();globalThis.fetch=f0;};};
  await req('/schedule',{sub,at:Date.now()+1000,title:'GymBoard',body:'Recupero finito.'});
  let libera=lento();const inv=ot.t.alarm();await new Promise(r=>setTimeout(r,30));
  const tNuovo=Date.now()+120000;await req('/schedule',{sub,at:tNuovo,title:'GymBoard',body:'Recupero finito.'});
  libera();await inv;
  j=await ot.t.state.storage.get('job');
  ok(j&&j.at===tNuovo&&ot.alarm()===tNuovo,'recupero nuovo programmato durante un invio lento: resta (prima l\'invio vecchio lo cancellava)');
  await req('/cancel',{sub,slot:'timer'});
  const tb=Date.now()+1000;await req('/schedule',{sub,slot:'backup',at:tb,poi:[tb+set]});
  libera=lento();const inv2=ob.t.alarm();await new Promise(r=>setTimeout(r,30));
  await req('/cancel',{sub,slot:'backup'});
  libera();await inv2;
  ok(!(await ob.t.state.storage.get('job'))&&ob.alarm()===null,'promemoria annullato durante l\'invio: non torna la settimana dopo');
  console.log(out.join('\n'));console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);
})().catch(e=>console.log('INTERROTTO',e.stack));
