#!/bin/bash
# Tutte le prove con il motore di Safari (t_webkit*.py), ognuna isolata: suoi processi, sua /tmp, suo schermo. Senza isolarle si
# spengono il browser a vicenda. Prima tre alla volta, poi da sole quelle che misurano gesti e animazioni (dipendono dai tempi: con
# altre prove accanto falliscono). Una non superata si rifa' da sola, e vale quella. Circa 12 minuti.
# Uso (da amministratore, dopo prepara.sh; non insieme a tests/esegui.sh):  tests/webkit/insieme.sh [nome della prova ...]
# Risultati in tests/out/webkit/. Finisce con "FINE: TUTTO VERDE" (uscita 0) o "FINE: NON SUPERATE: ..." (uscita 1).
set -u
W="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$W/../.." && pwd)"; L="$R/tests/out/webkit"; rm -rf "$L"; mkdir -p "$L"; export R L
SOLE="t_webkit t_webkit_iphone"
TUTTE="${*:-$(cd "$W" && ls t_webkit*.py | sed 's/\.py$//' | tr '\n' ' ')}"
isolata(){ # $1 = prova, $2 = numero dello schermo
  local P; P="$(mktemp -d /var/tmp/gb-wk.XXXXXX)"; mkdir -p "$P/home" "$P/.X11-unix"; chmod 1777 "$P/.X11-unix"
  unshare --mount --fork --pid --mount-proc bash -c '
    export HOME=/tmp/home DISPLAY=:$2; mkdir -p /var/tmp/gb-app; mount --bind "$R" /var/tmp/gb-app; mount --bind "$3" /tmp; cd /var/tmp/gb-app
    Xvfb :$2 -screen 0 1400x2700x24 >/dev/null 2>&1 & sleep 1
    timeout 900 python3 "tests/webkit/$1.py"; e=$?; kill %1; exit $e' _ "$1" "$2" "$P" > "$L/$1.txt" 2>&1
  local e=$?; [ -d "$P/gb-wk-foto" ] && cp -r "$P/gb-wk-foto/." "$L/foto/" 2>/dev/null; rm -rf "$P"; return $e
}
una(){ if isolata "$1" "$2" && ! grep -q FAIL "$L/$1.txt"; then echo "$1: superata ($(grep -c '^ *ok' "$L/$1.txt") controlli)"; else echo "$1: NON SUPERATA${3:-, da rifare da sola}"; echo "$1" >> "$L/ko${3:+2}"; grep -E "FAIL|INTERROTTO" "$L/$1.txt" | cut -c1-240; fi; }
export -f una isolata; mkdir -p "$L/foto"
i=60; for t in $TUTTE; do case " $SOLE " in *" $t "*) ;; *) i=$((i+1)); echo "$t $i";; esac; done | xargs -P 3 -L1 bash -c 'una "$0" "$1"'
for t in $TUTTE; do case " $SOLE " in *" $t "*) una "$t" 59;; esac; done
for t in $(sort -u "$L/ko" 2>/dev/null); do una "$t" 59 " nemmeno da sola"; done
if [ ! -s "$L/ko2" ]; then echo "FINE: TUTTO VERDE"; exit 0; fi
echo "FINE: NON SUPERATE: $(tr '\n' ' ' < "$L/ko2")"; exit 1
