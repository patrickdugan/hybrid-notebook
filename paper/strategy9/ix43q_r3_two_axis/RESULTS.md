# IX-43q-R3 hardware result: nonconformality unresolved

Source [hardware receipt commit bb3bccd4ba63e0f0a2cafc16591d3642d6d416f2](https://github.com/patrickdugan/hybrid-notebook/tree/bb3bccd4ba63e0f0a2cafc16591d3642d6d416f2/paper/strategy9/ix43q_r3_two_axis/results). Both jobs completed 26 PUBs x512 each, 26,624 total shots, 12 finalized QPU seconds (6 per job), leaving 98 s at R3 completion and 92 s after SHOR-01. The frozen primary nonconformality test at 60 CZ failed, and no routed-minus-shallow D contrast excluded zero. All 22 registered contrasts are preserved in the analysis JSON.

## Registered contrasts
| Contrast | Estimate | Simultaneous 95% interval |
|---|---:|---:|
| M0_xx | 0.9922 | [0.9108, 1.0736] |
| M0_yx | 0.0293 | [-0.0521, 0.1107] |
| M0_xy | 0.0313 | [-0.0501, 0.1126] |
| M0_yy | 0.9873 | [0.9059, 1.0687] |
| M1_xx | 0.8643 | [0.7829, 0.9456] |
| M1_yx | 0.0352 | [-0.0462, 0.1165] |
| M1_xy | -0.0303 | [-0.1116, 0.0511] |
| M1_yy | 0.8623 | [0.7809, 0.9437] |
| M2_xx | 0.7363 | [0.6550, 0.8177] |
| M2_yx | 0.0537 | [-0.0277, 0.1351] |
| M2_xy | -0.0430 | [-0.1243, 0.0384] |
| M2_yy | 0.6514 | [0.5700, 0.7327] |
| D0_x | 0.0049 | [-0.1102, 0.1200] |
| D0_y | 0.0605 | [-0.0545, 0.1756] |
| D1_x | 0.0020 | [-0.1131, 0.1170] |
| D1_y | 0.0049 | [-0.1102, 0.1200] |
| D2_x | 0.0850 | [-0.0301, 0.2000] |
| D2_y | 0.0107 | [-0.1043, 0.1258] |
| D1_minus_D0_x | -0.0029 | [-0.1657, 0.1598] |
| D1_minus_D0_y | -0.0557 | [-0.2184, 0.1071] |
| D2_minus_D0_x | 0.0801 | [-0.0827, 0.2428] |
| D2_minus_D0_y | -0.0498 | [-0.2125, 0.1129] |

## Effective response
| CZ | Mxx | Mxy | Myx | Myy | Conformal gain | Fitted angle (deg) | Singular values |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 0.9922 | 0.0313 | 0.0293 | 0.9873 | 0.9897 | -0.06 | 1.0201, 0.9594 |
| 30 | 0.8643 | -0.0303 | 0.0352 | 0.8623 | 0.8639 | 2.17 | 0.8665, 0.8613 |
| 60 | 0.7363 | -0.0430 | 0.0537 | 0.6514 | 0.6955 | 3.99 | 0.7383, 0.6527 |

Point estimates at 60 CZ indicate a diagonal discrepancy of 0.08496, but the simultaneous interval includes zero. The two-axis data are compatible with an effective conformal response at the precision of the test; this does not certify conformality or bound all phases. The registered D rectangles give deterministic upper bounds on the anticonformal amplitude eta=norm(D)/2 of 0.1063, 0.0838, 0.1182 at 0, 30, 60 CZ respectively. These are projections of the same simultaneous region, not a preregistered equivalence margin. The 60-CZ singular-value point gap is 0.08564. The first and second input direction column norms fall to 0.7383 and 0.6528. No separate significance test for that change was registered.

The 60-CZ fitted rotation point estimates are +8.42 degrees in job 1 and -0.40 degrees in job 2, with pooled +3.99 degrees. R2 previously found clockwise incremental phase; R3's first-column point estimates instead have positive phase at depth. Differences across jobs and experiments make a universal stationary angle unsupported. This comparison is descriptive. The R3 primary contrasts concern nonconformality, not rotation or attenuation significance. Phase parameters occur within routed computation, so this effective two-column response is not identification of a CPTP channel. The shallow unconstrained empirical singular value above 1 is sampling-compatible and should not be interpreted as physical amplification. Independent bounded shot assumptions condition the confidence intervals; correlated noise and changing device conditions remain possible.

## Replay
Validate all archived receipt hashes, decompressed registry, original ZIP/QPYs, provider fingerprints, job count union and frozen CLI output in CPU-only CI. [Registered analysis](results/registered-analysis.json) · [Analysis receipt](results/analysis-receipt.json). No additional hardware use. Keep this unresolved result alongside the earlier confirmed R2 effects. For future experiments, use a bounded effective response model with uncertainty and separate held-out phases; do not spend QPU time just to turn a failed test positive.
