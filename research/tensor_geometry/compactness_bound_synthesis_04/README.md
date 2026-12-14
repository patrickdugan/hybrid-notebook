# CBS-04: scheduled quantum-resource certificates and robust control

Parent CBS-03: 3602e7fedf0ccd92c8f4fe596b2d3a477ce9f629, draft PR #151. Both dedicated CPU and Lean jobs and the parent repository regression passed. CBS-04 uses the parent exact stabilizer simulator and repeats its amplitude/measurement/rank audit. This is a stacked continuation. All computation is CPU-only. The schedules and prices are explicit synthetic contracts, not measured hardware tariffs.

## 1. Physical register contract and schedules

There are three labeled qubit sites on the line 0--1--2. A state consists of the exact pure stabilizer ray, live-register mask m, active cut j in {{0},{0,1}}, and periodic phase t. Inactive sites must be in the product state |0>; this is enforced by membership of their positive Z generators in the stabilizer group. Initially all sites are parked in |0>, no registers live, cut {0}, phase zero. Allocation enables a parked site, release is allowed only for a live site in |0>. Both take a full slot; no arbitrary reset or release of correlations is permitted. One action per slot, no parallel gates. Each action charges a live-slot area equal to the size of the union of the pre- and post-action live masks. Thus allocation/release have explicit storage cost, and a parked register is free only under the specified product-state convention. This is a count of allocated qubit-slots under the given contract, not a lower bound on an arbitrary physical implementation's coherent memory.

Allowed unitary gates on live sites: H, S, X, Z (S squared as a single physical Pauli gate), and CNOT along an allowed nearest-neighbor link in either direction. Measurement Mq is one action on a live site. Both possible Z outcomes remain in its successor set; deterministic measurement has one successor. Outcome and next state are known to the controller at the next slot, and any correction takes a separate physical slot. No classical latency beyond this is imposed. WAIT and an allowed change of cut take one slot. A cut change has no quantum action; its tariff represents a modeled reconfiguration cost, not actual network transport. Time always advances by one modulo the period.

Target: exact (|000>+|101>)/sqrt(2) with endpoints 0,2 allocated, relay 1 released and the specified delivery cut. The target is identified independently by exact amplitudes, with a preparation witness checked against the parent's gate graph. Global phase is irrelevant. Termination is allowed as soon as the target is reached, regardless of phase.

* static_same: both adjacent links always available; switches and measurements always allowed; delivery cut {0}.
* static_other: same, delivery cut {0,1}.
* windowed: period three, phase 0 allows link 01, phase 1 allows link 12, phase 2 allows cut switch and measurement but no CNOT. Other permitted actions are available every phase; delivery cut {0,1}.

Each static model has 2558 reachable concrete states and 51292 actions with 57652 possible outcome edges. The windowed model has 7674 states, 116048 actions and 122408 outcome edges. The construction explicitly verifies every generated successor satisfies the live-mask constraint, complete outcome probability denominators, and graph reachability. The parent independently verifies all 1080 three-qubit stabilizer rays, 22320 physical amplitude transitions and measurement outcome probabilities, and 3240 ranks. The new scheduling restrictions do not alter those quantum operations.

## 2. Exact robust Bellman certificates

Every action has a nonnegative integer resource vector [slots, live_slots, crossing_CX, same_side_CX, switch, local, measurement]. The tariff is its dot product with nonnegative integer prices, with slots price >=1. A controller sees the exact state and chooses an admissible action. A robust policy must reach the target on every possible outcome sequence; cost is the maximum sum of tariffs along a branch. The optimistic comparator selects favorable outcomes, equivalent to an existential shortest path. It does not implement a deterministic protocol or expected-cost optimizer.

For a finite horizon of k actions initialize V_0(s)=0 at terminal states and infinity elsewhere. Recurrence for nonterminal states:

    V_{k+1}(s) = min_a [c(s,a)+max_{t in outcomes(s,a)} V_k(t)].

Replace max by min for the optimistic comparator. All action costs are strictly positive, and the concrete state graph includes the phase; finite-horizon recurrences allow termination early. The reference iterates synchronously until the entire vector is stationary, with a 100-iteration limit that raises an error if exceeded. Numerical infinity is the sentinel 10^9; every finite result is an exact integer well below the sentinel, and capped addition respects infinity.

**Optimality certificate:** a nonnegative L with L=0 at the target and L(s)<=c(s,a)+max_t L(t) for every action is a lower bound on the worst-branch cost of any proper finite policy. Induct on its finite outcome tree. Equivalently the adversary can choose a successor attaining max L at every step. Nonterminating branches have infinite positive cost. For finite stationary V, choose a minimizing action. Every successor has V(t)<=V(s)-c<V(s), so the policy terminates in finite time and worst-branch cost is at most V(s). At least one successor attains the Bellman maximum, yielding an exact worst-case path. For the optimistic comparator the same proof uses min and a selected minimizing successor. For an infinite value, each action has some infinite successor in the robust case (all successors infinite in the optimistic case); the unreachable winning condition is certified by this closed trap. This is valid for arbitrarily long policies, not merely the finite iteration horizon used to find the fixed point.

The verifier checks all Bellman lower inequalities and attaining actions, proper value descent, every reached branch of the selected robust policy, and a worst-case path with exact total resource vector. The budget-augmented graph also keeps pathwise CNOT count. The recorded probability denominator refers only to the displayed single path, not the probability of success of the robust policy (which is one in the ideal model).

## 3. Sharp CNOT-price frontier over all nonnegative real prices

Set base charge to slots + live_slots + switches + local gates. Measurement has zero incremental fee but costs a slot and storage. Let lambda be the price of every CNOT, independent of cut. Total branch cost = base + lambda * CNOT count. The exact game with remaining CNOT budget b=0,1,2,3 proves:

| Schedule | Minimum base, any successful branch | 2-CX robust base | 2-CX favorable base | 3-CX unitary base |
|---|---:|---:|---:|---:|
| static_same | 27 | 40 | 32 | 27 |
| static_other | 29 | 42 | 34 | 29 |
| windowed | 30 | 44 | 35 | 30 |

No successful branch uses fewer than two CNOTs. This is also implied by the fixed-cut rank bound: an endpoint Bell pair requires rank two across each of the two chain boundaries, so each link must be used at least once. With measurements disabled, the exact finite graph has no successful branch with a two-CNOT budget. With measurements enabled, the two-CNOT policy succeeds on every outcome but requires correction/reset overhead. The three-CNOT unitary policy attains the universal minimum base charge. These feasibility and base-value certificates are checked on the entire budget-augmented graph.

**All-price theorem for this model.** Put b_3 equal to the universal minimum base (attained by the three-CNOT unitary witness), b_2^R equal to the robust optimum base under a two-CNOT pathwise budget, and b_2^O the favorable branch optimum under that budget. For every real lambda>=0,

    C_R(lambda)=min(b_3+3 lambda, b_2^R+2 lambda),
    C_O(lambda)=min(b_3+3 lambda, b_2^O+2 lambda).

Proof for robust: a policy either has a possible successful branch with at least three CNOTs, which costs at least b_3+3 lambda, or every branch uses exactly two CNOTs. In the second case the policy belongs to the two-budget game; one branch has base at least b_2^R. Infinite cost cannot improve the minimum. The two witnessed policies attain the respective lines, including every branch of the two-use robust policy. The optimistic argument applies directly to each successful path. The theorem does not interpolate between sampled prices; the finite integer base and feasibility certificates prove it for all real lambda>=0. Ten integer price points per schedule are separately checked against the direct full Bellman solver.

Hence the robust break-even price is 13 in both static schedules and 14 with windows. Favorable-outcome search switches at 5 in all three. The high-price robust premium is 8,8,9 respectively. In the windowed case at lambda=40, robust cost 124 versus favorable cost 115. The thresholds are synthetic resource tradeoffs of the specific gate and register contract.

## 4. Why crossing tolls alone fail and how scheduling changes cost

The four initial tariff vectors in receipt.json cover storage-heavy, crossing-heavy, uniformly expensive CNOTs, and expensive switches. In a moving-cut model with only crossing-CNOT prices, a controller can change cut before operating each link on the same side. This is permitted by the modeled free choice of cut (with a switch toll) and yields zero crossing CNOTs despite final endpoint entanglement. All three schedules exhibit optimal robust zero-crossing witnesses under the crossing-heavy tariff. For example, static_same uses three same-side CNOTs and two switches at total cost 36; static_other uses one switch at cost 34. Windowing raises that cost to 44 (favorable 41). A physical communication theorem must use fixed physical boundaries or charge the cut moves and their actual transport; the active cut is an accounting choice here. This strengthens CBS-03's warning through full schedule costs.

## 5. Proof search and compressed lower certificates

For a partition f of concrete states, make a quotient control game. Each concrete action contributes the entire mapped successor set, not individual selectable outcomes. The abstract controller may select actions from any representative. For identical successor sets retain the least action price. An abstract class is terminal if it contains any concrete terminal. This relaxation is sound for lower bounds: a concrete action maps to an available abstract action of no larger cost and with precisely the mapped possible outcomes. For robust or favorable evaluation the abstract value lifted to the concrete graph obeys the corresponding Bellman lower inequality. These inequalities are checked independently on every concrete action.

Feature ladder: terminal flag; live mask/cut/phase; add rank profile; add signed overlap with the target stabilizer group. These are deliberately simple hand-coded features. The results show that rank profiles help strongly but are insufficient for sharp scheduling costs. In the expensive-CNOT windowed case the lower values are 4,9,104,109, while the true robust cost is 124. This gap is a useful negative result about rank-only abstractions.

Let V be an exact robust value and B=V(start). The clipped potential L=min(V,B) is itself a Bellman lower certificate, since for c>=0,

    min(c+max_t V(t), B) <= c+max_t min(V(t),B).

The analogous statement holds for min. Partitioning by L merges equal certificate values. Terminal classes have value zero; a quotient action retains its complete outcome set, so all lower inequalities survive the minimum-cost aggregation. The quotient lower bound is at least B by the lifted clipped subsolution, at most B by relaxation, hence equals B. There are at most B+1 distinct values for integer costs (often fewer). This is a root-optimal certificate compression using the exact solver as an oracle, not a practical speedup claim or independent discovery of the features. For the windowed uniformly expensive CNOT tariff, the 7674 concrete states collapse to 81 classes with sharp root cost 124; for storage-heavy windows, 40 classes certify 52. The receipt records all class counts and checks. This supplies a compact target for a future learned proof-search gym, with strict lower-certificate verification and all-branch upper policy verification. No adapter has been trained.

## 6. Reproduce and scope

From this directory:

    node gym.js audit > /tmp/cbs04-receipt.json
    diff -u receipt.json /tmp/cbs04-receipt.json

The code reads the pinned sibling CBS-03 module through a normal import, uses its exact group and amplitude audit, and builds the three deterministic games. The receipt contains the twelve tariff comparisons, robust and favorable witness paths, 0--3 CNOT feasibility frontiers, quotient lower certificates and direct price-point regressions. More than fourteen million Bellman inequality/attaining-action and lifted lower checks are recorded (repeated checks across distinct tariffs and games, not independent random samples). No network, solver, GPU or hardware is needed.

PolicyBound.lean formalizes finite worst-branch policy lower bounds, clipping for one/two outcomes, and the two-line arithmetic lower inequality. It deliberately leaves the concrete stabilizer semantics, finite graph enumeration, fixed-point computation and base values as separately audited code/manuscript contracts. Check actual hosted Lean status and axiom reports.

CBS-05: extend to 4 qubits with two relay sites, use generator-only stabilizer keys or exact reachable subsets, explicit parallel slots and classical feedforward deadlines. Add success-probability/expected-cost optimization as a separate comparator (robust worst-case is already exact here), and attempt an independently generated graph/tariff family for training a compact policy or certificate adapter. The current study does not establish a general quantum-memory-time lower bound, universal circuit compiler, asymptotic advantage, or Diophantine consequence.
