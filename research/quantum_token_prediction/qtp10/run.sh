#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$PWD/base:$PWD" OUT="$PWD/base/results" PYTHONDONTWRITEBYTECODE=1
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1
py=${PYTHON:-python3}
cmd=${1:-test}
if [[ $# -gt 0 ]]; then shift; fi
if [[ ! -f base/counts.so || ! -f base/precise.so || route.cpp -nt base/counts.so || precise.cpp -nt base/precise.so ]]; then
    bash build.sh
fi
export R10=$PWD/results
case "$cmd" in
  predict) "$py" streaming.py "$@";;
  greedy) "$py" greedy.py "$@";;
  test) "$py" -m unittest -v test_study;;
  replay|benchmark)
    sha256sum --quiet -c PLAN.sha256
    sha256sum --quiet -c INPUTS.sha256
    sha256sum --quiet -c FROZEN.sha256
    tmp=$(mktemp -d "${TMPDIR:-/tmp}/qtp10.XXXXXXXX")
    echo "Replay in $tmp"
    export S="$tmp/cache" R10="$tmp/results"
    "$py" compile_rules.py
    "$py" score.py dev
    "$py" select_gate.py
    cmp results/route.bin "$R10/route.bin"
    cmp results/frozen.json "$R10/frozen.json"
    "$py" score.py test
    "$py" analyze.py
    "$py" precision.py
    "$py" compare.py
    "$py" -m unittest -v test_study
    if [[ "$cmd" = benchmark ]]; then
        for i in 1 2; do "$py" timing.py "$i"; "$py" greedy.py test "$i"; done
    fi
    echo "Replayed results in $R10"
    ;;
  *) echo 'Use predict, greedy, test, replay or benchmark.';exit 1;;
esac
