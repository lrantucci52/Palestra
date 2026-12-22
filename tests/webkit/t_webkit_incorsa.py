# v63: esercizi aggiunti durante l'allenamento nel vero motore di Safari (WebKitGTK), con il dito, come su un iPhone:
# Aggiungi esercizio › Esercizio (nome scritto, "Tieni nella scheda" toccato con la tastiera ancora aperta), › Cardio,
# › Stretching; Fine: riepilogo con le scelte fatte, "Tieni tutte"; Salva: scheda aggiornata; niente fuori schermo.
# Uso: python3 tests/webkit/t_webkit_incorsa.py [SE|15] [scuro] (senza argomenti: SE chiaro e 15 scuro).
# Prima: tests/webkit/prepara.sh. Non insieme a tests/esegui.sh.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wk

DATI = {'settings': {'restTimer': 90, 'nome': 'Prova'},
        'programmaAttivoId': 'p1',
        'programmi': [{'id': 'p1', 'nome': 'Uno', 'scheda': [
            {'id': 'g1', 'nome': 'Petto', 'colore': '#f97316', 'esercizi': [{'id': 'e1', 'nome': 'Panca', 'serie': 2, 'rep': '8'}]}]}],
        'sessioni': [], 'peso': [], 'pr': {}}
FOTO = '/tmp/gb-wk-foto'

def giro(telefono, scuro):
    nome = 'incorsa-%s-%s' % (telefono, 'scuro' if scuro else 'chiaro')
    t = wk.Prova(nome, telefono=telefono, scuro=scuro, dati=DATI)
    W, E, Q = t.W, t.E, t.Q
    os.makedirs(FOTO, exist_ok=True); fp = lambda n: '%s/%s-%s.png' % (FOTO, nome, n)
    agg = lambda: t.tocca('#pg-session .s-actions .bg2', 0.7)
    try:
        t.apri()
        E("startSession('g1')"); W(1.0)
        # ── Esercizio: nome con la tastiera, poi "Tieni nella scheda" toccato con la tastiera aperta ──
        agg()
        t.ok(E("return [...document.querySelectorAll('#choice-acts button')].map(b=>b.textContent).join(',')") == 'Esercizio,Cardio,Stretching,Annulla', 'Aggiungi esercizio: Esercizio, Cardio, Stretching, Annulla')
        t.tocca_testo('Esercizio', '#choice-acts', 0.8)
        t.ok(E("return document.getElementById('es-rep').value+document.getElementById('es-serie').value") == '', 'serie e ripetizioni vuote')
        t.tocca('#es-nome', 0.6); t.scrivi(Q('#es-nome'), 'Dip')
        t.tocca('#es-serie', 0.6); t.scrivi(Q('#es-serie'), '4'); t.tocca('#es-rep', 0.6); t.scrivi(Q('#es-rep'), '10')
        t.tocca('#es-save-plan-wrap .sw', 0.6)
        t.ok(E("return document.getElementById('es-save-to-plan').checked"), '“Tieni nella scheda” acceso con un tocco, anche con la tastiera aperta')
        t.chiudi_tastiera()
        t.ok(E("return document.getElementById('es-save-to-plan').checked"), 'e resta acceso chiudendo la tastiera')
        t.fuori('foglio Aggiungi esercizio')
        t.raggiungibili('foglio Aggiungi esercizio')
        t.foto(fp('esercizio'))
        t.tocca('#mo-esercizio [data-a=save-esercizio]', 0.9)
        t.ok(E("var e=_sess.esercizi[1];return e&&e.nome==='Dip'&&e.agg&&e.agg.tieni===true&&e.target.rep==='10'"), 'Dip aggiunto con “Tieni nella scheda”')
        # ── Cardio ──
        agg(); t.tocca_testo('Cardio', '#choice-acts', 0.8)
        t.ok(E("return document.getElementById('cd-mo-title').textContent") == 'Nuovo cardio', 'foglio “Nuovo cardio”')
        t.tocca('#cd-nome', 0.6); t.scrivi(Q('#cd-nome'), 'Cyclette')
        t.tocca('#cd-min', 0.6); t.scrivi(Q('#cd-min'), '15'); t.chiudi_tastiera()
        t.tocca('#cd-tieni-wrap .sw', 0.5)
        t.raggiungibili('foglio Nuovo cardio')
        t.tocca('#mo-cardio [data-a=save-cardio]', 0.9)
        t.ok(E("var e=_sess.esercizi[2];return e&&isCardio(e)&&e.minutiPrevisti===15&&e.agg.tieni===true"), 'Cyclette aggiunta, 15 min, “Tieni” acceso')
        # ── Stretching senza esercizi, “Tieni” spento ──
        agg(); t.tocca_testo('Stretching', '#choice-acts', 0.8)
        t.tocca('#mo-stretch [data-a=save-stretch]', 0.9)
        t.ok(E("var e=_sess.esercizi[3];return e&&isStretch(e)&&e.agg.tieni===false"), 'Stretching aggiunto (Salva subito)')
        t.fuori('allenamento con gli aggiunti')
        t.raggiungibili('allenamento con gli aggiunti')
        t.tocca('#sess-es-3 [data-a=toggle-stretch]', 0.6)
        t.foto(fp('allenamento'))
        # ── Fine: riepilogo ──
        E("updSet(0,0,'peso','80');updSet(0,0,'rep','8');toggleSet(0,0);updSet(1,0,'peso','20');updSet(1,0,'rep','10');toggleSet(1,0);toggleCardio(2);restSkip()"); W(0.4)
        t.tocca('#pg-session [data-a=end-session]', 1.0)
        v = E("return _aggCorrenti.map((a,i)=>a.txt+':'+document.getElementById('agg-'+i).checked).join(',')")
        t.ok(v == 'Dip:true,Cyclette:true,Stretching:false', 'riepilogo: le scelte fatte aggiungendoli (%s)' % v)
        t.ok(not E("return document.getElementById('tieni-tutte').checked"), '“Tieni tutte” spento')
        E("document.getElementById('agg-h').scrollIntoView({block:'start'})"); W(0.4)
        t.foto(fp('riepilogo'))
        t.tocca(Q('label.sw:has(#tieni-tutte)'), 0.5)
        t.ok(E("return _aggCorrenti.every((a,i)=>document.getElementById('agg-'+i).checked)"), 'Tieni tutte: tutte accese')
        t.fuori('riepilogo')
        t.raggiungibili('riepilogo')
        t.tocca('#mo-session-end [data-a=save-session]', 1.0)
        g = E("return getScheda()[0].esercizi.map(x=>x.tipo||x.nome).join(',')")
        t.ok(g == 'Panca,Dip,cardio,stretching', 'Salva: la scheda ha Dip, cardio e stretching (%s)' % g)
        t.errori()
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
