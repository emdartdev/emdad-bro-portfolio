#!/bin/sh
# Rebuilds the pictures after a change to computer.py only. Usage: PY=path/to/python sh computer.sh
set -e
"$PY" render.py export 2>&1 | grep -E "Error|export"; node pack.mjs
for v in "desk on 48 patch" "room on 64 patch" "screen on 32" "desk off 48 patch" "room off 64 patch" "screen off 32"; do
  set -- $v; "$PY" render.py $1 $2 1 $3 $4 2>&1 | grep -E "Error|rendered"
  "$PY" finish.py "$1_$2"
done
