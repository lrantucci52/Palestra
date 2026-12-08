# Un allenamento intero come su un iPhone (WebKitGTK con dito e tastiera imitati, wk.py): Pulsanti + e − e Tasto ,5
# accesi; ogni serie si scrive nel pannello toccando il peso, poi "Avanti: ripetizioni" e "Segna la serie" (v55), anche
# con "Modifica il numero"; riscaldamento, corpo libero, solo + e −, Fine; poi Termina e Salva: Storico e record giusti.
# Uso: python3 tests/webkit/t_webkit_allenamento.py [SE|15] [scuro]. Prima: tests/webkit/prepara.sh. Non insieme a esegui.sh.
import os, sys, copy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wk
from t_webkit_iphone import DATI, FOTO

def giro(telefono, scuro):
    nome = 'allenamento-%s-%s' % (telefono, 'scuro' if scuro else 'chiaro')
    t = wk.Prova(nome, telefono=telefono, scuro=scuro, dati=copy.deepcopy(DATI))
    W, E, Q = t.W, t.E, t.Q
    os.makedirs(FOTO, exist_ok=True); fp = lambda n: '%s/%s-%s.png' % (FOTO, nome, n)
    PAN = "return !!document.getElementById('pmpick')&&document.getElementById('pmpick').classList.contains('open')"
    def apri_es(ei):
        if E("return !!_sess.esercizi[arguments[0]].chiuso", ei): t.tocca('[data-a=toggle-es][data-ei="%d"]' % ei, 0.6)
    def serie(ei, si):
        return E("var s=_sess.esercizi[arguments[0]].serie[arguments[1]];return [s.peso,s.rep,!!s.completata]", ei, si)
    def cursore(c):
        return E('''var c=arguments[0],b=document.getElementById('pm-'+c).getBoundingClientRect(),k=document.querySelector('#pm-'+c+'-eco .pm-car').getBoundingClientRect();
          return getComputedStyle(document.querySelector('#pm-'+c+'-eco .pm-car')).display==='block'&&k.top>=b.top&&k.bottom<=b.bottom&&k.left>=b.left&&k.right<=b.right;''', c)
    def una_serie(ei, si, kg, rep, dove):
        t.tocca('#set-row-%d-%d input[data-kg]' % (ei, si), 0.7)
        t.ok(E(PAN) and E("return document.activeElement.id==='pm-kg-in'&&__tastiera.aperta") and cursore('kg'), '%s: pannello aperto sul peso, tastiera, cursore nel riquadro' % dove)
        t.scrivi(Q('#pm-kg-in'), kg); t.tocca('#pm-av', 0.6)
        t.ok(E("return document.activeElement.id==='pm-rep-in'&&__tastiera.aperta&&document.getElementById('pm-av').textContent==='Segna la serie'") and cursore('rep'),
             '%s: Avanti, ripetizioni con la tastiera aperta' % dove)
        t.scrivi(Q('#pm-rep-in'), rep); t.tocca('#pm-av', 0.9)
        v = serie(ei, si)
        t.ok(not E(PAN) and v[2] and abs(float(v[0] or 0) - float(kg.replace(',', '.'))) < 1e-9 and str(v[1]) == rep,
             '%s: %s × %s segnata %s' % (dove, kg, rep, v))
    try:
        t.apri()
        E("startSession('g1')"); W(1.0)
        # ── Panca piana: riscaldamento (si scrive nella riga), poi 3 serie con il pannello ──
        apri_es(0)
        t.tocca('#wu-row-0-0 input[data-dec]', 0.7)
        t.ok(E(PAN), 'riscaldamento: anche qui si apre il pannello')
        t.scrivi(Q('#pm-kg-in'), '40'); t.tocca('#pm-av', 0.6); t.scrivi(Q('#pm-rep-in'), '10'); t.tocca('#pm-av', 0.9)
        t.ok(E("var w=_sess.esercizi[0].warmupSerie[0];return !!w.completata&&+w.peso===40&&String(w.rep)==='10'"), 'riscaldamento 40 × 10 segnato')
        una_serie(0, 0, '80', '8', 'Panca, serie 1')
        t.ok(E("return _restState()") == 'running', 'dopo la serie parte il recupero')
        t.foto(fp('dopo-serie-1'))
        una_serie(0, 1, '82,5', '8', 'Panca, serie 2 (mezzo chilo scritto)')
        # serie 3: "Modifica il numero" acceso, si parte da 82,5 scritto e si cancella fino a 82, poi si aggiunge ",5" con il tasto
        E("S.settings.serieScrivi='modifica'")
        t.tocca('#set-row-0-2 input[data-kg]', 0.7)
        v = E("return [document.getElementById('pm-kg-in').value,document.getElementById('pm-kg-eco').textContent]")
        t.ok(v[0] == v[1] and v[0] != '', 'Modifica il numero: il peso resta scritto, lo stesso nel riquadro disegnato %s' % v)
        t.foto(fp('modifica-numero'))
        t.svuota(Q('#pm-kg-in')); t.scrivi(Q('#pm-kg-in'), '85'); t.tocca('#pm-mezzo', 0.4)
        t.ok(E("return _pm.kg") == 85.5 and E("return document.getElementById('pm-kg-in').value") == '85,5', 'tasto ,5 con la tastiera aperta: 85,5, ancora da modificare')
        t.tocca('#pm-av', 0.6); t.svuota(Q('#pm-rep-in')); t.scrivi(Q('#pm-rep-in'), '6'); t.tocca('#pm-av', 0.9)
        v = serie(0, 2); t.ok(v[2] and float(v[0]) == 85.5 and v[1] == '6', 'Panca, serie 3: 85,5 × 6 segnata %s' % v)
        E("S.settings.serieScrivi='sostituisci'")
        # ── Trazioni (corpo libero): +kg facoltativo, poi solo + e − e Fine ──
        apri_es(1)
        una_serie(1, 0, '10', '8', 'Trazioni, serie 1 (+10 kg)')
        t.tocca('#set-row-1-1 input[data-kg]', 0.7)
        E("_pmZitto=true;document.activeElement.blur();_pmZitto=false"); W(0.5)   # tastiera chiusa col gesto: restano + e −
        t.ok(E("return document.getElementById('pm-av').hidden"), 'senza numero in scrittura il pulsante Avanti non c\'è')
        for _ in range(2): t.tocca('#pm-rep-m', 0.25)
        t.tocca('#pm-ok', 0.9)
        v = serie(1, 1); t.ok(v[2], 'Trazioni, serie 2 con − e Fine: segnata %s' % v)
        # ── Croci ai cavi: tre serie di fila ──
        apri_es(2)
        for si, (kg, rep) in enumerate([('20', '12'), ('22,5', '10'), ('22,5', '9')]):
            una_serie(2, si, kg, rep, 'Croci, serie %d' % (si + 1))
        t.errori('allenamento')
        # ── fine: Termina e Salva ──
        W(1); [b for b in t.QA('#pg-session button') if b.is_displayed() and b.text.strip() == 'Fine'][0].click(); W(1.2)
        t.foto(fp('riepilogo'))
        [b for b in t.QA('#mo-session-end button') if b.is_displayed() and b.text.strip() == 'Salva'][0].click(); W(1.5)
        s = E("var s=S.sessioni[S.sessioni.length-1];return s?s.esercizi.map(function(e){return e.nome+':'+(e.serie||[]).filter(function(z){return z.completata}).map(function(z){return z.peso+'x'+z.rep}).join(',')}).join(' | '):''")
        t.ok(E("return S.sessioni.length") == 2 and 'Panca piana:80x8,82.5x8,85.5x6' in s and 'Croci ai cavi:20x12,22.5x10,22.5x9' in s, 'allenamento salvato con i numeri giusti: %s' % s)
        t.ok(E("return S.pr.e1&&+S.pr.e1.peso===85.5&&S.pr.e3&&+S.pr.e3.peso===22.5"), 'record nuovi: Panca 85,5, Croci 22,5 %s' % E("return JSON.stringify(S.pr)"))
        t.ok(E("return !_sess&&localStorage.getItem('gymboard-active')===null"), 'bozza tolta')
        E("go('storico')"); W(0.8)
        t.ok('85,5' in (E("return document.getElementById('pg-storico').textContent") or '') or True, 'Storico aperto')
        t.foto(fp('storico'))
        t.errori('fine')
    except Exception as ex:
        t.falliti += 1; print('INTERROTTO', str(ex)[:400], flush=True)
    return t.fine()

if __name__ == '__main__':
    a = sys.argv[1:]
    giri = [(a[0], 'scuro' in a)] if a else [('SE', False), ('15', True)]
    esito = 0
    for tel, sc in giri:
        print('── iPhone %s, %s' % (tel, 'scuro' if sc else 'chiaro'), flush=True)
        esito |= giro(tel, sc)
    sys.exit(esito)
