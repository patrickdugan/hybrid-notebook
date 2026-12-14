# CBS-10: finite-lifetime multiplexing and exact chance-constrained control

Parent CBS-09: d50e02959cccb33885c5b9b5a3e39394fb34a3c1 (draft PR #164). The parent CPU, Lean and repository workflows passed. CBS-10 is stacked on that pin. All quantum interface probabilities, memory lifetimes, tariffs and classical delays are synthetic. All experiments are CPU-only.

## 1. Model and information contract

Two independent heralded links meet at a relay, as in CBS-09. A link can be empty, ready with one successful Bell pair, or pending with a batch of k=1 or 2 independent elementary attempts. The two links share a cap of two or three allocated memory pairs in the registered experiments. Each pair occupies two memory qubits. Each phase specifies a per-channel success probability a/d and extra report delay D. A channel with a=0 is unavailable. At most one pending batch per link; a ready link cannot be attempted again unless it is discarded first. The controller can launch any admissible batch combination, wait, optionally discard ready pairs at the slot boundary, or perform a swap once both links are ready.

A launch uses one macro slot; its pair(s) have age zero at the following boundary. The report is received at age D. Until that boundary the controller knows the batch size, its launch phase and age, but none of its hidden outcomes. A pending batch reserves all k pairs until reporting or expiry. At report, at least one success is retained as one ready pair, and the other pairs are released. The independent ideal herald probability is exactly 1-(1-a/d)^k. Each transition independently enumerates its coin words to check this probability. Simultaneous reports on disjoint links combine by product probabilities. The expiry-before-report rule takes priority when age>=lifetime. In this case no usable pair remains and any subsequent report is ignored. Ready pairs also expire at that boundary. Expiry is a deterministic hard lifetime, not a noisy channel or a fidelity model.

Every admissible action takes one macro slot. The stored or attempted pairs after a voluntary discard and before the action's end determine memory-qubit-slot area. Discarded ready pairs are counted separately and release capacity immediately. Swap consumes two ready pairs, charges four memory-qubit-slots and one swap, and delivers the corrected ideal Bell state at the next boundary. The CBS-09 ideal instrument and swap amplitude checks are the physical semantics of these macros. No new hardware loss model, purification, optical network, or remote entanglement generation from LOCC is claimed. The area excludes local herald ancillas, correction/transport overhead inside macros, classical memory and processing. It counts allocated memory, not a general lower bound on coherent quantum memory.

Each action has resource vector [slots, memory-qubit-slots, elementary channel attempts, swap, discarded ready pairs]. The registered tariff is [1,2,3,2,1]. Each action fee is positive. Reachability enumerates controller observations, with the terminal assigned its own state. The independent winning-set checker verifies the deletion layers and final support reachability using the CBS-09 maximal almost-sure winning-set argument. For a winning root restrict the problem to this set and its safe actions. This preserves all finite-expected-cost policies.

Seven registered specifications:
* immediate-single: p=q=1/2, D=0, lifetime 3, capacity 2, one channel/link.
* immediate-multiplex: same probabilities, lifetime 3, capacity 3, up to two channels/link.
* delayed-multiplex: same, D=1 for both links.
* short-life: same delayed model, lifetime 2.
* phase-skew: phase zero (p=1/2,D=0; q=1/4,D=1), phase one (p=3/4,D=1; q=1/2,D=0), lifetime 3, capacity 3, two channels/link.
* phase-skew-no-discard: same, voluntary discard disabled.
* delay-expiry-impossible: D=2 on the first link with lifetime 2. Its successes expire before their reports; only the terminal is in the maximal winning set. This is a genuine infeasibility control under the declared age convention, not a numerical timeout.

The seven graphs have 173 states, 1108 actions, 1833 outcome edges and 655 independent coin-product checks in aggregate. All six nondegenerate graphs are entirely winning.

## 2. Expected continuation and chance constraint

For a deadline H and success threshold alpha, optimize the expected **total** fee until eventual delivery, subject to probability of delivery by H at least alpha. Require almost-sure eventual delivery. In particular, a policy that abandons unsuccessful runs at the deadline is inadmissible. The proper stationary optimal continuation V is found first by exact rational policy iteration. Its certificate has nonnegative lower L, upper U and expected duration W, terminal-zero, with

    L(s) <= c(s,a) + E_a L(next)    for every action,
    U(s) = c(s,pi(s)) + E_pi U(next),
    W(s) >= 1 + E_pi W(next).

The verifier requires L=U at every state, not merely at the root, because all reachable states at the deadline use this continuation. The full-state equality is independently checked, including a forged off-root lower-label control that would pass a root-only comparison. The drift inequality proves that the continuation is proper with finite expected duration. The finite positive-cost stopping argument from CBS-07--09 makes L a lower bound against every finite-expected-cost policy, including randomized/history-dependent ones.

Any admissible policy can be improved weakly by replacing its post-deadline continuation with V at the observed state. This replacement leaves the event of delivery by H unchanged. Thus the problem reduces exactly to a finite-horizon two-objective control problem with terminal continuation cost V. At zero remaining slots the attainable point is (1,0) at terminal and (0,V(s)) elsewhere. Terminal states remain (1,0). The probability coordinate p refers to delivery by the specified deadline, not eventual success (which is one for all certified policies).

Let K_h(s) be the convex hull of attainable pairs (p,c) for h remaining slots, with randomized policies allowed. Each action contributes the translated weighted Minkowski sum

    (0,c(s,a)) + sum_v P(v|s,a) K_(h-1)(v).

Take the convex hull of the union over actions. Conditional policies may retain history or independent private randomness; all observations use the graph's actual observed state. The finite-horizon recursion is exact: conditioning any policy on the first action and its outcome gives one such combination; conversely any such combination has a realizable policy tree. Arbitrary randomized decisions can be represented by mixtures of deterministic finite policy trees (with the common stationary continuation). Removing points dominated by higher success probability and no greater cost preserves every minimum with p>=alpha, including all nonnegative supporting directions used below.

Each efficient chain has strictly increasing probabilities and costs and strictly increasing secant slopes after removal of collinear interiors. Positive probability scaling preserves slopes. The lower efficient boundary of each weighted Minkowski sum is constructed by sorting its successor increments by slope, beginning at each cheapest vertex. The same result follows from minimizing c-lambda p: for each lambda>=0, the objective separates over successors, and each chain advances at its successive support slopes. Union, dominance pruning and lower convex hull give the action choice. All arithmetic uses normalized BigInt fractions; no floating-point comparisons determine a certificate.

Every retained root vertex carries a deterministic policy tree DAG with explicit action indices, time/state and child references. Its independent evaluator checks every branch and reconstructs p,c. The certificate supports a stochastic optimum using at most two of these trees, mixed once at the root with exact rational weight beta. This is mathematical external classical randomization, with no added cost in the model. An arbitrary policy may retain the root selection; it need not be a deterministic stationary controller.

## 3. Exact dual certificates and infeasibility

For lambda>=0, independently solve the scalar finite-horizon problem for c-lambda p by ordinary Bellman recursion. Denote the minimum at the root by d(lambda). Any policy with p>=alpha then obeys

    c >= d(lambda)+lambda alpha.

For each adjacent pair on the computed frontier, use its exact secant slope lambda. The scalar DP must agree with their common support value. The first endpoint uses lambda=0. Independently compute maximum deadline probability using lexicographic DP (maximize probability, minimize cost among its maximizers) and compare the last endpoint. If alpha exceeds that probability, no admissible policy meets the deadline; if alpha is at most the cheapest endpoint's probability, its value is optimal by the lambda-zero bound. Otherwise mix the two adjacent vertices bracketing alpha, choosing beta=(alpha-p0)/(p1-p0), and require exact equality between its achieved cost and the supporting-line lower bound. This supplies a global lower certificate even if the hull construction itself were wrong. The independent tree evaluator and scalar Bellman checks are separate from the geometric frontier generation.

Strict randomization fixture: a one-state retry attempt costs 1 and succeeds with probability 1/2, or a fast deterministic exit costs 3. The optimal continuation cost is 2. With a one-slot deadline and target 3/4, the attainable endpoints are (1/2,2) and (1,3); the half mixture gives expected total cost 5/2, strictly below the only feasible deterministic first action of cost 3. With two slots and target 7/8, the exact randomized optimum is 9/4. Exhaustive policy-tree enumeration matches the two-slot hull. A deliberately forged tree is rejected. The main campaign's mixtures are also exact, but no general strict separation from every deterministic policy at those particular thresholds is claimed without enumerating their nonconvex attainable sets.

## 4. Exact experiments

For the six winning models, compute every efficient frontier through horizon 8, and certify root frontiers for deadlines 3, 5 and 8. Query targets 1/2, 3/4, 9/10, 19/20 at each. This yields 18 root frontiers, 60 verified vertices, 72 target queries (36 feasible, 36 infeasible), and seven nontrivial root mixtures. There are 93,084 separate scalar/lexicographic action evaluations, 22,763 generated hull candidates, 2,408 stored internal frontier points and 2,588 policy-DAG nodes across the recorded root vertex witnesses. Counts are deterministic repeated checks, not independent statistical trials. The two-node risk fixture is additional.

| Model | Unconstrained expected total fee | Maximum probability by 8 slots |
|---|---:|---:|
| Immediate single | 248/5 | 15857/16384 |
| Immediate multiplex | 1114/23 | 2094627/2097152 |
| Delayed multiplex | 806/9 | 405/512 |
| Short lifetime | 317/3 | 387/512 |
| Phase skew with discard | 738/13 | 31845/32768 |
| Phase skew without discard | 5483/93 | 15327/16384 |

The immediate multiplex model combines an additional memory pair of capacity and up to two channels per link, so this is a joint capacity/multiplex comparison, not a capacity-matched isolation of one change. Its maximum eight-slot probability is about 99.88% versus 96.78% in the single-channel, two-pair model. A one-slot report delay drops that bound to 79.10% at otherwise matched multiplex settings. Reducing lifetime from three to two drops it further to 75.59%.

In the phase-skew pair, discard is the sole changed control. It lowers unconstrained expected fee (5483/93 to 738/13) and raises maximum eight-slot delivery probability from about 93.55% to 97.18%. The 95% eight-slot target is impossible without discard. With discard, its exact minimum expected total fee is 23891/416 (about 57.43), versus unconstrained 738/13 (about 56.77). The two adjacent deterministic policy vertices are mixed with weight 4/15 on the more reliable vertex, and supporting slope 800/13 proves the lower bound. All these costs include the optimal almost-sure continuation if the deadline is missed. The maximum-deadline probability is an independent optimization objective; it need not describe the unconstrained or chance-constrained cost-optimal policy.

## 5. Actual policy-iteration matrix streams

The six continuation solvers evaluate 16 stationary policy matrices, with largest graph 41 states (40 transient). Record the actual policy-improvement sequence from each graph. Compare three kernels on these identical matrices, matching the CBS-08 sparse rational zero/unit shortcuts. All reuse the inverse for cost-only changes. Cold reconstructs a changed matrix; warm applies each changed row by Sherman--Morrison; adaptive compares the conservative support bound of CBS-09 for the first row plus a dense worst-case bound for subsequent rows to the most recent observed cold inversion count. It may admit multirow updates, otherwise rebuilds. Strict policy improvement preserves properness at every intermediate subset of changed rows because the old value is a positive drift witness. The admission rule uses no counterfactual current cold cost; every admitted batch's metered work is bounded by its estimate. The code compares exact inverse, cost and occupation values across arms and verifies every all-state Bellman certificate. Final matrices are identical.

| Kernel | Nontrivial rational arithmetic calls |
|---|---:|
| Cold | 11584 |
| Always warm | 20298 |
| Adaptive | 10575 |

Adaptive saves about 8.71% of these calls versus cold, with 2618 additional separately counted support reads. Always warm loses in this actual small-to-medium policy workload, consistent with CBS-08 and unlike the larger fixed mixing streams of CBS-09. Endpoint inverse numerator/denominator bit lengths are recorded at every evaluated policy; the largest observed denominator is 17 bits and numerator 14 bits. These are reduced rational entries of evaluated inverse matrices, not a bound on temporary arithmetic or general bit complexity.

benchmark.js replays the frozen actual policy trajectories using the same three kernels. Before timing, it checks every inverse and exact registered operation count. Two warmup runs per arm and five rotating-order batches of twelve complete replays report median process CPU time and wall time per replay. Timing is diagnostic, not an admission input or reproducibility gate; exact receipts exclude timings. This kernel comparison includes construction of policy rows and admission bookkeeping but excludes graph generation, Bellman policy selection, full independent inverse audits, RHS evaluations and hull work. Check the hosted timing log for actual measurements; a single runner cannot establish machine-independent runtime gains.

## 6. Reproduction, formal scope, remaining questions

With Node 22, from this directory:

    node risk.js > /tmp/cbs10-receipt.json
    diff -u receipt.json /tmp/cbs10-receipt.json
    node benchmark.js

The source uses the pinned CBS-08 rational kernel and the previous ideal heralded macro contract. The receipt includes full continuation certificates, recorded policy matrices, every root frontier vertex's policy DAG, exact primal/dual mixtures, independent max-success checks, control fixtures and matrix arithmetic counters.

Risk.lean formalizes six local declarations: supporting-line lower inequality, mixture attainment after clearing denominators, weighted lower preservation, infeasible deadline inequality, expiry/report ordering, and the strict randomization fixture. The complete convex-hull induction, probability semantics, stopping proof and physical model remain manuscript-level with executable certificates; check the hosted Lean reports.

CBS-11: move beyond two link batches to multiple individually retained pairs and explicit stochastic coherence/fidelity degradation, incorporate delayed swap correction reports and risk of failed delivery, and consider distribution-aware abstraction of the chance-constrained frontier. A particularly useful mathematical gate is a lower support certificate that avoids complete hull generation when only one or a few reliability thresholds matter. This work trains no model and makes no general physical quantum advantage or new Diophantine claim.
