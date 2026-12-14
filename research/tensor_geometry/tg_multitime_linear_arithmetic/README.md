# TGB-MT16: Linear arithmetic dependencies, quantum causality, and exact checksum memory

**Result.** This study moves from independent identity-reference ports to coherent linear arithmetic with shared output dependencies. It gives a cutwise causality criterion and exact perfect memory rank, a causal Weyl realization of the arbitrary-cap tensor optimization, an exact two-window fidelity formula including a noncausal-target penalty, and an explicit multicut solution for streaming checksums. The order-17 checksum instance has exact idle width five. Its native gate list and a separate known-relation phase-oracle control have been exhaustively replayed on binary basis inputs. These are logical results; the known-relation control is not an ECDLP algorithm.

## 1. Contract and cut rank

Use a prime field F_q, n input qudits, and m output qudits. The linear map M:F_q^n -> F_q^m is injective. The target channel is the isometry W_M|x> = |Mx>. Each input arrives once, entangled with an independent private reference. Each output is delivered once and unavailable thereafter. The verifier tests the normalized pure target Choi tensor Phi_M = q^(-n/2) sum_x |x>|Mx>. The acceptance is unconditional; all measurement histories count. The device cannot access the verifier's references or returned outputs, and no verifier feedback or postselection is used. Classical history is free. A hard dimension cap at a temporal cut includes all retained quantum systems, including persistent entangled resources. Endpoint operations are instantaneous for the rank and fidelity theorems.

At a cut, split inputs into past u of length p and future v of length n-p, and outputs into past and future rows. Write

    Mx = (Au+Bv, Cu+Dv).

Let r_B=rank(B), r_C=rank(C), over F_q. The cut Schmidt rank of Phi_M is

    R_cut = q^(r_B+r_C),

and the nonzero Schmidt coefficients all equal 1/sqrt(R_cut).

Proof: the full graph of M is an n-dimensional linear subspace in the past/future coordinate space. The kernels of its two projections have dimensions n-p-r_B and p-r_C, respectively, and intersect only at zero. Quotient by their direct sum. Each coset gives a complete rectangle of left/right label pairs, with q^(p-r_C) distinct left labels and q^(n-p-r_B) distinct right labels. Distinct cosets have disjoint left and right supports. The normalized graph tensor is the sum of the uniform rank-one vectors of these equally sized rectangles. There are exactly q^(r_B+r_C) rectangles. This proves the flat spectrum.

Every pure refined branch of a physical protocol with intermediate memory cap c has cut rank at most c, regardless of classical history. The squared overlap with a normalized flat-rank R_cut target is at most min(1,c/R_cut), by the Schmidt singular-value bound. Averaging preserves this upper bound. It is valid even when the target itself is incompatible with the causal schedule.

## 2. Quantum causality is stronger than the classical dependency test

At a given cut the target output marginal is independent of future inputs, as a quantum channel, exactly when

    B = 0, rank(D) = n-p, im(C) intersect im(D) = {0}.

For injective M the second condition follows from B=0. To prove the statement, trace the late output on a matrix unit |u,v><u',v'|. The result is

    1{C(u-u')+D(v-v')=0} |Au+Bv><Au'+Bv'|.

Basis inputs force B=0 if the early output cannot depend on v. If the images of C and D have a nonzero intersection, one can choose v != v' and u,u' to cancel the future difference. Then the displayed early matrix element is nonzero although the partial trace of the input matrix unit over v vanishes. Conversely, with disjoint images and D injective, the indicator is exactly the product of 1{v=v'} and 1{Cu=Cu'}. The remaining early matrix element depends only on u,u'. This proves the criterion.

If the condition holds at every inter-event cut, the exact target has a causal linear state-space realization. Store just the past-input contribution to the not-yet-delivered outputs:

    s_j = C_j u in im(C_j).

At the next event add the contributions of the newly arrived inputs to the old future-output vector. Extract the outputs due at that event and retain the contribution vector to the remaining outputs. This transition is well defined because later inputs have zero coefficients in outputs already due. It is injective in (s_j, fresh inputs): the fresh columns are independent and their span is disjoint from im(C_j) by the criterion at the preceding cut. Therefore the transition is a linear isometry on valid labels. Choose a coordinate basis of each image and implement the injective transition by a reversible linear extension (or padded finite isometry). Simultaneous arrivals and deliveries can be processed as one event with arrivals first. The initial and final memories are empty.

Thus the minimum perfect coherent dimension at every positive-duration cut is exactly q^rank(C_j), and the ideal binary residence width is ceil(log2(q^rank(C_j))). The construction attains all the cuts simultaneously. For cut durations Delta_j the exact perfect ideal qubit-time is their width-weighted sum. Endpoint scratch and gates are separate costs. This theorem does not imply that a prescribed reversible pebbling graph or a particular arithmetic representation achieves the optimum.

## 3. Causal Weyl covariance and variational equivalence

The same criterion permits extension of MT06's arbitrary-tensor-train realization from independent identity targets to this entangling linear arithmetic target.

For input i choose a recovery vector lambda_i on the output coordinates, supported only on outputs delivered at or after its arrival, satisfying lambda_i^T M = e_i^T. Such a vector exists: at the preceding cut define a linear functional on im(C)+im(D) that kills the old contribution and selects the relevant independent future column; extend it on the remaining output space. Set its earlier coordinates to zero. Also M_ki=0 on outputs earlier than input i.

Write input Weyls as X(a)Z(b) for shift a and phase label b. On the target image, they propagate to product output Weyls with shift M a and phase label sum_i b_i lambda_i:

    W_M X(a)Z(b) = X(Ma) Z(sum_i b_i lambda_i) W_M.

Both parts of the correction on any output depend only on inputs that have already arrived. This removes the potential need for a future twirl outcome when an early output is due.

Take any normalized chronological tensor train satisfying the hard cut caps and put it into an isometric canonical form. As in MT06, an arrival isometry has slices A_y and sum_y A_y^* A_y=I on the incoming memory. With K=sum_y A_y <y| and a uniform q^2-element Weyl design, use arrival Kraus operators sqrt(q/q^2) K(I tensor U_g). The design identity gives completeness. On a normalized private Bell input the outcome is uniform and the reference leg is transformed by U_g^T. Apply the propagated inverse output Weyl just before each delivery. It fixes the target overlap because of the covariance equation above. The normalized tensor orbit has the same overlap in every history, and uses the same chronological ranks. This proves physical attainability of the tensor-train optimum, while pure-branch factorization proves the reverse inequality.

For every causal linear M the exact fixed-profile fidelity is therefore

    max_{normalized psi with rank_j(psi)<=c_j} |<Phi_M,psi>|^2.

This is a variational equality, not an efficient general multicut solver. The output correction theorem is specific to causal linear targets. It does not license a Weyl correction that depends on an input which has not yet arrived.

## 4. Exact two-window fidelity including a causality defect

Consider two windows with one intervening cut. Assume B=0 and M injective. Put

    r = rank(C),
    t = dim(im(C) intersect im(D)).

For every integer cap c>=1 the exact optimal acceptance, including arbitrary adaptive instruments and free classical records, is

    F_max(c) = min(c, q^(r-t)) / q^r.

The rank bound from Section 1 gives min(1,c/q^r). A second, independent causality ceiling is q^(-t). For its proof let z range over im(C)+im(D) and write the normalized target as a sum of equal-amplitude terms grouped by the late output z. Define alpha_s as the normalized uniform superposition of |u,Au> over the q^(p-r) inputs satisfying Cu=s. For fixed z, the corresponding normalized vector on the early references/output and the future references is

    chi_z = q^(-t/2) sum_{s: z-s in im(D)} alpha_s tensor |v_z(s)>,

where v_z(s) is unique by injectivity of D. There are q^t values of s, and the vectors chi_z for distinct z are orthogonal. Each s occurs in q^(n-p) different z. If P_T is the support projector of the target reduced state after tracing the late output, then

    Tr_future_reference P_T = q^(n-p-t) sum_s |alpha_s><alpha_s|.

The actual causal process has marginal sigma_(past refs,early output) tensor I_future_ref/q^(n-p), irrespective of its memory cap. Its global target projector is upper bounded by P_T tensor I_late_output. Consequently its acceptance is at most q^(-t). This argument uses the unconditional causal marginal, and does not assume a causality ceiling on every postselected branch.

To attain the smaller bound, choose a direct-sum complement H of im(C) intersect im(D) in im(C). Write Cu=s0+s1 with s0 in H and s1 in the intersection. Measure s1, store it classically, and encode s0 with a translated coordinate subset of size k=min(c,q^(r-t)). In any fixed enumeration of the q^(r-t) possible s0 values, use all cyclic translates of a k-element interval, with Kraus amplitude 1/sqrt(k) on each supported value. Each value occurs in exactly k translates, proving completeness. Deliver Au and the compressed s0 slot at the early window. The map from supported u to (Au,slot) is injective because M is injective. At the late window, decode and deliver s0+s1+Dv. Its dependence on (slot,v) is injective because H intersects im(D) trivially. Every refined Kraus branch has the target action restricted to k q^(p-r) q^(n-p) full input labels, giving conditional Bell acceptance k/q^r. All outcomes count. This proves exactness.

**Order-17 example:** a generalized SUM with early control output,

    |u,v> -> |u,u+v>,

where u must be delivered before v arrives, has B=0, r=1, t=1. Its acceptance is at most 1/17 even with unlimited memory, attained by measuring u and adding the classical label later. The cut rank is 17; the missing quantum causality constraint is essential. This is the coherent backaction obstruction of a classically feed-forward arithmetic specification.

With an extra returned copy of the late input,

    |u,v> -> |u,v,u+3v>,

deliver u early, v and the checksum late. Here r=1,t=0, and F_max(c)=min(c,17)/17. The actual input port is forwarded; no cloning of an unknown state is assumed.

The theorem is for B=0. The optimal approximation for a nonzero future-to-past block B is outside this study.

## 5. Exact multicut streaming checksum frontier

Let the independently supplied x_i in F_q be returned at their own arrival windows, in chronological order. At the end deliver the coherent checksum vector Sx, with S any matrix over F_q. The full target is an injection because all input ports are returned. Denote r_i=rank of the first i columns of S, r=rank(S). Allow c_i>=1 memory dimensions at the idle cuts after those immediate returns and before the final checksum delivery. These ranks are nondecreasing. Each cut is causal and has flat Schmidt rank q^r_i.

The exact fixed-profile acceptance is

    F_max(c_1,...,c_n) = min(1, min_i c_i/q^r_i).

Proof of attainability: choose a basis of im(S) greedily in column-arrival order and let h_i in F_q^r be the coordinates of column i. The first i columns span exactly the first r_i basis coordinates. Apply the Fourier transform on the final checksum's r-dimensional image. With a consistent Fourier sign convention, the target is

    q^(-r/2) sum_{lambda in F_q^r}
       [tensor_i q^(-1/2) sum_{x_i} omega^(lambda.h_i x_i) |x_i,x_i>]
       tensor |hat_lambda>.

Choose the first K=min(q^r,min_i c_i q^(r-r_i)) frequency labels in lexicographic order, with the newest coordinate varying fastest. Their prefix restrictions number exactly ceil(K/q^(r-r_i)). Restrict the sum to those labels and renormalize by 1/sqrt(K). The squared overlap with the original target is K/q^r. Its temporal rank after i is the number of distinct frequency prefixes: the corresponding earlier vectors are orthogonal because the past columns span the prefix, and different final frequency labels are orthogonal. Thus it fits every cap. Equivalently, implement directly by preparing frequency coordinates as they first become needed, with conditional amplitudes equal to the square roots of the ratios of their suffix completion counts. Apply the controlled phase using the actual incoming x_i and return that same input. The amplitude ratios telescope to a uniform superposition of the K chosen labels. Only distinct needed prefixes are stored. At the end map lambda isometrically to the Fourier basis of the image of S. This is a deterministic isometry, and the causal twirl theorem also ensures attainability.

With binary hard caps b_i and durations Delta_i, the exact optimal expected ideal qubit-time is the lower convex envelope of the fixed-profile points

    ( min(1,min_i 2^b_i/q^r_i), sum_i Delta_i b_i ),

where all admissible smaller integer profiles are included. To prove necessity, refine any protocol to pure branches. Replace each branch by the exact fixed-profile realization for its own cut ranks rounded up to binary wires, clipped at full q^r_i. Its fidelity is at least that branch's fidelity by the flat-cut rank bounds; its residence cost is no greater. An independent classical mixture of profiles achieves the resulting envelope. Equivalently for a target fidelity p, the deterministic minimum width at cut i is ceil(log2(max(1,ceil(p q^r_i)))) and it is feasible precisely when the hard cap permits it. This formula reduces the envelope calculation to finitely many scalar breakpoints rather than a search over exponentially many profiles. Widths above full q^r_i are unnecessary for this checksum class.

For two order-17 scalar contributions with weights 1 and 3, r_i=(1,1). With equal idle durations L, the exact perfect residence volume is 10L and the mean frontier has vertices (1/17,0), (16/17,8L), (1,10L). At target 999/1000 the exact minimum expected residence volume is (4983/500)L=9.966L, with peak allowed five wires. A four-wire hard cap at either cut limits acceptance to 16/17.

A rank-three example has six columns with rank growth (1,1,2,2,3,3), for instance columns e1,e1,e2,e1+e2,e3,e1+e2+e3. Its exact binary widths for perfect transmission are (5,5,9,9,13,13) rather than allocating three independent padded accumulators from their first use (5,5,10,10,15,15). With unit idle lengths the perfect sum is 54, and the exact mean cost at 999/1000 is 132491349/2456000. The fixed caps (4,5,8,9,12,13) give exact acceptance 4096/4913. This example illustrates the benefit of compressing the rank of the shared arithmetic state instead of treating each check as an independent port.

## 6. Native order-17 arithmetic and a known-relation control

The supplied Spectral-spacetime.pdf uses the curve y^2=x^3+2x+4 over F_11, P=(0,2) and Q=(8,9)=3P of order 17. Its phase character g(j) is the Legendre sign of the y-coordinate of [j]P, with g(0)=+1 at infinity. Reconstructing the group law gives

    g = (+,-,-,+,+,+,+,+,-,+,-,-,-,-,-,+,+).

The exact first nine cyclic autocorrelation numerators are 17,5,1,-3,-3,-3,1,-3,-3, matching the source.

For the streamed checksum u+3v mod 17, construct a five-bit accumulator initially zero. The first event copies the first input label into that accumulator with five CX gates and returns the original input. At the second event, controlled constant translations of the accumulator add 3*2^j modulo 17 for each of the five input bits. Each translation is a permutation of valid labels 0..16, fixing the padding labels. A cycle is synthesized by swaps, choosing a cycle anchor and the cheapest enumerated Gray path per swap. Adjacent controlled swaps use multi-controlled X decomposed through a clean AND-chain into X/CX/CCX. All scratch is uncomputed, and the second original input is returned. Deliver the accumulator at the final event. The five-bit accumulator is held through both idle intervals.

This gate ledger uses one tick per native X/CX/CCX/Z, the original source's arithmetic clock, rather than MT15's arbitrary-angle RY/RZ/CX gate costs. All temporarily allocated wires are conservatively counted for the duration of each event. The first event has ten live wires, the second thirteen (five input, five accumulator, three scratch). Both events have explicitly verified clean basis permutations. The second event has 2870 ticks (910 X, 1960 CCX), so the deterministic exact checksum volume is

    V_stream(L)=37360+10L, elapsed time=2875+2L,

with two L-tick idle intervals and peak thirteen device wires. This is one feasible native gate circuit, not a minimum endpoint cost. The proof checks all 32 padded first-event labels, all 1024 padded second-event input/accumulator pairs, and hence the coherent isometry on all 289 valid input pairs. The ideal fidelity/compression theorem is separate from the priced construction; approximate Fourier-prefix instruments have not been gate compiled here.

A distinct control retains both five-bit scalar inputs, computes a+3b into a separate accumulator, marks the reconstructed g using controlled phase predicates, and reverses the entire quotient computation. It computes the original valid-subspace diagonal phase action, and independently tests the padded integer extension g((a+3b) mod 17) on every one of the 1024 binary pairs using the direct curve group law. All scalar bits are restored and all scratch returns to zero. The native arithmetic gate list has 11648 ticks (3688 X, 7952 CCX, 8 Z), including 5740 forward computation ticks and 168 phase-mark ticks. A conservative allocation uses nineteen wires throughout, giving 221312 qubit-ticks for the arithmetic alone.

**Critical scope:** this control takes Q=3P as a given toy relation and explicitly enumerates g. It is not a method for obtaining that relation from an unknown discrete logarithm. The source's point-macro checkpoint graph has a different synthesis contract, retaining the elliptic point operations. These gate counts are not improvements within that graph and make no claim of a practical Shor/ECDLP speedup. The streamed checksum target is also different from the original two-register phase/Fourier task, because the original input ports are returned early and the checksum output is explicit.

## 7. Exact regression and reproduction

The standalone verifier uses only integer modular Gaussian elimination, finite enumeration, exact combinatorial support/projector checks, rational arithmetic for the hull, and BigInt bit-sliced basis replay for the native circuits.

- 840 injective matrices and 2010 cuts over F_2/F_3: independently form flattened support rectangles, check all singular weights and ranks, and test the causal criterion by exhaustive input matrix units. 243 causal cuts, 1767 noncausal cuts; among the 386 B=0 cuts, 143 have a quantum causality obstruction. Verify 758 two-window caps and 2105 explicit instrument branches, including early and late injectivity and translated-subset completeness.
- 100 generated multi-event linear maps: 1771 exact state transition checks and 48800 modular Weyl covariance checks.
- 100 generated checksum cases: 432 prefix-support checks, 182 selected-frequency leaf telescopes, 174 distinct profile values in the exhaustive small-profile scans. Breakpoint minimum costs agree with independent exhaustive profile enumeration.
- Two additional order-17 two-window examples and their constructions; 32 first-event padded checks, 1024 stream-add checks, and 1024 complete padded phase-oracle checks. Exact source Legendre character and autocorrelation reproduced.

Run from this directory with Node.js >=18 and no packages:

    node verify.js > replay.json
    cmp receipt.json replay.json
    node verify.js --gates > replay_gates.json
    cmp native_gates.json replay_gates.json

The receipt and full gate lists are committed; both are also reproduced by evaluating the fetched verifier in the tool's isolated V8 runtime. The analytical theorems are not formalized in Lean by these tests. QPU/GPU usage is zero. No floating-point optimization, hardware error estimates, magic-state synthesis, routing, or physical device benchmark is used.

Parent: MT15 ceed57fa5921aa7e9aec38db535163cad8b9d6f0, whose PR offline replay passed. Source note: Spectral-spacetime.pdf, SHA-256 recorded in SOURCE_PINS.json. The public fixed-deadline construction and the earlier coordinate-support separation concern a different, independent-port audit. This study extends the temporal-memory framework to linear dependencies and gives a concrete arithmetic interface, without claiming priority relative to existing realization theory, quantum combs or reversible linear circuits. General nonlinear coherent arithmetic targets, multi-cut optimizers for arbitrary causal linear maps, nonzero B two-window approximations, gate-optimal compressed checksum instruments, and original checkpoint graph workspace minimization remain open.
