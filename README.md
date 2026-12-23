# GymBoard

App per l'allenamento in palestra (scheda, sessioni, timer di recupero, storico, progressi).
Gira nel browser e si installa sull'iPhone da Safari con "Aggiungi alla schermata Home".
È pubblicata con GitHub Pages; i dati restano sul telefono (memoria del browser). Con un account facoltativo
(Impostazioni › Account) si sincronizzano tra più dispositivi, cifrati sul telefono prima di partire.

## Struttura

```
Palestra.html          la pagina: solo struttura (HTML), collega i file qui sotto
index.html             indirizzo corto (lrantucci52.github.io/Palestra/): apre subito Palestra.html
css/                   stile, caricato in ordine numerico (le regole dopo prevalgono)
  01-tema.css          colori chiaro/scuro, caratteri, icone, base
  02-layout.css        barra in basso, pagine, card, liste, pulsanti, campi, messaggi
  03-allenamento.css   allenamento: recupero, card esercizio, serie, drop, riscaldamento
  04-pagine.css        programmi, progressi, storico, peso, 1RM, impostazioni
  05-timer.css         dettagli allenamento e timer a schermo intero
  06-fogli.css         fogli di modifica, interruttori, avvisi, barra Annulla, riepiloghi
  07-dettagli.css      ritocchi a scheda, storico, progressi; aree di tocco; riordino
js/                    funzioni, caricate in quest'ordine
  utils.js             conferme, icone, date, navigazione, messaggi
  dati.js              dati: lettura, salvataggio, annulla
  peso.js              pagina Peso corporeo, calcolatori 1RM e IMC
  home.js              Home a widget (scelti e ordinati)
  scheda.js            elenco dei giorni, cardio e circuiti della scheda, programmi, riordino di giorni ed esercizi
  scheda-giorno.js     foglio di un giorno: nome, colore e i suoi esercizi, con Annulla e Salva
  scheda-esercizio.js  foglio di modifica dell'esercizio (opzioni avanzate, presa, ripetizioni per serie)
  storico.js           elenco e dettaglio degli allenamenti, vista delle sole note
  progressi.js         grafici e calendario
  allenamento.js       sessione, serie, riscaldamento e drop
  allenamento-cambi.js cambiare un allenamento in corso: matita, esercizi aggiunti e tolti
  allenamento-gesti.js allenamento ridotto col dito, riordino degli esercizi in allenamento
  serie-rapide.js      inserimento rapido delle serie (copia, pannello + e −) e spunta automatica
  da-tenere.js         fine allenamento: "Da tenere nella scheda"
  fine-allenamento.js  fine allenamento, salvataggio automatico, ripresa di un allenamento interrotto
  circuiti.js          cardio e circuiti durante l'allenamento
  stretching.js        stretching: foglio nella scheda e scheda durante l'allenamento (spunte, conto alla rovescia)
  recupero.js          timer di recupero, schermo intero, suono
  notifiche.js         notifiche (GymBoard o ntfy)
  impostazioni.js      preferenze, attivazione notifiche, elenchi esercizi e prese, tema, installazione
  backup.js            backup (anche cifrato), promemoria, CSV, Cancella tutti i dati, ripristino
  benvenuto.js         schermata di benvenuto della prima apertura
  guida.js             esempi delle opzioni (ⓘ nelle Impostazioni) e Guida con domande e risposte
  account.js           account e sincronizzazione tra dispositivi (cifratura, unione dei dati)
  profili.js           profili (più persone o modi di allenarsi) e livelli Principiante/Avanzato
  comandi.js           elenco di tutti i pulsanti e i campi: quale funzione chiama ognuno
  avvio.js             collega gli eventi e avvia l'app (sempre per ultimo)
  lib/                 Chart.js 4.5.1 (grafici), file originale; la versione è nel nome
sw.js                  service worker: app offline, mostra le notifiche di GymBoard
server/                server delle notifiche e degli account (Cloudflare Workers + D1, piano gratuito)
  worker.js            notifiche (ora di fine recupero, promemoria del backup) e account (/sync/: buste cifrate)
  wrangler.toml        configurazione per la pubblicazione
manifest.webmanifest   nome, icone e colori dell'app installata
icons/                 icone
tests/                 controlli automatici (tests/esegui.sh); dati inventati, nessun dato personale
CLAUDE.md              come si lavora al progetto: regole, controlli, trappole note
```

I file `js/` condividono le stesse variabili globali: tutti definiscono solo funzioni e
variabili, tranne `avvio.js`, che esegue l'avvio quando tutto il resto è già caricato
(lo controlla `tests/t_struttura.js`, insieme agli elenchi dei file e ai numeri di versione).

## Pubblicare una modifica

1. Modifica i file in `css/` o `js/` (o `Palestra.html`).
2. Aumenta la versione di 1 in **due** punti, con lo stesso numero:
   - `sw.js`: `var V = '68';` (diventa '69')
   - `Palestra.html`: tutti i `?v=68` dei file css e js (diventano `?v=69`)
3. Fai girare i controlli: `tests/esegui.sh` (servono node con playwright e python3). Tutto deve passare.
4. Pubblica. Sul telefono la versione nuova arriva alla seconda apertura dell'app
   (la prima scarica gli aggiornamenti in background). I dati non vengono toccati.

Se aggiungi o rinomini un file in `css/` o `js/`, aggiornalo nella pagina e negli elenchi `CSS_FILES` / `JS_FILES`
di `sw.js`, altrimenti quel file non sarà disponibile offline.

## Notifiche di fine recupero

Due canali, scelti in Impostazioni › Notifica a telefono bloccato:
- **GymBoard**: notifiche dell'app (Web Push), all'ora esatta, tramite il server in `server/`.
  Si attivano sull'iPhone aprendo GymBoard dall'icona della schermata Home (iOS 16.4 o successivo).
- **App ntfy**: avviso tramite ntfy.sh e la sua app. Resta come riserva se GymBoard non è attiva.

Il server riceve l'indirizzo anonimo di notifica del telefono, l'ora e un testo sempre uguale: nessun esercizio, peso,
scheda o storico. Il nome del prossimo esercizio lo aggiunge il telefono quando la notifica arriva (`sw.js`).
Con ntfy il nome dell'esercizio sta invece nel messaggio, che passa dal server pubblico ntfy.sh.
La chiave privata di firma (VAPID) **non è nel repository**: è salvata solo nei segreti del server.

Ripubblicare il server (dalla cartella `server/`, con un token Cloudflare):
```
npx wrangler deploy
```
Nuove chiavi (solo se servisse): `npx wrangler secret put VAPID_JWK` e `npx wrangler secret put VAPID_PUBLIC`,
poi aggiorna `PUSH_KEY` in `js/notifiche.js`; su ogni iPhone va ripremuto "Attiva notifiche".

## Account e sincronizzazione

Facoltativi (Impostazioni › Account, o "Hai un account? Accedi" e l'ultima pagina del benvenuto); chi usava già
GymBoard li scopre da una schermata delle novità, una volta. Con l'account il backup resta, ma il suo promemoria parte
spento e la riga della Home non compare (si riaccende in Impostazioni › Backup). Il server è lo stesso delle
notifiche (`server/worker.js`, percorsi `/sync/...`) con un database D1 collegato come `DB`; le tabelle si creano
da sole. Senza database collegato il resto funziona e l'Account dice che il server non è ancora attivo.

- Dalla password il telefono ricava due chiavi (PBKDF2 600.000 giri + HKDF): una di accesso (al server ne arriva
  solo l'impronta) e una per i dati, che non lascia mai il telefono. Al server arriva una busta compressa e cifrata
  (AES-GCM): nessuna scheda, peso o nome leggibile. Password dimenticata = dati del cloud non recuperabili.
- Il telefono resta la fonte principale: si sincronizza all'apertura, dopo ogni modifica, al ritorno della rete,
  ogni 5 minuti con l'app aperta; mai durante un allenamento o con un foglio aperto.
- Unione a tre vie con l'ultima versione comune (tenuta sul telefono): allenamenti per id, pesate per giorno,
  programmi per id, impostazioni per voce; doppia modifica = vince il dispositivo modificato per ultimo. Scrittura
  condizionata sul server: nessun dispositivo sovrascrive l'altro. Il server tiene le 5 versioni precedenti.
- Collegare il database (una volta, dal pannello Cloudflare): D1 SQL database › Create Database `gymboard-sync`
  (posizione Europa occidentale); poi Workers & Pages › gymboard-push › Bindings › Add binding › D1 database,
  Variable name `DB`; infine incollare `server/worker.js` in Edit code e Deploy.

- Codice di invito (facoltativo): Workers & Pages › gymboard-push › Settings › Variables and Secrets › Add,
  nome `INVITO`, valore = il codice scelto. Da allora per creare un account serve quel codice (l'app lo chiede);
  chi ha già un account non nota differenze. Tolta la variabile, tutto torna come prima.
- Limiti del server: 10 accessi sbagliati di fila dalla stessa rete = 15 minuti di pausa per quella rete (non per il
  proprietario dell'account); 5 account nuovi al giorno per rete; 40 account in tutto; 120 richieste al minuto per
  rete. Delle reti si tiene solo un'impronta, al massimo per un giorno.

## Sicurezza

- Nel repository pubblico c'è solo il codice: nessun dato personale, nessuna chiave privata.
- Nessun programma arriva da altri siti: anche Chart.js (grafici) è nel repository, in versione fissa, e
  `tests/t_struttura.js` controlla che sia identico all'originale (impronta SHA-384).
- I testi presi dai dati (nomi, note, backup importati) sono sempre protetti prima di finire nella pagina;
  i codici di un backup importato vengono ripuliti.
