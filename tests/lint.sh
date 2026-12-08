#!/bin/bash
# Controllo del codice: ESLint sui file js (uniti nell'ordine di caricamento, condividono le variabili globali),
# ESLint sul server delle notifiche, html-validate sulla pagina. Installa da solo gli strumenti la prima volta.
set -e
T="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$T/.." && pwd)"; mkdir -p "$T/out"; cd "$T/lint"
[ -d node_modules ] || npm install --silent --no-audit --no-fund >/dev/null
# l'elenco e l'ordine dei file si leggono dalla pagina (una sola fonte; tests/t_struttura.js controlla che sw.js sia uguale)
for f in $(grep -oE '<script src="js/[a-z-]+\.js' "$R/Palestra.html" | sed -E 's#.*js/##'); do cat "$R/js/$f"; echo; done > "$T/out/tutto.js"
node "$T/t_struttura.js" && echo "   struttura: nessun problema"
./node_modules/.bin/eslint --no-ignore -c .eslintrc.json "$T/out/tutto.js" && echo "   app: nessun problema"
./node_modules/.bin/eslint --no-ignore -c .eslintrc.json --parser-options=sourceType:module --env es2022 "$R/server/worker.js" && echo "   server: nessun problema"
./node_modules/.bin/html-validate --config .htmlvalidate.json "$R/Palestra.html" "$R/index.html" && echo "   pagina: nessun problema"
