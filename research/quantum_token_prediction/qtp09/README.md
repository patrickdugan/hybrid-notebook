# QTP-09 · A frozen suffix table on six unseen books

Open **report.html** for the results, or **REPORT.md** for the source. The ZIP includes eight read-only count tables, the QTP-08 byte vocabulary and checkpoints, six literary fixtures, the frozen plan, per-block losses and hit counts, timing samples and the CLI. No model or dataset download is needed once dependencies are installed.

## Run a predictor

Use Linux x86-64, a C++17 compiler and Python 3.12. Start in the extracted directory. Python 3.12.14, GCC 14.2 and the versions in environment.txt were used for the experiment.

```sh
sha256sum -c SHA256SUMS --quiet
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.9.1+cpu
python -m pip install numpy==2.5.4 scipy==1.18.1
bash run.sh test
bash run.sh predict 'The morning was' --kind scalar --cut 4
bash run.sh predict 'The morning was' --kind hybrid --cut 2
bash run.sh predict 'The morning was' --kind hybrid --cut 1 --reuse
```

The predictor prints the five most probable next-token byte strings. A leading space is part of the token. It uses the final 64 token IDs, with positions starting at zero. For many calls, keep the index and Stream alive. The CLI rebuilds model state per launch. The measurement loop in timing.py shows how to reuse it.

- **scalar** is the table alone with the QTP-08 pooled inverse temperature. **suffix** uses a five-coefficient calibration of that same table. Both use no neural logits. The wrapper uses PyTorch for softmax and argmax.
- **hybrid** adds the table to the frozen one-layer model after training. **network** uses those same neural weights alone. **residual** is the pre-existing QTP-08 residual training control at full size.
- **--cut** is the minimum observed context frequency, one of 1, 2, 4, 8, 16, 64 or 256. The special value 0 means only unigrams. The default is 1. **--seed** selects 8101, 8102 or 8103. **--reuse** precomputes first-block projection components for neural paths.

Inputs to the native code are validated by the outer path. Internal Stream.step expects a contiguous CPU int64 tensor of shape (1, n), with n from 1 to 64, IDs in 0…511, positions visited in order from zero and torch.inference_mode enabled. Use the supplied generated indexes. Counts are read-only and the digest is checked when the index opens.

## Repeat the full experiment

```sh
bash run.sh replay
```

The replay creates a private scratch directory under TMPDIR or /tmp. It recompiles the reader, builds the indexes from the two original training streams and fits the baseline-only calibrators before reading the new books. It rechecks all lookup outputs, recomputes all scores, analyzes paired effects and resamples timing in separate processes. Three processes handle independent books, and each timed run is pinned to one available CPU. Budget several minutes, a few GiB of working RAM and about 150 MiB scratch. The script finishes with seven tests and exact comparisons of score arrays, statistical results and drift summaries. Floating-point and timing results can vary with CPU and library versions. A different numerical implementation can fail the exact equality checks.

The optional figures.py uses Matplotlib 3.10.8 to generate both charts and results/sweep.csv from the primary result files. The report can be converted using Pandoc from this directory.

```sh
pandoc --standalone --embed-resources -H style.html -M pagetitle='QTP-09 · Frozen suffix tables' REPORT.md -o report.html
```

## Evidence and file conventions

| Files | Contents |
|---|---|
| PLAN.md, PLAN.sha256, INPUTS.sha256 | Design and input fingerprints fixed before evaluation |
| base/ | QTP-08 dependencies, source training and calibration IDs only, the original fitted readouts and checkpoints |
| packed.cpp, index9.py | Offline count packing, memory mapping and fused scoring |
| calibrate9.py, study.py | Source-only baseline fits, exact lookup parity, evaluation and numerical drift |
| analyze.py, inspect_drift.py | Predeclared bootstrap, supplementary contrasts and the changed winner |
| serve.py, timing.py, memory.py | Streaming predictor, pinned timings and independent process RSS |
| results/accuracy.json, results/supplement.json | Primary and supplemental effects. Loss comes first, then accuracy as a fraction. Differences are bits saved and percentage points gained by the first method. |
| results/*-blocks.npz | Per-method totals of bits and hits in each group of 64 targets, and target byte lengths |
| results/timing-0.json, times-0.npz | Main timings and underlying per-token µs, indexed by method, round, book, block, position |
| results/timing-1.json, timing-2.json, times-1.npz, times-2.npz | Independent projection timing launches, including the direct control |
| results/drift.json, flips.json | Logit and probability drift and the isolated rank reversal |
| results/sizes.json, rss.json, sweep.csv | Index and process memory and joined quality/cost results |

For QTP-08 provenance use commit `d22924aeec027d469812a241cad27ecdffb8b817` in hybrid-notebook under research/quantum_token_prediction/qtp08. The base files are copied dependencies. The supported entry point for QTP-09 is run.sh. The original QTP-08 training scripts are unnecessary for reproducing this frozen-checkpoint study.

Literary sources are the unmodified NLTK [Gutenberg files](https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/gutenberg.zip) under gutenberg/ with the same filenames as data/. The archive's burgess-busterbrown.txt identifies its title as *The Adventures of Buster Bear*. Source notices are in data/Gutenberg-README.txt. The public-domain works and their notices are separate from the repository software license. The user-supplied six-page TranscendgramReals Technical Report informed the design. Its SHA-256 is `e200c46e8290509f4e5c1aa61e1cc328510c101a28f4bc16690b5d59de6544da`. The PDF is not redistributed.
