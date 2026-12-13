# TGB-19: spectral heralding and charged prefixes

Parent: TGB-18 at 003d70de267eef8955b6d997bc9a3f7475b57963. Its source archive was re-extracted, all five manifest entries checked and all ten Python tests passed. TGB-19 is a standalone exact CPU study. All link and time costs are declared synthetic resource units.

## 1. Branchwise spectral floor

Fix sites, a uniform input/output interface, and an exact nonzero linear target T. Each accepted refined Kraus map is c_h T. A branch's message schedule and ledger are determined by its classical history. Give each input a full-rank local reference at its own initial site, use a product of local maximally entangled pairs, and keep the references at those sites. The pure target tensor J(T) is the resulting unnormalized Choi vector grouped by site. Every nonzero accepted map produces a scalar multiple of J(T), also on reference-extended input. This certifies that history's schedule even when its probability is evaluated on a different input.

Let F be any Strassen spectral point on tensors at these sites, and E_ij(d) the unnormalized d-level shared label between i and j, with trivial legs elsewhere. A d-dimensional transmission can algebraically be replaced by tensoring with E_ij(d) and contracting the sent leg against its first index at i. This is a restriction identity, not a free physical teleportation protocol. Refined local measurements and classical control are local linear maps once the history is fixed. If an exact pure target has residual environment, contract the environment against a product of local covectors with nonzero overlap, obtaining the target up to scalar. Therefore

    log2 F(J(T)) <= log2 F(S_initial) + sum_messages log2 F(E_ij(d)).

Local reference pairs alone form a product across the sites and have spectral value one. Nonzero scalar multiplication does not affect F. Preshared nonlocal resources S_initial must be included or charged separately. The argument uses monotonicity and multiplicativity; no new spectral point is constructed here. Flattening rank yields the familiar log-rank cut constraint. Invoking the Euclidean price theorem of OpenAI (Nov 24 2026), with its stated normalization and hypotheses, gives the branchwise distance floor H(J(T)) when there is no preshared nonlocal resource. A d-level wire costs length*log2(d). At speed at most v with a counted quantum subsystem throughout flight, transit qubit-time is at least distance work/v. This does not bound other live storage, gate count or latency independently. The Euclidean theorem is imported, not reproved.

For exact proportional Kraus maps completeness gives alpha*T^*T <= I, where alpha=sum_h |c_h|^2. On a fixed input rho the success cap is p*=Tr(T^*T rho)/||T||_op^2. On a worst singular-vector input of a full-column-rank (possibly rectangular) T it is 1/kappa(T)^2. This probability bound also applies when the input is reproduced across retries and the chosen instrument varies with prior classical history, provided every conditional trial implements the same exact uniform target. Reference-assisted structural floors apply to all nonzero accepted history schedules; the cost ledger must not silently change with hidden input data.

## 2. Prefix theorem (including adaptive capped retries)

Let N count started trials, D be the indicator of eventual delivery (at most one), and C_total a nonnegative additive cost. Suppose each started trial costs at least a, each successful trial costs at least s, and each conditional trial success probability is <= p*, with 0<p*<=1. The protocol may stop or vary its trial strategy based on past history, but must receive a fresh input satisfying the same contract and must charge each attempt. Then

    E[D] <= p* E[N],
    C_total >= a*N + max(0,s-a)*D,
    E[C_total]/E[D] >= a/p* + max(0,s-a)   (E[D]>0).

The first inequality sums the conditional success probability over reached trials; nonnegative terms permit Tonelli. The second holds pointwise. For iid until-success trials the bound is attained by charging exactly a on failure and max(a,s) on success, at success probability p*. A finite cap leaves the ratio of population expected cost to delivery probability unchanged for that attaining iid model. This is not the conditional expected cost of runs that deliver. If the prefix and success floor refer to disjoint resources, their costs may instead be added as a/p*+s. Peak memory is not additive. Unknown single-copy inputs consumed on failure cannot simply be retried.

In particular with s=H(J(T))/v and a mandatory transit prefix a<=s, the worst-input floor for the charged flight volume is a*kappa(T)^2+s-a. The naive s*kappa(T)^2 bound fails if the herald can occur before the expensive transmission. If a=0, the guaranteed flight volume per delivery is s alone. This is a joint timing/spectrum/norm bound; multiplying independent rank and probability bounds without a timing assumption would be invalid.

## 3. Three-site exact counterexample and attaining schedules

Sites A=(0,0), B=(3,0), C=(0,4); lengths AB=3, AC=4, BC=5. The exact target is T|0>=|000>, T|1>=epsilon|111>, 0<epsilon<=1. Its singular values are 1 and epsilon. Group the local input reference with the A output; J(T) has effective GHZ coefficients 1, epsilon and is locally invertibly equivalent to the shared binary label. Every nontrivial cut has rank two. The Euclidean shared-label price is half the perimeter, 6. Equivalently half of each singleton-cut constraint gives a distance bound 6. On this discrete graph any successful branch's quantum message graph must connect all three sites (otherwise a separating cut has rank one). With indivisible binary wires and no preshared entanglement the sharper floor is 7, attained by AB and AC.

Write t=epsilon^2, delta=population of |0> in the input, p=delta+(1-delta)*t. Apply diag(1,epsilon) at A, using the complementary failure map diag(0,sqrt(1-t)). Locally fan out with CNOTs and send the two leaf qubits; choose the filter position before either send, between the sends, or after both. All three success maps are T, verified on both columns and hence on arbitrary reference extensions. Rejection cost equals the already-sent distance, success cost is 7. In each case the prefix lower bound is attained for flight cost. At speed one, the same figures are in-flight qubit-ticks. Gate work, filter implementation, input regeneration, local waiting, reset and classical signaling have not been priced here.

| Herald position | Mandatory prefix a | Worst p at epsilon=1/4 | Expected flight cost per delivery |
|---|---:|---:|---:|
| Before AB | 0 | 1/16 | 7 |
| Between AB and AC | 3 | 1/16 | 52 |
| After AC | 7 | 1/16 | 112 |

These are explicit schedules, not a global optimality claim over unpriced resources. The first attains the discrete cut floor for flight alone. The other two are optimal in their stipulated prefix classes. No change to the exact Choi tensor, condition number or physical layout is involved.

## 4. A probability-sensitive exact link theorem

The preceding F is projective and cannot distinguish all link strengths. A second result couples the target norm to the actual Schmidt spectrum. Let Alice and Bob share exactly one pure qubit pair sqrt(1-b)|00>+sqrt(b)|11>, 0<=b<=1/2, consumed per trial. Allow arbitrary local quantum operations and classical communication, with no other nonlocal resource or further quantum messages. Alice has an arbitrary input qubit (reference may be retained); Bob must implement accepted map T=diag(1,epsilon) up to scalar, where t=epsilon^2>0. Then the exact optimum is

    alpha_max = min(1, b*(1+t)/t),
    p_worst_max = t*alpha_max = min(t, b*(1+t)).

Proof of upper bound: use a locally purified input with population delta=t/(1+t) of |0>. The accepted reference-output pair is maximally entangled because delta=t*(1-delta). Its unnormalized squared norm before alpha is 2*t/(1+t). The smaller Schmidt probability of the initial cross-site pure state is b. For pure Schmidt rank at most two, the smaller Schmidt probability is nonincreasing on average under LOCC (Vidal's tail monotone). In one measurement this follows by concavity of the minimum eigenvalue on the unmeasured side's at-most-two-dimensional support, since the average reduced state is unchanged; iterate and refine discarded registers. Every accepted branch has a pure rank-two target; any residual state can be locally projected out. Thus alpha*t/(1+t)<=b. Completeness also gives alpha<=1.

Attainment: perform a standard Bell measurement, communicate the two bits, and apply X then Z corrections at Bob. The two phase outcomes for shift 0 have corrected unnormalized diagonal amplitudes (sqrt(1-b),sqrt(b))/sqrt(2); shift 1 swaps the diagonal. For shift 0 set c0=min(1-b,b/t), for shift 1 set c1=min(b,(1-b)/t)=b. Bob applies the diagonal contraction with entries sqrt(c_shift/lambda0), sqrt(c_shift*t/lambda1), where lambda0,lambda1 are the corresponding link weights. Set a ratio to zero on a zero-weight component when c_shift=0, and reject that outcome. Each of the two phase outcomes per shift then has accepted Kraus map sqrt(c_shift/2) T. Completing each contraction locally gives a valid instrument. The sum of squared scalar coefficients is c0+c1=min(1,b*(1+t)/t), attaining the upper bound. The exact rational checker enumerates the Bell paths, verifies phases and squared amplitudes on both input columns, and checks completion. The proof applies to arbitrary LOCC on the stipulated one-pair resource; the checker tests the attaining protocol, not an enumeration of all LOCC.

When epsilon=1 this is conclusive teleportation with success 2b. When b>=t/(1+t), the link suffices to reach the unrestricted filter bound. For every 0<b<=1/2 the rank of the shared pair stays two. The probabilities still vary with b. If each fresh pair costs three in-flight qubit-ticks before the input operation, then at epsilon=1/4:

| b | Maximum worst-input success | Expected trials | Charged link flight per delivery |
|---|---:|---:|---:|
| 1/256 | 17/4096 | 4096/17 | 12288/17 |
| 1/64 | 17/1024 | 1024/17 | 3072/17 |
| 1/17 | 1/16 | 16 | 48 |
| 1/2 | 1/16 | 16 | 48 |

Local filter followed by direct transmission, when permitted, needs three flight ticks per delivery; it changes the interface by allowing quantum communication after the herald. This comparison prices neither link preparation gates nor Bob's local filters, and assumes fresh links and reproducible input. A pre-existing link has zero new flight cost unless its consumption is charged. The result does not cover resource reuse, mixed links, higher-dimensional optimal LOCC, approximate accepted maps or coherent amplification.

## 5. Reproduce and scope

Python 3.11+, standard library: `python study.py -v`; `sha256sum -c SHA256SUMS`. `python study.py --write` regenerates receipt.json. Nine tests pass, including 5,100 link/filter pairs, 19,500 balancing comparisons, 1,632 GHZ prefix/input cases, all eight graph masks, 192 nonzero rank checks and 96 finite-cap cases. TGB-18's ten tests also passed separately. The Lean file gives candidate denominator-cleared algebra lemmas for the prefix identity and the balancing inequality. Lean 4.35.0 was unavailable locally; these lemmas are unverified. Neither the general spectral theorem nor the LOCC theorem is Lean-formalized. The compiler is unchanged; there are no QPU runs or measured hardware speedups. The mathematical results are derived for these explicit contracts, without a claim of priority.

References:
- Christandl, Vrana, Zuiddam, Universal points in the asymptotic spectrum of tensors, arXiv:1709.07851 (restriction and spectral point axioms).
- OpenAI, Euclidean geometry in the asymptotic spectrum of tensors, Nov 24 2026 edition, Theorem 1.1 and triangle mean width, https://github.com/openai/math/tree/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026 (imported Euclidean price theorem).
- Vidal, Entanglement of pure states for a single copy, arXiv:quant-ph/9902033, DOI 10.1103/PhysRevLett.83.1046 (LOCC tail monotones).
