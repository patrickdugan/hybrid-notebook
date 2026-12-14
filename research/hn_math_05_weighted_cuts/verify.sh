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
git -C "$repo" show 634dcac1864500d92a2f7d0c04f9a1bd9b488bd3:research/ecdsafail04/MemoryFidelity.lean > "$tmp/src/MemoryFidelity.lean"
test "$(git hash-object "$tmp/src/MemoryFidelity.lean")" = 428b3d0db91e38f2984a4c49e5305d67d2e9c362
git -C "$repo" show 6ac5f1c3b583353cd8018c4e09e799a20468acf5:research/hn_math_05/TranscriptBound.lean > "$tmp/src/TranscriptBound.lean"
test "$(git hash-object "$tmp/src/TranscriptBound.lean")" = bf4da4decb00d94ff0bace8a25efa147f6360ca1
git -C "$repo" show cd46518a82b7943fe1cf5c97910bde77e2f20477:research/hn_math_05_composition/TwoCutAudit.lean > "$tmp/src/TwoCutAudit.lean"
test "$(git hash-object "$tmp/src/TwoCutAudit.lean")" = d240c69661f484daea46b6d9b2736c75209aa32d
git -C "$repo" show 1654d7cf99e10a001fb050c5f3e16a712c8c7e58:research/hn_math_05_weighted/WeightedTranscript.lean > "$tmp/src/WeightedTranscript.lean"
test "$(git hash-object "$tmp/src/WeightedTranscript.lean")" = 58ac046e571794674aec03c6c6d4001bfbaf1e67
cp "$root/WeightedTwoCut.lean" "$tmp/src/"
lake env bash -euo pipefail -c '
  export LEAN_PATH="$2:$LEAN_PATH"
  for name in MemoryFidelity TranscriptBound TwoCutAudit WeightedTranscript WeightedTwoCut; do
    lean --root="$1" -DwarningAsError=true -o "$2/$name.olean" "$1/$name.lean" 2>&1 | tee "$2/$name.log"
  done
' _ "$tmp/src" "$tmp/olean"
python3 - "$tmp/src" "$tmp/olean" <<'PY'
import re,sys
from pathlib import Path
root,tmp=map(Path,sys.argv[1:])
allowed={"propext","Classical.choice","Quot.sound"}
for mod,n in (("MemoryFidelity",12),("TranscriptBound",12),("TwoCutAudit",9),("WeightedTranscript",33),("WeightedTwoCut",5)):
    expected=set(re.findall(r"(?m)^#print axioms (\S+)$",(root/(mod+".lean")).read_text()))
    log=(tmp/(mod+".log")).read_text()
    actual={}
    for name,ax in re.findall(r"'([^']+)' depends on axioms:\s*\[([^\]]*)\]",log):
        assert name not in actual,name
        actual[name]={x.strip() for x in ax.split(",") if x.strip()}
    for name in re.findall(r"'([^']+)' does not depend on any axioms",log):
        assert name not in actual,name
        actual[name]=set()
    assert len(expected)==n and expected==actual.keys(),(mod,expected-actual.keys(),actual.keys()-expected)
    for name,ax in actual.items():
        assert ax<=allowed,(name,ax-allowed)
    print(f"{mod}: {n} declarations passed")
print("HN_MATH_05D_AXIOM_GATE_PASS (5 new declarations)")
PY
