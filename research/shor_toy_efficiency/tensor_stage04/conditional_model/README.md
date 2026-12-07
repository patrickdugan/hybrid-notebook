# TG-SHOR-04 conditional measurement model: exploratory cross-window comparison

This follows the post-result diagnostic at 66552263f81f89e842c5a52b7f1663da7b9689c6. The registered hardware advancement gate remains false. The new study fits probability models to the archived five-active-wire toy distribution only. No hardware calls, no new confirmatory test and no claim of scalable order recovery or device-mechanism identification.

## Factorization
Write y=u+4z, with u,z in {0,1,2,3}. In block2 the low two bits are measured first. Model P(u,z)=pi(u) sum_l w_l(u) K_l(z|u), where the three fixed library kernels come from the ideal reference, uniform reference and the synthetic phase-refresh negative control in the preceding study. Shared weights use a common w across all four prefixes; local weights vary by prefix. This is a finite classical conditional tensor representation. The prior prefix and conditional weights are separately estimated. It neither proves low rank of an unrestricted likelihood map nor preserves quantum coherence across jobs. A shared-three model has five fitted free scalars (three prefix parameters and two weights); the local-three model has eleven. Library/storage and actual computation are separate costs.

Fit mixture weights on a deterministic 1% simplex grid using training cross entropy. Apply half a pseudocount per prefix for the fitted marginal; the empirical baseline uses half a pseudocount per outcome. Include original global ideal/uniform and global ideal/uniform/refresh blends, an independent empirical prefix/suffix product, prefix-conditioned shared 2/3-component blends, local 3-component blend and full empirical table. Fit job 1, score job 2; reverse. Both windows have 1024 shots for the chosen arm. All comparisons are retrospective; test counts are separate from fit counts, but the two-window design and models were selected after prior observations. No formal model-selection confidence or out-of-device generalization.

| Model | Fitted free parameters | Mean cross-window CE (nats) | Mean TV | Prefix TV | Conditional CE (nats) | Mean absolute recovery error (pp) |
|---|---:|---:|---:|---:|---:|---:|
| global2 | 1 | 2.63340 | 0.12094 | 0.06674 | 1.27087 | 7.953 |
| global3 | 2 | 2.62237 | 0.10195 | 0.03174 | 1.26819 | 5.963 |
| prefix_product | 6 | 2.71419 | 0.21949 | 0.02146 | 1.36140 | 9.282 |
| prefix_shared2 | 4 | 2.63638 | 0.12176 | 0.02146 | 1.28358 | 5.295 |
| prefix_shared3 | 5 | 2.63000 | 0.12024 | 0.02146 | 1.27721 | 5.789 |
| prefix_local3 | 11 | 2.60196 | 0.05592 | 0.02146 | 1.24916 | 1.171 |
| empirical | 15 | 2.60068 | 0.04899 | 0.02140 | 1.24789 | 1.167 |

Best descriptive CE: empirical; best TV: empirical. Full empirical is a serious baseline, not an oracle trained on the test window. Use the smallest model only if the measured prediction gap is acceptable; no claim that the parametric compression wins. Conditional CE decomposes joint CE by subtracting prefix CE. Every fitted prediction, parameter and per-direction metric is retained in receipt.json. No accepted-bin remapping or modification of the original result.

## Exact synthetic controls
A synthetic known shared mixture is reproduced with TV 1.6000e-11; known local mixture TV 1.6000e-11. Applying the shared model to the local control leaves TV 0.10622. These are exact distribution fixtures with effectively negligible pseudocount smoothing, not sampling or hardware power simulations.

## Calibration nonidentifiability: constructive witness
Under a hypothetical arbitrary classical 16-by-16 column-stochastic output channel, impose the empirical job-1 deterministic feedback laws as columns 0000 and 1111. Complete the remaining fourteen columns in two ways: all their mass to the nonaccepted outcome zero, or all their mass to accepted outcome five. Both completions match the two controls exactly. Applied to the ideal reference, their accepted masses are 0.001% and 66.125%, a 66.125 pp gap. These are deliberately extreme mathematical controls, not physical noise models or proposed correction channels. The actual deterministic copy controls do not even necessarily transfer as two columns of a common channel; the stronger hypothetical assumption still leaves the acceptance effect unidentified. The existing feedback observations therefore cannot justify a calibrated inverse or a recovered hardware accuracy.

## Disposition
Use this compact conditional interface for development and comparison with the empirical baseline. Its fitted weights are nuisance parameters, not physical dephasing probabilities. Actual TPU throughput, native latency, transfer across circuits, and recovery improvement remain unmeasured. Preserve the last verified 84 QPU seconds. No follow-up quantum execution is authorized by this report.

Run `node research/shor_toy_efficiency/tensor_stage04/conditional_model/fit.mjs` and compare the computational payload against receipt.json (remove input_commit and input_blobs). The original archived registered replay is also checked by CPU CI.
