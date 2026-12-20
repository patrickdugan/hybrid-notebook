#!/usr/bin/env bash
# Run from the package directory. No connection or external dataset is needed.
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="$PWD/base" OUT="$PWD/base/results" PYTHONDONTWRITEBYTECODE=1
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1
py=${PYTHON:-python3}
case "${1:-test}" in
  replay)
    sha256sum -c PLAN.sha256
    sha256sum --quiet -c INPUTS.sha256
    work=$(mktemp -d "${TMPDIR:-/tmp}/qtp09.XXXXXXXX")
    echo "Replay directory $work"
    export S="$work/cache" R9="$work/results"
    bash build.sh
    "$py" index9.py
    "$py" calibrate9.py
    "$py" study.py
    "$py" analyze.py
    "$py" inspect_drift.py
    for i in 0 1 2; do "$py" timing.py "$i"; done
    "$py" memory.py
    "$py" -m unittest -v test_study
    "$py" compare.py
    echo "Replay complete in $work/results"
    ;;
  test|predict)
    mode=${1:-test}
    if [ $# -gt 0 ]; then shift; fi
    export S="$PWD/indexes" R9="$PWD/results"
    if [[ ! -e base/counts.so || packed.cpp -nt base/counts.so ]]; then bash build.sh; fi
    if [ "$mode" = predict ]; then
        "$py" serve.py "$@"
    else
        "$py" -m unittest -v test_study
    fi
    ;;
  *) echo 'Use test, replay or predict.' >&2; exit 2;;
esac
