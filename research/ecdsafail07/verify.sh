#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
root="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$root/../.." && pwd)"
pin=7040f80fddec92401c34587050963fea21e8788f
dep=634dcac1864500d92a2f7d0c04f9a1bd9b488bd3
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
mkdir "$tmp/src" "$tmp/olean"
for row in \
  'MemoryFidelity.lean 428b3d0db91e38f2984a4c49e5305d67d2e9c362' \
  'MemoryFrontier.lean aae600ff6dcea7f03dae2c3cb24b962a7230f552'; do
  read -r name hash <<< "$row"
  git -C "$repo" show "$dep:research/ecdsafail04/$name" > "$tmp/src/$name"
  test "$(git hash-object "$tmp/src/$name")" = "$hash"
done
cp "$repo/research/ecdsafail06/StoppingMemory.lean" "$tmp/src/"
test "$(git hash-object "$tmp/src/StoppingMemory.lean")" = 09fd6b6b6172c80a8c5c14a87bbdb6adfdc22b6c
cp "$root/"*.lean "$tmp/src/"
lake env bash -euo pipefail -c '
  export LEAN_PATH="$2:$LEAN_PATH"
  for name in MemoryFidelity MemoryFrontier StoppingMemory CyclicInstrument StoppedChannel CyclicMixture StoppedAttain; do
    lean --root="$1" -DwarningAsError=true -o "$2/$name.olean" "$1/$name.lean" 2>&1 | tee "$2/$name.log"
  done
' _ "$tmp/src" "$tmp/olean"
python3 - "$tmp/src" "$tmp/olean" <<'PY'
import re, sys
from pathlib import Path
root,temp=map(Path,sys.argv[1:])
allowed={"propext","Classical.choice","Quot.sound"}
new=0
for mod in ("MemoryFidelity","MemoryFrontier","StoppingMemory","CyclicInstrument","StoppedChannel","CyclicMixture","StoppedAttain"):
    expected=set(re.findall(r"(?m)^#print axioms (\S+)$",(root/(mod+".lean")).read_text()))
    log=(temp/(mod+".log")).read_text()
    actual={}
    for name,ax in re.findall(r"'([^']+)' depends on axioms:\s*\[([^\]]*)\]",log):
        assert name not in actual,name
        actual[name]={x.strip() for x in ax.split(",") if x.strip()}
    for name in re.findall(r"'([^']+)' does not depend on any axioms",log):
        assert name not in actual,name
        actual[name]=set()
    assert expected and expected==actual.keys(),(mod,expected-actual.keys(),actual.keys()-expected)
    for name,ax in actual.items():
        assert ax<=allowed,(name,ax-allowed)
    print(f"{mod}: {len(actual)} declarations passed")
    if mod in ("CyclicInstrument","StoppedChannel","CyclicMixture","StoppedAttain"):
        new+=len(actual)
print(f"ECDSAFAIL07_LEAN_AXIOM_GATE_PASS ({new} new declarations)")
PY
