# CBS-14: bounded adaptive threshold certificates and communication-overlapped recursive purification

Parent CBS-13: 7150ff9a8a3acd4f5980633633d642125e203f1b (draft PR #188), with passing dedicated and repository workflows. CBS-14 is stacked on that pin. All models are finite, synthetic and fully observed at the controller level. Hidden Bell labels and unreported acceptance bits are not exposed. All experiments are CPU-only.

## 1. Adaptive primal-dual interval search

The objective remains expected total cost until almost-sure qualified delivery, subject to probability of delivery by H at least alpha. An optimal all-state proper continuation V is independently certified before search; after the deadline it is used on every nonterminal leaf.

For each graph and horizon, retain a pool of actual deterministic policy witnesses with exact pairs (p,c), and scalar lower certificates at rational nonnegative prices lambda. For any target alpha the lower bound is the maximum over stored values L_lambda+lambda*alpha. The upper bound is the least cost on the lower efficient convex hull of the accumulated concrete policy points at p>=alpha. A pair of policies and a rational root mixture attain this upper bound. The exact zero-price face supplies the cheapest anchor, with the maximum-probability member among cost minimizers. If needed, one exact lexicographic maximum-reach pass supplies the other endpoint or proves infeasibility.

At a positive-width bracket, compute the secant price from the two adjacent concrete candidate vertices that bracket alpha. Query either a repaired approximate support or an exact support. Rounded supports use CBS-13's classwise downward Bellman repair and lift two actual policy witnesses to the unrounded graph. Only their certified lower label and actual policy values enter the pool; no rounded policy or scalar estimate is treated as an exact supporting point. When the last approximate support interval exceeds half the current threshold interval width, prefer the fine grid next; otherwise prefer coarse. Repeated (grid,price) calls are skipped. The registered options are grid denominator 4 with continuation bins of width 4, or denominator 16 with bins of width 1.

Every added dual or policy point weakly raises the lower or lowers the upper bound. The verifier recomputes the original Bellman lower inequalities, independently evaluates the two selected policy DAGs, and checks the root mixture. Width at most epsilon certifies additive epsilon-optimality for the feasible witness. Equal bounds certify exact optimality.

**Finite exact fallback.** If the current interval is positive, the exact oracle at the candidate chord price either attains the candidate chord's scalar score, giving equality of upper and dual lower at the target, or supplies an attainable point strictly below the supporting line of the current candidate hull. In the latter case at least one new deterministic policy pair enters the pool: every old candidate point is on or above that line. This argument holds at a target equal to the right bracket endpoint too; the new policy need not immediately improve that target's upper bound. The finite set of state/time deterministic policy pairs gives termination if exact calls are unbounded. A repeated exact chord with positive gap would contradict support attainment and the candidate hull inequalities. The executable checks that condition. No polynomial bound on the number of prices or logarithmic convergence rate is claimed.

For each target at most three new approximate calls precede exact fallback. The implementation also accepts an explicit additional-exact-call budget; a zero-budget fixture returns BUDGET_EXHAUSTED with an independently verified positive-width interval. This status is not INFEASIBLE. The initial exact anchor and the shared maximum-probability endpoint are separately metered setup calls; the additional-call budgets apply after setup. A zero deadline control supplies exact infeasibility, and a forged upper certificate is rejected.

## 2. Cost-aware admission and negative learning evidence

One arm admits a rounded grid only if its compiled surrogate action count plus exact repair action count plus ceil(compiler action scans / planned number of targets) does not exceed one direct concrete support pass's action count. This deterministic rule uses no counterfactual optimum. The actual compilation cost is charged even when the rule rejects the grid. It is a crude metered-work admission heuristic, not a runtime model. Verification work and distribution term scans are separately counted.

Six graph/deadline cases are carried forward from the CBS-13 interval experiment, with a seventh synthetic 32-action retry graph. There are 30 targets: 27 feasible and three infeasible. Every approximate arm's complete proposal search precedes the independent CBS-11 exact reference. The arms share their own pool of witnesses and duals across targets of one graph/horizon; no cross-graph reuse is performed. Four arms:

- Exact-tolerance: no rounded supports, tolerance 1/20.
- Adaptive: up to three approximate calls per target, tolerance 1/20.
- Gated: same adaptive method with the admission rule.
- Exact-fallback: same approximate budget with zero tolerance, so exact attainment is required.

| Arm | Sharp | Bounded | Infeasible | Exact support + max visits | Surrogate + repair visits | Compilation action scans |
|---|---:|---:|---:|---:|---:|---:|
| Exact-tolerance | 16 | 11 | 3 | 83490 | 0 | 0 |
| Adaptive | 16 | 11 | 3 | 67988 | 40574 | 21116 |
| Gated | 16 | 11 | 3 | 83490 | 772 | 21116 |
| Exact-fallback | 27 | 0 | 3 | 81338 | 41346 | 21116 |

The direct CBS-11 exact reference uses 93048 action evaluations across 87 support/max calls. Exact-tolerance has 68 support/max calls, the adaptive arm 53, gated 68 and exact-fallback 77. The adaptive arm's 35 rounded passes displace some dense passes but require exact repair. At matched tolerance, exact-tolerance wins the aggregate work comparison even before separately charging the approximate verifier (35192 action checks for adaptive, 1090 gated). Gating admits one approximate call and rejects nine grid compilations. It follows the exact-only sequence of dense passes on this cohort while paying additional setup work. Exact-fallback also uses more total counted work than the direct exact baseline. The maximum positive interval width is 4941/147200 for exact-tolerance and gated, and 1163548395592607/24902082943254528 (about 0.0467) for adaptive, within the registered 0.05 tolerance. All 120 arm/target outcomes are checked against the exact reference. Nonzero gaps are retained as such.

This is a negative acceleration result, even with adaptive price selection and admission. These counts are heterogeneous action visits, not equal units of arithmetic or timing. Every arm additionally incurs 137576 final certificate action checks. Distribution terms scanned and rational bit lengths are not captured by the action totals. No wall-clock benchmark or training is claimed for this stage. Future learned selectors should have to beat the exact-tolerance control after all compilation/repair/verification costs are charged.

## 3. Exact sparse policy evaluation

The recursive graph models are large but each stationary policy has a sparse transition matrix. Instead of forming a complete inverse, solve two rational right-hand sides simultaneously:

    (I-P) U = c,
    (I-P) W = 1.

The implementation stores sparse rows and incoming column indices, selects an active pivot minimizing (row nonzeros minus one)*(column nonzeros minus one), with deterministic first-index ties, and eliminates that column from the other active rows. This is a heuristic for fill, not an optimal elimination ordering. Back substitution yields U and W. For a proper finite policy, I-P is a nonsingular M-matrix: every principal submatrix is nonsingular, and principal Schur complements remain nonsingular M-matrices, so positive diagonal pivots exist in this ordering. The executable checks each actual pivot, both original rational systems and nonnegative costs/durations. Alternatively, invertibility and correctness of an executed elimination can be checked directly from its pivots and equations.

Strict policy iteration begins from a support-constructed proper policy. Every improved action satisfies c+E U_old<=U_old, with c>=1, so U_old remains a positive drift certificate. Every improved policy is proper; exact evaluation weakly lowers all state costs and strictly lowers at least one on each nontrivial iteration. Finite deterministic policies give termination. At convergence, the existing independent CBS-10 checker verifies all action lower inequalities, all selected-policy cost equalities, duration drift and equality of lower/upper at every state. This certificate applies against all finite-expected-cost policies under the existing contract, including history dependence and randomization. The implementation has a 1000-iteration guard.

Sixteen seeded small cyclic SSPs agree with the dense solver on all state costs and agree on same-policy expected durations. The 189-state overlap model also agrees with the dense exact optimizer; the 302-state blocked model reproduces CBS-13's exact cost. The 610-state overlap model uses 609 transient variables, four policy evaluations, 2436 pivots, 139 nontrivial elimination incidences, and 174 coefficient updates after its initial rows are assembled; peak live coefficient entries 1977 and peak reduced coefficient integer length 35 bits. These sparse counts exclude pivot scanning, row assembly, RHS arithmetic, back substitution and Bellman/certificate work. They are not comparable to earlier metered inverse-operation counts and establish no general runtime advantage. The 437-state noisy overlap model also has a complete optimum certificate (three policy evaluations, maximum 64-bit reduced coefficient integers). This new model is distinct from the 473-state no-delay noisy structure-only graph in CBS-13.

## 4. Independent generation during a pending recurrence report

In CBS-13 a recurrence consumes two copies, reports success or failure after its gate slot plus an optional report slot, and globally blocks generation during that latter slot. CBS-14 retains the same raw Bell distribution, depth-two recurrence and independent Pauli-channel semantics, but permits new heralded raw attempts during a pending one-slot acceptance report.

There are three allocated pair slots (six memory qubits), at most two per link. A pending source reserves one pair even if its unreported outcome would be failure. The target copy was consumed at launch and no longer occupies memory. At the pending slot boundary the controller may retain or discard ready copies on the other link, then launch at most one new attempt on the pending link and up to two on the other, subject to the shared capacity and per-link limits. These launches cannot depend on the unknown acceptance bit. The product distribution of acceptance and independent binomial generation reports is enumerated, normalized exactly, and combined into observed states at the next boundary. Only on acceptance is the pending source retained; fresh successes are retained independently of that bit. Held pairs age and undergo the noise channel, and the surviving source receives the report-slot exposure. Pending states expose the known conditional posterior and acceptance probability, never the unreported bit.

There is still at most one pending recurrence report; no second recurrence, swap, or new operation on the pending quantum source is allowed during that report slot. The permitted concurrent operations are independent raw generation and optional discard of other ready pairs. Thus this is limited communication overlap, not an unrestricted parallel quantum network. Classical control and independent ideal instruments are assumed available within the macro slots. The state machine verifies capacity and exact probability mass on every generated transition; the parent independent conditional-posterior audit is rerun for all 24 recursive combinations.

The action-superset controls are exact: every blocked lifetime-three state/action (85/1689) embeds in the other-link-only model, every other-link-only state/action (97/2053) embeds in the both-link overlap model, and every blocked lifetime-four state/action (302/6340) embeds in its overlap counterpart with identical price, resource vector and complete pushed-forward probability distribution. Thus for matched winning cases the optimal cost cannot increase and achievable deadline probability cannot decrease.

### Matched lifetime, delay and fidelity results

All five ideal-storage cases use raw distribution (13,1,1,1)/16, independent generation probabilities 1/2 and 3/4, up to two channels per link, tariff [1,2,3,2,1,2], depth limit two, target fidelity 18/25, and one additional purification report slot. Only the named scheduling permission or lifetime changes.

| Model | States | Maximum candidate swap fidelity | Optimal expected total fee | Max delivery by 8 | Max delivery by 16 |
|---|---:|---:|---:|---:|---:|
| Life 3, blocked | 85 | 7/10 | infeasible | 0 | 0 |
| Life 3, other link only | 97 | 7/10 | infeasible | 0 | 0 |
| Life 3, both links | 189 | 259/352 | 47759167289/261414153 | 6417873/16777216 | 55137549584397357/72057594037927936 |
| Life 4, blocked | 302 | 259/352 | 48265727/257103 | 76923/262144 | 752255738548083/1125899906842624 |
| Life 4, both links | 610 | 259/352 | 3396662930183/23364602415 | 8650719/16777216 | 62962148492410167/72057594037927936 |

For life three, generation only on the other link is insufficient: no depth-two operation is reachable. Same-link generation during the first pending report can create a fresh age-zero raw pair alongside the accepted age-two posterior. In the next recurrence, the fresh copy is selected as the retained source and the older accepted copy is consumed as target. The fresh source survives the gate and report slots within lifetime three. Generating the other link during the second report allows immediate qualified swap. The shortest support witness is six slots and has positive probability 2079/16384 (one path, not the total deadline probability). The exact witness records all states, actions, fees and branch probabilities. The recurrence instruments and the parent conditional-posterior model determine the resulting fidelity. Max reachable fidelity 259/352 is above 18/25. Both losing models have zero admissible swap actions; the winning-set check independently establishes their infeasibility. The feasible models have all-state proper optimal policies, not merely one successful path.

With lifetime four the scheduling permission alone reduces the optimal expected fee from about 187.729 to 145.376 (22.56%). The cost-optimal policy's expected slots decrease from 15.642 to 11.071. Maximum eight-slot qualified delivery probability increases from 29.34% to 51.56%, and sixteen-slot probability from 66.81% to 87.38%. The life-three overlap controller reaches a 75% sixteen-slot target at its unconstrained optimum of about 182.695. Twelve chance-constrained target comparisons for the two feasible ideal overlap models are certified. The maximum-deadline DP is independently checked against an attaining concrete policy and a full upper probability label; its optimum need not be the cost-optimal policy's delivery probability.

The new noisy life-three overlap model uses the Pauli storage channel (253,1,1,1)/256 and floor 7/10. It has 437 states, 9389 actions, 72 depth-two recurrence instances and a complete all-state optimum certificate:

    C = 24241040383360515216793/123001789642895724201 (about 197.079).

Maximum eight-, twelve-, and sixteen-slot qualified delivery probabilities are about 32.30%, 53.70%, and 68.09%. The maximum candidate swap fidelity is 7298028019/10222403584. This is an independently solved noisy instance at a different floor from the ideal cases, so it does not isolate a noise effect. The earlier 473-state noisy no-delay and lifetime-four no-delay graph-budget cases remain outstanding.

All resource prices, channel rates, gate/report slot durations, expiry rules and capacity semantics are synthetic. Ideal bilateral recurrence, local gates, swapping and independent heralds are assumptions, not measured hardware behavior. The memory metric excludes auxiliary classical registers, optical ancillas and intra-slot hardware costs. Delivery means a conditional density matrix satisfying the floor; it does not reveal a hidden perfect-state label.

## 5. Reproduction and formal scope

From this directory with Node 22:

    node audit.js > /tmp/cbs14-receipt.json
    diff -u receipt.json /tmp/cbs14-receipt.json

The receipt contains the adaptive search traces, full representative bounded witnesses, exact reference comparisons, independent sparse/dense checks, state/action embedding receipts, winning-set and all-state continuation certificates, concrete positive-support paths, and deadline results. Imports use the pinned sibling CBS-08/10/11/12/13 arithmetic, models and checkers. No randomness other than public seeded synthetic small graph generation. No GPU or hardware experiment, hidden evaluation or model training.

AdaptiveOverlap.lean formalizes eight local integer identities/inequalities for certified interval tightening, additive tolerance, price lower bounds, strict candidate novelty, reserved memory, independent product mass, row elimination and the lifetime-three refresh arithmetic. Full finite policy iteration, hull and fallback termination, quantum channel/state sufficiency and sparse M-matrix arguments are manuscript-level; the executable checks their explicit finite certificates. Consult hosted compilation/axiom reports before claiming Lean success.

CBS-15: use the sparse solver to close the remaining no-delay noisy and long-lifetime graph cases, derive per-action asynchronous report schedules that allow multiple independent pending instruments or concurrent recurrence on disjoint pairs, and train a small cost-sensitive admission selector only after establishing stronger exact-tolerance and reusable direct-DP baselines. Preserve the negative approximation result. No general quantum advantage, physical loss-model validation, or Diophantine result is claimed.
