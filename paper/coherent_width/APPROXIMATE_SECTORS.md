# Approximate Pauli-sector rigidity and a compulsory exception budget

Companion to [the exact two-adder rigidity theorem](https://github.com/patrickdugan/hybrid-notebook/blob/eb5c8d2327b184d10556548720b1a24944059c86/paper/coherent_width/NONLINEAR_CENTER_AUDIT.md) and Sections 2.2, 4 and 5.1 of FIBER_SEPARATORS.md. This note keeps the previous proof and its bundle unchanged.

## 1. The uniform obstruction

Let m>=2, A_s(x,y)=(x,y+s*x mod 2^m), s in {-1,+1}, and place all-wire H between each of four such adders. At every declared boundary choose an arbitrary unital commuting Pauli algebra of the same dimension 2^r, r>=1. The Clifford frames may vary arbitrarily; pull each algebra back to physical coordinates. Work in normalized Hilbert-Schmidt norm ||M||_2=(tr(M^*M)/2^(2m))^(1/2). Let E_B be orthogonal projection onto the algebra B. Define

    ell(U;C,B) = ||(I-E_B) Ad_U E_C||_(2->2).

**Theorem.** At least one of the seven gates has ell>=1/3, uniformly in m, r, the signs, and the chosen algebras. The same holds in any four-adder subchain. The proof also permits the Hadamards to have imperfect transport.

Thus any attempt to remove even one active bit has a fixed worst-case leakage floor. The result concerns exact, full-dimensional unitary macros and a worst-case algebra norm. It does not claim an average-over-input-states bound, nor cover input-dependent sectors, variable sector ranks, ancilla extensions, or macro fusion.

## 2. Two elementary facts about approximate algebras

The Pauli labels in a commuting Pauli algebra form an isotropic binary subspace. E_C retains exactly those Pauli coefficients and is an operator-norm contraction (conditional expectation, or twirl over its symplectic orthogonal). Conjugation by every Pauli preserves C. A Pauli outside C is at distance one from it. Equal dimensions give

    ell(U;C,B)=ell(U^*;B,C)

by principal angles of the two subspaces. In particular, if all leaks are below eps<1/3, Hadamards transport exactly: they permute orthonormal Pauli labels, so an imperfect Hadamard has leak one.

For any Pauli P in C, put M=UPU^*. For any Pauli Q, M and QMQ^* are each within eps in normalized 2-norm of B, and their conditional expectations have operator norm at most one. Multiplying the two approximants for M^* and QMQ^* gives an element of B of operator norm at most one at distance <=2 eps from M^*QMQ^*. Pulling back, using the reverse leak for this product, yields

    dist_2(P^* U^* Q U P U^* Q^* U,C) <= 3 eps.       (1)

In particular, if the left-hand operator is a Pauli up to sign, it must belong to C. We use (1) once per witness, so the estimate does not grow with the bit length.

## 3. A robust high-diagonal exclusion

Consider a pure diagonal charge at the source of an adder or its inverse,

    P=Z_x^l Z_y^r,    t=highest set bit of r>=1,    j=t-1.

Its image is diagonal with sign exponent

    f(x,y)= l dot x + r dot (y+s*x mod 2^m)

for one of the two signs (the direction of this formula is immaterial). Put e=2^j and h=(e,e). We need two exact Fourier facts about f:

(i) the squared Walsh coefficients have equal weights under frequency translation by h;
(ii) the four values of the local frequency pair (x_j,y_j) each carry exactly one quarter of total squared weight.

Here and below the dot products in sign exponents are binary. Fix all variables except x_j,y_j. The carry/borrow recurrence gives

    f= x_j y_j + alpha x_j + beta y_j + gamma,

where alpha and beta contain the same incoming carry/borrow c_j and otherwise constants, so alpha+beta is independent of the remaining variables. Indeed the addition recurrence is c_(j+1)=x_j y_j+(x_j+y_j)c_j, and the subtraction recurrence is c_(j+1)=x_j y_j+x_j+c_j+(x_j+y_j)c_j. Lower output bits and the x mask cannot change the bilinear term. The two-bit Walsh coefficient at (u,v) is (1/2)(-1)^(gamma+(alpha+u)(beta+v)). The coefficients at (u,v) and (u+1,v+1) differ by a sign independent of the remaining variables, proving (i) after the rest of the transform. Each local coefficient function has constant magnitude 1/2; Parseval over the remaining variables proves (ii). Also every nonzero Walsh label has highest y bit t, since y_t occurs linearly and no higher y bits occur.

Suppose the receiving algebra B captures more than half the squared weight of P's image. This follows from eps<1/3. As the image is diagonal, only its pure-Z subspace D_B matters. By (i), if D_B contained no full opposite pair of nonzero coefficients it could capture at most half. Thus Z^h belongs to B. By (ii), there is also Z^k in B with k_x,j+k_y,j=1, since the even pair has only half the weight.

If this receiving end touches a Hadamard and another adder, the neighboring source algebra (using reverse direction when necessary) contains X^h and X^k. These two charges cannot approximately transport together. To see this, apply (1) to P=X^h and Q=Z_y,j+1. The shift h flips both input bits at j, keeping the lower carry unchanged. The resulting XOR displacement at output bit y_(j+1) is x_j+y_j+1 for addition, x_j+y_j for subtraction. Therefore the pulled-back product in (1) is exactly +/- Z^h. It must belong to the neighboring source algebra, where it anticommutes with X^k, a contradiction.

Consequently a pure Z charge with any high y bit is impossible at any source endpoint whose destination touches H. This covers both ends of the two middle adders and the exterior ends of the outer adders. At the other end of an outer adder, a pure high-y Z charge is also impossible: its diagonal image has every Walsh label of highest y bit t>=1, but the exterior algebra has none, giving leak one. Hence at every boundary all pure Z masks have y component in {0,1}. In particular every H-adjacent boundary has the corresponding restriction on pure X masks.

## 4. Conditional collision mass eliminates the middle pure translations

Assume m>=3. At both ends of either middle adder, pure X and pure Z masks have second components in {0,1}. Take a pure X charge with shift (a,b), b in {0,1}, at the source of one such adder U=A_s. Its image is a permutation matrix M. For each XOR displacement d, the portion of M at that displacement has sign function 1[D(q)=d] on output columns q=(x,q_y), with D the permutation's displacement.

All Pauli labels in the target algebra B having the same X shift d have phase masks differing by pure Z masks in B. Hence after factoring one fixed character their phase functions depend only on x and the low bit q0 of q_y. If there is no label of shift d the projection contributes zero. Otherwise project into the larger space of all such functions times that character. Conditional expectation and the triangle inequality bound the projected squared norm by

    ||E_B M||_2^2 <= E_(x,q0) sum_d Pr[D(q)=d | x,q0]^2.       (2)

This uses only the target pure-Z restriction, and allows mixed Pauli labels and arbitrary diagonal frequencies on x.

Write R=2^m, N=R/2, q_y=2u+q0. The low source bit y0=q0 xor x0 and

    delta=s*((x xor a)-x) + ((y0 xor b)-y0),
    Delta=floor((q0+delta)/2) mod N.

The upper part of the displacement on y is u xor (u+Delta mod N), with u uniform. The x displacement and the low y displacement are fixed conditionally. If Delta is neither 0 nor N/2, the least nonzero bit v of Delta is below the top bit, and bit v+1 of u xor (u+Delta) takes both values equally often as u_v varies. Its collision probability is therefore at most 1/2. The exceptional Delta have collision probability one.

Except for b=0 and a in {0,R/2}, at least half the (x,q0) slices have nonexceptional Delta:

- b=0, a even and neither zero nor R/2: the lowest nonzero bit of the signed difference is the lowest bit of a, so every Delta is nonexceptional.
- b=0, a odd: the two q0 values give consecutive Delta. At most one is exceptional since N/2>=2.
- b=1, a odd: delta is even; toggling q0 toggles y0 and changes Delta by +/-1, so at most one is exceptional.
- b=1, a even: put v=s*((x xor a)-x)/2, independent of x0. At x0=0 both q0 give Delta=v; at x0=1 they give v-1 and v+1. If v is exceptional both neighbors are nonexceptional, and if v is nonexceptional the two x0=0 slices already suffice.

Equation (2) gives at most 3/4 captured squared norm, so leakage is at least 1/2. If b=0,a=R/2 the image is exactly X_x^(R/2) X_y^(R/2), a pure X prohibited at the destination; its leak is one. Only the trivial shift remains. The same reasoning with s reversed proves the claim at the other endpoint. The middle adders thus have no nonidentity pure X at either end.

## 5. Return to generator-wise transport

Every adder has an endpoint facing a middle adder across H. A pure Z charge on that endpoint would become a forbidden pure X in the middle. The diagonal part there consists only of scalars. The opposite endpoint also has no nonidentity pure Z: a transported traceless diagonal Pauli would be orthogonal to the entire receiving algebra, giving leak one in one of the directions.

Consequently at any target algebra two different Pauli labels cannot have the same X shift. For an arbitrary source Pauli, its image M is a signed permutation (up to global phase). The coefficient of any target Pauli of shift d has magnitude at most p_d=Pr[D(q)=d], by the trace formula. Hence

    ||E_B M||_2^2 <= sum_d p_d^2.

If the displacement of the source shift (a,b) is nonconstant, choose the least bit j<m-1 at which a or b has a one. Lower input bits are unchanged. The XOR of the two carries or borrows at j+1 is affine in x_j,y_j with nonzero linear part b_j*x_j+a_j*y_j, even after conditioning on the lower bits; contributions of higher shift bits are constants in that bit. Thus bit j+1 of the displacement is balanced, max_d p_d<=1/2, and the captured squared norm is at most 1/2. If neither shift has a bit below the top, the displacement is constant (the fixed-shift classification in Section 4.1).

When the displacement is constant, at most one label contributes to E_B M. If the original phase mask has a high y bit, the local quadratic computation in Section 3 bounds every linear Walsh correlation by 1/2. Otherwise its image is exactly a Pauli. Therefore at eps<1/3 every source Pauli must map to a Pauli in the target algebra. Equality of ranks gives generator-wise transport in both directions. Section 4.2 of FIBER_SEPARATORS.md then implies that four alternating adders leave only scalars. This is a contradiction to r>=1.

For m=2, a direct coefficient lattice supplies the small-width argument. For either sign the adder is linear on the two high bits, and its only nonlinear term is quadratic on the two low bits. For any Pauli image the displacement's varying part is confined to a single high y bit and is affine in the two low bits. Its sign as a function of output columns is a quadratic on the two low bits times a linear character on the two high bits. In computing a Pauli coefficient, summing over the high bits either vanishes or leaves a normalized sum of signs over four low-bit assignments, or two assignments satisfying a nonconstant affine constraint fixing the displacement. The nonzero sums are even integers divided by four. Every nonzero coefficient therefore has magnitude at least 1/2. Any omitted label gives leak >=1/2. At eps<1/3 all seven edges transport the algebras exactly, and Section 5.1 (or the independently audited two-adder rigidity theorem) gives the same contradiction. This completes the uniform theorem.

## 6. Operational corollaries

Let r be fixed and let P_z,Q_w be the minimal projections of C,B, all of common rank d. Define the normalized overlaps

    T_(w,z)=tr(Q_w U P_z U^*)/d.

T is doubly stochastic, and in the orthonormal bases of normalized projections it represents E_B Ad_U restricted to C. Thus ell=sqrt(1-sigma_min(T)^2). For any claimed sector permutation pi, put delta=max_z(1-T_(pi(z),z)). Relabel so pi is the identity. Both the maximum column and row sum of |T-I| are at most 2 delta, giving ||T-I||_(2->2)<=2 delta. When delta<=1/2,

    ell^2 <= 4 delta(1-delta).

If ell>=1/3, every permutation has some sector whose maximally mixed state is misrouted with probability at least

    delta_*=(1-sqrt(8/9))/2 = 0.0285954792...

(The case delta>1/2 is immediate.) Across four adders at least one macro has this property. This is a worst-sector, maximally-mixed-within-sector guarantee; it does not assert equal leakage for a specified algorithm input.

If V is any exact fiber unitary for the chosen centers, then ell(U;C,B)<=2||U-V||_op by expanding the difference of conjugations. On an obstructed edge ||U-V||_op>=1/6.

## 7. A uniform LCU exception-budget lower bound

In the exact Section 2.2 certificate let U=sum_j c_j V_j, where every V_j is a unitary transporting the same declared incoming and outgoing center, but its sector permutation may depend on j. Define L=sum_j |c_j|>=1. For a fixed source sector z, normalized Frobenius norms of the blocks give

    sum_w sqrt(T_(w,z)) <= L.                                  (3)

Indeed each term V_j has a single nonzero destination block on that source, of normalized Frobenius norm one. Apply the triangle inequality and sum the destinations.

If L<sqrt(2), each column has a unique entry >1/2: otherwise sum sqrt(T_(w,z))>=sqrt(2). The large entries occupy distinct rows by double stochasticity, so they define a permutation. For a column with large entry 1-delta_z, (3) gives L>=sqrt(1-delta_z)+sqrt(delta_z). Since 0<=delta_z<1/2, if delta is the largest delta_z then

    L^2-1 >= 2 sqrt(delta(1-delta)) >= ell.

If L>=sqrt(2) the last inequality holds because ell<=1. Thus every exact LCU of this form satisfies ell<=L^2-1. In particular any fixed nontrivial-rank certificate for four alternating arithmetic islands requires at least one macro with

    L >= sqrt(4/3) = 1.154700538...

For a chain of K adders, disjoint consecutive four-adder windows (including their three internal Hadamards) each incur this price. All other L factors are at least one. Hence, in the notation of Section 2.2,

    Lambda >= (4/3)^(floor(K/4)/2),
    Lambda^4 >= (16/9)^floor(K/4).

This is a lower bound on the particular LCU branch-budget parameter, including exceptional Hadamards if present. The latter expression is the overhead factor in the stated sufficient runtime/variance bound, not a lower bound on actual variance, sample complexity, or all classical algorithms. It leaves open alternative contractions, macro fusion, state-dependent or approximate expansions, non-Pauli sector algebras, and small-factor decompositions of the full active space.

## 8. Verification and limitations

The standard-library Node.js script approximate_sector_checks.js independently checks the local Fourier pairing and marginal weights, the exact combined-shift commutator, the full displacement atom bound, the conditional collision bound and the m=2 Pauli coefficient lattice. It uses integer arithmetic, exact Walsh transforms and explicit basis enumeration. Run

    node approximate_sector_checks.js > regenerated_approximate_sector_receipt.json
    cmp approximate_sector_receipt.json regenerated_approximate_sector_receipt.json

The attached receipt records widths and counts. These finite checks corroborate local estimates; they do not constitute an exhaustive optimization over all approximate centers. The uniform bound follows from the analytic proof. The proof is a working mathematical result pending independent external review and formal verification. No QPU, GPU, or compiler benchmark was needed. The constant 1/3 is a proved floor, not claimed optimal.
