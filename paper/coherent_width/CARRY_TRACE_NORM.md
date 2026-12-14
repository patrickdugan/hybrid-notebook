# Trace-transfer nonnormality, an exact period criterion, and sparse Bell-return bounds

Companion to [CARRY_BELL_RETURN.md](https://github.com/patrickdugan/hybrid-notebook/blob/aa38cd8f920b0f9efd0f8d3c48f1103c0fd1194d/paper/coherent_width/CARRY_BELL_RETURN.md), CARRY_STATIONARY.md, and CARRY_SPECTRAL.md. We retain all prior proofs and bundles. The chain has one fixed sign (all addition or all subtraction) and all-wire Hadamards. We work in the same chronological carry-history convention. No deep stationary Gram solve is required.

## 1. Results

Three results narrow the ordinary pure-point index problem.

1. The raw carry-trace matrix Z_k is power bounded in spatial length, and its spectral radius equals one **if and only if** the ordinary infinite-volume automorphism a has period dividing k. In that exceptional case it has a unique, algebraically simple peripheral eigenvalue, necessarily +1 or -1. Thus the exact period question becomes an integer determinant test at two specified values, with no assumption of invertible stationary Grams. Slow trace-transfer eigenvectors cannot lie in the transient directions excluded by the stationary Gram support.
2. **The unweighted Euclidean operator norms of Z_k grow exponentially along an infinite depth sequence.** An explicit four-layer carry trial proves, for both signs and every integer r>=2,

       ||Z_(4r)||_op > (203/192)^r / 8.

   In particular the norm is rigorously greater than one at depth 160. This disproves the proposed uniform Euclidean contraction approach. It does not contradict contraction in a stationary metric or spatial power boundedness.
3. A dimension-free sparse Bell-test bound uses the local arithmetic approximation, without the exponential virtual dimension of the carry transfer. If s_k=f_(k,1) and r selected sites have separation at least 2kb+1, then

       f_(k,j) <= s_k^r + 8 r k 2^(-b/2),
       j >= 1+(r-1)(2kb+1).

   Consequently a fixed positive single-site failure gap suffices for vanishing joint Bell return on the time horizon k log(k+1)=o(j). A proper finite-index ordinary point algebra would require return times beyond this horizon. The iterated late-time limit that would establish infinite index remains open.

These results separate two kinds of difficulties: Euclidean nonnormality of the virtual matrices and long-time local channel recurrence. Neither is a proof of temporal atomlessness.

## 2. CP domination and a period criterion without support inverses

Let D=2^k, C_alpha be the integral local tensor of W^k for W=A_s H_all, including all k unnormalized paired Walsh matrices, and M_alpha=C_alpha/2^(k+1). Its CP transfer is

    F(X)=sum_alpha M_alpha X M_alpha^*.

The extra input Hadamard relative to the original k-adder tensor is a unitary change of the physical Choi index and leaves F unchanged. Write G,H for its positive stationary Grams, tr G=1, tr H=D, tr(GH)=1. From CARRY_STATIONARY we have

    F^n(X) -> H tr(G X),
    ||F^n(I)||_op <= D.

The uniform power bound follows also from diag(F^n(I))=1, since F^n(I) is PSD. Its exact exponential convergence bound at fixed k is O_k(q_k^n) in any fixed finite-dimensional matrix norm, where q_k=2^(-1/(8k+6)); this uses the explicit Choi estimate there, not just the eigenvalue bound.

The local Bell contraction of CARRY_BELL_RETURN is

    B_k=sum_i C_(i,i), Z=Z_k=B_k/2^(k+2),
    S(X)=Z X Z^*, f_(k,j)=tr(G S^j(H)).

The physical Bell vector is normalized: Z=(1/2)sum_i M_(i,i). Complete it to an orthonormal physical basis of the sixteen Kraus indices. In that basis Z is one Kraus operator, so F-S is completely positive. For every positive X, S^n(X)<=F^n(X) by induction. In particular

    ||Z^n||_op <= sqrt(D)                               (1)

for all spatial lengths n>=0. Hence rho(Z)<=1, and Jordan blocks at modulus one have size one.

Suppose Z has a unit-modulus eigenvalue lambda, with nonzero eigenvector v. Let X=vv^* and p=tr(GX). Since S^n(X)=X, passing to the limit in X<=F^n(X) gives

    X <= p H.

In particular p>0. Applying S^j to H>=X/p gives f_(k,j)>=tr(GX)/p=1. It equals one because it is a probability. At j=1 the compressed one-site channel has Bell fidelity one. Equivalently every one-site normalized Hermitian Pauli overlap tau(P a^k(P)) is one (each is at most one and their average is one). Norm preservation implies a^k(P)=P. Translation then gives a^k=id on all local matrices and their tracial closure. Conversely if a^k=id, then f_(k,j)=1 for all j; rho(Z)<1 would force f_(k,j)->0, a contradiction. This proves the equivalence.

There is at most one peripheral eigenvector direction. For a unit eigenvector v the PSD difference G^(1/2)(H-vv^*/p)G^(1/2) has trace zero, hence vanishes. Thus R=G^(1/2) H G^(1/2) has rank one. Every unit eigenvector maps under G^(1/2) into that same line, nontrivially. If there were two linearly independent peripheral eigenvectors, some nonzero combination w would satisfy G^(1/2)w=0. But then

    Z^n ww^* Z^(*n) <= F^n(ww^*) -> 0,

contradicting a uniform positive lower bound on ||Z^n w|| in their finite-dimensional span (the diagonal phase action on an eigenbasis is boundedly invertible). By (1) there is no generalized Jordan vector. Since Z is real, a nonreal peripheral eigenvalue would have its conjugate as a second eigenvalue. Thus the unique simple eigenvalue is +1 or -1.

This reduces period exclusion at any proposed k to two exact integer nonsingularity certificates:

    det(B_k - 2^(k+2) I) != 0,
    det(B_k + 2^(k+2) I) != 0.                           (2)

Either determinant vanishing is itself a certificate of period, under the already proved stationary transfer theorem. In that case precisely one sign occurs. The modular checks in this bundle verify (2) for k=1,...,8, independently for both signs via the reversal identity below. This is a normalization and criterion check; the previous purity proof excluded periods through 19 for all-addition, so no expanded all-addition finite period range is claimed.

### Slow modes and stationary support

If Zv=lambda v with v in ker G, then p=0 and

    |lambda|^(2n) vv^* <= F^n(vv^*) = O_k(q_k^n).

Thus |lambda|<=sqrt(q_k). Likewise if v has a nonzero projection onto ker H, compress the same order inequality to ker H. The stationary term pH disappears, giving the same bound. Every eigenvector with |lambda|>sqrt(q_k) therefore lies in supp H and has positive G weight. This argument needs no lower bound on the nonzero Gram eigenvalues.

A canonical contraction uses the actual stationary metric. From Z H Z^*<=H, the range of Z H^(1/2) lies in supp H. On that support set

    V=H^(+1/2) Z H^(1/2), rho=H^(1/2) G H^(1/2),

where + denotes the support inverse. Then V V^*<=I on the support and

    Z^j H^(1/2)=H^(1/2) V^j,
    f_(k,j)=tr(rho V^j V^(*j)), tr rho=1.

This is the meaningful stationary contraction, even at singular H. A bound uniformly below one on a bounded spatial power of V would imply the desired uniform Bell decay. A mere bound on the raw Euclidean norm is impossible by the next theorem.

## 3. Explicit exponential lower bound on the raw trace norm

Use physical symbol x+2y, the integer Walsh matrix W0=2(H tensor H), and partial permutations A_(d,c) for a single adder site. For temporal depth k, the integral trace transfer has entries

    B_k[c,d] = tr_phys(A_(d_k,c_k) W0 ... A_(d_1,c_1) W0),

where c,d are entire temporal histories. Thus Z_k=B_k/2^(k+2). The two-bit Hadamard normalization 2^-k and normalized physical trace 1/4 explain this denominator.

Choose the following integer carry vectors of length sixteen, indexed by four chronological bits with the earliest bit least significant:

    u=(0,1,-1,1,1,-1,1,1,-1,1,0,-1,0,1,-1,0),
    v=(0,-1,1,2,-1,1,0,-1,0,0,1,1,0,-1,0,0).

Both have squared Euclidean norm 12. Define the four-layer physical contraction before the Walsh normalizations by

    M0=sum_(c,d) u_c v_d A_(d_4,c_4) W0 ... A_(d_1,c_1) W0.

Exact multiplication gives

    M0 = [[-58,  60,  32,-22],
          [ 20, -30, -62,  0],
          [ 24, -62,-166, 92],
          [ 30,  44,   0,-22]].

With normalized carry trials u/sqrt(12),v/sqrt(12) and normalized Hadamards the physical contraction is M0/192. Repeating the same carry trial independently in every four-layer block gives unit Euclidean vectors U_r=(u/sqrt(12))^(tensor r), V_r=(v/sqrt(12))^(tensor r). Linearity in the histories factors the contraction into the product of the same physical matrix. Closing the physical trace around time yields the exact equality

    U_r^T Z_(4r) V_r = tr(M0^r)/(4 * 192^r).             (3)

This is an algebraic test on the virtual transfer, not a state-preparation or stationary-history assertion.

The characteristic polynomial of M0 is

    p(t)=t^4+276 t^3+16784 t^2+515776 t+21504000.

It has one real root in (-204,-203) and another in (-67,-66), certified by the opposite endpoint signs:

    p(-204)=3512832, p(-203)=-2222843,
    p(-67)=-569083, p(-66)=199728.

The sum of the other two roots is between -7 and -5 by the coefficient of t^3; their product is between 1500 and 41^2 by the constant term and the two real root brackets. Their discriminant is therefore negative, so they are complex conjugates, each of modulus below 41. These conclusions do not require numerical root computation. The trace of a power is the sum of the powers of eigenvalues counted with algebraic multiplicity, regardless of Jordan form. For r>=2,

    |tr(M0^r)| > 203^r - 67^r - 2*41^r > (1/2) 203^r.

The last inequality follows from 2(67^2+2*41^2)<203^2 and the fact that both smaller ratios decrease with r. Applying (3) to the operator norm proves

    ||Z_(4r)||_op > (1/8)(203/192)^r,     r>=2.          (4)

For subtraction the single-site partial permutation is the transpose of the addition partial permutation at the same c,d. Transposing a physical trace reverses the temporal product and moves the Walsh matrices to the opposite side, which has no effect after cyclic trace. Thus B_k^(-)[c,d]=B_k^(+)[rev(c),rev(d)], with rev reversing the chronological bits. The two trace matrices are related by an orthogonal permutation similarity, so (4) holds for both signs.

The following rational lower bounds are rounded downward to six decimal places:

| Arithmetic depth | Lower bound on raw Euclidean operator norm |
|---:|---:|
| 80 | 0.380895 |
| 160 | 1.160652 |
| 256 | 4.419547 |
| 400 | 32.839076 |

The large-depth entries are analytic consequences of the fixed four-layer witness, not dense constructions of exponentially large matrices. They establish growth of singular norm, not growth of spectral radius. Equation (1) bounds the latter by one at every fixed depth. Nonnormality matters.

If H is positive definite, the stationary contraction gives ||Z||<=sqrt(kappa(H)), where kappa is the Euclidean condition number. More generally any full-rank metric Q>0 satisfying Z Q Z^*<=Q must obey

    kappa(Q) > (203/192)^(2r) / 64     at depth 4r.

This follows by conjugating Z with Q^(1/2) to a contraction and undoing the similarity. Thus no uniformly well-conditioned full-space metric can repair the Euclidean norm test. A singular H or a projected effective quotient may behave differently. We do not infer any lower bound on the norm of the stationary compression V, on its spectral radius away from a period, or on the actual Bell return, from (4).

## 4. Dimension-free sparse Bell-test bound

The virtual dimension grows with k. Instead use the local approximation estimate of CARRY_SPECTRAL directly on the ordinary graph state

    omega_k(x^op tensor y)=tau(x a^k(y)).

The single-copy version of its one-step locality estimate is

    ||a(O)-a_(J_b)(O)||_2 <= 4 ||O||_op 2^(-b/2),

for O supported on J, where J_b expands it by b sites in each direction and a_(J_b) is finite-window Heisenberg evolution. For completeness: the truncated lower correction and upper comparison disagree with full arithmetic only on two events of probability at most 2^-b each. The resulting permutation distance is at most 2*2^(-b/2), and conjugation costs at most twice this times ||O||_op. The other exteriors and corrections commute with O. This is the previous two-copy locality argument with one copy instead of two.

For any fixed site i and any norm-one local observable there, apply successive finite-window steps on windows expanding by b on each side. Their composition is a unitary conjugation a_tilde_i supported on the final interval [i-kb,i+kb]. Telescoping in the trace 2-norm gives

    ||a^k(O)-a_tilde_i(O)||_2 <= delta=4k 2^(-b/2).

It holds for all local Pauli observables using the same finite conjugation, whose output operator norms are one. Let b_i be the Bell projector at site i in the doubled graph-state algebra. With the sixteen normalized Hermitian Pauli operators P on that paired site,

    b_i = (1/16) sum_P P^op tensor P.

The equality follows by orthonormal basis invariance from the local matrix-unit formula for the maximally entangled projection. Its expectation is s_k=f_(k,1), independent of i.

Take any r sites at distances at least 2kb+1. Their approximant windows are disjoint. Expand the product of their Bell projections in Pauli operators. For each tuple P_1,...,P_r, the corresponding graph-state trace is tau((product_i P_i) (product_i a^k(P_i))). Replacing the second product by the local approximants changes it by at most r delta: the product telescopes, with all other factors of operator norm at most one, and trace Cauchy-Schwarz controls each term. The weights of the expansion sum to one, so this is also a bound on the Bell product expectation.

In the approximant trace the windows are disjoint; factors commute and the product trace factors. Each approximate one-site Bell expectation is in [0,1] because it comes from a finite unitary channel with the exterior maximally mixed. Its distance from s_k is at most delta by the same Pauli expansion. Comparing products costs at most r delta again. Hence

    |omega_k(product b_i)-s_k^r| <= 2r delta = 8rk 2^(-b/2).

The Bell projectors commute. Passing every test in a consecutive j-site interval implies passing its selected subset, so for j>=1+(r-1)(2kb+1),

    f_(k,j) <= min(1, s_k^r+8rk 2^(-b/2)).              (5)

The result holds for all positive integers k,b,r, and does not use a finite-dimensional virtual-state condition number.

If 1-s_k>=p>0, take r>=ceil(log(2/epsilon)/p) with natural logarithm, and b>=max(1,ceil(2 log_2(16rk/epsilon))). Then s_k^r<=epsilon/2 and the second term in (5) is at most epsilon/2. Thus it suffices to have

    j >= 1+(r-1)(2kb+1).

For fixed p and epsilon the right side is O_(p,epsilon)(k log(k+1)). In particular for any sequence k=k(j) satisfying k log(k+1)=o(j) and a uniform p>0, f_(k,j)->0. At each fixed nonperiodic k the single-site gap is positive by Section 2, so this also proves quantitative spatial decay without a stationary support inverse. For a fixed k and j tending to infinity, one can choose b and r of order sqrt(j/k) with a sufficiently small constant in r, obtaining a stretched-exponential bound up to polynomial prefactors. The bound is not uniform when k is unrestricted compared to j or the single-site gap vanishes.

### Proper finite-index return times

Suppose the actual ordinary pure-point algebra N is proper and has finite index I_N. Let c=1/I_N>0 and c_1=Tr(K_1)/16. If c_1=1, every one-site Pauli would be in N (equality for an orthogonal projection), and spatial translation would give N=M, contrary to properness. Hence c_1<1.

Along the common weak return sequence from CARRY_BELL_RETURN, f_(k_r,j)->c_j>=c at each fixed j and f_(k_r,1)->c_1. Thus whenever k is a sufficiently late return time with f_(k,j)>=c/2 and 1-s_k>=(1-c_1)/2, it must obey

    j < C k log(k+1)

for a finite constant C depending only on c,c_1. This follows from (5) with epsilon=c/4 and p=(1-c_1)/2. It quantitatively constrains the missing order of limits. It does not exclude such late return sequences, nor does it treat the ordinary fully pure-point alternative N=M (where c_1=1).

## 5. Exact replay and remaining questions

Node.js >=18, no dependencies:

    node carry_trace_norm_checks.js > regenerated_trace_norm.json
    cmp carry_trace_norm_receipt.json regenerated_trace_norm.json

The checker independently multiplies the local 4-by-4 matrices of the four-layer witness, obtains the characteristic coefficients by exact Newton identities, verifies all root-sign and magnitude inequalities, and checks the depth-160 and other rational bounds. It constructs the local tensors independently by a direct integer carry/Walsh recurrence through depth eight; every addition is bounded by 4^k for the local amplitude sum. It checks 87,380 sign-reversal entries, four repeated-block contractions at depths four and eight for the two signs, 32 exact CP-rotation and transfer trace checks, and sixteen full modular ranks of the two period determinants (prime 1009). The latter cover depths one through eight for either sign by the exact reversal.

A separate dense finite-register oracle computes noncontiguous Bell probabilities by partial trace and by the Pauli supertrace, with six comparisons and 6,291,456 bounded integer summands. Six additional product-block fixtures verify factorization and joint-event monotonicity. These are exact checks of the local graph algebra and normalization, not tests of the infinite-volume bound at large depths. The conditional packing schedules in the receipt use rational error targets; the assumed failure probabilities in those examples are explicitly hypothetical, not measurements of unknown high-depth returns. No large-depth dense matrix, GPU, QPU, new stationary Gram solve or compiler benchmark is run.

The next targets are a genuinely uniform stationary-metric bound for the trace transfer, an all-depth integer proof of (2), or an independent temporal mixing witness that proves infinite index. Raw Euclidean trace norm contraction has been disproved, and fixed-time spatial decay now has a dimension-free rate, but the ordinary infinite-time return problem persists. The previous Jones-index theorem, all other companion results, and their evidence are unchanged. Independent mathematical review and Lean verification of these new results remain outstanding.
