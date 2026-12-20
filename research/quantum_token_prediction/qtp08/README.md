# QTP-08 · Transformer decoder study

Open **report.html** for the experiment, results and limitations. The package includes the two source texts, vocabulary, all 12 fitted checkpoints, calibrators, block scores, paired uncertainty calculations and inference timings. All computations use a CPU. Once dependencies are installed the experiment needs no network or API keys.

## Try a trained model

Use a Linux x86-64 machine with g++, Python 3.12 and a virtual environment. Run from the directory containing this file. The recorded environment used Python 3.12.14, GCC 14.2, PyTorch 2.9.1+cpu and one compute thread per worker. The full installed dependency list is in `environment.txt`.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.9.1+cpu
python -m pip install -r requirements.txt
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1
sha256sum -c SHA256SUMS
g++ -std=c++17 -O3 -shared -fPIC runtime.cpp -o counts.so
python -m unittest -v test_qtp08
python decoder.py 'Elinor was' --book austen-sense --arm residual --reuse
python decoder.py 'The old man was' --arm pooled --reuse
```

The CLI predicts a single next token and prints the five most probable byte strings. Space prefixes matter. It encodes a UTF-8 prompt, uses the last 64 IDs and resets position at the start of that window. The fixed-block experiment used positions 0 through 63, then reset for the next block. Long free-running generation was outside scope.

- `--arm deep` and `small` use three and one Transformer layers.
- `late` adds a suffix table at calibration. `residual` also trains against a causal count prior. Both use the training text named by `--book`, either `austen-sense` (default) or `edgeworth-parents`.
- `pooled` uses the late checkpoint with a single combined training index and its own fitted head. This setting ignores `--book`.
- `--reuse` enables factorized first-layer projections on any of those five paths. Select an initialization with `--seed 8101`, `8102` or `8103`.
- `table`, `uncached` and `gated` expose the temperature-calibrated table alone, full residual without compiled rows and the confidence shortcut. Omit `--reuse` for these three.

To measure warm decoding, build the index once and reuse a Stream. In library calls, use `torch.inference_mode()`. Stream.step is an internal hot path that expects a contiguous, validated CPU int64 block of shape (1, n) with n at most 64 and IDs in 0…511. Pass each position in sequence starting at zero. It reads up to that position only. The C++ table must stay frozen once a head is attached.

## Reproduce the study

```sh
bash replay.sh
```

This builds in a fresh temporary directory and prints its path. Allow roughly 2 GiB of scratch disk, several GiB of RAM and several minutes for three concurrent CPU workers. The script retrains the tokenizer, rebuilds all causal tables, trains every model using the recorded minibatch counts, checks every tensor and calibration trace against the shipped fits, recomputes the held-out summary and runs the controls, tests and timing experiments. It retains the new outputs. It reads the reference checkpoints to compare exact outputs, so another CPU math implementation may trigger an equality assertion even for small numerical differences.

`bash replay.sh --retime` instead repeats the CPU-budgeted experiment on the current host, then replays its new stopping steps. The original optimizer counts and time results are machine-specific. The supplementary 250, 1,000, 2,000 and matched-step checks assume that the machine reaches these steps and that late trains for at least as many steps as residual. The recorded-step replay is the portable way to evaluate those checkpoints. A custom scratch location can be supplied through TMPDIR.

## Files and conventions

| File | Purpose |
|---|---|
| PROTOCOL.md, PLAN.sha256 | Frozen primary design and input hashes |
| EXTRA.md, GATE.md | Supplementary comparisons and the exploratory gate |
| bpe.py, prepare.py, counts.cpp | Train-only byte pairs and chronological priors |
| model.py, fit.py | Shared Transformer, CPU budgeting and Newton calibration |
| evaluate.py, curve.py, pooled.py | Paired inference, equal-update and pooled-index controls |
| notebook.py, runtime.cpp, decoder.py | Compiled count tables and serving |
| gate.py, bench.py, projection.py, check_projection.py | Bypass, streaming measurements and projection reuse |
| footprint.py, test_qtp08.py | Setup costs and correctness checks |
| results/summary.json, results/blocks.npz | Dev and test statistics and per-block sufficient statistics |
| results/curve.json, gate.json, pooled.json | Additional experiments and coefficients, all in results/ |
| results/bench.json, proj.json | Timings and parity checks, with raw timings in the adjacent NPZ files |
| results/*-81*.json and .pt | Steps, CPU times, calibration fits, sampled losses and weights for all starts |
| results/replication.json | Exact replay check and new host times |

The first two score columns are bits per original scored byte and top-1 as a fraction. For each contrast, positive values favor the first method. Differences are in bits saved per byte and percentage points gained. Within a block the two sufficient statistics are total bits and the number of correct next-token predictions. Times in the streaming arrays are microseconds. The optional chart builds with `python figures.py` and Matplotlib 3.10.8.

## Sources

The unmodified source files are Jane Austen's *Sense and Sensibility* and Maria Edgeworth's *The Parent's Assistant* from the [NLTK Gutenberg collection](https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/gutenberg.zip), members gutenberg/austen-sense.txt and gutenberg/edgeworth-parents.txt. The supplied data/Gutenberg-README.txt contains the collection's original notices. The texts are literary works in the U.S. public domain. Their notices and terms remain separate from the repository's software license.
