# SIGNED-SEPARATOR-03: root reuse and separator reuse serve different demand patterns

[Executed source](https://github.com/patrickdugan/hybrid-notebook/tree/9d14d085658c41b6b3145fc8e27ca17593561937/research/clifford_rewrite/notebook_cache/separator) · [Passed hosted Node replay](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48025695881) · [Original artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48025695881/artifacts/16151908428). The downloaded ZIP matched its reported SHA-256 and passed CRC checks. The two original members are committed byte-for-byte. The original IX-69 journal is vendored unchanged, Git blob f1acdc5a1ba3340f1afeda8626685762bfa32dc5. No original research branch, hardware circuit, or registered hardware outcome changed.

## Exactness and boundary contract

All 7,488 first-repetition oracle comparisons passed across 18 sessions, and every repeated timed evaluation matched the same independent exact reference. An additional 640 signed pullback comparisons passed against direct tail action on a nontrivial prepared state, with an explicit dropped-Z sign witness. An independent V8 replay of the vendored journal and wrapper passed all 7,488 session comparisons as well. Exact Gaussian-integer state preparation and literal gate application supply the reference. The state arm shares the base-preparation implementation with the oracle; the journal recurrence and signed Pauli propagation are independent of that literal tail action. No fresh Lean theorem for the entire generic evaluator is asserted.

Each session binds one immutable base circuit and fixed preparation; cache lifetimes never span different bases. A query's signed Clifford pullback is represented by a positive Hermitian Pauli label and a separate sign. The base denominator is fixed at 25^depth; the signed numerator is reconstructed at retrieval. This is query-level reuse, not authorization of a circuit replacement. The ordinary syntax arm keys complete tail identity and output word, whereas the signed-root arm shares any equal positive pullback, including between inequivalent tails.

## Matched retained typed storage and timing

The common caps are 2,096 and 8,384 bytes of long-lived typed allocations. Root slots cost 12 bytes each; rank-six blocks cost 524 bytes; state storage costs 16*2^n bytes before the root allocation. All eligible arms stay within the declared cap. An exact prepared-state control is excluded when its amplitudes alone exceed that cap. The wrapper reports peak transient journal and plan entries and state-preparation scratch bytes. Fixed metadata, object overhead, and transient allocation are not covered by this cap; this is not a total-memory-matched benchmark.

The ledger includes the original journal work and charged cache preparation, root reads/writes, query and canonicalization steps, and state amplitude visits. These heterogeneous logical units are an explicit work model, not a calibrated instruction count. The timing includes construction and all query costs in each cold session, with three interleaved repetitions in one hosted Node process. Oracle preparation and equality comparisons are outside the timer. JIT, host noise, fixed seeds, and synthetic demand patterns limit timing interpretation. The original exact results and all timing samples are preserved.

| Width | Demand | Cap bytes | Lowest charged work | Work units | Fastest median arm | ms | State fits |
|---:|---|---:|---|---:|---|---:|---|
| 6 | repeat | 2096 | state | 1550 | root | 0.566 | yes |
| 6 | repeat | 8384 | state | 2598 | root | 0.239 | yes |
| 6 | cone | 2096 | state | 5246 | state | 0.477 | yes |
| 6 | cone | 8384 | state | 6294 | state | 0.453 | yes |
| 6 | disjoint | 2096 | state | 5246 | state | 0.273 | yes |
| 6 | disjoint | 8384 | state | 6294 | state | 0.258 | yes |
| 8 | repeat | 2096 | root | 18575 | root | 0.377 | no |
| 8 | repeat | 8384 | state | 5670 | state | 0.204 | yes |
| 8 | cone | 2096 | orbit | 52143 | orbit | 0.666 | no |
| 8 | cone | 8384 | state | 20118 | split | 0.644 | yes |
| 8 | disjoint | 2096 | fresh | 152596 | fresh | 1.931 | no |
| 8 | disjoint | 8384 | state | 20118 | state | 0.871 | yes |
| 10 | repeat | 2096 | root | 36941 | split | 0.395 | no |
| 10 | repeat | 8384 | root | 37989 | split | 0.455 | no |
| 10 | cone | 2096 | orbit | 86455 | orbit | 1.114 | no |
| 10 | cone | 8384 | orbit | 87259 | orbit | 1.360 | no |
| 10 | disjoint | 2096 | fresh | 348580 | root | 4.485 | no |
| 10 | disjoint | 8384 | fresh | 348580 | fresh | 4.517 | no |

Work winners: {"state":9,"root":3,"orbit":3,"fresh":3}. Timing winners: {"root":4,"state":6,"orbit":3,"split":3,"fresh":2}. These are descriptive selections over the fixed development grid; no prospective controller chooses the best arm. In particular, the lowest charged-work arm and fastest physical-time arm need not coincide.

## Ten qubits, 2,096-byte cap

| Demand | Fresh work | Signed-root work | Orbit work | Split work | Cold-session median ms by arm |
|---|---:|---:|---:|---:|---|
| repeat | 290164 | 36941 | 236102 | 38641 | fresh 3.349; syntax 3.466; root 0.453; raw 3.415; orbit 2.493; split 0.395 |
| cone | 177180 | 177784 | 86455 | 185280 | fresh 2.280; syntax 2.440; root 2.234; raw 2.553; orbit 1.114; split 2.287 |
| disjoint | 348580 | 349184 | 365092 | 365388 | fresh 4.539; syntax 4.520; root 4.485; raw 4.722; orbit 4.672; split 4.548 |

Repeated roots: signed-root caching saves 87.27% of the fresh charged work, with 56/64 root hits. The constructed overlapping cones have no repeated positive roots, yet the original orbit cache has 218 separator hits and saves 51.20% of fresh charged work. With disjoint roots, the fresh journal has the smallest work ledger. The split cache misses the entire useful cone block in the small-cap ten-qubit trace (two blocks rather than four), despite performing well on some repeat traces. It is not a generally dominant storage allocation.

The fastest eligible orbit median for the ten-qubit small-cap cone trace is 1.114 ms versus 2.280 ms fresh. The state arm is ineligible at ten qubits under both caps (16,384 retained bytes required). Its exclusion is a scope restriction; it does not establish an advantage over unrestricted statevector evaluation. Where the state fits, it is an important strong ordinary baseline.

## Notebook disposition

Keep the Lean rewrite gate as authorization and the signed-pullback transform as ordinary numerical evaluation. Advance a demand-aware cache allocation pilot, with online-only observations, charged evidence and switching costs, a fresh fallback, and a genuinely independent fixed-policy baseline. Compare against the cheapest feasible ordinary root, separator and state arms, not a hindsight winner presented as an executable algorithm. Root repetition and separator-cone overlap are distinct sources of reuse; future tests should include unpredictable mixed traces and a strict retention budget. The existing IX-69/IX-72b engines and the hardware study are unchanged. No full Shor equivalence or performance claim. QPU expenditure zero.

## Replay

Run `node verify_archive.cjs` to check the original artifact member/source hashes and arithmetic ledger, then `node study.cjs /tmp/signed-separator-replay --replay` to reproduce all exact rows. Timing samples are historical and fresh timings are not expected to match.
