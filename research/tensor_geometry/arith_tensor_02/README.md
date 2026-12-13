# ARITH-TENSOR-02 · Adaptive spectral energy prices

**Feedback cannot lower the optimal cost below joint encoding for a
fixed set of independent additive ports.** This holds at imperfect
fidelity and permits both directions. Under an expected-count budget
a mixture of different batch lengths can strictly beat the fixed batch.
The difference is visible already at rank 256.

[Results](REPORT.md) · [Adaptive theorem and exact mixture program](ADAPTIVE.md)
· [Single crossing and entropy bounds](THEOREM.md)
· [Assumptions and formal scope](ASSUMPTIONS.md)
· [Lean](Frontier.lean) · [Axioms](AXIOMS.txt)
· [Optimization receipt](RECEIPT.json) · [Compiler receipt](COMPILER.json)

[Offline archive](arith_tensor_02.zip) · [Archive checksum](BUNDLE.sha256)
· [Payload checksums](SHA256SUMS) · [Pins](PINS.json)

## Reproduction

Use Python 3.12 with the two packages in [requirements.txt](requirements.txt).
The full replay also needs Lean 4.35.0 with a built mathlib at
`56a005855ea17e0b0958f73ec801ae140b0a1679`. Run from this directory.
The scripts set numerical libraries to one worker. Keep assertions enabled.

```sh
python -B replay.py
python -B replay.py --full --parent
```

The first command verifies the file manifest, the pinned compiler
inputs, both experimental receipts, 26 tests, the stored axiom list
and a byte-identical rebuild of the ZIP. The full option recompiles
Lean, compares every axiom line and reruns TGB-18 label verification,
both compiler searches and pricing. The parent option needs the
[preparation commit](https://github.com/patrickdugan/hybrid-notebook/tree/eee408d375dbf60d4cfc8bea888e2f28eacf154e/research/tensor_geometry/arith_tensor_02)
in Git history and the adjacent AT-01 directory. It checks all six
preparation hashes and the three AT-01 mathematical inputs.

Set `LEAN` to an absolute Lean executable if needed. Set `LEAN_PATH`
to the compiled mathlib and dependency libraries, or run under
`lake env` from a matching mathlib checkout, passing the absolute
path of `replay.py`. The direct kernel check is
`lean -j1 -M 2400 Frontier.lean`. The compiler and dependencies are
external to the ZIP. No network or device is needed once installed.

### From the downloaded ZIP

First compare the downloaded file with `BUNDLE.sha256`. Extract in an
empty directory. Run in that directory

```sh
python -B replay.py --payload --full
```

Without Lean, omit `--full` and run `python -B link_tgb.py` separately
for the original physical compiler. The inner `compiler_inputs.zip`
holds only the seven hash-pinned TGB files required to replay the
comparison. These are unpacked to a temporary directory. No predecessor
checkout is edited. The extracted mode checks every payload member
without requiring its containing ZIP.

### Intentional regeneration

`python -B link_tgb.py --write` refreshes the compiler receipt.
`python -B replay.py --build` regenerates the experiment receipt,
manifest, archive and external digest. To reconstruct even the inner
archive, use `python -B link_tgb.py --freeze PATH` where PATH is
`research/tensor_geometry` at the TGB-18 geometry pin. The archive
formats use sorted paths, stored entries, fixed permissions and fixed
timestamps. The original `energy.py` and `PREFLIGHT.json` remain
byte-identical. The check fails on numerical drift. Inspect local
versions before regenerating any receipt.

## Source map

- [frontier.py](frontier.py) builds rational witnesses, ordered tuples,
  prefix gates, a count-price certificate and the finite separation.
- [instruments.py](instruments.py) implements the complex instrument
  audit, explicit circuit replay, feedback optimization and primal solver.
- [limits.py](limits.py) checks heat constants, finite brackets and
  counterexamples.
- [calendar_cost.py](calendar_cost.py) and [link_tgb.py](link_tgb.py)
  price flight energy-time, excitation, physical rails and occupancy.
- [test_frontier.py](test_frontier.py) adds 18 tests to the original
  eight. For focused work run `python -B -m unittest energy test_frontier -v`.

The earlier [execution contract](https://github.com/patrickdugan/hybrid-notebook/blob/eee408d375dbf60d4cfc8bea888e2f28eacf154e/research/tensor_geometry/arith_tensor_02/README.md)
and [initial report](https://github.com/patrickdugan/hybrid-notebook/blob/eee408d375dbf60d4cfc8bea888e2f28eacf154e/research/tensor_geometry/arith_tensor_02/REPORT.md)
remain available at the pinned starting commit.
