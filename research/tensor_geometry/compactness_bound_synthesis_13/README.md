# CBS-13: cross-horizon reuse, certified approximate quotients and recursive purification

Parent CBS-12: 918e1729f2d5a2fae0c175c8df72015991191bea, draft PR #183. Parent CPU, Lean and repository regression passed. CBS-13 is stacked on that pin. CPU-only, finite fully observed controller states, synthetic prices, ideal macro operations and explicitly specified Bell-diagonal noise.

## 1. Reuse across horizons

CBS-12 compiles exact distribution signatures backwards from the deadline. The classes at layer h are functions only of the verified continuation V, the original action costs and the pushed-forward probability distributions onto layer h-1. They do not depend on the maximum requested horizon or on the supporting price. Consequently compiling through H_max gives the exact same prefix as compiling each smaller horizon separately. Induction on h proves this statement with deterministic class ordering.

The supporting-price DP likewise has identical prefix tables at a fixed exact rational lambda. Cache its minimum scalar values D and the minimum/maximum reliability among its minimizers, together with the concrete lifting choices. Extend only the missing layers for a later longer horizon; a shorter request uses the existing prefix. Keys are normalized exact rational prices. Each request reconstructs the two lifted concrete policies and checks their attained support value and probabilities. The independent threshold verifier still checks the complete concrete lower certificate and actual mixture. Maximum-probability DP remains concrete and is not reused across horizons in this implementation.

The cache belongs to a single graph and continuation. The audit checks identity of the graph, root and V before combining its horizons. Reusing across different fees, probabilities, observation semantics, or continuation is not licensed. This is a finite exact certificate engine, not an approximate transfer claim.

The 204 previous targets are grouped into 17 graph families with 49 horizon requests. The audit compares every requested supporting price's value and both reliability extremes to the frozen CBS-12 receipt, along with each threshold result. Exact results and independent verification pass in all cases.

| Work category | Separate horizons | Reused horizons |
|---|---:|---:|
| Original actions scanned for compilation | 193168 | 92692 |
| Original distribution terms scanned | 473948 | 226736 |
| Support/max-probability action evaluations | 215290 | 164758 |

The direct concrete support/max-probability baseline is 336488. Relative to separate exact quotient compilation, reuse eliminates about 52.0% of compiler action scans and 23.5% of support/max action visits. Relative to the concrete baseline the reused support/max action count is down about 51.0%, before compilation and verification. 110 distinct per-graph prices are evaluated and 189 existing price-table layers are reused. The full verifier still performs 773248 concrete action checks. Counts are heterogeneous work measurements, not units of equal runtime. See the hosted benchmark for measured time; no timing is a correctness or admission gate.

## 2. Approximate probability signatures and a safe downward repair

The rounded quotient coarsens signatures by mapping each probability distribution onto a fixed grid of denominator k (largest-remainder apportionment, deterministic ties). The total mass remains exactly one, but individual weights can change. At the h=0 boundary, nonnegative continuation costs are rounded down in bins of width b; the terminal remains separate. For each state group identical rounded distributions and keep the smallest fee, retaining an original action index. Group states with the same resulting action signatures. The construction is independent of supporting price, and all original exact projected distributions are retained by class for certificate repair, with only same-distribution higher-fee actions removed.

A raw approximate minimum D is not a lower bound. A probability perturbation can move mass to an expensive child, and approximate equivalence can either overestimate or underestimate the concrete optimum. The two-state successor controls show raw values 1 versus exact 2, and raw 9 versus exact 8. The latter is explicitly repaired to 8. These controls forbid treating a raw rounded Bellman value as an admissible heuristic.

For an interior class C and original projected action a of any member, define its raw residual

    r(C,a) = D(C) - cost(a) - E_exact[a] D(previous).

The maximum positive residual delta(C)=max(0,max_a r(C,a)) can be computed exactly over the retained exact projected distributions. The rounded signature of every original action has an available surrogate action at no greater fee. Therefore

    delta(C) <= max_a TV(P_a, rounded(P_a)) * span(D_previous),

where TV is half the L1 distance and span=max-min. Proof: D(C) is at most the surrogate action score, and equal total mass lets us center D by its minimum before separating positive and negative signed probability differences. The positive difference mass is TV, hence the upper bound. This remains true for signed scalar objectives c-lambda*p. The executable checks this inequality for every interior class evaluated.

For a safe lower repair, set L=D at rounded boundary classes and at terminal. At the next layer choose

    L(C) = min(D(C), min_original_projected_actions [cost(a)+E_exact[a] L(previous)]).

This is the greatest class-constant lower label bounded by the raw proposal D and satisfying all projected action inequalities given the selected boundary. Induction proves that property: each earlier layer's maximal labels dominate any other repair's labels, and nonnegative transition weights preserve order. Substituting the exact (no smaller) concrete boundary values in the lifted label maintains every inequality. This full lifted lower certificate is checked independently on the original graph.

In residual notation the correction E=D-L satisfies

    E(C) = max(0, max_a [r(C,a)+E_exact[a] E(previous)]).

A simpler safe error envelope propagates delta(C)+max_previous E_global. Induction gives E<=E_global, so localized repair can only strengthen that uniform lower bound. The exact local recurrence avoids paying the worst child error for probability mass that cannot reach it. This is a finite analogue of error transport through an arithmetic contraction. It scans exact projected action signatures as well as approximate ones; no computational acceleration follows from the bound alone.

At every supporting price the surrogate policy choices lift to actual original actions. Evaluate both policies on the unrounded concrete graph with its exact optimal continuation. The smaller actual scalar value is a feasible upper bound; it need not be the true minimizer or expose a true optimal face. The repaired lower and concrete upper enclose the exact scalar support. Raw approximate policies are never fed into the exact secant search as exact supporting points.

For a threshold alpha, fixed prices 0,4,16,64,256 generate support bounds and policy candidates. The verified optimal continuation supplies an additional exact lambda=0 lower bound and a cheap feasible policy candidate. A concrete maximum-reach DP supplies an independently certified infeasibility proof or an additional feasible policy. For feasible targets, choose the greatest dual bound L_lambda+lambda*alpha and the cheapest feasible mixture of at most two concrete candidate policies. The returned interval [lower,upper] contains the true optimum. The verifier checks the lower array against every original action, evaluates the concrete policy DAGs, checks the probability and mixture weight, and checks both claimed bounds. Equal bounds give CERTIFIED; a positive gap gives BOUNDED. A forged lower label is rejected. No unverified approximation is treated as a theorem.

## 3. Approximation results

Six selected graph/horizon cases, two resolutions (k=4,b=4 and k=16,b=1), five fixed prices each. Cases were named during development and are not a hidden benchmark. The independent concrete support and threshold solvers are consulted after constructing the approximate bounds and policies. All 60 support intervals and 46 feasible threshold intervals enclose the exact values. The six remaining threshold requests have exact infeasibility certificates.

| Result | Count |
|---|---:|
| Approximate configurations | 12 |
| Scalar support intervals | 60 |
| Raw surrogate overestimates | 28 |
| Local repair strictly stronger than uniform envelope | 30 |
| Exact feasible threshold optima certified | 30 |
| Positive-width threshold intervals | 16 |
| Infeasible thresholds certified | 6 |

Approximate classes total 2573, versus 2672 exact structural classes over the matched configurations. The incremental benefit of this rounding is small, and the repair still evaluates exact projected action distributions. The coarse stress-model intervals can be very loose. The fine stress grid still misses high supporting prices, so grid refinement alone need not improve a threshold interval monotonically. There are 165685 surrogate, 168085 repair and 340420 independent scalar lower-verification action visits, excluding threshold mixture checks, compilation and the exact comparison oracle. These counts do not establish speedup.

Example: phase-skew, eight-slot target 19/20. Coarse bounds [146043/2560,1108973/19200]; fine bounds [587897/10240,9177575/159744]. The exact optimum is 23891/416. The fine interval width is 31909/798720 (about 0.03995 tariff units). The fixed prices and concrete candidate mixture produce this certificate without accessing the true optimum during the interval search. The immediate-multiplex five-slot 95% target has fine width 1517/117760. The keep-two-quality four-slot 90% fine upper equals the independently known exact cost, but its lower is weaker, so it remains BOUNDED.

## 4. Recursive purification of different-age copies

Use the CBS-12 Bell-label XOR distribution and independently checked ideal bilateral-CNOT recurrence instruments. A controller retains at most two pairs per link, at most three allocated pairs total (six memory qubits). Each pair records its age, recursion depth and conditional Bell-diagonal distribution as four normalized exact rational numbers. The controller never observes individual Bell error labels. Independent inputs on disjoint prepared pairs and independent channels ensure conditional product distributions at each action. For a selected pair and target copy, the accepted posterior is computed using the actual two distributions, rather than assuming equal ages or identical inputs.

A recurrence action consumes the target copy and occupies all current pairs for its one slot. The surviving source uses its own previous age plus one; the output distribution is the conditional recurrence posterior followed by the storage channel. The depth is one plus the maximum input depth, bounded by two. Both source orientations are considered when age or state differs. Generation remains immediate-herald, independent, p=1/2 and q=3/4, up to two attempts per link; all raw pairs share the declared Bell distribution. Voluntary discards and all memory fees follow CBS-12.

For a purification report delay of one, the launch yields a single pending controller state, without exposing acceptance. The measured target is released at the end of launch. During the forced report slot the unknown-success source occupies its pair and undergoes another channel exposure, and the other link's held pairs age. Then the report splits into exact acceptance and failure branches. No new operations are allowed in this pending state. Its stored success probability and posterior conditional on acceptance are deterministic functions of previously observed distributions, not the hidden success bit. We allow recurrence only when the selected source can survive through its report (age+1+D < lifetime). Thus the grammar excludes attempts that necessarily expire before report, and also excludes overlapping recurrence and generation. The separate swap report contract remains the one of CBS-12.

An explicit independent enumeration of three input Bell labels, intermediate error labels, two parity checks and final error labels verifies 24 recursive-posterior cases with unequal input ages, both recurrence bases and delay 0 or 1. It checks the probability of the first and both acceptances and each unnormalized output mass. There are 1536 accepted input/intermediate label terms; the largest reduced posterior integer length is 44 bits. Transition denominators in the new graph are BigInt counts; the rational matrix row adapter sums them exactly. The 473-state noisy recursion structure exercises probability denominators up to 31 bits. This is a structure and proper-seed control, with no solved optimum.

### Matched quality separation

First reproduce CBS-12 strict one-round noisy model: 36 states, maximum fidelity 56201/81920 and optimal fee 2038/15. The new state encoding reproduces these and the eight/twelve-slot deadline maxima exactly.

For the depth extension use raw Bell distribution (13,1,1,1)/16 and **ideal storage** (identity channel), three allocated pair slots, at most two retained per link and common tariff [1,2,3,2,1,2]. Fix a target fidelity of 18/25=0.72. Lifetime three in the four main depth/delay comparisons.

| Grammar | Lifetime | Recurrence report delay | States | Max reachable swap fidelity | Optimal expected fee |
|---|---:|---:|---:|---:|---:|
| Equal-age one-round | 3 | 0 | 113 | 7/10 | Infeasible |
| Unequal-age one-round | 3 | 0 | 113 | 7/10 | Infeasible |
| Depth-two recursion | 3 | 0 | 193 | 259/352 | 1486817/9009 |
| Depth-two allowed, report delay | 3 | 1 | 85 | 7/10 | Infeasible |
| Depth-two allowed, longer life | 4 | 1 | 302 | 259/352 | 48265727/257103 |

All infeasibility claims are for the full reachable finite graph and have checked maximal almost-sure winning sets. The successful cases have verified all-state Bellman lower, upper and proper duration certificates. The life-three recursive controller achieves a fidelity above the strict floor using recursion (24 depth-two action instances); allowing different-age sources alone is insufficient in this ideal-storage grammar. The one-slot report prevents any depth-two recurrence from being reached at lifetime three. Increasing lifetime to four restores reachable depth-two actions and feasibility even with that report delay. The longer-life comparison changes lifetime, so its fee is not a matched estimate of the incremental delay cost. The no-delay lifetime-four graph exceeded the explicit 600-state development budget; no optimum or infeasibility claim is made for it.

The recursive life-three case has exact maximum qualified delivery probabilities 1869021/4194304 at eight slots and 92867805261/137438953472 at twelve. The longer-life delayed case has respective maxima 76923/262144 and 8626712787/17179869184. Both meet a 50% twelve-slot target at the unconstrained optimum; neither meets 75% by twelve. These probabilities count delivery of a conditional density matrix meeting the fidelity floor. They do not expose hidden Bell labels or equate conditional fidelity with a heralded perfect-state flag. The exact cross-horizon quotient agrees with concrete threshold search for all 18 new targets (including the parent-parity case).

A further structure-only test with the nontrivial Pauli storage channel (253,1,1,1)/256 and floor 7/10 reaches 473 states, 72 depth-two action instances, and maximum fidelity 7298028019/10222403584. The winning-set and stationary support properness checks pass. An exact expected-cost optimum and deadline probabilities were deliberately omitted for this larger case. Nothing here establishes a device-level purification advantage, an optimum over arbitrary circuits or an optimal physical scheduling grammar.

## 5. Reproduction and verification

From this directory with Node 22:

    node audit.js > /tmp/cbs13-receipt.json
    diff -u receipt.json /tmp/cbs13-receipt.json
    node audit.js bench

The audit imports pinned CBS-08 arithmetic, CBS-10/11/12 graph, continuation, threshold and verification machinery. The receipt retains exact cross-horizon values, query traces, approximate interval evidence and example full bounded certificates, recursive-posterior checks and winning/continuation evidence. The timing command measures three named groups of prebuilt graphs and certified continuation, with three rotating-order samples after a warmup. It includes compilation, queries, lifted policies and local verification, and compares direct concrete search, separate-horizon exact quotient and reused exact quotient. Timing is not part of the deterministic receipt. Report measured values from the hosted log only.

ReuseRepair.lean contains eight local declarations for residual repair, maximal cap, probability-mass/span algebra, conditional scaling and depth/lifetime arithmetic controls. The full finite DP and stochastic/physical semantics remain manuscript-level and computationally checked. Consult hosted Lean status for actual compilation and axiom reports. No GPU, quantum hardware, secret evaluation or learned model was used.

CBS-14 should test a budgeted adaptive price/grid controller driven by certified interval width, with exact fallback and cost-aware cache admission. The physical direction is to remove forced global blocking during classical reports by using explicit independent pending instruments, then compare equal-lifetime/communication contracts. Preserve the approximate work and graph-budget limitations before claiming general acceleration or physical resource advantage.
