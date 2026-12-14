# Reproduction and handoff

AT-06 starts at the published AT-05 research commit
`8e7fb942e4d56f31d8322ced4687a36ee6cd09fa`. The detached AT-05
archive is on packaging tag `arith-tensor-05-bundle` at
`636a7e95970f4898c4c052cd9ee132b96f29aca1`.
Its SHA-256 is `5634f033ac11d9bda3457c5cb553b938dee1ad77ddd6d30a6651076c8d5a13c6`.
Its 89 members are unchanged. The AT-06 handoff adds 27 files and a
manifest. All paths are relative to the common tensor-geometry directory.

## Verification

Use [the documented commands](README.md) from the AT-06 directory.
The standard replay rebuilds the parent archive in a temporary
directory and checks its digest, the stored axiom dependencies,
31 AT-06 tests and 26 parent tests, two machine variants of both
tariffs, both graph procedures, the receipt and the local manifest.
The Git option compares the exact parent blobs to the pinned commit.
The ZIP uses sorted members, fixed metadata, no compression and a
detached SHA-256. Existing files must match byte for byte.

Full replay builds all Lean declarations, repeats the parent searches
and routes, regenerates the four common-slope covers and compares
their bytes, and runs independent complex diagnostics. The random
seed is 601. These diagnostics include 128 product tests, 128 ensemble
rotations, 1,024 crossed rows and 512 near-equality checks. TGB replays
the original routing identity and verifies the two-element frontiers
for both tariffs on both machines. Sampling is supplementary. On a
different numerical stack the proposed floating search can vary
even though the frozen certificates still check exactly.

The program uses single-worker CPU settings for numerical libraries
and Lean. The Lean invocation uses one worker and a 2,400 MiB allocator
limit. The campaign used a process-tree memory guard below the
4 GiB allowance. No GPU, QPU service or Colab session is used.

For deliberate regeneration only, run the scripts `synthesis.py`,
`examples.py` and `proofs.py` with `--write` to refresh their respective
proposals and axiom logs. Then `python -B -S replay.py --build`
refreshes the receipt and manifest. Use `--pack` with a new ZIP name
to avoid comparing against an older artifact.

## Remaining limits

The calendar widths are positive. Better post-flight counting,
stronger conditional matrix prices or a cheaper feasible instrument
could further narrow them. The only claim at threshold 0.001 is under
the explicitly priced, no-side-channel elementary calendar.
No exact synthesis minimum has been established.

The finite graph proof permits histories of any finite length for
the supplied menu. Convergence requires hypotheses such as uniform
paid progress or tail control. The free-loop counterexample rules
out a general inference from a fixed point alone. Completeness of the
uniform slot-order certificates for unrestricted communication remains
open. The [proof ledger](PROOFS.md) records the remaining translation
from operators and clocks to the checked theorems.
