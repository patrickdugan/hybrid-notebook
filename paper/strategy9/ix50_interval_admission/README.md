# IX-50: Interval-certified acquisition with charged probes

Continuation of IX-49 at 349b360ec757ba31ed17e73ae565dd7858c398ce. Generic buy-once online resource admission with nonnegative costs. All numbers in the replay are synthetic structural prices, not measured wall/CPU costs. Zero hardware use.

## Model and policy

One stable epoch has fixed true build B in [b_lo,b_hi]. At batch i the controller sees a valid box [f_lo,f_hi] x [g_lo,g_hi] for true forward F_i and cached G_i, before choosing service. Quotes can be adversarial, heterogeneous, and depend on observed history. No future price or stop is known. Cache survives only within an epoch; after acquisition either service remains available. Common service baseline C=sum min(F_i,G_i); forward baseline L=sum F_i; actual rent r=max(0,F_i-G_i). Unconstrained offline excess O=min(B,sum r). Define l=max(0,f_lo-g_hi), u=max(0,f_hi-g_lo), Lminus=sum f_lo, Rminus=sum l, W=sum(u-l). Boxes are simultaneous deterministic bounds, not estimated confidence intervals. The initial boxes and the controller itself are free in this mathematical model; any costs for generating boxes, measuring, or controlling must be included before applying this model to hardware. A probe is optional, has a known upper cost m, yields a nested valid box, and is paid even when it fails to improve the box. True charged probe overhead h is nonnegative and <=m. B's box is fixed (no build-cost probes in this pilot).

Fix rho>eta>=0 and gamma>=0. H is cumulative upper probe cost, including the current batch. Before invoking a probe require H+m <= eta*Lminus_pre and H+m <= gamma*min(b_lo,Rminus_pre), using the current coarse box and earlier final boxes. Refinement can only increase f_lo and l, so both inequalities survive it. A zero-upper-cost probe is allowed. After observing the final box:

- Rent forward until l>0, Rminus>=b_hi and b_hi <= l+(rho-eta)*Lminus. Acquire before serving that batch.
- After acquiring, serve cached only when l>0; otherwise use forward.
- Carry the charged H, certified cumulative cached savings S (sum l over buy/cache batches), and quote ledgers until exact operator invalidation. No future information is used by the controller. There is no intra-batch cap.

## Prefix safety proof

True paid cost A minus L is at most H+I*b_hi-S, where I indicates acquisition. Each cached service has true saving at least l; forward service has zero difference. By construction H<=eta*Lminus. Before purchase I*b_hi-S=0; on purchase the guard ensures b_hi-S<= (rho-eta)*Lminus. After purchase S and Lminus are nondecreasing, and the same inequality persists. Therefore A-L <=rho*Lminus <=rho*L at every completed batch. Invalid intervals, underquoted probes, unpriced costs, and stale operators are outside the contract. The proof does not depend on the distribution of stopping times.

## Excess bound with interval width

Let alpha=max(1,1/(rho-eta)), T=alpha*b_hi, and P be actual cumulative probe spend. For b_hi>0, at the first crossing of T by Rminus, l>0, Rminus>=b_hi, and (rho-eta)*Lminus >= (rho-eta)*Rminus >= b_hi. The acquisition guard holds, so before purchase Rminus<T. For b_hi=0 the first positive l acquires for free and all earlier l are zero.

At a prefix before purchase, actual service excess is sum r. If sum r<B then O=sum r; if sum r>=B then sum r<=Rminus+W<=alpha*b_hi+W. At a prefix following acquisition, O=B (since Rminus>=b_hi>=B at acquisition). Service/build excess is B plus missed rents before purchase and at ambiguous post-purchase batches (l=0), at most B+alpha*b_hi+W. The b_hi=0 case obeys the same bound because missed rents are covered by W. Adding P proves, at every prefix,

    E=A-C <= (1+alpha)*O + alpha*(b_hi-B) + W + P.

Also P<=H<=gamma*min(b_lo,Rminus)<=gamma*O. The unknown width term b_hi-B can be replaced by b_hi-b_lo to yield a conservative observed certificate. W is an additive cumulative ambiguity penalty, not a price forecast.

A relative theorem follows if b_hi<=k_B*b_lo and u_i<=k_R*l_i for all batches with k_B,k_R>=1 (zero lower rent forces zero upper rent). Before purchase, sum r<=k_R*Rminus; after purchase, ambiguous batches have no actual rent. Repeating the crossing argument yields

    E <= [1 + k_R*k_B*alpha + gamma]*O.

If true rent is zero, this relative bound forces E=0. Exact boxes and eta=gamma=0 recover IX-49's bound. The derived relative bound is an upper bound, with no sharpness claim for nontrivial widths or measurement. Prefix bounds sum over independent reset epochs.

## Impossibility without informative intervals

For B=1, observe the same [0,M] x [0,0] box at every batch, with no probe or a positive-cost probe that has zero certified budget. In the possible F=0 world any positive acquisition violates every finite forward prefix allowance. Therefore any robust pathwise-cap policy must abstain while the observations remain indistinguishable. In the F=M world with M>=1 the offline excess is 1 and the online excess after n batches is n*M. Hence there is no uniform finite multiplicative factor for arbitrary valid intervals, even for positive rho. This holds for pathwise guarantees and does not analyze expected-risk randomized policies.

## Executed exact audit

309,180 sequences, 1,276,155 prefixes, 10,329,699 assertions, including 301,960 relative-bound checks and 1,920 truncated-stream causality checks. Finite grid, seeded heterogeneous cases, relative-certification grid, zero build/rent, nested refinement, invalid input checks, and indistinguishability witness (100 batches at M=100, ratio 10000). Controller uses safe integer arithmetic for its modeled ledger, with overflow rejected; audit comparator arithmetic is within exact safe integer range on the registered fixtures. A probe callback sees only the current batch. No formal Lean proof.

## IX-48 matched structural replay

Regenerate the pinned IX-48 synthetic generator's 21 cases, 182 epochs, 600 batches, using structural F,G,B as hidden truth. Manufacture valid symmetric relative boxes with outward integer rounding at 0%, 10%, 25%, 50%, 100%; these are constructed around the truth for sensitivity analysis, not deployable estimators. All arms use rho=1/4. Probe arms reserve eta=1/16, gamma=1/4; an oracle supplies an exact nested service box at cost ceil(F/100) when budget allows. Build quote stays uncertain. The exact arm matches IX-49 actions (ties may use forward) and costs in 782 comparisons.

| Arm | Paid incl. probes | Builds | One-batch builds | Probes | Probe cost |
|---|---:|---:|---:|---:|---:|
| exact | 190257088 | 126 | 78 | 0 | 0 |
| 10pct | 190127696 | 123 | 78 | 0 | 0 |
| 25pct | 297005328 | 45 | 0 | 0 | 0 |
| 50pct | 407856400 | 20 | 0 | 0 | 0 |
| 100pct | 672429568 | 0 | 0 | 0 | 0 |
| 10pct-probe | 196032818 | 123 | 78 | 518 | 5369410 |
| 25pct-probe | 196493308 | 123 | 78 | 504 | 5198252 |
| 50pct-probe | 302612531 | 45 | 0 | 475 | 4855011 |
| 100pct-probe | 672429568 | 0 | 0 | 0 | 0 |

Forward total 672429568; offline total 171272800; common baseline 7777920. These totals are all in structural units. The idealized exact-probe oracle is an upper-information experiment; it supplies neither a measured estimator nor a certified clock. Probe overhead is deliberately charged. The 100% boxes give zero lower forward/rent and preclude acquisitions and paid probes. Retain forward as runtime default pending actual price validation.

## Next runtime pilot (not executed)

Freeze independent calibration and held-out operator roots, across dense churn, fixed dense, fixed sparse, proportional, and variable batch sizes. Collect paired forward/cached/build costs with fresh process repetitions and randomized arm order, charging initialization, quote formation, probing, invalidation, controller logic, output checks and all preparation. Fit candidate interval rules on calibration roots only. Report held-out simultaneous containment and violations; a statistical interval is not a deterministic bound on future counterfactual wall time. Separate structural exact-price replay from measured end-to-end wall and CPU comparisons. Compare forward, IX-49, and interval admission with/without budgeted probes, reporting coverage, buys, paid probes, prefix violations, one-batch regrets and case-level uncertainty. Do not use observed test-time counterfactual truth for decisions; a real probe must have a defined mechanism and measured cost. No hardware timing claims until these conditions hold.

## Reproduction

From root, Node 22:

    node paper/strategy9/ix50_interval_admission/interval.js > /tmp/ix50-audit.json
    cmp /tmp/ix50-audit.json paper/strategy9/ix50_interval_admission/audit.json
    node paper/strategy9/ix50_interval_admission/interval.js replay > /tmp/ix50-replay.json
    cmp /tmp/ix50-replay.json paper/strategy9/ix50_interval_admission/replay.json

Both receipts were generated by executing the JS in the tool runtime. Hosted Node replay requested; status must be checked separately.
