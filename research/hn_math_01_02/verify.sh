#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
root="$(cd "$(dirname "$0")" && pwd)"
test "$#" -eq 1
cd "$1"
test "$(git rev-parse HEAD)" = fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42
test "$(cat lean-toolchain)" = leanprover/lean4:v4.28.0
test -z "$(git status --porcelain --untracked-files=normal)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
for module in RankOneStability WitnessMoments; do
  lake env lean --root="$root" -DwarningAsError=true "$root/$module.lean" 2>&1 | tee "$tmp/$module.log"
done
python3 - "$root" "$tmp" <<'PY'
import re, sys
from pathlib import Path
root,tmp=map(Path,sys.argv[1:])
allowed={"propext","Classical.choice","Quot.sound"}
total=0
for mod,n in (("RankOneStability",18),("WitnessMoments",8)):
    expected=set(re.findall(r"(?m)^#print axioms (\S+)$",(root/(mod+".lean")).read_text()))
    log=(tmp/(mod+".log")).read_text()
    actual={}
    for name, ax in re.findall(r"'([^']+)' depends on axioms:\s*\[([^\]]*)\]",log):
        assert name not in actual,name
        actual[name]={x.strip() for x in ax.split(",") if x.strip()}
    for name in re.findall(r"'([^']+)' does not depend on any axioms",log):
        assert name not in actual,name
        actual[name]=set()
    assert len(expected)==n and expected==actual.keys(),(mod,expected-actual.keys(),actual.keys()-expected)
    for name,ax in actual.items():
        assert ax<=allowed,(name,ax-allowed)
    total+=n
    print(f"{mod}: {n} declarations passed")
print(f"HN_MATH_01_02_AXIOM_GATE_PASS ({total} declarations)")
PY
