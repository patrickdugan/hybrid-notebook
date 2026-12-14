# TGB-MT06: Universal causal realization of temporal tensors and exact three-port compression

**Result:** Under the established ideal deferred Bell-reference audit, every normalized chronological tensor with the permitted temporal flattening ranks admits a causal trace-preserving realization with those memory caps and the same Bell acceptance. Thus the unrestricted nonbinary problem is exactly a tensor-train best-overlap problem, and the positive-Gram rank-constrained recursion from MT04/05 is tight as a variational optimization. An explicit finite formula now solves all timelines of at most three ports, including depth-three crossings. General efficient evaluation and possible strict non-diagonal advantage at higher depth remain open.

## 1. Contract

Retain MT01–05's fixed schedule of independent reference inputs of dimensions d_i, private references, prescribed deadlines, all outcomes counted, deferred all-pass Bell measurement, no verifier feedback or postselection, and no uncounted quantum memory or communication. Known independent local target unitaries may be undone by the verifier. Encoders/decoders at event boundaries are instantaneous in this abstract model. Count positive-duration residence width. Classical records are unrestricted. In particular, an outcome recorded on an arrival may be used at its matching departure. No future input or previously delivered output is accessible.

Order external legs chronologically: R_i at input arrival and O_i at output delivery. At ties choose departures before arrivals and any fixed order within each group. No additional cap is imposed on artificial cuts between same-time legs. Let Phi be the normalized product of Bell vectors on the matching pairs, and D=product_i d_i. A dimension cap c_j applies on the positive-duration cut j. The original phase-channel audit is the special case of one port, with the known local inverse at delivery. These statements do not apply to an unrestricted classical output law or to arbitrary entangling target unitaries spanning different delivery times.

## 2. Universal tensor realization theorem

Define the compact set

    S(c) = { normalized complex external tensors psi :
             rank(flatten_j psi) <= c_j for every constrained chronological cut }.

It is nonempty (a product basis tensor works) and closed by the vanishing of rank minors. Define

    F(c) = max_{psi in S(c)} |<Phi,psi>|^2.                         (1)

Then the maximum unconditional physical all-pass probability is exactly F(c).

### Necessity

Refine every measurement, initialization and discarded environment into pure Kraus histories, including failures. Each nonzero history gives a normalized pure external tensor with its physical history probability. All its temporal ranks factor through counted quantum memory at the respective cuts; classical history is fixed. Thus each branch lies in S(c) and its acceptance is bounded by (1). Average. This is the MT02/04 cut argument.

### Sufficiency: turning an arbitrary tensor into a causal instrument

Let psi be ANY normalized tensor in S(c). No Choi marginal or causal trace constraints are required of psi itself. Sequential preparation of a normalized pure tensor has an isometric tensor-train representation

    V_j : C^(r_(j-1)) -> H_j tensor C^(r_j),
    V_j^* V_j = I,    r_0=r_N=1,

where r_j is the chronological flattening rank of psi and H_j the jth external leg. To see this directly, choose orthonormal suffix Schmidt-support bases at successive cuts. The suffix support before leg j is a subspace of H_j tensor the next suffix support; writing its basis in that larger space gives V_j. The first suffix vector is psi and the last is a scalar. Contracting these isometries gives psi. For unconstrained artificial cuts use their actual finite ranks.

At an output event O_i, apply V_j to the present memory, delivering its physical leg and retaining its next bond. An input event R_i is different: R_i is a private reference, not a system the device may prepare. Write the isometry in the reference basis as

    V_j = sum_x |x>_R tensor A_x,   sum_x A_x^* A_x = I.

Define K: old memory tensor input -> next memory by K(|m> tensor |x>)=A_x|m>. Then Tr_input(K^*K)=I on old memory. Let U_g be any finite exact unitary 1-design on the fresh dimension-d input, of size G, with uniform weights. Use the arrival instrument

    K_g = sqrt(d/G) K (I tensor U_g).                              (2)

The 1-design identity gives sum_g K_g^*K_g=I on old memory tensor input, because the averaged conjugation on the input replaces its operator block by its trace times I/d. This holds on every possible input state, even entangled ones. Thus (2) is a complete physical instrument. Record g classically until that port's output.

When (2) acts on half of the independently supplied normalized Bell pair, its joint reference-memory action is exactly the original isometry with U_g^T applied on the reference leg and an overall factor G^(-1/2). In particular g is uniform conditional on the entire previous history; this does not assume the memory is pure or independent of previous reference systems. At the matching output, apply the known correction U_g^dagger on the outgoing leg (after the output isometry and before the known target unitary, if applicable). The memory is unchanged by this correction. No operation touches the private reference.

A full history g_1,...,g_m therefore has probability product_i G_i^(-1), and its normalized external state is

    psi_g = (tensor_i [U_(g_i)^T on R_i tensor U_(g_i)^dagger on O_i]) psi.

Each paired transformation fixes the normalized Bell state, since (U^T tensor U^dagger)|Phi_d>=|Phi_d>. Thus all histories have exactly |<Phi,psi>|^2 acceptance. They also have identical chronological ranks, as the changes are local unitaries on external legs. The physical process uses a memory of dimension r_j through each actual cut, and includes every history with total probability one. It needs no verifier feedback. This proves sufficiency and the exact equality in (1). An optimal arbitrary tensor can be used even when it has no physically valid Choi marginal by itself; the realized channel is its paired-twirled ensemble.

For completeness an exact design exists for every integer d using only real signed permutations. Set L=2^ceil(log2 d). For t in Z_d and s a binary mask of ceil(log2 d) bits, take

    U_(t,s)|x> = (-1)^<s,x> |x+t mod d>.

Average over s to kill all off-diagonal blocks (distinct labels have distinct binary strings), then average over t to make the diagonal scalar. The design has G=d L; (2) has factor 1/sqrt(L). This avoids assuming prime dimensions, complex phase approximations, or shared random entanglement. The local outcome register is classical and accounted as such by the model.

## 3. Consequences: exact Gram optimization and general expected spacetime

MT04/05 upper-bound the retained dimension by the following chronological positive-Gram relaxation, initialized at scalar X=1, with final scalar objective divided by D:

    arrival d: X <- X tensor I_d;
    departure d: X <- Tr_departing X;
    cut cap c: choose Z with 0<=Z<=X, rank Z<=c, then X<-Z.

This is now exact as a variational formula for all schedules. Here is a direct proof of the remaining tightness step. As in MT04, represent the projected unnormalized Bell target at a cut as a coefficient map M from active future output factors into its prefix code, with Gram X=M^*M. If a relaxed step proposes Z<=X of rank<=c, set H=X^(-1/2) Z X^(-1/2) using the inverse on support. H is a positive contraction of rank<=c. Let P_H be its support projection and M=W sqrt(X) its polar decomposition on support. Project the prefix onto W P_H W^*. This is a genuine prefix projection of rank<=c and the resulting Gram sqrt(X) P_H sqrt(X) dominates Z.

If the actual Gram is already larger than the planned relaxed Gram, the planned Z is still feasible. Arrivals and partial traces are positive order-preserving maps, so inductively choose such prefix projections through the entire schedule, with actual scalar at least the relaxed objective. Nested prefix subspaces define nested lifted projections on the full tensor space: a later prefix range lies in the earlier prefix range tensored with newly included legs. Consequently the final projected Bell target is an orthogonal projection of the full target onto a subspace respecting all those restrictions. If its norm is nonzero, normalize it. It has the required cut ranks and its squared Bell overlap equals the squared norm of the projection of the normalized Bell target. Its acceptance therefore attains at least the relaxed scalar divided by D. A zero candidate is trivial. Combine this with MT04's branch upper bound and the universal realization theorem to get equality of physical, tensor, and Gram variational optima. All optimizations are bounded; the normalized tensor maximum is attained by compactness.

This result is an exact characterization, not a closed form or a practical general polynomial-time algorithm. The rank-constrained PSD problem is nonconvex. A certified finite decision procedure follows already from (1): write complex entries as real and imaginary variables, impose normalization and vanishing (c_j+1)-minors, and express squared overlap polynomially with algebraic coefficients. Real algebraic quantifier elimination decides feasibility at a rational acceptance threshold and can isolate the algebraic optimal value. Its complexity can be prohibitive in the full tensor dimension. A separate convergent route is to enumerate finite operator-norm nets of sequential isometries at all feasible bond dimensions; telescoping normalized isometric contractions bounds output vector error by the sum of local operator-norm errors, hence squared overlap error by twice that sum. Neither general certifier is implemented here.

For any schedule the exact expected-volume frontier is the lower monotone convex envelope of

    ( F(2^b), sum_j Delta_j b_j ),
    0 <= b_j <= B_j integer.                                     (3)

Here B_j is the hard binary cap, Delta_j is the segment duration. With no hard caps, or to make the enumeration finite independently of them, clip b_j at ceil(log2 of the active product dimension). A cap above the active dimension is redundant in the exact Gram problem (whose matrix acts on the active factors). Necessity follows by pricing each refined branch by its chronological rank ceilings, then clipping without changing the relevant cap optimum. Each actual branch costs at least that profile; its acceptance is at most F(profile). Sufficiency follows by the matching physical tensor realization and pre-sampling a mixture of profiles, all with their caps obeyed. This solves the variational formulation of expected spacetime in full generality under the stated contract; computing F efficiently, or proving an integer combinatorial formula for it, is a different mathematical question.

## 4. Exact finite formula for three ports with simultaneous overlap

MT05 covers schedules with depth at most two. For at most three ports the remaining case is a positive interval where all three are live. All arrivals precede all departures; tied endpoint cuts without positive duration can be assigned full (redundant) cap. Label ports A,B,C in arrival order, with dimensions d_A,d_B,d_C. Let L={A,B}, R=the set of the last two departing ports, and Z=the very last departing port. Let five successive dimension caps be h,U,T,W,k on the first singleton, first pair, triple, last pair, and final singleton. On a segment with several cap changes take their minimum. Set l_i=min(d_i,h) for i=A and d_i otherwise, and r_i=min(d_i,k) for i=Z and d_i otherwise.

At the all-live cut, regard a normalized branch tensor as a matrix from the total input/reference space to the total output space. Its rank is at most T. The earlier cuts imply its reference support lies in P tensor I for a rank-U-or-less projection P on L, with P supported in the singleton subspace of dimension at most h tensored with the other factor. The later cuts similarly imply its output support lies in Q tensor I for rank<=W Q on R with the last singleton restriction. This uses nested prefix and suffix supports. Transport the output support back to the input label space by transpose/conjugation as required by the Bell pairing. Denote the two extended projections by P_L and Q_R.

The squared overlap with the normalized maximally entangled target is bounded by the sum of the largest T squared singular values of the projected target coefficient matrix, divided by D. Indeed for any rank-T unit Frobenius-norm test matrix, apply singular-value decomposition and Cauchy-Schwarz (or the rank-restricted Frobenius approximation theorem). The projected coefficient matrix for the unnormalized target is a product of the two projections, with singular values at most one, and total squared Frobenius norm Tr(P_L Q_R). Thus the branch bound is

    f <= min(T, Tr(P_L Q_R))/D.                                   (4)

Optimize the trace in (4).

**Same pair L=R.** It is at most d_C times the minimum of U, W, and the overlap trace of the ambient singleton supports on that pair. If both singleton restrictions are on the same factor, the trace is at most their smaller dimension times the other dimension; if on different factors, it is their product. Both cases give

    M0 = d_C min(U,W,min(l_A,r_A)*min(l_B,r_B)).

Choose aligned coordinate restrictions, and identical pair subspaces of the indicated rank. The trace is exactly M0.

**Distinct pairs.** Let J be their common factor, I=L\R, K=R\L. Put a=l_I, b=min(l_J,r_J), c=r_K, U'=min(U,a*l_J), W'=min(W,c*r_J). The trace of the extended product is Tr(XY), where X is the partial trace of P over I and Y the partial trace of Q over K (the harmless transpose has already been absorbed). They obey

    0<=X<=a I, rank X<=l_J, Tr X<=U';
    0<=Y<=c I, rank Y<=r_J, Tr Y<=W'.

To justify the operator and rank bounds, the respective projection lies in the restricted singleton tensor factor when that singleton is present, and the other factor is unrestricted. Partial trace is positive and gives the effective exclusive dimension as its operator cap. If the singleton is the common factor, the resulting partial trace is supported on its restricted subspace. Trace is the projection rank.

Von Neumann's trace inequality and greedy spectral fill majorize the trace pairing by

    M0 = sum_{i=0}^{b-1} min(a,max(0,U'-a*i)) min(c,max(0,W'-c*i)).

For a fixed spectrum of Y, the linear objective on the bounded eigenvalues of X is maximized by filling the largest coordinates first; repeat for Y. Choose leading common coordinates and exclusive coordinate fibers with precisely those integer sizes to attain the trace, subject to both singleton restrictions. This is the same trace pairing geometry as MT03, but the full-overlap cut now independently constrains the joint code. The sum evaluates with a constant number of quotient/remainder operations: z=min(b,floor(U'/a),floor(W'/c)); start with zac, and add one partial product at i=z if z<b.

**Exact result.** For either case,

    F(caps) = min(T,M0)/(d_A d_B d_C).                            (5)

The aligned coordinate projections describe a natural join of M0 global label assignments. Select any min(T,M0) of them as the all-live relation. Every active projection satisfies its cap, and the MT04 causal translated-support instrument realizes this set with unconditional acceptance equal to its size divided by D. This matches (4) and proves (5), including arbitrary adaptive non-diagonal competitors. Combining (5) with MT05 solves every schedule with at most three ports. This is a theorem about port count, not all schedules of temporal depth three.

### Concrete crossing counterexample

Three dimension-3 ports arrive A,B,C and depart A,B,C; use intervals [0,3], [1,4], [2,5], with all unit segments and caps (4,4,16,4,4), or binary widths (2,2,4,2,2). Then l and r are unrestricted, the common factor is B, and each filled fiber vector is (3,1,0). The exact retained dimension is 10, versus 12 from each of the earlier MT03 multicut, MT04 forward and MT04 reverse spectral bounds. Thus f_exact=10/27, with an exact-to-combined-bound ratio 5/6. All five physical caps are powers of two. This gives a strict three-port depth-three crossing example rather than the depth-two triangle or four-port MT05 witness.

The verifier enumerates the binary grid across all six output permutations and all widths: singleton 0..2, pair 0..4, triple 0..5. The 8,100 profiles include redundant wide caps; 22 have a strict gap from the combined bound. The smallest exact-to-combined ratio on this grid is 5/6. This is a grid statistic, not a universal extremal theorem. It also enumerates the mean-volume hull for the witness's hard caps. When the triple cap drops to eight dimensions, joint acceptance 1/3 is infeasible. The reported synthetic [17,289,17] three-port geometry, with caps (32,512,16384,512,32) and FIFO departures, retains 8674 labels of 83521. This is an independent audit example, not an ECDLP arithmetic simulation.

## 5. Exact reduction by grouping incidence classes of bottleneck cuts

There is a useful extension to schedules with many ports. Retain just cuts whose caps are below their full active Hilbert dimension. All other cap constraints are redundant for the optimal value by the exact Gram formulation in Section 3. Classify each port by the subset of retained cuts that lie in its residence interval. The subset is consecutive in the retained cut order. Combine every nonempty incidence class into one logical port of dimension equal to the product of its member dimensions, active from its first through its last retained cut. Drop classes with empty incidence.

At the external-tensor level, partition the chronology into blocks separated by retained cuts. All references of an incidence class lie in the same block and all of its outputs lie in another common block. Permuting and reshaping legs within each block into grouped factors preserves every retained temporal rank and Bell overlap; the grouped Bell target is the product of its constituent Bell vectors after the canonical mixed-radix identification. Ports with empty incidence have both legs inside one block. Contract these against their normalized Bell vectors. This preserves rank bounds, gives a tensor of norm <=1, and preserves its overlap with the remaining normalized Bell target. Hence the grouped optimum upper-bounds the old one. Conversely take a grouped optimal tensor, split grouped legs back into their original factors, insert normalized Bell states for the empty-incidence ports, and undo the block permutations. The resulting tensor achieves the same overlap on retained cuts. The omitted cuts could have larger ranks in this tensor, but their caps are redundant for the variational optimum by Section 3: first solve the retained-only problem, then use the exact Gram equality to reimpose the redundant cuts without decreasing the optimum. This proves equality of optimal physical acceptance.

In cases where the grouped solver produces a coordinate support, one can more directly split mixed-radix labels, include all assignments for omitted ports, and use MT04's translated-support construction. Each retained cap sees exactly the same active product, and every omitted cap allows all its active labels. The lower construction then automatically fits every original cap.

This reduction extends the exact laminar, depth-two, and at-most-three-port formulas to arbitrary original depth when the grouped bottleneck geometry belongs to those classes. For example a five-port fixture [0,5], [1,6], [2,7] of dimensions 3,3,3, with two extra qubit ports [2,5], [8,9], caps (3,4,54,4,3,1,2) on its endpoint-defined segments, has only two binding cuts, and three nonempty incidence classes. The other two ports contribute no fidelity loss. Its exact all-pass acceptance is 10/27, despite four simultaneously live ports in the original schedule. For expected spacetime one must group anew for each candidate memory profile in (3); dropping constraints once for the whole variable-width optimization would be unsound.

## 6. Verification and research boundary

Run from this directory with Node.js >=18, no dependencies:

    node verify.js > replay.json
    cmp replay.json receipt.json

The verifier checks all 864 binary-cap profiles of three qubits across the six departure orders and 700 additional seeded arbitrary-cap mixed-qubit/qutrit cases against independent exhaustive enumeration of both allowed pair relations, plus explicit support and cap checks. It evaluates the 8,100 qutrit binary-cap grid and finite mean frontiers. For the causal realization it constructs 36 normalized real rational tensor trains using exact 3-4-5 plane rotations (not only coordinate tensors). It checks exact arrival Kraus completeness entries, twirled branch normalization and Bell overlap, and individual branch amplitudes against the paired-unitary orbit. Two-port histories are exhausted; three-port histories are deterministically sampled. The receipt contains the test counts. These are finite algebraic checks, not a formal proof of the universal complex-tensor theorem. The code also checks the incidence-class dimensions of the example. No general tensor-train optimizer, algebraic decision procedure, or circuit synthesis is implemented. The three-port formulas use exact BigInt arithmetic; explicit enumeration is limited to the small fixtures.

The main open structural question is now precise: for general crossing nonbinary timelines, does the maximal tensor-train overlap (1) always equal the largest coordinate-support natural join divided by D, or is there a strictly non-diagonal advantage? Universal realization removes causal-channel attainability as a possible extra obstruction: any rigorously exhibited tensor with better overlap gives a physical ideal protocol. An arbitrary optimal tensor need not itself be a causal Choi vector; its complete paired-twirled ensemble is the implementation. The theorem does not imply a computationally efficient search or implementation, an arithmetic workspace lower bound, fault-tolerant gate cost, or a separation of classical and quantum complexity classes.

Parent: MT05 commit 3b19920be0a5e66ec77cb9f1200ce8feba1c0f3e. Inherited MT04 prefix Gram and translated-support lemmas, MT03 multicut and triangle formulas, MT05 depth-two solution. Source note: *From tensor price to coherent qubit-time*, 13 Dec 2026, reported local commit 8b3ba26 unavailable. The proof uses standard Schmidt decompositions, sequential isometric tensor trains, unitary 1-design averaging and trace inequalities. Novelty against quantum-comb or sequential-generation literature has not been established. CPU V8 execution only; no GPU/QPU, Lean, repository CI, original arithmetic gate replay, or hardware validation.
