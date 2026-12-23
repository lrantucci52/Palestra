# Base comune delle prove con il vero motore di Safari (WebKitGTK): copia dell'app servita in http, finestra senza barre,
# e quello che WebKitGTK sul computer non ha ma l'iPhone si' (tutto finto, solo nella copia delle prove):
#  - il DITO: WebKitGTK qui non ha uno schermo tattile (niente touchstart; i tocchi di WebDriver sono del mouse).
#    dito(...) manda touchstart/touchmove/touchend come Safari su iPhone e, come iOS: decide al PRIMO touchmove (se la
#    pagina non lo ferma, il dito fa scorrere la pagina e i touchmove dopo non si possono piu' fermare); un tocco
#    senza movimento diventa poi un clic vero del browser (mousedown/mouseup/click nello stesso punto);
#  - matchMedia come l'iPhone: (hover: none), (pointer: coarse), (display-mode: standalone) con l'app installata;
#  - la TASTIERA: con un campo di testo attivo la parte visibile (visualViewport) si accorcia dell'altezza della tastiera
#    e, se il campo resterebbe sotto, si sposta in giu' (offsetTop) come fa Safari; si chiude quando il campo si lascia;
#  - la TACCA e la BARRA DELLA HOME: env(safe-area-inset-*) diventa quello dell'iPhone scelto (l'app installata disegna
#    sotto la barra di stato, black-translucent);
#  - schermi: iPhone SE 1a gen. (320 x 568, x2) e iPhone 15 (393 x 852, x3), chiaro e scuro, lingua italiana.
# Uso: import wk; t = wk.Prova('nome', telefono='15', scuro=False); ... t.fine()
import os, sys, time, shutil, subprocess, socket, threading, re, json
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.common.actions.action_builder import ActionBuilder
from selenium.webdriver.common.actions.pointer_input import PointerInput
from selenium.webdriver.common.actions import interaction

QUI = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(QUI))
UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
      'Version/18.5 Mobile/15E148 Safari/604.1')
# telefoni: larghezza, altezza, scala, barra di stato (safe-area-inset-top dell'app installata), barra della Home
# (safe-area-inset-bottom), altezza della tastiera italiana con la barra dei suggerimenti
TELEFONI = {
    'SE': dict(w=320, h=568, scala=2, su=20, giu=0, tastiera=253),
    '15': dict(w=393, h=852, scala=3, su=59, giu=34, tastiera=336),
}

def porta():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

# ── codice iniettato nella copia dell'app (prima di tutto il resto) ──
SHIM = r'''<script>
window.__errs=[];addEventListener("error",function(e){__errs.push(String(e.message))});
document.addEventListener("securitypolicyviolation",function(e){__errs.push("CSP: "+e.violatedDirective+" "+e.blockedURI)});
addEventListener("unhandledrejection",function(e){__errs.push("promessa: "+String(e.reason&&e.reason.message||e.reason))});
(function(){
var CFG=__CFG__;
if(CFG.installata)Object.defineProperty(navigator,"standalone",{get:function(){return true}});
// iPhone: schermo tattile
window.ontouchstart=null;
try{Object.defineProperty(navigator,"maxTouchPoints",{get:function(){return 5}});}catch(e){}
var mm=window.matchMedia.bind(window),FISSI={"hover:hover":false,"hover:none":true,"pointer:coarse":true,"pointer:fine":false,
  "any-hover:hover":false,"any-pointer:coarse":true,"display-mode:standalone":!!CFG.installata,"display-mode:browser":!CFG.installata};
window.matchMedia=function(q){var k=String(q).replace(/[()\s]/g,"");
  if(Object.prototype.hasOwnProperty.call(FISSI,k)){var no=function(){};return {matches:FISSI[k],media:String(q),onchange:null,addListener:no,removeListener:no,addEventListener:no,removeEventListener:no,dispatchEvent:function(){return false}};}
  return mm(q);};
// ── il dito ──
function T(id,t,x,y){return {identifier:id,target:t,clientX:x,clientY:y,pageX:x+scrollX,pageY:y+scrollY,screenX:x,screenY:y,radiusX:11,radiusY:11,force:1,rotationAngle:0};}
function ev(tipo,t,tocchi,cambiati,annullabile){
  var e=new Event(tipo,{bubbles:true,cancelable:annullabile,composed:true});
  Object.defineProperty(e,"touches",{value:tocchi});Object.defineProperty(e,"targetTouches",{value:tocchi});
  Object.defineProperty(e,"changedTouches",{value:cambiati});
  ["altKey","ctrlKey","metaKey","shiftKey"].forEach(function(k){Object.defineProperty(e,k,{value:false});});
  t.dispatchEvent(e);return e;}
// come iOS: il dito scorre la prima parte che puo' scorrere in quella direzione; una parte gia' in fondo (o in cima) passa
// il gesto a quella sotto, fino alla pagina, salvo con overscroll-behavior contain/none (allora fa solo l'elastico)
function scorrevole(el,dx,dy){
  for(var p=el;p&&p.nodeType===1;p=p.parentElement){var c=getComputedStyle(p);
    if(dy&&/(auto|scroll)/.test(c.overflowY)&&p.scrollHeight>p.clientHeight+1&&
      (/contain|none/.test(c.overscrollBehaviorY)||(dy<0?p.scrollTop+p.clientHeight<p.scrollHeight-1:p.scrollTop>0)))return p;
    if(dx&&/(auto|scroll)/.test(c.overflowX)&&p.scrollWidth>p.clientWidth+1&&
      (/contain|none/.test(c.overscrollBehaviorX)||(dx<0?p.scrollLeft+p.clientWidth<p.scrollWidth-1:p.scrollLeft>0)))return p;}
  return document.scrollingElement;}
// pts = [[x,y,ms prima di questo punto],...]; il primo e' il tocco. Risponde (fatto) quando il dito si e' alzato.
window.__dito=function(pts,fatto){
  var x0=pts[0][0],y0=pts[0][1],t=document.elementFromPoint(x0,y0);
  if(!t)return fatto({err:"nessun elemento in "+x0+","+y0});
  var r={su:(t.id?"#"+t.id:t.tagName.toLowerCase()+(t.className&&t.className.baseVal===undefined?"."+String(t.className).split(" ")[0]:"")),
    fermatoInizio:false,primoMove:null,scorso:false,mosso:false,fine:false,clic:false};
  var s=ev("touchstart",t,[T(1,t,x0,y0)],[T(1,t,x0,y0)],true);r.fermatoInizio=s.defaultPrevented;
  var i=1,lx=x0,ly=y0,sc=null,ann=true;
  var passo=function(){
    if(i>=pts.length)return setTimeout(alza,pts.length>1?8:90);
    var p=pts[i++];
    setTimeout(function(){
      var x=p[0],y=p[1];if(Math.abs(x-x0)>10||Math.abs(y-y0)>10)r.mosso=true;
      if(!document.contains(t)){ /* elemento tolto dalla pagina: iOS continua a mandargli i tocchi */ }
      var e=ev("touchmove",t,[T(1,t,x,y)],[T(1,t,x,y)],ann);
      if(r.primoMove===null)r.primoMove=e.defaultPrevented;
      // come iOS: se il primo movimento non e' fermato, scorre la pagina e dopo non si puo' piu' fermare
      if(ann&&!e.defaultPrevented&&(x!==lx||y!==ly)){ann=false;sc=scorrevole(t,x-lx,y-ly);r.scorso=true;}
      if(sc){sc.scrollTop-=(y-ly);sc.scrollLeft-=(x-lx);}
      lx=x;ly=y;passo();},p[2]==null?16:p[2]);};
  var alza=function(){
    var e=ev("touchend",t,[],[T(1,t,lx,ly)],!r.scorso);r.fine=e.defaultPrevented;
    r.clic=!r.mosso&&!r.scorso&&!e.defaultPrevented;r.x=lx;r.y=ly;fatto(r);};
  passo();
};
// ── la tastiera ──
if(CFG.tastiera){
  var st={h:null,top:0},asc={resize:[],scroll:[]};
  var vv={get width(){return innerWidth},get height(){return st.h==null?innerHeight:st.h},get offsetTop(){return st.top},
    offsetLeft:0,get pageTop(){return scrollY+st.top},pageLeft:0,scale:1,onresize:null,onscroll:null,
    addEventListener:function(t,f){(asc[t]=asc[t]||[]).push(f)},removeEventListener:function(t,f){var a=asc[t]||[],i=a.indexOf(f);if(i>=0)a.splice(i,1)}};
  Object.defineProperty(window,"visualViewport",{value:vv,configurable:true});
  var avvisa=function(){["resize","scroll"].forEach(function(t){(asc[t]||[]).slice().forEach(function(f){try{f({type:t,target:vv})}catch(e){__errs.push("vv: "+e.message)}})})};
  var scrive=function(el){if(!el||el.disabled||el.readOnly)return false;var n=el.tagName;
    if(n==="TEXTAREA")return true;if(el.isContentEditable)return true;
    return n==="INPUT"&&/^(text|search|email|tel|url|password|number|)$/.test(el.type||"");};
  window.__tastiera={aperta:false,alta:CFG.tastiera};
  var apri=function(el){
    var h=innerHeight-CFG.tastiera,b=el.getBoundingClientRect(),top=0;
    // Safari sposta la parte visibile quanto basta a mostrare il campo (fino all'altezza della tastiera)
    if(b.bottom+12>h)top=Math.min(CFG.tastiera,Math.max(0,b.bottom+12-h));
    st.h=h;st.top=top;__tastiera.aperta=true;avvisa();};
  var chiudi=function(){if(!__tastiera.aperta)return;st.h=null;st.top=0;__tastiera.aperta=false;avvisa();};
  document.addEventListener("focusin",function(e){if(scrive(e.target))setTimeout(function(){if(document.activeElement===e.target)apri(e.target);},60);},true);
  document.addEventListener("focusout",function(){setTimeout(function(){if(!scrive(document.activeElement))chiudi();},40);},true);
}
})();
</script>
'''

# Con la tastiera aperta: campo attivo e testata in vista tra barra di stato e tastiera, nessun transform sopra il campo, foglio
# attaccato alla tastiera. '' = tutto a posto. Uso: E(wk.VIS, altezza della barra di stato)
VIS = r'''var a=document.activeElement,vv=visualViewport,SU=arguments[0];if(!a||!__tastiera.aperta)return 'tastiera chiusa';
  var r=a.getBoundingClientRect(),top=vv.offsetTop,bot=top+vv.height,o=[];
  if(r.top<top+SU-1||r.bottom>bot+1)o.push('campo fuori ('+Math.round(r.top)+'-'+Math.round(r.bottom)+', visibile '+Math.round(top+SU)+'-'+Math.round(bot)+')');
  var c=a.closest('.mo.open .mb2')||a.closest('#pg-session')||a.closest('.tp.open .tp-sh'),hd=c&&c.querySelector('.sh-h,.s-top');
  if(hd){var hb=hd.querySelector('button')||hd,q=hb.getBoundingClientRect();if(q.top<top+SU-1||q.bottom>bot)o.push('testata fuori ('+Math.round(q.top)+')');}
  // il campo non sta sotto la testata ne' sotto il pulsante fisso in fondo al foglio, e sotto quel pulsante non si vede scorrere nulla
  if(hd&&a!==hd&&!hd.contains(a)&&r.top<hd.getBoundingClientRect().bottom-1)o.push('campo sotto la testata');
  var pf=c&&c.querySelector('.es-altro:not([hidden])');
  if(pf){var pr=pf.getBoundingClientRect();if(r.bottom>pr.top+1)o.push('campo sotto il pulsante in fondo ('+Math.round(r.bottom)+' > '+Math.round(pr.top)+')');
    if(Math.abs(pr.bottom-c.getBoundingClientRect().bottom)>1.5)o.push('pulsante staccato dal fondo del foglio');}
  // v52: il pannello + e − saliva sopra la tastiera con un transform e l'iPhone disegnava il cursore dove il campo
  // era prima (sotto il riquadro). Un campo attivo non deve avere sopra di se' nessun transform (l'iPhone non ci
  // sposta il cursore); il foglio o pannello fisso che lo contiene sta sopra la tastiera (kb-vv) e ci arriva fino in fondo
  for(var x=a;x&&x!==document.body;x=x.parentElement){var tr=getComputedStyle(x).transform;
    if(tr&&tr!=='none'&&tr!=='matrix(1, 0, 0, 1, 0, 0)'){o.push('campo spostato con transform ('+(x.id||x.className)+': '+tr+')');break;}}
  var f=a.closest('.mo.open,.tp.open');
  if(f){if(!f.classList.contains('kb-vv'))o.push('foglio non messo sopra la tastiera');
    var sh=f.querySelector('.tp-sh,.mb2'),sb=sh&&sh.getBoundingClientRect().bottom;if(sh&&Math.abs(sb-bot)>2)o.push('foglio staccato dalla tastiera ('+Math.round(sb)+' invece di '+Math.round(bot)+')');}
  return o.join('; ');'''

class Prova:
    def __init__(self, nome, telefono='SE', scuro=False, installata=True, tastiera=True, dati=None, profilo=None, html_extra=None):
        self.nome = nome; self.tel = TELEFONI[telefono]; self.telefono = telefono; self.scuro = scuro
        self.passati = 0; self.falliti = 0
        self.tmp = '/tmp/gb-wk-' + nome; self.app = self.tmp + '/app'
        shutil.rmtree(self.tmp, ignore_errors=True); os.makedirs(self.app)
        for f in ['Palestra.html', 'sw.js', 'manifest.webmanifest', 'index.html']:
            if os.path.exists(os.path.join(R, f)): shutil.copy(os.path.join(R, f), self.app)
        for dd in ['css', 'js', 'icons']: shutil.copytree(os.path.join(R, dd), os.path.join(self.app, dd))
        h = open(self.app + '/Palestra.html', encoding='utf-8').read()
        cfg = {'installata': installata, 'tastiera': self.tel['tastiera'] if tastiera else 0}
        ini = SHIM.replace('__CFG__', json.dumps(cfg))
        if dati is not None:   # dati gia' salvati alla prima apertura (come un telefono che usa l'app da tempo)
            ini += '<script>if(!localStorage.getItem("gymboard-v1")){localStorage.setItem("gymboard-v1",%s);localStorage.setItem("gymboard-novita","99");}</script>\n' % json.dumps(json.dumps(dati))
        if html_extra: ini += html_extra
        h = h.replace('<head>\n', '<head>\n' + ini, 1)
        open(self.app + '/Palestra.html', 'w', encoding='utf-8').write(h)
        # tacca e barra della Home
        css = self.app + '/css/01-tema.css'; c = open(css, encoding='utf-8').read()
        c = c.replace('env(safe-area-inset-bottom,0px)', '%dpx' % self.tel['giu']).replace('env(safe-area-inset-top,0px)', '%dpx' % self.tel['su'])
        open(css, 'w', encoding='utf-8').write(c)
        self.porta = porta()
        self.srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(self.porta), '--bind', '127.0.0.1'], cwd=self.app,
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.xvfb = None
        if not os.environ.get('DISPLAY'):
            n = ':%d' % (90 + (abs(hash(nome)) % 9))
            subprocess.run(['pkill', '-f', 'Xvfb ' + n]); time.sleep(0.3)
            self.xvfb = subprocess.Popen(['Xvfb', n, '-screen', '0', '1400x2700x24'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            os.environ['DISPLAY'] = n
        time.sleep(1)
        self.profilo = profilo or (self.tmp + '/profilo')
        self.d = None; self.avvia()

    # avvia (o riavvia: app chiusa e riaperta, stessa memoria) il browser
    def avvia(self, pulisci=True):
        os.environ.update({'LANG': 'it_IT.UTF-8', 'LC_ALL': 'it_IT.UTF-8', 'LANGUAGE': 'it', 'WK_UA': UA,
                           'WK_W': str(self.tel['w']), 'WK_H': str(self.tel['h']), 'WK_DARK': '1' if self.scuro else '0',
                           'GDK_SCALE': str(self.tel['scala']), 'XDG_DATA_HOME': self.profilo + '/data', 'XDG_CACHE_HOME': self.profilo + '/cache'})
        if pulisci: shutil.rmtree(self.profilo, ignore_errors=True)
        os.makedirs(self.profilo, exist_ok=True)
        o = webdriver.WebKitGTKOptions(); o.binary_location = os.path.join(QUI, 'gbrowser.py'); o.add_argument('--automation')
        self.d = webdriver.WebKitGTK(options=o, service=webdriver.WebKitGTKService(executable_path='/usr/bin/WebKitWebDriver', log_output=os.devnull))
        self.d.set_window_size(self.tel['w'], self.tel['h'])

    def chiudi_browser(self):
        if not self.d: return
        t = threading.Thread(target=self.d.quit, daemon=True); t.start(); t.join(8)
        subprocess.run(['pkill', '-f', 'gbrowser.py']); self.d = None; time.sleep(0.5)

    def apri(self, q='?pwa'):
        self.d.get('http://127.0.0.1:%d/Palestra.html%s' % (self.porta, q)); time.sleep(1.5)

    def fine(self):
        self.chiudi_browser(); self.srv.terminate()
        if self.xvfb: self.xvfb.terminate(); os.environ.pop('DISPLAY', None)
        print('RISULTATO: %d ok, %d falliti' % (self.passati, self.falliti), flush=True)
        return 1 if self.falliti else 0

    def ok(self, c, m):
        if c: self.passati += 1; print('  ok   ' + m, flush=True)
        else: self.falliti += 1; print('  FAIL ' + m, flush=True)

    # ── comandi ──
    def E(self, js, *a): return self.d.execute_script(js, *a)
    def EA(self, js, *a):
        return self.d.execute_async_script('var fatto=arguments[arguments.length-1];' + js, *a)
    def Q(self, c): return self.d.find_element(By.CSS_SELECTOR, c)
    def QA(self, c): return self.d.find_elements(By.CSS_SELECTOR, c)
    def W(self, x): time.sleep(x)

    # il dito: punti [(x,y,ms)], coordinate dello schermo (CSS px). Risponde come __dito; un tocco fermo diventa un clic vero.
    def gesto(self, pts):
        r = self.EA('__dito(arguments[0],fatto);', [list(p) + ([16] if len(p) == 2 else []) for p in pts])
        if r and r.get('clic'):
            a = ActionBuilder(self.d); a.pointer_action.move_to_location(int(r['x']), int(r['y'])).pointer_down().pointer_up(); a.perform()
        return r
    def centro(self, el, blocco='center'):
        self.E("arguments[0].scrollIntoView({block:arguments[1],inline:'nearest'})", el, blocco); time.sleep(0.25)
        b = self.E("var r=arguments[0].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]", el)
        return b
    def tocca(self, el, pausa=0.3, blocco='center'):
        # blocco='end': prima si porta l'elemento in fondo alla parte che scorre (un campo in basso nello schermo)
        if isinstance(el, str): el = self.Q(el)
        x, y = self.centro(el, blocco)
        r = self.gesto([(x, y)]); time.sleep(pausa); return r
    def tocca_testo(self, testo, ambito='body', pausa=0.3):
        els = [e for e in self.QA(ambito + ' *') if e.is_displayed() and (e.text or '').strip() == testo]
        if not els: raise Exception('non trovato: ' + testo)
        return self.tocca(els[-1], pausa)
    def trascina(self, x, y, dx, dy, passi=12, ms=16, tieni=0):
        pts = [(x, y, 0)]
        if tieni: pts.append((x, y, tieni))
        pts += [(x + dx * i / passi, y + dy * i / passi, ms) for i in range(1, passi + 1)]
        r = self.gesto(pts); time.sleep(0.6); return r
    def scrivi(self, el, testo, pausa=0.08):
        for ch in testo: el.send_keys(ch); time.sleep(pausa)
    def svuota(self, el):
        el.send_keys(Keys.CONTROL, 'a'); el.send_keys(Keys.BACKSPACE)
    def chiudi_tastiera(self):
        # come "Fine" sopra la tastiera dell'iPhone: il campo si lascia
        self.E("var a=document.activeElement;if(a&&a.blur)a.blur()"); time.sleep(0.5)

    # ── controlli ──
    FUORI = '''var W=innerWidth,o=[];function cl(e){for(var p=e.parentElement;p&&p!==document.body;p=p.parentElement){var c=getComputedStyle(p);
     if(c.overflowX!=='visible'){var r=p.getBoundingClientRect();if(r.right<=W+0.5&&r.left>=-0.5)return true;}}return false;}
     document.querySelectorAll('body *').forEach(function(e){var m=e.closest('.mo');if(m&&!m.classList.contains('open'))return;
     var c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden')return;var r=e.getBoundingClientRect();
     if(r.width<1||r.height<1||r.bottom<0||r.top>innerHeight)return;if((r.right>W+0.5||r.left<-0.5)&&!cl(e))o.push(e.id||e.className||e.tagName);});
     return [document.documentElement.scrollWidth,o.slice(0,5)];'''
    def fuori(self, dove):
        f = self.E(self.FUORI); self.ok(f[0] == self.tel['w'] and not f[1], '%s: niente fuori schermo %s' % (dove, f[1]))

    # ogni comando toccabile della schermata (foglio in cima, o la pagina) si puo' portare in vista e toccare: non resta
    # sotto la barra di stato, la barra della Home, la barra in basso o altro; lo schermo viene rimesso com'era
    RAGGIUNGI = r'''var SU=arguments[0],GIU=arguments[1],H=innerHeight,W=innerWidth,out=[],n=0;
     var cima=document.querySelector('.tp.open')||document.querySelector('.mo.mo-su.open')||[].slice.call(document.querySelectorAll('.mo.open')).pop()||null;
     var radice=cima||document.getElementById('recovery-banner')||document.querySelector('#pg-session.on')||document.body;
     var fuoriGioco=function(e){return !!e.closest('.mo:not(.open),.tp:not(.open),.pg:not(.on),#pg-session:not(.on),#__tel')||(radice===document.body&&!!e.closest('#pg-session'));};
     var sc=[];for(var p=radice;p;p=p.parentElement)sc.push(p);
     var salva=[].slice.call(radice.querySelectorAll('*')).concat([document.scrollingElement]).filter(function(x){return x.scrollTop||x.scrollLeft}).map(function(x){return [x,x.scrollTop,x.scrollLeft]});
     var vis=function(e){for(var q=e;q&&q!==document.documentElement;q=q.parentElement){var c=getComputedStyle(q);if(c.display==='none'||c.visibility==='hidden'||+c.opacity===0)return false;}var r=e.getBoundingClientRect();return r.width>=1&&r.height>=1;};
     radice.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=switch],[role=tab],[data-a]').forEach(function(e){
       if(e.disabled||fuoriGioco(e)||!vis(e))return;if(e.closest('[aria-hidden=true]')&&!e.closest('.sw'))return;
       var bersaglio=e;if(e.matches('.sw input'))bersaglio=e.closest('.sw');
       n++;bersaglio.scrollIntoView({block:'center',inline:'nearest'});
       var r=bersaglio.getBoundingClientRect(),x=Math.min(W-1,Math.max(0,r.left+r.width/2)),y=Math.min(H-1,Math.max(0,r.top+r.height/2));
       var vv=window.visualViewport,top=vv?vv.offsetTop:0,alt=vv?vv.height:H;
       var lim=Math.max(SU,top),fin=Math.min(H-GIU,top+alt);
       var at=document.elementFromPoint(x,y),buono=at&&(at===bersaglio||bersaglio.contains(at)||at.contains(bersaglio)||(e.labels&&[].some.call(e.labels,function(l){return l.contains(at)})));
       if(!buono||y<lim||y>fin){var nome=(e.id?'#'+e.id:'')||e.getAttribute('aria-label')||(e.textContent||'').trim().slice(0,24)||e.className;
         out.push(nome+(buono?' (y '+Math.round(y)+')':' coperto da '+(at?(at.id||String(at.className).split(' ')[0]||at.tagName):'nulla')));}
     });
     salva.forEach(function(s){s[0].scrollTop=s[1];s[0].scrollLeft=s[2];});
     radice.querySelectorAll('*').forEach(function(x){if(x.scrollTop&&!salva.some(function(s){return s[0]===x}))x.scrollTop=0;});
     return [n,out.slice(0,8)];'''
    def raggiungibili(self, dove):
        r = self.E(self.RAGGIUNGI, self.tel['su'], self.tel['giu'])
        self.ok(r[0] > 0 and not r[1], '%s: tutti i %d comandi si possono toccare (non coperti, non sotto le barre del telefono) %s' % (dove, r[0], r[1]))
        return r

    # dietro la tastiera, sotto un foglio, continua il colore del foglio e non si vede la pagina sotto (v66: iOS 26 ha la barra
    # sopra i tasti trasparente e gli angoli tondi). Si guardano i punti dello schermo senza la tastiera disegnata
    def dietro(self, dove):
        import io
        from PIL import Image
        r = self.E("""var vv=visualViewport,s=document.querySelector('.tp.open .tp-sh')||[].slice.call(document.querySelectorAll('.mo.open .mb2')).pop()||document.querySelector('#pg-session.on');
          return [vv.offsetTop+vv.height,innerHeight,innerWidth,getComputedStyle(s).backgroundColor,__tastiera.aperta];""")
        im = Image.open(io.BytesIO(self.d.get_screenshot_as_png())).convert('RGB'); k = im.width / r[2]
        col = tuple(int(float(x)) for x in re.findall(r'[\d.]+', r[3])[:3]); male = []
        for y in (r[0] + 2, r[0] + 12, r[0] + 40, (r[0] + r[1]) / 2, r[1] - 3):
            if not r[0] < y < r[1]: continue   # la parte visibile arriva in fondo allo schermo: dietro non c'e' nulla
            for x in (3, r[2] * .25, r[2] / 2, r[2] - 4):
                c = im.getpixel((min(im.width - 1, int(x * k)), min(im.height - 1, int(y * k))))
                if max(abs(a - b) for a, b in zip(c, col)) > 3: male.append((int(x), int(y), c))
        self.ok(r[4] and not male, '%s: dietro la tastiera continua il colore del foglio %s' % (dove, male[:3]))

    def errori(self, dove='fine'):
        e = self.E('return window.__errs'); self.ok(not e, '%s: nessun errore JavaScript %s' % (dove, e))

    # foto: come sull'iPhone, con la barra di stato e la barra della Home disegnate sopra (e la tastiera, se aperta)
    def foto(self, file):
        self.E(r'''var t=arguments[0],su=t.su,giu=t.giu,sc=getComputedStyle(document.documentElement).colorScheme;
          var g=document.getElementById('__tel');if(g)g.remove();g=document.createElement('div');g.id='__tel';
          g.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483647';
          var scuro=document.documentElement.getAttribute('data-theme')!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches||document.documentElement.getAttribute('data-theme')==='dark';
          var col=scuro?'#fff':'#000';
          var h='<div style="position:absolute;left:0;right:0;top:0;height:'+su+'px;display:flex;align-items:center;justify-content:space-between;padding:0 '+(su>30?'34px':'8px')+';font:600 '+(su>30?17:12)+'px -apple-system,Inter,sans-serif;color:'+col+'"><span>9:41</span><span>'+(su>30?'<span style="display:inline-block;width:125px;height:37px;border-radius:20px;background:#000;position:absolute;left:50%;top:11px;transform:translateX(-50%)"></span>':'')+'</span><span>100%</span></div>';
          if(giu)h+='<div style="position:absolute;left:50%;bottom:8px;width:134px;height:5px;border-radius:3px;background:'+col+';transform:translateX(-50%)"></div>';
          var vv=window.visualViewport;if(window.__tastiera&&__tastiera.aperta){h+='<div style="position:absolute;left:0;right:0;top:'+(vv.offsetTop+vv.height)+'px;height:'+__tastiera.alta+'px;background:'+(scuro?'#2b2b2d':'#d1d3d9')+';opacity:.96;display:flex;align-items:center;justify-content:center;font:15px Inter,sans-serif;color:#888">tastiera</div>';
            if(vv.offsetTop>0)h+='<div style="position:absolute;left:0;right:0;top:0;height:'+vv.offsetTop+'px;background:repeating-linear-gradient(45deg,rgba(255,0,0,.25) 0 6px,transparent 6px 12px)"></div>';}
          g.innerHTML=h;document.body.appendChild(g);''', self.tel)
        time.sleep(0.15); self.d.save_screenshot(file)
        # tolti i disegni si aspetta che lo schermo si aggiorni: una foto subito dopo (dietro()) li vedeva ancora
        self.EA("var g=document.getElementById('__tel');if(g)g.remove();requestAnimationFrame(function(){requestAnimationFrame(function(){setTimeout(fatto,30)})})")
