#!/bin/sh
# Rebuilds the pictures after a change to wall_art() only. Usage: PY=path/to/python sh wall.sh
set -e
"$PY" render.py export 2>&1 | grep -E "Error|export"; node pack.mjs
for v in "desk on 48" "room on 64" "screen on 32" "desk off 48" "room off 64" "screen off 32"; do
  set -- $v; "$PY" render.py $1 $2 1 $3 wall 2>&1 | grep -E "Error|rendered"
  "$PY" finish.py "$1_$2"
done
