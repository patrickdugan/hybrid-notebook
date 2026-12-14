#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
for mode in field translations phase guarded guarded_phase guarded_affine_phase power large; do
  node verify.js "$mode" > "$tmp/$mode.json"
  cmp "$mode.json" "$tmp/$mode.json"
  printf '%s PASS\n' "$mode"
done
