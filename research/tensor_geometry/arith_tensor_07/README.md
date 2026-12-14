# ARITH-TENSOR-07 preparation

[Execution brief](CONTINUATION.md) · [Independent audit](AUDIT.md) ·
[Free loops](LOOPS.md) · [Lean proof ledger](PROOFS.md) ·
[Exact receipt](PREPARATION.json)

This is a local starting point for the next campaign, based on
[AT-06 at 264c84ec](https://github.com/patrickdugan/hybrid-notebook/tree/264c84ec078ae29f82c3c4cff98df6b845690336/research/tensor_geometry/arith_tensor_06).
The parent directories are unchanged. The lower-endpoint arithmetic
reproduces independently. The reported **physical widths still depend
on the analytical private-history and timing reductions**.

## Calendar findings

AT-06 requires fixed output rails but uses a spare zero pair on skip.
The corrected feasible program resets and initializes the actual B
rails on skip, then uses a paid prefix code for the 16 possible
continuation replies. It retains the original all-run fidelity
threshold 9/10, both CX charges, failure semantics and the untouched
reference. The fixed-length repair alone misses the calendar target.

| Tariff | Initialization | Lower endpoint | Repaired cost rounded up | Conditional width rounded up |
|---|---|---:|---:|---:|
| Calendar | Cached | 0.95712240108 | 0.958121330074 | 0.000998928994 |
| Calendar | Fresh | 0.95721240108 | 0.958211330074 | 0.000998928994 |
| Higher distance | Cached | 1.11730326414 | 1.118294325523 | 0.000991061383 |
| Higher distance | Fresh | 1.11739326414 | 1.118384325523 | 0.000991061383 |

[The independent checker](audit07.py) uses mixed forward differences
on an integer lattice to check 48,690 primary coefficients and the
waiver regions. [The fixed-port compiler](fixed_port.py) rebuilds
the channel probabilities, signed decoders, release occupancy,
expected charges and updated destructive-test cost from the parent
programs. The exact receipt includes a machine-readable overlay for
each of the four programs.

## Free loops and formalization

For fixed finite dimensions with free actions and bounded, uniformly
positive paid tolls, attainable finite-horizon values converge
uniformly even with arbitrarily many free steps. The proof supplies
no general stopping rate. A one-qubit rational rotation shows a
strict obstruction to the AT-06 upper representation. At the
maximally mixed input every finite invariant of that form costs at
least one while the exact optimum is one half. A conic upper function
is exact for that loop.

The 18 preparation theorems cover tape averaging, disjoint mass
accounting, clock inequalities, the finite-envelope obstruction and
finite-net convergence. The operational construction of their
hypotheses is a priority for the continuation.

## Reproduce

Keep `arith_tensor_04` through `arith_tensor_07` adjacent with LF
bytes. From this directory use Python 3.12 with assertions enabled.
The following commands need only the standard library.

```sh
python -B -S replay.py
python -B -S audit07.py
python -B -S fixed_port.py
python -B -S orbit.py
```

The default pass checks 117 pinned parent files, the stored Lean
dependency list, 15 preparation tests, the receipt and manifest.
It includes one parent graph interoperability test. The calendar
checkers never import the parent verification code.

For a complete preparation check in Git, use Lean 4.35.0 with
built mathlib `56a005855ea17e0b0958f73ec801ae140b0a1679` and its
dependencies. Set `LEAN` to the executable and `LEAN_PATH` to
absolute built library paths. Run

```sh
python -B -S replay.py --git --parent --lean
```

Omit `--git` from an extracted archive. The parent option also runs
the 57 earlier regression tests and regenerates the AT-06 ZIP.
The Lean option compiles the 18 new theorems. See the
[parent instructions](../arith_tensor_06/README.md) for its separate
full numerical and kernel replay.

`python -B -S replay.py --pack arith_tensor_07.zip` writes a
deterministic self-contained archive and detached SHA-256, or
compares existing files. The package excludes installed dependencies
and local machine metadata. For deliberate regeneration only, use
`kernel07.py --write` to refresh the axiom log and `replay.py --build`
to refresh the receipt and manifest.
