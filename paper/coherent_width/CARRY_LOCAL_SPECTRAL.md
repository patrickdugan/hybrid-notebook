# Local eigenvector exclusion and the joint cut/temporal spectrum

Companion to [the replica-defect spectral construction](https://github.com/patrickdugan/hybrid-notebook/blob/f35424fd3ab25dd79072f7da866c126cfadd51e6/paper/coherent_width/CARRY_SPECTRAL.md). We retain all previous proofs. The step is the homogeneous signed binary adder followed in Heisenberg order by the all-wire Hadamard, using the same sign at every time. There are two replicas and the cut is between paired sites -1 and 0. Norms on operators are normalized trace 2-norms unless specified.

The objective is to determine whether the temporal spectral measure of the identity vector has an atom at 1. We obtain two rigorous restrictions on possible atomic vectors. These do not yet exclude such an atom.

## 1. No finitely supported eigenvectors, at any phase

Use the infinite tracial Hilbert space and unitary T(X)=D alpha(X) constructed in CARRY_SPECTRAL.md. Let J be any finite interval of n>=1 paired sites containing the cut (the cut may be at its endpoint). Write R=2^n. For every local operator X supported on J and every complex phase lambda with |lambda|=1, we prove

    ||(T-lambda I)X||_2 >= ||X||_2 / [sqrt(2)(R+sqrt(R))].       (1)

In particular no nonzero finite-support operator is an eigenvector at any phase, even if it is non-Hermitian or nonunitary. This is a lower bound for local trial vectors in the full infinite-volume residual, rather than an eigenvalue statement about a finite-volume truncation.

### 1.1 Conditioning on the exterior carry histories

Take a finite interval containing J and nonempty exterior blocks on both sides. Let S_- exchange the replicas only on the lower exterior, and S_J exchange them on the sites of J below the cut. Write Y=S_J X. For this section A denotes the product of the two finite signed adders, and H denotes the product of all two-replica Hadamards; H_J acts on J. Since the half swap S=S_- S_J commutes with H and squares to identity, the residual of T_I(X)=S alpha_I(S X) has norm

    || A_tw^* Y A - lambda H_J Y H_J ||_2
      = || Y A - lambda A_tw H_J Y H_J ||_2,
    A_tw=S_- A S_-.

The two permutations A and A_tw agree on the exterior lower outputs. Their incoming carry/borrow bits to J are respectively c=(a,b) and bar(c)=(b,a), where a,b are the lower exterior carries of the two replicas. These bits are independent under the trace and their probabilities converge to 1/2 as the exterior lower width grows.

Use local computational words z=(x_1,y_1,x_2,y_2) on J, where y_i in this notation is the *base center output* after the incoming carry has been included. Put U_c=V_1^a V_2^b A_J, where A_J is the product of the two modular adders on the center and V_i is the signed unit increment on center y_i. For a word z in center output coordinates define d_c(z) as the pair of its outgoing carries/borrows. The single-replica formula is

    addition:    d_a(x,y)=1[y<x+a],
    subtraction: d_a(x,y)=1[y+x+a>=R].

These expressions follow by solving for the modular input y. They include x=R-1 or x=0 without special cases.

Let Pi_c be the orthogonal entry-mask projection on the local operator Hilbert space which retains an entry (z',z) precisely when d_bar(c)(z')=d_c(z). Define

    L_c=lambda U_bar(c) H_J Y H_J U_c^*.

In the upper exterior the two branches apply shifts labeled by the outgoing carry pairs. Distinct pairs have orthogonal permutation matrices in the normalized trace inner product: a shift by one, or its inverse, has trace zero on any nonempty upper block. The local upper adders can be removed on the input side and commute with these shifts. Hence direct conditioning on the lower exterior basis word and changing the center input variable to z gives the exact conditional squared residual

    e_c^2 = ||Pi_c(Y-L_c)||_2^2
            + ||(I-Pi_c)Y||_2^2 + ||(I-Pi_c)L_c||_2^2.

This is valid for arbitrary complex matrix entries of Y. In the infinite-volume limit, strong convergence of T_I and the equal limiting probabilities give

    e^2=||(T-lambda I)X||_2^2=(1/4) sum_c e_c^2.             (2)

We have ||Y-L_c||_2 <= sqrt(2) e_c and ||(I-Pi_c)Y||_2<=e_c.

### 1.2 Anchor and translation estimates

Let B_0 be the center diagonal projector onto the first replica's ambiguous outgoing-carry threshold: y_1=x_1 for addition, and y_1+x_1=R-1 for subtraction. On that set d_a flips as a varies. Holding b fixed and varying a, the first outgoing bit for z' depends on b, whereas the corresponding bit for z depends on a. Thus for every entry of Y with column in B_0, at least one of the two masks in each pair rejects it. Summing over the four masks and using (2) gives

    ||Y B_0||_2 <= sqrt(2) e.                               (3)

Also L_(1,b)=V_2 L_(0,b) V_1^*. Therefore

    ||Y V_1 - V_2 Y||_2 <= sqrt(2)(e_(0,b)+e_(1,b)).

Choose the better of b=0 and b=1 and apply Cauchy-Schwarz. The resulting bound is

    delta:=||Y V_1-V_2 Y||_2 <= 2 sqrt(2) e.                (4)

For j=0,...,R-1 let B_j=V_1^j B_0 V_1^(-j). They are mutually orthogonal and sum to identity, since for each x_1 the threshold singles out one y_1 and the shift cycles that entire register. Write u_j=||Y B_j||_2. Unitary invariance and the reverse triangle inequality imply

    |u_(j+1)-u_j| <= ||(Y V_1-V_2 Y)B_j||_2.

The sum of the squared right sides is delta^2. By Cauchy-Schwarz along a shortest path on the cycle,

    u_j <= u_0 + sqrt(dist(j,0)) delta.

Because R is even, the sum of these distances equals R^2/4. Taking the Euclidean norm over j and using (3)-(4) gives

    ||X||_2=||Y||_2=(sum_j u_j^2)^(1/2)
        <= sqrt(R) u_0 + (R/2) delta
        <= sqrt(2)(sqrt(R)+R)e.

This proves (1) for all phases and both signs.

### 1.3 Consequence for an arbitrary eigenvector

Let Z be an actual Hilbert-space eigenvector of T at lambda, and E_J the trace-preserving orthogonal projection onto the finite local operator space. With X=E_J Z and epsilon_J=||Z-X||_2, unitarity gives ||(T-lambda I)X||_2<=2 epsilon_J. Orthogonality of the projection and (1) give

    epsilon_J >= ||Z||_2 / sqrt(1+8(R+sqrt(R))^2).           (5)

In particular a nonzero spectral projection Z=Pi_lambda I of the identity, if present, must have genuine spatial tails. It cannot have local projection error o(2^(-n)) as n increases along intervals containing the cut. The bound is small at large n. It cannot rule out square-summable eigenvectors with slower tails and therefore cannot establish atomlessness.

## 2. Exact finite-local variational obstruction

There is a simple atom upper-bound method which adds one arbitrary local correction to the identity. For a vector X, the quantity ||I+(T-I)X||_2^2 upper-bounds the mass at phase 1, since projection onto ker(T-I) cancels the correction. We tested whether restricting X to the two paired sites nearest the cut could improve the earlier 0.242974389 cyclic-polynomial bound.

In the Y=S_J X frame, compress T to the local operator space. The exact compression Rloc is

    Rloc(Y) = (1/4) sum_c H_J U_bar(c)^* Pi_c(Y) U_c H_J.

Indeed this is the conditional trace of A_tw^* Y A over the exteriors, with the same orthogonality of the upper shifts as above. The left swap transformation is unitary on the local operator space. Let S_J also denote the vector of the local swap. The variational functional is

    f(Y)=1-2 Re <b,Y> + <Y,M Y>,
    b=(I-Rloc^*) S_J,  M=2I-Rloc-Rloc^*.

Its quadratic part equals the full squared residual, so (1) gives M >= I/(8 R^2). The minimizer exists. For any candidate Y with r=b-MY,

    f(Y)-8 R^2 ||r||_2^2 <= min f <= f(Y).

This follows by completing the square using the positive operator M. The real coefficients and real b allow the minimization over real matrices (an imaginary part adds a nonnegative quadratic term).

At n=2 and the cut between its sites, a floating conjugate-gradient iteration proposes Y on the 2^(-20) grid. The checker computes Rloc and its adjoint exactly on the integer candidate via a masked permutation sum and an integer Walsh-Hadamard transform, with denominator 4D0 where D0=R^4 is the local two-copy Hilbert-space dimension. Integer range guards ensure every transform addition is exact. BigInt inner products and fractions evaluate f and the squared residual exactly. The enclosing interval for the *optimal* local-only variational bound is

    [0.717666,0.717667] (outward rounded).

This fails to improve the prior cyclic bound. The result is a rigorous negative for the specified two-site, one-correction variational strategy, not a lower bound on the spectral atom itself. Joint local and temporal Krylov corrections, larger local windows, or genuinely nonlocal estimates remain possible.

## 3. A commuting spatial cut translation

Let beta be translation by one paired site toward higher significance, acting on the tracial Hilbert space. The limiting Heisenberg automorphism alpha commutes with beta: finite-window approximations translate to the corresponding finite-window approximations at the next site and converge on every local vector.

For the cut after site j-1, denote the defect and twisted evolution by D_j and T_j. Let s_j be the local replica swap at site j. At finite volume the half swaps at adjacent cuts differ by s_j. Taking limits gives

    D_(j+1)=s_j D_j alpha(s_j),
    T_(j+1)=L_(s_j) T_j L_(s_j)= beta T_j beta^(-1).

Here L_s is left multiplication by s, and s_j is a self-adjoint unitary. Thus the operator

    B=L_(s_0) beta

is unitary and commutes with T=T_0. For positive j, B^j I is the swap string from 0 to j-1; for negative j it is the swap string from j to -1. Since the normalized trace of a swap of two four-dimensional spaces is 1/4,

    <I,B^j I> = 4^(-|j|).

The joint spectral theorem on the cyclic subspace of I gives a probability measure mu on the product of two unit circles, with joint moments

    p_(k,j)=<I,T^k B^j I>= integral z^k w^j d mu(z,w).

Its temporal marginal is the previous measure nu.

### 3.1 Asymmetric Choi cuts

The commuting shift has a physical interpretation. At finite volume write S_j for the half swap at cut j. The swap string is S_0 S_j, and T_j^k I is the limit of S_j alpha_I^k(S_j). Hence

    p_(k,j)=lim_I tau(S_0 alpha_I^k(S_j)).

This is a two-replica Choi purity with the *input/reference* cut at 0 and the *output* cut at j. It holds for all integer k,j, including negative k by using the adjoint unitary. Consequently all these coefficients are real and nonnegative.

For a finite unitary Choi state, the reduced subsystem formed by the input-left and output-left portions has both of its marginal density matrices maximally mixed. If their dimensions are a,b, any eigenvalue lambda0 of this reduced state satisfies lambda0<=min(a,b)/max(a,b). To see this, take its eigenvector, whose reduced state on the larger component has rank at most min(a,b) and therefore an eigenvalue at least 1/min(a,b). Positivity of the remaining spectral terms bounds lambda0 times that eigenvalue by 1/max(a,b). The purity is at most the largest eigenvalue. The input and output dimensions here differ by 4^|j|. Hence

    0 <= p_(k,j) <= 4^(-|j|)                                (6)

uniformly over all times. Also

    4^(-|j|) P_k <= p_(k,j) <= 4^|j| P_k.

Indeed changing one cut adds or removes a subsystem of dimension 4^|j|. For any bipartite density operator rho_AB,
Tr(rho_A^2)/dim B <= Tr(rho_AB^2) <= dim B Tr(rho_A^2).
The first inequality is Hilbert-Schmidt Cauchy-Schwarz on partial trace, the second follows from rho_AB <= dim B (rho_A tensor I_B) by pinching the B indices and multiplying the positive order inequality by rho_AB before taking trace. These bounds pass to the limit.

## 4. Exact first temporal moment at every spatial momentum

For homogeneous addition or subtraction, the full first joint-moment row is

    p_(1,j)=4^(-|j|) [1-2^(-|j|-1)].                       (7)

For a proof take j>=0, and split the sites into t input-low sites, j intermediate sites, and u remaining high sites, with t,u>=1. The output-low subsystem contains both the low and intermediate blocks. Output-local inverse modular adders on these two output shores remove the local arithmetic. The remaining unitary is the controlled high y increment/decrement from the carry/borrow of the t+j lower bits. All initial Hadamards can be moved to the input reference and are local to its declared cut. The normalized Choi state after these transformations is a uniform sum over computational low and intermediate words, with the intermediate reference on the opposite shore. Different intermediate words are orthogonal there. For each fixed intermediate word, tracing over the high reference and output also distinguishes the two possible carries exactly, since the two high shift Choi vectors are orthogonal. Thus the reduced purity is 4^-j times the average, over intermediate words, of the sum of squares of the two carry probabilities conditioned on that word.

The intermediate block propagates the lower carry only at the threshold x_mid+y_mid=2^j-1 for addition or x_mid=y_mid for subtraction. The fraction of such words is 2^-j, including j=0. Else its outgoing carry is constant over the low word. On a propagating intermediate word the probability of lower carry or borrow is p=(2^t-1)/(2*2^t). The exact finite purity is therefore

    4^(-j) [1-2^(-j) 2p(1-p)]
      = 4^(-j) [1-2^(-j-1)(1-4^(-t))].

Taking t to infinity proves (7) for j>=0. For j<0 exchange the input and output via the adjoint arithmetic, remove its local Hadamards, and translate the cuts. The adjoint reverses the sign; the formula is the same for both signs. The independent checker verifies the finite formula directly by flattening sparse permutation Choi matrices with unequal cuts, without computing carry-history Grams.

Use normalized Haar measure on the spatial circle and the Poisson kernel
F_r(w)=sum_(j in Z) r^|j| w^j. The spatial marginal of mu has density F_(1/4). The complex measure obtained by weighting mu by z has spatial density F_(1/4)-(1/2)F_(1/8), by (7) and Fourier uniqueness. Hence the first conditional temporal moment, at spatial phase w, is exactly

    E[z | w] = 1 - F_(1/8)(w)/(2 F_(1/4)(w)).

It is real. Evaluating the ratio as a rational function of cos(arg w) gives the uniform range

    19/54 <= E[z | w] <= 43/70.

The endpoints occur at w=-1 and w=1 respectively. This is an explicit momentum-resolved constraint at arbitrary spatial width and offset. No high-depth stationary iteration is used.

## 5. A temporal atom would occur at almost every spatial momentum

For any temporal phase lambda define the spatial measure
mu_lambda(A)=mu({lambda} x A). Its Fourier coefficients satisfy

    a_j(lambda)=lim_(N->infty) N^(-1) sum_(k=0)^(N-1) lambda^(-k) p_(k,j),

by dominated convergence applied to the Cesaro geometric sum on the joint spectral measure. Equation (6) gives |a_j(lambda)|<=4^(-|j|). Therefore mu_lambda has a continuous density, given by the absolutely convergent Laurent series

    g_lambda(w)=sum_(j in Z) a_j(lambda) w^(-j),

which extends holomorphically to the annulus 1/4<|w|<4. Fourier uniqueness proves it is the density of the positive measure; on the circle it is real and nonnegative. If mu_lambda has nonzero mass, the holomorphic function is not identically zero. Its zeros on the circle are then finite (an accumulation point on the circle lies inside its annulus). Thus g_lambda is strictly positive at almost every spatial momentum, and the same holds for g_lambda/F_(1/4), the conditional mass of this temporal phase.

In particular any atom at 1 would be a flat spectral component of the temporal evolution in the joint cyclic representation, with nonzero identity weight at almost every spatial momentum. Proving the absence of this component on *any* positive-measure set of spatial momenta is sufficient to exclude it globally. The absence of compactly supported eigenvectors alone does not prove absence of a flat component for an infinite-dimensional internal space. This proof supplies a sharper formulation of the outstanding invariant-projection problem; it does not prove temporal mixing.

## 6. Exact replay and remaining work

Run Node.js >=18:

    node carry_local_spectral_checks.js > regenerated_local_spectral.json
    cmp carry_local_spectral_receipt.json regenerated_local_spectral.json

The checker independently contracts full finite-register arithmetic and its lower-exterior-swap conjugate against sparse central matrices, then compares the cross trace to the exact conditional mask formula. It checks the anchor, translation and coarse coercivity inequalities on each trial and both real eigenphases. The general inequality follows from the analytic proof for every complex phase. The local variational certificate uses floating CG only for proposing a trial, with integer/dyadic residual and objective evaluation and the proved coercivity lower bound for soundness. The unequal-cut Choi oracle enumerates permutation columns and computes the Gram purity exactly for both signs, both cut orientations, and small widths. The checker records its exact test counts. No new deep stationary solve, GPU, QPU or compiler benchmark was run.

The concrete next target is the joint temporal/spatial fiber at phase 1: derive a momentum-dependent equation whose kernel excludes the cyclic vector on a positive-measure arc, or strengthen (5) using the invariant equation itself to rule out all square-summable solutions with nonzero identity overlap. Exponential purity decay would still require control of temporal spectral regularity even after atomlessness. External mathematical review and Lean verification remain outstanding.
