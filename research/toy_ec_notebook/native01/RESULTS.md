# TOY-EC-NATIVE01 results: width gain, native resource screen failed

All 144 native compilation trials and 224 controlled-oracle matrix columns passed their independent finite correctness checks on the six fixed synthetic instances. Maximum TV residual 2.212369e-14; maximum discarded trajectory mass 4.923e-28. The explicitly deferred coherent measurement baseline was rerun; both JSON receipt members are byte-identical to the first hosted result. All three workflows passed at executable commit `61c692d0947741ad7bf29f32fef3fb9ff729c891`.

| Arm | Logical width | Median native CZ | Median conservative depth | Measurements | Resets | Conditional blocks |
|---|---:|---:|---:|---:|---:|---:|
| two_register | 13 | 996 | 2776 | 10 | 0 | 0 |
| sequential_coherent | 8 | 887 | 3011.5 | 10 | 5 | 0 |
| recycled_control | 4 | 757 | 2741.5 | 10 | 10 | 20 |
| recycled_reset_work | 4 | 757 | 2748.5 | 10 | 13 | 20 |

The retained-work four-wire circuit reduces logical width by 50% versus eight-wire sequential coherent phase estimation, with median CZ reduced from 887 to 757 (14.66%). Its native CZ range is 733–780. All 24 selected circuits fail the inherited 500-CZ / 2500-conservative-depth resource screen. The latter is a CPU accounting proxy rather than a provider timing or fidelity bound. Every coherent/retained variant preserves the ideal 76.64–76.83% publicly verified synthetic plaintext recovery; the reset-work sham gives 11.92–11.97%. The sham is a coherence diagnostic, not a competitive algorithm. No live hardware results, no scalable cryptography, no advantage over standard semiclassical phase estimation.

The width reduction is already established semiclassical prior art. Keep the result as a finite test of work retention and classical measurement bookkeeping. Do not submit these deep candidates to Fez on the basis of ideal parity. No new QPU use or allocation query.

## Reproducibility

- [Passing native workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48057746382).
- [Original full archive, all 144 trials](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48057746382/artifacts/16166497539).
- [Verification manifest and all 24 selected rows](ci-verification.json).
- [Earlier passing native workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48057577838), whose receipt files match exactly.

Downloaded both original archives; verified ZIP SHA-256, CRC, both member hashes and byte equality locally. The full CI artifact contains both JSON receipts; this Git commit retains the report, hash manifest, selected rows, protocol and executable source. The exact source rerun is documented in README.md. The hosted artifact itself is not duplicated as a Git binary.

No additional QPU expenditure. Keep the completed order-finding manuscript separate.
