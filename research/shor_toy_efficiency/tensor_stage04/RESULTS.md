# TG-SHOR-04 hardware analysis: dynamic execution works, advancement gate fails

Input [hardware execution commit 1a53be96e7e7714859b7f470ee365aabd09972c5](https://github.com/patrickdugan/hybrid-notebook/tree/1a53be96e7e7714859b7f470ee365aabd09972c5/research/shor_toy_efficiency/tensor_stage04/hardware_execution). Two completed Fez jobs with 12,288 shots, 8 finalized QPU seconds, 84 seconds remaining. All 12 PUBs and their per-job count union matched the frozen roster. The independent calculation reproduced the frozen analyzer formulas. All 12 archived provider fingerprint records match the original hosted summary. No additional hardware work.

## Registered outcome

| Arm | Active sites | CZ | Job 1 accepted /1024 | Job 2 accepted /1024 | Pooled accepted /2048 | Recovery % | Simultaneous 95% interval (%) |
|---|---:|---:|---:|---:|---:|---:|---:|
| coherent4 | 7 | 157 | 345 | 327 | 672 | 32.8125 | [29.1035, 36.5215] |
| block3 | 6 | 157 | 285 | 275 | 560 | 27.3438 | [23.6347, 31.0528] |
| block2 | 5 | 128 | 296 | 284 | 580 | 28.3203 | [24.6113, 32.0293] |
| recycle1 | 4 | 127 | 238 | 227 | 465 | 22.7051 | [18.9961, 26.4141] |

| Difference vs coherent4 | Estimate (pp) | Simultaneous 95% interval (pp) |
|---|---:|---:|
| block3 | -5.4688 | [-10.7141, -0.2234] |
| block2 | -4.4922 | [-9.7375, 0.7532] |
| recycle1 | -10.1074 | [-15.3528, -4.8621] |

Seven fixed Hoeffding contrasts at family alpha .05, equal-weight mean of two jobs, conditional on independent bounded shots. Counts from all shots used; fixed success bins 5,6,10,11. Primary pilot advancement = **false**.

| Registered gate | Outcome |
|---|---|
| Coherent and block2 lower recovery bounds above 25% uniform reference | Fail: block2 lower bound 24.6113% |
| Block2-minus-coherent lower bound >= -7.5 pp | Fail: -9.7375 pp |
| At least 15% active-site reduction | Pass: 7 to 5, 28.5714% |
| All four feedback point successes >=90% | Pass |

Feedback successes (expected all-zero/all-one four-bit strings): j1_feedback0 1008/1024 (98.4375%); j1_feedback1 952/1024 (92.9688%); j2_feedback1 955/1024 (93.2617%); j2_feedback0 1009/1024 (98.5352%). These show basic dynamic control execution on the tested feedback path, not a complete characterization of coherent work-register preservation. Block2 loses 4.7852 and 4.1992 pp in the two jobs. The block3 and recycle1 intervals for the difference exclude zero on the negative side. Block2 is unresolved relative to coherent4; it does not establish noninferiority at the registered margin.

## Descriptive resource and distribution accounting

| Arm | TV from ideal Fourier distribution | Pooled recovery |
|---|---:|---:|
| coherent4 | 0.462721 | 32.8125% |
| block3 | 0.477369 | 27.3438% |
| block2 | 0.412705 | 28.3203% |
| recycle1 | 0.521592 | 22.7051% |

Block2's total variation improves despite lower accepted-bin recovery; these are distinct metrics, and its larger zero-bin mass contributes to the TV change. Relative recovery per active site per shot is 1.2083x the coherent point estimate, a descriptive width-normalized proxy without uncertainty analysis or duration accounting. No post-hoc substitution for the registered gate. The selected circuits have different routing and readout paths; these data do not isolate measurement, reset, feedforward or arithmetic errors.

## Execution and protocol deviation

The archived live gate explicitly stopped because no conservative pre-submission bound on dynamic scheduling latency/chunks was available. The agent recorded an explicit user override of that timing gate in both submission intents. The requested 9-second execution limit remained in place; finalized billing happened to be 4 seconds per job. These receipts cannot validate the original preflight timing criterion retrospectively. One execution chunk per job; reported chunk wall 2.741993 and 4.599421 seconds; aggregate device circuit time 1.684808704 and 1.684808960 seconds. No instruction-level scheduler trace and no isolated arm timing. Do not infer a per-arm billed runtime reduction from mixed-arm charges. The same calibration timestamp was reported for both jobs. No shot-level independence from hardware drift established.

## Decision

Retain the small dynamic-circuit capability result and the negative primary performance gate. Keep the original large-width arithmetic proposal separate; do not extrapolate the toy N=7 result to a larger modulus or generic Shor speedup. Before additional hardware, characterize the observed readout/feedback error patterns on existing receipts and CPU simulations of synthetic dynamic circuits. An improved finite toy circuit would require a fresh protocol and a prospective recovery and timing gate. Do not spend the reserve merely to change this outcome.

## Replay

Run `python research/shor_toy_efficiency/tensor_stage04/verify_results.py` from the repository root. The audit verifies all 26 SHA-256 receipt entries, the original hosted ZIP, its QPYs and recursive native signatures, per-job count union, fingerprint records, submission intents and billing, and reruns the unchanged Python CLI against the archived registered analysis. The audit compares archived provider fingerprint records to the pinned registry; it does not contact IBM or independently reconstruct a live scheduler trace. [Registered result](hardware_execution/registered-analysis.json) · [Analysis receipt](hardware_execution/analysis-receipt.json).
