# CBS-17: fixed-basis Bell order and certified stochastic coupling reduction

Parent CBS-16: 4a283971fafc329a459229f676f931b530c83d1d, draft PR #198. The repaired parent dedicated and repository workflows passed. CBS-17 is stacked on that pin. All physical models are the finite synthetic quantum-controller grammars of CBS-15/16. Computation is CPU only.

## 1. A maximal universal fixed-basis recurrence order

For Bell labels (x,z) in F_2^2, use the Walsh coordinates (u,v,w) for the three nontrivial characters, on the domain of valid distributions with all three coordinates nonnegative. Each coordinate lies in [0,1]. CBS-16 proved coordinatewise order is necessary and sufficient for universal swap-fidelity comparison on this domain, and exhibited failures under normalized recurrence. The following modified order resolves the fixed-basis case.

Define bit-basis order A >=_b B by

    u_A >= u_B,
    v_A/(1+u_A) >= v_B/(1+u_B),
    w_A/(1+u_A) >= w_B/(1+u_B).

The phase-basis order exchanges u and v. These are componentwise comparisons of transformed triples and hence transitive. Since coordinates are nonnegative, either order implies ordinary Walsh dominance. The order is precisely necessary and sufficient for the following one-step property: against every common partner in the nonnegative-Walsh domain, acceptance probability is no smaller and the accepted posterior is Walsh-coordinatewise no smaller.

**Proof of sufficiency.** In the bit basis let the common partner have triple (t,y,z). The recurrence formula from CBS-16 is acceptance (1+ut)/2 and output

    U=(u+t)/(1+ut),
    V=(v*y+w*z)/(1+ut),
    W=(v*z+w*y)/(1+ut).

Both acceptance and U increase with u; the derivative of U is (1-t^2)/(1+ut)^2 >= 0. For v, put Delta(t)=v_A*(1+u_B*t)-v_B*(1+u_A*t). At t=1 the assumed ratio inequality gives Delta(1)>=0. At t=0, ordinary Walsh dominance gives Delta(0)>=0. Affine interpolation gives Delta(t)>=0 everywhere in [0,1]. The same holds for w. Combining with nonnegative y,z proves V and W dominance.

**Proof of necessity.** The valid partner (1,0,0) detects any failure of the checked-coordinate inequality through acceptance probability. If the v-ratio inequality fails, Delta(1)<0. There exists a rational t<1 with Delta(t)<0; the partner (t,1-t,0) is valid by Fourier inversion and has strictly positive second coordinate. It detects the failure in the posterior's second coordinate. Use (t,0,1-t) for w. The code constructs an explicit separating partner for each failed ordered comparison in the rational finite-grid audit, taking t=0 when Delta(0)<0, otherwise the midpoint of the affine zero and 1. No approximation near a singular boundary is needed. This is necessity for the stated universal acceptance-and-posterior property, not a claim about a physically optimal protocol or arbitrary entanglement convertibility.

**Closure.** The transformed coordinate of the recurrence output satisfies

    V/(1+U) = (v*y+w*z)/((1+u)*(1+t)),
    W/(1+U) = (v*z+w*y)/((1+u)*(1+t)).

Both are nonnegative linear combinations of the two input ratio coordinates. Together with monotonicity of U this proves closure under repeated bit recurrence against a common partner. Symmetry and transitivity also cover two simultaneously ordered independent inputs. For storage or swap against a fixed nonnegative partner, the coordinates multiply, so the ratio v*y/(1+u*t) equals (v/(1+u))*y*(1+u)/(1+u*t). The last factor increases with u for t in [0,1], as does the analogous w factor; the checked coordinate becomes u*t. Thus the fixed-basis order is preserved by these operations. The phase case follows by permuting coordinates. These statements concern conditional Bell distributions and acceptance, with independent input distributions and common partner/channel. They alone do not certify arbitrary controller-state dominance with different ages, resources, success histories or available operations.

**Mixed-basis obstruction.** The intersection of the two orders is not invariant under both recurrences. Example A=(5/8,0,0,3/8), B=(1/2,1/8,1/8,1/4), partner=(1/2,0,0,1/2), label order x+2z. A dominates B in both fixed-basis orders. Bit recurrence accepts both with probability 1/2 and produces A'=(5/8,3/8,0,0), B'=(1/2,1/4,1/8,1/8). Their Walsh triples are (1/4,1,1/4), (1/4,1/2,1/4). Phase-basis second ratio 1/8 < 1/6, so the intersection relation fails. A controller allowed to switch bases cannot use the fixed-basis order as a general invariant. No controller actions in this campaign are pruned by Bell-coordinate comparisons.

Exhaust all 42 nonnegative-Walsh distributions on denominator eight (as in CBS-16). There are 612 ordered input comparisons across the two bases, and 25704 common-partner comparisons for each of acceptance, posterior Walsh dominance, same-basis recurrence closure and convolution closure. All pass. Construct 2916 separating partners for unordered comparisons; each exact recurrence detects an acceptance or posterior-order failure. There are 210 pairs ordered in both bases, 17640 corresponding basis-switch checks and 5326 failures to preserve the other basis order. These are finite-grid exact checks, not statistical estimates. The analytic proof above is general within the stated domain.

## 2. Certified simulation relation and action pruning

Start from a finite full-information SSP with one absorbing successful terminal t, action fees >=1, finite rational probabilities, and an independently verified all-state optimum V with a proper attaining policy. This graph is already restricted to the almost-sure winning set. Terminal V=0, other V>=1. The CBS-16 stationary quotient is a valid such input. Treat all model descriptions as trusted finite graph data, not as arbitrary external serialized objects.

Write u R v for the proposed better-to-worse relation. Include all reflexive pairs and all (t,v); forbid (u,t) for nonterminal u. A nontrivial nonterminal pair must satisfy V(u)<=V(v). For every original action b at v, provide an original action a at u with c_a<=c_b, and a nonnegative rational transport gamma on R with row marginal P_a and column marginal P_b. The verifier checks the exact common-denominator counts, both margins, support and fee inequality for every required action. The reflexive cases have identity action/coupling witnesses; t is interpreted as already delivered, with no more costs or actions. Transitivity is not needed.

**Preservation of both supporting-face endpoints.** A weak ordering of scalar values alone is insufficient. We use the stronger finite-horizon policy property: for every achievable pair (p_v,c_v) at v, there is a policy at u with

    p_u >= p_v,     c_u+p_u <= c_v+p_v.

Here p is delivery probability by the remaining horizon, and c is expected total fee including V on each unfinished leaf. This claim is about achievable pairs, permitting randomized history-dependent policies during the finite prefix. All terminal policies give (1,0). Against a nonterminal with any remaining horizon, its expected total fee is >=1, so the terminal case satisfies the stronger inequality. At horizon zero both nonterminals have probability zero and the checked V order gives the cost comparison.

Induct over the finite remaining horizon for two nonterminal states. Select a matching action for the worse policy's first action. The controller can implement a joint law by observing the better action's actual successor and sampling a virtual worse successor conditionally on that outcome using the certified transport. It retains this virtual history as private controller state. The marginal of the virtual worse successor is the original worse law. Each positive-mass pair is in R; use the induction hypothesis for its continuation. Nonnegative probability-weighted addition preserves both inequalities, and the better action's fee is no greater. Conditioning on randomized initial action choices gives the same result for randomized policies. This is a mathematical finite control-policy existence argument, not a new physical sampling operation available inside a slot.

Consequently for every nonnegative support price lambda,

    c_u-lambda*p_u <= c_v-lambda*p_v.

The inequality is strict if the simulated policy increases deadline success, even at lambda=0, since c_v-c_u >= p_u-p_v. If scalar scores tie, both reliability and total cost must agree. This strictness is the reason the entire exposed optimal face survives action elimination. It would fail in a zero-fee example: an immediate zero-cost exit and zero-cost wait with zero continuation cost tie at lambda=0 but have different one-slot reliabilities. The checker explicitly requires positive fees and nonterminal V>=1.

At each original state, delete an action only when a retained action has no greater fee and a coupling into the deleted action over the certified R. There must be a direct retained cover for every deletion; the code does not rely on chains of simultaneously deleted actions. For continuation, the checked V order on R ensures expected V under the cover is no greater, so a retained action attains the original Bellman optimum. Its positive fee supplies duration drift using V; hence a proper optimal retained policy exists. The pruned SSP is solved again and the original all-state certificate independently checked, including equality of every original state's optimum.

For any finite prefix policy, replace its first deleted action by a retained cover, coupling the successors and applying the relation lemma to the original continuation. Induct on the remaining finite horizon to replace all subsequent deleted actions; use the retained optimal V-continuation after the deadline. Both inequalities compose. The pruned graph is also an action subset, so its minimum scalar score is exactly the original. At a scalar optimum, the stronger comparison forces equality of p and c with the simulated policy. Both extremal p values are therefore preserved, as is the maximum-probability endpoint with minimum cost among its maximizers. This establishes equality of every chance-constrained optimum in the CBS-11 contract, including mixtures. Finite state/time deterministic policies suffice for the two scalar face extrema; the existence proof may use randomization, but the resulting solver uses ordinary finite Bellman optimization. This proof preserves optimal expected total fee and finite-horizon supported objectives. It does not assert equality of all attainable policies, complete resource distributions, expected duration under an arbitrary cost-tied policy, or physical operations omitted by the model.

## 3. Discovery and verification separation

The implementation constructs candidate nonterminal pairs with V order and a minimum-fee filter. Retain up to twelve better candidates per worse state, favoring closest lower V with deterministic index ties. This is a bounded search heuristic using a previously certified optimum, not an oracle-free abstraction and not a proof of maximal reduction. Given the current relation, for each required action choose a lower-fee-or-equal candidate and solve a sparse bipartite integer transport problem over its successor supports (common denominator is the least common multiple of both action denominators). The Edmonds-Karp flow routine uses exact BigInt capacities. Remove any relation pair missing a match for some action. Repeat synchronously until no pair is deleted, reusing prior matching witnesses only when their margins and support remain valid. Each failed round deletes at least one pair. A capped run falls back to the mandatory identity/terminal relation. Independent verification checks the final relation without trusting the search trace or completeness of candidates.

Prune actions in deterministic order by fee, expected V and index. For each deletion keep the actual rational transport to an already retained action. Verify the full action partition and each direct cover. Stationary lifts from CBS-16 and this retained-index mapping compose to actual original state/time actions. All continuation certificates and root witnesses are checked against the original concrete graph.

Controls: a five-state graph with nonterminal comparison and unequal successor labels has a certified removable action and root 5/2. Independent unequal-denominator transport uses denominator 15 and counts (1,2,6),(1,3,4),(2,3,5). Incomparable supports give no transport. A forged marginal and an invalid proposed value-order pair are rejected. The exposed-face retry/fast control keeps both actions and exact support 1 at price 2, with reliability interval [1/2,1]. The zero-cost graph is rejected by the domain checker.

Twenty-four public seeded small cyclic SSPs (3--7 states) have an independent exact proper continuation. For every nonterminal root, horizons 0,1,3 and prices 0,1,3,8, compare original and reduced direct support and both extrema. Also compare max probability with its secondary cost. All 1248 support and 312 maximum-endpoint comparisons pass; 32384 full original Bellman inequality visits and independently evaluated lifted policies support them. There are 155 deleted actions, including 18 with a nonterminal-to-different-nonterminal transport. These are exact finite controls, not a statistical generalization claim.

## 4. Matched controller and prefix reuse campaign

Five registered prior winning controllers, with frozen CBS-16 all-state continuation and deadline endpoints: six-qubit serial/full, eight-qubit full/strict-full, and alternating-availability two-slot timer. Same horizons [16,8,12], thresholds [1/2,3/4] and original graph/continuation contract for each arm. The three arms are direct (concrete sparse SSP plus identity prefix), stationary (CBS-16 quotient plus sparse SSP plus prefix), coupled (same stationary pipeline followed by simulation discovery, action pruning, re-solve, then prefix). All cache support tables by normalized price and reuse both supporting and max-reach horizon prefixes. Quotient actions use one stationary action table across time layers. Reconstruct concrete policy DAGs and full concrete labels. Every price query verifies scalar lower labels against every original action, and every maximum query verifies the full probability upper label; every threshold query is independently checked again against original actions and actual policy mixtures. No verifier shortcut or amortized certificate checking is enabled. All three arms use the same verification workload.

| Controller | Original states | Classes | Original actions | Stationary actions | Coupled actions |
|---|---:|---:|---:|---:|---:|
| cap3 serial | 189 | 85 | 4169 | 1263 | 1026 |
| cap3 full | 245 | 100 | 5681 | 1456 | 1190 |
| cap4 full | 785 | 233 | 25840 | 4710 | 3929 |
| cap4 strict full | 785 | 213 | 25648 | 4625 | 3708 |
| phase two slot | 209 | 106 | 2246 | 813 | 598 |
| Total | 2213 | 737 | 63584 | 12867 | 10451 |

All 2416 further deleted quotient actions have a positive nonterminal-to-distinct-nonterminal transport. The certificate preserves all states/classes after stationary grouping; this stage removes actions, not additional states. All five fixed-point simulations pass, from 7970 candidate pairs to 2635 certified nontrivial pairs, with 41714 matching action covers, 133376 independently verified transport edge entries and 4808 deletion-transport edge entries. The complete cap3-serial proof (349 nontrivial pairs) is frozen in cap3-serial-proof.json; a verifier-only replay reconstructs the quotient using the supplied partition and lifts, validates the original all-state optimal continuation, verifies the supplied relation and direct retained action covers, and checks the optimal original policy uses retained actions. It does not call the partition compiler, simulation discovery or optimization solver. A deliberately altered real transport marginal is rejected. The proof command regenerates complete witnesses for other cases.

All 30 targets (13 feasible and 17 infeasible), 15 max-reach endpoint queries, and all 38 price-support requests agree across the three arms in values, both support extrema and complete threshold price-search trajectories. For all fifteen max endpoint requests, the original frozen CBS-16 probabilities and minimum tie costs agree. All three arms match original all-state optimal costs. Each result contains exact continuation and prefix-query metadata; full query policy and lower-label witnesses are regenerated in the audit. We corrected a frozen receipt schema mismatch (CBS-16 uses c for the maximum-probability endpoint's cost). The initial all-in-one cap4-full execution hit a Code Mode timeout, so large model arms were independently executed against frozen concrete results. No optimization failure or infeasibility was inferred from the timeout.

| Work category | Direct | Stationary | Coupled |
|---|---:|---:|---:|
| Prefix scalar and maximum action evaluations | 9041664 | 1683344 | 1378368 |
| Original stationary compiler action scans | 0 | 254336 | 254336 |
| Stationary dominance comparisons | 0 | 914179 | 914179 |
| Prefix-table action scans | 63584 | 12867 | 10451 |
| Prefix-table outcome terms | 186368 | 39949 | 35145 |
| Concrete face label verification | 9296000 | 9296000 | 9296000 |
| Concrete maximum label verification | 2289024 | 2289024 | 2289024 |
| Concrete threshold verification | 4578048 | 4578048 | 4578048 |
| Total concrete verification visits above | 16163072 | 16163072 | 16163072 |
| Policy evaluation rounds (all continuation solves) | 21 | 21 | 42 |

The coupled arm reduces prefix optimization visits by about 84.8% vs matched direct prefix and 18.1% vs stationary prefix. Its additional discovery and pruning work includes 921577 and 119221 transport candidate tests, respectively; 101800 and 2482 constructed flows, 296492 and 5059 flow augmentations, and 7391672 and 1135254 support-edge membership tests. These are heterogeneous operation counts; an integer flow augmentation, a rational Bellman action, and a label check have different costs. Discovery work and the second proper SSP solve are charged. A statement of net runtime acceleration based on visit counts alone is not justified. The concrete full label verifier remains the largest counted visit category. Optional benchmark compares prebuilt graphs with continuation solve, all compiler/discovery/verification work, prefix search, and original witnesses included, one warmup per arm then three rotating-order measurements. Timing is diagnostic, not part of deterministic receipts. Use actual hosted log measurements rather than inferred speedups.

## 5. Reproduction

From this directory, Node 22:

    node audit.js controls > /tmp/controls.json
    diff -u controls.json /tmp/controls.json
    node audit.js case cap3-serial > /tmp/cap3-serial.json
    diff -u cap3-serial.json /tmp/cap3-serial.json
    node audit.js case cap3-full > /tmp/cap3-full.json
    diff -u cap3-full.json /tmp/cap3-full.json
    node audit.js case phase-two-slot > /tmp/phase-two-slot.json
    diff -u phase-two-slot.json /tmp/phase-two-slot.json
    node audit.js arm cap4-full direct > /tmp/cap4-full-direct.json
    diff -u cap4-full-direct.json /tmp/cap4-full-direct.json
    node audit.js arm cap4-full stationary > /tmp/cap4-full-stationary.json
    diff -u cap4-full-stationary.json /tmp/cap4-full-stationary.json
    node audit.js arm cap4-full coupled > /tmp/cap4-full-coupled.json
    diff -u cap4-full-coupled.json /tmp/cap4-full-coupled.json

Repeat the three arm commands with cap4-strict-full. The reduced arms read the frozen corresponding direct receipt and compare the full query path. To reproduce the explicit proof:

    node audit.js proof cap3-serial > /tmp/cap3-serial-proof.json
    diff -u cap3-serial-proof.json /tmp/cap3-serial-proof.json
    node audit.js verify-proof cap3-serial > /tmp/proof-verification.json
    diff -u proof-verification.json /tmp/proof-verification.json

For diagnostic timing use node audit.js bench cap3-full or another registered name. Hosted workflow replays all deterministic shards and runs the matched timing diagnostic. CoupledOrder.lean has ten local declarations: weighted stronger order, support strictness/tie preservation, recurrence normalizer, ratio combination and channel factor, and zero-cost obstruction. The full stochastic induction and fixed-basis theorem remain manuscript-level with exact finite tests and local Lean algebra. Check hosted Lean status before calling the formalization compiled. No training, GPU, quantum device measurement, hidden benchmark, new physical claim, general unbounded compactness result or Diophantine theorem.

CBS-18: exploit verified stationary and coupling proofs to reuse certificate checking across prices and horizons, compare proof-only versus discovery-inclusive throughput, and test relation-guided state merging only with a sound two-way certificate. Consider mixed-basis dominance via a bounded lookahead relation or checked transition couplings, preserving the explicit negative fixed-basis intersection example. Train a selector only after the stronger direct and proof-reuse baselines are measured.
