#!/bin/bash
# GymBoard: giro completo dei controlli. Uso:  tests/esegui.sh  [--insieme]  [--tutto]
#   --insieme  quattro prove alla volta (circa 7 minuti invece di 20); una non superata si rifa' da sola, e vale quella
#   --tutto    aggiunge le prove lunghe (notifiche ntfy, circa 15 minuti; velocita' di avvio)
# Serve: node con playwright (e il suo Chromium), python3. Le foto e i file temporanei vanno in tests/out/.
set -u
T="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$T/.." && pwd)"; cd "$T"; mkdir -p out
# Alla fine: "TUTTO VERDE" (uscita 0) oppure l'elenco delle prove non superate (uscita 1). Una prova senza la riga del
# risultato (bloccata, scaduta) conta come non superata.
KO=()
esito(){ # $1 = nome, $2 = riga stampata, $3 = espressione che deve esserci per dire "superata"
  if echo "$2" | grep -qE "FAIL|INTERROTTO" || ! echo "$2" | grep -qE "$3"; then KO+=("$1"); fi; }
echo "== codice (ESLint) e pagina (html-validate)"; ./lint.sh || { echo "   ATTENZIONE: controllo del codice non superato"; KO+=("lint"); }
PROVE="t_zero t_aggiunte t_spieg t_ultima t_pull t_recupero t_eschiudi t_unoalla t_righe t_final t_giorni t_peso t_home t_widget t_apertura t_backup t_bkcifrato t_circuito t_fogli t_corpo t_superset t_dati t_primo t_benvenuto t_azzera t_report t_spunta t_audit t_foto t_storico t_xss t_sicurezza t_nav t_mini t_audio t_swipe t_sri t_indietro t_revisione t_esterno t_modifica t_rapide t_controllo49 t_guida t_v54 t_profili t_segna t_passo t_stretch t_schema t_incorsa t_tenere t_v64 t_v65 t_v66 t_v67 t_testi"
PROVE2="t_worker t_sync t_novita t_push"   # senza browser o con il server simulato
una(){ timeout 500 node --no-warnings $1.js 2>&1 | grep -E "RISULTATO|INTERROTTO|FAIL" | tr '\n' ' '; }
INSIEME=0; TUTTO=0; for x in "$@"; do [ "$x" = "--insieme" ] && INSIEME=1; [ "$x" = "--tutto" ] && TUTTO=1; done
if [ $INSIEME = 1 ]; then
  rm -rf out/insieme; mkdir -p out/insieme; export -f una
  # la piu' lunga (t_sync) per prima: partendo per ultima restava da sola alla fine
  { echo t_sync; printf '%s\n' $PROVE $PROVE2 | grep -vx t_sync; } | xargs -P 4 -I{} bash -c 'una {} > out/insieme/{}.txt'
fi
for t in $PROVE $PROVE2; do
  printf "%-14s " $t
  if [ $INSIEME = 1 ]; then r=$(cat out/insieme/$t.txt)
    if echo "$r" | grep -qE "FAIL|INTERROTTO" || ! echo "$r" | grep -qE "RISULTATO.* 0 falliti"; then echo "insieme alle altre: $r"; printf "%-14s da sola: " $t; r=$(una $t); fi
  else r=$(una $t); fi
  echo "$r"; esito $t "$r" "RISULTATO.* 0 falliti"
done
printf "%-14s " t_fs; r=$(timeout 120 node t_fs.js 2>&1 | grep -E '"overlap"|errori' | tr -d ' \n'); echo "$r"; esito t_fs "$r" '"overlap":false.*errori:nessuno|errori:nessuno.*"overlap":false'
printf "%-14s " "t_fs2"; r="problemi: $(timeout 200 node t_fs2.js 2>&1 | grep -ciE 'fail|sovrappost|errori: \[')"; echo "$r"; esito t_fs2 "$r" "^problemi: 0$"
printf "%-14s " t_layout; timeout 590 node t_layout.js > out/layout.txt 2>&1; head -n1 out/layout.txt; tail -n +2 out/layout.txt | head -5
esito t_layout "$(sed -n 2p out/layout.txt)" "^NESSUN PROBLEMA$"
printf "%-14s " t_monkey; r=$(timeout 590 node t_monkey.js 2>&1 | tail -n 1); echo "$r"; esito t_monkey "$r" "NESSUN ERRORE"
# service worker: su http (non file://) da una copia dell'app, che il test modifica
C="$T/out/sw"; prep(){ rm -rf "$C"; mkdir -p "$C"; cp -r "$R/Palestra.html" "$R/sw.js" "$R/manifest.webmanifest" "$R/css" "$R/js" "$R/icons" "$C/";
  sed -i "s/location.protocol==='https:'/(location.protocol==='https:'||location.hostname==='localhost')/g" "$C/js/impostazioni.js"; }
prep; (cd "$C" && exec python3 -m http.server 8778 --bind 127.0.0.1 >/dev/null 2>&1) & SRV=$!; sleep 1
printf "%-14s " t_sw; r=$(timeout 200 node t_sw.js "$C" 2>&1 | grep -E "RISULTATO|FAIL|INTERROTTO"); echo "$r"; esito t_sw "$r" "RISULTATO.* 0 falliti"
prep; printf "%-14s " t_swpush; r=$(timeout 200 node t_swpush.js "$C" 8778 2>&1 | grep -E "RISULTATO|FAIL|INTERROTTO"); echo "$r"; esito t_swpush "$r" "RISULTATO.* 0 falliti"
kill $SRV 2>/dev/null
if [ $TUTTO = 1 ]; then
  printf "%-14s " t_ntfy; r=$(timeout 1200 node t_ntfy.js 2>&1 | grep -E "RISULTATO|FAIL|INTERROTTO"); echo "$r"; esito t_ntfy "$r" "RISULTATO.* 0 falliti"
  echo "t_perf (avvio con telefono lento simulato):"; timeout 200 node t_perf.js 2>&1 | grep -E "giro|errori"
fi
if [ ${#KO[@]} -eq 0 ]; then echo "FINE: TUTTO VERDE"; exit 0; fi
echo "FINE: NON SUPERATE: ${KO[*]}"; exit 1
