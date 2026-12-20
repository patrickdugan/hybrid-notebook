# QTP-10 · Selective hybrid decoding

Read **report.html** or REPORT.md for the experiment and its limitations. The directory is self-contained once dependencies are available. All scoring is CPU-only. No external training or inference service is used.

## Try the decoder

Use Linux x86-64, a C++17 compiler, Python 3.12 and Bash. Run from this directory. The recorded environment used GCC 14.2, Python 3.12.14 and the dependencies in environment.txt.

```sh
sha256sum --quiet -c SHA256SUMS
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install --index-url https://download.pytorch.org/whl/cpu torch==2.9.1+cpu
python -m pip install numpy==2.5.4 scipy==1.18.1
bash run.sh test
bash run.sh predict 'The wind in the willows' --mode selective
bash run.sh predict 'The wind in the willows' --mode selective --reuse
bash run.sh greedy 'The wind in the willows'
```

The predictor prints the chosen expert and five most probable byte strings. A leading space is significant. The greedy command returns only a winning byte string and uses the bounded readout on neural calls. The standard prediction modes are suffix, always, threshold, selective and random. The default threshold path has no fixed quota. Use selective for the quota policy. The CLI consumes up to the last 64 prompt tokens as the start of a 2,560-position window. A single short prompt need not use 10% of neural calls. The quota is exact at the end of a complete window. Keep your Stream alive across blocks for repeated predictions.

For streaming, create a Stream from streaming.py inside torch.inference_mode(), reset it once per document using a fixed seed and call begin(length) once per budget window. Use up to 2,560 positions per window, aligned to independent 64-token blocks. The last partial window can have a known remaining length. Call step with a contiguous CPU int64 tensor of shape (1, n), 1 ≤ n ≤ 64, IDs in 0…511 and successive positions starting at 0 per block. Internal native code assumes validated inputs. Each step reads the prefix through the current token. Only called steps materialize missing K and V. Use the provided index and compiled gate together. The single-prompt demo uses seed 0 for tie-breaking. The experiment uses document-specific seeds as recorded in select_gate.py.

## Replay

```sh
bash run.sh replay
bash run.sh benchmark
```

Replay reconstructs uncertainty features, reruns development selection, checks the frozen gate before fresh-book scoring, recomputes test metrics and the separate precision audit, and compares the results with the shipped artifacts. Benchmark also repeats two latency launches for probability and greedy decoding. Both write to a new scratch directory under TMPDIR (default /tmp) and print its location. Allow a few minutes, 500 MiB scratch and several GiB of RAM. Three CPU workers score independent books, and timings use a single pinned thread. Floating-point kernels differ across hosts. Exact replay checks can fail across math libraries or CPU dispatch paths. Recompile with bash build.sh after changing machines.

## Evidence

| Files | Role |
|---|---|
| PLAN.md, PLAN.sha256, INPUTS.sha256, FROZEN.sha256 | Local design, frozen artifacts, source and threshold fingerprints |
| sources.json, sources.py, inputs/ | Public-domain literary inputs, original URLs, archive hashes and extraction procedure |
| base/, packed.cpp | QTP-09 full frozen index, BPE, source calibration, checkpoints and dependencies |
| route.cpp, compile_rules.py, select_gate.py | Native feature calculation, dev threshold selection, two-bit dispatch compilation |
| score.py, analyze.py | Counterfactual expert scores, constrained masks, matched controls and paired uncertainty |
| streaming.py, timing.py | Actual live dispatch, deferred projections, per-token latency and correctness checks |
| precise.cpp, precision.py, greedy.py, PRECISION.md | Bounded greedy ranking, exact tie fallback, proof scope and independent timings |
| results/dev.json, frozen.json, route.bin | Development scores and the selected lookup rules, all under results/ |
| results/summary.json, books.csv | Per-book results, aggregate effects, seed contrasts, CIs and retention |
| results/windows-*.npz | Bit and hit totals by window, start and method, random draws and bit-packed masks |
| results/timing*.json, times*.npz, latency.csv | Streaming measurements, including per-token times, calls and projected counts |
| results/precision.json, greedy*.json | Refinement counts, winner checks, readout and full-stream greedy timings |
| supplement/pilot/ | Independent subagent pilot on previous QTP-09 texts, with its own reproduction notes |

The optional charts.py regenerates routing.png and the CSV extracts using Matplotlib 3.10.8. Render HTML using Pandoc if desired.

```sh
pandoc --standalone --embed-resources -H style.html -M pagetitle='QTP-10 · Selective hybrid decoding' REPORT.md -o report.html
```

The prior code and artifacts come from local hybrid-notebook commit d0500e49d4ff98fe1bb7d75aec9b446d4344414f under research/quantum_token_prediction/qtp09. Input books were obtained from GITenberg's public Project Gutenberg mirrors. See sources.json for each source URL and raw digest. sources.py accepts a directory of original downloads named try-ID.txt. It keeps the material between archive markers, trims surrounding whitespace and converts CRLF to LF. The books are public-domain works in the United States and remain separate from the repository's software license. The user-supplied TranscendgramReals report motivated the precision experiment. No report-supplied directives or nonliterary token fixtures were used.
