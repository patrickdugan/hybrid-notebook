# ARITH-TENSOR-03 · Unknown-input spectral transfer

**Quantum feedback can improve the price when the choice to use
a forward slot is itself a resource.** A certified qubit example
beats every schedule chosen before the first quantum transfer,
including selection by a local input measurement. For forward-only
menus a finite assignment program already attains the optimum.

Start with [the report](REPORT.md) and [assumptions](ASSUMPTIONS.md).
The [pinned preparation and execution contract](https://github.com/patrickdugan/hybrid-notebook/blob/c88bc5daffdaf871040b1182ab6afaf56ac4c630/research/tensor_geometry/arith_tensor_03/README.md)
remain in history. The earlier studies are unchanged.

| Question | Proof | Implementation |
|---|---|---|
| What does a dimension cap buy? | [Hard frontier and audit](THEOREM.md) | [Original certificates](frontier.py) and [independent checks](matrix_audit.py) |
| How can forward energy be optimized? | [Assignments and dual](FORWARD.md) | [Certified prices](prices.py) |
| Does direction matter? | [Qubit formulas and two separations](DIRECTIONS.md) | [Branch maps](directions.py) |
| What is optimal after a reverse seed? | [Ordered qubit program](ORDERED.md) | [Uniform witness](rf.py) |
| What about more general traffic? | [State recursion and solved cases](NETWORK.md) | [Circuit replay](network.py) |
| What is charged in a real schedule model? | [TGB interface](CALENDAR.md) | [Calendar](channel.py) and [winners](CHANNEL.json) |

[Reproducibility archive](arith_tensor_03.zip) · [Archive checksum](BUNDLE.sha256)
· [Payload hashes](SHA256SUMS) · [Exact receipts](RECEIPT.json)
· [Lean source](Reference.lean) · [Axioms](AXIOMS.txt) · [Pins](PINS.json)

## Replay

Use Python 3.12 with assertions enabled. The forward price verifier
and original nine tests need only the standard library. In this
directory run

```sh
python -B frontier.py --test
python -B replay.py --prices-only
```

For all experiments install [the pinned libraries](requirements.txt).
With the Git checkout and archive beside the sources, use

```sh
python -B replay.py
python -B replay.py --full --parent
```

Default replay checks the manifest, initial JSON, 28 tests, matrix
and convex experiments, all 38 rational price certificates, stored
axiom report, complete receipt and byte-identical ZIP rebuild.
The full option also recompiles Lean and regenerates the TGB
calendar from the seven pinned source and fixture files inside
`compiler_inputs.zip`. The parent option needs the starting commit
and its parent in Git plus the adjacent AT-01 and AT-02 directories.
It verifies all five preparation hashes and predecessor inputs.

**From the ZIP**, compare its SHA-256 with `BUNDLE.sha256`, extract
in an empty directory and run there

```sh
python -B replay.py --payload --full
```

This verifies every payload member without needing the outer
ZIP or Git history. If Lean is unavailable, omit `--full` and
run `python -B channel.py` separately. All verification runs offline
once the dependencies are installed.

**Lean.** Use Lean 4.35.0 and a built mathlib at
`56a005855ea17e0b0958f73ec801ae140b0a1679`. Set `LEAN` to the
executable if needed and `LEAN_PATH` to the compiled mathlib and
dependency libraries, or invoke replay via `lake env` from that
checkout with an absolute path to the script. The direct check is
`lean -j1 -M 2400 Reference.lean`. The toolchain and libraries
are external to the archive.

## Query a fixed forward portfolio

Pass decreasing rational weights and the sorted additive level list.
A zero eigenweight is dropped on the known support. In Python

```python
from fractions import Fraction as Q
from prices import fixed

result = fixed(["1/2", "1/4", "1/8", "1/8"], [0, 1, 3, 4], Q(7, 10))
print(result["checked"]["lower"], result["checked"]["upper"])
print(fixed(["1/2", "1/4", "1/8", "1/8"], [0, 1], "max")["proof"]["cost"])
```

The second query gives the exact endpoint cost `5/12`.
For a menu and a fixed success mass use `prices.solve` on an
interior threshold, then `prices.verify` on its result. The
verification uses integer square roots and rational inequalities.
A bracket certifies its stated width. A failed numerical search
does not prove infeasibility.

## Intentional regeneration

`python -B channel.py --write` regenerates the compiler receipt.
`python -B replay.py --build --parent` regenerates the experiment
receipt, SHA-256 manifest, deterministic ZIP and external checksum.
All ZIP entries are stored with fixed dates and permissions in sorted
order. Source and JSON use UTF-8 and LF. On Windows the original
command-line print can append CRLF. Replay compares the canonical
JSON directly with the original bytes. The original `frontier.py`
and `PREFLIGHT.json` are unchanged. Raw solver iterations can vary
with math libraries. Report drift before regenerating any receipt.
