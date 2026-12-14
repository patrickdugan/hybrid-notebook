# CBS-08: cyclic stochastic refinement and exact inverse-cache audit

Parent CBS-07: 488bf5cf7ff88fd7a231a480da3303ba51677810, draft PR #160. Parent CPU, Lean and repository regression passed. CBS-08 is stacked on that branch. CPU only. The finite positive-cost stochastic shortest-path contract is explicit; these are exact abstract control models, not a physical noise simulation.

## 1. Cyclic CEGAR theorem

A graph has a single terminal t, finitely many states and finitely many actions per nonterminal. Action fees are at least one; transitions have rational probabilities. The controller observes the state. Assume every state admits a path to the terminal in the union of positive-probability action supports. This is equivalent to existence of a deterministic stationary policy proper from every state: start with the terminal, repeatedly add a state with an action having a positive-probability successor in the added set, and select that action. Every chosen-policy state has a support path to the terminal, so the finite chain is transient off the terminal and has finite expected stopping time. The reverse implication is immediate. This constructive seed requires no optimal value oracle.

Partition the nonterminal states, with the terminal in its own class. The quotient offers every action of every representative, with its entire probability distribution pushed forward onto classes. Identical distributions retain the least fee. This preserves proper seed existence by mapping concrete support paths into the quotient. Solve the quotient by exact policy iteration, as in CBS-07. Lift its value to a nonnegative label L. Every concrete Bellman lower inequality holds:

    L(s) <= c(s,a) + E_a L(next).

Positive costs and finite-state boundedness imply L bounds every finite-expected-cost concrete policy, by the stopped-prefix argument of CBS-07. More generally define Q(s)=min_a[c(s,a)+E_a L(next)]. Each class C satisfies

    L(C) = min_{s in C} Q(s).

Refinement of the partition cannot reduce the lifted value: the previous label remains a lower certificate on the refined quotient.

Two branches of the constructive counterexample procedure:

* Form the union of all minimizing concrete action supports. If all states reach the terminal in that union, select a proper deterministic greedy policy by the support construction. This tie-breaking uses no exact concrete value. Evaluate its true cost U, duration W and expected occupation d. The exact cyclic residual identity is

      U(s0)-L(s0) = sum_s d(s) [Q(s)-L(s)].

  Zero gap yields a sharp root certificate. Otherwise some class has positive occupancy-weighted residual; choose the largest such contribution and split the class by exact Q(s).

* If greedy support fails, let B be the nonempty set of states lacking a path to the terminal under any greedy action. It is closed under all greedy supports. Take u minimizing L on B. Every greedy successor has label at least L(u); the fee is at least one. Hence Q(u)>=L(u)+1. This is a strict local residual despite the absence of finite greedy occupancy. Since another representative of its class attains the class minimum, splitting that class by Q is strict. The same argument works for the bad set of a fixed improperly tie-broken greedy policy.

Every nonzero-gap or trap round increases the number of nonterminal classes. At singleton resolution L(s)=Q(s) everywhere, and every greedy policy has positive drift W=L (fee >=1); hence all are proper and attain the value. Starting from k nonterminal classes and N nonterminal concrete states requires at most N-k splits. The theorem is for finite full-information SSPs with an all-state proper seed and strictly positive costs. It does not require acyclic state graphs or dyadic probabilities. It is not an algorithm for deciding general infinite-state reachability or general model-theoretic proof search.

Executable limits: at most 32 states, 1000 actions per state and denominators <=1024 for the internal quotient solver; the independently reused CBS-07 concrete checker limits the registered input graphs to at most eight states and five actions per state. The round budget returns UNKNOWN if exhausted. A missing all-state proper seed returns NO_ALL_STATE_PROPER_SEED; this is not a claim that no root-specific policy can succeed.

## 2. Exact inverse updates and safe migration

For a proper stationary policy, write A=I-P on the nonterminal states, F=A^{-1}. Then U=F c, W=F 1 and d^T=e_s0^T F. This uses the same inverse for cost, duration and occupation, without separate linear solves. The code checks their equations and positivity exactly.

Replacing one transition row i gives A'=A+e_i v^T, with v=P_old(i,:)-P_new(i,:). The exact inverse is

    F' = F - F[:,i] (v^T F) / (1 + v^T F[:,i]).

Multiplying A' by this expression and using AF=I proves the identity when the denominator is nonzero. If the row distribution is unchanged, merely replace the cost entry. The row update checks the denominator before mutating the cache. There is no approximate conditioning or floating-point tolerance.

A policy change can be unsafe even when both old and final policies are proper: changing a single row in the wrong order can temporarily close a nonterminal cycle. The implementation uses two safe cases:

1. Strict policy improvement: every switched action satisfies c+E U_old < U_old. Every subset of the simultaneously improved rows still satisfies the old duration drift inequality, so intermediate policies are proper.
2. Arbitrary migration to a known proper target policy: order the replacements by the target support construction, starting from the terminal. Each replaced state has a target support path through already replaced states. An unchanged old state's original path either reaches terminal without meeting a replaced state, or hits a replaced state and can continue along its new path. Thus every intermediate chain stays proper. This handles changed greedy policies between CEGAR rounds even when their actions are not monotone policy improvements.

When a quotient class splits, keep one original ID and append clones for the other children. Initially each clone copies the old parent's selected probability row pointing solely into the existing state graph. If that row is p^T, the expanded inverse is

    [[F, 0], [p^T F, 1]].

The block matrix identity follows by multiplication with [[A,0],[-p^T,1]]. The temporary clone policy is a matrix construction, not a claim that its copied action is admissible in every new child class. Immediately migrate its rows to an actual proper policy of the refined quotient using the support order above, and then perform exact policy iteration. The terminal index is outside the inverse and the nonterminal class IDs remain stable.

Every evaluated seed and improved policy batch is independently checked against a fresh exact Gauss-Jordan inverse. Thus the benchmark compares both cache maintenance and cold inverse construction on identical evaluated policy matrices; it does not count audit work as part of cache maintenance. All intermediate migrated chains additionally pass the support properness check.

## 3. Evidence and negative cache result

Reproduce the 96 CBS-07 seeded graphs and evaluate 96 newly generated graphs on 3--8 states with nonuniform denominators drawn from 2,3,5,7,8,11,13. The fresh generator supplies a positive-support forward backbone to the terminal (with additional random edges and fees), but refinement derives its own proper seeds. Each of the 192 CEGAR results passes the independent CBS-07 verifier; its exact concrete optimizer is called only after constructive termination to compare root values. Dense and zero/unit-shortcut arithmetic modes return identical certificates and traces.

| Cohort | Graphs | Concrete states | Final classes | Refinement rounds | Trap rounds |
|---|---:|---:|---:|---:|---:|
| Parent | 96 | 322 | 260 | 136 | 4 |
| Fresh | 96 | 523 | 487 | 206 | 23 |
| All | 192 | 845 | 747 | 342 | 27 |

66/192 graphs terminate at strictly fewer classes than concrete states. Support-aware greedy tie selection avoids three improper first-choice policies in the fresh campaign. There is no claim of uniformly high compression; many of these small cyclic tasks require most of their state distinctions.

The inverse counters count exact rational add/subtract, multiply and divide calls used in building/updating inverses. They exclude RHS evaluation, properness checks, graph construction, matrix reads, allocation, integer bit lengths, gcd cost and audit work. Dense arithmetic counts trivial zero/unit operations. The sparse mode uses the same zero/unit shortcuts on both cache and cold kernels, counts only remaining rational operations, and retains the same mathematical result.

| Matrix workload | Dense cache | Dense cold | Sparse cache | Sparse cold |
|---|---:|---:|---:|---:|
| Quotient seeds and iterations | 98586 | 56355 | 23707 | 12548 |
| Concrete greedy-policy evaluations | 34637 | 41406 | 9113 | 9027 |
| Total | 133223 | 97761 | 32820 | 21575 |

**Negative result:** the warm inverse strategy increases quotient inverse arithmetic by 74.9% in the dense comparison and 88.9% in the matched sparse comparison. The concrete-policy cache saves 16.3% in dense arithmetic but costs about 1.0% more with matched shortcuts. Even though the quotient uses only 192 initial inversions, plus 948 row updates and 363 clone extensions instead of frequent full reconstruction, the updates can be denser than rebuilding a small sparse inverse. A raw inverse-count metric would conceal this failure. The current evidence supports fresh sparse reconstruction as the small-graph arithmetic baseline. No wall-clock or asymptotic speedup is claimed. A larger regime with fewer changed rows per policy and a sparse support-aware update selector deserves a separate registered comparison.

## 4. Explicit negative controls

* Forced greedy trap: a state can wait at fee one forever or pay four to move to a second state with fee-one exit. The initial quotient merges the two nonterminal states at value one. Its greedy policy waits forever at the first state. The closed-set residual identifies that class; one split gives root five, with a proper policy and exact certificate. This demonstrates why finite greedy occupancy alone cannot drive cyclic refinement.
* Greedy tie: the first action at state zero is a fee-one self-loop, tied under coarse L=1 with a fee-two terminal exit. The initial root is state one, with fee-one exit. Support-aware tie selection certifies root one with two total classes; naive first-action tie selection requires an unnecessary split into three. This is an all-state properness effect, not a root-value change.
* Unsupported graph: one nonterminal state exits, another has only a self-loop. Root may succeed, but no all-state proper seed exists. The implementation returns its explicitly limited status.
* Nonuniform slow retry: phase zero advances with probability 1/1024 each fee-one step; phase one succeeds with probability 6/7 or returns to zero. Exact expected root cost is 7175/6. The coarse lower 7/6 must be refined. There is no finite worst-case duration.
* Unsafe matrix migration: old policy (exit from state zero, move from state one to zero) and target (move from zero to one, exit from one) are both proper. Replacing row zero first yields the singular two-state cycle, with rank-update denominator zero. The rejected update leaves the inverse unchanged. Replacing row one before zero is proper at each step and yields exact values (2,1,0). The clone block inverse is separately checked.

## 5. Verification and private evaluation protocol

From this directory, Node 22:

    node cegar.js audit > /tmp/cbs08-receipt.json
    diff -u receipt.json /tmp/cbs08-receipt.json

The receipt retains the exact rational certificates, refinement traces and both cache meters for all 192 registered graphs, plus controls. rational.js contains the exact matrix kernel. The code imports the CBS-07 verifier/optimizer at the pinned sibling commit. No external solver, GPU or hardware needed.

For a genuinely unexposed evaluation of a future split selector, have an independent evaluator choose a fresh nonzero 32-bit seed, keep it private until the selector and its training corpus are frozen, record a cryptographic commitment to seed and experiment configuration, then run

    node cegar.js fresh PRIVATE_SEED 96 > private-eval.json

The fresh command currently runs this baseline and its independent concrete oracle. It provides a generator and reference checker, not a trained policy interface or a completed secret evaluation. Do not publish the private seed, instances or receipts until scoring is frozen. The registered fresh cohort in this PR uses a public deterministic seed; no hidden-evaluation or quantum circuit/topology transfer claim is made.

CyclicRefine.lean contains local weighted-minimum and trap residual lemmas, rank-one scalar cancellation after clearing a denominator, support-path preservation under a single row replacement, and the singular-row arithmetic control. The full cyclic CEGAR theorem, matrix/block proof and finite stopping arguments remain manuscript-level; compilation status and axiom reports are recorded by hosted CI.

CBS-09: investigate phase-aware stochastic retry graphs derived from explicit heralded quantum interfaces, separate expected success/cost from worst-case stopping, add a root-reachable properness contract, and compare sparse cold rebuild against a registered adaptive cache rule at larger matrix sizes. Retain the negative cache result. No neural adapter training or hardware measurement occurred.
