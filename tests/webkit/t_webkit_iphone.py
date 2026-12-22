# GymBoard nel vero motore di Safari (WebKitGTK) come su un iPhone: dito (tocchi e gesti, con le regole di iOS), tastiera
# che accorcia lo schermo, barra di stato e barra della Home, iPhone SE (320) e iPhone 15 (393), chiaro e scuro.
# Vedi wk.py per cosa si imita e come. Uso: python3 tests/webkit/t_webkit_iphone.py [SE|15] [scuro]
# (senza argomenti: SE chiaro e 15 scuro). Prima: tests/webkit/prepara.sh. Non insieme a tests/esegui.sh.
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wk

SER = lambda kg, rep, **x: dict({'peso': kg, 'rep': str(rep), 'completata': True}, **x)
DATI = {'settings': {'restTimer': 90, 'nome': 'Prova', 'seriePiuMeno': True, 'serieMezzo': True, 'serieCopia': True, 'seriePasso': 2.5},
        'programmaAttivoId': 'p1',
        'programmi': [{'id': 'p1', 'nome': 'Uno', 'scheda': [
            {'id': 'g1', 'nome': 'Petto', 'colore': '#f97316', 'esercizi': [
                {'id': 'e1', 'nome': 'Panca piana', 'serie': 3, 'rep': '8-10', 'warmupEnabled': True, 'warmupCount': 1, 'warmupRep': '10'},
                {'id': 'e2', 'nome': 'Trazioni', 'serie': 2, 'rep': '8', 'corpoLibero': True},
                {'id': 'e3', 'nome': 'Croci ai cavi', 'serie': 3, 'rep': '12'}]},
            {'id': 'g2', 'nome': 'Gambe', 'colore': '#30d158', 'esercizi': [
                {'id': 'e4', 'nome': 'Squat', 'serie': 4, 'rep': '6'}]}]}],
        'sessioni': [{'id': 's0', 'schedaId': 'g1', 'programmaId': 'p1', 'data': '2026-12-04', 'durata': 50, 'ora': 1, 'note': '', 'esercizi': [
            {'esercizioId': 'e1', 'nome': 'Panca piana', 'presa': '', 'serie': [SER(82, 8), SER(82, 8), SER(80, 7)], 'warmupSerie': [{'peso': 40, 'rep': '10', 'completata': True}]},
            {'esercizioId': 'e2', 'nome': 'Trazioni', 'presa': '', 'corpoLibero': True, 'serie': [SER(0, 10), SER(10, 8)]},
            {'esercizioId': 'e3', 'nome': 'Croci ai cavi', 'presa': '', 'serie': [SER(20, 12), SER(20, 12), SER(20, 11)]}]}],
        'peso': [{'data': '2026-12-01', 'kg': 81.4}, {'data': '2026-12-05', 'kg': 80.9}],
        'pr': {'e1': {'peso': 82, 'data': '2026-12-04'}, 'e2': {'peso': 10, 'data': '2026-12-04'}, 'e3': {'peso': 20, 'data': '2026-12-04'}}}

FOTO = '/tmp/gb-wk-foto'

def giro(telefono, scuro):
    nome = 'iphone-%s-%s' % (telefono, 'scuro' if scuro else 'chiaro')
    t = wk.Prova(nome, telefono=telefono, scuro=scuro, dati=DATI)
    W, E, Q = t.W, t.E, t.Q
    w, h = t.tel['w'], t.tel['h']
    os.makedirs(FOTO, exist_ok=True); fp = lambda n: '%s/%s-%s.png' % (FOTO, nome, n)
    try:
        t.apri()
        t.ok(E('return innerWidth') == w and E('return devicePixelRatio') == t.tel['scala'], '%s: schermo %d x %d, x%d (%s x %s, x%s)' % (telefono, w, h, t.tel['scala'], E('return innerWidth'), E('return innerHeight'), E('return devicePixelRatio')))
        t.ok(E("return matchMedia('(hover: none)').matches&&matchMedia('(pointer: coarse)').matches&&navigator.standalone===true&&'ontouchstart' in window"), 'come un iPhone: schermo tattile, app installata')

        # ── 1. niente zoom (doppio tocco, pizzico, campi di testo) ──
        t.ok(E("return getComputedStyle(document.documentElement).touchAction") == 'manipulation', 'zoom: doppio tocco tolto su tutta la pagina (touch-action: manipulation)')
        vp = E("return document.querySelector('meta[name=viewport]').content")
        t.ok('maximum-scale=1' in vp and 'user-scalable=no' in vp, 'zoom: pagina non ingrandibile (%s)' % vp)
        t.ok(E("var e=new Event('gesturestart',{bubbles:true,cancelable:true});document.body.dispatchEvent(e);return e.defaultPrevented"), 'zoom: pizzico con due dita fermato')
        E("startSession('g1')"); W(0.9)
        piccoli = E('''var o=[];document.querySelectorAll('input,select,textarea').forEach(function(e){if(e.type==='hidden'||e.type==='checkbox'||e.type==='radio'||e.type==='file'||e.type==='range')return;
            var f=parseFloat(getComputedStyle(e).fontSize);if(f<16)o.push((e.id||e.className)+' '+f);});return o;''')
        t.ok(not piccoli, 'zoom: nessun campo con il testo sotto i 16 px (Safari ingrandirebbe toccandolo) %s' % piccoli)
        # come fa Safari: dall'elemento toccato si sale fino alla prima parte che scorre (compresa); il doppio tocco
        # ingrandisce solo se in tutta quella catena touch-action e' 'auto'
        senza = E('''function scorre(e){var c=getComputedStyle(e);return /(auto|scroll)/.test(c.overflowX+c.overflowY);}
            function zoomabile(e){for(var x=e;x&&x.nodeType===1;x=x.parentElement){if(getComputedStyle(x).touchAction!=='auto')return false;if(scorre(x))return true;}return true;}
            var o=[];document.querySelectorAll('body *').forEach(function(e){if(o.length<6&&e.getClientRects().length&&zoomabile(e))o.push(e.id||e.className||e.tagName);});
            if(zoomabile(document.documentElement))o.push('html');return o;''')
        t.ok(not senza, 'zoom: nessun punto della pagina dove il doppio tocco ingrandisce (anche dentro le parti che scorrono) %s' % senza)

        VIS = r'''var a=document.activeElement,vv=visualViewport,SU=arguments[0];if(!a||!__tastiera.aperta)return 'tastiera chiusa';
          var r=a.getBoundingClientRect(),top=vv.offsetTop,bot=top+vv.height,o=[];
          if(r.top<top+SU-1||r.bottom>bot+1)o.push('campo fuori ('+Math.round(r.top)+'-'+Math.round(r.bottom)+', visibile '+Math.round(top+SU)+'-'+Math.round(bot)+')');
          var c=a.closest('.mo.open .mb2')||a.closest('#pg-session')||a.closest('.tp.open .tp-sh'),hd=c&&c.querySelector('.sh-h,.s-top');
          if(hd){var hb=hd.querySelector('button')||hd,q=hb.getBoundingClientRect();if(q.top<top+SU-1||q.bottom>bot)o.push('testata fuori ('+Math.round(q.top)+')');}
          // v52: il pannello + e − saliva sopra la tastiera con un transform e l'iPhone disegnava il cursore dove il campo
          // era prima (sotto il riquadro). Un campo attivo non deve avere sopra di se' nessun transform (l'iPhone non ci
          // sposta il cursore); il foglio o pannello fisso che lo contiene sta sopra la tastiera (kb-vv) e ci arriva fino in fondo
          for(var x=a;x&&x!==document.body;x=x.parentElement){var tr=getComputedStyle(x).transform;
            if(tr&&tr!=='none'&&tr!=='matrix(1, 0, 0, 1, 0, 0)'){o.push('campo spostato con transform ('+(x.id||x.className)+': '+tr+')');break;}}
          var f=a.closest('.mo.open,.tp.open');
          if(f){if(!f.classList.contains('kb-vv'))o.push('foglio non messo sopra la tastiera');
            var sh=f.querySelector('.tp-sh,.mb2'),sb=sh&&sh.getBoundingClientRect().bottom;if(sh&&Math.abs(sb-bot)>2)o.push('foglio staccato dalla tastiera ('+Math.round(sb)+' invece di '+Math.round(bot)+')');}
          return o.join('; ');'''
        # ── 2. pannello + e −: tocchi veloci sullo stesso pulsante, come nella segnalazione ──
        if E("return !!_sess.esercizi[0].chiuso"): t.tocca('[data-a=toggle-es][data-ei="0"]')
        t.tocca('#set-row-0-0 input[data-kg]', 0.8)
        t.ok(E("return document.getElementById('pmpick').classList.contains('open')"), 'dito sul peso della serie 1: si apre il pannello + e −')
        t.ok(E("return document.activeElement.id==='pm-kg-in'&&__tastiera.aperta"), 'pannello: si apre pronto a scrivere il peso, con la tastiera')
        v = E(VIS, t.tel['su']); t.ok(v == '', 'pannello con la tastiera: campo in vista, niente transform, pannello sopra la tastiera %s' % v)
        t.foto(fp('pannello-tastiera'))
        # v55: il cursore di Safari restava indietro (foto di Rantu): testo e cursore del campo sono invisibili, quelli
        # disegnati dall'app (pm-eco) stanno dentro il riquadro
        CUR = '''var c=arguments[0],i=document.getElementById('pm-'+c+'-in'),k=document.querySelector('#pm-'+c+'-eco .pm-car'),b=document.getElementById('pm-'+c).getBoundingClientRect(),r=k.getBoundingClientRect(),s=getComputedStyle(i);
          return [s.caretColor,s.color,getComputedStyle(k).display,r.top>=b.top&&r.bottom<=b.bottom&&r.left>=b.left&&r.right<=b.right,document.getElementById('pm-'+c+'-eco').textContent];'''
        v = E(CUR, 'kg'); t.ok(v[0] == 'rgba(0, 0, 0, 0)' and v[1] == 'rgba(0, 0, 0, 0)' and v[2] == 'block' and v[3] and v[4] != '', 'peso: cursore disegnato dentro il riquadro, quello di Safari invisibile %s' % v)
        k0 = E('return _pm.kg')
        piu = Q('#pm-kg-p'); x, y = t.centro(piu)
        for _ in range(6): t.gesto([(x, y)]); W(0.12)   # sei tocchi in meno di un secondo
        W(0.3)
        t.ok(abs(E('return _pm.kg') - (k0 + 15)) < 1e-6 and E("return document.getElementById('pmpick').classList.contains('open')"),
             'sei tocchi veloci su +: +15 kg (2,5 x 6), nessun tocco perso, pannello aperto (%s -> %s)' % (k0, E('return _pm.kg')))
        t.ok(E("return document.activeElement.id==='pm-kg-in'&&__tastiera.aperta"), 'i tocchi su + non chiudono la tastiera (il pannello non si sposta sotto il dito)')
        t.ok(E("return getComputedStyle(document.getElementById('pm-kg-p')).touchAction") == 'manipulation', 'pulsanti + e −: niente zoom col doppio tocco')
        meno = Q('#pm-rep-m'); x, y = t.centro(meno); r0 = E('return _pm.rep')
        for _ in range(3): t.gesto([(x, y)]); W(0.1)
        W(0.3); t.ok(E('return _pm.rep') == r0 - 3, 'tre tocchi veloci su − delle ripetizioni: −3 (%s -> %s)' % (r0, E('return _pm.rep')))
        t.scrivi(Q('#pm-kg-in'), '62,5'); W(0.3)
        t.foto(fp('pannello-scritto'))
        t.chiudi_tastiera(); W(0.6)   # ✓ sopra la tastiera dell'iPhone: il campo si lascia
        t.ok(E("return _pm&&_pm.kg===62.5&&document.activeElement.id==='pm-rep-in'&&__tastiera.aperta"), '✓ dopo il peso (62,5): si scrivono le ripetizioni, tastiera aperta')
        v = E(VIS, t.tel['su']); t.ok(v == '', 'ripetizioni con la tastiera: campo in vista, niente transform, pannello sopra la tastiera %s' % v)
        v = E(CUR, 'rep'); t.ok(v[2] == 'block' and v[3], 'ripetizioni: cursore dentro il riquadro %s' % v)
        t.scrivi(Q('#pm-rep-in'), '9'); t.chiudi_tastiera(); W(0.8)
        t.ok(E("return !document.getElementById('pmpick').classList.contains('open')&&_sess.esercizi[0].serie[0].completata===true&&_sess.esercizi[0].serie[0].peso===62.5&&_sess.esercizi[0].serie[0].rep==='9'"),
             '✓ dopo le ripetizioni: pannello chiuso, serie 1 = 62,5 × 9 segnata')
        # pannello senza tastiera (chiusa senza ✓, per esempio con il gesto in basso): ogni comando si tocca
        t.tocca('#set-row-0-1 input[data-kg]', 0.8)
        E("_pmZitto=true;document.activeElement.blur();_pmZitto=false"); W(0.6)
        t.foto(fp('pannello'))
        t.raggiungibili('pannello + e −')
        t.tocca('#pm-ok', 0.8)
        t.ok(E('return _sess.esercizi[0].serie[1].completata===true'), 'Fine: serie segnata')
        E("var s=_sess.esercizi[0].serie[1];s.completata=false;s.peso='';s.rep='';renderSessionPage()"); W(0.3)   # per i gesti qui sotto
        # v55: pulsante grande "Avanti: ripetizioni" (la tastiera resta aperta), poi "Segna la serie"
        t.tocca('#set-row-0-1 input[data-kg]', 0.8)
        t.ok(E("var b=document.getElementById('pm-av');return !b.hidden&&b.textContent==='Avanti: ripetizioni'"), 'con il peso da scrivere: pulsante "Avanti: ripetizioni"')
        t.scrivi(Q('#pm-kg-in'), '70'); t.tocca('#pm-av', 0.6)
        t.ok(E("return _pm&&_pm.kg===70&&document.activeElement.id==='pm-rep-in'&&__tastiera.aperta&&document.getElementById('pm-av').textContent==='Segna la serie'"),
             'Avanti: peso 70, si scrivono le ripetizioni con la tastiera aperta; il pulsante diventa "Segna la serie"')
        v = E(VIS, t.tel['su']); t.ok(v == '', 'con il pulsante Avanti: tutto in vista sopra la tastiera %s' % v)
        t.foto(fp('pannello-avanti'))
        t.scrivi(Q('#pm-rep-in'), '7'); t.tocca('#pm-av', 0.8)
        t.ok(E("var s=_sess.esercizi[0].serie[1];return !document.getElementById('pmpick').classList.contains('open')&&s.completata===true&&s.peso===70&&s.rep==='7'"), 'Segna la serie: 70 × 7 segnata, pannello chiuso')
        E("var s=_sess.esercizi[0].serie[1];s.completata=false;s.peso='';s.rep='';renderSessionPage()"); W(0.3)
        t.errori('pannello')

        # ── 3. gesti col dito, con le regole di iOS ──
        # serie: dito verso destra = fatta
        if E("return !!_sess.esercizi[0].chiuso"): t.tocca('[data-a=toggle-es][data-ei="0"]')
        E("var s=_sess.esercizi[0].serie[1];s.peso=80;s.rep='8';renderSessionPage()"); W(0.4)
        x, y = t.centro(Q('#set-row-0-1 .set-n'))
        r = t.trascina(x, y, 110, 4, passi=10)
        t.ok(E('return _sess.esercizi[0].serie[1].completata===true'), 'dito verso destra su una serie: fatta %s' % r)
        # allenamento: il dito verso l'alto fa scorrere la pagina (non la riduce, non segna nulla)
        E("document.getElementById('pg-session').scrollTop=0"); W(0.2)
        r = t.trascina(w / 2, h * 0.75, 0, -260, passi=10)
        t.ok(r.get('scorso') and E("return document.getElementById('pg-session').scrollTop") > 100 and E("return document.getElementById('pg-session').classList.contains('on')"),
             'dito verso l\'alto nell\'allenamento: la pagina scorre (%s px)' % E("return document.getElementById('pg-session').scrollTop"))
        # in cima, dito verso il basso = l'allenamento si riduce; un tocco sulla capsula lo riapre
        E("document.getElementById('pg-session').scrollTop=0"); W(0.3)
        x, y = t.centro(Q('#pg-session .s-top .s-title, #pg-session .s-top'))
        r = t.trascina(w / 2, y + 40, 0, 260, passi=12)
        W(0.5); t.ok(not E("return document.getElementById('pg-session').classList.contains('on')") and E('return !!_sess') and r.get('primoMove') is True,
                     'in cima, dito verso il basso: l\'allenamento si riduce (deciso al primo movimento) %s' % r)
        t.foto(fp('ridotto')); t.tocca('#sess-mini', 1.0)
        t.ok(E("return document.getElementById('pg-session').classList.contains('on')"), 'tocco sulla capsula: l\'allenamento si riapre')
        E("minimizeSession()"); W(0.6)
        # Impostazioni: dentro una sezione il dito dal bordo sinistro torna all'elenco; dal titolo in giu' si chiude
        E("openSettings('allenamento')"); W(0.8)
        mb = E("var r=document.querySelector('#mo-settings .mb2').getBoundingClientRect();return [r.left,r.top]")
        t.trascina(mb[0] + 6, h * 0.55, w * 0.6, 2, passi=12)
        t.ok(E("var m=document.getElementById('mo-settings');return m.classList.contains('open')&&!m.classList.contains('set-sub')"), 'Impostazioni, dal bordo sinistro verso destra: si torna all\'elenco')
        x, y = t.centro(Q('#mo-settings .sh-t'))
        t.trascina(x, y, 0, 300, passi=12)
        t.ok(not E("return document.getElementById('mo-settings').classList.contains('open')"), 'Impostazioni, dal titolo verso il basso: si chiudono')
        # foglio con modifiche non salvate: chiuso col dito chiede prima
        E("openSettings('profilo')"); W(0.7); n = Q('#set-nome'); t.tocca(n); t.svuota(n); t.scrivi(n, 'Nuovo'); t.chiudi_tastiera()
        E("setPnl('')"); W(0.5); x, y = t.centro(Q('#mo-settings .sh-t'))
        t.trascina(x, y, 0, 300, passi=12)
        t.ok(E("return document.getElementById('mo-settings').classList.contains('open')&&document.getElementById('mo-choice').classList.contains('open')&&document.getElementById('choice-title').textContent==='Ignorare le modifiche?'"),
             'modifiche non salvate, foglio chiuso col dito: prima chiede')
        t.foto(fp('ignora-modifiche'))
        E("closeMo();closeMo();"); W(0.5)
        # Home: tenere premuto un widget = modifica (tremano), "Fine" per uscire
        E("go('home')"); W(0.7)
        x, y = t.centro(Q('#home-widgets .wg .wg-in'))
        t.gesto([(x, y, 0), (x, y, 700)]); W(0.6)
        t.ok(E("return document.body.classList.contains('home-edit')"), 'Home: tenendo premuto un widget si entra in modifica')
        t.foto(fp('home-modifica'))
        E("homeEdit(false)"); W(0.4)
        t.errori('gesti')

        # ── 4. tastiera: il campo e la testata restano in vista, sopra la tastiera e sotto la barra di stato ──
        def tastiera(sel, dove, prima=None):
            if prima: E(prima); W(0.8)
            # il campo si tocca quando e' in basso nello schermo: e' li' che Safari sposta la pagina per mostrarlo
            el = Q(sel); t.centro(el, 'end')
            sotto = E('return arguments[0].getBoundingClientRect().bottom+12>innerHeight-__tastiera.alta', el)
            t.tocca(el, 0.6, 'end')
            # campo che la tastiera coprirebbe: Safari deve spostare la parte visibile (e' il caso che metteva le testate
            # sotto la barra di stato); un foglio corto su un telefono alto lascia il campo sopra la tastiera
            if sotto: t.ok(E('return visualViewport.offsetTop') > 0, '%s: il caso difficile, Safari sposta la parte visibile per mostrare il campo (di %s px)' % (dove, E('return visualViewport.offsetTop')))
            v = E(VIS, t.tel['su'])
            t.ok(v == '', 'tastiera aperta, %s: campo e testata in vista %s' % (dove, v))
            t.foto(fp('tastiera-' + dove.split()[0].lower()))
            t.chiudi_tastiera()
        tastiera('#set-peso-obiettivo', 'Profilo (peso obiettivo)', "openSettings('profilo')"); E("closeMo()"); W(0.5)
        tastiera('#set-passo', 'Passo del peso (Impostazioni › Allenamento › Inserimento rapido)', "S.settings.seriePiuMeno=true;openSettings('al-serie')"); E("closeMo()"); W(0.5)
        tastiera('#es-note', 'esercizio (nota, in fondo al foglio)', "openEsercizio('g1','e1')"); E("closeMo()"); W(0.5)
        E("restoreSession()"); W(0.8)
        E("var e=_sess.esercizi.length-1;if(_sess.esercizi[e].chiuso)toggleEs(e)"); W(0.5)
        S0 = "S.settings.seriePiuMeno=false;renderSessionPage()"
        E(S0); W(0.4)
        ul = E("return _sess.esercizi.length-1")
        tastiera('#set-row-%d-2 input[data-kg]' % ul, 'allenamento (ultima serie in fondo)')
        E("minimizeSession()"); W(0.6)
        tastiera('#storico-detail-content .det-in[data-c=peso]', 'Storico › Modifica', "go('storico');openStoricoDetail('s0');sdModifica()"); E("closeMo()"); W(0.5)
        # rotelle del recupero, scrivendo i minuti (stesso caso del pannello + e −: pannello dal basso con un campo)
        E("openSettings('allenamento');msApri(document.querySelector('#set-rest-pick .ms-btn'))"); W(0.8)
        E("_tpScrivi(document.getElementById('tp-m'))"); W(0.8)
        v = E(VIS, t.tel['su']); t.ok(v == '', 'tastiera aperta, rotelle del recupero (minuti scritti a mano): campo in vista, niente transform, pannello sopra la tastiera %s' % v)
        t.foto(fp('tastiera-rotelle')); t.chiudi_tastiera(); E("try{_tpChiudi();closeMo();}catch(e){}"); W(0.5)
        t.errori('tastiera')

        # ── 5. sfondo fermo: con un foglio, un pannello o un avviso aperto il dito non fa scorrere la pagina dietro ──
        # (segnalazione: Impostazioni aperte sull'elenco delle categorie, il dito muoveva la pagina sotto). Come iOS: il
        # dito scorre la prima parte che puo' scorrere sotto di lui; se non ce n'e' nessuna, la pagina (wk.py, scorrevole)
        E("try{_tpChiudi();closeMo();closeMo();}catch(e){}"); W(0.3)
        E("go('progressi')"); W(0.8)
        alta = E("return document.scrollingElement.scrollHeight-innerHeight")
        t.ok(alta >= 120, 'sfondo: la pagina sotto (Progressi) scorre di %d px, la prova ha senso' % alta)
        def fermo(dove, apri, punti, dentro=None):
            E("try{_tpChiudi();closeMo();closeMo();}catch(e){}"); W(0.4)
            E("scrollTo(0,%d)" % (alta // 2)); W(0.3)
            if apri: E(apri); W(0.8)
            for nome, (x, y, dy) in punti.items():
                E("scrollTo(0,%d)" % (alta // 2)); W(0.2)   # a meta': la pagina potrebbe scorrere sia in su sia in giu'
                y0 = E("return scrollY")
                p = E(x) if isinstance(x, str) else None
                xx, yy = (p[0], p[1]) if p else (x, y)
                if dentro: E("var e=document.querySelector(arguments[0]);if(e)e.scrollTop=0", dentro)
                d0 = E("var e=document.querySelector(arguments[0]);return e?e.scrollTop:0", dentro) if dentro else 0
                r = t.trascina(xx, yy, 0, dy, passi=10); W(0.2)
                y1 = E("return scrollY")
                t.ok(y1 == y0, 'sfondo fermo, %s, %s: la pagina dietro non si muove (%s -> %s)%s' % (dove, nome, y0, y1, '' if y1 == y0 else ' %s' % r))
                if dentro and dy < 0:
                    d1 = E("var e=document.querySelector(arguments[0]);return e?e.scrollTop:0", dentro)
                    t.ok(d1 > d0, 'sfondo fermo, %s, %s: scorre il foglio (%s -> %s)' % (dove, nome, d0, d1))
        CEN = "var e=document.querySelector('%s');var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+Math.min(r.height/2,40)]"
        su, w, h = t.tel['su'], t.tel['w'], t.tel['h']
        fermo('Impostazioni (elenco delle categorie)', "openSettings()", {
            'dito in su sull’elenco': (CEN % '#set-main [data-id=allenamento]', 0, -200),
            'dito in su sulla testata': (CEN % '#mo-settings .sh-t', 0, -150),
            'dito sul velo sopra il foglio, in su': (w // 2, su + 12, -40),
            'dito sul velo sopra il foglio, in giu’': (w // 2, su + 12, 60)})
        t.ok(E("return document.getElementById('mo-settings').classList.contains('open')"), 'sfondo fermo: le Impostazioni restano aperte')
        fermo('Impostazioni › Inserimento rapido (pagina che scorre)', "S.settings.seriePiuMeno=true;openSettings('al-serie')", {
            'dito in su': (CEN % '#set-p-al-serie .cells', 0, -220)}, dentro='#mo-settings .mb2')
        E("var m=document.querySelector('#mo-settings .mb2');m.scrollTop=m.scrollHeight"); W(0.3)
        y0 = E("return scrollY"); x, y = E(CEN % '#mo-settings .sh-t'); t.trascina(x, y + 120, 0, -200, passi=10)
        t.ok(E("return scrollY") == y0, 'sfondo fermo, Impostazioni › Inserimento rapido in fondo: il dito in su non passa alla pagina dietro')
        fermo('rotelle del recupero', "openSettings('allenamento');msApri(document.querySelector('#set-rest-pick .ms-btn'))", {
            'dito in su sulla testata': (CEN % '#tpick .sh-t', 0, -150)})
        fermo('avviso', "confirmDel('Eliminare?','Prova dello sfondo.',function(){})", {
            'dito in su sull’avviso': (CEN % '#mo-confirm .alert', 0, -150),
            'dito in su sul velo': (w // 2, su + 12, -60)})
        fermo('allenamento con gli esercizi chiusi', "restoreSession();_sess.esercizi.forEach(function(x){x.chiuso=true});renderSessionPage()", {
            'dito in su': (CEN % '#sess-es-0', 0, -150)})
        E("minimizeSession()"); W(1.2)   # capsula ferma al suo posto (finita l'animazione)
        fermo('capsula dell\u2019allenamento ridotto', None, {'dito in su sulla capsula': (CEN % '#sess-mini', 0, -30)})
        E("restoreSession()"); W(0.6); E("minimizeSession()"); W(0.6)
        E("try{_tpChiudi();closeMo();closeMo();}catch(e){}"); W(0.3)
        fermo('barra in basso', None, {'dito in su sulla barra': (CEN % '.bot-nav', 0, -150)})
        # il cursore del volume (Suono e notifiche) si trascina: il dito non va fermato
        E("try{_tpChiudi();closeMo();closeMo();}catch(e){}"); W(0.4); E("openSettings('notifiche')"); W(0.8)
        E("document.getElementById('set-timer-volume').scrollIntoView({block:'center'})"); W(0.3)
        x, y = E("var r=document.getElementById('set-timer-volume').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]")
        bersaglio = E("var e=document.elementFromPoint(arguments[0],arguments[1]);return e&&e.id", x, y)
        r = t.trascina(x - 30, y, 60, 0, passi=10)
        t.ok(bersaglio == 'set-timer-volume' and r and r.get('primoMove') is False,
             'sfondo fermo: il cursore del volume si trascina, il dito non è fermato (%s, %s)' % (bersaglio, r and r.get('primoMove')))
        E("try{_tpChiudi();closeMo();closeMo();}catch(e){}"); W(0.3)
        t.errori('sfondo fermo')

        # ── 6. ogni schermata: niente fuori schermo, ogni comando si tocca (barre del telefono comprese), foto ──
        E("S.settings.seriePiuMeno=true;go('home')"); W(0.6)
        for pg, js in [('home', "go('home')"), ('scheda', "go('scheda')"), ('storico', "go('storico')"), ('progressi', "go('progressi')"),
                       ('storico-dettaglio', "go('storico');openStoricoDetail('s0')"), ('peso', "go('peso')"),
                       ('impostazioni', "openSettings()")] + [('imp-' + c, "openSettings('%s')" % c) for c in
                       ['profilo', 'profili', 'home', 'allenamento', 'al-recupero', 'al-serie', 'al-esercizi', 'scheda', 'notifiche', 'aspetto', 'esercizi', 'account', 'backup']] + [
                       ('esercizio', "openEsercizio('g1','e1')"), ('allenamento', "restoreSession()")]:
            E("try{closeMo();closeMo();}catch(e){}"); W(0.3)
            try: E(js)
            except Exception as ex: t.ok(False, '%s: non si apre (%s)' % (pg, str(ex)[:80])); continue
            W(0.9); t.fuori(pg); t.raggiungibili(pg); t.foto(fp(pg))
            if pg == 'allenamento': E("minimizeSession()"); W(0.6)
        t.errori('schermate')

        # ── 7. app chiusa e riaperta (come chiuderla dal multitasking): dati e allenamento in corso ci sono ancora ──
        E("restoreSession()"); W(0.6)
        n0 = E("return S.sessioni.length"); fatte = E("return _sess.esercizi[0].serie.filter(function(s){return s.completata}).length")
        t.chiudi_browser(); t.avvia(pulisci=False); t.apri(); W(1)
        t.ok(E("return S.sessioni.length") == n0 and E("return S.settings.nome") == 'Prova', 'riaperta: i dati ci sono ancora')
        t.ok(E("return !!document.getElementById('recovery-banner')"), 'riaperta: "Allenamento interrotto" con Riprendi')
        t.foto(fp('riaperta')); t.raggiungibili('riaperta, avviso di ripresa')
        t.tocca('#rec-yes', 1.0)
        t.ok(E("return !!_sess&&_sess.esercizi[0].serie.filter(function(s){return s.completata}).length") == fatte, 'Riprendi: l\'allenamento torna con le %d serie fatte' % fatte)
        t.errori('riapertura')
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
