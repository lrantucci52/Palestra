# v61: lo stretching nel vero motore di Safari (WebKitGTK) come su un iPhone, con il dito: Aggiungi › Stretching dalla
# Scheda, menu per muscolo, Salva; in allenamento spunte, ▶ e "Segna come fatto"; niente fuori schermo, tutto toccabile.
# Uso: python3 tests/webkit/t_webkit_stretch.py [SE|15] [scuro] (senza argomenti: SE chiaro e 15 scuro).
# Prima: tests/webkit/prepara.sh. Non insieme a tests/esegui.sh.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wk

DATI = {'settings': {'restTimer': 90, 'nome': 'Prova', 'esChiudibili': False},
        'programmaAttivoId': 'p1',
        'programmi': [{'id': 'p1', 'nome': 'Uno', 'scheda': [
            {'id': 'g1', 'nome': 'Gambe', 'colore': '#f97316', 'esercizi': [{'id': 'e1', 'nome': 'Squat', 'serie': 2, 'rep': '8'}]}]}],
        'sessioni': [], 'peso': [], 'pr': {}}
FOTO = '/tmp/gb-wk-foto'

def giro(telefono, scuro):
    nome = 'stretch-%s-%s' % (telefono, 'scuro' if scuro else 'chiaro')
    t = wk.Prova(nome, telefono=telefono, scuro=scuro, dati=DATI)
    W, E, Q = t.W, t.E, t.Q
    os.makedirs(FOTO, exist_ok=True); fp = lambda n: '%s/%s-%s.png' % (FOTO, nome, n)
    try:
        t.apri()
        E("go('scheda')"); W(0.5)
        # il giorno aperto › Stretching
        t.tocca('#scheda-list [data-a=open-giorno]', 0.8)
        t.tocca('#mo-giorno [data-tipo=stretching]', 0.8)
        t.ok(E("return document.getElementById('mo-stretch').classList.contains('open')"), 'nel giorno, Stretching: si apre il foglio')
        t.raggiungibili('foglio nuovo')
        # due esercizi dal menu (il <select> dell'iPhone: si sceglie e parte "change")
        for v in ('Femorali', 'Spalle', 'Collo'):
            E("var s=document.querySelector('#st-add select');s.value=arguments[0];s.dispatchEvent(new Event('change',{bubbles:true}))", v); W(0.3)
        t.ok(E("return document.querySelectorAll('#st-list .st-m').length") == 3, 'tre esercizi dal menu')
        # v62: il terzo a ripetizioni (menu Tempo / Rip.), numero scritto con la tastiera
        E("var s=document.querySelectorAll('#st-list .st-u')[2];s.value='rip';s.dispatchEvent(new Event('change',{bubbles:true}))"); W(0.4)
        rp = "document.querySelectorAll('#st-list .st-rp')[2]"
        t.ok(E("var i=" + rp + ";return getComputedStyle(i).display!=='none'&&document.activeElement===i&&i.inputMode==='numeric'"), 'Rip.: campo delle ripetizioni visibile, attivo, tastiera numerica')
        t.scrivi(Q('#st-list .st-m:nth-child(3) .st-rp'), '12'); t.chiudi_tastiera()
        t.fuori('foglio con gli esercizi')
        t.raggiungibili('foglio con gli esercizi')
        t.tocca('#st-min', 0.6); t.scrivi(Q('#st-min'), '8'); t.chiudi_tastiera()
        t.ok(E("return document.getElementById('st-min').value") == '8', 'durata scritta con la tastiera numerica')
        t.foto(fp('foglio'))
        t.tocca('#mo-stretch [data-a=save-stretch]', 0.8)
        s = E("return JSON.stringify(getScheda()[0].esercizi[1])")
        t.ok(E("return document.getElementById('mo-giorno').classList.contains('open')&&document.querySelectorAll('#gio-list .ex-row').length===2"), 'si torna al giorno, con lo stretching')
        t.fuori('foglio del giorno'); t.tocca('#mo-giorno [data-a=save-giorno]', 0.9)
        t.ok('"tipo":"stretching"' in s and '"minuti":8' in s and '"Femorali"' in s and '"lati":2' in s and '"modo":"rip","rep":12' in s, 'Salva: stretching nella scheda %s' % s[:160])
        t.fuori('Scheda')
        # allenamento
        E("startSession('g1')"); W(1.0)
        t.fuori('allenamento')
        t.tocca('[data-a=st-voce][data-vi="0"]', 0.5)
        t.ok(E("var e=_sess.esercizi[1];return e.voci[0].fatto&&!e.completata"), 'tocco sulla spunta: segnato quell\'esercizio')
        t.ok(E("return /12 rip\\.\\s+per lato/.test(document.getElementById('st-sub-1-2').textContent)&&!document.querySelector('[data-a=st-tempo][data-vi=\"2\"]')"), 'a ripetizioni: "12 rip. per lato", senza ▶')
        t.tocca('[data-a=st-tempo][data-vi="1"]', 0.6)
        t.ok(E("return !!_tempo&&_tempo.st&&/Lato 1 di 2/.test(document.getElementById('st-sub-1-1').textContent)"), '▶: conto alla rovescia per lato')
        t.foto(fp('allenamento'))
        t.tocca('[data-a=st-tempo][data-vi="1"]', 0.5)
        t.ok(E("return !_tempo"), '▶ di nuovo: fermato')
        t.tocca('[data-a=toggle-stretch]', 0.6)
        t.ok(E("var e=_sess.esercizi[1];return e.completata&&e.voci.every(function(v){return v.fatto})&&!_restRunning"), 'Segna tutto come fatto: fatto, nessun recupero')
        t.raggiungibili('allenamento')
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
