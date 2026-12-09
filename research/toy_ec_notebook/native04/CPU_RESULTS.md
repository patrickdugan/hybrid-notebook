# NATIVE04 CPU preflight result

Hosted preflight passed at executable commit `88687ce2514f35b33fb8b85d46ab237cf319e0e0`. Seven analyzer controls, all fourteen compact circuits, exact ideal density-matrix replay, recursive dynamic signatures and QPY round-trip replays passed. Maximum ideal TV residual 3.1927e-15. The original downloaded ZIP and all four SHA-256 member hashes verified, including 14 independent canonical signature fingerprints and summary/full-receipt identity. Exact binomial planning independently agrees with the 768-shot selection. No QPU access.

| Case | Retained CZ | Reset-work CZ |
|---|---:|---:|
| 1 | 483 | 483 |
| 2 | 483 | 483 |
| 3 | 465 | 465 |
| 4 | 477 | 477 |
| 5 | 477 | 477 |
| 6 | 479 | 479 |

All matched arms share the same CZ count; their local gates and conservative depths can differ after compilation. Reset work also adds three resets. The control is a deliberately invalid loss-of-coherence sham, not a competitive implementation. This is a state-retention comparison and not a direct on-device width comparison with the eight-wire sequential arm. The CPU study supplies the separate width comparison.

One prospective job, 14 PUBs × 768 shots = 10,752 shots. The two aggregate retained-minus-uniform / retained-minus-reset lower confidence bounds must both reach +5 percentage points, i.e. at least 838 accepted retained shots and a count difference of at least 373, with >=615/768 exact outcomes on each copy control. The worst modeled scenario yields conditional power 91.6149%, conditional on control quality and the independent-shot model. No real device claim.

## Verified bundle

[Passing CPU workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48065163616) · [Original verified compact artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48065163616/artifacts/16169316885).

ZIP SHA-256: `c109ae2cae7d68db35aaab5eb41e2246ffda4fa91c6e951926dfb9c584d4f19a`. Compact QPY SHA-256: `ad402c99b7803e69f92d0d9fc29e1116974817d852ea35b6ee9271b6559253f8`.

See `ci-verification.json` for all members and fingerprints, `power.json` for the exact hosted power receipt. The packaged stdlib audit checks the original archive against this frozen protocol. The full QPY and complete recursive registry are retained in the CI artifact and reproducible from the source; do not regenerate for submission.

## Remaining hardware gates

The last documented balance is 59 seconds. The proposed cap of 9 seconds and proposed reserve of 50 seconds are new decisions requiring approval. The old model gives 6.2632 / 8.2632 seconds for one/two chunks; actual feedforward, resets and provider splitting can invalidate it. No live calibration, physical mapping, Runtime wire verification or conservative timing bound has been established. Use the README for read-only preparation on the credentialed machine. Stop after reporting live gates; explicit separate execution authorization required.

QPU seconds used: zero. No real keys, general curve support or practical cryptography claims. Keep the previous order-finding paper unchanged.
