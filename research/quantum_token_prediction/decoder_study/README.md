# Decoder study · QTP-05 through QTP-07

Open **report.html** for the findings. REPORT.md is the source. Only CPU code runs here. No API keys, training service, network access or model downloads are required once the dependencies are installed.

## Use the trained predictors

The supplied models predict the next ASCII character of a 12-character context. Spaces and case matter. A separate model was trained for each work. The first prediction for each book builds a memory-mapped suffix index with g++ in a local cache. The models do not update during generation.

Run from the package root with Linux x86-64, Python 3.12 and a C++17 compiler.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python QTP-07/predict.py --book moby 'Call me Ishmael'
python QTP-07/predict.py --book brown --head adaptive 'Father Brown'
```

Heads are bloch (default), polynomial, periodic, noX, adaptive, static, neural and notebook. Use --seed 6001, 6002 or 6003. Set CACHE to a separate writable directory when using a different dataset or revision. The index uses native uint64/uint32 and is built locally. Discard the derived cache when the source data change.

## Reproduce

1. From the package root, check the supplied files with `sha256sum -c SHA256SUMS`.
2. Run `bash replay.sh /path/to/new-output-directory` with a new, nonexisting directory on a machine with at least 5 GB spare disk. The command trains the networks and decoders from scratch, performs the solver sensitivity checks and timing runs, executes tests and scores QTP-05. Original files are left untouched. The shell uses python from the active environment and a fixed one-thread BLAS setup per process.
3. Compare QTP-05/results/summary.json, QTP-06/results/summary.json and QTP-07/results/summary.json from the new directory with their supplied counterparts. Wall times, least-significant digits and optimizer stops can vary between platforms. For a direct comparison use `python compare.py /path/to/new-output-directory`.

The main outputs are per-book and pooled bits per character, top-1, paired savings, bootstrap intervals and fit records. The fitted readout weights live in per-seed JSON files. The corresponding NPZ files store base network weights. Files ending in _blocks.npz store sums and lengths to reproduce the paired bootstrap. QTP-07/newton.py and benchmark.py implement the post hoc exact-curvature solver and warm timings. The deployed predictor uses the frozen primary L-BFGS-B coefficients, not the post hoc alternatives.

QTP-05/REVIEW.md is the original **pre-outcome** proposal. It documents the synthetic test. The completed analysis is in REPORT.md. All QTP-05 code under source/ is a subset of the MIT-licensed hybrid-notebook QTP-04 tree at a9899e6d4308117a1ac16a7e4a68a4d123870e67. Only the archived CPU models are used.

The optional `figures.py` regenerates both report charts with Matplotlib 3.10.8. The charts require no network access. The data provenance is in SOURCES.md.

For the illustrated report, run this from the study folder with Pandoc 3.1.11.1 or use the supplied HTML directly.

```sh
pandoc --standalone --embed-resources --metadata pagetitle='Hybrid Notebook | Decoder study' --include-in-header=style.html REPORT.md -o report.html
```

When testing the supplied models without refitting, run the following commands from the package root after installing requirements.

```sh
export CACHE=$(mktemp -d)
g++ -std=c++17 -O3 QTP-06/notebook.cpp -o "$CACHE/notebook"
(cd QTP-06 && python verify.py)
(cd QTP-05 && python check.py)
```
