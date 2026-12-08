# NATIVE03 — historical topology and modeled retention sensitivity

The fixed four-qubit, seven-point synthetic fixture passes all four **modeled** retention screens. There are 48 exact mixed-state histogram evaluations (six toy cases, two arms, four noise models), six channel self-tests, and a maximum ideal reference TV residual of 3.1927e-15. The downloaded archive was independently scored for every histogram, uniform comparator and paired minimum.

| Model | Retained mean | Reset mean | Worst matched gain | Worst uniform margin |
|---|---:|---:|---:|---:|
| ideal | 68.13% | 11.60% | 56.34 pp | 56.96 pp |
| optimistic | 50.85% | 11.35% | 39.17 pp | 39.52 pp |
| archived_median | 23.20% | 10.84% | 12.10 pp | 11.83 pp |
| archived_plus_wait | 19.81% | 10.70% | 8.87 pp | 8.47 pp |

The old Fez property graph contains 155 usable property sites, 173 usable undirected CZ links and 45 distinct degree-three stars, from the archived calibration at 2026-12-08 17:31:39 UTC+8. Median X/SX, CZ and readout errors in the pooled star sample are 0.03116%, 0.24835% and 1.08032%, respectively. The model maps these to illustrative local depolarizing channels and symmetric classical readout flips. Reset error and spectator phase flips are chosen sensitivity parameters, not fitted quantities. No live target was queried or physical sites chosen.

The result isolates a retained-work benefit within these explicit models. The actual device may behave differently because of correlated or coherent errors, measurement/reset disturbance, idling and drift. It does not establish live Fez recovery, confidence bounds for hardware, a new semiclassical algorithm, or any result about practical cryptographic curves. A trivial classical finite-group check remains available for this synthetic fixture. No hardware payload or execution authorization was produced.

## Reproducibility

- Executable commit: `c88a959014eab87cc3384746ab703b7ff4cacdd9`; [passing NATIVE03 workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48061426589).
- [Full original artifact](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48061426589/artifacts/16168142984), ZIP SHA256 `8088dbc28cd53cb82d800ed458961ffaa7415f9cc56175dc9d073a23ad61e69c`.
- `summary.json` and `progress.jsonl` match the original artifact members byte-for-byte; `ci-verification.json` records the full receipt hash and independently checked outcomes.
- Replay: use the pinned CPU command in README.md. For the original archive, run `python research/toy_ec_notebook/native03/audit_archive.py toy-ec-native03.zip`. The independent downloaded-archive audit ran using equivalent stdlib checks; the packaged CLI additionally checks the committed receipt bytes.
- QPU expenditure: zero. No change to the completed order-finding manuscript.
