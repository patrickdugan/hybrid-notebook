# CBS-18: reusable graph proofs and independently checked Bellman table prefixes

Parent CBS-17: e3bdbec264128b901cc752d5f95e09cb24dc68f2. Its deterministic CPU replay, all ten local Lean declarations and repository regression passed; one optional large timing job was still running when CBS-18 began. CBS-18 is stacked on that branch. The stochastic controller semantics, positive fees, terminal, independent quantum instruments and all synthetic physical specifications are unchanged. All computation is CPU-only.

## 1. Proof-carrying reduction context

Previous stages repeatedly checked every original Bellman inequality for every scalar face, maximum endpoint and threshold certificate. CBS-16 supplies a checked stationary partition and original action lifting map. CBS-17 supplies a checked stochastic simulation relation and direct retained-action cover for each deleted action. These graph-level witnesses do not depend on a deadline or a nonnegative supporting price, once the graph and its exact all-state proper continuation V are fixed.

The verifier opens one session on an explicit finite graph. It copies the graph's positive integer fees, exact positive integer probability weights and denominators, checks valid state indices and normalized probability mass, and validates the original all-state optimal continuation certificate (lower/upper equality, selected-policy cost equations, duration drift). In the reduced mode it reconstructs the stationary graph from the representative actions and class map, verifies every original action cover and every concrete action lift with the CBS-16 independent checker, and checks that V is constant on each class. It independently verifies the CBS-17 transition coupling proof, including all relation witnesses and deletion covers. It then checks that the supplied concrete proper optimal continuation uses retained actions after both reductions. The resulting reduced graph, continuation and original action mapping are private to the session. Direct mode instead uses the identity mapping and original action graph.

The soundness theorem used here is the combined CBS-16/17 result, conditional on these exact checks. For stationary classes, equality of retained transition laws and fees gives the ordinary finite-horizon Bellman induction. Terminal-advantage deletions are strictly suboptimal for every nonnegative support price when genuinely different, because every nonterminal continuation score is strictly above terminal. General CBS-17 couplings preserve the stronger two-coordinate achievable policy order: p_good >= p_bad and c_good+p_good <= c_bad+p_bad, with c the expected total positive fee through eventual delivery. This implies scalar improvement at every lambda>=0, and strict improvement whenever reliability strictly increases. If scalar scores tie, both probability and cost agree. A matching policy can be constructed by sampling a virtual worse successor conditional on the actual better successor using the exact transport; induction over remaining horizon and direct retained covers suffices. Thus pruning preserves scalar optimal value, both reliability extrema, and maximum reliability with minimum expected cost as secondary objective. No transitive closure, physical fidelity ordering, or unrestricted policy-space equivalence is assumed. All-state continuation is independently supplied and checked; it is not an unverified heuristic. Post-deadline policies are required to use an optimal proper continuation.

The session snapshots the inputs instead of caching acceptance based on a caller-provided graph ID. A different graph, tariff, transition law, class map, relation or continuation needs a new context. This is an in-process proof-reuse protocol, not cryptographic authentication of untrusted external graph data. The code uses exact BigInt rational arithmetic and a bounded horizon (0..64). It is not a hardened adversarial resource-consumption parser.

## 2. Exact, independently checked face and maximum tables

A scalar table at rational price lambda>=0 stores per-state entries

    (D, p_min, p_max, action_min, action_max).

At h=0 the probability is zero off terminal and one at terminal; D=V-lambda*p. At every later terminal entry D=-lambda and p_min=p_max=1. Boundary action indices are -1. For an interior state and each retained action a, form the candidate scalar value d_a=c_a+E_a D(previous). Check D<=d_a. For every action tied at d_a=D, check

    p_min <= E_a p_min(previous),
    E_a p_max(previous) <= p_max.

The two supplied selected action indices must attain the respective equalities on this minimizing face. These checks certify much more than a scalar lower label: they establish the exact two reliability extremes among all scalar minimizers. The proof is induction on remaining time. At a checked child layer the scalar values and both extrema are exact. A scalar-minimizing policy must choose a minimizing action and scalar-minimizing child policies on every positive-probability branch; minimizing or maximizing its success probability then reduces to the two tie inequalities. The selected actions and recursively selected child policies attain both ends. A minimizing randomized policy cannot leave the exposed face, so the same extrema apply to arbitrary finite-horizon randomized policies.

Maximum-reach tables store (p,c,action). Check p >= E_a p(previous) for every action; on all probability-maximizing actions check c<=fee+E_a c(previous). The selected action attains both equalities. By the same induction this certifies the exact maximum deadline probability and the least expected total cost among maximizers.

The producer and verifier use separate computations: producer precompiles exact rational outcome weights and optimizes; verifier recomputes every retained action expectation from the integer counts and checks the proposed inequalities and attaining action indices. Canonical rational string syntax is checked, including normalized representation and nonnegative prices. Arithmetic work is measured in action visits and outcome terms, not estimated machine instructions.

At a fixed price (or the maximum-reach key) the checked tables are deterministic in their objective values. An extension message specifies the first new layer, and must start at the exact existing prefix length. The verifier checks only the new suffix, staging it until all rows pass. It copies the entries into the private cache and commits atomically. Invalid messages leave prior verified prefixes unchanged. A shorter horizon requires no new Bellman checks. Different prices require independently checked base/extension tables; a proof for one price cannot be silently reused as another. A missing layer is rejected. Every accepted table has explicit local attaining action indices, so materializing a concrete state/time policy is a deterministic lift using the already checked original action map.

The threshold query references a checked table, horizon, alpha and mixture weight beta. On a feasible query the two root face values are c_min=D+lambda*p_min and c_max=D+lambda*p_max. Verify beta in [0,1], the actual mixed p>=alpha, the actual mixed cost equals the claimed cost, and equality with D+lambda*alpha. By the nonnegative support dual bound this is the exact optimum. A query declared infeasible must reference a checked maximum p<alpha. The replay is bound to an external horizon/target schedule, rather than accepting changed claim parameters. It may optionally materialize and independently evaluate actual original policy trees for all maximum endpoints and both components of every feasible final mixture. No repeat scan of original action inequalities is needed after the graph proof has been checked.

## 3. Controls

The retry/fast example has eventual optimum 2. At price 2 and horizon one, both actions minimize the scalar value 1 and attain reliability endpoints 1/2 and 1. The 3/4 target is attained by half mixture at cost 5/2; the zero-deadline positive target is infeasible; at horizon two the 7/8 target costs 9/4. Request order is 1,0,2, exercising both shorter prefix reuse and suffix extension.

Thirteen adversarial controls pass: a forged low reliability extremum that still has scalar optimal score and an attaining action, repeated prefix, changed price, noncanonical rational price, gap in layer numbering, missing prefix, changed query horizon, changed external target, forged sharp cost, forged maximum tie cost, stale modified graph/certificate, zero fee, and corrupted real transport marginal. Invalid suffix is atomic and mutating the original caller graph or proof after opening a verified context cannot affect that context. The original proof from CBS-17 is used for the corrupted-transport test. These are mathematical data integrity checks within the registered finite graph contract; no claim about arbitrary malicious software inputs.

## 4. Matched results

Five winning controller cases and the same query workload as CBS-17. Each uses deadlines [16,8,12] and targets [1/2,3/4]. The search obtains exact support extrema using its own verified table extensions and computes the same supporting-price trajectories as the frozen CBS-17 results. The cap3-serial graph uses the previously frozen stationary/transport witness directly, without discovery. For the other four graphs regenerate the same reduction with the CBS-17 compiler and coupling discovery, then run the proof-only verifier on the resulting proof. Three smaller cases also run a matched direct prefix-table producer/checker on the unreduced graph, with the same verified continuation. The two large direct arms were not rerun under the new table verifier; their prior direct-prefix evaluation counts remain a frozen matched reference. For all five coupled cases the exact support, max-endpoint and threshold results agree with CBS-17 (38 face requests, 15 maximum endpoints, 30 targets: 13 feasible and 17 infeasible). Concrete policy materialization/evaluation checks all maximum endpoint policies and both mixture components of feasible final targets.

| Model | Prior repeated original verification visits | New compact prefix verification visits | Compact table bytes |
|---|---:|---:|---:|
| cap3 serial | 600336 | 32832 | 165715 |
| cap3 full | 818064 | 38080 | 202850 |
| phase two slot | 323424 | 19136 | 160124 |
| cap4 full | 7855360 | 754368 | 5004201 |
| cap4 strict full | 6565888 | 533952 | 3760731 |
| Total | 16163072 | 1378368 | 9293621 |

The new table checker validates a total of 33 extension messages and 91413 state/layer table entries. It scans 1378368 retained actions with 4852240 outcome terms. This is a 91.47% reduction in *repeated Bellman verification visits* versus the old full-concrete verification path. The new visit checks both scalar and tie labels or maximum and secondary cost, not just the old scalar inequality. Producer work independently scans the same 1378368 retained actions, as expected from the shared prefix schedule.

One-time original context checking counts: 68000 continuation action/selected-equation visits; 63584 stationary original action coverage checks and 30794 lifts; 41714 simulation matching action covers with 133376 verified transport edge entries; 4808 deletion transport edge entries. These are separate categories with different arithmetic cost. The graph proof checks may compare several retained candidates per original action, so the coverage count is not a count of all their operations. A total of 19744 concrete policy nodes are materialized/evaluated by the optional final witness check. Discovery, compiler, repeated setup in the audit's producer/replay separation, rational parsing, memory, policy construction and witness evaluation are additional work. In particular this is not a claim of a 91.47% end-to-end runtime reduction. The exact proof tables can be large: the two eight-qubit cases require approximately 5.00 MB and 3.76 MB of compact serialized table suffixes, before graph proof data. Only the small serial full streams are stored; other cases regenerate their exact suffixes from the pinned graph/model and store deterministic summaries. No secret data is included.

The matched direct compact verifier performs 133408, 181792 and 71872 action visits on the three smaller cases; the respective reduced counts are 32832, 38080 and 19136. For the serial case the coupled table stream is about 166 KB vs 360 KB direct, but the reused graph proof itself is about 419 KB in the parent. The full reduced bundle can therefore exceed the direct table-only size when the graph proof is charged for a single use. Persistent proof reuse across more query batches is necessary to amortize that overhead. The compact proof-only runtime diagnostic compares these frozen direct/coupled streams on cap3-serial, opening fresh sessions for each replay. Both arms include the original continuation check, all new table suffix checks and concrete final witness materialization; the coupled arm includes the graph reduction proof verification. One warmup per arm and five alternating-order measurements. Excludes graph generation, sparse optimization, table production and reduction discovery, and does not measure a cold end-to-end optimization pipeline. Use actual CI logs for timing; counts are not timing estimates.

## 5. Reproduction and formal scope

With Node 22 in this directory:

    node audit.js controls > /tmp/cbs18-controls.json
    diff -u controls.json /tmp/cbs18-controls.json
    node audit.js bundle > /tmp/cbs18-serial.json
    diff -u serial-bundle.json /tmp/cbs18-serial.json
    node audit.js replay > /tmp/cbs18-proof-replay.json
    diff -u serial-replay.json /tmp/cbs18-proof-replay.json
    node audit.js case cap3-full > /tmp/cap3-full.json
    diff -u cap3-full.json /tmp/cap3-full.json
    node audit.js case phase-two-slot > /tmp/phase-two-slot.json
    diff -u phase-two-slot.json /tmp/phase-two-slot.json
    node audit.js case cap4-full > /tmp/cap4-full.json
    diff -u cap4-full.json /tmp/cap4-full.json
    node audit.js case cap4-strict-full > /tmp/cap4-strict-full.json
    diff -u cap4-strict-full.json /tmp/cap4-strict-full.json
    node audit.js bench

The replay command does not call the table producer, stationary compiler, coupling discovery, or continuation optimizer. It uses the pinned CBS-17 graph-level proof and the supplied table stream. The producer path regenerates the proof stream independently. All cases check original optimal continuation and use the previously certified reduction theorems. PrefixCertificate.lean formalizes local uniqueness of both scalar face extrema and maximum endpoint, prefix extension and uniqueness given a unique step relation, interpolation, dual and sharp query algebra and an explicit forged tie example. The full finite stochastic Bellman induction, graph reduction and program semantics remain manuscript-level with executable independent checks. Check actual Lean and CI logs before claiming full compilation. No GPU, model training, hardware or hidden evaluation.

CBS-19: address the remaining graph-proof and table serialization overhead with a proof-DAG of reusable action expectation terms and canonical exact integer probability blocks. Investigate a verified two-way stochastic simulation merge, rather than presuming mutual candidate pairs can be quotient classes. Any new merge must preserve the full supported reliability face and provide concrete policy lifting. Preserve the fixed-basis intersection counterexample from CBS-17.
