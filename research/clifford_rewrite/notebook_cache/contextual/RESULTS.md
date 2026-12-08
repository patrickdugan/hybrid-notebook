# CLIFFORD-CONTEXTUAL-BOUNDARY-02: scoped correctness, ordinary statevector wins

[Executed source](https://github.com/patrickdugan/hybrid-notebook/tree/3389ba3cc31add9a1ce7e5a808acc4546e7575c8/research/clifford_rewrite/notebook_cache/contextual) · [Passing CPU CI](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48023495511) · [Original artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48023495511/artifacts/16150871780). The ZIP and CRC were independently verified, and all five committed members match the downloaded original bytes by SHA-256 and Git blob hash. See ci-receipt.json.

## What passed

Six local Clifford equivalence aliases and one distinguishing pair passed the original exact matrix/Lean certificate gate. Contextual.lean proves homogeneity, tensor-entry proportionality, and fixed right-product preservation of the cross-multiplied relation under explicit scalar algebra laws. The embedding into normalized complex unitary matrices is the ordinary tensor-extension and composition argument; these are conditional algebra lemmas, not a fully formalized larger-circuit quantum semantics. No global matrix certificate is claimed for the 4/6/8-wire mixed preparation. The adapter binds the full immutable base, input axes, epoch, ordered sites, and ordered injective local embedding; the mixed base is unchanged across the certified rewrite.

All 10,080 first-repetition exact trace comparisons passed against the independent Gaussian-integer statevector oracle, as did the additional 1,024 directional embedding comparisons. The oracle applies the actual small-block matrices to amplitude fibers; it does not use the evaluated Pauli pullback table for the embedded tail. The statevector arm and oracle share the base-state preparation implementation, while the recurrence arms use independent base arithmetic. All three repetitions' values and work ledgers agreed. Reversed wire direction is distinguished, changed base with unchanged epoch and changed embedding miss, and the non-equivalent Z versus identity pair shares a pulled positive observable only with the appropriate sign.

## Work and timing

Root capacity is matched, but the recursive memo and prepared-state controls retain additional structures; this is not a matched-byte comparison. No measured process memory result. Each trace has three interleaved cold-store timings per arm after one local proof-book build. All evaluation/setup costs of the individual trace are within its timer; the independent oracle and assertions are outside. The separately charged proof setup took 4.923319 s, including 4.920684 s for Lean compilation and proof checking. This is a smaller proof roster than cache-01 (7 local certificates versus 15 full cases, including a four-wire case), so the ratio to 112.193 s is descriptive, not a paired proof-checker speedup measurement.

| Trace | Requests | Syntax root calls | Certified root calls | Pulled root calls | Fresh ms | Syntax ms | Certified ms | Pulled ms | Memo ms | State ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| cross_4 | 192 | 176 | 80 | 33 | 28.598 | 26.641 | 12.725 | 6.356 | 4.172 | 2.381 |
| cross_6 | 288 | 264 | 120 | 58 | 268.558 | 247.275 | 113.557 | 57.549 | 39.548 | 9.515 |
| cross_8 | 288 | 264 | 120 | 56 | 1095.783 | 992.118 | 457.725 | 224.742 | 220.204 | 34.335 |
| same_6 | 288 | 144 | 120 | 58 | 268.394 | 135.655 | 113.544 | 57.513 | 39.527 | 9.852 |
| epoch_6 | 288 | 264 | 240 | 116 | 269.532 | 246.176 | 225.126 | 111.941 | 76.973 | 17.170 |
| tight_6 | 288 | 288 | 288 | 288 | 268.573 | 269.406 | 269.317 | 268.987 | 39.992 | 34.461 |
| rejected_6 | 48 | 48 | 48 | 24 | 44.586 | 44.805 | 44.587 | 22.304 | 19.931 | 4.066 |

On the three cross-spelling traces, certified root calls fall from 176/264/264 to 80/120/120. The ordinary signed-pullback cache needs just 33/58/56. This identifies a stronger equivalence relation for scalar records: equality of the queried positive pullback, with sign carried separately, rather than equality of the whole tail. In the rejected-pair trace the proof-gated endpoint cache admits no alias, while the pulled cache safely halves its root calls. In the 8-slot stress trace all root-cache arms miss; the memo arm still retains base subproblems outside the root cap. Context changes cannot share a base record across epochs, although duplicates within an epoch remain possible.

The prepared-state control is fastest on all seven traces. No positive measured break-even horizon exists for the proof-gated endpoint cache, even ignoring proof setup. On cross_8 it is 13.33x slower than the fastest ordinary evaluator. These are exploratory medians from one hosted process; no claim of asymptotic or hardware advantage. The failure is specifically that certificate-based endpoint reuse is too coarse and its recurrent evaluator is too expensive compared with ordinary query-level reuse and a precomputed state for these small bases.

## Decision for the Hybrid Notebook

Use local Clifford proofs as an opt-in correctness/authorization interface; do not choose proof-gated endpoint caching as the default numerical contraction policy. Preserve the original hardware studies and production journal. The natural subsequent CPU study is query-level signed Pauli canonicalization combined with exact separator records and an explicit memory budget, with strong state and memo controls, rather than increasing the proof roster. A genuinely formalized full embedding and channel semantics remains separate work. No QPU usage and no full-circuit, hardware, or Shor performance claim.

## Reproduction

Run `python verify_archive.py`, then `python study.py --out /tmp/contextual-replay --replay` with Lean 4.35.0 and Python 3.12. The deterministic receipt and exact declarations must replay; fresh timing samples need not match historical timing. The original four contextual algebra axiom lines are archived separately.
