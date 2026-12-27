#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
root="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$root/../.." && pwd)"
test "$#" -eq 1
cd "$1"
test "$(git rev-parse HEAD)" = fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42
test "$(cat lean-toolchain)" = leanprover/lean4:v4.28.0
test -z "$(git status --porcelain --untracked-files=normal)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/src" "$tmp/olean"
cp "$repo/research/ecdsafail_astra/hn_astra_01_audit_02/RecordAudit.lean" "$tmp/src/"
test "$(git hash-object "$tmp/src/RecordAudit.lean")" = 04913cba807a69d094470c96875f000007fab056
cp "$root/"*.lean "$tmp/src/"
lake env bash -euo pipefail -c '
  export LEAN_PATH="$2:$LEAN_PATH"
  for name in RecordAudit WordKernel TensorCertificate; do
    lean --root="$1" -DwarningAsError=true -o "$2/$name.olean" "$1/$name.lean" 2>&1 | tee "$2/$name.log"
  done
' _ "$tmp/src" "$tmp/olean"
python3 - "$tmp/src" "$tmp/olean" <<'PY'
import re, sys
from pathlib import Path
root,tmp=map(Path,sys.argv[1:])
allowed={"propext","Classical.choice","Quot.sound"}
total=0
for mod,n in (("RecordAudit",21),("WordKernel",14),("TensorCertificate",13)):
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
    if mod!="RecordAudit":
        total+=n
    print(f"{mod}: {n} declarations passed")
print(f"HN_MATH_03_04_AXIOM_GATE_PASS ({total} new declarations)")
PY
