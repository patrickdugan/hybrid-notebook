# TGB-MT17: Nonlinear residual-state memory, weighted instruments, and projective gauge cleanup

**Result.** Extend MT16 from injective linear maps to arbitrary finite classical injections implemented coherently. Exact quantum causality is equivalent to a residual-state fiber condition. The number of residual classes is the sharp perfect coherent memory dimension at every cut. With nonuniform class probabilities, the optimal one-cut approximate fidelity is an explicit weighted subset formula, and the exact variable-width frontier is a finite convex program. A strict example shows that adaptive widths can beat the convex hull of the fixed-width optima. Applied to the pinned complete projective point-addition program, the canonical order-17 streamed point checksum needs 40L ideal qubit-ticks across ten idle cuts, while the raw-coordinate target needs 49L. A native toy canonical accumulator attains all ten optimal widths and clears its scratch. A separate exact bound shows why the original coherent phase gate cannot deliver one scalar register before the other arrives.

## 1. Interface and nonlinear causality

Use the MT16 independent private maximally entangled reference inputs. The target is an isometry W|x>=|f(x)> for an injective map f between finite sets of product labels. Inputs arrive once, and outputs leave at their deadlines, never to be used again. The verifier measures the normalized pure target Choi projector, with all measurement outcomes included and no verifier feedback or postselection. Classical records are free; count every quantum system crossing a positive-duration cut. The mathematical theorems assume instantaneous endpoint operations.

At one cut write the full input as (u,v), past and future, of sizes U,V. The target output is (a(u,v),b(u,v)), early and late. Define a residual class s(u) by equality of the entire late-output function of v. The target is quantum causal at the cut if and only if

    a(u,v)=a(u),
    b(u,v)=b(u',v') iff v=v' and s(u)=s(u').                  (1)

Proof: trace late output on an input matrix unit |u,v><u',v'|. The result is

    1{b(u,v)=b(u',v')} |a(u,v)><a(u',v')|.

Causality means this equals the action of a single early channel on the partial trace over the future input. Diagonal matrix units force independence of a from v. Off-diagonal matrix units with v!=v' force disjoint late-output labels for distinct v, since the displayed early outer product is nonzero. For equal v, equality of b(u,v) and b(u',v) must be independent of v. This is precisely equality of their entire residual functions. Conversely (1) yields the required reduced-channel factorization on every matrix unit, hence on all inputs and references.

Let the nonempty classes have sizes n_s, probabilities p_s=n_s/U, and number R. The map |u> -> |a(u)>|s(u)> is isometric because f is injective. The late map |s,v> -> |b(s,v)> is isometric by (1). The target Choi tensor at this cut has Schmidt decomposition

    Phi = sum_s sqrt(p_s) alpha_s tensor beta_s,
    alpha_s=(1/sqrt(n_s)) sum_{u:s(u)=s} |u,a(u)>,
    beta_s=(1/sqrt(V)) sum_v |v,b(s,v)>.

Both families are orthonormal. In particular the exact perfect memory dimension is R. Unlike MT16's linear case the weights p_s need not be uniform.

### Simultaneous perfect realization at all cuts

Suppose (1) holds at every chronological cut. At each cut retain only the residual class of the arrived input prefix. The transition from (old class, newly arrived inputs) to (outputs due now, new class) is well defined: equivalent old prefixes give identical residual outputs for every continuation. It is injective: if two such pairs produce identical due outputs and equivalent new classes, choose any same remaining continuation. Their entire formerly late output agrees, contradicting injectivity of the old class/future-input map unless both pairs coincide. Thus each transition is a finite classical injection and has a coherent isometric realization, with arbitrary padding allowed. This attains all exact per-cut Schmidt ranks at once. With idle durations Delta_j the exact perfect ideal binary qubit-time is sum_j Delta_j ceil(log2 R_j). No efficient algorithm for computing the residual class of arbitrary nonlinear programs is assumed.

This result identifies a functional state quotient rather than the count of physically materialized intermediate words. For a prescribed local arithmetic update on reachable labels, the necessary and sufficient dimension of a distinguishing garbage register for a reversible embedding is the maximum size of any fiber of the desired output map: orthogonal preimages require orthogonal distinguishing labels, and assigning such labels separately within each fiber attains the bound. Include all actually retained sources and due outputs in the output map when applying this statement. A later reset of that garbage needs an independent coherent cleanup justification.

## 2. Exact nonlinear fixed-cap fidelity at one causal cut

Let p_1>=...>=p_R>0 be the normalized residual weights, and let c be the hard intermediate memory dimension. If c>=R, fidelity one is attainable. Otherwise start k=0 and peel heavy labels while

    p_(k+1)^2 > sum_{i>k} p_i^2/(c-k).

Stop at k<c, and put

    d=c-k,  theta=sqrt(sum_{i>k} p_i^2/d),
    H=sum_{i<=k}p_i+d theta.

The stopping rule is well defined: removing a weight above the current threshold lowers the threshold, and at d=1 the threshold is at least the largest remaining weight. Thus p_i>=theta on the peeled labels and p_i<=theta on the tail.

**The exact maximum unconditional acceptance is H^2.** Equivalently,

    F_max(c) =
      (sum_{i<=k} p_i + sqrt((c-k) sum_{i>k}p_i^2))^2.     (2)

### Upper bound for arbitrary adaptive quantum instruments

Refine the first window into Kraus maps L_h:U -> early output tensor memory, and the second into T_hj:memory tensor V -> late output. All discarded environment indices can be included in the refinement. For fixed h define

    ell_hs = (1/n_s) sum_{u:s(u)=s} (<a(u)| tensor I)L_h|u>,
    (D_hj)_s = (1/V) sum_v <b(s,v)| T_hj (I tensor |v>).

The latter is a row functional on memory. By Jensen and the first-window completeness, sum_h ||ell_hs||^2<=1 for every s. More precisely, the first-window history probability P_h obeys sum_s p_s ||ell_hs||^2<=P_h. The family D_hj is collectively contractive: sum_j D_hj^*D_hj<=I. To see this apply Jensen to the averages over v; for each fixed v the vectors |b(s,v)> are orthogonal, and the second-window instrument is complete.

The contribution of h to target acceptance is sum_j |sum_s p_s (D_hj)_s ell_hs|^2. Choose a unit coefficient vector combining the D_hj that realizes the norm of this scalar amplitude vector. The resulting D_h is a contraction. Write a_hs=||ell_hs||, t_hs=||(D_h)_s||^2. Then 0<=t_hs<=1, sum_s t_hs<=c, and

    F_h <= (sum_s p_s a_hs sqrt(t_hs))^2.

Set beta_s=H p_s on the peeled labels, and beta_s=H p_s^2/theta on the tail. The largest c values of p_s^2/beta_s sum to one: they are p_s/H on the heavy labels and theta/H on the tail. Therefore sum_s p_s^2 t_hs/beta_s<=1. Weighted Cauchy-Schwarz gives F_h<=sum_s beta_s a_hs^2. Sum over h and use completeness; sum_s beta_s=H^2. This proves the upper bound even when early outputs are imperfect, the encoder is non-diagonal, and the late decoder acts jointly on fresh future input and memory.

### Matching coordinate filters

Include every peeled label in each support and choose d distinct tail labels with inclusion probabilities tau_s=p_s^2/theta^2. They are at most one and sum to d; hence they are the marginals of a distribution w_J on d-element subsets. This follows from the integral vertices of {0<=tau<=1, sum tau=d}, or constructively by systematic interval sampling. The verifier uses the latter: concatenate intervals of lengths tau_s in [0,d] and choose a uniform offset in [0,1); select the intervals containing its d integer translates. No interval is selected twice except for irrelevant boundary ties.

For outcome J apply the diagonal filter with amplitude sqrt(w_J) on heavy labels and sqrt(w_J/tau_s) on selected tail labels, zero elsewhere. On supported u deliver a(u) and the orthogonal slot for its class; decode that slot and v to b(s,v) in the second window. These maps are isometric on their supported label domains. Inclusion marginals prove completeness. Each branch's unnormalized target overlap is sqrt(w_J) H, so all outcomes sum to H^2. No verifier feedback or postselection is used.

For uniform p_s, (2) reduces to c/R (clipped to one), as in MT16. For c=1 it is sum_s p_s^2, which can be strictly smaller than the largest Schmidt weight. For a concrete nonlinear map return u in F_17 early and return (v,u^2) late, with an independent future input v. The nine classes have counts (2,2,2,2,2,2,2,2,1). The exact cap-one fidelity is 33/289, cap-eight fidelity 264/289, and cap-nine fidelity one. The cap-eight Schmidt bound alone would be 16/17=272/289.

## 3. Exact one-cut expected-volume program and strict adaptive advantage

For one gap, fix hard binary cap B. Allow all nonempty subsets S of residual classes of size at most 2^B. Introduce nonnegative variables z_(S,s) for s in S with sum_(S contains s) z_(S,s)=1. A diagonal filter uses amplitude sqrt(z_(S,s)), stores the class in |S| slots on that outcome, and otherwise uses the exact early and late maps. Its joint target acceptance and expected width are

    F(z)=sum_S (sum_(s in S) p_s sqrt(z_(S,s)))^2,
    C(z)=sum_S ceil(log2 |S|) sum_(s in S) p_s z_(S,s).        (3)

These formulas give the **exact** fidelity/expected-width frontier, including arbitrary quantum strategies. The function F is concave: expand each square into linear terms and positive geometric means. Cost and completeness constraints are linear. For a specified target minimize C subject to F>=target and the constraints. Equivalently use rotated second-order cones for variables w_(S,s,t)<=sqrt(z_(S,s)z_(S,t)). The program may have exponentially many subsets.

Proof of necessity and tightness: use the upper-bound reduction in Section 2 for each h, now with its actual width b_h and c_h<=2^b_h. Decompose t_h into a convex mixture of indicator vectors of subsets of size <=c_h, including the empty subset if needed, with weights w_J. For t_hs>0 set z_(h,J,s)=w_J a_hs^2/t_hs when s belongs to J. These masses sum to a_hs^2 at each such s. By Jensen in the subset distribution,

    sum_J (sum_(s in J) p_s sqrt(z_(h,J,s)))^2
      >= (sum_s p_s a_hs sqrt(t_hs))^2.

Their width cost is at most b_h sum_s p_s a_hs^2<=b_h P_h. Fill missing completeness mass at each s with a singleton filter of width zero. Merge identical subsets across histories by adding their z masses; Cauchy-Schwarz on the cross terms shows this can only increase F. The result is a feasible instance of (3) dominating the original strategy. Sufficiency is the direct diagonal filter construction. For a gap of length L with no external events, multiply C by L. If arbitrary intra-gap operations and variable width are allowed, the same lower bound applies at each cut in that gap with the same arrival/output split and unconditional final acceptance. Integrate; a preselected constant-width-per-outcome filter attains the program.

### A strict counterexample to simply mixing fixed-width optima

Take three class weights (8/10,1/10,1/10), e.g. return an input of size ten early and later return an independent fresh input and a three-valued function of the first input having fibers 8,1,1. Hard cap one binary qubit (c<=2). By (2),

    F(0 qubits)=33/50,
    F(1 qubit)=33/50+4 sqrt(2)/25.

To attain target 37/50, independent mixtures of those two fixed-profile optimal policies need width sqrt(2)/4. Instead use two pair filters {heavy,low_1} and {heavy,low_2}, each with z_heavy=sqrt(2)/16 and z_low=sqrt(2)/2. Fill unused masses with singleton filters. In each pair the product of the two z values is 1/16; hence the additional cross term is 1/25. The target is attained at expected width sqrt(2)/5. This is exactly optimal: for any pair {i,j}, its cross term is at most sqrt(p_i p_j)(p_i z_i+p_j z_j) by AM-GM. The largest such coefficient is sqrt(2)/5, so the required improvement 2/25 demands cost at least sqrt(2)/5. There is also a purely rational-mass feasible witness using just {heavy,low_1} with z=(1/4,1), at cost 3/10 and fidelity 37/50. The exact adaptive optimum is 20% below the independent fixed-policy hull. This differs from the uniform linear and independent-Bell cases; their branchwise flat-spectrum argument remains valid under their own contracts.

## 4. Actual complete projective arithmetic: residual quotient and cleanup

Source: the exact RCB_PROGRAM of the pinned repository file research/tensor_geometry/tg04_qpeak/projective_phase.py at 7f40c52d9a1e7a757e645dd31d0a3a5efdc50786, blob f4870572a4c842156ee1d0b86e33f83ea2f11720. The checker extracts and embeds its forty field assignments. It independently computes affine addition, validates the complete homogeneous point outputs, and checks syntactically that every output polynomial has bidegree (2,2) in the two projective input triples. Hence for valid nonzero projective scales lambda,mu,

    RCB(lambda P,mu Q)=lambda^2 mu^2 RCB(P,Q).

The three source curves have full prime order (p,q)=(7,11),(7,13),(11,17). All 579 canonical point pairs and 39,340 scaled pairs agree exactly with the independent affine group law and the scaling identity.

For the order-17 curve y^2=x^3+2x+4 over F_11 use public points P=(0,2), Q=(8,9). Generate the five public doubles of each by affine addition. No discrete-log relation is an input to the new accumulator or to the RCB path replay. The audit is explicitly different from the original phase-only circuit: ten independent input bits arrive little endian (five for P, then five for Q), each bit is returned immediately, and after the last idle interval the verifier receives the point checksum. All 1024 binary strings are in this audit, including scalar integers 17..31 interpreted by group addition, rather than a restricted correlated uniform scalar register. Starting from canonical infinity (0,1,0), use all ten RCB steps, including control-zero selected identity. This chooses the non-specialized first-step convention of the pinned program.

For a canonical group-output target, past histories are equivalent exactly when their partial group points agree, by cancellation in the group and the presence of the returned future input bits. For a raw-projective final-output target, let the current raw triple be lambda times its canonical homogeneous representative. If k additions remain, every future suffix multiplies the original gauge contribution by lambda^(2^k), with a common nonzero factor determined by the point and suffix. Thus the residual class is exactly

    (canonical point, lambda^(2^k)).

Equal canonical points with equal powered gauge give identical raw suffix functions. Unequal canonical points stay unequal under any fixed future group translation, and unequal powered gauges at the same point yield distinct raw triples for every fixed suffix. This also establishes causal fiber condition (1) for these raw-output targets when all original bits are returned. The checker independently compares all 11,264 prefix/suffix evaluations and checks injectivity of these classes for each fixed suffix.

| After bit | Canonical states | Raw materialized triples | Raw final residual states | Canonical width | Raw residual width |
|---:|---:|---:|---:|---:|---:|
| 1 | 2 | 2 | 2 | 1 | 1 |
| 2 | 4 | 4 | 4 | 2 | 2 |
| 3 | 8 | 8 | 8 | 3 | 3 |
| 4 | 16 | 16 | 16 | 4 | 4 |
| 5 | 17 | 31 | 29 | 5 | 5 |
| 6 | 17 | 53 | 48 | 5 | 6 |
| 7 | 17 | 76 | 68 | 5 | 7 |
| 8 | 17 | 110 | 84 | 5 | 7 |
| 9 | 17 | 124 | 85 | 5 | 7 |
| 10 | 17 | 125 | 125 | 5 | 7 |

The exact ideal residence width sums for ten equal idle intervals are 40 for canonical output and 49 for raw final output. The materialized raw support widths also happen to sum to 49, despite their larger state counts at several cuts. These are different target channels. The result quantifies the cost of insisting on the additional gauge information, not an implementation that magically erases an already materialized raw state.

### Uncomputation obstruction

For each step the checker enumerates every reachable raw input triple and control bit. It records the fiber of (control,new raw triple) and finds size-two collisions beginning at step 6. The counts of unordered collided pairs are 4,10,16,52,78 at steps 6 through 10. The bidegree explains this: opposite scales have identical squares. Thus retaining just the updated raw triple and the control cannot give a clean in-place unitary on those reachable raw states. One additional distinguishing binary bit is necessary and sufficient for an abstract reversible embedding of each of these individual local updates. Further erasure must be justified. The pinned source's rcb_step computes a fresh target while preserving source and control, so this obstruction is consistent with its explicit inverse interface.

After bit ten, ten different gauges occur for some one canonical point. Immediate clean local canonicalization of the fully materialized raw label, with earlier bits unavailable, needs a distinguishing register of dimension at least ten (four binary bits). A compiler that maintains the canonical quotient from the beginning avoids creating that garbage.

If an orthogonal classical record of the raw scale is leaked, the private input reference is restricted to its corresponding prefix fiber in every refined branch. For a target that otherwise performs the exact canonical map, this dephasing alone gives fidelity sum_g Pr(g)^2. It is an upper bound on any later recovery that cannot coherently erase the leaked record: normalized branches have overlap at most their target reference-fiber mass. Equality holds for the ideal otherwise-exact target with only that dephasing. This does not say that a particular noisy cleanup circuit attains the bound. The final raw gauge histogram in increasing scale order is (92,110,94,100,100,106,101,118,94,109); the upper bound is 52739/524288, about 0.10059. This distinguishes measuring a path-dependent gauge from reversible cleanup.

## 5. Native rank-optimal canonical point accumulator

The finite compiler maintains canonical group points, using only their public affine translations and reversible basis permutations. Before saturation, encode the reachable prefix group-point set in ceil(log2 R_j) bits using sorted canonical compressed coordinates; upon saturation encode directly as x+16*[chi(y)=-1], infinity=11. At each event, for control zero/one separately extend the injective transition on reachable old codes to a full permutation of the new padded memory domain. Synthesize its cycles by anchor transpositions, shortest enumerated Gray paths for each swap, negative controls, and a clean AND chain for multiple controls. Newly allocated state bits start zero. Return the incoming control unchanged. All scratch is zero at each boundary; the final five-bit register is already in the required canonical encoding. This is an explicit implementation, not a minimal gate-count claim.

Use the MT16 source arithmetic clock, one tick per native X/CX/CCX, not MT15's arbitrary-angle clock. Every allocated event wire is conservatively charged through the full event. The replay exhausts all padded local inputs with clean scratch as well as the valid transition columns. The complete sequence is independently replayed on all 1024 input-bit histories, with exact basis output and scratch checks. Thus it identifies the ideal coherent action on their linear span. At its ten idle cuts the exact optimal widths are (1,2,3,4,5,5,5,5,5,5). The peak allocation during the finite gates is nine binary wires, endpoint duration 4,850 ticks, and endpoint volume 42,429 qubit-ticks. With ten idle intervals each of length L, its total volume is 42429+40L and duration is 4850+10L. At a given cut the residence width is the proven minimum; gate synthesis and endpoint scratch are not optimized globally.

This is a tiny public-table compiler: it enumerates reachable group labels to synthesize the permutations. Classical preprocessing is not polynomial in the bit length for arbitrary cryptographic fields. It uses public points and direct point addition, without using a disclosed scalar relation, but cannot be interpreted as a discrete-log algorithm. Nor is this checksum interface an improvement of the original RCB point-macro checkpoint graph. The original phase channel keeps different registers and has different delivery obligations.

## 6. Phase-only arithmetic has a stronger early-delivery obstruction

For comparison with the original toy phase oracle, consider a two-window diagonal target

    |u,v> -> g(u+d v)|u,v>,

over Z_q with d invertible and |g|=1. Force the u output to leave before v arrives. Let alpha_v=(1/sqrt(q)) sum_u g(u+dv)|u,u>. After tracing the late output the target Choi support projector is sum_v |alpha_v><alpha_v| tensor |v><v| on the early reference/output and future reference. In any causal process the marginal there is sigma tensor I/q. Therefore acceptance is at most

    lambda_max((1/q) sum_v |alpha_v><alpha_v|).

The operator is circulant on the q-dimensional matched-label subspace. Fourier diagonalization gives eigenvalues |sum_j g(j) exp(-2 pi i k j/q)|^2/q^2. The maximum is attained by local diagonal phase gates with phases exp(2 pi i k u/q) and exp(2 pi i k d v/q), so **this is the exact acceptance ceiling for every memory cap, even unlimited**, with zero retained quantum memory sufficient to attain it. This is a full Choi-target result for the early-delivery contract, not a bound on sampling a known terminal law.

For the pinned order-17 Legendre character g (infinity sign +1), the independent affine replay gives cyclic autocorrelation numerators (17,5,1,-3,-3,-3,1,-3,-3,-3,-3,1,-3,-3,1,5). The verifier uses exact rational Machin pi bounds and alternating cosine Taylor bounds to enclose each Fourier weight

    lambda_k=(17+2 sum_{j=1}^8 autocorr_j cos(2 pi k j/17))/289.

It certifies strict maximum at k=1,16, with 0.124603978 <= lambda_max <= 0.124603979. Thus early delivery of the first scalar is incompatible with high-fidelity realization of the coherent phase target regardless of auxiliary workspace. A scalar register retained until all dependent inputs have arrived is a different schedule; the result does not rule out that schedule or a Shor Fourier experiment. For this toy example the attaining product phase uses the fixture's given d=3. The theorem has no application to finding an unknown discrete log.

## 7. Verification and reproducibility

The package contains verify.js, the exact receipt, and the complete native gate list. No packages are required; use Node.js >=18:

    node verify.js > replay.json
    cmp receipt.json replay.json
    node verify.js --gates > replay_gates.json
    cmp native_gates.json replay_gates.json

The checks include:

- 21,264 injective nonlinear two-window maps, with independent matrix-unit causality tests; 304 causal, 1,504 classically triangular yet noncausal, 288 causal maps with nonuniform residual weights.
- 507 distinct integer histograms (including all integer partitions through total 14), 2,547 cap certificates, 10,517 systematic subset cases, and 15,661 filter-mass checks. Verify the radical formula lies within the Schmidt bound, and the uniform and singleton specializations.
- 150 randomly generated causal nonlinear streaming injections, 596 cuts and 1,859 exact residual transition checks.
- All RCB canonical/gauge pairs, 1,024 full paths and 11,264 prefix/suffix evaluations, plus the pointwise suffix-separation checks.
- 444 native padded transition checks, 232 valid transition columns, 10,240 full-path steps, and certified Fourier weight intervals.

The main exact proof is mathematical; the verifier exercises finite consequences and arithmetic identities, not a formal Lean kernel. The initial tests and fetched-source replay execute in isolated V8. No GPU or QPU, gate-angle or noise estimate, or original phase-circuit gate replay is claimed. Parent MT16 push and PR CI passed.

Parent MT16: c9c7305b3fd3642ee13a4add3bfa7f49cdeadff8. RCB source pin as above; the MT16 report pins the original supplied Spectral-spacetime.pdf and its order-17 fixture. All other deductions are new within this research notebook; no independent external priority claim. Approximate multicut nonlinear optimization, scalable reversible quotient synthesis without enumerating group points, original arithmetic checkpoint workspace bounds, hardware/fault-tolerant costs and Lean verification remain open.
