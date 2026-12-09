#!/usr/bin/env bash
# Uso: scripts/render_all.sh <videoDir> <framesDir> [workers=4] — renderiza todos los cuadros en paralelo
set -e
VD=$1; OUT=$2; N=${3:-4}; mkdir -p "$OUT"
TOTAL=$(node scripts/render_rig.js "$VD" "$OUT/.probe" 0 0 2>&1 | sed -n 's/^total frames //p'); rm -rf "$OUT/.probe"
CH=$(( (TOTAL + N - 1) / N ))
for i in $(seq 0 $((N-1))); do node scripts/render_rig.js "$VD" "$OUT" $((i*CH)) $(((i+1)*CH)) > "$OUT/w$i.log" 2>&1 & done
wait; echo "rendered $(ls $OUT/*.jpg | wc -l)/$TOTAL"
