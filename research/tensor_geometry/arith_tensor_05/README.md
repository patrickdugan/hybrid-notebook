# ARITH-TENSOR-05 · Physical delivery and repeated quantum links

The compiler returns a feasible circuit at **all-run fidelity 0.9** and
a bound on both the possible cost saving and scalar score improvement.
It takes a tariff and evaluates all six sets of physical assumptions.
The [exact receipt](RESULTS.json) contains fractions, branch schedules,
gate parameters, correction instructions, the expected 14-coordinate
ledger, failure handling, a guarded alternative and the separate
destructive test. The user input arrives once. No operation uses the
reference.

| Original tariff | Feasible cost ≤ | Gap with elementary wires ≤ | Gap with public adaptive stages ≤ | Gap with public bits and optional decoder ≤ |
|---|---:|---:|---:|---:|
| Calendar | 0.958209797 | 0.002430026 | 0.000989869 | 0.000992471 |
| Higher distance | 1.118382621 | 0.002409348 | 0.000986038 | 0.000986387 |

**The 0.001 target is conditional.** The public comparisons require
fresh ancillas, paid decisions and a coherent first stage with a readout
barrier. One reserves a final correction and allows a compressed report.
The other permits skipping correction on fixed output wires and announces
the measured bits. With unrestricted private observations, early
discards or local caches the two wire gaps remain open. The flight-only
comparison allows arbitrary instruments. See [delivery](DELIVERY.md)
before using any lower bound. The best finite candidate uses an
11-gate continuation and two messages. It is not a claim of optimal
gate synthesis.

## Research results

* [Circuit, clocks and prices](DELIVERY.md) gives the four-mask Walsh
  instrument, both timing models, six converses, the second-send refund
  and the optional decoder argument.
* [Repeated directions](MIXED.md) gives a reusable [graph checker](graph.py)
  and a uniform complex Gram proof. For one binary graph, a coherent
  extra send improves on every product-cut policy by over 0.00695.
  Its score gap is below $1.84\cdot10^{-11}$. An alternating four-send
  example is exact. The gap-7.1 extra link breaks the earlier optimum
  when offered before any original send. After the first original send,
  gap 7 already suffices for stability.
* [Proof ledger](PROOFS.md) identifies the 56 local Lean theorems, the
  27 parent theorems and the mathematical steps outside the kernel.
  [Run record](RUN.md) lists the checks and remaining work.

## Run locally

Keep the two study directories adjacent with LF bytes. From this
directory use Python 3.12.10 with assertions enabled. The following
need only the standard library.

```sh
python -B -S replay.py
python -B -S delivery.py calendar
python -B -S delivery.py distance
```

The default pass verifies parent inputs, both receipts, the payload
manifest, stored axiom dependencies and 26 tests. To check the original
preparation separately run `traffic.py`, `calendar05.py` and
`repeated.py`. [REPORT.md](REPORT.md), [THEOREM.md](THEOREM.md),
[PREFLIGHT.json](PREFLIGHT.json) and [CONTINUATION.md](CONTINUATION.md)
preserve the starting results and brief.

For full replay install the [pinned numerical libraries](../arith_tensor_04/requirements.txt).
Use Lean 4.35.0 with built mathlib
`56a005855ea17e0b0958f73ec801ae140b0a1679`. Set `LEAN` to the executable
and `LEAN_PATH` to absolute built library paths, including mathlib
dependencies. The kernel pass writes intermediate objects in a temporary
directory. In the Git checkout run

```sh
python -B replay.py --full --parent
```

From the extracted handoff omit `--parent`. Full replay also rebuilds
the Lean modules, compares the axiom output, reruns the four numerical
searches, replays complex channels and verifies TGB routing. Floating
discovery can vary across platforms. The rational checks remain
independent of NumPy and SciPy.

For deliberate regeneration only, `--write` on each of `search.py`,
`price_search.py`, `binary_search.py`, `delivery_search.py` and
`kernel.py` refreshes its outputs. `python -B -S replay.py --build`
updates the campaign receipt and manifest after checking the original
receipt. `python -B -S replay.py --pack arith_tensor_05_complete.zip`
writes or compares a deterministic archive and detached SHA-256.
The ZIP includes the unmodified AT-04 handoff. It excludes Git metadata,
installed packages and machine paths.

The local starting point is [17ba5be](START.json) on
`research/arith-tensor-05`. [PINS.json](PINS.json) records the
[AT-04 parent](https://github.com/patrickdugan/hybrid-notebook/tree/04ef536ea970d5572981239601a547bda88b7832/research/tensor_geometry/arith_tensor_04)
and its input hashes. [SHA256SUMS](SHA256SUMS) covers this payload.
