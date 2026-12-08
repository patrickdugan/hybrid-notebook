# CLIFFORD-CERTIFIED-NOTEBOOK-CACHE-01: correctness pass, no timing advance

[Passing source commit](https://github.com/patrickdugan/hybrid-notebook/tree/c927d870a055d47e2f5375d27e57429a759c45e3/research/clifford_rewrite/notebook_cache) · [CI](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48015394562) · [Original artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48015394562/artifacts/16147087785). The original ZIP was independently downloaded; its SHA-256, CRC and all four members were verified. All four members are committed byte-for-byte. See [CI provenance](ci-receipt.json).

## Interface

This is a separate CPU-only reference adapter for the exact normalized expectation boundary of IX-59. The source [IX-59 cache](https://github.com/patrickdugan/hybrid-notebook/blob/3de04162ae5552fb4085084226aee025bbda0294/paper/strategy9/ix59_shared_prefix/README.md) binds entries to immutable circuit identity and stores a denominator-scaled numerator. Our proposed alias is authorized by a Lean proof of equality up to global phase, hence for identical input state and ideal semantics the normalized Pauli expectation agrees for either circuit. The adapter uses complete exact syntax and ordered context keys. It rechecks actual pairs in Lean, publishes the whole direct alias book only after success, and refuses conflicting direct aliases, unsupported gates and hardware records. Input preparation, ordered site mapping, epoch and normalized Hermitian gauge are part of the key. The original IX-59/69 and IX-72b engines are unchanged.

Eleven equivalent pairs (including the three- and four-wire synthetic fixtures) were admitted. Four distinguishing pairs were rejected; six invalid/unsupported/out-of-bound candidates did not receive proofs. All 15 generated declarations passed the pinned Lean kernel. The archived log includes only the standard axioms propext and Quot.sound in the checked declarations, with no admitted proof/native reduction axiom. The source job's warning about a variable resembling a constructor is preserved. This is a bounded finite verifier in a trusted Python process, not an authentication service.

## Exact accounting and matched CPU traces

20,304 exact workload comparisons against an independent Gaussian-integer matrix/statevector oracle, 3,024 distinct oracle values, eleven rational boundary-query pairs. The requests and independent checks are identical across arms, and all truth digests match. A cache miss evaluates the requested syntax (not a shortcut via a shorter representative). The table gives a deterministic evaluation ledger plus five interleaved cold-store timing repetitions per arm. Reference construction and result comparisons are outside the timer; validation, alias lookup, cache overhead and requested circuit evaluation are included. Timing is exploratory, one hosted process, no calibrated memory measurement.

| Trace | Requests | Syntax evaluations | Certified evaluations | Certified cross-spelling hits | Fresh ms | Syntax ms | Certified ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| cross_spelling | 1664 | 1664 | 832 | 832 | 10.987 | 13.514 | 11.449 |
| same_spelling | 1664 | 832 | 832 | 0 | 13.067 | 12.971 | 13.227 |
| epoch_churn | 1664 | 1664 | 1664 | 0 | 11.097 | 13.976 | 14.181 |
| tight_fifo | 1664 | 1664 | 1632 | 32 | 11.080 | 12.815 | 13.068 |
| rejected_pairs | 112 | 112 | 112 | 0 | 0.604 | 0.703 | 0.718 |

For favorable cross-spelling access, the proof-gated cache cuts evaluations and retained record count from 1,664 to 832 (50%). Gate steps decline from 3,480 to 2,368. With only eight FIFO slots, 32 cross-spelling hits remain; eviction counts and capacity bounds pass. Same-spelling reuse gains nothing over the syntactic cache. Changed epochs and distinguishing pairs produce zero cross-spelling hits. These are finite record counts and logical gate steps; no measured memory footprint reduction follows.

The source setup took 112.193 seconds for the entire proof book, including 112.153 seconds for the Lean subprocess and compilation. The certified cache's warm (book already built, fresh store) median is higher than the best uncertified comparator on all five traces. Thus there is no positive measured setup-amortization horizon for these traces. Compared solely with the syntax cache the favorable trace improves, but fresh evaluation is still faster. The actual proof cost is dominant. No broad runtime advantage is supported. Keep the cache opt-in.

## Scale and adversarial controls

With |+> input, H,H and identity have the same X expectation, +1. Exact unnormalized Gaussian-integer statevector arithmetic gives numerator/denominator 8/8 and 2/2 respectively. For caller-selected scales four and one the adapter returns numerators 4 and 1; the normalized record remains one. Reusing a raw numerator would be wrong. On the same input the dropped Z pair yields -1 and +1, preserving the sign distinction. Changed preparation, ordered sites and epoch each cause a miss. Five unsupported opcodes, the hardware-record context, an injected proof failure and conflicting alias are refused. Eleven weighted finite Pauli-sum queries agree exactly with the independent oracle and share all second-spelling leaves.

The proper next step for the notebook is to identify a genuinely expensive reusable ideal boundary calculation and test its full setup-inclusive economics against the strongest ordinary evaluator. Do not relax the original state, normalization or resource-safety contract to chase a hit count. This reference adapter does not certify non-Clifford surrounding circuits, change any hardware schedule, transfer calibration, or improve a Shor experiment. No additional QPU use.

## Reproduction

Run `python verify_archive.py` to verify original archived bytes and source blobs, and `python study.py --out /tmp/notebook-cache-replay --replay` for full independent matrix comparison, fresh Lean admission and exact receipt/declaration replay. Timings are rerun but not required to be equal. The original proof declarations and complete original timing samples are retained.
