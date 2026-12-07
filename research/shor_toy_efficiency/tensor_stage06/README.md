# TG-SHOR-06: finite synthetic calibration-transfer stress test

CPU-only retrospective study following TG-SHOR-04/05. No hardware calls or changes to the failed registered TG-SHOR-04 gate. All input counts/receipts are pinned by source Git blob in receipt.json. This is a synthetic period-three, four-counting-bit Fourier measurement model for diagnosis of the published tiny N=7 fixture. It is not a general factoring, quantum speedup, or physical channel identification study.

## Conditional tensor and assumptions

Write the final word y=v+4z. Hidden phase theta=j/3 (j=0,1,2) initially has uniform weight. An ideal first two-bit Fourier readout yields u. Assume a classical stochastic transfer C[u,v], estimated by pooling all TG-SHOR-05 X/Y static/dynamic commanded-prefix measurements (8192 samples per command). This treats preparation and measured-prefix errors as a common readout channel, which has not been established; different dates, circuits and work-register states matter. Retain the latent phase with A[v,j]=sum_u P(u|j)C[u,v]/3. The next block uses reported prefix v in its classical phase. Its ideal Fourier kernel is a four-term amplitude sum. For a hypothetical response multiplier t_v=x_v+i y_v, multiply off-diagonal entries between the two high-exponent-bit sectors by t_v or its conjugate. This gives a valid dephasing/rotation channel when |t_v|<=1. The phasor is estimated from the correct-recorded-prefix subsets of the two-site X/Y Ramsey measurements for each commanded word. Such a postselected composite response includes preparation/readout and may not equal a physical gate channel. The mapping to one high exponent bit is an explicit toy assumption, not a reconstruction of the routed circuit. No inverse mitigation or calibrated recovery claim.

The resulting joint probability is the finite contraction P(v,z)=sum_j A[v,j] K[v,j,z]. The phase-refresh negative control replaces A[v,j] by sum_j A[v,j]/3 before the second block. It preserves the first-block marginal exactly, as do arbitrary normalized later conditional kernels. The ideal identity-channel, unit-response model matches the independent frozen Fourier distribution to TV 1.1599e-15. All transfer matrices, conditional kernels and predicted distributions are normalized and checked for nonnegativity. The interface has 4 prefix states x3 latent states and 4x3x4 kernel entries; these are finite fixed dimensions, not a scalable complexity claim.

## Fixed transfer (no fitting to TG-SHOR-04)

| Model | TV from ideal | Predicted recovery (%) | TV to job 1 | TV to job 2 |
|---|---:|---:|---:|---:|
| ideal | 0.000000 | 57.677 | 0.398057 | 0.427354 |
| ideal_refresh | 0.504741 | 26.734 | 0.160467 | 0.129764 |
| confusion_only | 0.012138 | 56.963 | 0.388751 | 0.418048 |
| static_response | 0.019685 | 56.308 | 0.380929 | 0.410226 |
| dynamic_response | 0.022606 | 55.977 | 0.377611 | 0.406908 |
| dynamic_refresh | 0.507423 | 26.431 | 0.158832 | 0.129044 |

Calibration-only response is insufficient to predict the observed noisy order-finding distribution. Both pooled calibration and separate static/dynamic prefix estimates remain mismatched. In particular, the reported low-bit 10 mass is 12.894% under the pooled transfer assumption, versus 16.699% and 16.602%. Under the fixed first-block model, the joint TV error cannot be smaller than its marginal TV error, regardless of later coherence loss.

| Prefix channel | Job 1 marginal TV floor | Job 2 marginal TV floor |
|---|---:|---:|
| static | 0.060730 | 0.049011 |
| dynamic | 0.061676 | 0.049957 |
| both | 0.061203 | 0.049484 |

An illustrative simultaneous Hoeffding calculation for prefix 10 uses 4 calibration columns (8192 observations each, equally pooled fixed arms) and 2 hardware rates (1024 observations each), six two-sided contrasts under independent bounded draws and the exact common-channel assumption. Its weighted calibration radius is 0.018290, algorithm radius 0.051731; the gap intervals are [-0.031965, 0.108076] and [-0.032942, 0.107099]. This post-hoc diagnostic does not establish a statistically resolved calibration-transfer failure at that conservative bound. The marginal TV floors are point-estimate mathematical constraints, not population guarantees. No assertion about actual phase loss or SPAM attribution.

## Cross-window fit

Use deterministic 1% convex-mixture grids, minimize training cross entropy, then predict the other TG-SHOR-04 window and reverse. Compare original ideal/uniform/refresh model, calibration transfer with refresh or uniform or both, and a model replacing the prefix with a half-count-smoothed training empirical marginal. The last model fits three prefix parameters and two shared mixture weights; calibration entries are fixed external inputs, not counted among fitted TG-SHOR-04 parameters. Full empirical baseline uses half a count per outcome (15 parameters). All choices retrospective. No independent device or calibration window replication; no physical meaning assigned to weights.

| Model | Fitted parameters | Mean held-out TV | Mean held-out CE | Mean prefix TV | Mean abs recovery error (pp) |
|---|---:|---:|---:|---:|---:|
| ideal_uniform | 1 | 0.120942 | 2.633402 | 0.066738 | 7.953 |
| ideal_uniform_refresh | 2 | 0.101955 | 2.622368 | 0.031738 | 5.963 |
| calibrated_refresh | 1 | 0.123511 | 2.640355 | 0.055344 | 3.872 |
| calibrated_uniform | 1 | 0.118235 | 2.632139 | 0.066176 | 7.831 |
| calibrated_uniform_refresh | 2 | 0.100267 | 2.621552 | 0.032197 | 5.868 |
| empirical_prefix_calibrated_conditional | 5 | 0.117314 | 2.628484 | 0.021463 | 5.707 |
| empirical | 15 | 0.048991 | 2.600680 | 0.021401 | 1.167 |

Previous prefix-local conditional model TV 0.055917; previous empirical baseline TV 0.048991. These are same-window retrospective comparisons, not fresh confirmation. The calibrated models do not establish a recovery gain. The data do not identify which physical mechanism produces the residual. Preserve remaining 73 reported QPU seconds, which is already below the prior reserve. A future research direction is a generic synthetic independent calibration-design benchmark with deliberately distinct mechanisms and held-out synthetic roots; do not run additional hardware from this result.

## Reproduction

Run `node research/shor_toy_efficiency/tensor_stage06/transfer.mjs` from the root. Compare numerical output against receipt.json after removing source metadata. Hosted replay checks the pinned archived inputs and unchanged upstream result audit. No provider connection.

### Exported tensor receipt audit

The refreshed first interface stores the effective redistributed latent weights, rather than the pre-refresh weights. Direct contraction of each archived retained/refreshed tensor reproduces its corresponding fixed prediction (maximum absolute error 0.0000e+0). This is an export correction only; the computed predictions and statistical comparisons are unchanged.
