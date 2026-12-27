#!/bin/sh
# Rebuilds every room picture. Usage: PY=path/to/python sh all.sh
set -e
# Run "$PY render.py export" and "node pack.mjs" first if shapes or cameras changed.
for v in "room on" "desk on" "screen on" "room off" "desk off" "screen off"; do
  "$PY" render.py $v 1 48 2>&1 | grep -E "Error|rendered"
  "$PY" finish.py "$(echo $v | tr ' ' '_')"
done
