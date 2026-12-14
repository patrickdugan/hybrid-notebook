#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
root="$(cd "$(dirname "$0")" && pwd)"
pin=7040f80fddec92401c34587050963fea21e8788f
test "$#" -eq 1
cd "$1"
test "$(git rev-parse HEAD)" = "$pin"
test -z "$(git status --porcelain --untracked-files=normal)"
test "$(cat lean-toolchain)" = leanprover/lean4:v4.28.0
python3 - <<'PY'
import json
m=json.load(open("lake-manifest.json"))
assert next(p["rev"] for p in m["packages"] if p["name"]=="mathlib")=="fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42"
PY
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
lake env bash -euo pipefail -c '
  export LEAN_PATH="$2:$LEAN_PATH"
  for name in MemoryFidelity MemoryFrontier MemoryChannel; do
    lean --root="$1" -DwarningAsError=true -o "$2/$name.olean" "$1/$name.lean" 2>&1 | tee "$2/$name.log"
  done
' _ "$root" "$tmp"
python3 - "$root" "$tmp" <<'PY'
import re, sys
from pathlib import Path
root, temp = map(Path, sys.argv[1:])
allowed = {"propext", "Classical.choice", "Quot.sound"}
count = 0
for module in ("MemoryFidelity", "MemoryFrontier", "MemoryChannel"):
    source = (root/(module+".lean")).read_text()
    log = (temp/(module+".log")).read_text()
    expected = set(re.findall(r"(?m)^#print axioms (\S+)$", source))
    actual = {}
    for name, ax in re.findall(r"'([^']+)' depends on axioms:\s*\[([^\]]*)\]", log):
        assert name not in actual, name
        actual[name] = {x.strip() for x in ax.split(",") if x.strip()}
    for name in re.findall(r"'([^']+)' does not depend on any axioms", log):
        assert name not in actual, name
        actual[name] = set()
    assert expected and actual.keys() == expected, (expected-actual.keys(),actual.keys()-expected)
    for name, axioms in actual.items():
        assert axioms <= allowed, (name, axioms-allowed)
    count += len(actual)
    print(f"{module}: {len(actual)} declarations passed")
print(f"ECDSAFAIL05_LEAN_AXIOM_GATE_PASS ({count} declarations)")
PY
