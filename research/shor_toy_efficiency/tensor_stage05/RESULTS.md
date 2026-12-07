# TG-SHOR-05 hardware result: conditional-phase aggregate discrepancy unresolved

Input [hardware receipt commit 8261e14afbe75d141a508febdcbe6b2da67579cc](https://github.com/patrickdugan/hybrid-notebook/tree/8261e14afbe75d141a508febdcbe6b2da67579cc/research/shor_toy_efficiency/tensor_stage05/hardware_execution). IBM job dcbcdisaia7s73esnr40 completed all 16 original native PUBs in one execution chunk, 32,768 shots, 11 QPU seconds. The archived submission intent records pre-submission authorization of 2,048 shots per PUB and an 11-second requested limit, overriding the unavailable timing bound. The original 512-shot/9-second contract is preserved. Final billing matches the revised limit, two seconds above the original conditional cap; remaining 73 seconds is one second below the former 74-second reserve. No new quantum use.

## Two original contrasts at the authorized sample size

The original strict analyzer remains unchanged. analyze_actual.py changes only the shot contract (512 to 2048; 8192 to 32768) inside the frozen analyze function. It applies the same family, contrast weights, quality flags, outcome coding, and Hoeffding formula. The simultaneous radius is 0.046256, half the original. Confidence coverage is conditional on independent bounded shots and the archived pre-submission amendment; one execution window does not establish stationarity.

| Axis | Static mean | Dynamic mean | Dynamic minus static | Simultaneous 95% interval |
|---|---:|---:|---:|---:|
| X | 0.976807 | 0.957520 | -0.019287 | [-0.065544, 0.026969] |
| Y | -0.004395 | -0.025635 | -0.021240 | [-0.067497, 0.025016] |

Both quality flags pass. Minimum and maximum prefix agreement 96.582% and 99.365%. Both primary discrepancy flags are false; no aggregate difference is statistically resolved at this simultaneous precision. The rectangle bounds the norm of the two *aggregate mean differences* by 0.094084 under the same assumptions. This is not an equivalence claim or an upper bound on individual branch or physical channel errors.

## Descriptive decomposition (post hoc)

| Command (c1c0) | Static X | Dynamic X | X diff | Static Y | Dynamic Y | Y diff |
|---|---:|---:|---:|---:|---:|---:|
| 00 | 0.992188 | 0.988281 | -0.003906 | 0.021484 | -0.010742 | -0.032227 |
| 01 | 0.998047 | 0.972656 | -0.025391 | 0.007813 | -0.023438 | -0.031250 |
| 10 | 0.953125 | 0.935547 | -0.017578 | -0.023438 | -0.007813 | 0.015625 |
| 11 | 0.963867 | 0.933594 | -0.030273 | -0.023438 | -0.060547 | -0.037109 |

For X the observed mean contrast decomposes exactly into the ideal law evaluated on recorded prefixes (-0.012590) and its remaining residual contrast (-0.006697). The former contributes 65.278% of the point difference. This arithmetic decomposition does not identify causes. For Y the model contrast is 0.007094, while the residual is -0.028334. All matched-prefix subset diagnostics are descriptive; selecting observed correct prefix can bias comparisons. Command 11 has the largest negative raw X difference and the largest negative raw Y difference; the latter's recorded-prefix residual difference is -0.059877. No per-prefix significance test was registered.

The static X mean falls by 0.036621 when the initial commanded bit on q136 is one (commands 10/11 versus 00/01). Dynamic X falls by 0.045898. A shared preparation/reset/readout dependence is a development lead, not a diagnosed reset error. Compensating phase sequences also vary by command. The aggregate fitted response magnitude is 0.976817 static and 0.957863 dynamic; descriptive phase difference -1.276 degrees. Neither result transfers to the full order-finding circuit. The fixture omits the work register, routing, entanglement and conditional timing context of TG-SHOR-04. A later CPU study should compare shared SPAM (state preparation and measurement) and conditional operation models with the actual reduced fixture, use the measured joint prefix/Ramsey distribution only under explicitly stated transfer assumptions, and preserve the negative TG-SHOR-04 gate.

## Verification and budget

The new verifier checks all thirteen archive hashes, original ZIP/QPY/signatures, submitted versus archived provider parameters, provider fingerprint records, authorization and billing. It validates the same frozen analyzer AST except for the two permitted shot-size constants and replays the amended CLI and descriptive arithmetic. It does not independently contact IBM or reconstruct the provider bit array from its serialized raw result. Raw provider counts were decoded and verified by the hardware agent. Current recorded balance 73 seconds. No further QPU work requested.
