#!/usr/bin/env bash
# Run from a network-enabled host with curl, sha256sum, Python 3 and elan installed.
set -euo pipefail
if [[ $# -ne 2 || ( "$1" != 3 && "$1" != 5 ) ]]; then
  echo 'usage: bash verify_upstream.sh {3|5} NEW_WORKDIR' >&2
  exit 2
fi
commit=40c1a885f5c9a8fee7fd857fce1d661ceb8210d9
mathlib=0df444a360eaa60ab8c11dca51a86af692955474
if [[ "$1" == 5 ]]; then
  name=cohen_lenstra_5_torsion
  hash=196f7f85a9b1f14df5cba214877a454edf187d3d9100b1d0b3f3517f47ecc99f
  version=v4.33.1
else
  name=cohen_lenstra_3_torsion_second_moment
  hash=84e672e2158123f4f4e2695c616b0620e03ce07b8e44a54619a42357a5aaf315
  version=v4.33.0
fi
mkdir -- "$2"
cd -- "$2"
curl --fail --location --retry 2 -o "$name.tar.gz" "https://raw.githubusercontent.com/google-deepmind/superhuman/$commit/cohen_lenstra/$name.tar.gz"
printf '%s  %s\n' "$hash" "$name.tar.gz" | sha256sum -c -
tar -xzf "$name.tar.gz"
cd "$name"
python3 - "$version" "$mathlib" <<'PY'
import json, pathlib, sys
v, rev = sys.argv[1:]
assert pathlib.Path('lean-toolchain').read_text().strip() == 'leanprover/lean4:' + v
pkgs = json.loads(pathlib.Path('lake-manifest.json').read_text())['packages']
assert any(p['name'] == 'mathlib' and p['rev'] == rev for p in pkgs)
files = list(pathlib.Path('.').rglob('*.lean'))
print(json.dumps({'lean_files': len(files), 'lean_lines': sum(len(p.read_bytes().splitlines()) for p in files)}, sort_keys=True))
PY
lake --version | tee lake-version.log
lake exe cache get 2>&1 | tee cache.log
if [[ "$1" == 5 ]]; then
  lake build 2>&1 | tee build.log
  lake env lean check_axioms.lean 2>&1 | tee axioms.log
else
  lake build Formal.Cl3SecondMoment.Challenge Formal.Cl3SecondMoment.Solution 2>&1 | tee build.log
  printf '%s\n' 'import Formal.Cl3SecondMoment.Solution' '#print axioms Cl3SecondMoment.cl3_second_moment_upper' | lake env lean --stdin 2>&1 | tee axioms.log
  echo 'Optional independent comparator: lake comparator --config comparator.json (install comparator separately).'
fi
# Inspect the actual declarations and all axiom output; never infer semantic equivalence from compilation alone.
if grep -q 'sorryAx' axioms.log; then
  echo 'Unexpected sorryAx in axiom output' >&2
  exit 1
fi
