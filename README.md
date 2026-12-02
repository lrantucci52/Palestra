# GymBoard

App per l'allenamento in palestra (scheda, sessioni, timer di recupero, storico, progressi).
Gira nel browser e si installa sull'iPhone da Safari con "Aggiungi alla schermata Home".
È pubblicata con GitHub Pages; i dati restano solo sul telefono (memoria del browser).

## Struttura

```
Palestra.html          la pagina: solo struttura (HTML), collega i file qui sotto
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
  home.js              Home, peso corporeo, calcolatori 1RM e IMC
  scheda.js            giorni, esercizi, programmi, riordino
  storico.js           elenco e dettaglio degli allenamenti
  progressi.js         grafici e calendario
  allenamento.js       sessione, timer, notifiche ntfy, suono, salvataggio automatico
  impostazioni.js      preferenze, backup, tema, installazione
  avvio.js             collega gli eventi e avvia l'app (sempre per ultimo)
sw.js                  service worker: app disponibile anche senza connessione
manifest.webmanifest   nome, icone e colori dell'app installata
icons/                 icone
```

I file `js/` condividono le stesse variabili globali: tutti definiscono solo funzioni e
variabili, tranne `avvio.js`, che esegue l'avvio quando tutto il resto è già caricato.

## Pubblicare una modifica

1. Modifica i file in `css/` o `js/` (o `Palestra.html`).
2. Aumenta la versione di 1 in **due** punti, con lo stesso numero:
   - `sw.js`: `var V = '10';` (diventa '11')
   - `Palestra.html`: tutti i `?v=10` dei file css e js (diventano `?v=11`)
3. Pubblica. Sul telefono la versione nuova arriva alla seconda apertura dell'app
   (la prima scarica gli aggiornamenti in background). I dati non vengono toccati.

Se aggiungi o rinomini un file in `css/` o `js/`, aggiornalo anche negli elenchi `CSS_FILES` / `JS_FILES`
di `sw.js`, altrimenti quel file non sarà disponibile offline.
