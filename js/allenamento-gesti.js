// GymBoard — Allenamento in corso: esercizi spostati col dito, pagina trascinata giu' per ridurla
// Ordine di caricamento: quello dei <script> in Palestra.html (uguale a JS_FILES in sw.js; lo controlla tests/t_struttura.js).

// ══════════════════════════════════════════
// DRAG & DROP ESERCIZI IN SESSIONE
// ══════════════════════════════════════════
var _dragState=null;
function _initSessionDrag(){
  var pg=document.getElementById('pg-session');
  if(!pg||pg._dragInit)return;
  pg._dragInit=true;

  pg.addEventListener('touchstart',function(e){
    var card=e.target.closest('[id^="sess-es-"]');
    if(!card||e.target.closest('button,input,textarea,select'))return;
    var t=e.touches[0];
    _dragState={
      card:card,dragging:false,
      startX:t.clientX,startY:t.clientY,
      currentEi:-1,ghost:null,
      holdTimer:setTimeout(function(){_startDrag(card,t.clientX,t.clientY);},400)
    };
  },{passive:true});

  pg.addEventListener('touchmove',function(e){
    if(!_dragState)return;
    var t=e.touches[0];
    if(!_dragState.dragging){
      if(Math.abs(t.clientX-_dragState.startX)>8||Math.abs(t.clientY-_dragState.startY)>8){
        clearTimeout(_dragState.holdTimer);_dragState=null;
      }
      return;
    }
    e.preventDefault();
    _moveDrag(t.clientX,t.clientY);
  },{passive:false});

  pg.addEventListener('touchend',function(){
    if(!_dragState)return;
    clearTimeout(_dragState.holdTimer);
    if(_dragState.dragging)_endDrag();
    _dragState=null;
  },{passive:true});

  pg.addEventListener('touchcancel',function(){
    if(!_dragState)return;
    clearTimeout(_dragState.holdTimer);
    _cleanDrag();_dragState=null;
  },{passive:true});
  _initSessionPull(pg);
}
// Trascinando verso il basso dall'inizio della pagina l'allenamento si riduce, come il timer a schermo intero
// (stesse soglie); sotto si vede la Home. Se la pagina non e' all'inizio, il dito la fa scorrere come sempre.
function _initSessionPull(pg){
  var p=null;
  pg.addEventListener('touchstart',function(e){
    p=null;
    if(e.touches.length!==1||pg.scrollTop>0||e.target.closest('input,textarea,select'))return;
    p={x:e.touches[0].clientX,y:e.touches[0].clientY,dy:0,on:false,pts:[]};
  },{passive:true});
  pg.addEventListener('touchmove',function(e){
    if(!p)return;
    if((_dragState&&_dragState.dragging)||e.touches.length!==1){_pullAnnulla();return;}
    var t=e.touches[0];
    if(!p.on){
      var dx=t.clientX-p.x,dy0=t.clientY-p.y;
      if(!dx&&!dy0)return;
      // si decide al primo movimento: se aspettasse qualche pixel, l'iPhone avrebbe gia' iniziato il suo
      // scorrimento (l'elastico in cima) e non lascerebbe piu' il gesto all'app
      if(!(dy0>0&&dy0>=Math.abs(dx)&&pg.scrollTop<=0)){p=null;return;}
      p.on=true;
      clearTimeout(_sessAnimT);_sessAnimT=0;   // se stava ancora salendo, il movimento si ferma e la pagina segue il dito
      document.body.classList.add('sess-pull');pg.style.transition='none';
    }
    e.preventDefault();
    // se poi il dito va chiaramente di lato (scorrimento su una serie), la pagina torna al suo posto
    var sx=Math.abs(t.clientX-p.x);
    if(sx>24&&sx>(t.clientY-p.y)*1.5){_pullAnnulla();return;}
    p.dy=Math.max(0,t.clientY-p.y);
    var now=Date.now();p.pts.push({dy:p.dy,t:now});
    while(p.pts.length>2&&now-p.pts[0].t>100)p.pts.shift();
    pg.style.transform=p.dy?'translateY('+p.dy+'px)':'';
  },{passive:false});
  var fine=function(){
    if(!p)return;
    if(!p.on){p=null;return;}
    var dy=p.dy,q=p.pts,v=q.length>1?(q[q.length-1].dy-q[0].dy)/Math.max(1,q[q.length-1].t-q[0].t):0;p=null;
    if(dy>8)_sdBlockClick=Date.now()+400;   // il dito che si alza non preme pulsanti
    if(dy>Math.min(140,window.innerHeight*.18)||(dy>40&&v>.5)){
      pg.style.transition='transform .28s cubic-bezier(.32,.72,0,1)';pg.style.transform='translateY(100%)';
      setTimeout(function(){minimizeSession();pg.style.transition='';pg.style.transform='';document.body.classList.remove('sess-pull');},280);
    } else {
      pg.style.transition='transform .3s cubic-bezier(.32,.72,0,1)';pg.style.transform='';
      setTimeout(function(){if(!p){pg.style.transition='';document.body.classList.remove('sess-pull');}},300);
    }
  };
  var _pullAnnulla=function(){
    if(p&&p.on){pg.style.transition='transform .3s cubic-bezier(.32,.72,0,1)';pg.style.transform='';setTimeout(function(){if(!p)document.body.classList.remove('sess-pull');},300);}
    p=null;
  };
  pg.addEventListener('touchend',fine,{passive:true});
  pg.addEventListener('touchcancel',_pullAnnulla,{passive:true});
}
function _startDrag(card,x,y){
  if(!_dragState)return;
  _dragState.dragging=true;
  _dragState.originalEi=parseInt(card.id.replace('sess-es-',''));
  _dragState.currentEi=_dragState.originalEi;
  if(navigator.vibrate)navigator.vibrate(40);
  // Opacità card originale
  card.style.opacity='0.35';
  card.style.transform='scale(0.97)';
  card.style.transition='none';
  // Ghost
  var rect=card.getBoundingClientRect();
  var ghost=card.cloneNode(true);
  ghost.id='drag-ghost';
  ghost.style.cssText='position:fixed;z-index:9999;width:'+rect.width+'px;top:'+(y-rect.height/2)+'px;left:'+rect.left+'px;opacity:.92;transform:scale(1.04) rotate(1deg);border-radius:16px;pointer-events:none;box-shadow:0 24px 64px rgba(0,0,0,.85);transition:none;';
  document.body.appendChild(ghost);
  _dragState.ghost=ghost;
  _dragState.offsetY=y-rect.top;
  _dragState.lastY=y;
  _dragTick();
}
// Vicino ai bordi la pagina scorre da sola (v65), come nella Scheda e nella Home: un esercizio si porta anche dove adesso
// non si vede. Solo dopo che il dito si e' mosso: tenendo premuta una scheda vicino al bordo la pagina resta ferma.
function _dragTick(){
  var d=_dragState,pg=document.getElementById('pg-session');if(!d||!d.dragging||!pg)return;
  if(d.mosso){
    var y=d.lastY,testa=pg.querySelector('.s-top'),su=(testa?testa.getBoundingClientRect().bottom:0)+50,giu=window.innerHeight-90,dy=0;
    if(y<su)dy=-Math.ceil((su-y)/8);else if(y>giu)dy=Math.ceil((y-giu)/8);
    if(dy){var prima=pg.scrollTop;pg.scrollTop+=dy;if(pg.scrollTop!==prima)_dragSotto(y);}
  }
  requestAnimationFrame(_dragTick);
}
function _moveDrag(x,y){
  if(!_dragState||!_dragState.ghost)return;
  _dragState.ghost.style.top=(y-_dragState.offsetY)+'px';
  _dragState.lastY=y;
  if(Math.abs(y-_dragState.startY)>8)_dragState.mosso=true;
  _dragSotto(y);
}
function _dragSotto(y){
  // Trova card sotto il dito
  // (tornando sulla scheda di partenza la destinazione e' quella: lasciandola li' l'ordine non cambia; tra due schede
  // resta l'ultima, ancora evidenziata: si va sempre dove si vede il contorno)
  var cards=document.querySelectorAll('[id^="sess-es-"]');
  cards.forEach(function(c){
    var r=c.getBoundingClientRect();
    if(y>=r.top&&y<=r.bottom)_dragState.currentEi=parseInt(c.id.replace('sess-es-',''));
  });
  cards.forEach(function(c){
    var ei=parseInt(c.id.replace('sess-es-',''));
    c.style.borderColor='';c.style.outline=ei===_dragState.currentEi&&ei!==_dragState.originalEi?'2px solid var(--or)':'';
  });
}
function _cleanDrag(){
  if(_dragState&&_dragState.ghost&&_dragState.ghost.parentNode)
    _dragState.ghost.parentNode.removeChild(_dragState.ghost);
  if(_dragState&&_dragState.card){
    _dragState.card.style.opacity='';
    _dragState.card.style.transform='';
  }
  document.querySelectorAll('[id^="sess-es-"]').forEach(function(c){c.style.outline='';});
}
function _endDrag(){
  _cleanDrag();
  _sdBlockClick=Date.now()+700;   // il dito che si alza dopo il trascinamento non deve aprire o chiudere l'esercizio
  var fromEi=_dragState.originalEi;
  var toEi=_dragState.currentEi;
  if(toEi>=0&&toEi!==fromEi&&_sess){
    var arr=_sess.esercizi;
    _sess.riord=true;   // nel riepilogo si chiede se tenere il nuovo ordine (_ordVoce)
    var item=arr.splice(fromEi,1)[0];
    arr.splice(toEi,0,item);
    // sposta con l'esercizio anche il suo timer di recupero
    var ord=arr.map(function(_,i){return i;});ord.splice(toEi,0,ord.splice(fromEi,1)[0]);
    var nt={};ord.forEach(function(oldI,newI){if(_exTimers[oldI])nt[newI]=_exTimers[oldI];});
    _exTimers=nt;
    if(_activeExTimerKey!==null){var na=ord.indexOf(_activeExTimerKey);_activeExTimerKey=na<0?null:na;}
    if(_fsMode==='ex'&&_fsEi>=0){var nf=ord.indexOf(_fsEi);_fsEi=nf<0?-1:nf;}
    if(_tempo){var ntp=ord.indexOf(_tempo.ei);if(ntp<0)_tempoVia();else _tempo.ei=ntp;}   // esercizio a tempo del circuito in corso
    var sc=document.getElementById('pg-session');
    var sy=sc?sc.scrollTop:0;
    quickSaveSession();
    renderSessionPage();
    if(sc)sc.scrollTop=sy;
    ping('Ordine aggiornato');
  }
}
