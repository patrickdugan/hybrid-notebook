# TG-SHOR-07 hosted CPU result and read-only handoff

Source c4923afb8a2307d13c1afddbf27179b9d03f403f. [Hosted preflight](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47950151981) passed all 64 forced-prefix distribution checks (maximum error 1.22125e-15), 16 physical QPY round trips and 3 analyzer controls. Original downloaded artifact (10,147 bytes) independently checked against its Actions SHA-256, CRC, four member hashes, and all 16 native plus 16 barrier-aware recursive fingerprint records. The artifact remains in [Actions](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47950151981/artifacts/16118865657), expires 2027-03-08T00:03:09Z. See hosted-preflight.json for exact hashes. No provider access or submission.

## Synthetic mechanism gym
The deliberately restricted seven-parameter moment model has rank 4 without the spectator measurements and rank 7 with them. All 16 exact negative controls agree in target/prefix marginal while changing spectator exposure. This is identification under the toy family, not identification of physical noise mechanisms. Simulated 2,500 trials per scenario (20,000 total), independent bounded draws.

| Synthetic scenario | Static exposure detected | Dynamic exposure detected | Quality pass | Either loss with quality |
|---|---:|---:|---:|---:|
| combined | 98.76% | 100.00% | 100.00% | 100.00% |
| dynamic_extra_0p15 | 0.00% | 100.00% | 100.00% | 100.00% |
| matched_null | 0.00% | 0.00% | 100.00% | 0.00% |
| prefix_only | 0.00% | 0.00% | 94.00% | 0.00% |
| reset_dependence_only | 0.00% | 0.00% | 100.00% | 0.00% |
| shared_exposure_0p10 | 73.24% | 75.28% | 100.00% | 94.44% |
| shared_exposure_0p15 | 100.00% | 100.00% | 100.00% | 100.00% |
| target_conditional_only | 0.00% | 0.00% | 100.00% | 0.00% |

Simultaneous halfwidth 0.092513. These scenarios deliberately separate target dependence from witness exposure. They do not predict Fez behavior, small effects, phase rotations versus dephasing, or entangled work-state preservation. Zero detections in a finite synthetic null sample are not a universal zero false-positive guarantee. The actual physical timing and ordering remain unknown. Preserve barrier-aware fingerprint checks, and verify feasibility read-only.

## Budget disposition
Prior reserve 74 s, last reported allocation 73 s. This is below reserve already. No new QPU execution is authorized, including a probe. The proposed nine-second cap is a planning value, not a provider-backed guarantee. At the last reported balance it would leave 64 s if charged in full; a fresh explicit budget/reserve decision and live compatibility/timing evidence are required. Do not carry forward prior overrides. The agent prompt is read-only pending those conditions.
