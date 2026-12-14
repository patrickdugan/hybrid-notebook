# CBS-07: incremental stochastic refinement and proper cyclic policies

Parent CBS-06: df7565c1c308525782509a4da2abf8787500f35a, draft PR #158. Parent dedicated CPU/Lean and repository regression passed. CBS-07 is stacked on that branch. All computation here is CPU-only. Three separate components: incremental exact CEGAR, a small learned split-ranking pilot, and exact rational cyclic stochastic shortest paths.

## 1. Reverse-dependency refinement

The CBS-06 finite acyclic expected-cost control model uses uniform successor multisets of size 1, 2 or 4, at most two remaining fair bits, and integer costs scaled by four. Its partition is homogeneous in terminal status, longest remaining action path length, and remaining report count. Every edge goes to strictly smaller path-length rank.

For each class C, concrete state s, and lifted label L, keep

    Q(s) = min_a [c(s,a) + E_a L(child)],
    L(C) = min_{s in C} Q(s).

Keep a concrete minimizing action at every state; equal scores choose the original action index. The class formula is exactly the quotient Bellman equation: minimum over the union of representative actions commutes with minimum over representatives, and each action's outcome multiplicities are preserved. Deduplicating identical successor multisets with their cheapest price cannot change this minimum.

Construct reverse concrete dependencies once: pred(v) contains all states having an action with v among its possible successors. Initialize Q and L by increasing path-length rank. A split of C into groups with equal current Q(s) needs no new action evaluation at C, because all its action successors lie at lower rank and are unchanged. Assign each child group's common Q value as its initial L. A concrete state whose lifted label increases enqueues its reverse predecessors for recomputation. Process dirty states in increasing rank; after all dirty states at a rank are updated, recompute each affected class minimum once. Propagate increases only, with each state at most once per rank in a split.

**Exactness proof.** Before a split, the cache satisfies both equations above. Classes at smaller ranks remain unchanged. At the split rank, action values are unchanged and the new minima are correct by construction. Induct over larger ranks. A state's action scores can change only if one of its concrete successors changed lifted label. The reverse lists enqueue every such state. After lower ranks have been processed, re-evaluation gives its exact new Q; non-dirty states keep valid Q. Recomputing affected class minima gives the exact new L, and unchanged classes already have the required minima. This proves equality with full quotient rebuilding. Nonnegative probabilities make action scores monotone under increases of child labels; splitting an old class cannot decrease its minimum. Hence all updates are monotone.

Occupancy under the greedy policy is computed by a sparse forward pass visiting only reached states in descending rank. Track both expected fees and occupancy-weighted residuals. The CBS-06 identity certifies

    U(s0) = L(s0) + sum_s occupancy(s) [Q(s)-L(s)].

The algorithm uses the same maximum occupancy-weighted residual split and deterministic first-member tie break as CBS-06. The original class numbering can change under splits; tie-breaking by the smallest concrete state index reproduces the ordering after canonical renumbering. No optimal concrete value oracle is needed during refinement. The final lower vector and full concrete policy are passed to the independent CBS-05 certificate verifier.

Across all 44 previous tasks (32 CBS-05 curriculum specifications plus 12 CBS-06 generated circuit/calendar controls), every per-round lower bound, upper bound, gap, class count and selected split statistics matches CBS-06. Every final concrete lower vector and policy matches exactly.

| Tasks | Full repeated concrete score evaluations | Incremental evaluations | Ratio |
|---|---:|---:|---:|
| 32 parent | 874873 | 259798 | 3.37x |
| 12 fresh | 954949 | 322007 | 2.97x |
| All 44 | 1829822 | 581805 | 3.15x |

The 68.2% reduction concerns action-score evaluations used to maintain concrete Q. CBS-06 also rebuilds its abstract graph each round, which is not included in its reported local-score count. CBS-07 separately records 390965 reverse-edge visits, 66474 class-member reads and 20134 visited-policy states across the 849 rounds. It also initializes reverse lists, scans candidate classes and extracts their features; those costs are not represented by the score count. No wall-clock speedup, total-work reduction, memory advantage or optimal incremental algorithm claim follows. Both methods discover identical certificates (3614 total final classes).

## 2. Learned split-ranking pilot

Train a nine-feature linear ranker (eight varying features and an intercept) on the 16 parent training specifications only. Features: log occupancy-weighted residual, log class reach mass, log class cardinality, log number of distinct Q values, log reverse fan-in, log action count, log largest local residual, and normalized path-length rank. These are computed without exact optimal values.

A frozen one-step teacher tries each candidate split at training contexts along the occupancy policy. It recomputes the quotient and the greedy-policy upper value, labeling the candidate that minimizes the next root gap. This is a short-horizon training target, not a globally optimal split sequence. Non-tied best-versus-worse pairs train a deterministic pairwise logistic ranker with fixed regularization, learning rate and 300 gradient steps. Feature scales are learned from training pairs only. No validation-driven model selection or hidden test data is used.

Training: 183 multi-candidate contexts (178 nontrivial), 860 one-step candidate trials, 626 pair labels, 483025 teacher score evaluations, 82.91% training pair accuracy. Nine weights are saved in ranker_receipt.json. The teacher is never invoked for evaluation.

Four split rules share the exact incremental engine and certificate checker. FIRST chooses the first offending class; OCC chooses largest occupancy residual; RATIO chooses residual/(1+reverse fan-in); LEARNED scores the fixed feature vector. All 176 arm/task combinations return verified sharp certificates (44 tasks x 4 rules). No learned lower value or unverified approximate policy enters the certificate.

| Evaluation split | OCC scores | FIRST scores | RATIO scores | LEARNED scores |
|---|---:|---:|---:|---:|
| Train (16) | 44162 | 48571 | 42101 | 43376 |
| Dev (8) | 61787 | 72792 | 61108 | 60978 |
| Test (8) | 153849 | 168106 | 143358 | 139792 |
| Fresh generated circuits (12) | 322007 | 387797 | 291461 | 306258 |
| Nontrain total (28) | 537643 | 628695 | 495927 | 507028 |

The learned rule reduces nontrain score evaluations by 5.69% versus OCC, but uses 2.24% more than the simple RATIO heuristic. RATIO is the stronger aggregate score-count baseline; learned is better on the eight parent test tasks, and uses fewer final classes than RATIO in the test and fresh splits. This is a mixed/negative learning result for the primary aggregate comparison, with training costs excluded from evaluation counts. It does not establish a benefit of training over heuristics. The curriculum is deterministic and public, including the fresh GHZ structures inherited from CBS-06. There is no independently hidden circuit family or secret holdout, no GPU or neural adapter training, and no runtime benchmark. Treat the ranker as a small learned proposal baseline.

## 3. Exact weighted cyclic stochastic shortest paths

The second extension is a finite control graph with terminal t, positive integer action costs c>=1, and rational finite outcome weights summing to one. Duplicate destination entries are legal. The executable accepts at most eight states and a supplied stationary policy proper from all states. It uses normalized BigInt rationals and exact Gaussian elimination, including denominators produced by cycles which need not be dyadic. No general cyclic CEGAR termination claim is made.

A lower certificate L is nonnegative, terminal-zero and obeys every action inequality

    L(s) <= c(s,a) + sum_v P(v|s,a) L(v).

This bounds the expected total cost of every policy, including randomized/history-dependent ones under the stated full-information model. For any finite-expected-cost policy, c>=1 implies finite expected time to the terminal. Expand the inequality to a stopped finite horizon n. The residual expected L on unfinished paths tends to zero because L is bounded on the finite graph and the survival probability tends to zero. Monotone convergence gives the lower bound. Policies with infinite cost cannot improve it.

For an upper witness, give a deterministic stationary policy pi, nonnegative cost label U and nonnegative duration label W, terminal-zero, with

    U(s) = c(s,pi(s)) + E_pi U(next),
    W(s) >= 1 + E_pi W(next).

The duration inequality telescopes in expectation on stopped prefixes. The sum of survival probabilities through n steps is at most W(s). Thus E tau<=W(s), termination is almost sure, and the residual U at horizon n tends to zero. The cost equations prove actual expected cost U. Equality L(s0)=U(s0) certifies the root optimum. The checker also independently tests support-graph properness: every state has a positive-probability path to the terminal under pi. In a finite stationary chain this condition excludes all nonterminal closed recurrent classes, and gives a geometric bound on survival over fixed-length blocks. Both checks are exact.

Policy improvement begins at a supplied proper policy. Solve (I-P_pi)U=c and (I-P_pi)W=1 on nonterminal states. For each state switch only on a strict Bellman advantage. The old U is a drift witness for the simultaneously improved policy because c>=1 and c+E U<=U. The new policy is therefore proper, its value is no greater at every state, and strictly smaller at a state with strict improvement (the first-step improvement is preserved by the smaller continuation values). Finite deterministic stationary policies and strict improvement imply termination. At a stationary result all lower inequalities hold, providing a certificate against arbitrary policies as above. The algorithm does not handle a general instance with no all-state proper initial policy.

The cyclic residual identity uses expected visit counts d, obtained by solving (I-P_pi^T)d=e_s0. For any lower label L,

    U_pi(s0)-L(s0) = sum_s d(s) [c(s,pi(s))+E_pi L(next)-L(s)].

Multiply the per-state gap equations by d(s) and sum; the flow equation cancels continuation terms. Finite expected visits follow from properness. The executable independently verifies the flow equations, nonnegativity, exact residual and total steps.

A weighted quotient groups equal lower labels with terminal status retained. Each action's successor class probabilities are sums of its original rational weights; keep cheapest action only for identical full distributions. Every lifted lower inequality survives. The upper witness remains the concrete policy. This is certificate compression, not a claim that an arbitrary cyclic quotient can always provide a proper concrete policy.

## 4. Cyclic evidence

Two-phase retry fixture: phase 0 attempt costs 2 and succeeds with probability 1/4; phase 1 attempt costs 1 and succeeds with probability 3/4; failure advances to the other phase. Waiting one slot costs 1 and changes phase. The optimal policy waits in phase 0 and attempts in phase 1. Exact values, including expected stopping times, are (8/3,5/3,0). The original both-attempt policy costs 44/13 from phase 0. The wait/attempt policy has expected visits 4/3 to each nonterminal phase; arbitrarily many failed retries have positive probability, hence it gives no finite worst-case deadline. This is an idealized stochastic retry model, not a measured physical gate probability.

The first eight truncated horizon lower iterations starting from zero yield root 85/32 at iteration eight, still below 8/3; dyadic one-step probabilities can require non-dyadic exact values. The all-wait improper policy, a forged zero-duration certificate and a forged lower bound are rejected.

Nonuniform merge fixture: a fee-one action has probabilities 1/4 and 1/2 to two continuation states of cost 8, and 1/4 to terminal. Merging the equal cost states preserves total probability 3/4 and expected value 7. Deduplicating and assigning uniform mass would give 5. Both values are verified by exact rational arithmetic.

Across 96 seeded graphs (2--5 states, direct exit plus two random actions per nonterminal), the exact policy iteration result matches the componentwise minima over all 2412 enumerated deterministic policies, including 639 improper policies rejected by the support test. 178 policy-iteration rounds, 1332 improvement-action evaluations and 577 weighted quotient action checks are recorded. The separate lower/upper certificates prove optimality beyond that finite policy enumeration. The random generator uses dyadic probabilities; the solver accepts rational probabilities with arbitrary positive integer common denominators up to 1024. Exact rational outputs often have other denominators. See cyclic_receipt.json.

## 5. Reproduction and remaining gates

From this directory with Node 22:

    node incremental.js > /tmp/cbs07-incremental.json
    diff -u incremental_receipt.json /tmp/cbs07-incremental.json
    node ranker.js > /tmp/cbs07-ranker.json
    diff -u ranker_receipt.json /tmp/cbs07-ranker.json
    node cyclic.js > /tmp/cbs07-cyclic.json
    diff -u cyclic_receipt.json /tmp/cbs07-cyclic.json

The first two import the pinned CBS-05 and CBS-06 sibling modules and CBS-06 receipt. All experiments are CPU-only. Incremental.lean formalizes weighted-support invariance for cached action scores, finite drift and residual prefix telescoping, and the two scaled arithmetic controls. The full reverse-dependency induction, stochastic limiting argument and policy iteration theorem remain manuscript-level, with executable checks. Check hosted Lean logs before treating these six declarations as compiled.

CBS-08: construct cyclic probability-aware CEGAR with explicit properness certificates on each concrete policy, investigate incremental linear-system updates, and develop a genuinely independent hidden circuit/topology test before spending compute on a transformer split-policy adapter. Preserve the RATIO baseline and the negative learning comparison. No general circuit optimum, physical quantum speedup, unbounded-domain completeness, or Diophantine result is claimed.
