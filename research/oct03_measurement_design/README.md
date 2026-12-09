# OCT-03: frozen measurement allocation and instrument misspecification

## Entry gate and purpose

OCT-02 hosted replay succeeded at ac3de8bf5c89b6450cb04f4496c05a69a9579627 (run 48219146272). Its raw receipts and the earlier OCT-01 exact rational/Lean null remain available on the parent branches. The archived oct02_hosted_receipt.json records GitHub's reported artifact digest, not an independent ZIP rehash.

OCT-03 examines finite-shot precision at matched measurement budget and challenges the OCT-02 calibration family with three ordinary associative instrument models that it does not represent. This is a synthetic design study. No physical measurements, no hardware access, no proof of physical exceptional geometry.

## Design

Use the OCT-02 matrix and signed-estimator code with the following changes. Two development frame seeds 0x0c730201--202 and four disjoint holdout frame seeds 0x0c730301--304 generate real rational Givens rotations on the same grid. They are fixed in source before any simulated outcomes. The fixed allocation rules do not depend on held-out oracle probabilities or observed counts. This is a predeclared-in-code synthetic split, not externally preregistered research.

Retain every one of the 64 settings and all measurement outcome weights from OCT-01. There is no omitted setting or change to the tested Glennie scalar. Each sampled arm has 8,388,608 shots, even integer allocations and at least 8192 per setting. Compare:

- Uniform: equal weights.
- Neyman: weights sqrt(predicted setting variance), expectation-only comparison.
- Regularized: weights sqrt(predicted setting variance + 0.02 times squared score range), sampled comparison.

All prediction variances come from the independently fitted OCT-02 history model. Fix the regularizer and minimum setting count before evaluating holdouts. The water-fill algorithm solves the minimum-constrained continuous allocation proportional to weights, then rounds pair counts by largest remainder with deterministic tie-breaking. Neyman minimizes the corresponding predicted variance objective up to integer rounding and the minimum setting floor. The regularized rule is a heuristic for distribution shift, not minimax optimality. Uniform and regularized are the two sampled designs; the pure Neyman arm is evaluated only at the expectation level.

Calibrate the same ten group/history cells per scenario at 262144 draws each. Independent calibration uses the original plus-superposition leakage and minus-readout protocol. For four scenarios, total calibration shots 10485760. The two-sided simultaneous Hoeffding calibration box allocates alpha_cal=.025 over 80 coordinates; eps_s=sqrt(log(160/.025)/(2*n)), eps_b=2 eps_s. Use the existing centered polynomial sensitivity formula for the fitted model. Its coefficient computation is double precision with the prior small additive margin, not an outward-rounded certificate.

## Matched and misspecified instruments

All scenarios use associative real qutrit operations. The matched history stress has the OCT-02 fresh and later dephasing/leakage parameters, including flagged absorbing leakage. Three controls retain the same nominal calibration structure:

1. Coherent rotation: after each surviving rank-two outcome, apply an orthogonal rotation in the retained two-dimensional subspace. Rational tangent-half-angle parameters per group are [.035,-.045,.06,-.04,.055]. This is a unitary post-filter disturbance. The calibration survival s is unchanged, while the minus probability is b_eff/2, where b_eff = s-(s-b) cos(2 theta). The fitted dephasing-only channel can match these calibration probabilities but misses other state directions. A plus-input Z readout would detect the signed coherent component -sin(2 theta)(s-b).
2. Readout confusion: apply a fixed stochastic confusion matrix to the final three-outcome C measurement. Rows correspond to true outcomes, columns recorded outcomes: [.96,.015,.025], [.012,.976,.012], [.008,.032,.96]. Calibration readout remains ideal by construction. This is an uncalibrated final readout channel, not an assertion that a particular device has these errors.
3. Longer memory: use the original later law at the second filter and extra disturbance at third/fourth filters, with gamma [.78,.64,.85,.72,.80] and leakage [.04,.035,.05,.04,.055]. The fresh and representative later calibration laws cannot identify this third/fourth-stage change. The stress magnitude is deliberate, not a realistic hardware noise estimate.

All CP branches conserve trace including explicit absorbing flagged leakage. No discarded or renormalized loss events. Compare complete expected joint distributions including leakage; the TV values below are expectation-level computations, not empirical joint-distribution confidence estimates. Auxiliary diagnostic probabilities are recorded at expectation level only and are excluded from fitting and allocation. They are suggestions for a later expanded calibration, not additional simulated or physical calibration shots.

## Unequal-shot inference

For setting s with even n_s shots, form n_s/2 disjoint ordered pairs. If X,Y are independent scores from that setting, E[(X-Y)^2/2]=Var(X). For the stratified total witness estimator the variance is V=sum_s Var(X_s)/n_s. Estimate V by the sum of mean paired squared differences divided by n_s. With R_s the full score range, the contribution of each pair to this estimate lies in an interval of length R_s^2/(2 n_s (n_s/2)). Let

    H = sum_s (R_s^2/(2 n_s))^2/(n_s/2)
    U = V_hat + sqrt(H log(1/a)/2)
    b = max_s R_s/n_s
    radius = sqrt(2 U log(2/a)) + 2 b log(2/a)/3.

The first step uses one-sided Hoeffding on the pair estimator. The second uses a conservative two-sided Bernstein bound for the stratified score sum. Both events use a = alpha_test/(2*32), alpha_test=.025; combine with calibration via union bound. The variance estimate can use the same shots: joint validity follows from the union bound without an independence assumption between the two events. The claimed nominal familywise >=95% level is conditional on independent draws and exact numerical bounds under the admitted model. The simulations use deterministic xorshift, not physical iid randomness. The misspecified-model residual intervals diagnose failure of that restricted model; they do not imply a general quantum violation.

Preserve every score/leak histogram and ordered pair-count matrix. Independently reconstruct marginals, means, variance estimate, confidence radius, count totals, leakage denominator, allocation and decision flags. No Gaussian replacement for the actual categorical draws.

## Results

503331 numeric checks (max checked absolute discrepancy 2.78e-15) and 14911 independent receipt checks passed. Total synthetic draws 278921216: 10485760 calibration + 268435456 measurement. 32 sampled holdout arms. All 32 sampling intervals contain their generating expectation in this realization.

| Scenario | Mean absolute oracle residual | Mean expected full-joint TV | Mean variance ratio (regularized/uniform) | Uniform mean halfwidth | Regularized mean halfwidth |
|---|---:|---:|---:|---:|---:|
| matched | .000037818 | .000371699 | .720816 | .096473 | .081818 |
| coherent | .034214348 | .052725668 | .720237 | .096875 | .082138 |
| readout | .003720891 | .018236495 | .720514 | .095899 | .081310 |
| longer memory | .014948856 | .035082383 | .712401 | .095746 | .080782 |

The regularized rule cuts oracle sampling variance by roughly 28% at fixed budget. Pure Neyman is marginally lower in this suite; no evidence of a substantial benefit from regularization over Neyman. Its additional range floor is a conservative design choice and the actual inference bound uses observed pairs, not assumed fitted variances. Mean interval widths fall by about 15%, despite calibration uncertainty.

Every sampled arm fails the engineering halfwidth threshold 0.045056. Preserve this negative result: no hardware admission. The fitted expectation-level planning calculation searches a budget grid in even shot counts up to 67,108,864, based on expected pair variance, not on a realized future confidence width. Matched-history regularized required-budget estimates across four frames: 16,443,352; 28,242,120; 52,801,390; 26,315,084 shots. Uniform projections: 21,567,332; 41,765,804; beyond cap; 36,428,612. Integer rounding means these are planning estimates, not exact global minimum or power guarantees. The calibration radius remains fixed during this budget scan.

One coherent-rotation holdout (208864002) has oracle witness .121091025 and restricted calibrated model prediction .039266090, yielding residual .081824935. The regularized sampled residual interval [.014515889,.175832594] excludes zero. There are no matched-model zero exclusions. This is a conventional quantum CP instrument producing a false interpretation if the fitted model is mistakenly treated as exhaustive. Readout and longer memory affect full distributions even where the scalar residual has limited detection power. No claim that these four frames are a worst-case instrument robustness bound.

## Reproduction

From this directory:

    mkdir -p /tmp/oct03
    node oct03.mjs /tmp/oct03 > /tmp/oct03/receipt.json
    node audit_pairs.mjs /tmp/oct03

The runner writes per-scenario paired-count shards, calibration.json and stdout receipt. The archived shards and pair_audit_receipt.json are reproducible. CPU-only CI replays every draw, exact integer counts and all decisions. No device submission. AGENTS.md checked at root and relevant paths; absent at the entry commit. No modification to the existing OCT-01/OCT-02 experiments.

## Next gate

OCT-04 should address instrument identifiability before scaling shots: independently calibrate both coherence quadratures, final readout confusion, and history at each of the four filter positions. Train on separately sampled calibration/diagnostic data and freeze models before held-out confirmation. Then optimize allocation against the admitted instrument uncertainty, using an independently validated interval evaluator. Quantify residual power and false positives under out-of-family control laws. The current matched-model precision gate and the broader coherent false positive both argue against spending Fez shots now.
