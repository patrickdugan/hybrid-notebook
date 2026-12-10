# TGB-01: tensor geometry of hybrid boundaries

CPU study dated 2026-12-10. This extends the mathematics in the Hybrid
Notebook's published Appendix A, pinned at
[`406bf48446f63b64417d46a8933ffdc20acff831`](https://github.com/patrickdugan/hybrid-notebook/tree/406bf48446f63b64417d46a8933ffdc20acff831/paper/finite_order_finding).
The original appendix remains an archived, completed experiment. TGB-01 has
its own source, receipts and research branch.

[Results and interpretation](RESULTS.md) describes the findings. The full
derivations are organized by the quantity being bounded:

| Mathematical question | Proof and assumptions | Executable |
|---|---|---|
| How does coherence support determine algebraic tensor price? | [Tensor proofs](TENSOR_PROOFS.md) | [Tensor boundary](tensor_boundary.py) |
| What fidelity can a quantum memory preserve with a classical transcript? | [Channel proofs](MEMORY_PROOFS.md) | [Memory channel](memory_channel.py) |
| How many classical outcomes preserve every coherence entry? | [Affine-plane construction](AFFINE_PROOFS.md) | [Affine instrument](affine_instrument.py) |
| Which fidelity bounds follow from a graph of observed coherences? | [Graph proofs](GRAPH_PROOFS.md) | [Graph witness](graph_witness.py) |
| How well do actual ternary pair measurements certify fidelity? | [Measurement proofs](MEASUREMENT_PROOFS.md) | [Measurement study](measurement_probe.py) |

The memory optimum reproduces Farber and Gour's 2026 source-compression result,
with squared fidelity used consistently in the receipts. The tensor-price
calculations apply to matrices or explicit shared-label tensors. Their
multipartite Euclidean evaluation uses the cited theorem as an input. The
graph proof uses finite-dimensional Gram geometry.

## Reproduce on a CPU

From the repository root with Python 3.12:

```sh
python -m pip install -r research/tensor_geometry/tg01_boundary/requirements.txt
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python -m unittest discover -s research/tensor_geometry/tg01_boundary -p 'test_*.py' -v
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python research/tensor_geometry/tg01_boundary/run.py --verify research/tensor_geometry/tg01_boundary/results
python research/tensor_geometry/tg01_boundary/package_bundle.py --verify
```

`run.py --out /tmp/tgb01-results` generates fresh receipts. Replaying compares
structural values exactly and numerical values at `abs_tol=2e-10`,
`rel_tol=2e-8`. Individual modules impose their own, usually stricter, theorem
check tolerances. NumPy's simulated raw counts must agree exactly with the
committed counts. Generic optimization checks have separate tolerances,
recorded in the memory receipt.

The phase fixtures specify analytical graph eigenmodes explicitly, including
when an eigenvalue is repeated. This makes their finite-amplitude correction
independent of LAPACK's choice of basis. Registered integer-amplitude states
use exact rational sampling laws before one conversion to binary64. Each
measurement cell and arm has an independently seeded PCG64 stream. The observed
replay differences and their resolutions are recorded in
[CI portability](results/ci_portability.json).

The [reproduction archive](tgb01_cpu_repro.tar.gz) includes the full study,
source pins, raw sufficient counts, figures and the historical A.4 receipt
needed for the comparison. Extract it into an empty directory and run the
first two Python verification commands from its root. The archive's integrity
record is [BUNDLE_MANIFEST.json](BUNDLE_MANIFEST.json). `package_bundle.py
--verify` checks the committed outer archive and every payload hash when run
from the Git checkout.

All results are finite CPU calculations. Quantum hardware consumption is zero.
The source-spectrum compression model permits a free classical transcript,
ideal encoding and one quantum transmission. Its resource assumptions appear
beside the theorem. Pair-measurement simulations use independent ideal
projective outcomes on generic finite states; physical acquisition costs
remain unmeasured.

## Evidence and provenance

- [Aggregate receipt](results/summary.json) gives counts and the largest-budget comparison.
- [Verification record](results/verification.json) records the actual replay and test status.
- [Source pins](SOURCE_PINS.json) records the manuscript commit and primary literature.
- [Raw simulated sufficient counts](results/measurement_counts.json.gz) permits exact accounting of every trial.

The random fixtures test implementations of the stated identities. Analytical
proofs carry the universal statements. Formal proof-assistant verification and
directed-rounding numerical certificates remain outside this study.
