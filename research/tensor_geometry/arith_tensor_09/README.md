# ARITH-TENSOR-09 · Private observations and paid cyclic control

This is the **preparation** for the next study. Read the
[three starting certificates](PILOT.md) and the
[execution brief](CONTINUATION.md) before extending the model.
The full AT-09 execution has not been launched.

## Baseline

* The parent is [AT-08 at 3cd4e797](https://github.com/patrickdugan/hybrid-notebook/tree/3cd4e797678ba51bce3e36830fccdeaabff4456a/research/tensor_geometry/arith_tensor_08).
  Its [197-file archive](https://github.com/patrickdugan/hybrid-notebook/raw/1c4c1b763192d2fac77fba7610707f0d2e45ce75/research/tensor_geometry/arith_tensor_08/arith_tensor_08_complete.zip)
  has SHA-256 `01da1ad23b299e3c3d7ae18e3572b13238e9dccc647d204441d11b33725ef781`.
* Work on `research/arith-tensor-09`. Keep earlier stages unchanged.
  The replay reconstructs that exact parent ZIP, including the
  original AT-08 preparation, before checking the new files.
* Prerequisites are Python 3.12 with assertions enabled and LF source
  bytes. Full parent replay additionally uses Node.js with the
  single-thread flags in the AT-08 audit. No package installation,
  accelerator or network service is used by the checkers.

## Starting results

| Case | Feasible program | Upper certificate | Width |
|---|---|---|---:|
| Alice sees a private noisy bit | 25 probes at most | Joint continuation-mass bound | < 0.000753 |
| Alice sees only click time | 25 probes at most | Same bound, hidden rows grouped | < 0.000753 |
| Public coins and a paid retry | At most 6 attempts, 108 tosses per attempt | 15 suffix prices and an exact retry map | < 0.000416 |

[The private checker](private09.py) permits one active decision
maker and verifies an operator bound for every continuing action.
It assumes a private readout with no timing signal to another
controller. [The paid checker](paid09.py) uses distinct public coin
channels and a charged attempt with a state-dependent success
probability. Its retry output must restore the specified full entry
state. These restrictions matter for both claims.

[Six new Lean theorems](Lift.lean) prove local-to-joint completeness,
the spectator block identity, marginal preservation, the lifted
reset bound, marginal preservation of the mixture and repeated
contraction. The [axiom log](AXIOMS.txt) includes the five imported
AT-08 declarations. The broader two-party and nonregenerative
extensions are research targets.

## Replay

Keep the adjacent folders from AT-04 through AT-09. From this
directory check the bundled programs and their price tables without
synthesizing policies, then run all 17 preparation tests.

```sh
python -B -S replay09.py --verify-only
python -B -S replay09.py
```

For a complete parent replay and byte-comparison of the archive
and its detached checksum, run

```sh
python -B -S replay09.py --parent --pack ../arith_tensor_09.zip
```

This runs 154 parent tests in addition to the 17 AT-09 tests. Add
`--git` in a checkout with history through AT-06. Omit it in an
extracted archive. Existing ZIP and checksum files are compared
without overwriting them. The fixed archive contains only the
197 reconstructed parent entries and the 12 preparation entries.

For the kernel check use Lean 4.35.0 with mathlib commit
`56a005855ea17e0b0958f73ec801ae140b0a1679`. Set LEAN to the
compiler executable and LEAN_PATH to the compiled library directories
of mathlib and its dependencies. The [serial driver](kernel09.py)
uses an empty temporary output directory and compiles Reset and
Lift with one worker. Ordinary replay checks the saved transcript.

```sh
python -B -S replay09.py --git --lean
```

[PREPARATION.json](PREPARATION.json) stores the exact rational menus,
programs, prices, analytical controls and terminal reductions.
[SHA256SUMS](SHA256SUMS) covers the other eleven preparation files.
The maintainer commands `python -B -S kernel09.py --write` and
`python -B -S replay09.py --write` intentionally regenerate evidence.
Use separate execution files for subsequent research.
