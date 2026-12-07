#!/bin/bash
# GymBoard: giro completo dei controlli. Uso:  tests/esegui.sh  [--tutto]
#   --tutto  aggiunge le prove lunghe (notifiche ntfy, circa 15 minuti; velocita' di avvio)
# Serve: node con playwright (e il suo Chromium), python3. Le foto e i file temporanei vanno in tests/out/.
set -u
T="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$T/.." && pwd)"; cd "$T"; mkdir -p out
echo "== codice (ESLint) e pagina (html-validate)"; ./lint.sh || echo "   ATTENZIONE: controllo del codice non superato"
for t in t_zero t_aggiunte t_spieg t_ultima t_pull t_recupero t_eschiudi t_unoalla t_righe t_final t_giorni t_peso t_home t_widget t_apertura t_backup t_bkcifrato t_circuito t_fogli t_corpo t_superset t_dati t_primo t_benvenuto t_azzera t_report t_spunta t_audit t_foto t_storico t_xss t_nav t_mini t_audio t_swipe t_sri t_indietro t_revisione; do
  printf "%-14s " $t; timeout 500 node $t.js 2>&1 | grep -E "RISULTATO|INTERROTTO|FAIL" | tr '\n' ' '; echo
done
printf "%-14s " t_worker; timeout 60 node t_worker.js 2>&1 | grep -E "RISULTATO|FAIL|INTERROTTO"
printf "%-14s " t_sync; timeout 300 node --no-warnings t_sync.js 2>&1 | grep -E "RISULTATO|FAIL|INTERROTTO"
printf "%-14s " t_novita; timeout 400 node --no-warnings t_novita.js 2>&1 | grep -E "RISULTATO|FAIL|INTERROTTO"
printf "%-14s " t_push; timeout 200 node t_push.js 2>&1 | grep -E "RISULTATO|FAIL|INTERROTTO"
printf "%-14s " t_fs; timeout 120 node t_fs.js 2>&1 | grep -E '"overlap"|errori' | tr -d ' \n'; echo
printf "%-14s " "t_fs2"; echo "problemi: $(timeout 200 node t_fs2.js 2>&1 | grep -ciE 'fail|sovrappost|errori: \[')"
printf "%-14s " t_layout; timeout 590 node t_layout.js > out/layout.txt 2>&1; head -n1 out/layout.txt; grep -v "co sel" out/layout.txt | tail -n +2 | head -5
printf "%-14s " t_monkey; timeout 590 node t_monkey.js 2>&1 | tail -n 1
# service worker: su http (non file://) da una copia dell'app, che il test modifica
C="$T/out/sw"; prep(){ rm -rf "$C"; mkdir -p "$C"; cp -r "$R/Palestra.html" "$R/sw.js" "$R/manifest.webmanifest" "$R/css" "$R/js" "$R/icons" "$C/";
  sed -i "s/location.protocol==='https:'/(location.protocol==='https:'||location.hostname==='localhost')/g" "$C/js/impostazioni.js"; }
prep; (cd "$C" && exec python3 -m http.server 8778 --bind 127.0.0.1 >/dev/null 2>&1) & SRV=$!; sleep 1
printf "%-14s " t_sw; timeout 200 node t_sw.js "$C" 2>&1 | grep -E "RISULTATO|FAIL"
prep; printf "%-14s " t_swpush; timeout 200 node t_swpush.js "$C" 8778 2>&1 | grep -E "RISULTATO|FAIL"
kill $SRV 2>/dev/null
if [ "${1:-}" = "--tutto" ]; then
  printf "%-14s " t_ntfy; timeout 1200 node t_ntfy.js 2>&1 | grep -E "RISULTATO|FAIL|INTERROTTO"
  echo "t_perf (avvio con telefono lento simulato):"; timeout 200 node t_perf.js 2>&1 | grep -E "giro|errori"
fi
echo FINE
