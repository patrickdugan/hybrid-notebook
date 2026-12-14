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
lake env lean --root="$root" -DwarningAsError=true "$root/FiniteCertificates.lean" 2>&1 | tee "$tmp/axioms.txt"
python3 - "$root/FiniteCertificates.lean" "$tmp/axioms.txt" <<'PY'
import re,sys
from pathlib import Path
source,log=(Path(p).read_text() for p in sys.argv[1:])
expected=set(re.findall(r"(?m)^#print axioms (\S+)$",source))
actual={}
for name,ax in re.findall(r"'([^']+)' depends on axioms:\s*\[([^\]]*)\]",log):
    assert name not in actual,name
    actual[name]={x.strip() for x in ax.split(",") if x.strip()}
for name in re.findall(r"'([^']+)' does not depend on any axioms",log):
    assert name not in actual,name
    actual[name]=set()
allowed={"propext","Classical.choice","Quot.sound"}
assert len(expected)==23 and expected==actual.keys(),(expected-actual.keys(),actual.keys()-expected)
for name,ax in actual.items():
    assert ax<=allowed,(name,ax-allowed)
print(f"HN_MATH_06_AXIOM_GATE_PASS ({len(actual)} declarations)")
PY
