# CBS-11: threshold-directed certificates and individually retained noisy Bell pairs

Parent CBS-10: 3355d32ea5ab441b52b71a554efacce798504bad (draft PR #166). Parent CPU, Lean and repository regression passed. CBS-11 is stacked on the parent. All rates, tariffs and macro-slot durations are synthetic. All experiments are CPU-only.

## 1. Objective and exact scalar support oracle

Retain the finite full-information stochastic control contract of CBS-10. Restrict to the maximal almost-sure winning set; every action cost is positive. Verify a stationary proper continuation with matching all-state lower and upper expected costs V. The root optimization requires eventual delivery almost surely and minimizes expected total cost subject to delivery by H with probability at least alpha. Post-deadline continuation is V. Replacing any other continuation by V cannot change the deadline event and can only lower total cost.

Write a finite pre-deadline policy's attainable pair as (p,c), using the common V at its leaves. Randomization is allowed at the root without a separate cost. The exact optimal value is the lower efficient convex boundary at p>=alpha, as proved in CBS-10. This stage avoids constructing that boundary.

For nonnegative rational price lambda, let D_h(s) be the exact minimum of c-lambda*p with h slots remaining. Boundary D_0(s)=V(s) off terminal and D_h(terminal)=-lambda. The scalar Bellman recurrence is

    D_h(s) = min_a [cost(s,a) + E_a D_(h-1)(next)].

Alongside D, compute the least and greatest success probabilities of policies attaining D. For any minimizing action, the least (greatest) success probability is the expectation of the children's least (greatest) success probabilities. Choose the appropriate extremum across all minimizing actions. Induction on h proves the two extremal policies expose the entire optimal face's probability interval. Finite-horizon scalar minimization always admits deterministic state/time policies. Even when a supporting line contains several deterministic policies or randomized policies, the extremal ones suffice.

At lambda=0 take the greatest-reliability cost minimizer a. If p_a>=alpha, this policy is optimal. Otherwise compute b by lexicographic DP: maximize deadline probability then minimize total cost among its maximizers. If p_b<alpha, its upper probability label proves infeasibility.

## 2. Secant search and termination

Maintain efficient supported endpoints a,b with p_a<alpha<=p_b. Query

    lambda=(c_b-c_a)/(p_b-p_a).

Both endpoints have common scalar score z=c_a-lambda*p_a=c_b-lambda*p_b, so D<=z. If alpha lies between the oracle's two exposed-face endpoint probabilities, mix these policies with beta=(alpha-p_lo)/(p_hi-p_lo), or take the common point if the face is a singleton. The expected cost equals D+lambda*alpha. Every feasible policy costs at least this amount, because its scalar score is at least D and lambda>=0. This provides exact primal and dual certificates.

If the exposed face misses alpha, a strict improvement inside the bracket is available. Proof: if D=z then both old endpoints are optimal at the queried price, so the exposed interval includes alpha. Otherwise D<z. A finite supporting price lambda_a of a is at most the secant price, from the supporting inequality applied to b. For any point x with p_x<=p_a, support at lambda_a implies c_x-lambda*p_x >= c_a-lambda*p_a. Therefore a strictly improving support point has p_x>p_a. Similarly, a supporting price of b is at least the secant price, excluding p_x>=p_b. If b is the lexicographic max-probability endpoint, the same exclusion follows from maximal p and minimal cost among its maximizers, without a finite right supporting price hypothesis. Thus if the entire new exposed face is left of alpha, replace a by its right endpoint; if right of alpha, replace b by its left endpoint. The probability bracket strictly shrinks. Each endpoint is a deterministic finite policy point. Finitely many such points exist, so the search terminates. There is no logarithmic iteration bound or generic polynomial-time complexity claim. A configured search budget can stop with UNKNOWN, without any false infeasibility claim.

This is a constructive threshold certificate search in a finite stochastic model. It requires neither a complete hull nor a scan over candidate real prices. The argument also explains why a scalar oracle with an arbitrary tie-breaking policy alone is insufficient to immediately certify a face-crossing target.

## 3. Independently checkable certificates

The verifier takes the explicit known graph, horizon, target and previously verified all-state continuation V. For feasibility, it checks a scalar lower-label array at every state/time, including terminal and zero-horizon boundaries. Each label must satisfy the inequality against every possible action. It independently evaluates two supplied policy DAGs, checks the root mixture weight in [0,1], verifies success probability at least alpha and requires exact cost equality with the dual lower bound. For infeasibility it instead checks an upper probability label against every action and a concrete attaining maximum-probability policy, with attained probability strictly below alpha. No reliance on the correctness of the search trace or complete hull is required. The full continuation certificate must also be verified; root-only continuation equality is insufficient. The provided CLI emits the continuation and winning-set certificate together with the threshold witness.

Controls include the CBS-10 strict randomization example (cost 5/2 at probability 3/4), a three-policy collinear support face, zero deadline, explicit search-budget abstention, and rejected forged scalar labels, mixture weights and continuation labels. Rational arithmetic is exact. Models and graph sizes are bounded as implemented; this is a trusted-model verifier, not a hardened parser for adversarially large input.

## 4. Registered threshold search results

Re-run the 72 targets of CBS-10 on its 18 root frontiers. Verify each independently and compare exact costs or maximum-probability infeasibility values to the frozen complete-hull results. All agree, including all seven nontrivial mixtures. Repeat each target from an empty oracle cache and compare to reuse of scalar price queries across the four targets at each graph/deadline.

Four stress games use a single transient state, actions indexed by i=1..n with success i/64 and fee 1+i^2, retry on failure, n=8,16,24. They are synthetic abstract controls, not quantum circuits. Their stationary continuation is verified, and exact full-hull comparisons cover horizons 1,4,8 and six reliability targets each. The largest case (24 actions, H=8) has 185 root frontier vertices; the threshold queries require only 37 shared scalar/max-probability passes. All 24 stress targets agree with the complete-hull oracle.

| Cohort | Targets | Cached search action evaluations | Fresh search action evaluations | Complete-hull support/deadline action evaluations |
|---|---:|---:|---:|---:|
| CBS-10 | 72 | 53070 | 119602 | 93084 |
| Stress | 24 | 8592 | 12992 | 40352 |
| New quality graphs | 60 | 194740 | 567872 | Not run at all horizons |

CBS-10 cached search uses 43.0% fewer scalar action evaluations than the frozen full-hull support checks, and avoids the hull construction. Uncached repeated queries use more scalar evaluations than the old support checks. For stress the cached reduction is 78.7%. The comparison counts scalar/min-max passes' action visits only, not equal-cost arithmetic: the support oracle also tracks two probability extremes, uses exact rationals, and constructs witnesses. Independent threshold-verification action evaluations add 66560, 1728 and 480288 respectively. The full-hull baseline separately incurred its hull construction and witness verification. Therefore these figures do not establish net runtime, end-to-end verification or arithmetic savings. A worst-case query can visit many support faces; no guaranteed advantage over complete-hull generation follows.

Across the 37 registered graph/deadline combinations and 156 targets, 106 are feasible, 50 infeasible, 23 have nontrivial root mixtures. Every shared and uncached query agrees and passes the independent certificate checker. Search uses 155 shared scalar/maximum passes versus 335 without sharing, and at most ten secant iterations on any target. Counts exclude the small control fixtures. The new quality cases below compare their H=4 results to independently constructed complete hulls. At H=8,12 only threshold search, local primal/dual verification and independent maximum-probability DP are used; no complete hull is computed.

## 5. Physical extension: individually retained Bell pairs

The quality model deliberately changes the CBS-10 interface. Each of two links has immediate heralds, at most two elementary attempts per macro slot, and either one or two individually retained successful pairs. In the latter case each retained pair has its own age and can be selected for a later swap; one link can launch additional attempts while holding a successful pair, subject to its two-pair limit and the shared three-pair cap. Age is an observed state coordinate, generation/selection is independent of unobserved phase noise, and the controller may discard any subset of ready pairs at a slot boundary. Duplicate ages are exchangeable. Attempt outcomes are independent, with exact binomial weights enumerated over elementary coin words. Newly successful pairs enter age zero; retained pairs age by one per macro slot and expire at the hard lifetime. In the one-retained model surplus successes from one launch are automatically released without a discard fee, as in CBS-10. In the two-retained model all successes are stored, and voluntary discards have a fee. This is an explicit difference in semantics; monotone improvement in the expanded retention model is not asserted.

An elementary Bell pair begins perfect. For each storage exposure, one half of the pair incurs an independent unobserved Pauli Z error with probability e. The Bell phase fidelity after age a is (1+(1-2e)^a)/2. An ideal entanglement swap, with standard measurement-bit corrections, combines the two input phase errors by XOR. Each of the D additional correction-report slots contributes one independent endpoint phase exposure at the same rate. The corrected output's conditional fidelity with the target Bell ray is

    F(a,b,D) = [1+(1-2e)^(a+b+D)]/2.

This is fidelity of the conditional density matrix, not observed success of a measurement of the target state. Swap outcomes are equiprobable and independent of the input phase errors; all corrections are applied at delivery. The model does not allow operations during the report delay. The swap slot is ideal/noiseless; the report-delay slots charge two endpoint memory qubits per slot. The original hard lifetime applies to pre-swap link memories, not the endpoint output during this report. A swap is allowed only when its final conditional fidelity meets the specified floor. All remaining pairs are discarded when swap starts. Thus the deadline event is arrival of a fidelity-qualified output, not probability of being in a hidden perfect Bell state. Pending correction states contain only remaining report time; no hidden phase bits are exposed to the policy. Ancillas, gate-level durations, transmission losses, non-Pauli noise, purification and classical memory are excluded.

An independent real integer-amplitude check verifies all 32 combinations of input phase errors, two swap report bits and final delay-error parity. For each input error pair all four measurement outcomes have equal probability, and the corrected endpoint ray is exactly the XOR phase label. Independently enumerate error words for ages 0..3, delays 0..3 and error rates 0,1/8,1/4: 192 exact parity probability checks establish the formula on those finite cases. In general the parity mass difference multiplies by 1-2e at each independent exposure, proving the analytic formula.

Registered specifications all use p=1/2,q=3/4, lifetime 3, capacity 3, at most two attempts per link, positive tariff [1,2,3,2,1], and voluntary discard. Quality cases use e=1/8 and one extra report slot; a stricter case uses floor 7/8. The final infeasible control has two report slots and floor 7/8: even at age zero the fidelity is 25/32, so no swap can meet the floor. Root pruning certifies that only the terminal is winning.

| Model | States | Unconstrained expected total fee |
|---|---:|---:|
| One retained, ideal | 17 | 622/15 |
| Two retained, ideal | 65 | 872/21 |
| One retained, fidelity >=3/4, D=1 | 18 | 143/3 |
| Two retained, fidelity >=3/4, D=1 | 66 | 1147/24 |
| Two retained, fidelity >=7/8, D=1 | 66 | 506/9 |
| Two retained, fidelity >=7/8, D=2 | 65 | Infeasible |

Retaining additional pairs is slightly more expensive here under the explicit storage/discard contract. It does not raise the tested deadline maxima at otherwise matched settings. The larger state space does not provide a useful resource improvement in this small experiment. The fidelity/report change is bundled; comparisons between the ideal and quality cases do not isolate one factor.

At H=4 with floor 3/4, maximum reliability is 117/128=91.40625%, for either retention model; 95% is infeasible. For two retained pairs the 90% target has optimal expected total fee 1512827/30720 (about 49.25), using root mixture weight 4/5 and supporting price 5657/288; the full witness is retained in receipt.json. The unconstrained fee is 1147/24 (about 47.79). For the stricter 7/8 floor, maximum four-slot reliability is 207/256=80.859375%; the 90% target is infeasible. At eight slots its maximum is 16659567/16777216 (about 99.30%). These reliability probabilities count qualified delivery by the horizon; all certified policies continue until qualified eventual delivery. No physical repeater performance or device fidelity measurement follows.

## 6. Reproduce, formal scope and continuation

From this directory with Node 22:

    node audit.js > /tmp/cbs11-receipt.json
    diff -u receipt.json /tmp/cbs11-receipt.json
    node audit.js query keep-two-quality 4 9/10 > /tmp/cbs11-query.json

The audit imports the pinned sibling CBS-08 rational kernel and CBS-10 model, verifier, hull and continuation solver. Its stored receipt includes all summaries, price traces, controls, stationary continuation witnesses and one full quality-constrained threshold certificate; the CLI regenerates complete individual witnesses without constructing a hull. Public seeded/synthetic cases only, no learned policy, hidden evaluation, GPU or hardware. The full termination theorem, stochastic model, amplitude and certificate induction remain manuscript-level and computationally checked. Threshold.lean checks local support exclusion, mixture identity, target lower bound and phase parity arithmetic; consult the hosted compilation receipt for the exact Lean status.

CBS-12: use a single threshold's support query to guide distribution-aware abstraction of the time-augmented Bellman graph, with independent feasible-policy and lower certificates. Extend phase-only independent noise to a Bell-diagonal multi-Pauli channel and compare purification policies under matched allocated memory capacity and retention/discard rules. Register actual CPU and bit-complexity measurements before claiming computational advantage. No unbounded-state, general quantum advantage, or Diophantine theorem is claimed.
