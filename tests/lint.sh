#!/bin/bash
# Controllo del codice: ESLint sui file js (uniti nell'ordine di caricamento, condividono le variabili globali),
# ESLint sul server delle notifiche, html-validate sulla pagina. Installa da solo gli strumenti la prima volta.
set -e
T="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$T/.." && pwd)"; mkdir -p "$T/out"; cd "$T/lint"
[ -d node_modules ] || npm install --silent --no-audit --no-fund >/dev/null
for f in utils dati home scheda storico progressi allenamento circuiti recupero impostazioni guida account profili avvio; do cat "$R/js/$f.js"; echo; done > "$T/out/tutto.js"
./node_modules/.bin/eslint --no-ignore -c .eslintrc.json "$T/out/tutto.js" && echo "   app: nessun problema"
./node_modules/.bin/eslint --no-ignore -c .eslintrc.json --parser-options=sourceType:module --env es2022 "$R/server/worker.js" && echo "   server: nessun problema"
./node_modules/.bin/html-validate --config .htmlvalidate.json "$R/Palestra.html" "$R/index.html" && echo "   pagina: nessun problema"
