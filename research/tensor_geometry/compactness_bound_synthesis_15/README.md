# CBS-15: independent pending instruments, prior-case closure and direct prefix baseline

Parent CBS-14: c9bd97a92fac22daca10caf9a29178132d467e20, draft PR #191, dedicated CPU/Lean and repository regression passed. CBS-15 is stacked on that branch. All experiments are exact finite synthetic controller models, with CPU-only computation and idealized quantum operations.

## 1. Close both outstanding CBS-13 cases

Use the exact sparse policy evaluator from CBS-14, the same CBS-13 recursive grammar via the CBS-14 builder with no report overlap, and a development state budget of 2500 (previous budget 600). All-state lower/upper equality, selected-action cost equations and positive duration drift are independently verified. Both graphs have an all-state proper policy.

| Case | States | Actions | Optimal expected fee | Expected slots of cost-optimal policy | Maximum candidate swap fidelity |
|---|---:|---:|---:|---:|---:|
| Noisy life 3, no report delay, floor 7/10 | 473 | 11021 | 174110321206613/1042153847973 | 36836419598675/3126461543919 | 7298028019/10222403584 |
| Ideal storage life 4, no report delay, floor 18/25 | 602 | 15840 | 1536066247/11422719 | 323610169/34268157 | 851/1100 |

The first model's noise is (253,1,1,1)/256 per exposure, the raw Bell distribution is (13,1,1,1)/16, and the other model has the identity storage channel. Each has three pair slots and depth at most two. The former matches the 473-state proper-seed-only graph of CBS-13; the latter completes the previously truncated 602-state graph. The old graph budget was a computational guard, not an infeasibility result.

The exact expected fees are approximately 167.068 and 134.475 respectively. Their maximum deadline probabilities at 8, 12, 16 slots are (43.928%,66.863%,80.325%) and (59.839%,82.039%,92.003%). These maxima have checked concrete attaining policy and upper probability labels; the eight-slot maxima also agree with direct concrete DP. No new physical noise measurement follows.

## 2. Independent per-link operations and report semantics

The new state representation has one cell per link. A cell contains up to two ready pairs, or one pending recurrence source with its conditional-on-acceptance Bell distribution and acceptance probability. A pending report's hidden Boolean outcome is never part of the controller state. Each ready pair retains its exact age, recurrence depth and Bell-diagonal distribution. The physical interface and rates are synthetic: independent raw generation at probabilities 1/2 and 3/4 per attempt, at most two attempts per link in a slot, independent Pauli storage exposures, ideal local parity recurrence, ideal swap and an optional separate swap report. We register lifetime three, raw (13,1,1,1)/16, ideal storage and recursion depth at most two in the new scheduling comparisons. Both links normally have one additional report slot, and one comparison uses delays [0,1]. All use tariff [1,2,3,2,1,2] from CBS-13.

A ready cell offers the same generation/discard/hold options as the parent, or recurrence on its two ready pairs, including either source orientation and bit- or phase-parity recurrence. Recurrence reserves both input pair slots for the entire slot and consumes the target. The source's age increases and its conditional accepted posterior undergoes one channel exposure. If delayed, the next state stores a pending source and its acceptance probability with no report yet. A pending cell must reserve the source whether or not its unknown report will accept. It can attempt one new raw pair if capacity permits. At the next boundary the report and independent fresh generation outcomes arrive together. The accepted source receives the extra storage exposure; a failed source is released. A recurrence is admitted only if its source survives through reporting (age+1+delay<lifetime). Each pending lasts exactly one slot; zero-delay recurrence reveals its outcome at the launch boundary.

Each slot chooses a local option on each link based on the observed starting state. The joint law is their product, aggregated by the canonical observed successor state. No joint action is chosen after seeing a report in the same slot. Enforce the sum of per-link pair reservations <= capacity, including pending sources and newly attempted pairs before outcomes. At most two pairs per link can be reserved. Memory area charges two qubits per reserved pair per slot. A swap requires two known ready pairs (no pending source), consumes a slot and the other held copies, and is available only if the final conditional Bell density matrix meets the floor. As in the parent, swap's own slot has no storage-noise exposure and an extra swap report would expose its endpoint pair to one channel application. Classical buffers, optical ancillas and physical gate/communication duration inside macro slots are excluded.

Modes on the exact same observed-state grammar:

* serial: a recurrence launch requires no other pending report, at most one recurrence, and a passive hold on the other link. During a pending report independent generation on both links is permitted as in CBS-14.
* local: allow generation/discard concurrently with a recurrence on disjoint link resources, but at most one active recurrence instrument (launch or pending) across links.
* full: allow independent recurrence launches, launches during other-link reports, and simultaneous reports. The shared memory constraint continues to hold.

With capacity three (six memory qubits), the local and full reachable state/action sets are exactly equal: starting two recurrence instruments together needs four pairs, and the other link cannot acquire two ready pairs in a recurrence launch slot when two input pairs on the first link reserve the cap of three. A single pending may coexist with generation, but not a new independent recurrence in the reachable cap-three grammar. This is an explicit finite-model result for these slot rules, not a universal physical lower bound. At capacity four (eight memory qubits) full mode reaches states with both reports pending.

Verify embeddings by mapping complete observed states and checking exact action fee, resource vector and pushed-forward probability distribution. In particular the 189-state, 4169-action cap-three serial graph is equivalent to the CBS-14 lifetime-three overlap graph under an explicit state encoding map; its all-state policy optimum reproduces the parent's exact root value. Check serial -> local -> full at each matched capacity and floor, plus the cap-three -> cap-four full embedding at floor 18/25. Each subset policy can be used in the expanded graph. All checked winning-case optimal costs and maximum deadline probabilities obey the corresponding weak monotonicity inequalities.

Independent dual-report audit: on every state with two pending sources enumerate both acceptance bits and all elementary coin words for the selected attempts. Compute their exact joint mass and observed successors independently of the local-option product builder, checking reservation even on failure. For every simultaneous delayed launch use separate Bell-label parity enumeration for each instrument to check the next state's two hidden reports, individual acceptance probabilities and conditional posteriors. Per full symmetric-delay graph: 36 double-pending states, 100 simultaneous-launch actions, 144 joint-report actions, 2160 enumerated coin-word combinations, 200 independent launch-posterior checks. The strict-floor and moderate-floor full graphs both pass these checks. Mixed-delay actions still use the same local product law and exact mass/observation checks, but the separate dual-delayed-report audit is not a full independent circuit enumeration for mixed delays. Independence is conditional on observed state and the specified independent generation/noise/instrument model on disjoint copies. Correlated physical loss/noise and shared-control hardware constraints are not modeled.

## 3. Matched scheduling experiment

Floor 18/25, lifetime three, one extra report slot per link, ideal storage:

| Pair cap | Scheduling | States | Expected fee | Expected slots of cost-optimal policy | Max P(delivery by 8) | Max P(delivery by 16) |
|---:|---|---:|---:|---:|---:|---:|
| 3 | Serial | 189 | 182.695 | 12.969 | 38.25% | 76.52% |
| 3 | Local | 245 | 171.909 | 12.964 | 40.99% | 79.95% |
| 3 | Full | 245 | 171.909 | 12.964 | 40.99% | 79.95% |
| 4 | Serial | 293 | 182.695 | 12.969 | 44.63% | 83.09% |
| 4 | Local | 461 | 167.955 | 12.187 | 47.44% | 85.60% |
| 4 | Full | 785 | 166.597 | 11.711 | 64.28% | 93.64% |

The cap-four full model admits 100 distinct state/action instances of two simultaneous recurrence launches and 240 instances of a recurrence launch during a report, plus 144 simultaneous-report actions. All eight winning models of the new scheduling study have checked all-state cost and duration certificates. Exact maximum probabilities at 8,12,16 slots are computed by the reusable structural max-reach DP and independently verified with full concrete labels and attaining policies. Selected eight-slot cases also agree with direct DP. Two targets (1/2,3/4) at horizons 8,16 are independently checked for each of the cap-four full moderate and strict models. A feasible threshold may need a randomized pre-deadline policy; expected total cost includes the optimal proper continuation after the deadline.

The stricter fidelity floor 3/4 provides a clean feasibility separation at the same eight-qubit cap and lifetime:

| Scheduling | States | Maximum candidate swap fidelity | Result |
|---|---:|---:|---|
| Serial | 293 | 259/352 | No almost-sure policy |
| Local | 461 | 259/352 | No almost-sure policy |
| Full | 785 | 13/16 | Exact optimum 15014207790416861/32807934014625 |

The strict full expected fee is about 457.640. Maximum delivery by 8,12,16 slots is about 20.217%,37.498%,50.682%. The exact 16-slot 50% target has cost 39255188422777093813937452901623149399763/85062008888111208763784553685843968000. The 75% sixteen-slot deadline is infeasible. The shortest qualifying positive-support path takes six slots, with probability 51975/1048576 for this path. Its final swap fidelity is 421/550 (about 76.55%). The maximum-fidelity state can hold two accepted depth-two pairs, each with conditional Bell distribution (79,1,7,1)/88, and swap them to obtain (79^2+1^2+7^2+1^2)/88^2=13/16. The two losing grammars have no admissible swap at the strict floor, and their checked maximal winning sets contain only terminal. This establishes almost-sure feasibility under the expanded finite scheduling grammar; the one positive-probability path alone would not establish it.

With delay [0,1], full scheduling at floor 18/25 has exact expected cost 29341029734286825501329435/185875057593165514187088 (about 157.854), and 96.680% maximum sixteen-slot delivery. This comparison changes one report latency as well as the report synchronization pattern. It is not evidence that arbitrary parallel control is preferable under a physical implementation.

## 4. Matched direct prefix reuse baseline

The CBS-13 quotient preserves exact scalar support and both reliability extrema, and caches the corresponding Bellman table prefixes across horizons. A direct concrete DP can reuse the same prefixes without the class construction cost. CBS-15 adds this baseline and extends both arms to reuse the maximum-reliability/minimum-cost lexicographic DP tables across horizons. The direct arm uses identity classes and one stationary action table shared by every interior layer; each original distribution and action is retained. The quotient arm uses CBS-13's exact distribution classes and canonical lifted actions, compiling through the largest requested horizon. Both reuse normalized price keys and the full prefix of max-reach tables. Both construct independent concrete witnesses and pass the same concrete verifier. For a fixed boundary and deterministic Bellman operator, two longer/shorter calculations agree by induction at each common prefix layer. Neither arm uses approximation, so there is no admission model or trained selector in this stage.

All 204 previous reliability targets across 17 graph families and 49 horizon requests are checked against the frozen CBS-12 exact supports (including both extrema) and threshold results. The audit deliberately requests longest horizon first then shorter horizons; the timing diagnostic uses the stored case order. The query paths, selected prices and exact outputs match between both new arms. Count compilation and scalar/max action visits separately:

| Work category | Direct prefix | Structural prefix |
|---|---:|---:|
| Original compiler action scans | 8097 | 92692 |
| Compiler distribution terms | 19524 | 226736 |
| Scalar support action visits | 177938 | 106684 |
| Maximum-reach action visits | 40014 | 20206 |
| Combined scalar/max visits | 217952 | 126890 |
| Independent threshold verification | 773248 | 773248 |

The previous separate-horizon concrete baseline was 336488 action visits; CBS-13 structural prefix reuse with concrete, separately recomputed maximum-reach used 164758. The new direct prefix baseline reduces concrete support/max visits about 35.2% relative to the old direct count, and the new structural arm reduces matched direct prefix visits about 41.8%. The structural compiler needs many more action/distribution scans than the direct table. The combined compilation+evaluation action-count sums are 226049 vs 219582, a small reduction with structural grouping; action counts do not represent equal arithmetic or memory work. The verifier remains the dominant counted visit category. Timing diagnostic in hosted CI compares three named families, using a prebuilt graph and verified continuation, one warmup per arm and five alternating-order measured runs. It includes compilation, shared queries, witness generation, frozen face comparisons and verification; reported CPU and wall time are diagnostic and not a gate. No general acceleration claim follows. Preserve the exact-tolerance negative approximation result of CBS-14; a learned admission selector should first beat this matched reusable direct baseline with full work charged.

## 5. Reproduction and formal scope

From this directory with Node 22:

    node audit.js > /tmp/cbs15-receipt.json
    diff -u receipt.json /tmp/cbs15-receipt.json
    node audit.js bench

The deterministic receipt contains prior-case closures with exact all-state policy certificates, matched action embedding evidence, async graph statistics, independently enumerated joint-report controls, concrete positive-support delivery witnesses, and all exact prefix results. Full query witnesses are regenerated by the audited routines. The timing diagnostic is emitted separately. Imports use pinned sibling CBS-08/10/11/12/13/14 modules. No GPU, quantum hardware, hidden evaluation or model training.

IndependentReports.lean formalizes eight local declarations: arbitrary deterministic prefix recurrence agreement, exact product report mass and marginal, pending reservation, nonnegative weights, strict drift inequality, double-recursive fidelity arithmetic and the strict-floor arithmetic separation. The full finite stochastic policy theory, physical instrument semantics and graph enumeration remain manuscript-level with exact executable checks; the hosted Lean and CPU statuses determine actual verification.

CBS-16: investigate asynchronous multi-stage reporting with per-instrument remaining timers and phase-dependent channel availability, using stronger direct prefix reuse and sparse exact continuation as the reference. Consider exact dominance of Bell-diagonal distributions under swap and recurrence before introducing learned abstractions; preserve explicit counterexamples where equal fidelity does not determine recurrence performance. Training can be scoped only after matched computational baselines and actual resource constraints are established.
