# TG-SHOR-08: matched-duration transverse response resolved

[Original hardware receipts](https://github.com/patrickdugan/hybrid-notebook/tree/59a2d5034ede6f2c3e8ed543449f137b76809fff/research/shor_toy_efficiency/tensor_stage08/hardware_execution). IBM Fez job `dcbndm247qes73bn0fpg` completed 16 unchanged PUBs x256 shots, 4096 total. Every early spectator gap is 1024 ticks (4.096 us at the independently observed live 4 ns dt); every late gap is zero. All 16 ordering and duration checks pass. No shot amendment. Frozen analyzer and schedule gate preserved.

## Frozen analysis

Eight equal-command weighted sign means; simultaneous Bonferroni-Hoeffding rectangles (alpha .05, halfwidth 0.150108), assuming independent bounded shots. All prefix-match and late X quality checks passed. Minimum prefix agreement 95.31%.

| Path | Timing | X | Y | Point vector norm | Simultaneous norm interval |
|---|---|---:|---:|---:|---:|
| static | early | 0.363281 | -0.656250 | 0.750092 | [0.549201, 0.955920] |
| static | late | 0.996094 | -0.035156 | 0.996714 | [0.845985, 1.017017] |
| dynamic | early | 0.378906 | -0.695313 | 0.791852 | [0.591267, 0.997293] |
| dynamic | late | 0.988281 | -0.082031 | 0.991680 | [0.838173, 1.026591] |

| Path | Late minus early norm (point) | Simultaneous norm loss interval | Transverse response (point) | Simultaneous transverse interval |
|---|---:|---:|---:|---:|
| static | 0.246622 | [-0.109934, 0.467815] | -0.640915 | [-0.865373, -0.333076] |
| dynamic | 0.199828 | [-0.159120, 0.435324] | -0.656082 | [-0.881435, -0.334170] |

**Both transverse-response flags resolve; neither aggregate norm-loss flag resolves.** The norm point estimates decrease by 0.246622 (static) and 0.199828 (dynamic), but the registered intervals include zero. The derived extra dynamic norm-loss interval [-0.626935, 0.545259] also includes zero. This is a successful matched-exposure transverse diagnostic, not an equivalence result. The rectangles may extend above unit vector norm because X and Y were measured in separate circuits and the original conservative projection was not clipped. Effective vector interpretation assumes stable comparable ensembles across these circuits.

## Descriptive geometry (post hoc)

| Mode | Relative phase angle (deg) | Early / late vector norm | X response loss | Radial term | Orientation term |
|---|---:|---:|---:|---:|---:|
| static | -59.011 | 0.752565 | 0.632813 | 0.182956 | 0.449856 |
| dynamic | -56.667 | 0.798495 | 0.609375 | 0.147381 | 0.461994 |

Write X=r cos(theta). The symmetric identity X_l-X_e=(r_l-r_e)(cos(theta_l)+cos(theta_e))/2+(cos(theta_l)-cos(theta_e))(r_l+r_e)/2 partitions the point X difference into radius and orientation terms. This is a coordinate decomposition of observed vectors, not a physical error budget. The two relative phase angles are close as point estimates (dynamic minus static 2.344 degrees). No separately registered comparison of their angles. Dividing each relative phase by the nominal exposure gives apparent phase accumulation rates -40.019 and -38.430 kcycles/s. These are single-time phase-per-duration quotients with modulo ambiguity, not a calibrated detuning or measured frequency.

| Mode | Command | Late (X,Y) | Early (X,Y) | Relative phase (deg) |
|---|---|---:|---:|---:|
| static | 00 | (0.992188, -0.093750) | (0.414063, -0.632813) | -51.405 |
| static | 11 | (1.000000, 0.023438) | (0.312500, -0.679688) | -66.651 |
| dynamic | 00 | (0.984375, -0.039063) | (0.484375, -0.656250) | -51.297 |
| dynamic | 11 | (0.992188, -0.125000) | (0.273438, -0.734375) | -62.397 |

Both commands show the same sign of rotation. Per-command estimates and target X means are descriptive only. No physical mechanism is identified: deterministic phase accumulation, heterogeneous phases, actual loss of equatorial magnitude, spectator readout and scheduler context can contribute. The exact ambiguity controls in the CPU planning study remain relevant. The independent spectator is not an entangled work register. This does not establish an explanation or correction for the earlier order-finding results. The earlier TG-SHOR-04 advancement gate remains failed.

## Execution and reproduction

The archived submission intent records explicit authorization of the TG-SHOR-08-only timing override, one job, 256 shots/PUB, five-second request and 64-second reserve. The conservative pre-submission bound was unavailable. Final charge 3 seconds, allocation 69 to 66, reserve preserved by two seconds. One POST and one execution chunk; provider circuit time 1.074951168 s, chunk wall 2.141437 s. No new QPU calls in this analysis. Prior timing overrides do not authorize another job.

`verify_results.py` independently checks the 16 archived receipt hashes and the original candidate archive, locally decodes the archived Runtime request using the previously tested SDK verifier and checks all fingerprints, conditional bodies, delays, barriers and measurement maps. It re-extracts schedules from the archived provider result, replays the frozen scheduler gate and analyzer, and compares the independent numerical receipt. It does not recontact IBM or independently decode SDK raw bit arrays; those counts were verified by the execution agent. The exact compiled schedule and statistical interpretation are validated for this job only.
