// Suono: sblocco silenzioso al primo tocco, volume scelto davvero applicato al bip
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 15 Pro']});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,body:''}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90,timerVolume:1}}));
   window.__plays=[];const P=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){window.__plays.push({muted:this.muted,vol:this.volume,src:this.src,t:Date.now()});return P.call(this);};});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);
 // ampiezza massima del bip attualmente caricato
 const peakOf=u=>E(u=>{const bin=atob(u.split(',')[1]);let m=0;
   for(let i=44;i+1<bin.length;i+=2){let v=bin.charCodeAt(i)|(bin.charCodeAt(i+1)<<8);if(v>32767)v-=65536;if(Math.abs(v)>m)m=Math.abs(v);}return m;},u);
 const peak=()=>E(()=>{const u=document.getElementById('gymBeepAudio').src;const bin=atob(u.split(',')[1]);let m=0;
   for(let i=44;i+1<bin.length;i+=2){let v=bin.charCodeAt(i)|(bin.charCodeAt(i+1)<<8);if(v>32767)v-=65536;if(Math.abs(v)>m)m=Math.abs(v);}return m;});
 ok((await E(()=>__plays.length))===0,'all\'apertura nessun suono');
 await pg.tap('#home-title');await pg.waitForTimeout(600);
 const p1=await E(()=>__plays);const el1=await E(()=>{const a=document.getElementById('gymBeepAudio');return {paused:a.paused,muted:a.muted,t:a.currentTime};});
 ok(p1.length===1&&p1[0].muted===true,'primo tocco: il suono parte con l\'audio disattivato');
 ok(p1.length===1&&await peakOf(p1[0].src)===0,'e il suono usato per lo sblocco e\' solo silenzio (picco 0): non si puo\' sentire in nessun caso');
 ok(el1.paused&&!el1.muted&&el1.t===0,'e viene fermato subito, pronto per il bip vero');
 await pg.tap('#home-title');await pg.waitForTimeout(300);
 ok((await E(()=>__plays.length))===1,'tocchi successivi: nessun altro suono');
 // bip vero al volume salvato (100%)
 await E(()=>playBeep());await pg.waitForTimeout(300);
 let last=(await E(()=>__plays)).pop();
 ok(last.muted===false&&await peak()>=32700,'bip di fine recupero: audio attivo, volume pieno (picco '+await peak()+')');
 // anteprima a 30% dalle Impostazioni
 await E(()=>{openSettings();const r=document.getElementById('set-timer-volume');r.value=0.3;previewVolume(r);r.dispatchEvent(new Event('change'));});await pg.waitForTimeout(300);
 const pk30=await peak();ok(Math.abs(pk30-0.3*32767)<=2,'anteprima al 30%: il suono e\' davvero al 30% (picco '+pk30+' su 32767)');
 ok(await E(()=>S.settings.timerVolume)===1,'l\'anteprima non cambia il volume salvato');
 await E(()=>document.querySelector('#mo-settings [data-a=close-mo]').click());await pg.waitForTimeout(300);
 await E(()=>playBeep());await pg.waitForTimeout(200);
 ok(await peak()>=32700,'dopo Annulla il bip torna al volume salvato (100%)');
 // salva al 50%
 await E(()=>{openSettings();document.getElementById('set-timer-volume').value=0.5;saveSettings();});await pg.waitForTimeout(300);
 await E(()=>playBeep());await pg.waitForTimeout(200);const pk50=await peak();
 ok(Math.abs(pk50-0.5*32767)<=2,'salvato al 50%: bip al 50% (picco '+pk50+')');
 await E(()=>{openSettings();document.getElementById('set-timer-volume').value=0;saveSettings();playBeep();});await pg.waitForTimeout(200);
 ok(await peak()===0,'volume 0%: bip muto');
 // corsa: sblocco e bip vero insieme -> il bip non viene fermato
 const pg2=await ctx.newPage();await pg2.goto(APP);await pg2.waitForTimeout(400);
 await pg2.evaluate(()=>{S.settings.timerVolume=1;_unlockAudioElement();playBeep();});await pg2.waitForTimeout(400);
 ok(await pg2.evaluate(()=>{const a=document.getElementById('gymBeepAudio');return !a.paused&&!a.muted;}),'sblocco e bip insieme: il bip vero non viene interrotto');
 ok(errs.length===0,'nessun errore JS '+errs.join('|'));
 console.log(`\nRISULTATO: ${pass} superati, ${fail} falliti`);await b.close();})().catch(e=>{console.log('INTERROTTO',e.message);process.exit(1);});
