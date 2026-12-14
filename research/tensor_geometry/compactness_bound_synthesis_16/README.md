# CBS-16: Bell-order obstructions, stationary dominance certificates and independent report countdowns

Parent CBS-15: 8921dd20b145989a151e9ca5ef0662ed428ef1e7 (draft PR #195). Parent dedicated CPU, Lean and repository regression passed. CBS-16 is stacked on that pin. All experiments are CPU-only, exact finite stochastic models with synthetic costs and idealized quantum operations.

## 1. Bell-diagonal order: an exact result and its limit

Use Bell labels (x,z) in F_2^2, indexed x+2z, and write the three nontrivial Walsh coordinates of a distribution rho as

    u = E[(-1)^x], v = E[(-1)^z], w = E[(-1)^(x+z)].

Fourier inversion gives the four weights (1+u+v+w,1-u+v-w,1+u-v-w,1-u-v+w)/4. All comparisons below are on valid distributions with nonnegative Walsh coordinates. Independent Pauli storage and ideal swap use XOR convolution. Its Walsh coordinates multiply separately. Thus if rho dominates sigma coordinatewise and tau has nonnegative coordinates, convolution with tau preserves the order. The output zero-label fidelity is (1+u_rho*u_tau+v_rho*v_tau+w_rho*w_tau)/4.

This order is necessary and sufficient for universal swap-fidelity comparison against partners in this domain. Sufficiency is multiplication monotonicity. For necessity, each coordinate can be isolated by a valid partner whose corresponding Walsh coordinate is one and other two are zero (equal mass on the two labels in the character's kernel). If rho is smaller in any coordinate, that partner separates their swap fidelities. Without the nonnegative partner restriction, multiplication can reverse an inequality.

For bit-parity recurrence on independent input triples (u,v,w),(x,y,z), let d=1+u*x. Acceptance has probability d/2 and the conditional output triple is

    ((u+x)/d, (v*y+w*z)/d, (v*z+w*y)/d).

For phase-parity recurrence interchange the first two coordinates of both inputs before evaluating, then interchange the first two output coordinates. These identities follow by summing over equal checked bits in the Bell-label rule verified in CBS-12. On the nonnegative domain acceptance is monotone in the checked coordinate. If the checked coordinate of the compared input is equal, the denominator is fixed and the posterior order is preserved. Increasing the checked coordinate changes the normalization, so unrestricted posterior monotonicity fails.

An exact counterexample uses

    a=(5,0,1,2)/8, b=(4,1,0,3)/8, partner=(5,0,2,1)/8.

Their Walsh triples are (1/2,1/4,3/4), (0,1/4,3/4), (3/4,1/4,1/2). Hence a dominates b. Bit recurrence with the same partner accepts with probability 11/16 versus 1/2, but conditional fidelity falls from 5/8 to 27/44. The accepted posterior order is also violated. In particular a Bell-order relation that uses only better acceptance and input fidelity is unsound for arbitrary future recurrence. No state or action in the controller is removed using this order.

Even equal fidelity does not determine a single subsequent swap: a=(3,1,0,0)/4 and b=(3,0,1,0)/4 have fidelity 3/4. Against partner a their swap fidelities are 5/8 and 9/16. Equal input fidelity also fails to determine recurrence acceptance, as the separate recorded fixture shows. These are exact counterexamples to scalar fidelity abstraction, not a result about arbitrary physical entanglement ordering or LOCC convertibility.

Exhaust the denominator-eight simplex restricted to nonnegative Walsh coordinates (42 distributions). Audit all 1764 convolutions and 3528 two-basis recurrence comparisons against the Bell-label implementation. There are 468 ordered input pairs (including equality), 19656 ordered pair/partner swap checks, 12516 fixed-checked-bias recurrence checks, 2091 coordinate-separation tests, 4042 failures of general posterior coordinate dominance and 474 strict posterior-fidelity failures. These are exhaustive finite-grid comparisons, not sampling estimates. The formula proofs apply to arbitrary distributions in their stated domain.

## 2. Sound stationary state/action reduction

Instead of unsafe Bell-fidelity dominance, use the actual finite controller graph. Restrict first to the checked almost-sure winning set. The state space has one absorbing delivery terminal t and every nonterminal action has a positive fee at least one. Every action has a finite rational outcome law.

For a partition with t alone, push an action's probability distribution onto classes. Keep actual probability mass, including repeated destinations. Define a terminal-advantage relation: action a dominates b when c_a <= c_b and P_a(j) <= P_b(j) for every nonterminal class j. The removed probability mass is necessarily transferred to terminal. With identical projected distributions keep the smallest fee, breaking equal-fee ties deterministically. Among the remaining distinct distributions delete an action only if another dominates it. This is transitive and acyclic for distinct projected distributions or strictly different fees; a retained action dominates every deleted action. Incomparable nonterminal destinations may not be merged by uniformly redistributing or removing their mass.

At a given partition, a state's signature is the sorted retained set of exact (fee,probability law) pairs. Refine within each old class by this signature until stable, starting with terminal and all nonterminals. Every strict round increases class count, so there are finitely many. The compiler is intentionally conservative: it does not claim to compute a largest stochastic simulation preorder or the coarsest objective-equivalent quotient. The final certificate includes the class map, one representative per class and a concrete action index for every abstract action at every representative. The independent checker reconstructs every pushed-forward original distribution. It verifies every retained action lifts exactly and every original action is covered by a retained identical or dominating action. No optimal value oracle is used in the partition construction.

**Correctness for continuation and finite support faces.** A quotient proper policy lifts to a proper concrete policy with identical class transition law and fees; any original support path to the terminal gives a quotient support path, since a dominating replacement can remove a positive nonterminal edge only by transferring its mass to terminal. Thus the winning-set restriction admits a quotient proper policy. Solve the quotient SSP exactly. Lift its all-state cost and duration labels and selected actions to the original graph. The lifted positive costs and terminal-zero label make the original Bellman inequalities valid by the dominance condition. The original independent CBS-10 verifier checks all inequalities, selected-policy equalities and duration drift. This proves the lifted value is the actual optimal continuation, including all-state equality rather than merely root equality.

For a deadline support price lambda >= 0, terminal score is -lambda. Every nonterminal continuation score at zero remaining slots is V>=1. Every nonterminal scalar support at positive horizon is at least 1-lambda (at least one paid action, total reliability at most one). Thus all nonterminal scores are strictly above terminal. For projected actions a dominating b, the scalar difference of b's score minus a's score is

    (c_b-c_a) + sum_{j != t} (P_b(j)-P_a(j))*(D(j)+lambda).

It is nonnegative, strictly positive for a strict fee reduction or any positive nonterminal-to-terminal mass shift. The strict condition matters: deleting a weakly dominated action that tied the minimum but changed the least reliability could invalidate an entire support face. Here all genuinely deleted distinct objective actions are strictly suboptimal for scalar minimization, so both least and greatest reliability among minimizing policies are preserved. Identical cost/distribution actions induce identical successor objective sets. By induction over remaining time the quotient preserves scalar support values and both reliability extrema on every class, and concrete state/time action lifting attains them. For the maximum-probability/minimum-cost lexicographic recursion, transferring probability to terminal can only raise reliability; if tied, it strictly lowers expected cost for a nonzero shift, because nonterminal expected remaining cost is positive. Therefore it preserves that endpoint too.

The chance-constrained objective and exact mixtures of CBS-11 follow from the retained support face and proper continuation. The code lifts full original lower labels and concrete policy DAGs; every registered support label is checked against all original actions, and every threshold certificate independently verifies its primal policy mixture and dual lower bound, or maximum-probability infeasibility witness. This does not merely rely on numerical parity at the root.

The four-state control compresses to three classes and two actions, with exact root cost 9/4. A forged action lift is rejected. Two distinct nonterminal destinations without an equivalence certificate remain incomparable. This is a proof-backed graph reduction, not an assumption that the Walsh order suffices for recurrence or that a cheap path can replace a high-reliability policy.

## 3. Exact stationary reduction results

Five winning CBS-15 models are selected: cap3 serial/full and cap4 full/strict-full/skew-full. All original all-state optimal costs match their frozen CBS-15 certificates, and all eight-, twelve- and sixteen-slot max-probability endpoint values and secondary costs match the prior receipt. Two supports (prices zero and 64 at H=4) are directly compared on each graph, including both probability extremes. Four strict-full threshold queries also agree with independent direct exact threshold search. For all five models compare an exact same-distribution-only partition against the terminal-shift dominance variant, and compare their lifted all-state values.

| Model | Concrete states | Exact-only classes | Dominance classes | Original actions | Exact-only class actions | Dominance class actions |
|---|---:|---:|---:|---:|---:|---:|
| cap3 serial | 189 | 87 | 85 | 4169 | 1371 | 1263 |
| cap3 full | 245 | 105 | 100 | 5681 | 1667 | 1456 |
| cap4 full | 785 | 248 | 233 | 25840 | 5526 | 4710 |
| cap4 strict full | 785 | 217 | 213 | 25648 | 4788 | 4625 |
| cap4 skew full | 785 | 256 | 234 | 29764 | 6545 | 5344 |

A sixth exact-only comparison is performed on the lifetime-four two-slot timer model below (292 vs 283 classes, 5151 vs 4484 actions). Across these six cases exact-only classes reduce 1205 -> 1148, and exact-only retained class actions 25048 -> 21882, with equal lifted all-state values. Thus most of the state compression comes from exact distribution signatures; terminal-advantage pruning provides a smaller additional certified benefit.

Across eleven total controller games (five previous plus six new timers), original states 7716 reduce to 2492 stationary classes and 232653 original actions to 48372 class actions. The coverage checker counts 102065 original actions not represented by an equal retained fee/distribution and 31330 with a strict terminal-shift witness (overlap is permitted with cheaper identical distributions in the aggregate report). Twenty-two concrete-vs-quotient scalar support comparisons agree exactly, including both extremes, with 1861224 vs 386976 Bellman action visits. These are repeated action visits; the compiler scans 1060757 original actions and performs 5030926 pairwise order checks. The full concrete verifier also scans every original action for each returned certificate. This work count does not establish a runtime gain. The existing direct prefix baseline from CBS-15 remains relevant for repeated horizons. An optional timing command is included for a different workload (SSP plus six independent supports on prebuilt graphs, including original certificate checks); it is separate from the deterministic audit, and no timing is used as a correctness gate.

## 4. Multi-slot independent report timers

Extend the CBS-15 controller to per-link pending records (source, acceptance probability, remaining report slots) with extra report delay in {0,1,2}. A link with an unresolved source can hold at most one additional ready pair. Both occupy their memory until released. The source is reserved regardless of its hidden acceptance bit. At a boundary the observed ready copy may be discarded; generation can be selected subject to the per-link and global reservations. The local option is a function of the observed state and phase, not the hidden acceptance. Before the report is due, only fresh generation outcomes are revealed and the pending timer decrements. Its source distribution receives one independent storage exposure; the conditional accepted posterior and known acceptance probability remain part of the observed model. At the due boundary the exact acceptance and independent generation outcomes arrive, after one more exposure. Failure releases the source. All selected operations reserve their pairs throughout the slot. Expiry remains deterministic and recurrence launch requires source age+1+D < lifetime. Swapping is allowed only with no pending instrument, and all other swap semantics are unchanged.

Each link may independently report or launch recurrence on two ready copies, subject to shared cap and the earlier serial/local/full mode restrictions. The new experiment uses full scheduling. Phase-dependent raw availability/success probabilities are selected at the beginning of a slot; phase advances at every nonterminal scheduling slot. All rates and durations are synthetic. The alternating calendar permits attempts only on link 0 with probability 1/2 at phase zero and only on link 1 with probability 3/4 at phase one. The other cases have static independent generation at 1/2 and 3/4. The raw distribution is (13,1,1,1)/16, storage channel identity, lifetime 3 or 4, depth limit two, at most two pairs per link and common fee vector [1,2,3,2,1,2]. The eight-qubit case uses a 3/4 fidelity floor; six-qubit cases use 18/25. There is no new physical noise or hardware timing measurement.

The parent 245-state,5681-action one-slot model is verified bidirectionally by exact state mapping (add phase zero and remaining=1 to pending records) and complete projected transition law/fee/resource equality. Its root and all-state labels, deadline endpoints and costs reproduce CBS-15. All six timer graphs have checked winning sets and exact lifted continuation certificates. For the two smaller new cases, also run independent sparse concrete continuation and eight-slot max-reach solvers and check all-state cost equality. All six undergo the two direct four-slot face comparisons. In the largest graph the four registered H=8,16 threshold queries are independently verified on the entire concrete graph with concrete policies; no separate direct exact threshold search was executed for that graph. The four other queries on the prior strict-full graph have both full concrete verification and direct search parity.

| Model | States | Classes | Optimal expected fee | Max delivery by 8 | Max by 16 |
|---|---:|---:|---:|---:|---:|
| Life 3, delay [1,1], cap 3 | 245 | 100 | 171.909 | 40.986% | 79.951% |
| Life 3, delay [2,1], cap 3 | 155 | 78 | 172.558 | 40.986% | 79.555% |
| Life 4, delay [1,1], cap 3 | 726 | 306 | 141.856 | 52.953% | 88.623% |
| Life 4, delay [2,1], cap 3 | 684 | 283 | 142.514 | 52.953% | 88.059% |
| Life 4, alternating, delay [2,1], cap 3 | 209 | 106 | 184.356 | 23.792% | 63.786% |
| Life 4, delay [2,1], cap 4, floor 3/4 | 2908 | 754 | 307.882 | 28.645% | 66.535% |

For lifetime three the two-slot delay prevents recurrence launch on that link, since even a fresh source would expire before report. Thus the graph never has a remaining timer of two, and a one-slot recurrence on the other link can still satisfy the floor. With lifetime four actual two-slot pending records occur and can contain an independently generated ready copy. The two-slot delay on one link raises the certified fee and weakly reduces the registered deadline maxima in the matched lifetime-three/four comparisons. No broader monotonicity theorem for arbitrary latency and control calendars is inferred from this sample.

The largest model has 96705 actions, 291548 outcome entries, 216 double-pending states, 336 simultaneous recurrence-launch action instances, 1464 launch-during-report instances, and 720 simultaneous due-report actions. Its maximum candidate swap fidelity is 13/16. The exact optimum is

    11391660324981003399759365322179107/37000143040137947052693259932675.

At H=16 the cost-optimal policy already meets the 50% deadline target. The 75% target is infeasible with exact maximum probability 3217445497271371222689525/4835703278458516698824704. This new 2908-state graph is solved through the stationary quotient of 754 classes and 17747 actions, with all original policy and lower certificate equations checked. The strict eight-qubit model differs in lifetime and report delays from the earlier CBS-15 strict model; its cost difference is not a matched delay-only estimate.

Independent timer audit re-enumerates pending-cell marginal laws using each held/discard selection, each elementary coin word and the due-vs-deferred report rule. A deferred source cannot reveal acceptance: each observed successor keeps its unchanged acceptance probability, decremented timer and independently aged conditional source. When both pending, check the entire observed joint distribution against the product of independent marginals. Delayed launches are separately checked to preserve hidden report state. All six models pass 25174 pending marginal checks (4550 deferred and 20624 due), 1008 double-pending joint-law checks, 81238 coin-word terms and 15606 delayed launch checks. This tests the declared stochastic instrument semantics and relies on the prior exact Bell amplitude/recurrence work. It is not a physical device validation.

## 5. Reproduction and limitations

Deterministic audit shards avoid a single large execution and preserve the complete all-state certificates and class/action lifting maps in the receipts. From this directory with Node 22:

    node audit.js algebra > /tmp/algebra.json
    diff -u algebra.json /tmp/algebra.json
    node audit.js parent cap3-serial cap3-full > /tmp/parent-small.json
    diff -u parent-small.json /tmp/parent-small.json
    node audit.js parent cap4-full cap4-skew-full > /tmp/parent-large.json
    diff -u parent-large.json /tmp/parent-large.json
    node audit.js parent cap4-strict-full > /tmp/parent-strict.json
    diff -u parent-strict.json /tmp/parent-strict.json
    node audit.js timer parent-timer life3-two-slot phase-two-slot > /tmp/timer-small.json
    diff -u timer-small.json /tmp/timer-small.json
    node audit.js timer life4-one-slot life4-two-slot > /tmp/timer-life4.json
    diff -u timer-life4.json /tmp/timer-life4.json
    node audit.js timer cap4-two-slot > /tmp/timer-cap4.json
    diff -u timer-cap4.json /tmp/timer-cap4.json

The aggregate audit command performs all comparisons in one run; a combined development execution exceeded its tool budget, so all seven shards were executed separately and frozen. The optional command node audit.js bench is a timing diagnostic only. No secret benchmark, training, GPU or quantum hardware used. Imports use pinned CBS-08/10/11/12/14/15 modules. DominanceTimers.lean contains nine local declarations for Walsh product/acceptance/numerator order, weighted terminal shifts, exact counterexamples and countdown arithmetic. The full stochastic bisimulation/dominance and instrument proofs remain manuscript-level with independent finite certificate checking; consult hosted Lean results for actual compilation.

CBS-17: use the verified stationary reduction before prefix reuse, then compare against the matched concrete prefix baseline with compiler and verification work included. Explore more general certified stochastic dominance via explicit transition couplings and identify which recurrences preserve a restricted Bell-coordinate order. Preserve the unrestricted recurrence counterexample. No general physical resource advantage or Diophantine conclusion is claimed.
