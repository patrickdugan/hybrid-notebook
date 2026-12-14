# CBS-09: root-safe heralded repeaters, tail certificates and matrix admission

Parent CBS-08: 53d5a04b50a8d22d88519c5017776306f8449f3b, draft PR #163. Parent dedicated CPU/Lean and repository regression passed. CBS-09 is stacked on the parent. CPU only. All link success rates, slot durations and tariffs below are synthetic; this is an ideal quantum interface and control model, not measured repeater performance.

## 1. Root-specific almost-sure properness

The CBS-08 contract requires a proper policy from every state. This stage removes that global requirement for root optimization by constructing the maximal almost-sure winning set W. We retain the finite full-information model, a single terminal t, positive costs c>=1 and finite rational outcome supports.

Start with C equal to all states. Call an action C-safe if its entire positive-probability successor support lies in C. In the graph containing the support edges of C-safe actions, compute R(C), the states that can reach t. Replace C by R(C), repeat until fixed. A round removes B=C\R(C); t is never removed. Stop after at most n-1 nonempty rounds. At the fixed point W, each state has a support path to t through W-safe actions. Choose a deterministic stationary proper policy by expanding the reached set backwards from t, assigning an action that has a positive-probability successor already reached. This supplies an all-state proper policy on W.

**Necessity.** Let A denote the set of states admitting an almost-sure terminating policy, including history-dependent or randomized policies. Suppose A subset C. Any action used with positive probability at a history of such a policy must have all successors in A: conditioned on any positive-probability successor history, the remaining policy terminates almost surely. A finite terminal-reaching history of positive probability exists. Consequently every state in A has a path to t using C-safe supports, so A subset R(C). Induction gives A subset W. Conversely the support construction on W is proper: every state of the finite selected-policy chain has a path to t, so no nonterminal closed recurrent class exists. A finite maximum path length and positive minimum transition probability give geometric survival decay and finite expected time. Thus W=A.

A root outside W has no almost-sure successful policy. A root inside W has finite expected cost under a proper stationary policy; every finite-expected-cost policy uses only W-safe actions at its reached histories (positive per-step costs make any positive probability of nontermination infinite cost). Restrict to W and remove unsafe actions, then use the CBS-08 cyclic CEGAR or exact policy optimizer. The cost certificate on the restricted graph is therefore valid against every finite-expected-cost policy of the original graph.

**Independently checked elimination witness:** each deleted layer B excludes t and has no support edge to its retained complement via any action safe in the old C. At the end verify every retained state has a safe support path to t. The necessity argument applies to any such checked layers; the final path property gives sufficiency. This is a certificate for the root-specific full-information finite model, not a partial-observation or infinite-state reachability algorithm.

Controls: a root has fee-three safe exit and a fee-one attempt with probability 1/2 of reaching terminal and 1/2 of entering a permanently failed state. The whole graph lacks an all-state proper seed. The winning-set restriction removes the failed state and unsafe cheap attempt, and certifies cost 3. A second example has support paths to terminal from the root but all require a risky action that can enter a dead state. Backward support pruning removes the dead state first, then both predecessor states. A forged deletion order is rejected.

On 96 seeded 3--6-state graphs, root properness and finite root cost agree with independent exhaustive deterministic stationary policy enumeration on their actually reachable subgraphs: 1418 policies enumerated, 673 root-proper. There are 81 winning roots (2 with other losing states) and 15 losing roots. The checker compares exact rational optimal costs for winning roots; the theorem above extends the result beyond enumeration of stationary policies.

## 2. Explicit ideal heralded quantum interfaces

The model has four memory sites 0,1,2,3. Link A connects 0--1, link B connects 2--3. The relay holds sites 1 and 2; delivery is the Bell ray on 0,3 with relay memories reset to |0>. Each attempt uses a fresh parked pair and a herald bit from an ideal instrument. For a success probability a/2^k, prepare k local ancillary fair bits using H on |0> and Z measurement, and accept a of the 2^k bit words. Conditional on acceptance, apply H and an ideal nonlocal CNOT to the fresh memory pair, generating (|00>+|11>)/sqrt(2); rejection leaves |00>. Reset ancillas conditioned on their measured words. This is a circuit-defined model of a random herald plus a perfect entangling resource, not an LOCC construction of remote entanglement or a physical derivation of photon-loss herald probabilities. The nonlocal gate/resource is assumed available and charged as the attempt. The exact amplitude oracle checks every coin word, its probability and final conditional ray for 1/2,3/4,1/8,7/8 (22 words total). It separately enumerates independent bit-word products for simultaneous disjoint attempts.

Successful links are retained without decoherence. A failed attempt resets/releases its own pair inside the macro slot. Stored links are never attempted again. With both links present, perform CNOT 1->2, H1, measure Z on 1 and 2, correct Z0/X3 according to the outcomes, reset 1 and 2 by their measured bits, and deliver. The exact integer-amplitude oracle checks all four equiprobable measurement branches yield support indices 0 and 9 with the same positive amplitudes and both relay registers zero. Each normalized ray is compared after removal of global scalar. Probabilities are squared-norm ratios at the projective measurements.

The controller state is (successful link mask, periodic phase). It may WAIT, attempt any nonempty subset of missing links available in this phase, or SWAP if both links are present. All actions take one macro slot; the herald and all required local corrections are available at the next boundary. Each action records [slots, allocated memory-qubit-slots, link attempts, swap]. The area charges two memories per stored or attempted link during that slot, including four during SWAP. Local herald ancillas, controller, gate-level duration, classical propagation, transport, decoherence and quantum noise are outside this memory-area metric. All phases advance by one. Concurrent attempts use independent coin instruments.

Four calendars: balanced static p=q=1/2; alternating A=3/4 only then B=1/2 only; asymmetric static p=1/8,q=7/8; three-phase [(1/8,3/4),(1/2,1/8),(unavailable,7/8)]. Twelve expected-cost games use tariffs time [1,0,0,0], storage [1,2,0,0], mixed [1,1,3,2]. Every game has a checked finite optimum on the full winning set; storage games use cyclic CEGAR from the parent (2,5,3,6 rounds respectively). All 78 transition-product checks across these games match independent enumeration of coin words. The certified optimal policy is deterministic stationary on observed state. Perfect memory, independent trials and one-slot feedforward are explicit assumptions.

## 3. Exact static storage-price frontier

For static independent success probabilities 0<p<=q<1, define s=p+q-pq. With nonnegative memory price eta and unit slot price, the three relevant proper deterministic stationary policies at the empty mask are: attempt both, repeat A until success then B, or repeat B until success then A. In the single-held-mask states, the only progress action is attempt the missing link; waiting in a static state adds positive cost. In the both-held state, swap. Finite positive-cost SSP optimality gives a stationary deterministic optimum for any real eta>=0; equivalently check all Bellman inequalities and a proper policy. The three possible root choices therefore exhaust the optimum for this model, including adaptive/history-dependent policies.

Parallel attempts: the number of attempt slots is max(G_p,G_q) for independent geometric random variables with support 1,2,... . Since min(G_p,G_q) is geometric with success s, the exact expected delivery time and area are

    T_parallel = 1 + 1/p + 1/q - 1/s,
    A_parallel = 4 T_parallel.

The extra slot is swap. Slow-first sequential attempts have

    T_sequential = 1 + 1/p + 1/q,
    A_slow = 4 + 2/p + 4/q,

and fast-first area A_fast = 4+4/p+2/q >= A_slow. Attempt count has expectation 1/p+1/q for every proper policy because every link is attempted until its first success and never retried after success. Thus a uniform extra attempt price and fixed swap fee shift all these lines equally.

The exact storage-price optimum is min(T_parallel+eta A_parallel, T_sequential+eta A_slow). If s<=2p, parallel is weakly better in area and strictly faster. If s>2p, there is a unique crossover

    eta* = p / [2(s-2p)].

For p=1/8,q=7/8 this is 4/41. Below it use parallel; above it use slow-first. Parallel has T=3599/399 and A=14396/399; slow-first T=71/7 and A=172/7. For p=q=1/2 parallel dominates all sequential options, T=11/3 and A=44/3. The code checks 28 ordered dyadic probability pairs with denominator 8, all 84 forced-policy time/area formulas against exact matrix expectations, and 149 direct tariff comparisons including crossovers and prices to each side. Fourteen pairs have positive crossover. The formula is analytic for all real nonnegative prices and all static probabilities in the stated range; it is not extrapolation from the sampled dyadic pairs.

## 4. Stopping-time tails and memory reward

For the chosen policy let P be its substochastic nonterminal transition matrix, F=(I-P)^(-1), e the initial row, and r_j a vector of per-action rewards. Expected total reward is e F r_j; for slots r=1 this is E tau. At horizon h set p_h=e P^h and S(h)=p_h 1=Pr(tau>h), with tau measured in macro slots to delivery. The exact finite prefix reward and remaining expected reward satisfy

    E total reward = sum_{i=0}^{h-1} p_i r_j + p_h F r_j.

The identity follows by expanding F=I+P F for h steps; the tail is nonnegative, bounded above by S(h) max_s (F r_j)(s). This gives certified stopping/resource accounting without truncating retries to a guessed horizon. At all 129 horizons 0..128 for every policy, the implementation checks the identity for four resource components, and verifies expected slot reward agrees with duration label.

Uniform geometric tail certificate: choose a positive integer K with alpha=max_s(P^K 1)(s)<=1/2 (all nonterminal starting states). Since P is substochastic and nonnegative, P^(mK)1<=alpha^m 1, by induction. Hence S(h)<=alpha^floor(h/K). The code computes K,alpha exactly and checks all 129 registered horizons. Independently, dynamic programming with terminal success 1 and nonterminal initial success 0 computes the maximum success probability by h, using a max over actions and full probability expectation. It supplies the exact deadline optimum for these models (which all have W equal to the whole graph). Policy-specific and optimal-deadline quantiles are the first integer h with failure probability <=1/2,1/20,1/100,1/1000. All thresholds reached within 128.

| Calendar | Time-optimal E slots | Time-optimal E memory-area | Storage-optimal E slots | Storage-optimal E memory-area | 99.9% deadline time/storage |
|---|---:|---:|---:|---:|---:|
| Balanced | 11/3 | 44/3 | 11/3 | 44/3 | 12 / 12 |
| Alternating | 110/21 | 114/7 | 20/3 | 14 | 21 / 24 |
| Asymmetric | 3599/399 | 14396/399 | 71/7 | 172/7 | 53 / 54 |
| Three-phase | 5331538/1007703 | 19758614/1007703 | 223/31 | 394/31 | 27 / 34 |

These are distinct policy-specific means and tails, not simultaneous minima for all resources. Asymmetric storage-optimal policy attempts the slow link first; alternating and three-phase storage-optimal policies initially wait. All time-optimal 99.9% quantiles match deadline DP at the listed thresholds. No policy can guarantee a finite worst-case completion time in any of the four calendars. The separate adversarial attractor starts at terminal and adds a state only when some action has every successor in the reached set. Its complement has, for every action, a possible successor still in the complement. Root remains there because all attempt success probabilities are less than one. This proves for every finite horizon there is a possible unsuccessful path, even though optimal proper policies succeed almost surely. No physical lower bound on arbitrary quantum protocols follows.

## 5. Larger exact matrix-stream cache admission

CBS-08's warm quotient inverse maintenance lost to matched sparse reconstruction on small matrices. Here isolate a larger matrix kernel regime with fixed policy streams on n=8,16,32,48 transient states (not circuit graphs or an end-to-end CEGAR benchmark). Every probability row leaks exactly 1/16 mass to a terminal. Three seeded structures: forward/self chain, cyclic ring, mixing rows with random sparse supports. Every intermediate row combination is proper. Each of 12 streams has eight registered updates with nominal changed-row counts [0,1,1,2,4,1,8,1] (actual changes can be smaller); cost-vector changes also occur. Each arm sees the same policy matrices and rewards. Reuse the CBS-08 sparse rational zero/unit shortcuts in both cached rank-one updates and cold Gauss-Jordan inversion.

Compare always-warm row replacement, cold reconstruction whenever transition rows change, and a fixed conservative adaptive rule. All arms reuse an unchanged inverse for pure RHS changes. For exactly one changed row i, compute nonzero support of v=P_old(i,:)-P_new(i,:) and the union of row supports of F corresponding to its nonzero indices. Let I count their nonzero interactions, b=|supp(F[:,i])| and r=size of that union. The bound

    H = n + 2 I + 1 + b + 2 b r

upper-bounds metered nontrivial sparse rational arithmetic of the parent's one-row update: n row differences, at most two calls per interaction for v^T F, one denominator addition, b nonzero column divisions, and at most two calls for each nonzero outer-product entry. Choose warm iff H <= the last measured cold inversion operation count; otherwise cold. With multiple changed rows choose cold. This rule is fixed before the experiment, deliberately conservative, and does not read the counterfactual cold cost. The code verifies the bound for every admitted update and exact inverse equality for all arms, including cost, stopping-time and occupation RHS parity. A hindsight per-event minimum serves only as an arithmetic oracle. Since the inverse is uniquely determined by the current rows, choices do not change future mathematical matrix state.

| Stream family | Always warm | Cold | Adaptive | Hindsight minimum |
|---|---:|---:|---:|---:|
| Forward | 30710 | 44808 | 29620 | 26478 |
| Ring | 161728 | 177216 | 119760 | 113320 |
| Mixing | 316862 | 1260803 | 658517 | 314385 |
| Total | 509300 | 1482827 | 807897 | 454183 |

Counts include initial inversions and subsequent inverse arithmetic; 96 updates, with 47 warm, 35 cold and 14 unchanged-inverse admissions. Adaptive saves 45.5% of arithmetic versus cold, but always-warm saves 65.7%; adaptive loses overall to always-warm because it rebuilds on multirow changes in larger mixing streams. On ring and forward families the rule improves on both fixed strategies. The negative CBS-08 small-graph result is retained; these new larger streams identify a different regime. The counters exclude bit complexity/gcd costs, array allocation, matrix scans, RHS calculation, certificate checks and actual time. The admission predictor performs 7856 separately counted support reads, excluding changed-row comparison and other bookkeeping. Do not interpret arithmetic reductions as wall-clock speedups or as end-to-end refinement gains.

## 6. Reproduction and scope

From this directory with Node 22:

    node heralded.js > /tmp/cbs09-heralded.json
    diff -u heralded_receipt.json /tmp/cbs09-heralded.json
    node admission.js > /tmp/cbs09-admission.json
    diff -u admission_receipt.json /tmp/cbs09-admission.json

Both scripts use the pinned CBS-08 sibling exact rational kernel; heralded.js also invokes its cyclic refinement engine for the four storage games and safe-root fixture, with an independent restricted-graph certificate checker. Root-specific random oracle enumerates stationary policies and checks their reachable support directly before exact evaluation; it shares the rational matrix kernel. The receipts retain exact resource fractions, checked policies, quantile samples, block certificates, root-elimination layers, analytic frontier regressions and matrix workload counters.

Heralded.lean formalizes six local declarations: closed-support exclusion, stopped-prefix reward and residual bounds, scaled block iteration, and two static-price arithmetic controls. The full winning-set maximality argument, quantum amplitude semantics, stochastic expectation/limit arguments, analytic geometric expectation formulas and matrix-work bound remain manuscript-level with exact computational tests; check hosted Lean logs for actual verification.

CBS-10: move the heralded graph to a bounded-memory multiplexed link controller with explicit time-dependent classical latency, optional discard and finite memory lifetime. Derive joint expected cost/deadline frontier certificates for risk-constrained policies; retain the root-proper pruning and compare cache admission in an actual larger policy/refinement workload, with measured CPU time and bit growth. No hardware, GPU, hidden evaluation or trained model occurred here. No claim of general quantum advantage, physical loss-model verification or new Diophantine result.
