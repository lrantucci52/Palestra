# v66: tutti i campi dell'app con la tastiera aperta, nel vero motore di Safari (WebKitGTK), come su un iPhone. In ogni foglio,
# pagina e pannello ogni campo di testo si tocca quando sta in fondo (il caso peggiore): campo e testata restano in vista, il
# foglio arriva alla tastiera, dietro la tastiera continua il suo colore (niente pagina che si vede sotto), niente fuori schermo;
# chiusa la tastiera tutto torna a posto. Un foglio nuovo con campi va aggiunto qui.
# Uso: python3 tests/webkit/t_webkit_tastiera.py [SE|15] [scuro] [solo=nome] (senza argomenti: SE chiaro e 15 scuro).
# Prima: tests/webkit/prepara.sh. Non insieme a tests/esegui.sh.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wk

SER = lambda kg, rep, **x: dict({'peso': kg, 'rep': str(rep), 'completata': True}, **x)
DATI = {'settings': {'restTimer': 90, 'nome': 'Prova', 'livello': 'avanzato', 'seriePiuMeno': False, 'seriePassoEs': True, 'esUnoAllaVolta': False, 'esChiudibili': False},
        'programmaAttivoId': 'p1',
        'programmi': [{'id': 'p1', 'nome': 'Uno', 'scheda': [
            {'id': 'g1', 'nome': 'Petto', 'colore': '#f97316', 'esercizi': [
                {'id': 'e1', 'nome': 'Panca piana', 'serie': 3, 'rep': '8-10', 'warmupEnabled': True, 'warmupCount': 2, 'warmupRep': '10', 'dropset': True, 'dropCount': 1, 'note': 'Busto a 45°'},
                {'id': 'e2', 'nome': 'Trazioni', 'serie': 2, 'rep': '8', 'corpoLibero': True},
                {'id': 'c1', 'tipo': 'cardio', 'nome': 'Tapis roulant', 'minuti': 20, 'parametri': [{'nome': 'Velocità', 'unita': 'km/h', 'valore': '10'}]},
                {'id': 's1', 'tipo': 'stretching', 'nome': '', 'minuti': 5, 'voci': [{'id': 'v1', 'nome': 'Quadricipiti', 'sec': 30, 'lati': 2}]},
                {'id': 'k1', 'tipo': 'circuito', 'nome': 'Finale', 'giri': 2, 'pausaEs': 15, 'pausaGiro': 60, 'esercizi': [
                    {'id': 'k1a', 'nome': 'Squat', 'modo': 'rip', 'rep': '15'}, {'id': 'k1b', 'nome': 'Plank', 'modo': 'tempo', 'sec': 40}]}]},
            {'id': 'g2', 'nome': 'Gambe', 'colore': '#30d158', 'esercizi': [{'id': 'e4', 'nome': 'Squat', 'serie': 4, 'rep': '6'}]}]}],
        'sessioni': [{'id': 's0', 'schedaId': 'g1', 'programmaId': 'p1', 'data': '2026-12-04', 'durata': 50, 'ora': 1, 'note': 'Bene', 'esercizi': [
            {'esercizioId': 'e1', 'nome': 'Panca piana', 'presa': '', 'serie': [SER(82, 8), SER(82, 8), SER(80, 7)], 'warmupSerie': [{'peso': 40, 'rep': '10', 'completata': True}]},
            {'esercizioId': 'e2', 'nome': 'Trazioni', 'presa': '', 'corpoLibero': True, 'serie': [SER(0, 10), SER(10, 8)]}]}],
        'peso': [{'data': '2026-12-01', 'kg': 81.4}, {'data': '2026-12-05', 'kg': 80.9}],
        'esDb': ['Panca piana', 'Trazioni', 'Squat', 'Curl', 'Alzate', 'Rematore', 'Leg press'], 'presaDb': ['Presa larga', 'Manubri'],
        'pr': {'e1': {'peso': 82, 'data': '2026-12-04'}, 'e2': {'peso': 10, 'data': '2026-12-04'}}}
FOTO = '/tmp/gb-wk-foto'
SETT = lambda p: "openSettings('%s')" % p
# nome, come si apre, come si chiude
FOGLI = [
    ('giorno', "go('scheda');openGiorno('g1');gioCampi(true)", ''), ('giorno nuovo', "openGiorno('')", ''),
    ('esercizio dentro il giorno', "openGiorno('g1');openEsercizio('g1','')", ''), ('cardio dentro il giorno', "openGiorno('g1');openCardio('g1','c1')", ''), ('esercizio', "openEsercizio('g1','e1')", ''), ('esercizio nuovo', "openEsercizio('g2','')", ''),
    ('cardio', "openCardio('g1','c1')", ''), ('stretching', "openStretch('g1','s1')", ''), ('circuito', "openCircuito('g1','k1')", ''),
    ('nuovo programma', "openEditProgramma('')", ''), ('storico, modifica', "go('storico');openStoricoDetail('s0');sdModifica()", ''),
    ('impostazioni, profilo', SETT('profilo'), ''), ('impostazioni, inserimento rapido', SETT('al-serie') + ";document.getElementById('set-serie-pm').click()", ''),
    ('impostazioni, notifiche con ntfy', SETT('notifiche') + ";setNotifOpt('ntfy')", ''), ('impostazioni, esercizi e prese', SETT('esercizi'), ''),
    ('impostazioni, guida', SETT('guida'), ''), ('account, crea', SETT('account') + ";syApri('crea')", ''), ('account, accedi', "syApri('accedi')", ''),
    ('password del backup', "_bkPwApri('nuova',function(){})", ''), ('profilo nuovo', 'pnApri()', ''), ('imc', "go('home');openBMICalc()", ''), ('massimale', 'open1RMCalc()', ''),
    ('fine allenamento', "startSession('g1');updSet(0,0,'peso','80');updSet(0,0,'rep','8');toggleSet(0,0);restSkip();endSession()", '')]
PAGINE = [('home', "go('home')"), ('peso', "go('peso')"), ('storico', "go('storico')")]

def giro(telefono, scuro, solo=''):
    nome = 'tast-%s-%s' % (telefono, 'scuro' if scuro else 'chiaro')
    t = wk.Prova(nome, telefono=telefono, scuro=scuro, dati=DATI)
    W, E = t.W, t.E
    os.makedirs(FOTO, exist_ok=True); fp = lambda n: '%s/%s-%s.png' % (FOTO, nome, n.replace(' ', '_').replace(',', ''))
    def campi(dove, radice, pagina=False):
        n = E('''window.__c=[].filter.call(document.querySelectorAll(arguments[0]+' input,'+arguments[0]+' textarea'),function(x){
            return (x.tagName==='TEXTAREA'||/^(text|number|password|search)$/.test(x.type))&&x.offsetWidth&&x.getClientRects().length&&!x.readOnly&&!x.disabled;});return __c.length''', radice)
        t.ok(n > 0, '%s: %d campi' % (dove, n)); male = []
        for i in range(n):
            el = E('return __c[%d]' % i)
            if not E('return arguments[0].isConnected&&arguments[0].offsetWidth>0', el): continue
            nm = E('return arguments[0].id||arguments[0].getAttribute("aria-label")||arguments[0].placeholder', el)
            t.tocca(el, 0.55, 'center' if pagina else 'end'); v = E(wk.VIS, t.tel['su'])
            if v: male.append((nm, v)); t.foto(fp('errore-%s-%d' % (dove, i)))
            f = E(t.FUORI)
            if f[1] or f[0] != t.tel['w']: male.append((nm, 'fuori schermo %s' % f[1]))
            if i in (0, n - 1):
                if not pagina: t.dietro('%s, campo %s' % (dove, nm))
                t.foto(fp('%s-%d' % (dove, i)))
        t.ok(not male, '%s: ogni campo in vista con la tastiera aperta %s' % (dove, male[:4]))
        t.chiudi_tastiera(); W(0.2)
        t.ok(E("return !document.querySelector('.kb-vv')&&getComputedStyle(document.documentElement).getPropertyValue('--kb').trim()==='0px'"), '%s: chiusa la tastiera tutto torna a posto' % dove)
    try:
        t.apri()
        for nm, apre, _ in FOGLI:
            if solo and solo not in nm: continue
            E(apre); W(0.9); t.chiudi_tastiera(); campi(nm, '.mo.open'); t.errori(nm)
            E("_gio=null;document.querySelectorAll('.mo.open').forEach(function(m){m.classList.remove('open')});closeMo()"); W(0.45)
        if not solo or solo == 'allenamento':
            E("if(_sess)_chiudiSessione();startSession('g1')"); W(1.0); E("document.querySelectorAll('.mo.open').forEach(function(m){m.classList.remove('open')});_sess.esercizi.forEach(function(x){x.chiuso=false});renderSessionPage()"); W(0.4)
            campi('allenamento', '#pg-session'); t.errori('allenamento'); E('_chiudiSessione()'); W(0.6)
        for nm, apre in PAGINE:
            if solo and solo != nm: continue
            E(apre); W(0.7); campi('pagina ' + nm, '#pg-' + nm, True); t.errori(nm)
    except Exception as e:
        t.ok(False, 'INTERROTTO %r' % e)
        try: t.foto(fp('interrotto'))
        except Exception: pass
    return t.fine()

if __name__ == '__main__':
    a = sys.argv[1:]; solo = ([x[5:] for x in a if x.startswith('solo=')] or [''])[0]; a = [x for x in a if not x.startswith('solo=')]
    esito = 0
    for tel, sc in ([(a[0], 'scuro' in a)] if a else [('SE', False), ('15', True)]):
        print('── iPhone %s, %s' % (tel, 'scuro' if sc else 'chiaro'), flush=True)
        esito |= giro(tel, sc, solo)
    sys.exit(esito)
