# Account e sincronizzazione con il vero motore di Safari (WebKitGTK), 320 x 568, app installata, tastiera italiana:
# cifratura (PBKDF2, HKDF, AES-GCM) e compressione (CompressionStream) in WebKit, crea un account scrivendo nei campi,
# "secondo dispositivo" (memoria vuota): accesso dal benvenuto, dati arrivati, niente fuori schermo, nessun errore.
# Prima: tests/webkit/prepara.sh. Uso: python3 tests/webkit/t_webkit_sync.py  (non insieme a tests/esegui.sh)
import os, sys, time, shutil, subprocess, socket, threading, re, json
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select
QUI = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(QUI))
TMP = '/tmp/gb-webkit-sync'; APP = TMP + '/app'
UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1')
passati = falliti = 0
def ok(c, m):
    global passati, falliti
    if c: passati += 1; print('  ok   ' + m, flush=True)
    else: falliti += 1; print('  FAIL ' + m, flush=True)
def porta():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
shutil.rmtree(TMP, ignore_errors=True); os.makedirs(APP)
for f in ['Palestra.html', 'sw.js', 'manifest.webmanifest']: shutil.copy(os.path.join(R, f), APP)
for dd in ['css', 'js', 'icons']: shutil.copytree(os.path.join(R, dd), os.path.join(APP, dd))
shutil.copy(os.path.join(R, 'tests', 'chart.umd.min.js'), APP)
PS = porta()
h = open(APP + '/Palestra.html', encoding='utf-8').read()
h = re.sub(r'https://cdn\.jsdelivr\.net/npm/chart\.js@[^"]+/chart\.umd\.min\.js', 'chart.umd.min.js', h)
h = h.replace('<head>\n', '<head>\n<script>window.__errs=[];addEventListener("error",function(e){__errs.push(String(e.message))});document.addEventListener("securitypolicyviolation",function(e){__errs.push("CSP: "+e.violatedDirective+" "+e.blockedURI)});'
              'Object.defineProperty(navigator,"standalone",{get:function(){return true}});</script>\n', 1)
# il server degli account: quello locale
h = h.replace('<script src="js/avvio.js', '<script>PUSH_SERVER="http://127.0.0.1:%d";</script>\n<script src="js/avvio.js' % PS, 1)
h = h.replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:%d" % PS, 1)   # e la lista dei posti ammessi (CSP)
open(APP + '/Palestra.html', 'w', encoding='utf-8').write(h)
PORT = porta()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=APP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
sync = subprocess.Popen(['node', '--no-warnings', os.path.join(QUI, 'srv_sync.mjs'), str(PS)], stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
xvfb = None
if not os.environ.get('DISPLAY'):
    xvfb = subprocess.Popen(['Xvfb', ':96', '-screen', '0', '1280x1024x24'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.environ['DISPLAY'] = ':96'
time.sleep(1.5)
for x in ('~/.local/share/gbrowser.py', '~/.cache/gbrowser.py'): shutil.rmtree(os.path.expanduser(x), ignore_errors=True)
os.environ.update({'LANG': 'it_IT.UTF-8', 'LC_ALL': 'it_IT.UTF-8', 'WK_UA': UA, 'WK_W': '320', 'WK_H': '568', 'WK_DARK': '0'})
o = webdriver.WebKitGTKOptions(); o.binary_location = os.path.join(QUI, 'gbrowser.py'); o.add_argument('--automation')
d = webdriver.WebKitGTK(options=o, service=webdriver.WebKitGTKService(executable_path='/usr/bin/WebKitWebDriver', log_output=os.devnull))
def fine():
    t = threading.Thread(target=d.quit, daemon=True); t.start(); t.join(8)
    subprocess.run(['pkill', '-f', 'gbrowser.py']); srv.terminate(); sync.terminate()
    if xvfb: xvfb.terminate()
E = d.execute_script
def EA(js): return d.execute_async_script('var fatto=arguments[arguments.length-1];Promise.resolve().then(function(){return ' + js + ';}).then(function(v){fatto(v)},function(e){fatto("ERRORE "+e)});')
def W(x): time.sleep(x)
def Q(c): return d.find_element(By.CSS_SELECTOR, c)
def QA(c): return d.find_elements(By.CSS_SELECTOR, c)
def tap(el): E("arguments[0].scrollIntoView({block:'center'})", el); W(0.15); el.click()
def tocca(testo, ambito='body'):
    els = [e for e in QA(ambito + ' *') if e.is_displayed() and (e.text or '').strip() == testo]
    if not els: raise Exception('non trovato: ' + testo)
    tap(els[-1])
def scrivi(el, testo):
    tap(el)
    for ch in testo: el.send_keys(ch); W(0.04)
FUORI = '''var W=innerWidth,o=[];function cl(e){for(var p=e.parentElement;p&&p!==document.body;p=p.parentElement){var c=getComputedStyle(p);
 if(c.overflowX!=='visible'){var r=p.getBoundingClientRect();if(r.right<=W+0.5&&r.left>=-0.5)return true;}}return false;}
 document.querySelectorAll('body *').forEach(function(e){var m=e.closest('.mo');if(m&&!m.classList.contains('open'))return;
 var c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden')return;var r=e.getBoundingClientRect();
 if(r.width<1||r.height<1||r.bottom<0||r.top>innerHeight)return;if((r.right>W+0.5||r.left<-0.5)&&!cl(e))o.push(e.id||e.className||e.tagName);});
 return [document.documentElement.scrollWidth,o.slice(0,5)];'''
d.set_script_timeout(60)
try:
    d.set_window_size(320, 568)
    seme = json.dumps({'settings': {'restTimer': 90, 'nome': 'Prova'}, 'scheda': [{'id': 'g1', 'nome': 'Petto', 'colore': '#f97316', 'esercizi': [{'id': 'e1', 'nome': 'Panca piana', 'serie': 3, 'rep': '8'}]}],
                       'sessioni': [{'id': 's1', 'schedaId': 'g1', 'data': '2026-11-20', 'durata': 50, 'esercizi': [{'esercizioId': 'e1', 'nome': 'Panca piana', 'serie': [{'peso': 62.5, 'rep': '8', 'completata': True}]}]}],
                       'peso': [{'data': '2026-11-21', 'kg': 81.3}]})
    d.get('http://127.0.0.1:%d/Palestra.html' % PORT); W(0.8)
    E("localStorage.clear();localStorage.setItem('gymboard-v1',arguments[0])", seme); d.refresh(); W(1.5)
    ok(EA("_syZipOk()") is True, 'WebKit: CompressionStream e DecompressionStream disponibili')
    r = EA("_syDeriva('prova123','c2FsZXNhbGVzYWxlc2FsZQ==',600000).then(function(c){return _syCifra({v:1,S:{a:'Panca'.repeat(200)}},c.k).then(function(b){return _syDecifra(b,c.k).then(function(o){return [c.a.length,c.k.length,JSON.parse(b).z,b.length,o.S.a.length,b.indexOf('Panca')]})})})")
    ok(isinstance(r, list) and r[0] == 44 and r[1] == 44 and r[2] == 1 and r[4] == 1000 and r[5] == -1,
       'WebKit: chiavi (PBKDF2 600.000 + HKDF), busta compressa e cifrata, decifrata uguale (%s)' % r)
    t0 = time.time(); EA("_syDeriva('prova123','c2FsZXNhbGVzYWxlc2FsZQ==',600000)"); print('  info derivazione della chiave in WebKit: %.2f s' % (time.time() - t0))
    # chi ha gia' dei dati e aggiorna: schermata delle novita' (una volta), "Continua" la chiude
    ok(E("return !document.getElementById('novita').hidden&&document.body.classList.contains('bv-on')"), 'utente con dati: schermata delle novità')
    ok(E(FUORI)[1] == [], 'novità: niente fuori schermo a 320 px (%s)' % E(FUORI))
    d.save_screenshot('/home/user/Palestra/tests/out/wk-novita.png')
    tocca('Continua'); W(0.6)
    ok(E("return document.getElementById('novita').hidden&&!document.body.classList.contains('bv-on')&&localStorage.getItem('gymboard-novita')==='57'"), 'novità: "Continua" la chiude per sempre')
    E("openSettings('account')"); W(0.6)
    tocca('Crea un account', '#acc-off'); W(0.5)
    scrivi(Q('#acc-u'), 'Prova.WK'); scrivi(Q('#acc-p1'), 'password1'); scrivi(Q('#acc-p2'), 'password1')
    ok(E(FUORI)[1] == [], 'foglio Crea un account: niente fuori schermo a 320 px (%s)' % E(FUORI))
    tap(Q('#acc-ok')); W(5)
    st = E("return JSON.parse(localStorage.getItem('gymboard-sync')||'{}')")
    ok(st.get('u') == 'prova.wk' and st.get('ver') == 1, 'account creato scrivendo nei campi (%s)' % st.get('u'))
    ok(E("return (localStorage.getItem('gymboard-sync-base')||'').slice(0,2)") == 'z:', 'base compressa sul telefono')
    ok(E("return /^Oggi alle/.test(document.getElementById('acc-sinc-v').textContent)"), 'Account: "Sincronizzato: Oggi alle ..."')
    ok(E(FUORI)[1] == [], 'pagina Account: niente fuori schermo (%s)' % E(FUORI))
    d.save_screenshot('/home/user/Palestra/tests/out/wk-account.png')
    # secondo "dispositivo": memoria vuota
    E("localStorage.clear()"); d.refresh(); W(1.8)
    ok(E("return document.body.classList.contains('bv-on')"), 'dispositivo nuovo: benvenuto')
    tocca('Hai un account? Accedi'); W(0.5)
    scrivi(Q('#acc-u'), 'prova.wk'); scrivi(Q('#acc-p1'), 'password1'); tap(Q('#acc-ok')); W(6)
    ok(E("return !document.body.classList.contains('bv-on')&&S.sessioni.length===1&&S.peso.length===1&&getScheda().length===1&&S.settings.nome==='Prova'"),
       'accesso dal benvenuto: benvenuto chiuso, scheda, allenamento, pesata e nome arrivati')
    ok(E("return S.sessioni[0].esercizi[0].serie[0].peso") == 62.5, 'il peso 62,5 resta 62,5')
    # terzo dispositivo con dati suoi: accesso = foglio "Unisci i dati"
    seme3 = json.dumps({'settings': {'restTimer': 60, 'nome': 'Altro'}, 'scheda': [{'id': 'g7', 'nome': 'Gambe', 'colore': '#10b981', 'esercizi': [{'id': 'e7', 'nome': 'Squat', 'serie': 3, 'rep': '5'}]}],
                        'sessioni': [{'id': 's7', 'schedaId': 'g7', 'data': '2026-11-25', 'durata': 50, 'esercizi': [{'esercizioId': 'e7', 'nome': 'Squat', 'serie': [{'peso': 100, 'rep': '5', 'completata': True}]}]}]})
    E("localStorage.clear();localStorage.setItem('gymboard-v1',arguments[0]);localStorage.setItem('gymboard-novita','57')", seme3); d.refresh(); W(1.8)
    E("openSettings('account')"); W(0.6)
    tocca('Accedi', '#acc-off'); W(0.5)
    scrivi(Q('#acc-u'), 'prova.wk'); scrivi(Q('#acc-p1'), 'password1'); tap(Q('#acc-ok')); W(6)
    ok(E("return document.getElementById('mo-unisci').classList.contains('open')"), 'dispositivo con dati suoi: foglio "Unisci i dati"')
    ok(E(FUORI)[1] == [], 'Unisci i dati: niente fuori schermo a 320 px (%s)' % E(FUORI))
    d.save_screenshot('/home/user/Palestra/tests/out/wk-unisci.png')
    Select(Q('#un-sess')).select_by_value('account'); E("_unAggiorna()"); W(0.3)
    ok(E("return /Da togliere da questo dispositivo: 1 allenamento/.test(document.getElementById('un-tolti').textContent)"), 'menu "Solo dell’account": dice cosa si toglie')
    Select(Q('#un-sess')).select_by_value('entrambi'); E("_unAggiorna()"); W(0.3)
    tap(Q('#un-ok')); W(6)
    ok(E("return _syAttivo()&&S.sessioni.length===2&&S.programmi.length===2&&S.settings.nome==='Prova'"), 'unito: allenamenti e programmi di tutti e due, impostazioni dell’account')
    ok(E("return window.__errs") == [], 'nessun errore JavaScript (%s)' % E("return window.__errs"))
finally:
    print('RISULTATO: %d superati, %d falliti' % (passati, falliti), flush=True)
    fine()
