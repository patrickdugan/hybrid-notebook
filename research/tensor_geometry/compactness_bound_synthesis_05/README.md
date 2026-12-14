# CBS-05: parallel four-qubit relays with delayed classical reports

Parent CBS-04: 0799389d13a05d9fad22cf23bf5816bd2d1bd469, draft PR #154. CPU, Lean and repository regression passed at that pin. CBS-05 is a stacked continuation. All computation is CPU-only. Synthetic tariffs and a deliberately restricted protocol family.

## 1. Exact four-qubit protocol family

Four labeled sites on the line 0--1--2--3, with endpoint Bell delivery and the two relay registers released. All begin parked in |0>, with allocation enabling a site. The target is the exact ray (|0000>+|1001>)/sqrt(2), in little-endian indexing: support indices 0 and 9; only sites 0 and 3 remain allocated.

Four templates are compiled into task DAGs. Each physical task has its qubit support, and consecutive tasks touching the same site are ordered. Additional dependencies connect conditional Pauli corrections to their measurement. Allocations/releases are tasks with their own slots; a released or parked site must be in |0>.

* Unitary: H0; CX0>1, CX1>2, CX2>3, CX1>2, CX0>1. No measurements; five CNOTs.
* Hybrid-left: H0; CX0>1, CX1>2, CX2>3, CX1>2; H1 and Z measurement on relay 1. Conditional Z0 and X1; four CNOTs and one measurement.
* Hybrid-right: same initial GHZ preparation, clear relay 1 with CX2>1, then H2 and Z measurement on relay 2; conditional Z0 and X2.
* Swap: H0 and H2, CX0>1 and CX2>3, then CX1>2, H1 and Z measurements on relays 1,2. Conditional Z0 from report 1 and X3 from report 2; conditional X on each measured relay for reset. Three CNOTs and two measurements.

The amplitude oracle exhausts all topological execution orders modulo merging equal (done mask, actual outcome bits) prefixes. At every merge it compares normalized integer amplitudes and live mask; for every measurement outcome it checks exact probability 1/2 by squared integer norms. Every terminal branch has the desired ray and only endpoints live. Incomparable tasks have disjoint support, so executing a batch is a commuting product of its tasks. This establishes that every compiled controller schedule and every outcome branch implements the specified target, independent of order. The prefix-ray audit covers 386 distinct prefixes and 856 checked transitions, with 1+2+2+4 terminal branches.

This is a complete schedule optimizer over the four task DAGs. It does not enumerate all four-qubit Clifford states, synthesize arbitrary new circuits, or prove global optimality among all protocols. Conditional tasks can be omitted only after their report equals zero and all dependencies are met; otherwise they must execute.

## 2. Scheduling and information contract

A slot can execute one task or any nonempty subset of ready tasks with pairwise disjoint qubit support (parallel variant). Release/allocate consume a slot even if other disjoint tasks occur simultaneously. The live-area charge is the number of sites allocated at either end of the slot. There is no free reset. The two calendar contracts are static links/all measurement phases, and alternating outer links 01,23 at phase 0 / middle link 12 at phase 1, with measurement allowed only at phase 1. Local gates, allocation/release and idle are allowed every phase.

A measurement performed during slot t first reports its value at the start of slot t+D+1. For D=0, the value is available the next slot. Unreported bits are absent from the controller state: it stores the completed tasks, phase, known outcome bits, and countdowns for pending reports. Each due report branches fairly; simultaneous two-report revelation has four equiprobable outcomes. These probabilities follow from the quantum prefix-ray oracle, including both measurement orders and interleaved permitted disjoint operations. No hidden-outcome selection is allowed for the robust or expected objectives. Feedforward corrections consume their own physical task slots. Classical report delay is synthetic; local control computation and noise are not modeled.

Without a pending report, a full period of consecutive idle slots returns the identical controller state. Remove such a period to reduce strictly positive slot cost and improve any maximum-duration constraint. Thus fold at most period-1 idle slots into the next nonempty batch. With a report pending, retain individual slots, including WAIT, so information arrives exactly when due. Each compressed macro-action strictly increases a lexicographic rank of completed tasks and report progress. The resulting finite graph is acyclic. The explicit micro-slot graph separately retains ordinary idle self-loops/phase cycles. Its independent horizon DP is a check of the wait-folding argument.

## 3. Robust, expected and favorable objectives

Action charge is the dot product of [slots, live_slots, CNOT, local, measurement] and a nonnegative tariff with positive slot price. Base tariff in the main campaign is [1,1,0,1,0]. Conditional correction gates count as local operations; every branch still executes the template's fixed number of CNOTs. For a finite policy tree with cost c at its root action, the remaining branch values combine by max (robust), arithmetic mean (expected), or min (favorable). Each template's policies terminate on every branch. The favorable comparator scores only the cheapest branch; it cannot guarantee that branch occurs. At most two independent fair bits occur, so all expected values are exact integers after scaling costs by four.

Reverse-topological Bellman recursion gives optimal values and a policy. All lower inequalities and chosen-action equalities are independently checked. A separate policy evaluator traverses every outcome leaf and verifies the objective, resource vector, branch probability and duration. The explicit micro-slot finite-horizon DP is run to the largest duration of the corresponding macro-optimal policy and must attain the same cost. The independent micro-slot probability curve must match the macro deadline curve. The proofs of upper and lower bounds also cover arbitrarily long allowed schedules via the idle-period removal argument.

Deadline objective: maximize probability of completed Bell delivery by H slots, including all correction and release tasks. DP on (remaining slots, controller state) takes an exact average over all reports and a maximum over actions. Unfinished leaves at the deadline fail; no claim of forced success by that deadline. The minimum H with probability one must equal the robust optimum of the slot-only tariff.

Main campaign: 7 settings x 4 templates (28 games), robust/expected/favorable objectives, 47,106 Bellman action checks, 572,872 explicit micro-slot cost/deadline comparisons of actions, and 28 matching deadline curves. The counts are repeated deterministic comparisons across games/objectives, not independent statistical samples. See receipt.json for all exact policies, branch leaves and resource totals.

## 4. Exact all-price frontiers in the template family

Let lambda>=0 be the CNOT price and retain the base tariff above. Because the CNOT count is fixed across every branch of each template, each template contributes one affine line b+N_CX lambda to each objective. Taking the lower envelope over the four templates is exact for this family, including all real nonnegative lambda. The code computes rational intersection points, verifies every line at both endpoints of each interval and checks the final minimum slope. Affineness then proves the interval comparisons.

Serial, static, zero additional report delay:
* Robust: min(47+5lambda, 61+4lambda, 77+3lambda); hybrid active on [14,16].
* Expected: min(47+5lambda, 56.5+4lambda, 67.5+3lambda); hybrid active on [9.5,11].
* Favorable: min(47+5lambda, 52+4lambda, 58+3lambda); hybrid active on [5,6].

With disjoint-task parallel slots all six parallel settings have just the unitary and swap on the lower envelope; the hybrids are dominated for this tariff. The unitary base is 34 in every parallel setting, and the swap intercept depends on the schedule and report delay:

| Calendar | D | Robust swap base | Expected swap base | Favorable swap base | Robust crossover | Expected crossover |
|---|---:|---:|---:|---:|---:|---:|
| Static | 0 | 44 | 39.5 | 35 | 5 | 2.75 |
| Static | 2 | 54 | 49.5 | 45 | 10 | 7.75 |
| Static | 4 | 64 | 59.5 | 55 | 15 | 12.75 |
| Alternating | 0 | 45 | 41.25 | 36 | 5.5 | 3.625 |
| Alternating | 2 | 55 | 51.25 | 46 | 10.5 | 8.625 |
| Alternating | 4 | 65 | 61.25 | 56 | 15.5 | 13.625 |

For alternating windows with D=4, for example, C_R(lambda)=min(34+5lambda,65+3lambda) and C_E(lambda)=min(34+5lambda,61.25+3lambda). The favorable crossover is 11. At lambda=14, expected optimization chooses swap (103.25), worst-case optimization chooses unitary (104); the swap's worst-branch cost is 107, so an expected-optimal template is not robust-optimal there.

Parallel static swap achieves probability 1/2 by 7 slots and 1 by 8 (D=0); alternating windows give probability 1/4 by 7 and 1 by 8. At D=4 the corresponding deadlines are 11 and 12. Serial swap takes 18 slots for certainty. These are optimum probabilities for each individual template, not for choosing arbitrarily among all circuits; the unitary can deliver in 8 parallel slots with certainty, independent of report delay.

## 5. Stochastic certificate obstruction

CBS-04's clipping L=min(V,V(start)) is valid for max/min successor aggregation and can fail for expectation. Exact counterexample: fee 1, fair successors of remaining cost 8 and 0; root expectation 5. Clipping both child values to 5 gives RHS 3.5 < 5. The example is executed and its scaled arithmetic is formalized in Lean. The clipping predicate happened to pass on every action of the 28 scheduled template games; the explicit negative control rules out promoting that observation to a general theorem.

Likewise, quotienting stochastic successor sets requires preserving their probability mass. Four equiprobable successors with values [8,8,8,0] and fee 1 give expected cost 7. Merging identical value classes without retaining their multiplicities produces the erroneous value 5. Both cases are preserved as negative gym controls.

Full exact expected-value grouping is sound as a lower certificate: group states by equal scaled values, retain each action's full multiset of successor classes, and for an identical source/multiset keep the cheapest scaled action. Every Bellman lower inequality survives, as checked exhaustively on these games. Use the separate concrete policy for the upper witness. This is value-oracle compression, not a claim of learned state sufficiency or quotient policy optimality. In alternating D=4 swap, 349 concrete states compress to 67 exact expected-value classes. No runtime benefit is asserted.

## 6. Certificate-discovery curriculum and reproduction

An independent deterministic generator uses separate seeds and disjoint phase-count and delay ranges: train 16 tasks (1--2 phases, D=0--2), dev 8 (3 phases, D=3--4), test 8 (4 phases, D=5--8). Each split covers every template/objective pair (robust and expected); all links and at least one measurement phase are present, tariffs vary, and sequential/parallel are sampled. The generator checks unique task specifications. These are public structural holdouts, not secret or contamination-free evaluations. Train items include the reference scaled lower vector and complete policy; other splits omit labels. The strict verifier accepts any nonnegative integer lower certificate satisfying all local inequalities and a valid concrete policy whose root objective equals the lower root; expected uses scale four, robust scale one. 32 reference certificates passed; 64 deliberate root/action forgeries were rejected. No model training is performed.

From this directory, with Node 22:

    node gym.js audit > /tmp/cbs05-receipt.json
    diff -u receipt.json /tmp/cbs05-receipt.json
    node gym.js dataset > /tmp/cbs05-dataset.json
    node gym.js graph test-00 > /tmp/cbs05-graph.json

Verify using node gym.js verify with JSON stdin of the form {"id":"train-00","certificate":{"lower":[...],"policy":[...]}}. All action indices refer to the deterministic graph exported by the graph command; terminal policy entries are -1. Recompute the exact certificate or propose a new one and let the verifier check it. The receipt is compact JSON to avoid bloating the repository with indentation.

ExpectedBound.lean formalizes the finite policy-tree lower certificate for exactly represented scaled costs and equal binary outcomes, plus grouping and stochastic arithmetic counterexamples. Four-way revelation can be represented by two consecutive binary chance nodes, the second with zero extra cost. The executable quantum semantics, schedule enumeration, exact price hulls and deadline recurrences are separately audited rather than fully formalized. Check the hosted Lean logs for actual compilation and axiom reports.

CBS-06: search over circuit structure (rather than four fixed DAGs), enlarge the topology/allowed gates, model bounded classical processing, and derive verifier-checked abstraction repairs for expected costs instead of relying on exact-value oracles. Include independent hidden circuit families before any adapter generalization claim. No quantum hardware, GPU, general circuit optimum, asymptotic quantum advantage, or new Diophantine consequence is claimed.
