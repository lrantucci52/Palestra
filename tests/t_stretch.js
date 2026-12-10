// v61: Stretching nella scheda (come il cardio): foglio con nome, durata ed esercizi facoltativi (elenco per muscolo o
// scritti, tempo, una volta o per lato); in allenamento "Segna come fatto" o spunte per esercizio con conto alla
// rovescia (per lato: due tempi); niente recupero dopo; riepilogo, Storico, CSV, Home, Progressi, backup, testi protetti
const APP='file://'+require('path').resolve(__dirname,'..')+'/Palestra.html';require('fs').mkdirSync(__dirname+'/out',{recursive:true});
const {chromium,devices}=require('./pw');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ok  ',m);}else{fail++;console.log('  FAIL',m);}};
(async()=>{const b=await chromium.launch();
 for(const [theme,w] of [['light',390],['dark',320]]){
 const ctx=await b.newContext({...devices['iPhone 15 Pro'],viewport:{width:w,height:w===320?568:844},colorScheme:theme});
 await ctx.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(__dirname+'/chart.umd.min.js','utf8')}));
 await ctx.route('https://ntfy.sh/**',r=>r.fulfill({status:200,body:'{}'}));
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await pg.addInitScript(()=>{
   if(!localStorage.getItem('gymboard-v1'))localStorage.setItem('gymboard-v1',JSON.stringify({settings:{restTimer:90},
   scheda:[{id:'g1',nome:'Gambe',colore:'#f97316',esercizi:[{id:'e1',nome:'Squat',serie:2,rep:'8'}]}],sessioni:[],peso:[]}));});
 await pg.goto(APP);await pg.waitForTimeout(400);
 const E=(f,a)=>pg.evaluate(f,a);const W=ms=>pg.waitForTimeout(ms);const T=theme+' '+w+': ';
 const fin=()=>E(()=>document.getAnimations().forEach(a=>a.finish()));
 const fuori=sel=>E(sel=>{var R=document.documentElement.clientWidth;return [...document.querySelectorAll(sel)].filter(x=>x.offsetParent!==null).every(x=>{var r=x.getBoundingClientRect();return r.left>=-0.5&&r.right<=R+0.5;});},sel);
 const st=()=>E(()=>JSON.parse(JSON.stringify(getScheda()[0].esercizi.filter(e=>e.tipo==='stretching'))));
 const notif=()=>E(()=>document.getElementById('notif').textContent);
 await E(()=>go('scheda'));await W(250);

 // ── 1. Aggiungi: Stretching, anche con Principiante ──
 await E(()=>aggiungiEs('g1'));await W(250);
 ok(await E(()=>[...document.querySelectorAll('#choice-acts button')].map(b=>b.textContent).join(',')==='Esercizio,Cardio,Stretching,Circuito,Annulla'),T+'Aggiungi: Esercizio, Cardio, Stretching, Circuito');
 await E(()=>[...document.querySelectorAll('#choice-acts button')][2].click());await W(350);
 ok(await E(()=>document.getElementById('mo-stretch').classList.contains('open')&&document.getElementById('st-mo-title').textContent==='Nuovo stretching'&&!document.querySelector('#st-list .st-m')&&document.getElementById('st-del').style.display==='none'),T+'foglio nuovo: vuoto, senza Elimina');
 ok(await E(()=>{var t=document.getElementById('st-mo-title').getBoundingClientRect(),h=document.getElementById('st-mo-title');return h.scrollWidth<=h.clientWidth+1;}),T+'titolo del foglio intero');
 // 2. generico: Salva subito
 await E(()=>saveStretch());await W(300);
 let s=await st();
 ok(s.length===1&&s[0].nome==='Stretching'&&s[0].minuti===0&&Array.isArray(s[0].voci)&&!s[0].voci.length&&s[0].note==='',T+'Salva subito: "Stretching" senza durata ne\' esercizi');
 ok(await E(()=>{var r=document.querySelector('#scheda-list .ex-stretch');return !!r&&r.textContent.trim()==='Stretching'&&!!r.querySelector('.st-ic svg');}),T+'Scheda: riga con l’icona e il nome');
 ok(/Stretching aggiunto/.test(await notif()),T+'messaggio "Stretching aggiunto"');

 // ── 3. con i dettagli ──
 await E(()=>openStretch('g1',''));await W(300);
 const scegli=v=>E(v=>{var s=document.querySelector('#st-add select');s.value=v;s.dispatchEvent(new Event('change'));},v);
 ok(await E(()=>document.querySelectorAll('#st-add optgroup').length===3&&[...document.querySelectorAll('#st-add option')].some(o=>o.value==='Quadricipiti')&&[...document.querySelectorAll('#st-add option')].pop().value==='__mio'),T+'menu: tre zone e "Altro (scrivi tu)"');
 await scegli('Quadricipiti');await scegli('Adduttori');
 ok(await E(()=>{var r=document.querySelectorAll('#st-list .st-m');return r.length===2&&r[0].querySelector('.st-n').value==='Quadricipiti'&&r[0].querySelector('.st-l').value==='2'&&r[1].querySelector('.st-l').value==='1'&&minSecVal('stt-'+r[0].dataset.id)===30;}),T+'dall’elenco: nome, 30 s, per lato secondo il muscolo');
 ok(await E(()=>![...document.querySelectorAll('#st-add option')].some(o=>o.value==='Quadricipiti'||o.value==='Adduttori')),T+'gia\' scelti: non piu\' nel menu');
 await scegli('__mio');
 ok(await E(()=>document.activeElement.classList.contains('st-n')&&document.activeElement.value===''),T+'Altro: riga vuota pronta per scrivere');
 await E(()=>{document.getElementById('st-nome').value='Defaticamento';saveStretch();});await W(250);
 ok(await E(()=>document.getElementById('mo-stretch').classList.contains('open'))&&/nome di ogni esercizio/.test(await notif()),T+'esercizio senza nome: non salva e lo dice');
 await E(()=>{var r=document.querySelectorAll('#st-list .st-m');r[2].querySelector('.st-n').value='<img src=x onerror="window._xss=1">';
   var t=document.getElementById('stt-'+r[1].dataset.id);t.dataset.sec='0';
   document.getElementById('st-min').value='700';saveStretch();});await W(250);
 ok(await E(()=>document.getElementById('mo-stretch').classList.contains('open'))&&/600 minuti/.test(await notif()),T+'durata oltre 600: non salva');
 // togliere un esercizio rimette la voce nel menu
 await E(()=>{document.querySelectorAll('#st-list .cd-x')[1].click();});
 ok(await E(()=>document.querySelectorAll('#st-list .st-m').length===2&&[...document.querySelectorAll('#st-add option')].some(o=>o.value==='Adduttori')),T+'tolto: torna nel menu');
 await scegli('Adduttori');
 await E(()=>{var r=document.querySelectorAll('#st-list .st-m');document.getElementById('stt-'+r[2].dataset.id).dataset.sec='0';
   document.getElementById('stt-'+r[0].dataset.id).dataset.sec='1';   // 1 s per lato: per provare il tempo
   document.getElementById('st-min').value='10';document.getElementById('st-note').value='Piano';});
 ok(await fuori('#mo-stretch .st-m *, #mo-stretch .sh-h *'),T+'foglio: niente fuori schermo');
 await pg.screenshot({path:__dirname+'/out/stretch-foglio-'+theme+'-'+w+'.png'});
 await E(()=>saveStretch());await W(300);
 s=await st();
 ok(s.length===2&&s[1].nome==='Defaticamento'&&s[1].minuti===10&&s[1].note==='Piano'&&s[1].voci.length===3&&
   s[1].voci[0].nome==='Quadricipiti'&&s[1].voci[0].sec===1&&s[1].voci[0].lati===2&&s[1].voci[1].nome.startsWith('<img')&&s[1].voci[1].sec===30&&s[1].voci[2].nome==='Adduttori'&&s[1].voci[2].sec===0&&s[1].voci[2].lati===1,T+'salvato con durata, nota e tre esercizi');
 ok(await E(()=>{var r=document.querySelectorAll('#scheda-list .ex-stretch')[1];return !!r&&!r.querySelector('img')&&r.textContent.replace(/\s/g,' ').includes('10 min · 3 esercizi')&&r.textContent.includes('Quadricipiti · <img');})&&!(await E(()=>window._xss)),T+'Scheda: riassunto e nomi (testi protetti)');
 // riaperto
 await E(()=>openStretch('g1',getScheda()[0].esercizi.find(e=>e.nome==='Defaticamento').id));await W(300);
 ok(await E(()=>document.getElementById('st-mo-title').textContent==='Stretching'&&document.getElementById('st-nome').value==='Defaticamento'&&document.querySelectorAll('#st-list .st-m').length===3&&
   document.querySelectorAll('#st-list .ms-btn')[2].textContent==='Senza tempo'&&document.getElementById('st-del').style.display===''),T+'riaperto: come salvato, "Senza tempo" per 0');
 // modifiche non salvate: chiuso toccando fuori chiede
 await E(()=>{document.getElementById('st-nome').value='Altro nome';_moChiudiFuori(document.getElementById('mo-stretch'));});await W(300);
 ok(await E(()=>/Ignora modifiche/.test(document.body.innerText)),T+'modifiche non salvate: chiede "Ignora modifiche"');
 await E(()=>{var b=[...document.querySelectorAll('#choice-acts button,.mo-alert button')].find(x=>/Ignora/.test(x.textContent));if(b)b.click();});await W(400);
 ok((await st())[1].nome==='Defaticamento',T+'ignorate: nulla cambia');
 // Elimina con Annulla
 await E(()=>{openStretch('g1',getScheda()[0].esercizi.find(e=>e.nome==='Stretching').id);});await W(250);
 await E(()=>delStretch());await W(250);
 ok((await st()).length===1,T+'Elimina: tolto');
 await E(()=>doUndo());await W(250);
 ok((await st()).length===2&&(await st())[0].nome==='Stretching',T+'Annulla: rimesso al suo posto');
 ok(await E(()=>!S.esDb.some(n=>/stretching|defaticamento/i.test(n))),T+'non finisce nell’elenco degli esercizi');

 // ── 3b. v62: ripetizioni al posto dei secondi ──
 await E(()=>openStretch('g1',getScheda()[0].esercizi.find(e=>e.nome==='Defaticamento').id));await W(300);
 ok(await E(()=>{var r=document.querySelectorAll('#st-list .st-r2')[2];return r.querySelector('.st-u').value==='tempo'&&getComputedStyle(r.querySelector('.st-rp')).display==='none'&&getComputedStyle(r.querySelector('.ms-btn')).display!=='none';}),T+'di base a tempo: rotelle, niente campo delle ripetizioni');
 await E(()=>{var u=document.querySelectorAll('#st-list .st-u')[2];u.value='rip';u.dispatchEvent(new Event('change'));});
 ok(await E(()=>{var r=document.querySelectorAll('#st-list .st-r2')[2];return getComputedStyle(r.querySelector('.ms-btn')).display==='none'&&document.activeElement===r.querySelector('.st-rp')&&r.querySelector('.st-rp').getAttribute('inputmode')==='numeric';}),T+'"rip.": campo delle ripetizioni (tastiera numerica), rotelle nascoste');
 await E(()=>{var u=document.querySelectorAll('#st-list .st-u')[1];u.value='rip';u.dispatchEvent(new Event('change'));document.querySelectorAll('#st-list .st-l')[2].value='2';});
 ok(await fuori('#mo-stretch .st-m *'),T+'righe con le ripetizioni: niente fuori schermo');
 await pg.screenshot({path:__dirname+'/out/stretch-rip-'+theme+'-'+w+'.png'});
 await E(()=>{document.querySelectorAll('#st-list .st-rp')[2].value='12';saveStretch();});await W(300);
 s=await st();
 ok(s[1].voci[2].modo==='rip'&&s[1].voci[2].rep===12&&s[1].voci[2].lati===2&&s[1].voci[2].sec===undefined&&s[1].voci[1].modo==='rip'&&s[1].voci[1].rep===0&&s[0+1].voci[0].sec===1&&!s[1].voci[0].modo,T+'salvato: 12 ripetizioni per lato; senza numero = 0; gli altri a tempo');
 ok(await E(()=>{var t=stVoceTxt(getScheda()[0].esercizi.find(e=>e.nome==='Defaticamento').voci[2]);return t==='12 rip. per lato';}),T+'testo: "12 rip. per lato"');
 await E(()=>openStretch('g1',getScheda()[0].esercizi.find(e=>e.nome==='Defaticamento').id));await W(300);
 ok(await E(()=>{var r=document.querySelectorAll('#st-list .st-r2')[2];return r.classList.contains('st-rip')&&r.querySelector('.st-rp').value==='12'&&r.querySelector('.st-u').value==='rip';}),T+'riaperto: a ripetizioni con 12');
 await E(()=>{var u=document.querySelectorAll('#st-list .st-u')[1];u.value='tempo';u.dispatchEvent(new Event('change'));saveStretch();});await W(300);
 ok((await st())[1].voci[1].sec===30&&!(await st())[1].voci[1].modo,T+'tornato a "s": di nuovo a tempo (30 s)');
 // ── 4. Home: prossimo allenamento ──
 await E(()=>{go('home');});await W(250);
 ok(await E(()=>{var t=document.querySelector('.wg-pl');return !!t&&/Defaticamento10 min · 3 esercizi/.test(t.textContent.replace(/\s/g,' '))&&/StretchingStretching/.test(t.textContent);}),T+'Home: righe dello stretching nel prossimo allenamento');

 // ── 5. allenamento ──
 await E(()=>{S.settings.esChiudibili=false;startSession('g1');});await W(700);await fin();
 const sess=()=>E(()=>JSON.parse(JSON.stringify(_sess.esercizi.filter(e=>e.tipo==='stretching'))));
 let x=await sess();
 ok(x.length===2&&x[0].voci.length===0&&x[1].voci.length===3&&x[1].voci.every(v=>v.fatto===false)&&x[1].minutiPrevisti===10&&x[1].nota==='Piano',T+'allenamento: due stretching con le voci da fare');
 const card=i=>E(i=>{var c=document.querySelectorAll('.ex-card.stretch')[i];return c?c.innerText:'';},i);
 ok(/Segna come fatto/.test(await card(0))&&await E(()=>!document.querySelectorAll('.ex-card.stretch')[0].querySelector('.st-vl')),T+'generico: solo "Segna come fatto"');
 const ei0=await E(()=>_sess.esercizi.findIndex(e=>e.tipo==='stretching')),ei1=ei0+1;
 await E(i=>document.querySelector('[data-a="toggle-stretch"][data-ei="'+i+'"]').click(),ei0);await W(200);
 ok(await E(i=>_sess.esercizi[i].completata,ei0)&&/Fatto/.test(await card(0))&&await E(()=>/1 di 3 esercizi/.test(document.querySelector('.s-nav-s').textContent)),T+'Segna come fatto: fatto, conta tra gli esercizi');
 ok(await E(()=>!_restRunning),T+'dopo lo stretching non parte il recupero');
 // spunte
 await E(i=>document.querySelector('[data-a="st-voce"][data-ei="'+i+'"][data-vi="1"]').click(),ei1);await W(200);
 ok(await E(i=>_sess.esercizi[i].voci[1].fatto&&!_sess.esercizi[i].completata,ei1),T+'una spunta: quella fatta, lo stretching no');
 // tempo per lato (1 s + 1 s)
 await E(i=>document.querySelector('[data-a="st-tempo"][data-ei="'+i+'"][data-vi="0"]').click(),ei1);await W(300);
 ok(await E(i=>{var b=document.getElementById('ci-play-'+i+'-0');return !!b&&b.classList.contains('run')&&/0:0/.test(b.textContent)&&/Lato 1 di 2/.test(document.getElementById('st-sub-'+i+'-0').textContent);},ei1),T+'▶: conto alla rovescia, "Lato 1 di 2"');
 await W(1100);
 ok(await E(i=>/Lato 2 di 2/.test(document.getElementById('st-sub-'+i+'-0').textContent)&&!!_tempo,ei1),T+'allo zero riparte per il secondo lato');
 await W(1200);
 ok(await E(i=>!_tempo&&!_sess.esercizi[i].voci[0].fatto&&!!document.querySelector('#sess-es-'+i+' .st-v .set-chk.pronto'),ei1),T+'finito: non si spunta da solo, la spunta lampeggia');
 ok(await E(i=>!document.querySelector('[data-a="st-tempo"][data-ei="'+i+'"][data-vi="2"]')&&/12 rip\. per lato/.test(document.getElementById('st-sub-'+i+'-2').textContent),ei1),T+'a ripetizioni: "12 rip. per lato", niente ▶');
 await E(i=>stTempo(i,2),ei1);
 ok(await E(()=>!_tempo),T+'a ripetizioni: nessun conto alla rovescia');
 // fermare il tempo
 await E(i=>{_sess.esercizi[i].voci[0].sec=30;stTempo(i,0);},ei1);await W(200);
 await E(i=>stTempo(i,0),ei1);await W(100);
 ok(await E(()=>!_tempo),T+'▶ di nuovo: si ferma');
 await E(i=>document.querySelector('[data-a="toggle-stretch"][data-ei="'+i+'"]').click(),ei1);await W(200);
 ok(await E(i=>_sess.esercizi[i].completata&&_sess.esercizi[i].voci.every(v=>v.fatto),ei1),T+'"Segna tutto come fatto": tutte spuntate');
 await E(i=>document.querySelector('[data-a="toggle-stretch"][data-ei="'+i+'"]').click(),ei1);await W(200);
 ok(await E(i=>!_sess.esercizi[i].completata&&_sess.esercizi[i].voci.every(v=>!v.fatto),ei1),T+'"Fatto" toccato: tutte tolte');
 for(const vi of [0,1,2]){await E(([i,v])=>stVoce(i,v),[ei1,vi]);}
 ok(await E(i=>_sess.esercizi[i].completata,ei1),T+'spuntate tutte: stretching fatto');
 await E(([i,v])=>stVoce(i,v),[ei1,2]);
 ok(await E(i=>!_sess.esercizi[i].completata,ei1),T+'tolta una spunta: non piu\' fatto');
 ok(await fuori('.ex-card.stretch *'),T+'allenamento: niente fuori schermo');
 await E(i=>{var c=document.getElementById('sess-es-'+i);document.getElementById('pg-session').scrollTop=c.offsetTop-120;},ei1);await W(150);
 await pg.screenshot({path:__dirname+'/out/stretch-allenamento-'+theme+'-'+w+'.png'});
 // bozza: ripresa con le spunte
 ok(await E(()=>{var d=JSON.parse(localStorage.getItem('gymboard-active'));var e=d&&d.sess?d.sess.esercizi:d&&d.esercizi;return !!e&&e.some(x=>x.tipo==='stretching'&&x.voci&&x.voci[0]&&x.voci[0].fatto);}),T+'bozza salvata con le spunte');
 // chiuso (esercizi apribili): stato "2 di 3"
 await E(i=>{S.settings.esChiudibili=true;_sess.esercizi[i].chiuso=true;renderSessionPage();},ei1);await W(150);
 ok(/2 di 3/.test(await E(i=>document.getElementById('sess-es-'+i).innerText,ei1)),T+'chiuso: "2 di 3"');
 await E(()=>{S.settings.esChiudibili=false;renderSessionPage();});

 // ── 6. fine, Storico, CSV ──
 await E(()=>{_sess.esercizi[0].serie.forEach(s=>{s.peso='60';s.rep='8';s.completata=true;});endSession();});await W(500);
 ok(await E(()=>{var t=document.getElementById('mo-session-end').innerText.replace(/\u00a0/g,' ');return /Stretching\s*Fatto/.test(t)&&/Defaticamento/.test(t)&&/2 di 3 esercizi/.test(t)&&!document.querySelector('#mo-session-end img');}),T+'riepilogo: tutti e due, quello a meta\' con "2 di 3"');
 await E(()=>saveSession());await W(500);
 ok(await E(()=>S.sessioni.length===1&&S.sessioni[0].esercizi.filter(e=>e.tipo==='stretching').length===2),T+'salvato');
 await E(()=>go('storico'));await W(300);
 ok(await E(()=>/2 serie, stretching/.test(document.getElementById('pg-storico').innerText)),T+'Storico: "stretching" nella riga');
 await E(()=>openStoricoDetail(S.sessioni[0].id));await W(400);await fin();
 ok(await E(()=>{var t=document.getElementById('mo-storico-detail').innerText.replace(/\u00a0/g,' ');return /Stretching\s*10 min|Stretching\s*Fatto/.test(t)&&/Defaticamento\s*10 min · 2 di 3 esercizi · Quadricipiti 30 s per lato, <img/.test(t)&&!document.querySelector('#mo-storico-detail img');}),T+'dettaglio: quanto fatto (testi protetti)');
 await E(()=>sdModifica());await W(250);
 ok(await E(()=>!document.querySelector('#mo-storico-detail input[data-ei="1"]')),T+'Modifica: lo stretching non si tocca');
 await E(()=>closeMo());await W(300);
 const csv=(await E(()=>{var t='';var B=window.Blob;window.Blob=function(p){t=p.join('');return new B(p);};var u=URL.createObjectURL;URL.createObjectURL=()=>'blob:x';
   var c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){};try{exportCSV();}finally{window.Blob=B;URL.createObjectURL=u;HTMLAnchorElement.prototype.click=c;}return t;})).replace(/\u00a0/g,' ');
 ok(csv.includes('"Gambe","Stretching","stretching","","","Fatto","si"')&&csv.includes('"Gambe","Defaticamento","stretching","","","10 min · 2 di 3 esercizi · Quadricipiti 30 s per lato, <img')&&/esercizi · [^\n]*,"no"/.test(csv),T+'CSV: una riga per stretching');
 // Progressi: non tra gli esercizi dei grafici
 await E(()=>go('progressi'));await W(500);
 ok(await E(()=>![...document.querySelectorAll('#pg-progressi option')].some(o=>/Stretching|Defaticamento/.test(o.textContent))),T+'Progressi: non tra gli esercizi');
 // backup: voci rovinate tolte, il resto resta
 ok(await E(()=>{var d={programmi:[{id:'p',nome:'P',scheda:[]}],sessioni:[{id:'a',data:'2026-01-05',esercizi:[{tipo:'stretching',nome:'S',voci:[{nome:'Ok',fatto:true},5,null]}]}]};var r=_bkPulisci(d);return r.sessioni[0].esercizi[0].voci.length===1&&r.scartati===2;}),T+'backup: voci rovinate tolte');
 // dati vecchi o rovinati non rompono la pagina
 await E(()=>{getScheda()[0].esercizi.push({id:'z',tipo:'stretching',voci:'x'});renderScheda();startSession('g1');});await W(500);
 ok(await E(()=>!!document.querySelector('.ex-card.stretch')),T+'voci non valide: si apre lo stesso');
 await E(()=>{const c=confirmDel;confirmDel=(t,m,f)=>f();cancelSession();confirmDel=c;});await W(300);
 // Principiante: c'e' lo stesso
 await E(()=>{S.settings.livello='principiante';_livApplica();go('scheda');aggiungiEs('g1');});await W(250);
 ok(await E(()=>[...document.querySelectorAll('#choice-acts button')].some(b=>b.textContent==='Stretching')),T+'Principiante: c’e\' lo stretching');
 ok(errs.length===0,T+'nessun errore'+(errs.length?': '+errs.join(' | '):''));
 await ctx.close();}
 await b.close();console.log('\nRISULTATO: '+pass+' ok, '+fail+' falliti');process.exit(fail?1:0);
})();
