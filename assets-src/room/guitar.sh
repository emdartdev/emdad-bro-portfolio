#!/bin/sh
# Rebuilds the pictures after a change to guitar.py only. Usage: PY=path/to/python sh guitar.sh
set -e
"$PY" render.py export 2>&1 | grep -E "Error|export"; node pack.mjs
for v in "desk on 64" "room on 64" "desk off 64" "room off 64"; do
  set -- $v; "$PY" render.py $1 $2 1 $3 guitar 2>&1 | grep -E "Error|rendered"
  "$PY" finish.py "$1_$2"
done
