# TGB-02: finite classical transcripts and quantum code subspaces

Four noncommuting code subspaces can reduce the classical alphabet needed
for quantum compression. This CPU study adds an explicit outcome budget to
the hybrid notebook and certifies a finite-error example above 99% fidelity.

For the source spectrum `p=(99/100,1/700,...,1/700)`, a quantum message of
dimension four and four classical outcomes attain squared entanglement
fidelity `0.9931049998228751`. Every population-preserving Schur protocol
using the same memory and at most four outcomes has fidelity at most
`0.9930785344758077`. At the target `0.99309`, the minimum Schur alphabet is
five. The general construction uses two transmitted qubits and two fixed
classical bits; Schur protocols require at least three fixed bits at that
target. The minimum general alphabet at this lower target remains unresolved.

![Certified finite-transcript fidelity comparisons](figures/finite_transcript_fidelity.png)

## What is included

| Result | Proof | Executable |
|---|---|---|
| General mixed-branch bound, optimality condition, Schur reduction | [General channels](GENERAL_PROOFS.md) | [general_channel.py](general_channel.py) |
| Exact finite-outcome formulas and global rational brackets | [Schur frontier](DIAGONAL_PROOFS.md) | [diagonal_frontier.py](diagonal_frontier.py) |
| Infinite four-outcome family, arithmetic obstruction, high-fidelity lift | [Fusion frames](FUSION_PROOFS.md) | [fusion_frames.py](fusion_frames.py) |
| Exact operator-Schmidt support frontiers at optimal fidelity | [Coherence support](COHERENCE_PROOFS.md) | [coherence_frontier.py](coherence_frontier.py) |

[RESULTS.md](RESULTS.md) explains the findings and their scope. The main
machine-readable summary is [results/summary.json](results/summary.json).
All rational projector matrices, support witnesses and exclusion certificates
are included in the adjacent receipts. [SOURCE_PINS.json](SOURCE_PINS.json)
records the baseline and prior literature.

## Resource contract

The source spectrum and basis are known. An inaccessible reference retains
its correlations with the source. The encoder sends one quantum system of
dimension `k` and a label from at most `Z` actual classical outcomes. Each
label selects a trace-preserving decoder. Laboratories start with independent
local ancillas. Hidden Kraus indices stay inside an outcome and carry no
additional classical message. Shared randomness can be fixed when optimizing
fidelity; an averaged-channel tensor ledger must account for correlated side
information explicitly.

Fidelity throughout is squared entanglement fidelity. The transcript cost is
the alphabet size, or `ceil(log2 Z)` fixed classical bits. Expected coding
length, encoding gate cost and hardware noise remain separate questions.
This study used zero QPU seconds.

## Reproduce on CPU

From a checkout at this branch, or from the root of the extracted archive:

```sh
python -m pip install -r research/tensor_geometry/tg02_finite_transcript/requirements.txt
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python -m unittest discover -s research/tensor_geometry/tg02_finite_transcript -p 'test_*.py' -v
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/tensor_geometry/tg02_finite_transcript/run.py --verify research/tensor_geometry/tg02_finite_transcript/results
```

The archive is [tgb02_cpu_repro.tar.gz](tgb02_cpu_repro.tar.gz). Its outer hash
and each payload hash appear in [BUNDLE_MANIFEST.json](BUNDLE_MANIFEST.json).
The archive also contains `TGB02_PAYLOAD_MANIFEST.json`. In a Git checkout,
verify the archive against the checked-in files with:

```sh
python research/tensor_geometry/tg02_finite_transcript/package_bundle.py --verify
```

From an extracted archive, check its internal payload manifest with
`python research/tensor_geometry/tg02_finite_transcript/package_bundle.py --verify-payload`.

To regenerate receipts, pass `--out` with a fresh directory. Reported
optimization proposals are frozen rational vectors. Receipt replay checks
exact feasibility and dual bounds without running an optimizer. Floating
encode/decode replays use a declared comparison tolerance. The stored
[verification record](results/verification.json) gives test, portability and
extracted-archive replay status.

## Research status

Written proofs and rational certificate checks support the reported bounds.
The infinite-family transcript separation concerns attainment of the exact
optimum. The two small-dimensional gaps are certified at finite error. A
dimension-independent additive-error separation remains open. These results
describe quantum compression and tensor resources; they leave cryptographic
scaling and computational advantage unresolved.
