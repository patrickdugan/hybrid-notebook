# OCT-10: statistical efficiency floor of the causal measurement tree

Parent OCT-09 d4c31665a086d668fccbe03057be842a4993811a, PR #71; hosted push and PR replays passed. Root and relevant research AGENTS.md requests returned 404. CPU-only synthetic study. Preserve the original operational 64-setting witness, target 1408/15625, halfwidth .045056. Hardware admission remains closed.

## Statistical model and efficient influence function

Treat each setting s as a complete physical schedule, with preparation and successive physical actions recorded in order. A node v consists of its physical action prefix and previously observed outcomes; settings sharing v have the same transition probabilities q_v(y) conditional on reaching v. Leakage is absorbing. The admitted statistical model permits unknown history-dependent transition laws at each node, subject to common-prefix equality and fixed support. It is broader than the 11-PTM calibration model, and assumes delayed actions leave earlier laws unchanged. This is a regular local/asymptotic calculation, not a claim of global optimality across quantum algorithms or physical models.

Write p_v for the reach probability under any setting sharing v, G_v for that set of settings, f_s for fixed preparation fractions and F_v=sum_{s in G_v} f_s. Let A_v(y)=sum_{s in G_v} E[X_s | v,y], with X_s the original signed path payoff; m_v=sum_y q_v(y) A_v(y), Delta_v(y)=A_v(y)-m_v. For a normalized conditional perturbation q_v(1+epsilon h_v), E_q h_v=0, the witness derivative is sum_v p_v E_q[Delta_v h_v]. For one randomized or fixed-design observation, score tangent terms at different nodes are orthogonal martingale increments. The Fisher inner product weights node v by its visit probability p_v F_v. The Riesz representative (efficient influence function) on a path is sum_{v visited} Delta_v(y)/F_v. Its variance coefficient is

    C(f) = sum_v p_v Var_q(A_v)/F_v.

For N fixed independent preparations, the regular asymptotic variance bound is C(f)/N. The same expression applies to fixed stratum counts; stratified influence terms have zero mean within each setting. It does not count calibration nuisance information; here calibration observations may be identical for different causal laws. Restricting the model further can reduce the variance bound, at the cost of robustness to misspecification. Boundary/zero-support transitions are not treated as regular tangent directions.

## Optimize the fixed and outcome-adaptive schedule

Aggregate c_v=p_v Var_q(A_v) by physical action prefix groups at four levels (4,8,32,64; last readout shares last full setting). The fixed groups form a laminar tree. At each group with mass m and coefficient c, optimize the mass split across children with subtree coefficients B_i. Cauchy-Schwarz gives child contribution (sum_i sqrt(B_i))^2/m and allocation fractions proportional to sqrt(B_i). Recursively B_group=c+(sum_i sqrt(B_i))^2, then sum root square roots and square. This gives the continuous fixed-design optimum, ignoring integer/floor constraints. Numerical KKT and objective replay are checked.

More permissive causal scheduler: choose subsequent physical actions after each observed outcome. Let a_v be expected visits per preparation, flow to the children after outcome y equals a_v q_v(y). The influence variance contribution becomes p_v^2 Var_q(A_v)/a_v. Backward recursion

    B_v = p_v^2 Var_q(A_v)
          + sum_y (sum_{children after y} sqrt(B_child))^2 / q_v(y)

with zero-probability outcomes omitted and terminal continuation cost zero. Optimize root flow similarly. This is an oracle local information bound in the nonparametric tree model with independent preparations, full paths, and no extra cost for choosing actions. It is not a demonstrated finite-sample adaptive estimator. The numerical replay uses floating probabilities and support cutoffs 1e-18; terminal remap directions omit variances <=1e-30. Tiny contributions and KKT checks are numerical, not directed certified. An independent exact rational miniature checks the two-setting influence identity and the chi-square inequality in five assertions.

Across 24 matched roots, 71520 nodes and 548448 shared-prefix/normalization checks. The OCT-08 prefix estimator's excess variance over its own allocation's efficient coefficient is 0.0714..3.3063 parts per million. Raw score variance averages 1.237868 times that efficient coefficient. Reoptimizing fixed allocation gives mean coefficient ratio 0.995283; adaptive over optimal fixed averages 0.992148, range 0.965161..0.999083. These are unweighted means across roots, not guarantees for other frames.

## Estimators and confirmation

The existing OCT-07/08 controls were already near the efficient influence function. For a frozen pilot law, compute each setting's conditional payoff increment d_s(y) and remove d_s(y)-(n_s/N_v) sum_t d_t(y). Quantize on the 4096 integer score grid, assign rounding remainder to the largest-allocation anchor, and check the sum of the corrections at every shared node/outcome is exactly zero. Hence the corrected estimator preserves the original witness even when pilot predictions are wrong, provided shared prefixes hold. The oracle version reproduces the efficient variance within quantization tolerance.

Use archived OCT-08 pilot fits and prior projected calibration radii only for design. Round the optimal pilot allocation with 8192 floor per setting, search integer total multiples of 262144 for projected halfwidth .043. Confirmation uses two fresh independent synthetic full-path folds. The fixed estimator combines both folds with frozen pilot controls. For cross-fit, pool transition counts across all settings at each shared node, add 64 pilot pseudocounts (uniform if pilot node unreachable), and multiply transition probabilities along the original schedule. Train each control on the opposite fold only. Apply exact zero-sum controls to the held-out fold. The average of the two estimates is unbiased under shared-prefix laws. The pooled likelihood plug-in is recorded descriptively; no finite-sample unbiasedness or confidence claim for that plug-in. The cross-fit variance proxy sums conditional per-fold variances divided by four; it does not include cross-fold covariance and must not be presented as the unconditional variance.

For each held-out fold, conditional on its training fold, the scores/centers are frozen. With Vhat the summed empirical second moments about frozen centers divided by n, H the squared ranges of those squared scores divided by n^3, and b the maximum score range/n, bound the sum of variances by Vhat+sqrt(5H), then use Bernstein radius sqrt(20*(Vhat+sqrt(5H)))+(20/3)b. Fixed estimator uses the same inference on full sample with independently frozen pilot. Exact rational means, moments, and upward dyadic square roots. Log 10 suffices for up to 28 arms, each with one fixed and two fold intervals, using at most 3 exp(-10) per interval; combined witness failure <=.02. Average the fold radii by the triangle inequality/union bound, without assuming fold estimates independent. This is conservative and incurs roughly the sqrt(2) split-sample penalty in precision. Inherit calibration confidence budgets and targeted diagnostic budget; no new calibration draws. Stress residuals reference the matched calibration law only. Aggregate finite-precision seeded multinomial draws are synthetic counts, not literal individual RNG calls or experimental p-values.

| Family | OCT-08 witness | Efficient pilot witness | Fixed precision | Cross-fit precision |
|---|---:|---:|---:|---:|
| matched_joint | 285474816 | 282066944 | 8/8 | 0/8 |
| matched_phase_flip | 289406976 | 286785536 | 8/8 | 0/8 |
| hidden_branch_memory | 298319872 | 295174144 | 8/8 | 0/8 |

Matched fixed 24/24 precision, 24/24 sampling coverage, halfwidth 0.0427188..0.0430383; cross-fit 0/24 precision, 24/24 coverage, halfwidth 0.0538200..0.0595663. Matched scalar exclusions zero for both. No gain from cross-fit here under the conservative fold-wise confidence proof. New witness budget 864026624 versus 873201664; including unchanged calibration 1180172288 versus 1189347328. Additional longer-memory stress 159383552 represented draws; fixed precision 4/4, cross-fit 0/4, each scalar detects 1/4. Both retain full paths.

## Local indistinguishable alternatives and cost floors

For fixed f choose least-favorable normalized tangent h_v=Delta_v/F_v. Derivative and Fisher information both C(f). The numerical conditional tilts agree with the predicted local derivative to relative error <=0.00004147944694499195. This all-node nonparametric alternative need not correspond to an admitted PTM law.

A narrower physically realizable alternative changes only recorded final outcomes by context-gated classical random remapping after a complete witness prefix. Calibration probes never execute this full history, so their law is identical by construction. For a terminal node, normalized h and q_plus/minus=q(1 +/- epsilon h); realize each by mixing original readout with replacement distribution q(1 +/- h/max|h|) at probability epsilon max|h|. No earlier transition changes. At each root choose shift magnitude 1.05 times halfwidth on either side, giving gap .0946176 > 2*.045056; all probability and remap checks pass. Maximum replacement probability 0.09030775023290946. This broader instrument explicitly allows context-conditioned readout; it lies outside the admitted stationary final-readout model.

For fixed schedules use optimal terminal-only f and h=Delta/f_s. Each setting has the same conditional-averaged Fisher contribution K=(sum_s sqrt(c_s))^2, where c_s=sum_{terminal nodes in s} p_v Var_q(A_v). Conditional chi-square bound after marginalizing history: KL(P_plus||P_minus) <= chi2 <= 4 epsilon^2 K/(1-max_mix), uniformly for any setting choice. For a within-shot adaptive policy use h=Delta/sqrt(Var_q(A_v)) at nonzero-variance terminal histories. Each reached terminal has conditional Fisher contribution <=1, so the uniform bound is 4 epsilon^2/(1-max_mix). Chain rule extends the per-shot KL upper bound to bounded adaptive schedules with the same chosen policies under both alternatives. Calibration KL is zero. An interval of deterministic halfwidth <=.045056 with uniform 95% coverage at both alternatives yields a test with both errors <=.05. Binary data processing requires KL >= .9 log(19). Therefore per-root bounded sample size N must exceed the ratio of that requirement to the upper bound (rounded up, numerical evaluation). Summing over roots assumes fixed per-root caps and the specified broad model. It is not a universal lower bound for the restricted PTMs or an arbitrary globally adaptive allocation with random stopping times. Numerical 158208 uniform remap checks are not a directed exact certificate of real-device probabilities.

| Zero-calibration-uncertainty comparator | Witness preparations across 24 roots |
|---|---:|
| Oracle efficient fixed, pointwise normal 95% | 93683318 |
| Oracle efficient adaptive, pointwise normal 95% | 93185063 |
| Adaptive terminal-only tangent, pointwise normal 95% | 69247368 |
| Fixed log-10 leading variance term | 487748599 |
| Adaptive log-10 leading variance term | 485154495 |
| Terminal remap two-point lower, fixed schedules | 10707472 |
| Terminal remap two-point lower, within-shot adaptive | 4675944 |

The normal numbers use z=1.95996398454 and ignore finite-sample corrections, multiplicity, calibration uncertainty and allocation floors; they are pointwise regular/asymptotic planning numbers, not universal finite-sample lower bounds. The log-10 numbers are optimistic variance-only requirements of the current concentration design (20 C/halfwidth^2), not lower bounds for all confidence procedures. The finite two-point bound is substantially weaker but uses honest interval coverage instead of asymptotic normality. It is a numerical implication of an analytical inequality, not a machine-verified bound for physical hardware.

With retained pilot + confirmation 316145664 shots, only 7156531 witness preparations fit the 10x target of 323302195. The uniform fixed-schedule testing lower estimate 10707472 exceeds that allowance under the broadened context-readout model. The adaptive lower estimate 4675944 does not. The adaptive normal benchmark 93185063 is above the allowance, but below the full target if calibration could be radically redesigned. No general impossibility for the full target has been established. The present log-10 procedure misses even with zero calibration uncertainty.

## Full paths and diagnostics

Reuse the OCT-08 independently selected path event and fixed-schedule common-prefix pair on the combined folds. Matched event/prefix exclusions 0/24. Longer causal memory: 4/4 selected path exclusions, 0/4 prefix violations. Separate fixed-schedule suffix-dependent survival mutation (same first preparation/instrument, preannounced later suffix) triggers 4/4 prefix exclusions; charge 2097152 extra draws. Rare paths remain part of the full outcome alphabet. Matched numerical positive paths 160512, of which 24661 had no observed counts. 8557 have floating probabilities below 1e-8, 8544 of those unobserved. The smallest floating positive probability is 3.7435950680248663e-19; these figures do not certify exact structural support. Smoothing and zero-sum controls avoid substituting zero observed counts for impossible outcomes, but finite-sample uncertainty for individual rare paths remains.

Independent audits: 345352 assertions, 45360 pointwise checks, 374528 full fold path entries, 56 opposite-fold fit replays; exact rational miniature 5 assertions. New represented draws 1025507328, including stress and separate suffix controls, zero QPU seconds. Reuse archived pilot/confirmation for deployment-cost comparison. No physical calibration, device drift/SPAM, conditional state preparation, pulse timing or hardware feasibility tested.

## Replay
For each family matched_joint, matched_phase_flip, hidden_branch_memory:
    node replay.mjs FAMILY actual
    node compare.mjs FAMILY actual
    node audit.mjs FAMILY
Hosted replay status is separate from local CPU execution.

## Next gate
OCT-11: stop optimizing the unrestricted classical tree score. Compare narrower physically motivated instrument models with explicit misspecification slack, especially final readout context, and redesign the calibration budget together with simultaneous confidence (exact likelihood or nonasymptotic likelihood-ratio inversion). Require explicit power against the terminal remaps, rare support and suffix mutations. Distinguish restricted-model efficiency from an operational witness measured without those restrictions. Keep Fez admission closed.
