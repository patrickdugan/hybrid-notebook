# Active-block rigidity of alternating binary modular adders

Companion to the [exact nonlinear-center audit](https://github.com/patrickdugan/hybrid-notebook/blob/eb5c8d2327b184d10556548720b1a24944059c86/paper/coherent_width/NONLINEAR_CENTER_AUDIT.md) and [approximate sector obstruction](https://github.com/patrickdugan/hybrid-notebook/blob/499457533765b8ee3a0312c892e72a77a64bf8e9/paper/coherent_width/APPROXIMATE_SECTORS.md). This note addresses the independent active factors allowed in Section 2.1 of FIBER_SEPARATORS.md, with zero sector bits. The previous files and bundles remain unchanged.

## 1. The theorem and its contract

Let n=2m, m>=2, and let A_s map (x,y) to (x,y+s*x mod 2^m), s in {-1,+1}, on two full m-bit registers. At each macro boundary choose an arbitrary Clifford frame and a tensor partition of all n active qubits into nonempty factors. An admissible product-block macro V maps the incoming tensor factors to the outgoing factors by a size-preserving permutation and a unitary on each factor. Equivalently, V is a product of arbitrary local unitaries and a block permutation between the declared Clifford frames. A sequence must use the same declared partition on the two sides of each shared boundary; block identities can move. All comparisons are on the full unitary, in operator norm (global phases may be optimized).

Set

    c_* = 2 sin(pi/16) = 0.3901806440...

**Single-adder theorem.** If ||A_s - V||_op < c_*, one factor has at least 2m-1 qubits. If the partition is nontrivial, its widths are precisely (2m-1,1). The physical Pauli plane of the remaining one-qubit factor transports exactly as Paulis through A_s to the designated output factor.

**Chain theorem.** For K>=3 such adders, of arbitrary independently chosen signs, separated by all-wire Hadamards, any nontrivial moving product-block certificate has at least one macro whose operator-norm approximation error is at least c_*. The maximum exact active-block width is therefore n for K>=3 (that is, the minimum possible largest factor is n). For K=1,2 the minimum possible largest factor is n-1. For m=1 all the macros are Clifford and one-qubit factors suffice using moving Clifford frames.

The first theorem excludes even a partition into two moderately large factors, in arbitrary Clifford coordinates. The second theorem excludes the final one-qubit spectator. Both bounds concern fixed macro interfaces and full-unitary product-block representations; they do not constrain general tensor-network contractions, arbitrary non-Clifford frame changes, fused macros, state-specific simulation, or gate decompositions into sums of block products.

## 2. Pauli labels and a robust mixed-derivative lemma

Represent Pauli labels by (v,z) in F2^(2n), with X shift v and Z mask z. Write omega for the binary symplectic form. A Clifford tensor partition is an orthogonal direct sum of nondegenerate symplectic subspaces W_i, of dimension 2k_i for a k_i-qubit factor. The corresponding local matrix algebra is the complex span of its Pauli labels. Let L be the pure Z Lagrangian and let T_i be the X projection of W_i, so the T_i span the full translation space T=F2^n. They need not form a direct sum.

Suppose U^* Z U=M is diagonal with sign (-1)^f(w) for a physical Pauli Z. If V is an admissible product-block macro, N=V^* Z V is a tensor product of local unitaries in the incoming frame. A physical output Pauli is itself a product across every Clifford partition; this is why no locality assumption on Z is needed.

For two input Paulis P,Q in different factors, write M_P=PMP^*, M_Q=QMQ^*, M_PQ=PQ M (PQ)^*, and similarly for N. In the product frame,

    N N_P^* N_PQ N_Q^* = I,

since P and Q affect distinct factors and the local factors cancel in this order. For M, the same four-term expression is diagonal with sign

    (-1)^(Delta_v Delta_w f),

where v,w are the X shifts of P,Q and Delta_v f(x)=f(x+v)+f(x) over F2.

For unitaries define the angular metric

    d(S,T)=2 arcsin(||S-T||_op/2).

It equals the supremum over unit vectors xi of the angle between S xi and T xi on the real unit sphere of the complex Hilbert space (use the real part of the inner product). The spherical triangle inequality implies the triangle inequality for d; unitary multiplication is isometric on either side. Thus d(M,N)<=2d(U,V). Conjugation and adjoints are isometric, so the distance between the two four-term expressions is at most 8d(U,V). If ||U-V||_op<c_*, this is strictly less than pi. Any negative diagonal sign has angular distance pi from I. Therefore

    Delta_v Delta_w f = 0 for all v in T_i, w in T_j, i!=j.       (1)

The exact Boolean identity (1) follows from a constant operator-norm approximation tolerance, independently of n and the number of blocks.

## 3. What mixed-derivative vanishing entails

Put T_(-i)=sum_(j!=i) T_j and L_i=L intersect W_i. The annihilator of T_(-i) in the dual of T is precisely L_i: orthogonality to the other X projections is symplectic orthogonality of a pure Z label to the other W_j. In particular dim L_i<=k_i.

By (1), for v in T_i the function Delta_v f is invariant under T_(-i). If v also belongs to T_(-i), its derivative is invariant under T_i too, by symmetry of the mixed derivative and the same invariance applied to directions in T_i. Hence this derivative is constant on T. Let R=sum_i(T_i intersect T_(-i)); derivatives in R are constant and define a linear functional there. Choose C_i a complement of T_i intersect T_(-i) in T_i. Then

    T = R direct_sum (direct_sum_i C_i).

Indeed the spaces span T; projection to T/T_(-i) identifies C_i with that quotient and kills R and the other C_j, proving directness. Extend the linear functional on R to a linear function ell on T, zero on each C_i. Using (1) to add directions in distinct C_i one at a time gives

    f(x)=constant+ell(x)+sum_i g_i(x mod T_(-i)).

Thus the Walsh support S of the real sign (-1)^f is a translate of a Minkowski sum of Walsh supports S_i contained in L_i. Because the W_i are a direct sum, the sum is unique and no Fourier coefficient cancels. In particular |S|=product_i |S_i| and span(S_i-S_i) is contained in L_i.

This argument allows general entangled Clifford frames: it does not assume the computational basis states factor across the blocks.

## 4. Irreducibility of the carry spectrum

Write d=m-1 and let j=0,...,d-1 index the lower bits. For addition use p_j=x_j+y_j and q_j=x_j; for subtraction use p_j=1+x_j+y_j and q_j=x_j (all these formulas are binary). Both carry and borrow obey

    c_(j+1)=q_j(1+p_j)+p_j c_j,  c_0=0.

The most significant output y bit is x_d+y_d+c_d. The nonlinear part is a multiplexer

    c_d=q dot g(p),

where g(p)=0 if all p bits are one, and otherwise g(p)=e_j for the highest index j with p_j=0. Its sign h(p,q)=(-1)^(q dot g(p)) has normalized Walsh coefficient

    hhat(a,b)=2^(-d) sum_(p:g(p)=b) (-1)^(a dot p).

Consequently its support S0 has exactly the following fibers:

    b=0:       every a in F2^d;
    b=e_j:     every a supported on positions j,...,d-1;
    otherwise: empty.

In particular its affine direction span is the entire 2d-dimensional space of lower-bit masks. At b=e_(d-1) the fiber has only two points, differing by e_(d-1) in the a coordinate.

**Fourier indecomposability.** Suppose S0 is a translate of a sum of supports of real Boolean signs in independent linear mask subspaces, as in Section 3, allowing an invertible linear change of frequency coordinates. For d>=2 its projection onto b is the affinely independent set {0,e_0,...,e_(d-1)}. If two summand supports vary in b, choose a nonzero projected difference from each. Distinct differences would give four distinct points in this projection summing to zero, a forbidden parallelogram. Thus all such differences in both supports must equal a single nonzero vector. Any further varying support must use that vector as well. The projected sum would then have only two points, a contradiction. There is exactly one summand varying in b.

All other summands have differences purely in a. Fix a tuple giving a sum with b=e_(d-1) and vary one of those other summands while keeping the rest fixed. Its translated support must fit in the two-point fiber, so has cardinality at most two. A real Boolean sign has no two-point Walsh support: the square of A chi_u+B chi_v would have nonzero nonconstant coefficient 2AB at u+v. Thus each of these other summands has singleton support. For d=1, the full support has four points; unique sums and the same impossibility of two-point Boolean support exclude two or more nonsingleton factors. In every case the entire affine direction span is contained in one mask subspace L_i.

The physical high-bit phase differs from h by an affine invertible coordinate change and a linear character. Its Walsh support differences therefore span

    L0 = span{Z_x,j,Z_y,j : 0<=j<m-1}.

All these physical lower-bit Z labels must belong to a single input factor W_i whenever (1) holds for U=A_s and Z=Z_y,m-1. Applying the argument to the inverse macro A_-s and V^* gives the same property at the output. We call these the carry factors. They are unique at their respective boundaries because L0 is nonzero and the factor subspaces intersect trivially. Since L0 is isotropic, each has at least 2m-2 qubits.

## 5. The spectator is necessarily Clifford-transported

Write W_c,W'_c for the two carry factors. They must be the matched factors under V: the lower-bit Pauli Z_x,0 belongs to both and A_s fixes it. If V sent W_c to a different factor, V Z_x,0 V^* would be a traceless unitary in a factor different from the one containing Z_x,0. They are orthogonal in normalized Hilbert-Schmidt norm, so their distance is sqrt(2). But conjugation by U and V differs on any norm-one Pauli by at most 2||U-V||_op<2c_*<sqrt(2), also in normalized Hilbert-Schmidt norm. This is impossible.

Let W_rest=W_c^perp_symp and W'_rest=(W'_c)^perp_symp, the sums of the remaining factor spaces. Every Pauli label P in W_rest commutes with L0. Its X shifts a,b on x,y are therefore each either zero or e=2^(m-1). These shifts transport through A_s with fixed displacement (a,a xor b), since adding or subtracting the top power of two simply flips the top bit.

For a fixed-displacement Pauli with phase masks l,r on x,y, the output sign is

    (-1)^(l dot x + r dot (y-s*x mod 2^m))

up to a global phase. If r has highest set bit t>=1, all Walsh support differences lie in L0: the nonlinear carry/borrow terms involve only bit positions below t, while all higher dependence is linear. Furthermore each Walsh coefficient has magnitude at most 1/2. To see this, fix all variables except x_(t-1),y_(t-1). The sign exponent, including any linear Walsh character, has the form x_(t-1)y_(t-1)+alpha*x_(t-1)+beta*y_(t-1)+gamma, with fixed alpha,beta,gamma on that slice. Its mean is +/-1/2, so averaging slices gives the bound.

Every two distinct Pauli labels in this support differ by a nonzero member of L0. The target algebra spanned by W'_rest can contain at most one of them, since W'_rest intersects L0 trivially. Its projection captures at most 1/4 of the squared normalized Hilbert-Schmidt norm. But V P V^* belongs to the rest algebra, and the distance from U P U^* to that algebra is at least sqrt(3)/2. This contradicts

    2 ||U-V||_op < 2c_* = 4 sin(pi/16) < sqrt(3)/2.

It follows that r is always in {0,1}. By the elementary fixed-shift and phase classification (Section 4.1 of FIBER_SEPARATORS.md), the rest subspace lies inside the Pauli-transportable space

    W = {(a,b,l,r): a,b in {0,e}, l arbitrary, r in {0,1}}.

For clarity, that space's restricted symplectic form has rank two: the only hyperbolic pair is X_x,m-1 with Z_x,m-1; the top y shift commutes with the low y phase. Since W_rest is nondegenerate, its dimension is at most two. If nonempty it is exactly the plane of one qubit. Its every Pauli transports to a Pauli label in W'_rest: otherwise the image would be orthogonal to that target algebra and at distance one, exceeding the bound 2c_*<1. Equal dimensions then give transport onto W'_rest.

This proves the single-adder theorem, including the exact Pauli transport of the spectator under the operator-norm approximation hypothesis. The bound is sharp for exact factor width: a post-adder CNOT from x_(m-1) to y_(m-1) cancels the dependence of the result on x_(m-1) for either sign, leaving that qubit untouched and an arbitrary unitary on the other 2m-1 qubits.

## 6. Three-adder frontier and tightness

For a nontrivial product-block certificate the block widths are preserved across every macro and, at each adder with error below c_*, the only partition is (2m-1,1). Its spectator plane transports generator-wise as above. A Hadamard is Clifford, so its exact image of a spectator Pauli also lies in the target spectator plane if the approximating product-block macro is within c_*: an absent label would again be orthogonal and at distance one. Thus the spectator plane would transport exactly across the entire chain.

The space W is invariant under either adder, with the same label action modulo phases:

    (a,b,l,r) -> (a,a xor b,l xor r,r).

At a shared cut between adders, the plane must lie in

    W intersect H_all W = span{X_x,m-1,Z_x,m-1}.

This is exactly one symplectic plane. With two adders the plane is allowed at the first output, and transports to both exterior boundaries. With three adders, the second adder sends X_x,m-1 to X_x,m-1 X_y,m-1, and the following Hadamard sends that to Z_x,m-1 Z_y,m-1, which is outside W. The plane cannot survive the third adder.

For tightness with two adders, choose the displayed plane at the shared cut (and its Hadamard image on the other side); transport it to the exterior cuts. A unitary conjugating the full Pauli algebra of a spectator onto a spectator algebra factorizes in suitable Clifford frames: after local unitary correction of the induced automorphism of the two-dimensional matrix factor, it commutes with the factor and hence acts only on its commutant. This also verifies that the plane construction gives actual product-block certificates, not just labels. For three or more adders a full n-qubit factor is always an exact certificate.

For K>=4, the earlier approximate-sector theorem also constrains the conditional product-fiber model with a fixed nonzero number r of Pauli sector bits. If each macro were within 1/6 in operator norm of a unitary exactly transporting those sectors, its algebra leakage would be below 1/3. Thus that previous theorem rules out such a uniform approximation. With r=0, the present result supplies the stronger full-factorization obstruction. These are separate contracts; no assertion about changing sector ranks is made here.

## 7. Why the result is representation-specific

A ripple carry gives a different, efficient representation of a fixed-length alternating-adder chain. Group the physical wires into bit-pair sites (x_j,y_j). The carry or borrow is a bond of dimension two along these sites, since the local reversible arithmetic transition has a single incoming and outgoing carry bit, with fixed initial carry and final carry discarded. This is an exact matrix product operator (MPO), not a tensor product of independent unitaries. All-wire Hadamards are site-local operators. Composition of K MPOs multiplies their bond dimensions, yielding an upper bound 2^K. For product input over bit pairs, an output matrix product state has the same bond bound, and any product-Pauli expectation is a standard double-layer contraction with polynomial cost in m and 2^K. This works also for subtraction with the borrow transition. It exhibits a concrete escape from the active-block obstruction at fixed K.

The [carry tensor receipt on the parallel development](https://github.com/patrickdugan/hybrid-notebook/blob/0c7bc82f64037aecbf646cb8a7ba59d82f7c0060/paper/coherent_width/carry_tensor_receipt.json) separately records exact CPU tests and modular rank certificates for addition chains. The current proof does not rely on those finite rank certificates. A depth-growing MPO lower bound across general contractions, and the cost of exact LCU sums of product-block macros with common partitions, remain distinct questions. The operator-norm distance to each individual product term alone does not establish an LCU budget floor.

## 8. Reproduction and scope

Run Node.js >=18 with no external dependencies:

    node active_block_checks.js > regenerated_active_block_receipt.json
    cmp active_block_receipt.json regenerated_active_block_receipt.json

The checker verifies the exact carry spectrum, its affine rank, the actual carry/borrow selector and the single-adder spectator construction through m=9. It computes full integer Pauli supports at m=2,3, checks the fixed-shift high-phase support geometry, and independently exhausts all 91,392 nondegenerate four-dimensional binary symplectic subspaces at m=2 for each sign. This tests all two-plus-two Clifford tensor partitions, rather than only physical wire partitions. It also checks every transportable Pauli on the computational basis and enumerates all candidate spectator planes through m=6. The receipt gives exact counts. Finite tests corroborate the analytic ingredients; the uniform approximation result follows from the mathematical argument, not numerical optimization of approximate unitaries.

This is a working mathematical proof pending external semantic review and formal verification. The threshold c_* is a certified floor, not claimed optimal. No native compiler benchmark, GPU training or QPU experiment was performed. No general simulation-complexity lower bound is claimed.
