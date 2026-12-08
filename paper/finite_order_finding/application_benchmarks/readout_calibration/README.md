# APP03E: assignment-channel calibration and negative acquisition result

**Disposition: three of four frozen gates pass; stop the full-label calibration path at the tested resource budgets.** Full joint inversion greatly reduces observed score bias for the stationary correlated channel, but its independently validated uniform equivalence interval remains too wide. The compact 12-class estimator is useful only with the appropriate channel sufficiency assumptions. No physical calibration or new hardware submission.

Parent [PR54](https://github.com/patrickdugan/hybrid-notebook/pull/54), `2eb9cffc9fcbd16c7ba3dc05b89555e2de1a72c2`: final-head workflows 48058859835, 48058859807, 48058859814, 48058859803 all successful. No applicable AGENTS.md at the checked ancestor paths. [Frozen source and protocol](https://github.com/patrickdugan/hybrid-notebook/tree/3984fc06b5d04326349832ad65d9f43debc8f43b/paper/finite_order_finding/application_benchmarks/readout_calibration), committed before numerical execution. Source and parent pins verified. Public finite diagnostic only.

## Score-specific correction and sufficiency

Index true label x=8*j+b with recorded two-bit prefix j and factor3 three-bit work outcome b. Work labels relabel to [0,3,6,5,7,1,2,4]. T is the 32-by-2 matrix of the parent finite spectral acceptance score and outside-orbit indicator. There are 12 distinct target pairs (finite numerical equality tolerance 1e-12). Let C[y,x] be a column-stochastic assignment matrix; under the model, a true distribution p produces observed distribution Cp. For corrected weights g satisfying C^T g=T, E[g(Y)]=T^T p for every p. We estimate the scalar quantities without reconstructing a nonnegative full histogram. Inverse weights can leave [0,1]; their enlarged range must be charged in sampling bounds.

For grouping matrix G (one row per class), if GC=DG for some stochastic D, and T=G^T R, then group weights h satisfying D^T h=R give full-label weights G^T h with the same exact score identity. Equality of target scores alone does not imply this channel condition. The code verifies an exactly lumpable synthetic channel and separately tests cross-register correlations that violate lumpability. Uniformly pooled empirical group columns need validation on every original input label; no calibration acquisition saving was assumed.

Six matched arms: raw, asymmetric independent five-bit marginals (bit5), independently factored 4-state prefix and 8-state work marginals (block4x8), grouped 12-class inversion, full 32-label inversion, fixed .85 joint/.15 block shrinkage. All receive the same independent per-label training and validation samples. Linear solves are checked at 1e-10, with condition >100 or nonfinite causing explicit raw fallback. The known-channel oracle passes 384 score equalities across the six nonsingular test matrices. Max fitted solve residual 6.46705e-15; singular control retained. A zero residual in the fitted model only verifies the algebra, not the physical model.

## Independent residual certification

For a fixed fitted g, define r_x=(C^T g)_x-T_x. Calibration validation independently estimates r. A common channel for two true distributions p,q implies |r^T(p-q)| <= max(r)-min(r). This oscillation bound is sharper than twice a uniform absolute bias bound when the residual has a common offset. Union-bound 384 two-sided label/target/method means at alpha_v=.025. For n_v shots per label and score range R_g, radius is R_g sqrt(log(2*384/.025)/(2*n_v)). Thus the empirical residual oscillation plus twice the radius is a simultaneous upper bound for the acceptance difference bias; max(-rhat)+radius bounds leakage underestimation. Allocate alpha_app=.025 to 30 application contrasts/upper bounds, with three independent equal-shot two-arm acceptance contrasts and two leakage bounds per method. Equal-shot contrast sampling halfwidth R_g sqrt(log(2*30/.025)/n_app); single-arm leakage radius uses 2*n_app in the denominator. Add validation bias to the corresponding sampling intervals. The stated simultaneous coverage is conditional on independent draws, known prepared labels and a common stationary label channel from validation through application. It is not a SPAM correction, process tomography or correction of a prefix error that already altered feedforward. A label channel is itself a substantive assumption to test on a real device. No confidence guarantee after channel drift.

## Frozen execution

Seven channels: independent, within-register correlated, cross-register correlated, exactly lumpable, visible drift, stale drift, singular. Each uses five training/validation per-label shot budgets (256/256, 1024/1024, 4096/4096, 16384/16384, 16384/131072), 128 independent cohorts per budget, six methods and two application shot budgets 8192/32768 per arm. Total 4480 calibration cohorts, 53760 method-budget records, four application means per record. Within each cohort method comparisons share draws, and the two application sample sizes share calibration. Fixed parent synthetic stable-phase ensemble, with known injected phase used to isolate readout; full/compact true acceptance both .5438390919, uncorrected .3467428817, sham .1337386071, leakage .01. No real training-phase fit, timing or leakage measurements. The original APP03 quality gate includes additional prerequisites. No Monte Carlo fraction is a hardware power prediction.

Python 3.13.5, NumPy 2.3.5, SciPy 1.17.0. Both complete executions byte-identical, SHA256 de4d7853785547278df01b462d3bbc89c9f93df9b49a61b52bfa22488a985a5b. Original elapsed 12.81s, whole-process RSS 283148 KiB. Raw JSON 34,415,591 bytes. All 420 condition summaries and full-receipt hash archived losslessly in summary.json.gz.b64. The full 3,757,375-byte gzip trial archive is supplied in the downloadable bundle; repository carries code, summary, exact full receipt pin and regeneration verifier rather than the full trial archive (connector transfer volume). Original raw multinomial draws and fitted matrices not persisted; all aggregate per-method per-trial scores, flags and error fields are persisted in the complete receipt, underlying samples reproducible by seed.

## Results

Stationary joint channel, n_train=n_val=16384, n_app=8192. Bias is median maximum absolute error over all 32 true labels, RMSE across the four synthetic application means, range of corrected acceptance weights:

| Method | Max bias pp | RMSE pp | Range | Median contrast halfwidth pp |
|---|---:|---:|---:|---:|
| raw |27.192|7.145|.97876|48.121|
| bit5 |78.408|21.478|3.33103|173.641|
| block4x8 |36.956|10.551|2.23908|88.334|
| group12 |9.525|2.129|1.55216|28.092|
| joint32 |.906|.733|1.71561|13.767|
| shrink32 |3.800|1.154|1.70170|18.675|

Joint32 improves median worst-case bias by 97.548% vs block4x8, passing the <=.75 ratio gate. The bitwise model worsens errors on correlated channels; block factorization works better on the deliberately block-product channel (at the same budget, max bias .313 pp vs joint32 .716 pp). At n_train=n_val1024, n_app8192 on the lumpable channel, group12 RMSE .641291 pp vs joint32 .665401 pp, pass; all 32 calibration input labels still used. Joint32 has higher training variance than the exactly structured comparator on independent or block-product channels. No general winner independent of channel structure.

| Joint32 calibration shots | Application shots/arm | Median equivalence halfwidth | Full joint gate |
|---:|---:|---:|---:|
|16384|8192|.7524|0/128|
|65536|8192|.3961886|0/128|
|262144|8192|.2219|0/128|
|1048576|8192|.1376716|0/128|
|4718592|32768|.0657976|0/128|

Every method at every stationary joint budget has zero joint passes; affordable <=65536 total calibration shots gate fails. At the largest joint32 budget, all efficacy contrasts pass, 85/128 leakage quality passes and zero equivalence passes. Median true acceptance bias oscillation .016447 versus validation upper .039280; median full interval halfwidth .065798. This quantifies conservative certificate uncertainty, not a failure of ideal logical readout. At the largest budgets with n_app32768, best joint passes by channel are independent bit5 128/128, block block4x8 68/128, lumpable group12 128/128; all joint, visible drift, stale drift, singular conditions 0/128. Minimum independent validation coverage 128/128 in every condition/method; conditional validation-coverage gate passes. At largest budget, every stale-drift method has 0/128 test-channel label-level coverage despite 128/128 original validation coverage. Application-level contrasts can be covered on the selected four mixtures even when the uniform label certificate fails; no inference of universal robustness. Singular channel explicit condition fallback, 6102 fallback method/budget records across roster (paired application sizes count repeated calibration decisions).

## Reproduce and decision

From this directory: `python calibrate.py --out /tmp/app-readout.json`; `python verify.py --receipt /tmp/app-readout.json`. `python verify.py` checks source/summary hashes, roster and frozen gate vector. On same environment exact byte replay; cross-platform numeric or stochastic discrepancy must be reported. This experiment has no hosted execution at the initial handoff. Last archived Fez 66s, reserve64s, live balance unknown, no QPU allocation or authorization changed. No provider SDK/account or schedule access here. Existing APP03/04 hardware gates and manuscript evidence unchanged.

Recommendation: stop increasing synthetic full-channel calibration budgets. To compare compact/full implementations, target the actual matched application output contrast directly with independent hardware controls, predeclare a context-specific calibration or validation estimand and charge all measurements; keep the factorized readout as a diagnostic, not a shortcut to physical-channel certification. Any real experiment must pass the existing allocation/scheduling gate. Uniform assignment certification is too expensive on the registered correlated channel even with favorable known synthetic phases.
