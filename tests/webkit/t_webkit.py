# GymBoard con il vero motore di Safari (WebKitGTK), a 320 x 568 px, come app installata: benvenuto, scheda creata
# da zero con i tocchi, serie scritte cifra per cifra (anche "62,5" con la virgola, tastiera italiana), "Segna la serie
# da sola" (si segna solo a tastiera chiusa; una serie tolta a mano non torna da sola), kg cancellato, corpo libero,
# allenamento salvato, niente fuori schermo, nessun errore JavaScript.
# Prima: tests/webkit/prepara.sh (una volta per sessione). Uso: python3 tests/webkit/t_webkit.py
# Non lanciarlo insieme a tests/esegui.sh (i tempi saltano).
import os, sys, time, shutil, subprocess, socket, threading, re
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys

QUI = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(QUI))
TMP = '/tmp/gb-webkit'; APP = TMP + '/app'
UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
      'Version/18.5 Mobile/15E148 Safari/604.1')
passati = falliti = 0
def ok(c, m):
    global passati, falliti
    if c: passati += 1; print('  ok   ' + m, flush=True)
    else: falliti += 1; print('  FAIL ' + m, flush=True)

# copia dell'app servita in http (come GitHub Pages): Chart.js locale, errori raccolti, "app installata" con ?pwa
shutil.rmtree(TMP, ignore_errors=True); os.makedirs(APP)
for f in ['Palestra.html', 'sw.js', 'manifest.webmanifest']: shutil.copy(os.path.join(R, f), APP)
for dd in ['css', 'js', 'icons']: shutil.copytree(os.path.join(R, dd), os.path.join(APP, dd))
h = open(APP + '/Palestra.html', encoding='utf-8').read()
h = h.replace('<head>\n', '<head>\n<script>window.__errs=[];addEventListener("error",function(e){__errs.push(String(e.message))});document.addEventListener("securitypolicyviolation",function(e){__errs.push("CSP: "+e.violatedDirective+" "+e.blockedURI)});'
              'if(location.search.indexOf("pwa")>=0)Object.defineProperty(navigator,"standalone",{get:function(){return true}});</script>\n', 1)
open(APP + '/Palestra.html', 'w', encoding='utf-8').write(h)
s = socket.socket(); s.bind(('127.0.0.1', 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=APP,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
xvfb = None
if not os.environ.get('DISPLAY'):
    xvfb = subprocess.Popen(['Xvfb', ':97', '-screen', '0', '1280x1024x24'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.environ['DISPLAY'] = ':97'
time.sleep(1)
for x in ('~/.local/share/gbrowser.py', '~/.cache/gbrowser.py'): shutil.rmtree(os.path.expanduser(x), ignore_errors=True)
os.environ.update({'LANG': 'it_IT.UTF-8', 'LC_ALL': 'it_IT.UTF-8', 'WK_UA': UA, 'WK_W': '320', 'WK_H': '568', 'WK_DARK': '0'})
o = webdriver.WebKitGTKOptions(); o.binary_location = os.path.join(QUI, 'gbrowser.py'); o.add_argument('--automation')
d = webdriver.WebKitGTK(options=o, service=webdriver.WebKitGTKService(executable_path='/usr/bin/WebKitWebDriver', log_output=os.devnull))
def fine():
    t = threading.Thread(target=d.quit, daemon=True); t.start(); t.join(8)
    subprocess.run(['pkill', '-f', 'gbrowser.py']); srv.terminate()
    if xvfb: xvfb.terminate()

E = d.execute_script
def W(x): time.sleep(x)
def Q(c): return d.find_element(By.CSS_SELECTOR, c)
def QA(c): return d.find_elements(By.CSS_SELECTOR, c)
def tap(el): E("arguments[0].scrollIntoView({block:'center'})", el); W(0.15); el.click()
def tocca(testo, ambito='body'):
    els = [e for e in QA(ambito + ' *') if e.is_displayed() and (e.text or '').strip() == testo]
    if not els: raise Exception('non trovato: ' + testo)
    tap(els[-1])
def scrivi(el, testo, pausa=0.12):
    for ch in testo: el.send_keys(ch); W(pausa)
def chiudi_tastiera(): E("var a=document.activeElement;if(a&&a.blur)a.blur()"); W(0.4)
def kg(ei, si): return Q('#set-row-%d-%d input[data-kg]' % (ei, si))
def rip(ei, si): return Q('#set-row-%d-%d input:not([data-kg])' % (ei, si))
def serie(ei, si): return E("var s=_sess.esercizi[arguments[0]].serie[arguments[1]];return [s.peso,s.rep,!!s.completata]", ei, si)
FUORI = '''var W=innerWidth,o=[];function cl(e){for(var p=e.parentElement;p&&p!==document.body;p=p.parentElement){var c=getComputedStyle(p);
 if(c.overflowX!=='visible'){var r=p.getBoundingClientRect();if(r.right<=W+0.5&&r.left>=-0.5)return true;}}return false;}
 document.querySelectorAll('body *').forEach(function(e){var m=e.closest('.mo');if(m&&!m.classList.contains('open'))return;
 var c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden')return;var r=e.getBoundingClientRect();
 if(r.width<1||r.height<1||r.bottom<0||r.top>innerHeight)return;if((r.right>W+0.5||r.left<-0.5)&&!cl(e))o.push(e.id||e.className||e.tagName);});
 return [document.documentElement.scrollWidth,o.slice(0,5)];'''

try:
    d.set_window_size(320, 568); d.get('http://127.0.0.1:%d/Palestra.html?pwa' % PORT); W(1.5)
    ok(E('return innerWidth') == 320, 'finestra larga 320 px (%s)' % E('return innerWidth'))
    ok(E("return document.body.classList.contains('bv-on')"), 'prima apertura: benvenuto')
    tocca('Continua'); W(0.6)
    ok(E("return _bvN===1&&document.getElementById('bv-avanti').disabled"), 'benvenuto: il livello va scelto (Continua bloccato)')
    tocca('Avanzato'); W(0.3); tocca('Continua'); W(0.6); tocca('Continua'); W(0.6); tocca('Si segnano da sole'); W(0.3); tocca('Continua'); W(0.6)
    tocca('3 allenamenti'); W(0.3); tocca('Continua'); W(0.6)
    ok(E("return document.querySelector('#benvenuto .bv-pg.on .bv-t').textContent==='I tuoi dati'&&!!document.getElementById('bv-acc-crea').offsetParent"), 'ultima pagina: "I tuoi dati" con "Crea un account" (facoltativo)')
    tocca('Crea la tua scheda'); W(1)
    ok(E('return S.settings.autoSpunta===true'), 'benvenuto: "Si segnano da sole" accende la spunta automatica')
    # scheda da zero: giorno ed esercizi con i tocchi
    # (v67) il giorno resta aperto: nome, poi gli esercizi uno dopo l'altro, alla fine Salva del giorno
    n = Q('#g-nome'); tap(n); scrivi(n, 'Petto', 0.03); chiudi_tastiera()
    def esercizio(nome, nserie, nrip, corpo=False):
        W(1.2); tocca('Aggiungi esercizio', '#mo-giorno'); W(0.8)
        n = Q('#es-nome'); tap(n); scrivi(n, nome, 0.03); W(0.3)
        opz = [e for e in QA('#mo-esercizio [class*=esdb-opt]') if e.is_displayed()]
        if opz: opz[-1].click(); W(0.3)
        for sel, v in (('#es-serie', str(nserie)), ('#es-rep', nrip)):
            el = Q(sel); tap(el); el.send_keys(Keys.CONTROL, 'a'); el.send_keys(Keys.BACKSPACE); scrivi(el, v, 0.05)
        if corpo: E("document.getElementById('es-corpo').click()")
        [b for b in QA('#mo-esercizio button') if b.is_displayed() and b.text.strip() == 'Salva'][0].click(); W(0.9)
    esercizio('Panca piana', 3, '10'); esercizio('Trazioni', 2, '8', True)
    ok(E("return document.getElementById('mo-giorno').classList.contains('open')&&document.querySelectorAll('#gio-list .ex-row').length===2"), 'salvato un esercizio si torna al giorno: due righe')
    f = E(FUORI); ok(f[0] == 320 and not f[1], 'foglio del giorno a 320 px: niente fuori schermo %s' % f[1])
    W(0.8); [b for b in QA('#mo-giorno button') if b.is_displayed() and b.text.strip() == 'Salva'][0].click(); W(0.9)
    ok(E("return !document.querySelector('.mo.open')"), 'Salva del giorno: foglio chiuso')
    ok(E('return getScheda().length===1&&getScheda()[0].esercizi.length===2'), 'scheda creata con i tocchi: 1 giorno, 2 esercizi')
    W(1.2); Q('.day-start').click(); W(1.3)
    ok(E('return !!_sess'), 'allenamento iniziato')
    # 62,5 scritto cifra per cifra con la virgola (tastiera italiana)
    k = kg(0, 0); tap(k); W(0.3); scrivi(k, '62,5', 0.25)
    ok(E('return arguments[0].value', k) == '62,5' and serie(0, 0)[0] == 62.5, 'WebKit: "62,5" con la virgola vale 62,5 (%s)' % serie(0, 0)[0])
    r = rip(0, 0); tap(r); r.send_keys('1'); W(0.4)
    ok(not serie(0, 0)[2], 'scritto "1" di "10", tastiera aperta: non si segna')
    r.send_keys('0'); W(0.4)
    ok(not serie(0, 0)[2], 'scritto "10", tastiera aperta: non si segna')
    chiudi_tastiera()
    ok(serie(0, 0) == [62.5, '10', True], 'tastiera chiusa: segnata 62,5 x 10 (%s)' % serie(0, 0))
    ok(E('return !!_restRunning'), 'recupero partito')
    ok(Q('#set-row-0-0 input[data-kg]').get_attribute('value') in ('62.5', '62,5'), 'campo dopo la spunta: 62,5')
    # barra del recupero a 320 px (v42): in corso, toccando il tempo compaiono tempi veloci e Salta; poi finita da sola
    tap(Q('#rest-num')); W(0.5)
    ok(E("var b=document.getElementById('rest-bar');return b.classList.contains('aperta')&&!!b.querySelector('.rest-presets')&&!!b.querySelector('[data-a=rest-skip]')"),
       'recupero in corso a 320 px: toccato il tempo, compaiono tempi veloci e Salta')
    f = E(FUORI); ok(f[0] == 320 and not f[1], 'allenamento con la barra aperta, 320 px: niente fuori schermo %s' % f[1])
    E("var t=_exTimers[_activeExTimerKey];if(t)t.endTime=Date.now()+600"); W(2.6)
    ok(E("var l=document.querySelector('#rest-bar .rest-lbl.ok');return !!l&&l.scrollWidth<=l.clientWidth+0.5"), '"Recupero finito" intero a 320 px')
    f = E(FUORI); ok(f[0] == 320 and not f[1], 'barra ferma a 320 px: niente fuori schermo %s' % f[1])
    # spunta toccata con la tastiera aperta (come su iPhone, il campo resta attivo), poi tolta: non torna da sola
    k = kg(0, 1); tap(k); scrivi(k, '65'); r = rip(0, 1); tap(r); scrivi(r, '8'); W(0.3)
    E("document.querySelector('#set-row-0-1 .set-chk').click()"); W(0.5)
    ok(serie(0, 1)[2], 'spunta toccata con la tastiera aperta: segnata')
    W(1.2); tap(Q('#set-row-0-1 .set-chk')); W(0.4)
    ok(not serie(0, 1)[2], 'tolta a mano')
    k = kg(0, 2); tap(k); scrivi(k, '70'); chiudi_tastiera()
    ok(not serie(0, 1)[2] and not serie(0, 2)[2], 'scritto in un\'altra serie e chiusa la tastiera: la serie tolta resta tolta')
    # kg cancellato: resta vuoto anche quando la pagina si ridisegna
    k = kg(0, 2); tap(k); k.send_keys(Keys.END)
    for _ in range(2): k.send_keys(Keys.BACKSPACE); W(0.15)
    chiudi_tastiera(); E('renderSessionPage()'); W(0.3)
    ok(serie(0, 2)[0] == '' and E("return document.querySelector('#set-row-0-2 input[data-kg]').value") == '', 'kg cancellato: campo vuoto (niente "0")')
    # corpo libero: bastano le ripetizioni (esercizi "uno alla volta": si apre toccando il nome)
    if E("return !!_sess.esercizi[1].chiuso"): tap(Q('[data-a=toggle-es][data-ei="1"]')); W(0.6)
    r = rip(1, 0); tap(r); scrivi(r, '12'); chiudi_tastiera()
    ok(serie(1, 0)[2], 'corpo libero: bastano le ripetizioni')
    # ridotto con la freccina scende, riaperto dalla capsula sale dal basso (il movimento misurato dentro la pagina)
    MV = ("window.__mv=[];document.addEventListener('click',function(){var pg=document.getElementById('pg-session');"
          "[70,170].forEach(function(t){setTimeout(function(){__mv.push(Math.round(new DOMMatrixReadOnly(getComputedStyle(pg).transform).m42))},t)})},{once:true,capture:true})")
    E(MV); tap(Q('.s-min')); W(0.9); mv = E('return window.__mv')
    ok(len(mv) == 2 and 0 < mv[0] < mv[1] and E("return !document.getElementById('pg-session').classList.contains('on')&&!!_sess"), 'freccina: l\'allenamento scende e si riduce %s' % mv)
    E(MV); tap(Q('#sess-mini')); W(0.9); mv = E('return window.__mv')
    ok(len(mv) == 2 and mv[0] > mv[1] >= 0 and mv[0] < 568 and E("var p=document.getElementById('pg-session');return p.classList.contains('on')&&p.style.transform===''&&!document.body.classList.contains('sess-pull')"), 'capsula: l\'allenamento sale dal basso e resta a tutto schermo %s' % mv)
    # v50: pulsanti + e − (pannello con − e +) e tasto ,5, a 320 px; "62,5" scritto nel pannello
    E("S.settings.seriePiuMeno=true;S.settings.serieMezzo=true;S.settings.seriePasso=2.5;if(_sess.esercizi[0].chiuso)toggleEs(0);_aggiungiSerie(0,false);renderSessionPage()"); W(0.6)
    n = E('return _sess.esercizi[0].serie.length-1')
    tap(kg(0, n)); W(0.6)
    # v53: il pannello si apre gia' pronto a scrivere il peso (campo del pannello attivo, non quello della serie)
    ok(E("return document.getElementById('pmpick').classList.contains('open')&&document.activeElement===document.getElementById('pm-kg-in')"),
       'WebKit: tocco sul kg con + e −: si apre il pannello, pronto a scrivere il peso')
    f = E(FUORI); ok(f[0] == 320 and not f[1], 'pannello + e − a 320 px: niente fuori schermo %s' % f[1])
    scrivi(Q('#pm-kg-in'), '62,5', 0.2); tap(Q('#pm-mezzo')); W(0.3)
    ok(E('return _pm.kg') == 62, 'WebKit: "62,5" scritto nel pannello, poi ",5": 62 (%s)' % E('return _pm.kg'))
    tap(Q('#pm-kg-p')); tap(Q('#pm-mezzo')); tap(Q('#pm-rep-p')); W(0.3)
    tap(Q('#pm-ok')); W(0.8)
    v = serie(0, n)
    ok(v[0] == 64 and v[2] and not E("return document.getElementById('pmpick').classList.contains('open')"), 'WebKit: + (64,5) e ",5" (64), Fine: serie segnata %s' % v)
    # v54: "Scrivendo con la tastiera" = Modifichi il numero: il numero resta scritto, cursore in fondo, si aggiunge ",5"
    E("S.settings.serieScrivi='modifica';_aggiungiSerie(0,false);renderSessionPage()"); W(0.6)
    n = E('return _sess.esercizi[0].serie.length-1')
    E("_sess.esercizi[0].serie[arguments[0]].peso=60;renderSessionPage()", n); W(0.4)
    tap(kg(0, n)); W(0.6)
    v0 = E("var i=document.getElementById('pm-kg-in');return [i.value,i.selectionStart,i.selectionEnd,document.activeElement===i,_pmKgTxt(_pm.kg)]")
    ok(v0[3] and v0[0] != '' and v0[0] == v0[4] and v0[1] == v0[2] == len(v0[0]), 'WebKit, Modifichi il numero: il peso resta scritto, cursore in fondo %s' % v0)
    scrivi(Q('#pm-kg-in'), ',5', 0.2); tap(Q('#pm-kg-p')); W(0.3)
    v1 = E("return [_pm.kg,document.getElementById('pm-kg-in').value]")
    ok(abs(v1[0] - (float(v0[0].replace(',', '.')) + 3)) < 1e-9 and v1[1] == E('return _pmKgTxt(_pm.kg)'), 'WebKit: aggiunto ",5", poi + (2,5): numero giusto e ancora scritto nel campo %s' % v1)
    E("_pmChiudi();S.settings.serieScrivi='sostituisci'"); W(0.3)
    E("S.settings.seriePiuMeno=false;S.settings.serieMezzo=false;renderSessionPage()"); W(0.3)
    W(1); [b for b in QA('#pg-session button') if b.is_displayed() and b.text.strip() == 'Fine'][0].click(); W(1)
    tocca('Salva', '#mo-session-end'); W(1.2)
    ok(E('return S.sessioni.length===1&&!_sess&&localStorage.getItem("gymboard-active")===null'), 'allenamento salvato, bozza tolta')
    ok('record' not in (E("return document.getElementById('notif').textContent") or ''), 'primo allenamento: niente "nuovi record"')
    for p in ['Home', 'Scheda', 'Storico', 'Progressi']:
        E("var b=[...document.querySelectorAll('.bn-item')].find(x=>(x.getAttribute('aria-label')||'').trim()==arguments[0]);b&&b.click()", p); W(0.7)
        f = E(FUORI); ok(f[0] == 320 and not f[1], '%s a 320 px: niente fuori schermo %s' % (p, f[1]))
    # v49: Modifica di un allenamento salvato nello Storico, "60,5" con la virgola, a 320 px
    E("openStoricoDetail(S.sessioni[0].id)"); W(0.8); tap(Q('#sd-l')); W(0.6)
    f = E(FUORI); ok(f[0] == 320 and not f[1], 'Storico, Modifica a 320 px: niente fuori schermo %s' % f[1])
    k = Q('#storico-detail-content .det-in[data-c=peso]'); tap(k); k.send_keys(Keys.CONTROL, 'a'); k.send_keys(Keys.BACKSPACE); scrivi(k, '60,5', 0.2)
    r = Q('#storico-detail-content .det-in[data-c=rep]'); tap(r); r.send_keys(Keys.CONTROL, 'a'); r.send_keys(Keys.BACKSPACE); scrivi(r, '9')
    tap(Q('#sd-r')); W(0.8)
    v = E("var z=S.sessioni[0].esercizi[0].serie[0];return [z.peso,z.rep,JSON.parse(localStorage.getItem('gymboard-v1')).sessioni[0].esercizi[0].serie[0].peso]")
    ok(v == [60.5, '9', 60.5] and Q('#sd-l').text.strip() == 'Modifica', 'Storico, Modifica: "60,5" e 9 salvati (%s)' % v)
    ok(not E('return window.__errs'), 'nessun errore JavaScript %s' % E('return window.__errs'))
except Exception as ex:
    falliti += 1; print('INTERROTTO', str(ex)[:300])
finally:
    fine()
print('RISULTATO: %d ok, %d falliti' % (passati, falliti))
sys.exit(1 if falliti else 0)
