# ARITH-TENSOR-04 · Certified adaptive transfer

At all-run fidelity **0.9** the rank-three controller costs
**0.949181111055794089688427**. A competing finite adaptive protocol
can save at most **0.000000000003073089688427** under the benchmark
tariff. The controller uses at most one reverse qutrit. The bound
allows either direction, unlimited reuse and arbitrarily many free
classical rounds. Both assume the fixed source and ports specified
in [the proof](DIRECTION.md). The interval does not cover noise or
the added physical calendar prices.

[Results and scope](REPORT.md) · [Program](compile_at04.py) ·
[Exact certificate](COVER.json) · [Verification receipt](RECEIPT.json) ·
[Calendar examples](TGB.json) · [Archive](arith_tensor_04.zip) ·
[Archive digest](BUNDLE.sha256) · [Payload hashes](SHA256SUMS)

## Run the compiler

Use Python 3.12 with assertions enabled in this directory. The first
three commands need only the standard library. Each compiler command
returns JSON with the branch instructions, resource ledger, fidelity
floor, global support and improvements available to competitors.

```sh
python -B -S qutrit.py
python -B -S compile_at04.py --target 9/10
python -B -S compile_at04.py --target 9/10 --tariff calendar --round-charge 1/1000
python -B compile_at04.py --target 19/20 --matrices
```

The final command needs NumPy. The exact policy uses ideal radicals
and Fourier phases. The optional floating matrices are checked
implementations. [Calendar conventions](CALENDAR.md) specify every
gate slot, measurement, route, failure flag and separate test charge.

## Evidence

| Question | Argument | Check |
|---|---|---|
| How many paid steps suffice at fixed fidelity? | [Stopping with several ceilings](STOP.md) | [Exact bounds](bounds.py), [Lean](Stopping.lean), [dependencies](AXIOMS.txt) |
| What does one common filter buy? | [Baseline](THEOREM.md), [audit](MATRIX.md) | [Convex search](filters.py) |
| How is the rank-three interval proved? | [Common ordered basis](DIRECTION.md) | [Rational verifier](qutrit.py), [synthesis](synthesize.py) |
| Which histories and instruments are covered? | [One reverse slot and mixed examples](MATRIX.md) | [Complex checks](instruments.py), [regressions](test_certificates.py) |
| How are schedules compared? | [TGB extension](CALENDAR.md) | [Pinned replay](tgb_replay.py), [inputs](INPUTS.zip) |

The [starting instructions](https://github.com/patrickdugan/hybrid-notebook/blob/390ca909e3ebd4e0ff2b8f056e225a566613e854/research/tensor_geometry/arith_tensor_04/README.md)
and [continuation](CONTINUATION.md) describe the original open bracket.
[Pins](PINS.json) record the ten starting hashes, parent and toolchains.
All earlier studies are unchanged.

## Reproduce

Use LF checkout bytes and Python 3.12.10. For numerical replay use
[the tested versions](requirements.txt). No network service or
accelerator is needed once dependencies are available.

```sh
python -B -S replay.py --exact
python -B replay.py
python -B replay.py --full --parent
```

The exact mode checks frozen rational witnesses and hashes. Default
replay compares both starting receipts, runs 28 tests, rebuilds the
cover by numerical search, repeats the matrix and convex experiments,
re-executes the pinned TGB code, checks the stored axiom list and
reconstructs the byte-identical archive. The full option recompiles
Lean. The parent option checks the starting commit, its third
ancestor and the adjacent AT-03 inputs, requiring their Git objects.
Numerical search bytes can depend on the math libraries and platform.
A different search output is flagged as drift. The independent
standard-library certificate verifier is insensitive to solver drift.

For Lean 4.35.0 use built mathlib at
`56a005855ea17e0b0958f73ec801ae140b0a1679`. Set `LEAN` to the
executable and `LEAN_PATH` to mathlib and its built dependencies, or
run from the corresponding Lake environment. The direct command is
`lean -j1 -M 2400 Stopping.lean`. Only the stated scalar implications
are kernel checked. The analytical proofs and certificate verification
are separate.

**From the ZIP**, compare SHA-256 to `BUNDLE.sha256`, extract into
an empty directory, then run there

```sh
python -B -S replay.py --payload --exact
python -B replay.py --payload --full
```

Omit `--full` when Lean is unavailable. The archive includes the
pinned parent and nested TGB inputs. No Git history is needed in
payload mode. For intentional regeneration only, `synthesize.py --write`
replaces the cover and `replay.py --build` regenerates the remaining
receipts, manifest, archive and digest. The two files outside the ZIP
are its own bytes and detached digest.
