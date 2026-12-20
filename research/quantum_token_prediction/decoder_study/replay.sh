#!/usr/bin/env bash
# Run from a new, empty destination. Keep the published results intact.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
dest=${1:?provide a new output directory}
mkdir "$dest"
dest=$(cd "$dest" && pwd)
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
export CACHE="$dest/cache"
unset CACHE64
export PYTHONPATH="$dest/QTP-06"
mkdir "$CACHE"
for folder in QTP-05 QTP-06 QTP-07; do
    mkdir -p "$dest/$folder/results"
    cp "$here/$folder/"*.py "$dest/$folder/"
done
cp -r "$here/QTP-05/frozen" "$here/QTP-05/source" "$dest/QTP-05/"
for folder in QTP-06 QTP-07; do
    cp -r "$here/$folder/data" "$dest/$folder/"
    cp "$here/$folder/"*.md "$here/$folder/"*.sha256 "$dest/$folder/"
done
cp "$here/QTP-06/notebook.cpp" "$dest/QTP-06/"
cd "$dest/QTP-06"
sha256sum -c inputs.sha256 PLAN.sha256 AMENDMENT.sha256
g++ -std=c++17 -O3 notebook.cpp -o "$CACHE/notebook"
python base.py
python decoder.py
python analyze.py
python sensitivity.py
cd "$dest/QTP-07"
sha256sum -c PLAN.sha256
python pretrain.py
python run.py
python analyze07.py
python newton.py
python benchmark.py
python predict.py --benchmark
cd "$dest/QTP-06"
python verify.py
cd "$dest/QTP-05"
python evaluate.py
python timing.py
