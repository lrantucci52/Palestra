# v66: il foglio dell'esercizio nel vero motore di Safari (WebKitGTK), con il dito e la tastiera aperta, come su un iPhone:
# serie e ripetizioni vuote scritte coi tasti, intervallo con minimo e massimo, serie per serie, recupero con il suo tempo,
# riscaldamento, messaggi ("Scrivi le ripetizioni") sopra la tastiera e non sul campo; in ogni campo del foglio, con la
# tastiera aperta, campo e testata in vista. Uguale in allenamento (Aggiungi esercizio, matita) e nel circuito.
# Uso: python3 tests/webkit/t_webkit_scheda.py [SE|15] [scuro] (senza argomenti: SE chiaro e 15 scuro).
# Prima: tests/webkit/prepara.sh. Non insieme a tests/esegui.sh.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wk

DATI = {'settings': {'restTimer': 90, 'nome': 'Prova'},
        'programmaAttivoId': 'p1',
        'programmi': [{'id': 'p1', 'nome': 'Uno', 'scheda': [
            {'id': 'g1', 'nome': 'Petto', 'colore': '#f97316', 'esercizi': [{'id': 'e1', 'nome': 'Panca', 'serie': 3, 'rep': '8-10'}]}]}],
        'sessioni': [], 'peso': [], 'pr': {}}
FOTO = '/tmp/gb-wk-foto'
# messaggio in vista: tutto sopra la tastiera, dentro lo schermo, senza coprire il campo attivo
MSG = '''var n=document.getElementById('notif'),r=n.getBoundingClientRect(),vv=visualViewport,a=document.activeElement.getBoundingClientRect(),o=[];
  if(!n.classList.contains('show'))return 'nessun messaggio';if(n.textContent!==arguments[0])o.push('dice: '+n.textContent);
  if(r.bottom>vv.offsetTop+vv.height||r.top<vv.offsetTop||r.left<0||r.right>innerWidth)o.push('messaggio fuori ('+Math.round(r.top)+'-'+Math.round(r.bottom)+', visibile fino a '+Math.round(vv.offsetTop+vv.height)+')');
  if(a.bottom>r.top&&a.top<r.bottom&&a.right>r.left&&a.left<r.right)o.push('copre il campo');return o.join('; ');'''

def giro(telefono, scuro):
    nome = 'scheda-%s-%s' % (telefono, 'scuro' if scuro else 'chiaro')
    t = wk.Prova(nome, telefono=telefono, scuro=scuro, dati=DATI)
    W, E, Q = t.W, t.E, t.Q
    os.makedirs(FOTO, exist_ok=True); fp = lambda n: '%s/%s-%s.png' % (FOTO, nome, n)
    salva = lambda: t.tocca('#mo-esercizio [data-a=save-esercizio]', 0.9)
    def vis(dove):
        v = E(wk.VIS, t.tel['su']); t.ok(v == '', 'tastiera aperta, %s: campo e testata in vista %s' % (dove, v))
    def msg(m):
        W(0.2); v = E(MSG, m); t.ok(v == '', 'messaggio “%s” sopra la tastiera, senza coprire il campo %s' % (m, v))
    def scrivi(sel, testo, dove, foto=None, dietro=False):
        t.tocca(sel, 0.6); t.svuota(Q(sel)); t.scrivi(Q(sel), testo); vis(dove)
        if foto: t.foto(fp(foto))
        if dietro: t.dietro('tastiera aperta, ' + dove)
    # ogni campo del foglio, toccato quando e' in basso (il caso peggiore), uno dopo l'altro senza chiudere la tastiera
    def campi(dove):
        n = E('''window.__c=[].filter.call(document.querySelectorAll('.mo.open input'),function(x){return /^(text|number)$/.test(x.type)&&x.offsetWidth;});return __c.length''')
        for i in range(n):
            el = E('return __c[%d]' % i); nm = E('return arguments[0].id||arguments[0].getAttribute("aria-label")', el)
            t.tocca(el, 0.55, 'end'); v = E(wk.VIS, t.tel['su'])
            if v: t.ok(False, 'tastiera aperta, %s, campo %s: %s' % (dove, nm, v)); t.foto(fp('errore-' + str(i)))
        t.ok(n > 0, '%s: %d campi provati con la tastiera aperta' % (dove, n)); t.chiudi_tastiera()
    try:
        t.apri()
        # ── esercizio nuovo nella Scheda, con i tasti ──
        E("go('scheda');openGiorno('g1')"); W(0.8); t.tocca('#gio-list [data-a=add-es]', 1.0)
        t.ok(E("return document.getElementById('es-serie').value+document.getElementById('es-rep').value") == '', 'serie e ripetizioni vuote')
        t.ok(E("return document.getElementById('es-recupero').selectedOptions[0].textContent") == '1:30', 'recupero: 1:30')
        t.chiudi_tastiera(); t.foto(fp('nuovo')); t.fuori('foglio nuovo'); t.raggiungibili('foglio nuovo')
        # attaccato al fondo del foglio quando c'e' altro da scorrere (sotto non si vede passare nulla), altrimenti dopo l'ultima voce
        f = E("var b=document.getElementById('es-altro').getBoundingClientRect(),m=document.querySelector('#mo-esercizio .mb2'),r=m.getBoundingClientRect();return [Math.round(10*(r.bottom-b.bottom))/10,m.scrollHeight>m.clientHeight+2]")
        t.ok(-1.5 <= f[0] <= 0 if f[1] else f[0] >= 0, '“Salva e aggiungi un altro” in fondo al foglio: sotto non si vede scorrere nulla %s' % f)
        # i suggerimenti del nome passano sopra il pulsante: toccandone uno che lo copre si sceglie il nome e basta
        db = E("return JSON.stringify(S.esDb||[])"); E("S.esDb=['Pressa','Panca alta','Panca bassa','Parallele','Piegamenti','Polpacci','Pulldown','Pullover']"); t.tocca('#es-nome', 0.6); t.scrivi(Q('#es-nome'), 'P'); W(0.3); t.foto(fp('suggerimenti'))
        r = E("""var b=document.getElementById('es-altro').getBoundingClientRect(),l=document.querySelectorAll('#es-db-drop .esdb-opt');for(var i=0;i<l.length;i++){var q=l[i].getBoundingClientRect(),y=(q.top+q.bottom)/2;
          if(y>b.top+12&&y<b.bottom-12&&document.elementFromPoint(b.left+b.width/2,y)===l[i])return [b.left+b.width/2,y,l[i].textContent];}return null""")
        if telefono == 'SE': t.ok(bool(r), 'un suggerimento sta sopra il pulsante %s' % r)
        if r:
            t.gesto([(r[0], r[1])]); W(0.6)
            t.ok(E("return document.getElementById('es-nome').value") == r[2] and E("return document.querySelector('#mo-esercizio.open')&&!document.getElementById('notif').classList.contains('show')&&giornoById('g1').esercizi.length===1"), 'toccato: scelto “%s”, il pulsante sotto non parte' % r[2])
        t.chiudi_tastiera(); W(0.4); E("S.esDb=JSON.parse(arguments[0])", db)
        scrivi('#es-nome', 'Affondi', 'nome', dietro=True); salva()
        t.ok(E("return document.activeElement.id==='es-serie'&&__tastiera.aperta"), 'Salva senza serie: tastiera sul campo Serie'); msg('Scrivi quante serie'); vis('serie'); t.foto(fp('manca-serie'))
        scrivi('#es-serie', '4', 'serie'); salva(); msg('Scrivi le ripetizioni'); vis('ripetizioni')
        t.tocca('.cell:has(#es-rep-int) .sw', 0.6)
        t.ok(E("return document.getElementById('es-rep-int').checked&&document.getElementById('es-rep-max').offsetWidth>40"), 'Intervallo acceso con un tocco: minimo e massimo')
        scrivi('#es-rep', '8', 'minimo', 'intervallo-tastiera'); salva()
        t.ok(E("return document.activeElement.id") == 'es-rep-max', 'manca il massimo: il cursore va lì'); msg('Scrivi il minimo e il massimo delle ripetizioni'); t.foto(fp('manca-massimo'))
        scrivi('#es-rep-max', '10', 'massimo'); t.chiudi_tastiera(); t.foto(fp('intervallo')); t.fuori('foglio con l’intervallo'); salva()
        t.ok(E("var e=giornoById('g1').esercizi[1];return e&&e.serie===4&&e.rep==='8-10'&&e.recupero===0"), 'salvato 4 × 8-10')
        t.ok(E("return document.querySelectorAll('#gio-list .ex-row .row-s')[1].textContent") == '4 × 8-10, recupero 1:30', 'nel giorno: 4 × 8-10, recupero 1:30')
        W(0.4); t.foto(fp('giorno')); t.fuori('foglio del giorno'); t.raggiungibili('foglio del giorno')
        # ── uno dopo l'altro: "Salva e aggiungi un altro" con la tastiera aperta, il cursore torna sul nome ──
        t.tocca('#gio-list [data-a=add-es]', 1.0)
        for i, nm in enumerate(('Dip', 'Curl')):
            scrivi('#es-nome', nm, 'nome di ' + nm); scrivi('#es-serie', '3', 'serie di ' + nm); scrivi('#es-rep', '12', 'ripetizioni di ' + nm)
            if not i: t.foto(fp('altro-tastiera'))
            t.ok(E("var b=document.querySelector('#es-altro .btn').getBoundingClientRect(),v=visualViewport;return b.height>=44&&b.bottom<=v.offsetTop+v.height+1&&b.top>0"), '“Salva e aggiungi un altro” in vista con la tastiera aperta')
            t.tocca('#es-altro .btn', 0.9)
            t.ok(E("return document.activeElement.id==='es-nome'&&__tastiera.aperta&&!document.getElementById('es-nome').value&&!document.getElementById('es-serie').value"), nm + ' salvato: foglio vuoto, cursore sul nome, tastiera aperta'); vis('dopo ' + nm)
        t.foto(fp('altro-dopo')); t.tocca('#mo-esercizio [data-a=close-mo]', 0.9)
        t.ok(E("return giornoById('g1').esercizi.length") == 4 and E("return document.querySelectorAll('#gio-list .ex-row').length") == 4, 'Annulla sul foglio vuoto: si torna al giorno, quattro esercizi')
        t.tocca('#mo-giorno [data-a=save-giorno]', 0.9); t.ok(E("return !document.querySelector('.mo.open')"), 'Salva del giorno'); W(0.4); t.foto(fp('scheda')); t.fuori('Scheda'); t.raggiungibili('Scheda')
        # ── giorno nuovo: nome con la tastiera, un esercizio, Salva ──
        t.tocca('#scheda-list .day-new', 1.0)
        t.ok(E("return document.activeElement.id==='g-nome'"), 'Aggiungi giorno: cursore sul nome'); scrivi('#g-nome', 'Gambe', 'nome del giorno', 'giorno-nuovo', dietro=True)
        t.tocca('#g-desc', 0.6); t.scrivi(Q('#g-desc'), 'Quadricipiti e glutei, poi polpacci in piedi'); vis('descrizione'); t.chiudi_tastiera(); t.foto(fp('giorno-nuovo-campi'))
        t.fuori('giorno nuovo'); t.raggiungibili('giorno nuovo')
        t.tocca('#gio-list [data-a=add-es]', 1.0); scrivi('#es-nome', 'Squat', 'nome'); scrivi('#es-serie', '5', 'serie'); scrivi('#es-rep', '5', 'ripetizioni'); salva()
        t.tocca('#mo-giorno [data-a=save-giorno]', 0.9); W(0.5)
        t.ok(E("var g=getScheda();return g.length===2&&g[1].nome==='Gambe'&&g[1].esercizi.length===1&&!document.querySelector('.mo.open')"), 'giorno nuovo salvato con il suo esercizio')
        t.fuori('Scheda con due giorni'); t.foto(fp('scheda-due'))
        # ── tutto aperto: serie per serie con l'intervallo, contrazione, riscaldamento, dropset ──
        E("""openEsercizio('g1',giornoById('g1').esercizi[1].id);toggleEsAdv();var a=function(i){var c=document.getElementById(i);c.click();};
             a('es-rep-uniform-toggle');a('es-contr-peak');a('es-warmup');a('es-dropset')"""); W(0.9)
        t.ok(E("return [].map.call(document.querySelectorAll('#es-rep-per-serie-wrap input'),function(x){return x.value}).join()") == '8,10,8,10,8,10,8,10', 'serie per serie: ogni riga parte da 8 e 10')
        E("document.getElementById('es-rep-per-serie-wrap').scrollIntoView({block:'center'})"); W(0.3); t.foto(fp('per-serie'))
        campi('foglio con tutto aperto')
        t.fuori('foglio con tutto aperto'); t.raggiungibili('foglio con tutto aperto')
        scrivi('#es-rep-per-serie-wrap input[data-sx="3"]', '', 'massimo della serie 4'); t.foto(fp('per-serie-tastiera')); salva()
        t.ok(E("return document.activeElement.dataset.sx") == '3', 'manca il massimo della serie 4: il cursore va lì'); msg('Scrivi minimo e massimo di ogni serie'); vis('serie 4')
        scrivi('#es-rep-per-serie-wrap input[data-sx="3"]', '8', 'massimo della serie 4'); salva(); msg('Scrivi le ripetizioni del riscaldamento'); vis('riscaldamento'); t.foto(fp('manca-riscaldamento'))
        scrivi('#es-warmup-rep', '12', 'riscaldamento'); salva()
        t.ok(E("var e=giornoById('g1').esercizi[1];return e.rep==='8-10,8-10,8-10,8'&&e.repMode==='per_serie'&&e.warmupRep==='12'"), 'salvato: 8-10, 8-10, 8-10, 8 e riscaldamento da 12')
        t.errori('Scheda')
        # ── circuito ──
        E("openCircuito('g1','')"); W(0.9); campi('circuito'); t.tocca('#mo-circuito [data-a=save-circuito]', 0.7)
        t.ok(E("return document.getElementById('notif').textContent") == 'Scrivi quanti giri', 'circuito senza giri: lo dice'); t.foto(fp('circuito')); E('closeMo()'); W(0.6)
        # ── allenamento: aggiunta e matita ──
        E("startSession('g1')"); W(1.0); E('openFlyExercise()'); W(0.9)
        scrivi('#es-nome', 'Dip', 'in allenamento, nome', dietro=True); scrivi('#es-serie', '2', 'in allenamento, serie'); salva(); msg('Scrivi le ripetizioni'); vis('in allenamento, ripetizioni')
        t.foto(fp('corsa-manca')); scrivi('#es-rep', '15', 'in allenamento, ripetizioni'); salva()
        t.ok(E("var e=_sess.esercizi[_sess.esercizi.length-1];return e.nome==='Dip'&&e.serie.length===2&&e.target.rep==='15'"), 'in allenamento: Dip 2 × 15')
        E('openSessEditEs(0)'); W(0.9); t.chiudi_tastiera(); campi('matita in allenamento'); t.foto(fp('matita')); E('closeMo()'); W(0.6)
        t.errori('fine')
    except Exception as e:
        t.ok(False, 'INTERROTTO %r' % e)
        try: t.foto(fp('interrotto'))
        except Exception: pass
    return t.fine()

if __name__ == '__main__':
    a = sys.argv[1:]
    giri = [(a[0], 'scuro' in a)] if a else [('SE', False), ('15', True)]
    esito = 0
    for tel, sc in giri:
        print('── iPhone %s, %s' % (tel, 'scuro' if sc else 'chiaro'), flush=True)
        esito |= giro(tel, sc)
    sys.exit(esito)
