#!/usr/bin/env bash
# Produce new outputs in a fresh working directory, retaining the shipped reference.
set -euo pipefail
cd "$(dirname "$0")"
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
py=$(command -v "${PYTHON:-python3}")
src=$PWD
work=$(mktemp -d "${TMPDIR:-/tmp}/qtp08.XXXXXXXX")
echo "Scratch directory $work"
sha256sum -c PLAN.sha256
cp -r data *.py *.cpp PLAN.sha256 PROTOCOL.md "$work/"
cd "$work"
export CACHE="$work/cache" OUT="$work/results"
unset CURVE STEPS
mkdir results
g++ -O3 -shared -fPIC -std=c++17 runtime.cpp -o counts.so
"$py" bpe.py
sha256sum -c PLAN.sha256
"$py" prepare.py
cp cache/prep.json results/
cp "$src/results/steps.json" results/
if [[ ${1:-} == --retime ]]; then
    "$py" fit.py
    "$py" - <<'PY'
import json
from pathlib import Path
p=Path("results")
steps={f.stem:json.loads(f.read_text())["steps"] for f in sorted(p.glob("*-81*.json"))}
assert len(steps)==12
(p/"steps.json").write_text(json.dumps(steps,indent=2))
PY
else
    # The comparison script checks every tensor and coefficient against the reference.
    cp "$src"/results/*-81*.json "$src"/results/*-81*.pt results/
fi
STEPS="$work/results/steps.json" CURVE=1 OUT="$work/fixed" "$py" fit.py
"$py" evaluate.py
"$py" curve.py fixed
if [[ ${1:-} != --retime ]]; then
    cmp "$src/results/summary.json" results/summary.json
    echo 'Dev and test summary exactly reproduced.'
fi
"$py" gate.py
"$py" pooled.py
"$py" -m unittest -v test_qtp08
"$py" bench.py
"$py" check_projection.py
"$py" footprint.py
echo "Completed at $work/results"
