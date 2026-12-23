# GymBoard — istruzioni per chi lavora a questo progetto (anche Claude in una nuova chat)

App web personale per l'allenamento in palestra, usata **su iPhone** come app installata dalla schermata Home
(PWA). Pubblicata con GitHub Pages: https://lrantucci52.github.io/Palestra/Palestra.html
(anche dall'indirizzo corto https://lrantucci52.github.io/Palestra/: `index.html` rimanda a `Palestra.html`).
Struttura dei file, pubblicazione e notifiche: vedi `README.md`. Qui: come lavorare, regole, trappole note.

## Come lavorare con l'utente
- Rispondere **in italiano**, semplice e **non prolisso**; spiegare passo passo solo quando serve.
  L'utente non programma: niente gergo, niente comandi da eseguire da parte sua (usa Windows e iPhone, nessun Mac).
- Grafica = priorita' assoluta: **stile Apple, minimal, pulito**, coerente con il resto dell'app (fogli iOS,
  elenchi raggruppati, interruttori, menu, rotelle). Controllare sempre chiaro **e** scuro, a **390 e 320 px**.
- Partire **sempre dalla soluzione piu' semplice** che fa il lavoro. Non cambiare cose non richieste (bug a parte).
- Se una richiesta e' ambigua: **chiedere** (domanda breve con opzioni), poi fare.
- **Prima di pubblicare: rivedere il codice e far girare tutti i controlli** (`tests/esegui.sh`). Mai pubblicare
  con test falliti. Se un test fallisce, capire **perche'** (app o test?) prima di toccare qualcosa.
- Pareri e voti **onesti e realistici**, senza assecondare.
- Serie, drop e riscaldamento: l'app **non scrive mai valori al posto dell'utente**. I numeri in grigio (peso
  dell'ultima volta, ripetizioni previste) sono solo suggerimenti; una serie segnata senza scrivere nulla vale
  **0 kg e 0 ripetizioni** (`_zeroSeVuota`).
- Testi: apostrofo tipografico (’) e virgolette “ ”, mai quelli dritti; contrasto almeno **4,5:1** in chiaro e in scuro (eccezioni volute:
  giorni futuri del calendario, rosso di Elimina nello scuro = rosso Apple). Durate scritte con `fmtDur` ("45 s", "1:30", "2 min").
- Impostazioni (categorie: Profilo; Profili (v57); Home, Allenamento, Scheda e settimana, Suono e notifiche, Aspetto; Esercizi e prese,
  Account, Backup, Guida; dalla v50 "Scheda e settimana" e' separata da Allenamento, che era troppo lunga; dalla v65 Allenamento
  tiene in vista 4-5 opzioni e il resto sta in tre pagine dentro: Recupero, Inserimento rapido, Apertura esercizi, `SET_SU`): nell'elenco delle categorie **solo i nomi**, nessun valore accanto (farebbe pensare che dentro ci sia
  solo quello).
- Nuove opzioni: spesso l'utente le vuole **attivabili nelle Impostazioni**; le cose che cambiano la scheda
  durante l'allenamento si confermano a fine allenamento ("Da tenere nella scheda").

## Regole fisse
- Il repository e' **pubblico**: niente dati personali (schede vere, allenamenti, pesate, canale ntfy, email),
  niente chiavi. La chiave privata VAPID del server **non va mai** nel repository; i token Cloudflare non si
  scrivono in chat.
- Si lavora sul ramo di sviluppo indicato dalla sessione; l'app si pubblica unendo la richiesta (PR) nel ramo di GitHub Pages.
- **Ogni pubblicazione: versione +1** in `sw.js` (`var V`) **e** in tutti i `?v=` di `Palestra.html` (34 punti: 7 css + 27 js),
  e aggiornare il numero d'esempio in `README.md` (`tests/t_struttura.js`, dentro `lint.sh`, controlla tutti e tre). Sull'iPhone l'aggiornamento arriva alla seconda apertura;
  la versione in uso si legge in fondo alle Impostazioni.
- Il server (`server/`, Cloudflare Worker: notifiche e account) si ripubblica solo se serve davvero (lo incolla l'utente dal
  pannello Cloudflare): l'app deve sempre funzionare anche con il server di prima, e il server con l'app di prima.

## Controlli (cartella `tests/`)
- `tests/esegui.sh` = giro completo (circa 20 minuti; `--insieme` = quattro prove alla volta, circa 7: una non superata si rifa' da sola); `--tutto` aggiunge le prove lunghe (ntfy ~15 min). Finisce con
  "FINE: TUTTO VERDE" (uscita 0) o "FINE: NON SUPERATE: ..." (uscita 1; anche una prova senza la riga del risultato).
  `tests/lint.sh` = solo ESLint + html-validate + `t_struttura` (pochi secondi: lanciarlo dopo ogni modifica). Servono node con **playwright** (e Chromium) e python3.
- Un test per area: `t_final` (giro generale), `t_struttura` (senza browser: elenchi dei file, versioni, indirizzi esterni nella CSP, regole della struttura; anche `node tests/t_struttura.js <altra copia>`), `t_home`, `t_widget` (widget della Home), `t_apertura` (esercizi aperti,
  pillola dell'ultimo peso), `t_backup`, `t_bkcifrato`, `t_worker` (server delle notifiche, in locale), `t_sync` (account e sincronizzazione: server con D1 finto
  `d1_finto.js` su `node:sqlite`, app su due dispositivi collegati allo stesso server simulato), `t_novita` (schermata delle novita' v57, ultima pagina del
  benvenuto, backup con l'account), `t_circuito`, `t_fogli` (fogli chiusi col dito, avviso modifiche non salvate), `t_indietro` (Impostazioni: indietro col dito; fogli e allenamento con la tastiera), `t_revisione` (correzioni v47: obiettivo nell'allenamento, memoria piena su pesate e Storico, grafici con due allenamenti nello stesso giorno, recupero e Impostazioni; v48: singolari con 1, elenco esercizi/prese tutto visibile), `t_esterno` (v48, dal controllo esterno della v47: memoria piena su
  ogni salvataggio, due finestre, "8.5" nelle ripetizioni, ora degli allenamenti, conteggi dei grafici, password annullata, ripristino,
  colori e Tab nei fogli, sincronizzazione per giorni, uscita durante la sincronizzazione, Unisci con dati cambiati), `t_modifica` (v49: Modifica di un allenamento salvato nello Storico), `t_rapide` (v50: Copia dall'ultima volta, pulsanti + e −, tasto ,5), `t_guida` (v52: esempi ⓘ delle Impostazioni, Guida con ricerca e collegamenti, Storico › Note), `t_profili` (v57: profili e livelli: dati di prima invariati, separazione, impostazioni del telefono, Principiante, Passa i dati, Elimina, "Chi si allena?", bozza di un altro profilo, backup, sincronizzazione, spiegazione di Avanzato), `t_segna` (v59: Tasto Segna la serie nel pannello), `t_passo` (v60: passo del peso per esercizio), `t_stretch` (v61: stretching nella scheda, in allenamento, riepilogo, Storico, CSV), `t_schema` (v63: "Ultima volta" con lo stesso schema serie × ripetizioni, anche da altri giorni), `t_v64` (v64: una prova per ogni correzione della revisione della v63: avvisi chiusi fuori o con Esc, serie 1-30, massimale unico, −15 a zero, trascinamento, backup manomesso, ripristino con allenamento interrotto, dati salvati), `t_v65` (v65: un blocco per ognuno dei 12 punti "app piu' semplice", con un server delle notifiche finto), `t_v66` (v66: numero o intervallo nelle ripetizioni, recupero scritto, campi vuoti, commenti disattivabili, dati di prima), `t_v67` (v67: la Scheda un giorno alla volta: riquadri, foglio del giorno, "Salva e aggiungi un altro", Annulla che rimette tutto, memoria piena, due finestre, dito, altro profilo), `t_testi` (v66: in ogni schermata di `schermate.js`, a 390 e 320 px, chiaro e scuro, anche con il testo grande: parole, esempi e menu interi, contrasto, comandi piccoli; una schermata nuova va aggiunta in `schermate.js`), `t_tenere` (v64: "Da tenere nella scheda" chiede ogni modifica: ordine col dito vero, ogni campo della matita, nota, superset, circuiti), `t_incorsa` (v63: esercizi, cardio e stretching aggiunti durante l'allenamento, "Tieni nella scheda", "Tieni tutte", Togli dall'allenamento), `t_v54` (v54: pesi con due decimali, obiettivo della Scheda dal record, menu e riscaldamento nei fogli, esercizio aggiunto in allenamento con l'Ultima volta, scorrimento sulle serie, "Modifica il numero"), `t_controllo49` (v50, dal controllo esterno della v49: Modifica e Impostazioni con due finestre, "80,5", record e allenamenti uniti dalla sincronizzazione, salvataggio durante la sincronizzazione, ripristino, Annulla dopo una correzione), `t_corpo` (corpo libero, Salva nelle categorie, "+" della Scheda), `t_superset` (recupero nei superset: tutti
  gli ordini, con i drop), `t_dati` (protezione dei dati: memoria piena, nome/presa, Unisci, due finestre, serie tolte), `t_primo` (prima apertura
  vuota, dati illeggibili), `t_benvenuto` (schermata di benvenuto: solo ai nuovi, pagine, Salta), `t_azzera` (Cancella tutti i dati, ripristino dal
  benvenuto, record dopo aver tolto un allenamento, programma con Annulla, bozze vecchie, ripristino con memoria piena o file
  rovinato, numeri delle righe su una riga), `t_spunta` (spunta automatica, ultima volta da altri programmi), `t_audit` (correzioni v41 dal controllo in WebKit: kg
  cancellato resta vuoto, spunta tolta a mano che non torna da sola, "nuovo record" solo se batte un peso gia' fatto, "+kg" nel
  riepilogo, recupero dell'esercizio nella barra, backup cifrato rovinato sullo stesso telefono), `t_report` (correzioni v39: password e backup con memoria piena, Cancella tutti i
  dati che dice il vero, bozza non sovrascritta/salvata due volte, stesso giorno, obiettivo, massimale, CSV), `t_peso`, `t_giorni` (scheda), `t_recupero` (rotelle,
  barra del recupero, chiusura automatica), `t_eschiudi`, `t_unoalla` (un esercizio aperto alla volta, riquadri dell'Ultima volta), `t_aggiunte`, `t_ultima`, `t_pull`, `t_foto`, `t_xss`
  (sicurezza), `t_sicurezza` (v58: lista dei posti ammessi, parametri della password dal server e del backup, CSV senza formule e per Excel in italiano), `t_sri` (Chart.js dentro l'app), `t_layout` (niente fuori schermo), `t_monkey` (1400 tocchi casuali), `t_sw`/`t_swpush`
  (service worker su http), `t_push` (server delle notifiche simulato), ecc.
- **Pulizie e ristrutturazioni**: confronto pixel per pixel prima/dopo con `p_snap.js` + `p_cmp.py`
  (fotografare 2 volte la versione di partenza: una fascia di 30 px in cima ai fogli delle Impostazioni varia
  da sola; conta come cambiata solo una schermata diversa da **entrambe** le foto di riferimento).
  `css_inutili.py` trova (e con `--scrivi` toglie) le classi CSS non usate da nessuna parte.
  Con copie di prima della v64 (Chart.js dal cdn) `p_snap.js` e `p_uguale.js` danno loro il file dei grafici.
  Codice spostato tra file: `node tests/p_uguale.js <copia di prima> <copia di dopo>` prova che le istruzioni sono le stesse
  e che nell'app caricata ogni funzione e variabile globale e la memoria sono identiche (usato per la v58).
- Trappole dei test:
  - i test caricano Playwright da `tests/pw.js` (non `require('playwright')`): ogni contesto parte con la schermata delle
    novita' gia' vista (`gymboard-novita`), altrimenti coprirebbe l'app a chi ha dati; un test nuovo usi `require('./pw')`;
  - con `file://` Chromium a volte **perde la memoria locale ricaricando la pagina**: per "riaprire l'app"
    usare `S=null;load();...` oppure `_checkRecovery()`, non `pg.reload()` (tranne `t_sw`, che usa http);
  - due finestre con `file://`: Chromium a volte da' alla seconda pagina una memoria tutta sua; `t_dati` le apre su un indirizzo
    http finto (`http://gymboard.test`, servito dai file con `route`);
  - non lanciare due giri di test insieme e non fotografare mentre girano: i tempi saltano;
  - dopo un trascinamento l'app ignora i tocchi per 0,7 s (`_sdBlockClick`): aspettare prima di toccare;
  - Niente "W" sulle serie di lavoro e niente timer nella scheda dell'esercizio (v42): il riscaldamento si aggiunge da
    "Aggiungi serie", il recupero sta solo nella barra in alto.
  - "Aggiungi serie" ora apre una scelta (Serie / Serie di riscaldamento); il recupero predefinito si
    sceglie con le rotelle (`msApri`), non con un `<select>`.
  - **WebKit (iPhone) e Chromium non sono uguali**: ridisegnando la pagina, il campo attivo tolto **non** manda `change`
    ne' `focusout` in WebKit (Chromium si'); su iPhone un tocco su un pulsante con la tastiera aperta puo' lasciare il
    campo attivo: il codice deve andare bene in tutti e due i casi. `t_audit` imita WebKit fermando quegli eventi durante
    `renderSessionPage`. La virgola: dalla v50 i campi dei pesi sono di testo (`type="text" data-dec inputmode="decimal"`),
    perche' in Chromium (Android, computer) un campo numerico perdeva la virgola ("80,5" = 805). `data-dec`: solo cifre e
    un separatore, due decimali (`_numIn`, da avvio.js a ogni tasto); si legge con `_numVal` (virgola o punto) e si
    scrive con `_kgIn` (62.5 -> "62,5"). Un nuovo campo di peso va fatto cosi', mai `type="number"`.
  - Prova con il vero motore di Safari (WebKitGTK, nel container): `tests/webkit/prepara.sh` (una volta per sessione, ~2 min)
    e poi `tests/webkit/insieme.sh` (tutte le otto prove, ognuna isolata, circa 12 minuti; o i nomi di quelle volute). Una a mano:
    `python3 tests/webkit/t_webkit.py` (320 x 568, app installata, tastiera italiana: benvenuto, scheda da zero,
    "62,5" cifra per cifra, spunta automatica, kg cancellato, corpo libero, Modifica nello Storico con "60,5", niente fuori schermo). Non insieme a
    `esegui.sh`. Account in WebKit: `python3 tests/webkit/t_webkit_sync.py` (cifratura e compressione, novita', crea e accedi scrivendo, Unisci i dati,
    server locale `srv_sync.mjs`). `gbrowser.py` = finestra senza barre (PyGObject, `python3.12`). Le rotelle 3D si vedono storte nel disegno
    di WebKitGTK senza scheda grafica (le misure sono giuste: non e' un difetto dell'app).
    `tests/webkit/wk.py` (v51) = base comune che imita l'iPhone in WebKitGTK: dito (touchstart/move/end con le regole di iOS:
    si decide al primo touchmove, poi scorre; tocco fermo = clic vero), matchMedia (hover:none, pointer:coarse, standalone),
    tastiera (visualViewport piu' corto, spostato come Safari), barra di stato e barra della Home (safe-area), iPhone SE
    320x568 x2 e iPhone 15 393x852 x3, chiaro/scuro; `raggiungibili()` = ogni comando si porta in vista e si tocca;
    `foto()` con barre e tastiera disegnate. Prova: `t_webkit_iphone.py` (zoom, pannello + e −).
    **Con la tastiera aperta** (Rantu, 2026-12-22: controllare sempre i difetti visivi con la tastiera): `wk.VIS` = campo e testata in
    vista, foglio attaccato alla tastiera; `t_webkit_scheda.py` (v66) prova ogni campo del foglio dell'esercizio e del circuito.
    `t_webkit_tastiera.py` (v66) tocca **ogni campo di ogni foglio e pagina** con la tastiera aperta (campo e testata in vista, foglio fino alla
    tastiera, dietro la tastiera il suo colore: `dietro()` di wk.py). Un foglio nuovo con campi va aggiunto li' (`FOGLI`).

## Mappa del codice (v58, divisa per area v68; righe circa)
In ordine di caricamento. Prima di cambiare qualcosa: leggere il file intero dell'area e cercare (grep) la funzione in tutti i
file, perche' le funzioni si chiamano da un file all'altro e dall'elenco dei comandi (`comandi.js`).
| File | Contiene | Test principali |
|---|---|---|
| `utils.js` (650) | conferme, icone, date, `fmtKg`/`fmtDur`, navigazione, fogli (`openMo`, `_moSegna`), rotelle, righe di numeri | quasi tutti |
| `dati.js` (250) | memoria, `load`/`save`/`salvaSicuro`, profili in memoria (`_profRadice`), Annulla | `t_dati`, `t_primo`, `t_azzera` |
| `peso.js` (280) | pagina Peso corporeo, 1RM e IMC (v68, prima in home.js) | `t_peso` |
| `home.js` (430) | Home a widget | `t_home`, `t_widget` |
| `scheda.js` (560) | Scheda: riquadri dei giorni, righe degli esercizi, cardio e circuiti nella scheda, programmi, riordino trascinando | `t_giorni`, `t_circuito`, `t_storico` |
| `scheda-giorno.js` (180) | foglio di un giorno (`openGiorno`, `saveGiorno`, `_gioIgnora`), Elimina giorno (v67) | `t_v67`, `t_giorni` |
| `scheda-esercizio.js` (560) | foglio dell'esercizio, uno solo per Scheda e allenamento (`_esApri`, `_esCampi`, `saveEsercizio`), opzioni avanzate, presa, ripetizioni per serie | `t_giorni`, `t_corpo`, `t_dati`, `t_v54` |
| `storico.js` (370) | Storico, dettaglio, Modifica (giorno, serie aggiunte e tolte), Note | `t_storico`, `t_modifica`, `t_v65` |
| `progressi.js` (420) | grafici, calendario, frequenza | `t_final`, `t_revisione` |
| `allenamento.js` (710) | sessione, serie, apertura esercizi, riscaldamento/drop/nota | `t_final`, `t_apertura`, `t_unoalla`, `t_aggiunte`, `t_superset` |
| `allenamento-cambi.js` (120) | cambiare un allenamento in corso: matita, esercizio aggiunto, Togli dall'allenamento | `t_incorsa`, `t_v65`, `t_tenere` |
| `allenamento-gesti.js` (190) | allenamento ridotto col dito, riordino in sessione | `t_mini`, `t_final`, `t_tenere` |
| `serie-rapide.js` (340) | Copia dall'ultima volta, pannello + e −, spunta automatica | `t_rapide`, `t_v54`, `t_spunta`, `t_audit`, WebKit |
| `da-tenere.js` (340) | "Da tenere nella scheda" (`_aggiunte`, `_applicaAggiunte`) | `t_tenere`, `t_incorsa` |
| `fine-allenamento.js` (240) | fine allenamento e salvataggio, bozza automatica, ripresa (`_checkRecovery`) | `t_report`, `t_esterno`, `t_azzera` |
| `circuiti.js` (250) | cardio e circuiti in allenamento, conto alla rovescia (`_tempo`) | `t_circuito`, `t_v65` |
| `stretching.js` (220) | stretching: riga e foglio nella Scheda, scheda in allenamento, spunte e conto alla rovescia (v61) | `t_stretch` |
| `recupero.js` (630) | timer, barra del recupero, schermo intero, suono | `t_recupero`, `t_audio` |
| `notifiche.js` (330) | notifiche: GymBoard e ntfy, avviso a telefono bloccato | `t_push`, `t_recupero`, `t_ntfy` |
| `impostazioni.js` (520) | Impostazioni (categorie, Salva; interruttori in `SET_SI_NO`), elenchi esercizi e prese, tema, installazione | `t_indietro`, `t_revisione`, `t_controllo49` |
| `backup.js` (600) | backup, promemoria, backup cifrato, CSV, Cancella tutti i dati, ripristino (`_bkRipristina`) e suo Annulla | `t_backup`, `t_bkcifrato`, `t_azzera` |
| `benvenuto.js` (130) | schermata di benvenuto | `t_benvenuto`, `t_primo` |
| `guida.js` (840) | esempi ⓘ e Guida | `t_guida` |
| `account.js` (760) | account, cifratura, sincronizzazione, Unisci i dati, novita' | `t_sync`, `t_novita`, `t_webkit_sync.py` |
| `profili.js` (410) | profili e livelli | `t_profili` |
| `comandi.js` (270) | elenco dei comandi: pulsanti (`COMANDI`, `data-a`) e campi (`CAMPI`, `data-ev`) (v68) | `t_struttura`, tutti |
| `avvio.js` (310) | eventi globali e avvio (sempre ultimo) | tutti |

## Trappole tecniche note (iPhone e codice)
- **Sfondo fermo (v52)**: iOS passa al documento un trascinamento su un foglio, velo o barra che non scorre, e
  `overflow:hidden` sul body non basta nell'app installata (bug WebKit 259568): `SOPRA` + controllo al primo `touchmove`
  in avvio.js. Test: `t_webkit_iphone.py` sezione 5.
- **Gesti su iPhone**: decidere al **primo** `touchmove` (con `preventDefault` su listener non passivo);
  se si aspettano alcuni pixel, iOS ha gia' iniziato il suo scorrimento e non restituisce il gesto.
  Sulle pagine che si trascinano: `overscroll-behavior:none`.
- **Zoom (v51)**: mai, in nessun punto (l'utente: il doppio tocco veloce su + e − ingrandiva la pagina). `*{touch-action:
  manipulation}` (css/01: su ogni elemento, perche' Safari riparte da capo dentro ogni parte che scorre; non metterlo
  altrove, i gesti col dito hanno i loro `none`/`pan-y`), viewport `maximum-scale=1,user-scalable=no`, `gesture*` e
  `dblclick` fermati (avvio.js), campi con il testo da 16 px in su. Test: `tests/webkit/t_webkit_iphone.py`.
- **Fogli (v51)**: il foglio sale e scende pieno; sfuma solo il velo (`.mo` con `background-color` e `visibility`, non
  `opacity`). L'allenamento sale dal basso anche iniziandolo o riprendendolo (`_sessScorri`). Animazioni da rivedere:
  fermarle con `document.getAnimations()` e fotografarle a tempi fissi (in `p_snap.js` i grafici restano fermi: orologio fisso).
- **Tastiera su iPhone**: per mostrare il campo Safari sposta la parte visibile (`visualViewport.offsetTop`) e gli elementi
  `position:fixed` a tutto schermo finiscono con la parte alta sotto la barra di stato. Con la tastiera aperta i fogli aperti
  (`.mo`) e l'allenamento (`#pg-session`) prendono posizione e altezza della parte visibile (classe `kb-vv`, `_moTastiera`
  in utils.js; il campo attivo resta fermo e visibile). Un nuovo contenitore fisso con campi va aggiunto li'.
  **Mai alzare sopra la tastiera con `transform`** (v53): l'iPhone non sposta il cursore con il campo e lo disegna dove il
  campo era prima (v52: cursore sotto il riquadro del pannello + e −). Anche i pannelli dal basso (`.tp`: rotelle, + e −)
  passano da `_moTastiera` (posizione e altezza, `kb-vv`; con la tastiera piu' compatti, css/07). `t_webkit_iphone.py`
  (VIS) controlla: nessun `transform` sopra il campo attivo, contenitore con `kb-vv` e fondo = fondo visibile, testata in vista.
  WebKitGTK non disegna lo sbaglio del cursore: per questo i test della v52 non l'avevano visto. Nelle foto
  dello schermo l'iPhone sembra togliere la tastiera mentre si scrive una password (sotto si vede la pagina). Test: `t_indietro`
  (tastiera imitata con un `visualViewport` finto).
- **Dietro la tastiera (v66)**: sotto un foglio aperto continua il suo colore (`.mo.open::after`, `.tp.open::after`, css/07), sopra continua il
  velo: la tastiera di iOS 26 ha gli angoli tondi e la barra trasparente, e mentre sale o scende si vedeva la pagina dietro il foglio.
- **Messaggi sopra la tastiera (v66)**: `.notif` e `.undo` stanno in basso; con la tastiera aperta finivano dietro ("Manca il peso" non si
  leggeva). `_moTastiera` scrive in `--kb` quanto schermo copre la tastiera e il foglio scorre perche' il messaggio non copra il campo
  attivo. Un elemento fisso in basso che puo' comparire mentre si scrive usa `max(…, calc(var(--kb,0px) + …))`.
- **Trasformazioni 3D** (rotelle) allargano gli elementi di qualche pixel: contenitori con `overflow-x:hidden`
  e contenuto piu' stretto, altrimenti si scorrono di lato.
- **CSS**: i file `css/01…07` si caricano in ordine e **i successivi vincono**; una regola nuova puo' essere
  annullata da una piu' avanti (es. in `07`). Misurare, non supporre.
  Gli interruttori (`.sw`) sono disegnati solo dal CSS (con `!important`): non colorarli da JS.
- **JS**: niente moduli; i file in `js/` condividono le variabili globali e si caricano nell'ordine dei `<script>` di
  `Palestra.html` (vedi "Mappa del codice" sopra). Un file nuovo va aggiunto in `Palestra.html` e in `JS_FILES` di `sw.js`
  (stesso ordine); `lint.sh` legge l'elenco dalla pagina. ESLint va fatto sui file uniti (lo fa `lint.sh`).
  Testi dai dati sempre con `esc()`.
- **Comandi (v68, `js/comandi.js`)**: nella pagina e nell'HTML disegnato dai js **niente codice** (`onclick`, `oninput`…): un pulsante ha
  `data-a="nome"` (e i suoi valori: `data-v`, `data-ei`…), un campo `data-ev="evento:nome"` (input change focusin focusout keydown mousedown), e la
  riga corrispondente sta in `COMANDI` / `CAMPI`. `t_struttura` controlla che non ci sia codice, che ogni nome usato abbia la sua riga e ogni riga
  sia usata. Un elemento creato a mano in js puo' ancora avere `el.onclick=function…` (non e' testo).
- **Foglio dell'esercizio (v68)**: `_esApri(f)` riempie il foglio per tutti (Scheda, matita, Aggiungi in allenamento), `_esCampi()` legge tutti i campi una
  volta; `saveEsercizio` sceglie tra `_esSalvaScheda`, `_esSalvaSess`, `_esSalvaAggiunto`. Un campo nuovo: riga in `_esApri` e in `_esCampi`, nome in
  `ES_CAMPI`, e `_aggModifiche` se si puo' cambiare in allenamento.
- **Interruttori delle Impostazioni (v68)**: una riga in `SET_SI_NO` (campo, chiave, acceso di base); lettura e Salva seguono quella tabella.
- **Regole della struttura** (controllate da `tests/t_struttura.js`, che fallisce se non sono rispettate): fuori da `avvio.js`
  solo dichiarazioni (funzioni e variabili; l'avvio e i collegamenti degli eventi stanno in `avvio.js`, ultimo; eccezione
  voluta: il `blur` di `window` in `serie-rapide.js`); nessun nome dichiarato due volte in cima ai file; il valore iniziale di
  una variabile usa solo cose gia' caricate. Grazie a queste regole una funzione intera si puo' spostare in un altro file
  senza cambiare nulla. v58: il riordino ha diviso tre file in otto cosi', provato con lo stesso testo di tutte le 860
  istruzioni e le 681 funzioni identiche nell'app caricata.
- **Modifiche con sostituzioni di testo**: controllare sempre il diff; una sostituzione troppo ampia ha gia'
  cancellato due funzioni una volta (ESLint `no-undef` l'ha scoperto subito).
- **Lista dei posti ammessi (CSP, v58)**: meta `Content-Security-Policy` in testa a `Palestra.html`. Ammessi solo: file
  dell'app (dalla v64 anche Chart.js, `js/lib/chart-4.5.1.umd.min.js`, identico all'originale: `t_struttura`), il server `gymboard-push` e ntfy.sh; immagini e suoni anche `data:`/`blob:`; restano
  ammessi gli stili scritti nella pagina (`style-src 'unsafe-inline'`). Codice scritto nella pagina: vietato (v68), tranne lo script del tema in
  testa, ammesso con la sua impronta `sha256-…` (cambiandolo va rifatta: la dice `t_struttura`). Un nuovo indirizzo esterno o script esterno va
  aggiunto li' (`t_struttura` lo controlla per gli indirizzi scritti nei file js); nei test WebKit una violazione conta come errore.
- Su `file://` il service worker non si registra (solo https o localhost): per provarlo serve http.

## Dati (memoria locale del telefono)
- Un allenamento salvato non tiene cio' che serve solo mentre ci si allena (ultima volta, record, avvisi: tolti in
  `saveSession`, v64; gli allenamenti di prima li hanno ancora, nessuna pagina li usa). Il record prende la data dell'allenamento.
- **Prima apertura**: schermata di benvenuto (vedi `benvenuto` sotto), poi **nessun contenuto d'esempio** (niente giorni/esercizi preimpostati: la scheda la crea l'utente; restano
  solo le preferenze di base). Schermate vuote: Home "Crea la tua scheda", Scheda "Nessun giorno" (senza la riga Programma finche' c'e' un solo programma vuoto), Storico e Progressi
  senza menu/ricerca vuoti. Test: `t_primo`. I test che servono giorni ed esercizi usano `tests/scheda_prova.js`
  (la vecchia scheda d'esempio, solo per i test: `semina(pg)` prima di `goto`).
- Dati illeggibili all'apertura: copia in `gymboard-v1-guasto` (non sovrascritta) prima di ripartire vuoti.
- `gymboard-v1`: tutto (`R`; il profilo in uso e' `S`, vedi Profili): `programmi[]` (ognuno con `scheda` = giorni con `esercizi`), `programmaAttivoId`,
  `sessioni[]`, `peso[]`, `pr`, `esDb`, `presaDb`, `settings`. Scheda attiva: `getScheda()`, giorno: `giornoById()`.
- `gymboard-active`: allenamento in corso (ripresa dopo chiusura), `gymboard-theme`, `gymboard-push`.
- `gymboard-sync` (account: nome, chiavi `a`/`k`, versione `ver`, `ultimo`, `mod`, `err`) e `gymboard-sync-base`
  (ultima versione comune, compressa): solo sul telefono, mai nei backup; si tolgono con Esci e con Cancella tutti i dati.
- `settings` (convenzione: `!==false` = attivo di base, `===true` = spento di base): `nome`, `foto`, `altezza`,
  `pesoObiettivo`, `pesoPeriodo`, `pesoDal`, `restTimer`, `restBar` (`pulsanti`|`minsec`), `autoTimerLastEx`,
  `fullscreenOnRest`, `esChiudibili`, `esUnoAllaVolta` (attivo di base), `esChiudiAuto`, `streakMinDays`, `timerVolume`, `notifMode`, `ntfyTopic`,
  `homeDividi`, `homeDettagli`, `giorniChiusi` (non piu' usata dalla v67, i dati restano), `homeWidgets` (`[{id,on}]`: ordine e visibilita' dei widget),
  `homeEsercizio` (esercizio del widget "Esercizio in evidenza", chiave `esKey`), `schedaInizia` (riga "Inizia allenamento" in ogni giorno
  della Scheda) e `schedaFatti` (giorni fatti/da fare questa settimana), entrambi attivi di base; `esApriDopo`
  (`successivo`|`primo`: esercizio da aprire dopo uno finito), `backupNotifica` (spento di base), `backupGiorno` (0-6, di base 1),
  `cardioParametri` (cardio con minuti e parametri, attivo di base), `autoSpunta` (spento di base: serie, riscaldamento e drop
  si segnano da soli con peso e ripetizioni scritti, alla chiusura della tastiera; a corpo libero bastano le ripetizioni;
  `_autoSegna`/`_autoControlla`/`_autoAppena` in serie-rapide.js; anche come domanda nel benvenuto), `serieCopia`, `seriePiuMeno`,
  `seriePasso` (di base 1), `serieMezzo` (inserimento rapido, v50, tutti spenti di base: vedi sotto), `benvenuto` (`true` solo alla prima apertura, quando
  non c'e' nessun dato salvato: mostra la schermata di benvenuto `#benvenuto`, `bvMostra`/`bvFine` in `benvenuto.js`;
  si toglie con "Crea la tua scheda" o "Salta", che salvano allo stesso modo: i campi partono dai valori di base).
  Prima, solo se aperta dal browser (non dall'icona della Home, `_bvInstallata`): pagina "Installa" (passi secondo il telefono,
  `_bvOs`: iPhone = Safari, Condividi, Aggiungi alla schermata Home, con l'avviso che i dati di Safari non passano all'app;
  Android = menu del browser, Aggiungi a schermata Home/Installa app; scelta a due voci iPhone/Android `_bvOsScegli`, all'inizio
  quella del telefono, dal computer iPhone), senza Salta: "Ho capito" dopo 6 s (`BV_ATTESA`).
  Poi sei pagine (`BV_PAGINE`): come funziona (4 punti), il livello (v57: Principiante/Avanzato, nessuno scelto di base,
  senza scelta niente Continua ne' Salta; Salta da prima porta li'; "Cosa aggiunge Avanzato?"), Il recupero (tempo con le rotelle; timer in alto / a tutto
  schermo = `fullscreenOnRest`), Le serie (le segni tu / si segnano da sole = `autoSpunta`; esercizi uno alla volta / tutti
  aperti = `esChiudibili`+`esChiudiAuto`), La tua settimana (obiettivo settimanale = `streakMinDays`), I tuoi dati
  (senza account restano solo sul telefono; con l'account anche online; "Crea un account" facoltativo, anche dopo da
  Impostazioni › Account: creato, la pagina dice "Account creato" e il benvenuto continua, `_bvAccUI`). Solo domande
  comprensibili senza conoscere l'app; l'ultima apre la Scheda con "Nuovo giorno".
  Nella prima pagina "Hai gia' un backup? Ripristinalo" (`bvRipristina`): gli avvisi stanno sopra il benvenuto
  (`body.bv-on .mo`), a ripristino riuscito il benvenuto si chiude (`_bvChiudi`) e `benvenuto` si toglie.
- `gymboard-backup` (solo sul telefono, non nei backup): `ultimo` (ora dell'ultimo backup), `imp` (impronta dei dati
  in quel momento: se cambia ci sono "dati nuovi"), `push`/`pushEp` (ora del promemoria programmato sul server).

## Profili e livelli (v57, `js/profili.js`)
- Memoria: `gymboard-v1` = `R`; il primo profilo (`PROF_PRINC`) sono i dati di sempre, in cima a `R` (telefoni non aggiornati
  e backup vecchi restano compatibili); gli altri in `R.profili=[{id,dati}]`. `S` = dati del profilo in uso (`R` o
  `R.profili[i].dati`): il resto dell'app usa `S` come prima; `save()` scrive `R`. Profilo in uso: per dispositivo, in
  `gymboard-profilo` (`PROF_KEY`: `{id, chiedi}`); `_profRadice` in dati.js (profilo mancante o rovinato = il primo).
  Impostazioni del telefono (`PROF_LOCALI` = `SY_LOCALI`: benvenuto, notifiche, ntfy, volume, promemoria backup) stanno in
  `R.settings`; gli altri profili le raggiungono con accessori non enumerabili (`_profLocali`). Il tema e' gia' del telefono.
- Sincronizzazione: `profili` uniti per `id`, dentro ognuno `_syUnisci` come sempre. Backup = tutto `R`; ripristino di un
  backup senza `profili` cambia solo il primo profilo. Bozza dell'allenamento con `prof`: riprendendola si torna a quel profilo.
- Mai con un allenamento in corso o da riprendere (`_profOccupato`): cambio, nuovo profilo, Elimina, Passa i dati.
- Livello (`settings.livello`: `'principiante'`, altrimenti Avanzato = com'era): Principiante ha tutto per allenarsi (scheda,
  foglio esercizio con le opzioni avanzate, superset, drop, circuiti, piu' programmi); nasconde solo `.solo-av` (app,
  `body.liv-base`: widget `av:true`, Volume e 1RM, `#np-fonti`) e `.set-av` (Impostazioni, secondo il livello nei campi:
  `#mo-settings.set-base`). Le impostazioni nascoste valgono quelle di base con `_imp(k)` (`IMP_AV`), i valori restano salvati.
  Un'opzione nuova solo per Avanzato: `set-av` sulla riga, chiave in `IMP_AV`, letta con `_imp`. Guida: `av:true` = domanda
  solo per Avanzato, `b` = risposta per Principiante (`_gdA`).
- Impostazioni › Profili (`_profListaUI`, senza Salva): elenco (tocco = `profScegli`/`_profUsa`), Aggiungi profilo
  (`mo-prof-nuovo`: nome e livello obbligatori, scheda vuota o copiata con codici nuovi), Passa i dati (`mo-prof-passa`,
  `_ppEsegui`: programmi copiati con codici nuovi e allenamenti spostati sulla copia; allenamenti e pesate copiati o spostati;
  stesso allenamento una volta, pesata dello stesso giorno = di chi riceve; record ricalcolati; Annulla), Chiedi all'apertura.
  Elimina profilo in Impostazioni › Profilo (non il primo; Annulla). "Chi si allena?" (`#profsel`, `psMostra`) all'apertura con
  due o piu' profili, e dalla foto della Home. ⓘ accanto a Livello = spiegazione di Avanzato in 5 pagine (`ltApri('tutto')`,
  `#livtour`); passando ad Avanzato con Salva, mini tutorial di 2 pagine saltabile (`ltApri('breve')`).

## Home a widget (`js/home.js`)
- Elenco in `HOME_WIDGET` (id, nome, titolo, icona; `off:true` = spento finche' non lo si aggiunge); ogni widget ha
  la sua funzione `_w<Nome>()` in `_W_DISEGNA` e il suo colore in `css/04-pagine.css` (`.wg-<id>`: `--wc` pieno,
  `--wt` per le scritte, piu' scuro nel chiaro). `homeWidgets()` unisce cio' che e' salvato con i widget nuovi.
- Di base (solo chi non ha mai scelto): "Prossimo allenamento" per primo; spenti "Allenamenti della settimana", "Esercizio",
  "Volume" e "Record". Chi ha gia' una Home salvata la tiene com'e' (si aggiungono solo i widget nuovi, in fondo).
- Struttura: `section.wg` (si sposta) > `.wg-tr` (trema) > `.wg-rm` (−) + `.wg-in` (la scheda). Guscio comune `_wGuscio`.
- Si modificano dal foglio `mo-home` (subito), da Impostazioni › Home (con Salva) o tenendo premuto un widget
  (`body.home-edit`: tremano, − li toglie, si trascinano, "Fine"/tocco fuori/cambio pagina per uscire).
  Spostamento dal vivo: `_rdInizia/_rdMuovi/_rdFine` (tocchi collegati da `_initHomeTouch`, chiamata in `avvio.js`).
- Barra in basso: voci tutte larghe uguali (simmetriche); la pillola prende posizione e larghezza dalla voce aperta
  (`_navPill`, anche al ridimensionamento). Scritte 10-11 px (9 px sotto i 360: "Impostazioni" non ci sta di piu').

## Dimensione del testo dell'iPhone (v65)
- `--ts` (css/01, da `_testoIphone` in utils.js; `_ts` per i grafici): quanto il testo scelto sull'iPhone e' piu' grande del
  normale, da 1 (mai piu' piccolo) a 1,35 (1,2 sotto i 370 px). Letto da `-apple-system-body`, all'apertura e tornando nell'app.
- Un testo nuovo fino a 20 px si scrive `font-size:calc(15px*var(--ts))`, anche negli stili scritti dai js. Restano fissi: barra in
  basso, testate dei fogli, controlli segmentati, barra del recupero e timer, pannello + e −, rotelle, calendario, titoli grandi.
- `t_layout` prova anche con il testo al massimo (320 chiaro, 390 scuro).

## Protezione dei dati (regole da non rompere)
- `save()` restituisce `true`/`false`: chi salva qualcosa di importante (es. `saveSession`) controlla e, se non riesce
  (memoria piena), rimette tutto com'era e **non** chiude/cancella la bozza. Per tutte le altre modifiche si usa
  `salvaSicuro()` (dati.js): se la scrittura non riesce i dati in uso tornano quelli salvati (`load()` + `renderAll()`) e chi
  chiama lascia aperto il foglio con i campi scritti (si riprova). Un salvataggio nuovo usi `salvaSicuro()`, non `save()`.
- Nome o presa cambiati (Scheda): si toccano solo gli allenamenti di **quell'esercizio** (stesso `esercizioId`; per i dati
  vecchi senza codice, stesso nome+presa) e, se ce ne sono, si chiede: "Si', correggi anche quelli" / "No, e' un esercizio
  nuovo" (nuovo `id`, lo storico resta com'era). "Unisci": il doppione sparisce solo nello stesso giorno, altrove prende
  il codice dell'esercizio tenuto; la posizione si cerca dopo l'unione.
- Due finestre: evento `storage` → `load()` + `_dataVer++` + `renderAll()` (avvio.js); dati cancellati nell'altra finestra = si ricarica.
  Impostazioni aperte prima (v50): Salva scrive solo i campi toccati, gli altri prendono i valori nuovi (`_setAllinea`, con
  `_setStato` preso all'apertura e `_dataVer`); Modifica nello Storico idem (`dataset.v0` di ogni campo).
- Record (`S.pr`): togliendo allenamenti (Storico, giorno con il suo storico) si ricalcolano con `_prDopoTolti` (solo serie
  di lavoro fatte); Annulla rimette anche i record. Impostazioni salvate: idem per gli esercizi tolti.
- Ripristino (`_bkRipristina`): codici e numeri del file ripuliti (`_bkCodici`, v64: un backup preparato da altri faceva
  eseguire codice dai codici delle voci e dall'obiettivo settimanale); poi il file si pulisce **prima** di chiedere (`_bkPulisci`: programmi, giorni, esercizi,
  allenamenti con data valida, codici mancanti; pesate valide) e la conta detta e' quella vera; file inutilizzabile = avviso,
  nulla cambia; memoria piena = "Backup non ripristinato" e tutto com'era (anche in memoria). Con un allenamento in corso
  non si ripristina ("Allenamento in corso": prima finirlo o eliminarlo), nemmeno con uno interrotto da riprendere (v64). Una parte illeggibile nel file (pesate non elenco,
  record, nomi) non cancella quella di adesso: resta (detto nell'avviso); record illeggibili = ricalcolati (v50).
- Ripristino annullabile (v65): i dati di prima vanno nella cache `gb-prima` (non in memoria: due archivi la riempirebbero;
  una copia sola, `PRIMA_GIORNI` = 30), con lo stato della sincronizzazione di prima. "Annulla" subito nella barra, poi riga
  "Annulla l'ultimo ripristino" in Impostazioni › Backup (`_primaUI`, `_primaChiedi`, `_primaTorna`; mai con un allenamento in
  corso o da riprendere). App vuota prima del ripristino = niente copia. Via con Cancella tutti i dati.
- Bozza dell'allenamento (`gymboard-active`): si offre **sempre** (`_checkRecovery`); oltre `REC_VECCHIO` (180 min)
  "Allenamento non salvato" e si riprende con la durata salvata, non con le ore passate; "Elimina" chiede conferma.
  Memoria piena durante l'allenamento: un solo avviso (`_bozzaAvvisata`).
  La bozza ha un `id` fisso (quello dell'allenamento salvato: la stessa bozza non si salva due volte), la nota del
  riepilogo e il recupero in corso (`rest`, ripreso con `_riprendiRecupero`). Con una bozza non ripresa, iniziare un
  altro allenamento chiede "Riprendi quello" / "Elimina e inizia".
- `_bkScrivi` restituisce `true`/`false`: password e scelte del backup si dicono salvate solo se scritte. Il file preparato
  vale solo con la stessa chiave (`ck`). "Contiene tutti i dati" (Cancella tutti i dati) solo se `impT` (impronta con le
  impostazioni, del file **consegnato**) e' uguale a quella di adesso.
- Dati illeggibili e copia `-guasto` non riuscita (memoria piena): `_guastoDaCopiare`, `save()` non scrive sopra.
- Ripetizioni solo intere (v56): in allenamento, pannello e Storico campi numerici (`_digits`); nella scheda (ripetizioni
  previste, riscaldamento, per serie, circuito) `data-num` (v66: solo cifre, `_digits` da avvio.js, tastiera dei numeri); stretching
  `data-int` (`_intIn`: virgola e punto non entrano, "8,5" incollato = 8).
- Pesi mostrati con `fmtKg`: fino a due decimali (81,25 resta 81,25, v54). Obiettivo di un esercizio (Scheda, widget,
  Progressi): raggiunto = il peso piu' alto mai fatto (record), non l'ultimo allenamento.
- Ordine degli allenamenti: `_perDataDesc` (stesso giorno: l'ultimo salvato prima, con `ora` = ora del salvataggio, dalla v48;
  senza, la posizione nell'elenco). Massimale stimato: `rmStima`
  (Epley; 1 ripetizione = il peso; oltre 15 nessuna stima), uguale in Carichi, 1RM e, dalla v64, nel calcolatore
  (`#rm-stima`; la media delle quattro formule e' solo una riga dell'elenco).
- Dopo un salvataggio fallito, per 2,8 s `ping` non mostra messaggi di riuscita (`_saveErrAt`): sarebbero falsi.
- **Cancella tutti i dati** (Impostazioni › Backup, in fondo, `azzeraChiedi`/`_azzera`): avviso con invito al backup
  (o data dell'ultimo, se aggiornato), pulsante rosso attivo dopo `AZ_ATTESA` (5 s). Toglie dati, bozza, copia guasta,
  tema, stato del backup e promemoria sul server; restano `gymboard-push` e la chiave del backup (`ck`/`cs`/`cg`), cosi'
  i backup protetti si riaprono. Poi `_azzerato` (nessun `save()` riesce piu') e si ricarica: benvenuto come la prima volta.
- Avvisi (`.mo-alert`: `askChoice`, `confirmDel`) chiusi toccando fuori o con Esc = il loro pulsante Annulla (`kind:'cancel'`), o
  l'unico pulsante (`_alertAnnulla`, v64); senza Annulla e con piu' scelte non si chiudono. Quindi: chi apre un avviso sopra un
  foglio con campi scritti dia ad Annulla la funzione che riapre il foglio.
- Avvisi `confirmDel`: pulsante rosso per Elimina, Svuota, Ripristina, Esci, Conferma, Togli; gli altri (es. "Salva comunque") normali.
  In grassetto solo "Annulla" (o l'unico pulsante, es. OK), come su iPhone.
- Fogli con modifiche non salvate (Impostazioni, esercizio, giorno, cardio, circuito): chiusi col dito o toccando fuori chiedono
  "Ignora modifiche" / "Continua a modificare" (`_moChiudiFuori`, `_moChiediIgnora`; la domanda sta sopra il foglio aperto,
  classe `mo-su`). L'impronta dei campi si prende con `_moSegna(id)` subito dopo `openMo` (a campi gia' riempiti; i campi
  di ricerca hanno `data-nomod`); un foglio nuovo con campi va segnato cosi'. "Annulla" chiude senza chiedere.
- In allenamento il foglio esercizio mostra le serie **vere**; togliendone si tolgono prima quelle da fare, e per quelle
  fatte si chiede dicendo quali. Dopo un avviso (`askChoice`) `closeMo` azzera `es-sess-ei`: va rimesso prima di risalvare.
- Lo stesso esercizio due volte in un allenamento: grafici (`_serieDi`) e storico (`esHistory`) usano quello con serie fatte.
- Service worker: aggiornamento tutto o niente (`addAll`, con `cache:'reload'` per non prendere file vecchi dalla cache
  del browser); pagina **e file** in cache cambiano solo con un aggiornamento completo (fino alla v63 i file si rinfrescavano
  da soli in background: con un aggiornamento fallito giravano pagina vecchia e codice nuovo, perche' il server non guarda `?v=`). La pagina scaricata deve avere tutti i `?v=`
  uguali a `V` (subito dopo una pubblicazione il server puo' dare la pagina vecchia): altrimenti l'aggiornamento si rimanda.

## Allenamento: apertura esercizi, ultimi carichi, obiettivo
- Barra del recupero (`recupero.js`): ferma = una riga con il pulsante del tempo che partira' davvero (`_prossimoRec`:
  riscaldamento, poi il recupero dell'esercizio o del superset) con la freccia (tocco = tempi rapidi, o rotelle con
  `restBar:'minsec'`) e "Avvia"; in corso = tempo grande, −15/Pausa/+15 (−15 con 15 s o meno = a zero, "Recupero finito" senza bip: `_recAZero`, v64), tempi, Salta, Schermo intero (sotto i 360 px con
  le scritte, `_restStretta`); finito da solo = "Recupero finito" (`_restFinito`). Un tempo scelto nella barra vale anche per
  i prossimi recuperi dello stesso tipo in quell'allenamento (`_applicaRec`; a fine allenamento "Da tenere nella scheda").
- Scheda dell'esercizio in allenamento: "Ultima volta" con un riquadro per serie (come nella v41: l'utente ha trovato la riga di
  testo della v42 poco leggibile), "Minimo/Obiettivo raggiunto" in una pillola
  piccola con (i), nota chiusa (pulsante "Nota" accanto ad "Aggiungi serie"); niente avvisi "Riscaldamento/Dropset finito".
- Recupero (serie, drop, superset): una sola regola, `_recuperoDopo`/`_avviaRecuperoDopo`: parte quando il **giro** e'
  completo (stessa serie di lavoro fatta, drop compresi, in tutti gli esercizi del gruppo), dura il recupero piu' lungo.
  Il tempo scelto nella barra (`restPreset`) con un recupero in corso vale per quel recupero.
- All'avvio (esercizi chiudibili) e' aperto solo il primo esercizio o il suo superset (`_apriGruppo`); aprendo un
  membro di un superset si apre tutto il gruppo; finito un esercizio (chiusura automatica) si apre il prossimo
  (`_apriProssimo`, Impostazioni: il successivo / il primo da finire), solo se non ce n'e' gia' uno da fare aperto.
- "Un esercizio aperto alla volta" (`esUnoAllaVolta`, v43, visibile solo con gli esercizi da aprire e chiudere): aprendo un
  esercizio (tocco, serie aggiunta, esercizio aggiunto, prossimo dopo uno finito) si chiudono tutti gli altri (`_apriSolo`;
  superset e circuito = un gruppo, `_gruppoEs`); chiudere chiude solo quello. `toggleEs` tiene l'esercizio toccato sotto il
  dito se sopra se ne chiude uno. Spento = ognuno si apre e chiude per conto suo (`_apriGruppo`).
- Allenamento ridotto (capsula `#sess-mini` sopra la barra in basso): si riduce trascinandolo giu' (`_initSessionPull`) o
  con la freccina (`_sessScendi`, scende); dalla capsula si riapre salendo dal basso (`restoreSession`, v44). Movimento
  comune in `_sessScorri` (durante, `body.sess-pull`: foglio con sotto la Home); con "Riduci movimento" niente movimento.
  Test: `t_mini` (anche il movimento) e `t_webkit`.
  La capsula si costruisce una volta (`_renderMini`) e ogni secondo cambiano solo i testi: rifatta con innerHTML perdeva
  i tocchi (v53).
- Campo kg vuoto di una serie di lavoro: pillola "Ultima volta X kg" (`_kgSugMostra`/`_kgSugTocco`), poi "Annulla".
  Pesi da `lastPesi` (ultima prestazione utile: serie di lavoro fatte, per posizione); mai ripetizioni, riscaldamento, drop.
- Record, "Ultima volta" e grafici per programma (foglio del programma, `#np-fonti`, solo con almeno due programmi):
  `storico` 'proprio' (o assente, programmi di prima) = solo questo; 'condiviso' = tutti (anche futuri); 'scelti' = questo
  + `fonti[]` (elenco con "Seleziona tutti"/"Deseleziona tutti"; programmi eliminati ignorati, `_progScelti`). Un
  allenamento appartiene a `programmaId` (salvato dalla v45, anche sugli allenamenti di un giorno eliminato col suo storico
  tenuto) o al programma del suo giorno (`_progDiSess`). `esHistory` e Progressi (Carichi, Volume, 1RM: `_sessProgressi`,
  riga "Dati di … · Cambia") seguono il programma in uso; Frequenza e Calendario tutti. Un solo programma = tutti come prima.
  Il nuovo programma non fa piu' la domanda: si sceglie nel foglio (di base solo questo). Test: `t_storico`.
- Programma partito da zero (`storico:'proprio'`): per un esercizio mai fatto li', "Ultima volta" e i numeri in grigio
  vengono dagli altri programmi (stesso nome e presa, `esHistoryAltri`, con il nome del programma `lastProg`); record e
  "Obiettivo raggiunto" no. Dalla prima volta fatto li', solo quel programma. Test: `t_spunta`.
- Stesso schema (v63, `_ultimaDi` con il `target` della scheda): "Ultima volta", numeri in grigio, pillola del peso,
  "Obiettivo/Minimo raggiunto" e "Rispetto all'ultima volta" del riepilogo vengono dall'ultima volta con le stesse serie ×
  ripetizioni previste (`_schemaKey`: "4|8", per serie "3|10,8,6", tutte uguali = uniformi), anche da un altro giorno
  (`esHistory(...,true)`: stesso codice o nome e presa, nei programmi scelti). Riepilogo: mai fatto con questo schema e l'ultima
  volta con un altro schema noto = "Nuovo schema" al posto di ±kg (i kg di schemi diversi non si confrontano). Nessuna con lo stesso schema = la piu'
  recente comunque, con "· con 5 × 5" nella testata (`lastSchema`) e senza Obiettivo raggiunto. Allenamenti senza `target`
  = schema sconosciuto. Schema cambiato con la matita: `_ultimaRifai`. Record e grafici: tutti gli schemi insieme.
- `_canIncrease`: 'max' = "Obiettivo raggiunto" (valuta un aumento), 'min' = "Minimo raggiunto", '' = niente;
  nessuna tolleranza, obiettivi per serie, quelli non numerici non si valutano; il carico non cambia mai da solo.

## Esercizi aggiunti in allenamento (v63)
- Rantu (2026-12-14): stretching e cardio anche in corsa, ripetizioni di partenza un numero solo, il riepilogo deve rispettare
  la scelta fatta aggiungendo, "abilita tutti". "Aggiungi esercizio" in fondo all'allenamento (`aggiungiInSess`) = scelta
  Esercizio / Cardio / Stretching (il circuito no: si prepara nella Scheda). Cardio e stretching usano i fogli della Scheda
  (`_flyAltro`: titolo "Nuovo …" come nella Scheda, `cd-sess`/`st-sess` = '1', riga `cd-tieni`/`st-tieni`; Salva -> `_flySalva`).
- L'aggiunto porta `agg:{tieni, nota, warmupRep}` (esercizio) o `agg:{tieni, piano}` (cardio/stretching: `piano` = l'oggetto
  della scheda). "Tieni nella scheda" **non** scrive subito nella scheda (prima della v63 si'): e' la scelta di partenza della sua
  voce in "Da tenere nella scheda"; la matita su un aggiunto mostra la stessa riga (`_esPianoRiga`) e la cambia; su un esercizio
  della scheda resta "Salva anche nella scheda" (scrive subito). La scheda cambia solo salvando l'allenamento (`_applicaAggiunte`,
  `_aggInScheda`: com'e' alla fine, stesso codice se il giorno non lo ha gia').
  Superset scelto aggiungendo (`_aggSuperset`): resta nella scheda solo con un compagno aggiunto e tenuto o della scheda e li'
  libero (`_aggSocioLibero`: un superset della scheda non si rompe mai); nel riepilogo ", in superset con …" (`_aggSsTxt`).
  Un esercizio aggiunto gia' fatto ha "Obiettivo/Minimo raggiunto" come quelli della scheda (`canIncrease` in saveEsercizio, v63).
- Riepilogo (`_aggiunte`/`_aggiunteHTML`): un aggiunto = una voce ("Esercizio/Cardio/Stretching aggiunto, …"), accesa se `agg.tieni`;
  le altre voci spente, scelte ricordate in `_sess.aggOn` (chiave tipo:codice:nome, `_aggCambia`, anche dopo Indietro e nella
  bozza). Con due o piu' voci, prima riga "Tieni tutte" (`#tieni-tutte`, `aggTutte`, accesa = tutte accese). `agg` e `aggOn`
  non vanno nello Storico.
- "Togli dall'allenamento" per tutti (v65; prima solo gli aggiunti), `togliEs`: matita = `es-del-btn`, in fondo a cardio,
  stretching e circuito (intero) = `_togliHTML`. Con qualcosa segnato chiede, poi Annulla; indici di timer e conto alla rovescia
  con `_sessRimappa`; compagno di superset rimasto solo sciolto (e rimesso con Annulla); se era aperto si apre il prossimo.
  Quelli della scheda finiscono in `_sess.tolti` e in "Da tenere nella scheda" c'e' la voce "tolto" (spenta: la scheda resta
  com'e'). `tolti` non va nello Storico.
- Serie e ripetizioni di un esercizio nuovo (Scheda e in corsa): vuote, da scrivere (v66; vedi "Foglio dell'esercizio").

## Da tenere nella scheda: ogni modifica si chiede (v64, `js/da-tenere.js`)
- Rantu (2026-12-22): "ogni modifica si chiede, perche' potrebbe essere fatta per un determinato motivo". Una modifica nuova fatta in
  allenamento va quindi aggiunta qui (voce in `_aggiunte`, scrittura in `_applicaAggiunte`), spenta di base. Escluso solo cio'
  che e' il risultato dell'allenamento (pesi, ripetizioni e secondi fatti, valori del cardio, spunte).
- All'inizio ogni esercizio tiene com'era (`e.da`, `_esStato`) e il giorno i suoi superset e circuiti (`_sess.da`, `_giornoStato`):
  si chiede solo cio' che e' diverso da allora **e** dalla scheda di adesso (non quello cambiato nella Scheda nel frattempo, ne'
  quello gia' tenuto con "Salva anche nella scheda"). `e.mat` = passato dalla matita. `da`, `mat`, `riord` non vanno nello Storico.
- Voci: per esercizio nome, presa, obiettivo, passo, corpo libero, contrazione, drop, ripetizioni e recuperi del riscaldamento, nota
  (`_aggModifiche`/`_applicaModifica`; nome e presa come "Salva anche nella scheda": stesso codice); per circuito giri e pause
  (`_circModifiche`); in fondo "Superset" (una voce sola, `_ssCambi`) e "Ordine degli esercizi" (`_ordVoce`, solo dopo un
  trascinamento: `_sess.riord`; si applica per ultimo, cosi' un aggiunto tenuto va dove l'hai messo, `_applicaOrdine`); esercizi
  della scheda tolti dall'allenamento (`_sess.tolti`, voce "tolto", v65: si applica per prima; il superset degli altri non conta
  come cambiato).
- Trascinando un esercizio vicino ai bordi la pagina scorre da sola (`_dragTick`, v65), solo dopo che il dito si e' mosso.

## Scheda, un giorno alla volta (v67, `js/scheda-giorno.js`)
- Rantu (2026-12-22): inserire la scheda era "molto macchinoso", giorni ed esercizi "non sono divisi bene"; "si apre una scheda tipo quelle delle
  impostazioni e si lavora solo su quel giorno, poi si salva". Da rivedere con Rantu: se non piace si torna indietro **solo per questo**
  (revert della PR della v67; i dati hanno lo stesso formato).
- Scheda = un riquadro per giorno (`_giornoHTML`: nome, numero e nomi degli esercizi, Inizia allenamento), in fondo "Aggiungi giorno"; il tocco apre il
  giorno (`openGiorno`, `mo-giorno`), l'unico posto con le righe degli esercizi (`_righeEsercizi` in `#gio-list`). Giorno nuovo: campi aperti; giorno gia'
  fatto: nome e descrizione in alto, la matita apre i campi (`gioCampi`). "Aggiungi esercizio" apre subito il foglio; Cardio, Stretching e Circuito
  hanno il loro pulsante (`.gio-altri`, `aggiungiEs(tipo)`).
- `_gio` = giorno aperto. Finche' c'e': `openMo` fa entrare gli altri fogli da destra, nello stesso posto (`.mo-dentro`), `closeMo` chiude solo quello che
  sta sopra e torna al giorno, gli avvisi lasciano il giorno sotto (`_moChiudiSotto`). Con il solo giorno aperto `closeMo` lo chiude tenendo cio' che c'e'.
- Ogni esercizio si scrive subito in memoria (l'app chiusa a meta' non perde nulla). "Annulla" del giorno con esercizi cambiati chiede, poi rimette **tutti**
  i dati com'erano all'apertura (`_gio.prima`, il testo di `gymboard-v1`: anche storico, record, elenchi); se intanto un'altra finestra ha cambiato i
  dati rimette solo il giorno (`g0`). Un giorno nuovo entra nella scheda con il primo esercizio (`_gioGiorno(true)`); lasciato vuoto non resta.
- "Salva e aggiungi un altro" (`#es-altro`, `salvaAltro`): solo per un esercizio nuovo dal giorno; il foglio resta aperto e vuoto, il cursore torna sul
  nome subito (senza timer, altrimenti l'iPhone chiude la tastiera). Sempre in vista sopra la tastiera, in fondo al foglio (i
  suggerimenti del nome gli passano sopra). In Safari una parte `sticky` si ferma prima dello spazio (`padding`) in fondo al foglio e `:has(:focus)` non
  si aggiorna da solo: niente dei due qui (`.con-altro`, css/07); un campo portato in vista resta sopra il pulsante (`_moTastiera`).
- Dopo una domanda ("Anche gli allenamenti passati?", "Unisci") il foglio sopra e' gia' chiuso: chi salva usa `_gioTorna()`, non `closeMo()` (chiuderebbe
  il giorno). Colore di un giorno nuovo: il primo non ancora usato (`_gioColore`).
- Riordino: `_initSchedaDrag(list)` serve i giorni (scorre la pagina) e gli esercizi (scorre il foglio, `_sd.scr`).

## Foglio dell'esercizio: ripetizioni e recupero (v66, `js/scheda-esercizio.js`)
- Rantu (2026-12-22): "un tasto tipo intervallo con minimo e massimo"; "semmai non mettere come nelle impostazioni, ma metti
  direttamente la cifra scelta nelle impostazioni"; "parti sempre con i numeri vuoti", tastiera con solo i numeri.
- Ripetizioni: un numero, o minimo e massimo con l'interruttore "Intervallo di ripetizioni" (`es-rep-int`, vale anche serie per
  serie). Nei dati come sempre ("10", "8-10", "10,8,6"): `_repScrivi` riempie i campi, `_repLeggi` li legge (uguali = un numero, al
  contrario = scambiati; un testo di prima come "max" resta se non si tocca). Sempre queste due, in Scheda, matita e in corsa.
- Serie e ripetizioni vuote all'inizio e obbligatorie: `_esNumeriOk` prima di salvare dice cosa manca e porta sul campo (`_esManca`).
  Lo stesso per le ripetizioni del riscaldamento, i giri e le ripetizioni del circuito.
- Recupero: nei dati 0 = quello predefinito (lo segue se cambia nelle Impostazioni), ma si scrive **sempre** il tempo, nel foglio
  (`_recScrivi`/`_recLeggi`), nella Scheda e in "Da tenere nella scheda" (`_recPred`).
  Scelto nella barra in allenamento vale solo per l'esercizio (o superset) in corso (`_applicaRec`, Rantu 2026-12-22) e si chiede alla fine;
  `_lastPreset` = solo il tempo della barra senza un esercizio in corso.
- "Minimo e obiettivo raggiunto" (`commentiRip`, attivo di base, anche per Principiante, `_commentiOn`): spento, niente pillola ne'
  "Obiettivo raggiunto" in allenamento. Test: `t_v66`, `t_webkit_scheda.py`.

## Circuiti e cardio (scheda annidata, allenamento piatto)
- Nella scheda un giorno contiene esercizi normali, **cardio** (`tipo:'cardio'`, `minuti`, `parametri:[{nome,unita,valore}]`,
  max 3, elenco `CARDIO_PARAM` + propri) e **circuiti** (`tipo:'circuito'`, `giri`, `pausaEs`, `pausaGiro`,
  `esercizi:[{id,nome,modo:'rip'|'tempo',rep|sec,serie,pausa}]`, `serie` = serie a ogni giro, di base 1;
  `pausaUguale` (di base vero: una sola `pausaEs`; falso: `pausa` dopo ogni esercizio, in allenamento `pausaDopo`).
  Per "tutti gli esercizi del giorno" usare sempre `esPiatti(g)` (non `g.esercizi`). Fogli `mo-cardio`, `mo-circuito`.
- Stretching: vedi la sezione sua (stesso posto nella scheda: una riga come il cardio, `isStretch`).
- In allenamento il circuito diventa esercizi normali uno dopo l'altro con `circuito` (id, giri, pause), `serieGiro`,
  `modo`; si disegna come un blocco per giri (`circuitoHTML`), ordine e pause in `_circProssima`/`_circDopo`,
  esercizi a tempo con `ciTempo` (conto alla rovescia, non segna la serie da solo). Il cardio: `cardioHTML`,
  valori vuoti = "come da scheda" (`_cardioTesto`). Impostazione `cardioParametri` (spento = solo "Fatto").
- Pausa tra gli esercizi del circuito: interruttore `ci-pausa-on` (spento = nessuna pausa, `pausaEs:0`); acceso: menu
  `ci-ptipo` Uguale per tutti (con la durata) / Diversa per ognuno (`_ciPTipo`).
- Serie di un esercizio: intere da 1 a `ES_SERIE_MAX` (30, v64), altrimenti avviso e il foglio resta aperto.
- Test: `t_circuito`. Fogli che si chiudono trascinando verso il basso: `_initSheetPull` (test `t_fogli`).
- Scheda: superset con la pillola "Superset con …" e, se i due esercizi sono uno sotto l'altro, una linea che li unisce
  (`.ex-row.ss`); la nota su una riga sua, in grigio (`.row-nota`). Nel foglio esercizio il recupero parte dal
  tempo delle Impostazioni (v66, sotto); "Aggiungi esercizio" in allenamento apre con le opzioni avanzate chiuse.
- Esercizi **a corpo libero** (`corpoLibero:true`, interruttore nel foglio esercizio, copiato nella sessione): il peso e'
  solo quello aggiunto e facoltativo ("+kg", "+10 kg" in serie, ultima volta, Storico, record); niente avviso "Manca il peso".
- Impostazioni: Salva dentro una categoria torna all'elenco; Salva dall'elenco chiude. Dentro una categoria (v46)
  trascinare giu' torna all'elenco (non chiude: `_initSheetPull`) e cosi' il gesto dal bordo sinistro verso destra
  (`_initSetBordo`, 28 px dal bordo: la sezione segue il dito e sotto rientra l'elenco, classi `sw-cur`/`sw-sotto`; oltre
  un terzo o con uno scatto torna, con `setPnl(…,true)` = senza rifare l'animazione di entrata). Test: `t_indietro`. Dalle pagine
  dentro Allenamento (v65: `al-recupero`, `al-serie`, `al-esercizi`) indietro, gesti e Salva tornano ad Allenamento (`SET_SU`, `_setSu`). Il "+" della Scheda chiede
  "Nuovo giorno" o "Nuovo programma" (`aggiungiScheda`).

## Stretching (v61, `js/stretching.js`)
- Richiesto come il cardio: a Rantu basta fatto/non fatto, chi vuole aggiunge i dettagli. Uguale per Principiante e Avanzato,
  nessuna impostazione. Nella scheda `{tipo:'stretching', nome (vuoto = "Stretching", ST_NOME), minuti (0 = nessuna),
  voci:[{id,nome,sec,lati}], note}` (v62: voce a ripetizioni = `modo:'rip', rep`, menu "Tempo / Rip." `stModo`, niente ▶); voci dall'elenco per zona `ST_ELENCO` (lati 2 = "per lato") o "Altro (scrivi tu)";
  tempo con le rotelle (`_stTempoHTML`: 0 = "Senza tempo", `data-zero` in `_tpOk`). Foglio `mo-stretch` ("Aggiungi" del giorno;
  dalla v63 anche in allenamento, vedi "Esercizi aggiunti in allenamento").
- Icona verde acqua davanti al nome (`_stIc`, `.st-ic`, come quella del circuito; niente pillola: il nome dice gia'
  "Stretching"). In allenamento (`_stretchSess`, `stretchHTML`): senza voci solo "Segna come fatto"; con le voci spunte
  (`stVoce`), fatto = tutte spuntate, "Segna tutto come fatto" (`toggleStretch`) le spunta o le toglie tutte; ▶ (`stTempo`)
  usa lo stesso `_tempo` dei circuiti con `st:true` (per lato: due tempi, bip a meta'); alla fine la spunta lampeggia, non
  si segna da sola. Niente recupero dopo (`_prossimoRec`), non in Progressi ne' in `esDb`; in "Da tenere nella scheda" solo se
  aggiunto durante l'allenamento.
- Fatto anche a meta' (`_stFatto`) conta nel riepilogo, nello Storico ("stretching") e nel CSV (`_stTesto`: "2 di 3 esercizi").

## Account e sincronizzazione (`js/account.js`, v45)
- Facoltativi: Impostazioni › Account (Crea un account / Accedi; poi Sincronizza adesso, Cambia password, Esci,
  Elimina account) e "Hai un account? Accedi" nel benvenuto. Server: `/sync/...` in `server/worker.js` con D1 (`DB`).
- Cifratura end-to-end: password → PBKDF2 (`SY_GIRI` 600.000) → HKDF → chiave di accesso (il server tiene l'impronta)
  e chiave dei dati (AES-GCM, mai al server). Busta = JSON `{v,z,iv,d}`, gzip (`CompressionStream`) prima di cifrare.
- `_sySinc`: legge la versione, unisce (`_syUnisci`, tre vie con la base; i programmi giorno per giorno e, nel giorno,
  esercizio per esercizio, per codice; l'ordine segue chi l'ha cambiato; stessa voce cambiata da tutti e due = la piu' recente; lo stesso allenamento cambiato su tutti e due si unisce campo per
  campo, `_sy3Prof`, e i record degli esercizi toccati si ricalcolano dagli allenamenti uniti, `_syPrRicalcola`), applica (`_syApplica`: `save()` + `load()` +
  `renderAll()`), rimanda con scrittura condizionata (409 = riunisce). Dopo ogni attesa del server controlla di essere ancora
  nello stesso account (`stesso` in `_syGiro`): uscito, anche da un'altra finestra, si ferma senza scrivere nulla.
  "Unisci i dati": alla conferma, se i dati di qui sono cambiati, si ricalcola e si fa ricontrollare. Mai con `_sess` o un foglio aperto (`_syOccupato`;
  "Sincronizza adesso", accesso e cambio password ammettono Impostazioni e `mo-acc`). `save()` chiama `_syDopoSalva`.
- Impostazioni del solo dispositivo, mai sincronizzate: `SY_LOCALI` (benvenuto, notifiche, ntfy, volume, promemoria backup).
- Accesso con dati gia' presenti (e account con dati, altro utente): foglio `mo-unisci` ("Unisci i dati", `unApri`):
  per Programmi e schede, Allenamenti, Pesate un menu Tutti e due (di base) / Solo di qui / Solo dell'account (riga senza
  menu se un lato e' vuoto o sono uguali), Impostazioni dell'account (di base) o di qui; conteggi "Qui · Account · uguali",
  riassunto "Dopo l'unione" e, se si toglie qualcosa, "Da togliere dall'account / da questo dispositivo" + conferma con
  invito al backup. Regole in `_syUnisciScelte`: stesso programma diverso = copia con codici nuovi (`_syCopiaProg`; gli
  allenamenti fatti qui passano alla copia), nome gia' usato = "(questo dispositivo)", programma vuoto di partenza tolto;
  stesso allenamento una volta; pesata dello stesso giorno = account (detto nel riassunto); record = il piu' alto tra i dati
  tenuti; nomi di esercizi e prese tutti. Applicato e con base = account: la prima sincronizzazione manda le differenze.
  Annulla = non si entra, nulla cambia. Ripristino di un backup con l'account (`_syDopoRipristino`): niente si cancella,
  vincono i dati ripristinati.
- Schermata delle novita' (`#novita`, `nvMostra`/`nvChiudi`, stile del benvenuto): una volta, a chi usava gia' GymBoard;
  non ai nuovi (il benvenuto la segna vista), non con una bozza da riprendere o con "Chi si allena?" aperto (allora la volta dopo).
  v57: "Profili e livelli", anche con l'account; "Continua" / "Crea un profilo"; vista = `gymboard-novita` (`NV_VER` 57). Per una novita' futura: nuovo testo
  e `NV_VER` piu' alto.
- Con l'account il backup resta tutto (l'utente puo' tornare al vecchio modo): creando l'account o accedendo il
  promemoria del backup si spegne (`_syBkSpegni`, riaccendibile), la riga della Home non compare (`_bkHome`), in
  Impostazioni › Backup una nota (`#set-bk-acc`). Uscendo dall'account torna la riga.
- Impostazioni › Account senza account: tre vantaggi (`.acc-ps`) e "facoltativo e gratuito, quando vuoi".
- Notifica di prova (Suono e notifiche): tocco = rotella dei soli secondi (`msApri` con `data-solos`, il pulsante tiene
  il suo testo con `data-fisso`), di base 10 s, poi `pushTestInvia`.
- Password nuove (account e backup): almeno `PW_MIN` (10) caratteri e non facili (`_pwDebole` in backup.js, v64); quelle gia'
  scelte restano valide. Cambia password ed Elimina account chiedono quella attuale (`_syPwAttuale`, confronto sul telefono).
  Password cambiata altrove (`err:'accesso'`): nessun tentativo automatico, solo "Accedi di nuovo"/"Sincronizza adesso"; 429 = `attesa`.
- Server (v64): gli accessi sbagliati si contano per provenienza (tabella `tentativi`, impronta HMAC di rete + nome: 10 = 15
  minuti solo per quella rete; per l'account il limite e' 300); 5 account nuovi al giorno per rete, 40 in tutto; 120 richieste
  al minuto per rete (in memoria); sale finto con la chiave del server; `INVITO` facoltativo = codice per creare un account.
- Limiti: busta max 1,9 MB (riga D1 2 MB); storia di 5 versioni sul server
  (`/sync/storia`, `/sync/versione`: non ancora nell'app).

## Backup e promemoria
- Impostazioni › Backup: "Ultimo backup"/"Nessun backup ancora"; riga discreta in Home (`#home-bk`) se ci sono dati
  nuovi ed e' passata una settimana dall'ultimo backup (mai fatto: dal primo allenamento o pesata).
- Notifica facoltativa alle 9:00 del giorno scelto: `_bkPush` manda al server solo iscrizione + `slot:'backup'` + ora;
  il testo lo scrive il server (`BACKUP` in `server/worker.js`); con `poi` (3 settimane dopo, calcolate dal telefono)
  il server lo ripete se viene ignorato e GymBoard non si riapre, il tocco apre la sezione Backup (`#backup` o messaggio
  dal service worker). Si annulla dopo il backup. Test: `t_backup` (app), `t_worker` (server, senza Cloudflare).
  Sul server ogni programmazione ha un `id`: un invio lento non cancella un recupero nuovo ne' fa tornare un promemoria annullato (v48).
- **Backup cifrato** (`t_bkcifrato`): password facoltativa (Impostazioni › Backup › Password, foglio `mo-bkpw`).
  File `{gymboard:'backup-cifrato',v:1,kdf:{nome,giri,sale},iv,dati}` = AES-GCM della copia, chiave PBKDF2-SHA256.
  Sul telefono, in `gymboard-backup`, solo la chiave derivata (`ck`, `cs`, `cg`), mai la password; `noPw` = scelto di
  salvare senza password (non lo richiede). Ripristino: stesso telefono e stessa password = senza chiederla (se non si apre il file e' rovinato: "danneggiato", non
  si chiede la password); altrimenti la chiede. Ripristinato su un telefono senza password: la chiave usata si tiene
  (`ck`/`cs`/`cg`), cosi' i backup dopo restano protetti (non se prima si era scelto di salvare senza: `noPw`).
- "Salva backup" (e la riga della Home, che ora salva subito) usa la **condivisione dell'iPhone** (`navigator.share` con il
  file: "Salva in File" › iCloud Drive); senza condivisione (computer) scarica. Safari rifiuta la condivisione se passa
  troppo tempo dal tocco: il file si prepara **in anticipo** (`_bkPreparaPoi`, all'apertura di Backup e con la riga in Home);
  se rifiutata comunque, avviso "Backup pronto" con Salva. Condivisione annullata = nessun backup segnato.

- **CSV** (`exportCSV`): per Excel in italiano (v64): `;`, BOM, a capo `\r\n`, pesi con la virgola, drop "1 D2".
- **Notifica di fine recupero** (v64): al server di GymBoard va solo un testo generico; il nome dell'esercizio resta sul
  telefono (`_avvisoTesto`: cache `gb-avviso`, con l'ora) e lo aggiunge `sw.js` (`testoAvviso`) se l'ora coincide. Il testo
  generico e' scritto uguale in `recupero.js` e `sw.js` (`GENERICI`). Con ntfy il nome resta nel messaggio (detto nella Guida).
- **Conto alla rovescia di circuiti e stretching** (v65): avvisa a telefono bloccato come il recupero. Tutto da `_avvisoOra` (cosa
  scorre e quando finisce); si parte e si ferma solo con `_tempoAvvia`/`_tempoVia` (circuiti.js: schermo acceso e notifica).
  Stretching per lato: il secondo lato e' un secondo avviso programmato insieme al primo (`_ntfyDopo`, tipo `test` del server,
  che ne tiene uno per tipo; con ntfy arriva solo "Cambia lato"). Sta nella bozza (`tempo`) e si riprende con `_riprendiTempo`.
- **Chi manda le notifiche** (`_notifMode`, v65): di base GymBoard; ntfy solo se c'e' il suo canale (o scelto con GymBoard attive).

## Storico: Modifica (v49, `js/storico.js`)
- Dettaglio di un allenamento (`mo-storico-detail`): "Modifica" in alto a sinistra (`sdModifica`) apre i campi di giorno, durata, serie
  fatte (riscaldamento W, serie, drop ↓; kg o "+kg" a corpo libero, ripetizioni o secondi) e nota; "Annulla" / "Salva"
  (`_sdTestata`). Cardio e stretching non si toccano. Campo vuoto = 0 (come in allenamento). Salva: `salvaSicuro()` (memoria piena = resta in modifica), record
  degli esercizi toccati ricalcolati da tutti gli allenamenti (`_prRicalcola`). Chiuso col dito = "Ignora modifiche".
- v50: si scrivono solo i campi cambiati (`dataset.v0`); dopo Salva "Annulla" (`showUndo`) con il messaggio del record se
  cambia ("Record di Panca: da 800 a 80 kg"); Annulla rimette allenamento e record solo se l'allenamento non e' cambiato nel
  frattempo (altrimenti lo dice e restituisce `false`: `doUndo` allora non dice "Operazione annullata").

- v65: giorno (mai nel futuro), "Aggiungi serie" anche a un esercizio non fatto (`sdAggiungi`: vuota non si salva; prende la prima
  serie da fare dopo l'ultima fatta, o una in piu'), × = toglie la serie con i suoi drop (`sdTogli`, `_sdTolte`: torna da fare).
  Tutto si scrive solo con Salva; cambiando giorno la data del record segue. Ricerca dello Storico: tutte le parole, in nome e presa.

## Inserimento rapido delle serie (v50, `js/serie-rapide.js`; Impostazioni › Allenamento › Inserimento rapido, tutto spento di base)
- "Copia dall'ultima volta" (`serieCopia`): i riquadri di "Ultima volta" sono pulsanti (`data-a="ult-copia"`, `_ultCopia`):
  il riquadro N scrive peso e ripetizioni nella serie N (solo quella; gia' fatta o mancante = avviso), non la segna; "Annulla".
- "Pulsanti + e −" (`seriePiuMeno`): i campi di serie, riscaldamento e drop da fare hanno `readonly data-pm` (`_pmAttr`) e il
  tocco apre il pannello `#pmpick` (foglio `.tp` come le rotelle, `_pmApri`): −/+ (peso del passo `seriePasso`, scritto
  libero nelle Impostazioni; ripetizioni di 1), tocco sul numero = tastiera numerica (`_pmScrivi`/`_pmFissa`), "Fine" (`_pmOk`)
  scrive i numeri e usa la spunta di sempre. Parte dai numeri scritti, poi dall'ultima volta, poi dalle ripetizioni previste.
  Non nei circuiti, negli esercizi a tempo e nel cardio.
  v53: il pannello si apre gia' pronto a scrivere il numero toccato (peso o ripetizioni, `_pmScrivi`, con la tastiera; il
  numero in grigio-arancio e' il segnaposto: se non si scrive resta quello). ✓ della tastiera (blur senza tocco nel
  pannello: `_pmLascia`) passa dal peso alle ripetizioni, poi segna la serie come Fine. Non conta come ✓: tocco nel
  pannello negli ultimi 400 ms (`_pmTocco`), focus passato altrove (`relatedTarget`), app lasciata (`_pmFin`, pagina
  nascosta), blur voluto (`_pmZitto`). + e − e ,5 non chiudono la tastiera (mousedown fermato). Se dopo ✓ la tastiera
  non si riapre sulle ripetizioni, dopo 900 ms il campo si chiude e resta il pannello. "Tasto ,5" (`serieMezzo`, visibile solo con + e −): mezzo chilo
  in piu' o in meno (`_pmMezzo`: 82 <-> 82,5). Test: `t_rapide`, `t_webkit`.
  v54: interruttore "Modifica il numero" (`serieScrivi`, visibile solo con + e −): spento di base (`'sostituisci'`: campo vuoto, numero
  in grigio); acceso `'modifica'` = il numero resta scritto con il cursore in fondo (`_pmRiempi`, anche dopo + − ,5:
  `_pmRiempiAperti`); cancellato tutto = 0. Test: `t_v54`.
  v55: testo e cursore del campo del pannello sono invisibili (`caret-color`/`color` transparent); li disegna l'app nel
  riquadro (`.pm-eco`, `_pmEco`, cursore `.pm-car` con la classe `fz` sul campo attivo): su iPhone (anche il 13) il cursore
  vero restava dove il campo era prima che il pannello salisse sopra la tastiera. Pulsante grande `#pm-av` (`_pmAvVedi`,
  `_pmAvanti`): con un numero in scrittura "Avanti: ripetizioni" (la tastiera resta, tocco nel pannello) poi "Segna la serie".
  Schermi bassi con la tastiera: niente "± 1 kg" (css/07). Test: `t_webkit_iphone.py` (CUR, pulsante Avanti).
  `tests/webkit/t_webkit_allenamento.py`: un allenamento intero col pannello come su iPhone (SE e 15), fino a Salva, Storico e record.
  v59: "Tasto Segna la serie" (`serieSegna`, spento di base, solo Avanzato, visibile solo con + e −): scrivendo il peso, accanto
  ad Avanti ("Ripetizioni ›", grigio) c'e' "Segna la serie" (`#pm-sg`, come Fine: numeri scritti o in grigio, mai 0 al posto di
  un numero mostrato; peso 0 = "Manca il peso" come sempre). Test: `t_segna`.
  v60: "Passo per ogni esercizio" (`seriePassoEs`, spento di base, solo Avanzato, visibile solo con + e −): nel foglio
  dell'esercizio (Scheda e matita in allenamento) il campo "Passo del peso" (`es-passo`, sotto "A corpo libero", visibile solo
  con l'opzione: `_esPassoMostra`/`_esPasso`) salva `passo` sull'esercizio (0 = quello delle Impostazioni, `_passoBase`);
  copiato nell'allenamento; `_pmPasso` usa quello dell'esercizio aperto nel pannello. Nascosto, il campo tiene il valore
  (salvando non si perde). Test: `t_passo`.

## Esempi delle opzioni e Guida (v52, `js/guida.js`)
- Accanto a 21 opzioni delle Impostazioni un pulsante ⓘ (`.inf-b`, `data-a="inf"`, `data-id` = chiave in `INF`) apre il foglio
  "Esempio": Spenta/Accesa (parte dallo stato non salvato dell'interruttore, non cambia nulla) con un disegno fatto con le
  vere classi dell'app (statico, `inert`), disegnato alla larghezza del telefono e rimpicciolito (`_infMisura`, al minimo 80%),
  altezza uguale nei due stati, e "Altro nella Guida" (domanda `g`). L'ⓘ sta con l'ultima parola (`.inf-w`) e non dentro un
  `<label>` (diventerebbe il suo comando: toccare il nome aprirebbe l'esempio). Un'opzione nuova: voce in `INF` + ⓘ + test.
- Impostazioni › Guida (ultima voce, senza Salva): `GUIDA` = gruppi di domande (`id` unici, che finiscono con "?", testi
  con ’ e “ ”), risposta in paragrafi, `dove` = collegamento finale (`set:<sezione>` o `pg:<pagina>`: chiude le
  Impostazioni, con "Ignora modifiche" se serve, e riduce l'allenamento in corso). Ricerca senza maiuscole, accenti e
  apostrofi; parole di 5+ lettere senza l'ultima (singolare/plurale); tutte le parole devono esserci. Cambiando l'app,
  aggiornare le risposte che ne parlano (si cercano per parola in `guida.js`).
- Storico › "Allenamenti / Note" (`stVista`): solo gli allenamenti con note, con le note (quella dell'esercizio con il suo
  nome). `_notaEs`: la nota dell'esercizio compare (anche nel dettaglio) solo se diversa da quella attuale della scheda,
  che l'allenamento copia all'inizio.

## Progressi
- Senza allenamenti salvati: un solo messaggio (`#prog-vuoto`, classe `p-vuoto` sulla pagina) al posto delle cinque
  sezioni; resta il peso corporeo. Periodi del grafico dei carichi: 3 mesi, 6 mesi, Sempre (di base).
- Frequenza: colonne = allenamenti; verde la settimana con almeno l'obiettivo di giorni diversi (come la serie della Home):
  la spiegazione dice "in giorni diversi", il tocco su una colonna "3 allenamenti in 2 giorni".

## Righe di numeri
- `.stats` / `.sum-stats` (Progressi, Peso, fine allenamento, Storico): ogni numero su una riga (`white-space:nowrap`);
  se uno non ci sta, `_statsAdatta` (utils.js) rimpicciolisce tutta la riga (min 17 px). Parte da solo quando una riga
  compare (MutationObserver in avvio.js) e al ridimensionamento: le righe nuove non hanno bisogno di chiamarlo.

## Idee e cose lasciate aperte
- Il recupero del singolo esercizio (foglio esercizio in Scheda) usa ancora l'elenco fisso di tempi.
- Ci sono due sistemi di trascinamento (Scheda e allenamento):
  da riordinare solo con il confronto pixel e tutti i test.
- `server/worker.js` contiene ancora `TEST_PUSH_HOST` (non impostata sul server, quindi senza effetto).
