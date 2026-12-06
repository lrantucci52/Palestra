// Foto profilo: scelta, ritaglio, Annulla/Salva, rimozione, valori manomessi, avatar nella Home
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 // immagini di prova create al momento (niente foto vere nel progetto): sfumatura con un cerchio
 const jpg=async(w,h)=>{const p=await b.newPage();const d=await p.evaluate(([w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
   const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#2860c8');g.addColorStop(1,'#c86028');x.fillStyle=g;x.fillRect(0,0,w,h);
   x.fillStyle='#ffc850';x.beginPath();x.arc(w/2,h/2,Math.min(w,h)/4,0,7);x.fill();return c.toDataURL('image/jpeg',.9);},[w,h]);await p.close();
   return {name:'foto.jpg',mimeType:'image/jpeg',buffer:Buffer.from(d.split(',')[1],'base64')};};
 const FOTO=await jpg(900,600),GRANDE=await jpg(4000,3000),TESTO={name:'testo.txt',mimeType:'text/plain',buffer:Buffer.from('ciao')};
for(const theme of ['dark','light']){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],colorScheme:theme});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,nome:'Luca Rossi'},scheda:[],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);
 ok(await E(()=>document.getElementById('home-avatar').textContent==='LR'),'Home: senza foto, iniziali "LR"');
 await pg.screenshot({path:__dirname+'/out/foto-home-ini-'+theme+'.png',clip:{x:0,y:0,width:393,height:200}});
 await pg.tap('.home-av');await W(500);
 ok(await E(()=>document.getElementById('mo-settings').classList.contains('open')&&!!document.querySelector('#set-p-profilo.on')),'tocco sull\'avatar della Home: Impostazioni › Profilo');
 ok(await E(()=>document.getElementById('set-foto-btn').textContent==='Aggiungi foto'&&document.getElementById('set-foto-del').style.display==='none'),'senza foto: "Aggiungi foto", niente "Rimuovi"');
 await pg.setInputFiles('#set-foto-inp',TESTO);await W(400);
 ok(await E(()=>!_tempFoto&&/immagine/.test(document.getElementById('notif').textContent)),'file che non e\' un\'immagine: rifiutato con spiegazione');
 await pg.setInputFiles('#set-foto-inp',GRANDE);await W(800);
 const t=await E(()=>new Promise(r=>{const i=new Image();i.onload=()=>r({w:i.naturalWidth,h:i.naturalHeight,len:_tempFoto.length,jpg:_tempFoto.startsWith('data:image/jpeg;base64,')});i.src=_tempFoto;}));
 ok(t.w===320&&t.h===320&&t.jpg&&t.len<60000,'foto 4000x3000: ritagliata in un quadrato 320x320 JPEG ('+Math.round(t.len/1024)+' KB)');
 ok(await E(()=>!!document.querySelector('#set-avatar img')&&document.getElementById('set-foto-btn').textContent==='Cambia foto'&&document.getElementById('set-foto-del').style.display===''),'foto scelta: anteprima nel Profilo, "Cambia foto" e "Rimuovi"');
 await pg.screenshot({path:__dirname+'/out/foto-profilo-'+theme+'.png'});
 await pg.tap('#set-sh-l');await W(400);
 ok(await E(()=>!!document.querySelector('#set-avatar-main img')&&document.getElementById('set-prof-n').textContent==='Luca Rossi'),'categorie: riga del profilo con foto e nome');
 await pg.screenshot({path:__dirname+'/out/foto-main-'+theme+'.png'});
 await pg.tap('#set-sh-l');await W(500);   // Annulla
 ok(await E(()=>!S.settings.foto&&!document.querySelector('#home-avatar img')),'Annulla: la foto non viene salvata');
 await E(()=>openSettings('profilo'));await W(300);
 ok(await E(()=>!document.querySelector('#set-avatar img')),'riaperto dopo Annulla: nessuna foto');
 await pg.setInputFiles('#set-foto-inp',FOTO);await W(800);
 await pg.tap('#mo-settings .sh-r');await W(500);
 ok(await E(()=>fotoOk(S.settings.foto)&&!!document.querySelector('#home-avatar img')&&JSON.parse(localStorage.getItem('gymboard-v1')).settings.foto===S.settings.foto),'Salva: foto salvata e mostrata nella Home');
 await pg.screenshot({path:__dirname+'/out/foto-home-'+theme+'.png',clip:{x:0,y:0,width:393,height:200}});
 ok(await E(()=>{const r=document.querySelector('#home-avatar img').getBoundingClientRect();return Math.round(r.width)===40&&Math.round(r.height)===40;}),'avatar della Home: 40x40, rotondo');
 // nome lungo: titolo e avatar non si sovrappongono
 await E(()=>{S.settings.nome='Massimiliano Bartolomei';renderHome();});
 ok(await E(()=>{const a=document.querySelector('.home-av').getBoundingClientRect(),t=document.getElementById('home-title').getBoundingClientRect();return t.right<=a.left+1&&a.right<=document.documentElement.clientWidth-15;}),'nome lungo: il titolo va a capo, l\'avatar resta al suo posto');
 await pg.screenshot({path:__dirname+'/out/foto-home-lungo-'+theme+'.png',clip:{x:0,y:0,width:393,height:220}});
 // rimozione
 await E(()=>openSettings('profilo'));await W(300);await pg.tap('#set-foto-del');await W(200);
 ok(await E(()=>!document.querySelector('#set-avatar img')&&document.getElementById('set-avatar').textContent==='MB'),'Rimuovi: tornano le iniziali');
 await pg.tap('#mo-settings .sh-r');await W(400);
 ok(await E(()=>S.settings.foto===''&&!document.querySelector('#home-avatar img')),'Rimuovi + Salva: foto tolta');
 // valori manomessi (backup modificato): mai mostrati, niente codice
 for(const bad of ['javascript:alert(1)','data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=','data:image/jpeg;base64,AAA" onerror="window.__x=1','x'.repeat(10)]){
   await E(b=>{S.settings.foto=b;renderHome();},bad);
   ok(await E(()=>!document.querySelector('#home-avatar img')&&!window.__x),'foto non valida ('+bad.slice(0,22)+'...): ignorata');
 }
 await E(()=>{S.settings.foto='';S.settings.nome='';renderHome();});
 ok(await E(()=>!!document.querySelector('#home-avatar svg')),'senza nome ne\' foto: sagoma');
 ok(errs.length===0,'nessun errore JS ('+theme+') '+errs.join('|'));
 await ctx.close();}
console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
