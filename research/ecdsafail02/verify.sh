#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
root="$(cd "$(dirname "$0")" && pwd)"
pin=7040f80fddec92401c34587050963fea21e8788f
if [ "$#" -ne 1 ]; then
  echo "usage: bash $0 /path/to/clean/upstream-checkout" >&2; exit 2
fi
cd "$1"
test "$(git rev-parse HEAD)" = "$pin"
test -z "$(git status --porcelain --untracked-files=normal)"
test "$(cat lean-toolchain)" = leanprover/lean4:v4.28.0
for row in \
  '2bea1956fff77d24434217c043edb10c2f8ea936 ECDSAAdd/Challenge/Contract.lean' \
  '20046d31d63d6921fa01285f130dc6d344503d4c ECDSAAdd/Framework/Semantics.lean' \
  '5e5ddf7837481c1ac09dc18dce0a18518e291a9b ECDSAAdd/Framework/RecordedPaths.lean' \
  'e2ea91f8501d88d5943d03be7bff1147ff06f59f ECDSAAdd/Framework/EncodedBudget.lean'; do
  read -r want path <<< "$row"
  test "$(git hash-object "$path")" = "$want"
done
lake --wfail build ECDSAAdd.Challenge.Contract ECDSAAdd.Arithmetic.Registers ECDSAAdd.Framework.EncodedBudget
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
lake env lean -DwarningAsError=true "$root/CertificateBridge.lean" 2>&1 | tee "$tmp/axioms.txt"
python3 - "$root/CertificateBridge.lean" "$tmp/axioms.txt" <<'PY'
import re, sys
from pathlib import Path
source, log = (Path(p).read_text() for p in sys.argv[1:])
expected = set(re.findall(r"(?m)^#print axioms (\S+)$", source))
actual = {}
for name, ax in re.findall(r"'([^']+)' depends on axioms:\s*\[([^\]]*)\]", log):
    if name in actual:
        raise SystemExit(f"duplicate report: {name}")
    actual[name] = {x.strip() for x in ax.split(",") if x.strip()}
for name in re.findall(r"'([^']+)' does not depend on any axioms", log):
    if name in actual:
        raise SystemExit(f"duplicate report: {name}")
    actual[name] = set()
allowed = {"propext", "Classical.choice", "Quot.sound"}
assert expected and actual.keys() == expected, (expected-actual.keys(), actual.keys()-expected)
for name, axioms in actual.items():
    assert axioms <= allowed, (name, axioms-allowed)
print(f"ECDSAFAIL02_LEAN_AXIOM_GATE_PASS ({len(actual)} declarations)")
PY
