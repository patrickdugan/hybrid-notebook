# CBS-06: constructive stochastic refinement and circuit-structure search

Parent CBS-05: e8a467ef5290c387b1679503f42176e05672ab7d, draft PR #157. Both CPU and Lean CI and the parent repository regression passed. CBS-06 is a stacked continuation. CPU only. The four-site nearest-neighbor gate, allocation, classical-report and scheduling contracts are those of CBS-05.

## 1. Greatest safe downward repair

For a finite acyclic control graph with nonnegative integer scaled costs c, uniform finite outcome lists O(s,a) (multiplicity retained), and nonnegative integer proposed caps C(s), seek the largest integer Bellman lower label L below C:

    L(s)=0 at terminal states,
    L(s)<=C(s),
    |O| (L(s)-c(s,a)) <= sum_{v in O} L(v) for every action.

There is a unique componentwise greatest such label, given by reverse topological evaluation:

    L(s) = min(C(s), min_a [c(s,a)+floor(sum_{v in O} L(v)/|O|)]).

Proof: the recursion satisfies the constraints. For every other feasible label M<=C, induction in reverse topological order gives M(v)<=L(v) on all children. Every Bellman constraint for M then bounds M(s) by the corresponding expression using L(v); taking the minimum with C(s) gives M(s)<=L(s). This proof uses the explicit integer lattice, not an assumption that clipping commutes with expectation. The same construction works with rational probabilities by replacing the average by the weighted sum before flooring.

In the CBS-05 clipping counterexample (scale four), C=(20,20,0), fee 4 at the root, and child cost 32 or 0 equiprobably. The unique maximal downward repair is (14,20,0), corresponding to root lower bound 3.5 instead of the true expected optimum 5. Exhaustive enumeration of all 205 feasible cap-bounded integer vectors confirms maximality. Restoring the sharp root needs a larger bound in the costly child; mere downward repair cannot do it.

## 2. Constructive probability-aware abstraction refinement

The concrete expected-cost problem is finite and acyclic with terminal leaves; every action has 1, 2 or 4 equiprobable outcome entries. There are at most two unrevealed fair bits. Let r(s) be the number of remaining reports. A transition with m outcomes reduces r by log2(m) on all children; deterministic edges leave r unchanged. Costs are scaled by 4, so values at r(s)=r are divisible by 2^(2-r).

Initial partition groups states by (terminal flag, longest remaining action-path length, r). The path-length rank strictly decreases on every concrete edge. Thus the quotient is acyclic even when representatives have different available actions. This rank uses concrete topology, but does not use the exact optimal value function.

For each class and each action of any representative, retain the entire multiset of successor classes. Identical multisets can keep the smallest action price. The controller of the quotient may choose among all representative actions. This relaxation is a lower bound: a quotient Bellman value lifted to concrete states satisfies every concrete lower inequality. Acyclic evaluation on the quotient is exact, including multiplicities and dyadic values. The rank and remaining-report class constraints preserve divisibility.

Let L be the lifted lower label. Compute locally in the concrete graph

    Q(s) = min_a [c(s,a)+E_a L(child)]
    pi(s) = an action attaining Q(s)
    delta(s)=Q(s)-L(s)>=0.

Evaluate the concrete policy pi in reverse topological order, obtaining U(s). For the initial state s0,

    U(s0)-L(s0) = E_pi [sum along the path delta(s)]
                = sum_s occupancy_pi(s) delta(s).

Proof: at each nonterminal state the gap U(s)-L(s) equals delta(s)+E_pi[U(child)-L(child)]. Terminal gap is zero. Expand the recurrence through the finite DAG. Occupancy is the probability of visiting a state (at most once), computed by a forward pass. All arithmetic in the implementation is exact at the chosen dyadic scale.

The identity yields an actionable counterexample to sharpness. If U(s0)>L(s0), some reachable state has positive local residual. For its class C, the quotient Bellman equation says L(C)=min_{s in C}Q(s). There is a representative with Q(s)=L(C) and another with Q(s)>L(C). Splitting C by Q(s) creates at least two nonempty classes. A refined partition can only strengthen the lower bound: the old quotient label remains a concrete and refined-quotient subsolution, and reverse topological induction bounds it by the new quotient value. With finitely many concrete states, each strict split increases the class count, and the singleton partition is exact. Consequently the refinement search terminates with a root-sharp lower/upper certificate after at most N-k splits (N concrete states, k initial classes), if no external round limit interrupts it. The implementation has a finite round cap and reports UNKNOWN if exhausted.

This proof does not require the optimal concrete value oracle. The algorithm still scans concrete actions and evaluates a greedy concrete policy every round. It is a certificate discovery baseline, not an algorithmic speedup claim. The exact parent solver is called only after the certificate has passed its verifier. It is used for independent root agreement and a separate clipping experiment.

Two split policies: FIRST chooses the first class with positive occupancy-weighted residual; OCCUPANCY chooses the class maximizing the sum of occupancy times residual. The latter is a heuristic for the best immediate repair, not a globally minimum-refinement theorem. On the 32 public CBS-05 schedule specifications (all re-evaluated with expected cost), both solve 32/32. Aggregate concrete states 6380; OCCUPANCY uses 2084 final classes and FIRST 1712. OCCUPANCY requires 570 rounds versus 688 (17.15% fewer), with 874873 versus 1109860 concrete inequality checks (21.17% fewer). It uses fewer rounds on 19, ties on 6, and uses more on 7 tasks. The smaller FIRST certificate count is a real countervailing result; neither method dominates. The exact cap-clipping control on these 32 instances has no violations, so the separate stochastic counterexample remains essential.

The synthetic 4-state refinement control has initial quotient lower 3, concrete greedy upper 6, a positive occupancy-weighted residual of 3 and reaches equality after one split. Twelve additional public deterministic transfer tasks use newly generated circuit structures, new 3--5 phase calendars, new tariff/delay combinations and a separate seed. All twelve OCCUPANCY certificates pass the parent verifier and match the concrete solver. They are structural transfer controls, not a secret benchmark or a learned policy.

## 3. Circuit search beyond the four fixed DAGs

CBS-05 compared one unitary template, two hybrids, and one entanglement-swap template. Here generate a broader explicit family:

* Start H at any of the four sites; grow a GHZ state by adjoining adjacent unentangled sites using a CNOT from the currently correlated set. Exhaust all eight rooted expansion orders.
* Eliminate the two relays in either order. Clear a relay unitarily by CNOT from an adjacent still-correlated site, or apply H and measure it in Z. For a measurement choose the endpoint receiving the conditional Z correction (0 or 3), and reset the measured relay by conditional X. Keep physical dependencies and report gating.
* Allocate and release as in CBS-05. Compile each candidate to a task DAG and audit every topological order modulo exact prefix-ray merging using the parent's amplitude oracle.

This yields 192 distinct generated task lists, plus the four legacy comparators (some physical circuits can coincide or differ only by commuting task order). No semantic uniqueness of circuits is claimed. The exact oracle verifies all 196 templates, 23842 prefix rays, 51384 quantum transition checks and 489 terminal branches in aggregate. All outcomes deliver the exact endpoint Bell ray with both relays released. The report probabilities remain independent fair bits for the generated protocols. No new gate semantics are inferred from the search.

Optimize every candidate in four calendars (static parallel D=0, alternating outer-first D=2, staggered 3-phase D=3, static serial D=0), with base tariff [slots=1,live_slots=1,CNOT=0,local=1,measurement=0]. Each candidate has a fixed CNOT count of 3,4 or 5 on every branch. The exhaustive finite search includes 129626 concrete schedule states and 775084 actions across the 784 candidate/calendar games (repeated states/actions across related candidates). The CBS-05 solver independently checks Bellman inequalities and attaining actions. For each CNOT count retain the minimum expected and robust base and the legacy baseline.

| Calendar | 5-CX robust | 4-CX robust | 3-CX robust | 5-CX expected | 4-CX expected | 3-CX expected |
|---|---:|---:|---:|---:|---:|---:|
| Static parallel | 26 | 37 | 42 | 26 | 34 | 38.25 |
| Outer-first D=2 | 31 | 46 | 55 | 31 | 43 | 51.25 |
| Staggered D=3 | 35 | 51 | 60 | 35 | 48 | 55.5 |
| Static serial | 43 | 57 | 71 | 43 | 52.5 | 62 |

These intercepts give exact lower envelopes over this generated family for all real nonnegative uniform CNOT prices. The 4-CX line is above the two other lines' minimum in all parallel settings. In the serial setting it ties at exactly one crossover price and has no open optimal interval. Thus the narrow serial hybrid interval in CBS-05 vanishes when circuit structure is expanded. This conclusion is conditional on the family and tariff. Other gates, arbitrary adaptive circuit structure, communication, noise and arbitrary hardware scheduling are outside the search.

For static parallel, the new five-CNOT witness starts H1 then grows with CX1>2, CX1>0, CX2>3. Clear relay 1 using CX0>1 and relay 2 using CX3>2. The disjoint outer clears can execute together. Its base is 26 versus the legacy 34 (-23.53%). The exact robust frontier is min(26+5 lambda,42+3 lambda), crossing at 8; the expected frontier min(26+5 lambda,38.25+3 lambda), crossing at 6.125. For staggered D=3, robust min(35+5 lambda,60+3 lambda), crossing at 12.5, and expected min(35+5 lambda,55.5+3 lambda), crossing at 10.25. The four-CX robust base improves 66->51 in that calendar. The receipt retains all candidate results and winning task lists.

## 4. Verification and limits

From this directory, with Node 22:

    node gym.js > /tmp/cbs06-receipt.json
    diff -u receipt.json /tmp/cbs06-receipt.json

The module imports the pinned CBS-05 scheduler. Exact dyadic arithmetic is checked throughout. The proof of finite refinement termination is manuscript-level. Repair.lean separately formalizes the maximal integer repair at a fair binary action, local gap identities for deterministic/binary/four-way actions, and a strict split condition. It does not formalize the full DAG induction, the quotient algorithm, the quantum amplitude oracle or the circuit-family exhaustiveness claim. See actual hosted CI for compilation and axiom reports.

No hardware or GPU use. No trained adapter. No general four-qubit circuit optimum or runtime advantage claimed. All schedules and tariff models are synthetic. The probability-aware search uses explicit concrete state and action access.

CBS-07 should reduce the concrete scanning cost using incremental class repairs with reverse dependencies, and train a small policy on split proposals against FIRST/OCCUPANCY with a disjoint circuit family and hidden test generation. An additional useful mathematical gate is weighted stochastic quotients for nonuniform dyadic outcomes and a phase-aware expected-cost certificate for cyclic proper policies.
