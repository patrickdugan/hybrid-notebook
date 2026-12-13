# TGB-MT03: Nonbinary temporal compression and a strict multicut gap

**Status:** arbitrary-dimensional fixed-profile acceptance is determined asymptotically, with a constructive finite sandwich. Two-port one-shot acceptance is exact. Three overlapping qutrit ports give a strict counterexample to finite exactness of the multicut relaxation, and an exact triangle theorem closes that specific gap. Fixed-fidelity regularized expected spacetime is also determined. All results are ideal-model mathematics and CPU checks.

## 1. Contract and inherited bound

Use MT02's fixed schedule of independent reference-assisted ports, no verifier feedback, all deliveries included, no postselection, complete accounting of quantum systems crossing temporal cuts, and free instantaneous encoding/decoding at event boundaries. Targets are identity or known independently specified local unitaries, undone by the verifier before its Bell tests. A port i has dimension d_i, interval [s_i,t_i], and weight w_i=log2 d_i. Let A_ji be the consecutive-ones incidence matrix of live ports on segment j, whose length is Delta_j. A physical width cap b_j corresponds to dimension c_j=2^b_j. Intermediate dimensions c_j can also be used abstractly. The target is the probability q that every Bell projector accepts.

MT02 proves for every pure refined branch with chronological flattening ranks r_j that

    q <= min_J (product_{j in J} r_j)/(product_{i hit by J} d_i).

The derivation uses normalized Schmidt decompositions and contraction of Bell graph tensors across the selected blocks. This inequality applies to arbitrary integer d_i. With hard caps r_j<=c_j, it gives the following explicit upper bound.

    D = product_i d_i,
    U(c) = min_J [product_{j in J} c_j * product_{i not hit by J} d_i],
    q_max <= U(c)/D.                                                   (1)

U is an integer for integer capacities. Empty J is allowed. The prior exact binary reduction uses integral capacity units, which do not describe general nonbinary joint compression.

## 2. Fractional interval packing and a constructive finite sandwich

Define

    F(b) = max sum_i x_i
           subject to A x <= b, 0 <= x_i <= w_i.

This is fractional packing in logarithmic dimension. The dual feasible matrix [A^T I] is totally unimodular, as established in MT02. The dual constraint right-hand side is the all-ones vector, so an optimal integral dual exists even with real-valued objective coefficients b_j,w_i. Truncating nonnegative integer covering variables to 1 preserves feasibility and cannot raise cost. LP duality gives

    F(b) = min_J [sum_{j in J} b_j + sum_{i not hit by J} w_i]
         = log2 U(c).                                                 (2)

Let x be any optimal fractional allocation and a_i=2^x_i. Choose local subspace ranks k_i=floor(a_i)>=1. As product of live k_i <= product of live a_i <= c_j, their tensor product fits in the physical memory at every segment. This is joint binary packing of independent subspace codes: encode the current tensor product into ceil(log2(product k_i)) wires, decode and re-encode at arrivals and departures. The ideal endpoint contract permits such operations. Independent per-port coordinate-subset instruments of MT01 preserve rank k_i with Bell acceptance k_i/d_i. Their product achieves

    product_i floor(a_i)/D <= q_max <= U(c)/D.                         (3)

The lower and upper differ by at most a factor 2^m, where m is number of ports, since floor(a_i)>=a_i/2 for a_i>=1. The exact ratio of this construction to the upper is product_i floor(a_i)/a_i. This is a lower-bound construction only. Finite joint coding can do better; the two simultaneous qutrit example in MT02 already shows that.

The verifier computes the allocations in rational multiplicative coordinates a_i. A latest-end sweep drops fractions as capacities overflow; its result is accepted only when independently enumerated dual cut sets certify the same exact objective. The theorem needs only LP duality and an optimal allocation, not a universal proof about the particular sweep. The exact cut enumerator is exponential and serves as a small-instance checker; the LP itself has polynomial size.

## 3. Regularized fixed-profile theorem

Take N independent copies of every port at the same respective times, so the grouped port has dimension d_i^N and the segment width cap is N b_j (integer b_j fixed). The upper bound scales exactly to (U/D)^N. The allocation a_i^N is feasible and optimal in the fractional problem by homogeneity. Independent coordinate-subset codes of ranks floor(a_i^N), packed jointly within each segment, yield

    (U/D)^N * product_i floor(a_i^N)/a_i^N
          <= q_N <= (U/D)^N.

For a_i=1 the ratio factor is exactly one; for a_i>1 it tends to one exponentially. Hence

    lim_{N->infinity} q_N / (U/D)^N = 1,
    lim_{N->infinity} (1/N) log2 q_N = F(b)-sum_i w_i.                (4)

This is multiplicative asymptotic optimality, stronger than an exponent alone. It holds for any fixed finite interval schedule and arbitrary integer dimensions. It neither says a single finite copy meets the cut bound nor provides a polynomial-size implementation of the subspace instruments. For very low acceptance, the theorem concerns unconditional probability, not a postselected success rate.

## 4. Two-port one-shot theorem

For two arbitrary-dimensional ports, let h_i be the minimum of d_i and all segment capacities on which only port i is live. If there is no such segment, set h_i=d_i. Let g be the minimum of d_1 d_2 and all capacities on segments where both are live; if no overlap, set g=d_1 d_2. Then

    q_max = min(h_1 h_2, g)/(d_1 d_2).                                (5)

The multicut upper (1) reduces to this formula: the shared-cut option gives g, the union of exclusive cuts gives h_1 h_2, with absent exclusive cuts represented by the untouched dimension. A cut set containing a shared cut can only add factors >=1 to its numerator. The upper is therefore exactly (5).

For achievability, use uniform coordinate-subset projection instruments of ranks h_i at each arrival. An exclusive interval fits its local rank. For overlapping intervals, as soon as both have arrived, use one joint coordinate-subset instrument of rank k=min(h_1 h_2,g) on the product of the local subspaces. Hold that code through every common segment. Decode at the first departure, deliver its port, and hold the remaining subspace of dimension at most its h_i until the second departure. All stages are trace-preserving instruments. Every full Kraus branch is a scalar multiple of a coordinate projector on exactly k input labels; its Bell acceptance is k/(d_1 d_2). With no overlap, independent rank-h_i codes suffice. This handles crossing, nesting and shared endpoints, including arbitrary variation of caps within segments.

## 5. Three-port triangle: strict failure of finite cut exactness

Consider dimensions a,b,c for ports A,B,C and intervals [0,2], [1,4], [3,5]. Cap the A+B memory by dimension U on [1,2] and B+C by W on [3,4]. All other capacities permit the full active local port. The cut upper retained dimension is min(U*c,W*a,U*W,abc) when U<=ab,W<=bc; other cuts cannot improve it because their capacities allow their full active dimensions.

Define integer greedy fill vectors of length b:

    u_i = min(a,max(0,U-a*(i-1))),
    v_i = min(c,max(0,W-c*(i-1))),  i=1,...,b.

Then the exact one-shot all-pass probability is

    q_max = (sum_i u_i v_i)/(abc).                                    (6)

Proof of upper bound: group the temporal external legs into three blocks at the two bottleneck cuts. Block 1 contains R_A,R_B, block 2 contains O_A,R_C, block 3 contains O_B,O_C. For every normalized pure branch psi, its block-1 and block-3 reduced states have support projections P,Q of ranks at most U,W. Thus psi lies in the range of P tensor I tensor Q. Its squared overlap with the target phi is at most the squared norm of that projection applied to phi. Trace out block 2 in the product of three Bell states: the remaining state is I_a/a tensor |Phi_b><Phi_b| tensor I_c/c. Consequently

    q <= Tr(X^T Y)/(abc),
    X = Tr_{R_A} P,  Y = Tr_{O_C} Q,
    0<=X<=a I_b, Tr X<=U, 0<=Y<=c I_b, Tr Y<=W.

Maximize this relaxed trace pairing. For any Y, diagonalize it (or its transpose) and fill the largest eigenvalue coordinates of X up to a, then the residual. Such an X attains the maximum of the linear functional under its trace and eigenvalue cap. Diagonalize in the resulting order; optimizing Y then fills its largest coordinates up to c and its residual. Equivalently use the trace rearrangement inequality and the fact that the fill vector majorizes every feasible spectrum. The maximum is the dot product of the displayed u and v. These are rank-sized integer entries. Since the upper holds for every refined branch, averaging preserves it.

Proof of physical achievability: choose sets A_l of size u_l in Z_a and C_l of size v_l in Z_c. Put M=sum_l u_l v_l>0. When A and B have arrived, perform the diagonal instrument indexed by translations za in Z_a, zb in Z_b with coefficient at label (x,y)

    sqrt(v_l/M) * 1{x-za in A_l},   l=y-zb (mod b).

Summing squared coefficients over translations gives sum_l u_l v_l/M=1 at every input. Its support contains at most U basis pairs, so encode the output into the first bottleneck's memory. At A's departure decode, deliver A, and keep B and classical translations; its dimension is at most b. When C arrives, perform a diagonal instrument indexed by zc in Z_c with coefficient at (y,z)

    1/sqrt(v_l) * 1{z-zc in C_l}  for v_l>0.

For every y still in the support, exactly v_l translations cover a given z, so the squares sum to one. On v_l=0 subspaces, extend the operation by a computational-basis measure-and-restore instrument; these outcomes have probability zero after the first instrument. Encode into the second bottleneck's memory: the support has at most W basis pairs. Decode on B's departure and finish C. The composite Kraus map for each nonzero full history is (1/sqrt(M)) times a diagonal projector on M labels of ABC. Its conditional Bell acceptance is M/(abc), and the entire channel is trace preserving. All timing and width conditions are met. This supplies a matching physical protocol without any postselection or verifier feedback.

### Qutrit example

For a=b=c=3, U=W=4 (two qubits at both bottlenecks), u=v=(3,1,0), so M=10. The exact result is 10/27, below the cut upper 12/27=4/9. The fractional allocation (3,4/3,3) in multiplicative coordinates and its rounded independent rank codes give 9/27=1/3.

This is a strict *one-shot* obstruction to treating the general fractional multicut dual as an exact quantum capacity. Its relative upper-bound gap is 1/6. It persists even though both bottleneck dimensions are powers of two. Three ports suffice; by (5) two cannot exhibit this gap.

For N grouped copies, replace a,b,c by 3^N and U,W by 4^N. The exact retained dimension is floor(4^N/3^N)*3^(2N) + (4^N mod 3^N)^2, since the fill vectors coincide and neither saturates all b entries. It is strictly below 12^N for every finite N>=1 (3^N does not divide 4^N) but their ratio tends to 1. The copy receipt evaluates N=1,2,3,4,8,16 exactly. The verifier evaluates the dot product using quotient and remainder arithmetic, with constant-many BigInt operations rather than allocating a vector of length 3^N. Explicit vectors are checked only on the small fixtures. This illustrates both finite nonbinary geometry and (4).

## 6. Regularized expected spacetime at constant joint fidelity

Let f in [0,1] be a fixed unconditional all-pass threshold. For N copies define W_j=sum_{i live on j} log2 d_i, and V_full=sum_j Delta_j W_j. Let D_j=2^(N W_j) be the active joint dimension on segment j. For any integer live width q at time t on j, the single-cut bound gives conditional active Bell acceptance at most min(1,2^q/D_j). Convexity of the exponential chord on [0,log2 D_j] implies

    q >= log2 D_j * max(0,(p-1/D_j)/(1-1/D_j))

for any permitted conditional acceptance p. For larger q the bound is immediate. The same all-pass event lower bounds every active-subset acceptance, so averaging (or using the chord without its positive part) and integrating gives

    E[V_N] >= sum_{j:W_j>0} Delta_j N W_j
                      * max(0,(f-D_j^(-1))/(1-D_j^(-1))).

For the upper, use a common random choice. Preserve all ports perfectly with probability lambda_N=max(0,(f-D^(-N))/(1-D^(-N))), otherwise dephase every port and restore from the classical label. The full branch can pack all active dimensions jointly into ceil(N W_j) wires, with ideal endpoint re-encoding. Dephased branches use zero residence qubits. Then

    E[V_N] <= lambda_N sum_j Delta_j ceil(N W_j).

The two bounds give

    lim_{N->infinity} min E[V_N]/N = f V_full.                        (7)

For a fixed hard profile N b_j, the same limit holds when b_j>=W_j for every segment (integer cap implies it fits the rounded full code). If b_j<W_j for even one segment, (1) makes acceptance at most 2^(-N*(W_j-b_j)); every constant f>0 is eventually infeasible. These statements concern the mean over all attempts, and no endpoint or verifier cost is included. The regime of exponentially small target f is covered for feasibility by (4), not by a complete expected-volume formula.

## 7. What is still open

The finite general nonbinary problem is now demonstrably different from both binary packing and its fractional relaxation. The triangle formula uses two compatible support projections and their partial traces, suggesting an exact hierarchy of overlapping projection constraints. Whether arbitrary interval graphs admit a tractable finite one-shot frontier is unresolved. So are general finite expected spacetime under imperfect acceptance, feedback across overlapping ports, entangling target channels, arithmetic workspace and physical gate synthesis. The original order-17 289-dimensional phase-channel reference test remains a one-port application; with seven fixed wires its maximum entanglement-fidelity acceptance is 128/289, under that stronger audit, not the Fourier-only output test. This note adds no Shor arithmetic circuit, quantum hardware result, or classical complexity separation.

## 8. Reproduction

From this directory (Node >=18, no dependencies):

    node verify.js > replay.json
    cmp replay.json receipt.json

The verifier checks the exact two-port formula over six endpoint patterns, the triangle formula against brute-force integer allocations, translated instrument completeness and support sizes, fractional primal/dual agreement on seeded instances and their grouped copies, and the strict qutrit gap. It also reports exact repeated-copy ratios and simple finite mean chord examples. All capacities and fidelity comparisons are exact BigInt rationals. Finite enumeration checks are not a formal proof checker. V8 execution and byte-identical remote replay are the tested environment; local Node CLI, repository CI, Lean, original arithmetic gate replay and QPU/GPU runs were not used.

Parent: MT02 commit 5ef05f225432063f7128bb3521fa656028149c43. See ../tg_multitime_interval/README.md for the inherited multicut lemma and TU proof, ../tg_multitime_reference/README.md for the uniform coordinate-subset instrument. The source order-17 note is the supplied *From tensor price to coherent qubit-time*, 13 Dec 2026 (reported local commit 8b3ba26 unavailable). The new results are mathematical deductions within that research contract; priority over external literature has not been established.
