# ARITH-TENSOR-05 · Physical delivery and repeated quantum links

**Preparation for the next campaign.** Start with the
[price intervals and verification ledger](REPORT.md), then follow
[the execution brief](CONTINUATION.md). The initial target is a
certified gap below 0.001 for each full AT-04 calendar tariff.
The preparation narrows both gaps below 0.0068.

| Priority | Starting point |
|---|---|
| Close the two physical gaps | [Traffic bounds](traffic.py), [gate schedule](calendar05.py), [exact results](PREFLIGHT.json) |
| Handle repeated mixed directions | [Transfer rules and proof](THEOREM.md), [zero-fee loop](repeated.py) |
| Extend formal verification | [Seven matrix lemmas](Operators.lean), [axioms](AXIOMS.txt), [prior scalar proofs](../arith_tensor_04/Stopping.lean) |

Pinned parent [AT-04 at 04ef536](https://github.com/patrickdugan/hybrid-notebook/tree/04ef536ea970d5572981239601a547bda88b7832/research/tensor_geometry/arith_tensor_04).
Keep both study directories adjacent. [PINS.json](PINS.json)
records input hashes and toolchain pins. [SHA256SUMS](SHA256SUMS)
covers the AT-05 payload. Use LF checkout bytes.

## Reproduce from this directory

Use Python 3.12.10 with assertions enabled. These commands need
only the standard library.

```sh
python -B -S replay.py
python -B -S traffic.py
python -B -S calendar05.py
python -B -S repeated.py
```

Default replay verifies parent inputs, the stored axiom log,
ten CPU tests, the rational receipt and the manifest. The calendar
command emits the two schedules and their certificates. Use
[calendar.json](calendar.json) and [distance.json](distance.json)
for exact seed, skip, permutation flow and reverse witness data.
The independent verifier needs no optimizer.

For full replay use [the pinned numerical libraries](../arith_tensor_04/requirements.txt),
Lean 4.35.0 and built mathlib at
`56a005855ea17e0b0958f73ec801ae140b0a1679`. Set `LEAN` to the
executable and `LEAN_PATH` to the built libraries or use the
corresponding Lake environment. In a checkout with the parent
commit available run

```sh
python -B replay.py --full --parent
```

From an extracted handoff omit `--parent`. The full pass checks
the compiler output of `lean -j1 -M 2400 Operators.lean`, reruns
[the numerical search](search.py), compares both certificates
byte for byte, and replays complex channels and Gram tests.
Numerical search can drift across platforms. The frozen rational
tests remain independent of SciPy and NumPy.

For intentional regeneration only, `python -B search.py --write`
replaces the two numerical proposals after exact verification.
`python -B replay.py --build` rebuilds the receipt and manifest.
Use `python -B -S replay.py --pack arith_tensor_05.zip` to write
a deterministic handoff and detached SHA-256, or compare with
existing identical files. The handoff contains the AT-05 sources
and the unchanged AT-04 bundle, without Git metadata.
