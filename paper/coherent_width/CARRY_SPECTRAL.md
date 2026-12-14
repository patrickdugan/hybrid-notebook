# Temporal purity as a local replica-defect spectral measure

Companion to CARRY_STATIONARY.md, CARRY_WEIGHTED.md and the [depth-ten second-moment certificate](https://github.com/patrickdugan/hybrid-notebook/blob/2a01849460ee67230ced63a7361d566328495f43/paper/coherent_width/CARRY_MOMENTS.md). We develop a separate all-depth route to the temporal purity question. The previous work is retained unchanged. Homogeneous all-addition is used for the certified numerical bounds; the operator construction also works for homogeneous subtraction. No assumption of a finite-dimensional stationary memory in temporal depth is needed.

## 1. Results

The stationary paired-cut purities P_K of the fixed-H homogeneous chain are the moments of a unique probability measure on the unit circle. More precisely, there is an explicit unitary T on the tracial Hilbert space of the infinite paired-bit lattice, with two replicas, such that

    P_K = <I,T^K I>,    T(X)=D alpha(X).

Here alpha is the thermodynamic limit of Heisenberg evolution by the two-copy arithmetic/Clifford step, and D is an explicit unitary boundary defect. Both have controlled local approximations. For any integer b>=1 the orbit vector T^K I has an approximation supported on at most 2(K+1)b paired sites, with normalized 2-norm error at most 11 K 2^(-b/2). This gives a local infinite-volume spectral problem without nonlocal half-chain swap operators.

The following implications hold at arbitrary depth:

- Exponential decay of P_K is equivalent to a density of its spectral measure that extends holomorphically to an annulus containing the circle.
- Absence of the single atom at 1 is equivalent to decay to zero in temporal Cesaro mean and to absence of all atoms of this measure. This uses nonnegativity of every purity; it does not imply pointwise decay without another argument.
- The known certified moments through depth ten already give the uniform bound 0.242974389 on the mass of every atom. In particular the infinite temporal Cesaro mean of purity is at most this number.

The finite data still cannot prove exponential decay using only positivity of the Toeplitz moment matrices, the universal ratio constraints, and the coarse exponential exact-rank bound. We exhibit explicit probability measures matching the same actual first ten moments and satisfying all those constraints for every later depth, with exponential decay, inverse-quadratic decay, or a nonzero limiting purity. These are abstract admissible continuations of the spectral constraints, not constructions of additional arithmetic circuits.

## 2. Exact two-replica identity

For finite lower and upper widths t,u, let A=A_s with s in {-1,+1}, W=A H_all, and d=2^(2(t+u)). For K>=1, W^K=U_K H_all, where U_K is the chain with K arithmetic islands. The rightmost Hadamard is local across the paired spatial cut and cannot change the operator Schmidt coefficients.

Let S swap the lower physical register between two replicas and act as identity on the upper register. On the two-copy matrix algebra use normalized trace tau=Tr/d^2 and inner product <X,Y>=tau(X*Y). Put alpha(X)=(W tensor W)* X (W tensor W). The normalized unitary Choi state gives the identity

    P_K(t,u) = tau(S alpha^K(S)).

Indeed, the purity of the lower output-reference subsystem is the expectation of its swap on two copies of the Choi state. Transfer the reference swap to the input physical register by the maximally entangled vector identity; the swap is real and symmetric, so its transpose is unchanged. This gives precisely the displayed normalized trace. It holds also at K=0 with P_0=1. Negative powers give the same real values, since the adjoint of a unitary has the same operator Schmidt coefficients.

The swap S is a unit vector in the operator Hilbert space. Consequently every finite Toeplitz moment matrix [P_|i-j|(t,u)] is PSD: it is the Gram of the vectors alpha^i(S). The stationary spatial limit exists by CARRY_STATIONARY.md, so these finite inequalities persist. The next section constructs an explicit limiting unitary realizing them, rather than using only abstract Toeplitz positivity.

## 3. Local thermodynamic limit of the Heisenberg step

Index paired bit sites by the integers, with the cut between sites -1 and 0. Each site has two physical bits in each of two replicas, hence local dimension 16. Embed finite matrix algebras by tensoring identities outside their supports, using the normalized trace. Their completion in the trace 2-norm is the Hilbert space H_tr. Denote the finite-interval two-copy Heisenberg evolution above by alpha_I, acting as identity outside interval I.

**Local approximation lemma.** For a local observable O supported in an interval J, let J_b enlarge J by b sites at either end. For every finite interval I containing J_b,

    ||alpha_I(O)-alpha_(J_b)(O)||_2 <= 8 ||O||_op 2^(-b/2).       (1)

The same estimate holds for the inverse evolutions.

Proof: first work on one copy, splitting I into a lower exterior block, J_b, and an upper exterior block (an empty exterior is allowed). Compute the base modular additions separately on the blocks, writing their retained coordinates as x,z. The exact lower-to-center correction is an increment/decrement controlled by the outgoing lower carry/borrow. Approximate this correction by acting only on the lowest b bits of the center block. It agrees with the full correction unless these b bits wrap, an event of probability at most 2^-b for uniform basis input. The exact center-to-upper correction is controlled by the true center carry/borrow. Instead compute it from the highest b bits of the base center output: for addition use z_top<x_top, and for subtraction use z_top+x_top>=2^b. The base carry/borrow is correctly computed unless the comparison is ambiguous (z_top=x_top for addition, or z_top+x_top=2^b-1 for subtraction), also of probability 2^-b. The incoming correction can change the true outgoing center carry/borrow only on a center wrap, already covered by the lower-margin wrap event.

These statements can be checked directly from z=(y+s*x) mod R on each block of radix R. Since each base addition is a permutation, its output x,z is uniform for uniform basis input. The two truncated corrections are reversible and commute, since their center supports are disjoint. They both commute with every operator supported on J. The resulting approximate adder Atilde agrees with A on all basis columns outside a union of two events of total probability <=2*2^-b. Therefore ||A-Atilde||_2<=2*2^(-b/2). This is normalized Hilbert-Schmidt distance between the permutation matrices, not operator norm distance.

For two copies the tensor product difference is at most twice this error. Conjugating O costs at most another factor 2||O||_op by telescoping the two unitary multiplications. The exterior base adders and the truncated corrections disappear from Atilde's conjugation of O. All-wire H is site local. This proves (1). For inverse evolution, first conjugate O by H, which preserves its support and norm, and use the same adder argument with sign reversed. The argument does not require O to be a computational or Pauli observable.

For each fixed local O, (1) makes the net alpha_I(O) Cauchy as I exhausts the lattice. The same is true of the inverse. Each finite map is an isometry on H_tr, so both limits extend strongly to isometries on the whole Hilbert space. They are inverses: strong convergence of uniformly bounded maps preserves products, and the finite compositions are identities. The resulting alpha is unitary on H_tr, preserves I and the normalized trace, and agrees on local vectors with the trace-norm-bounded Heisenberg limit. In particular bounded local observables have limits represented by bounded operators of no greater operator norm, by strong convergence of their multiplications on local vectors. This provides the multiplication and composition used below; one may equivalently work in the standard tracial infinite tensor-product von Neumann algebra.

## 4. The defect and its twisted evolution

For each finite I containing both shores, put D_I=S_I alpha_I(S_I). Factor A as local lower and upper adders following a controlled shift, whose control is the lower input carry/borrow c and whose target is the upper y increment by s*c. This factorization is exact because the upper local adder commutes with y shifts. The local adders and H commute with S_I in the two-replica system. If P_c projects onto lower inputs with carry/borrow c and V increments the upper y, then

    D_I = H_2^* [ sum_(a,b in {0,1}) P_a^(1) P_b^(2)
                      tensor V^(s(a-b)) tensor V^(s(b-a)) ] H_2,

with H_2 the two-copy all-wire Hadamard. Before the H conjugation the defect is a controlled permutation with opposite upper shifts on the two replicas. This identity also follows by swapping the two lower controls in the inverse controlled shifts.

Let D_b be the exact same defect on the b nearest paired sites on each side of the cut, embedded by identity. For I extending at least b sites in each direction,

    ||D_I-D_b||_2 <= sqrt(8) 2^(-b/2).                            (2)

Indeed, truncating each lower carry/borrow to its highest b input bits differs only at the threshold of the truncated addition/comparison, an event of probability 2^-b. Replacing each upper shift by the corresponding modular shift of its lowest b bits differs only at a wrap, also of probability at most 2^-b (conditional on either shift direction). A union bound over the two lower and two upper operations gives mismatch fraction <=4*2^-b. Multiply by two for squared Hilbert-Schmidt distance of two permutation matrices, and conjugate by H. This proves (2). Thus D_I has a common local 2-norm limit D. Left multiplications by these unitaries and by their adjoints converge strongly: on a local bounded X their differences are bounded by ||X||_op times the defect 2-norm difference. They extend to inverse unitary maps on H_tr. We write their limit as multiplication by D.

Define T=L_D alpha. It is unitary. At finite volume define T_I the same way using D_I and alpha_I. They converge strongly to T. Their powers converge strongly at each fixed K. Using the swap involution, the ordered product telescopes:

    T_I^K(I) = D_I alpha_I(D_I) ... alpha_I^(K-1)(D_I)
             = S_I alpha_I^K(S_I).

Taking the inner product with I and passing to the spatial limit proves the claimed spectral representation P_K=<I,T^K I>.

There is also an explicit local approximation to the orbit. Start X_0=I, regarded as supported on the nearest b sites on each shore. At each step expand the current support interval by b sites at each end and set X_(j+1)=D_b alpha_(expanded interval)(X_j). These are local unitaries. Equations (1) and (2), with ||X_j||_op=1, give error at most (8+sqrt(8))*2^(-b/2) per step compared with T X_j. Because T is unitary the errors telescope, proving the bound 11 K 2^(-b/2), with support at most 2(K+1)b sites. Thus for any tolerance epsilon a vector approximation requires O(K log(K/epsilon)) sites. This supplies a concrete infinite-volume defect problem. The estimate does not assert that T mixes in time: alpha is unitary, and the orbit may return close to I.

## 5. Temporal spectral criterion and the long-time average

By the spectral theorem for T, with cyclic vector I of norm one, there is a probability measure nu on the unit circle satisfying

    P_K = integral z^K d nu(z),    K in Z.

It is unique because trigonometric polynomials are dense in continuous functions on the circle. Real, even moments make nu conjugation symmetric. This also follows from the finite-volume swap spectral measures and weak compactness. Each P_K is in [0,1] and for K>=0 the carry rank upper bound implies P_K>=2^-K. We use the established recurrence bound 1/2<=P_K/P_(K-1)<=2 for K>=1. The sharper coarse rank upper bound of CARRY_LANGUAGE gives P_K>=1/[20(1.98664)^K] for the all-addition chain.

**Temporal mean.** For any z on the circle the average of 1,z,...,z^(N-1) tends to 0 unless z=1, where it is one; its modulus is at most one. Dominated convergence gives

    lim_(N->infty) N^(-1) sum_(K=0)^(N-1) P_K = nu({1}).

By applying the same argument to the double measure and z conjugate(w),

    lim_(N->infty) N^(-1) sum_(K=0)^(N-1) P_K^2
        = sum_z nu({z})^2.

The diagonal of the product measure has the displayed atomic mass (the nonatomic part contributes zero by integrating its singleton masses). Since 0<=P_K<=1, the second limit is at most the first. Hence absence of the single atom at 1 is equivalent to absence of all atoms of nu and to zero Cesaro mean of P_K. In that case the proportion of K with P_K>=epsilon tends to zero for every fixed epsilon>0. In operator language, nu({1}) is the squared norm of the projection of I onto ker(T-I). Thus an all-depth proof of density-one small purity can focus on that invariant projection; it need not first exclude each possible spectral phase separately.

**Exponential criterion.** Suppose P_K<=C rho^K, rho<1. The Laurent series

    f(z)=1+sum_(K>=1) P_K(z^K+z^(-K))

converges holomorphically in rho<|z|<1/rho. On the circle its Fourier moments agree with nu, so nu has this real nonnegative density relative to normalized Haar measure. Conversely, a density with a holomorphic extension to any annulus containing the circle has exponentially bounded Fourier coefficients by Cauchy's integral formula on two concentric circles inside the annulus. This proves equivalence to the desired exponential purity upper bound. The spatial transfer gap does not give this temporal analytic property.

## 6. A rigorous finite-moment atom bound

Use the following outward intervals, in millionths, from the pinned prior stationary receipts. Depths 1--5 come from the exact rational stationary solves, 6--7 from carry_temporal_receipt.json, 8--9 from carry_weighted_receipt9.json, and 10 from carry_moment_receipt10.json. All provenance is pinned to commit 2a01849460ee67230ced63a7361d566328495f43 and checked during publication.

| K | Lower | Upper |
|---:|---:|---:|
| 0 | 1000000 | 1000000 |
| 1 | 500000 | 500000 |
| 2 | 268888 | 268889 |
| 3 | 151197 | 151198 |
| 4 | 86337 | 86338 |
| 5 | 49645 | 49646 |
| 6 | 28749 | 28751 |
| 7 | 16918 | 16932 |
| 8 | 10083 | 10085 |
| 9 | 6025 | 6027 |
| 10 | 3620 | 3630 |

Let w be the nonnegative rational vector with denominator 10000 and numerator

    (1556,798,767,754,750,750,750,754,767,798,1556).

It sums to one. For any phase z0, the polynomial q_(z0)(z)=sum_(j=0)^10 w_j(z/z0)^j equals one at z0. Therefore

    nu({z0}) <= integral |q_(z0)(z)|^2 d nu
               <= sum_(i,j) w_i w_j upper(P_|i-j|).

The second inequality uses positivity of the w's and the real nonnegative purity coefficients, bounding each phase factor by its absolute value. Exact rational arithmetic gives

    nu({z0}) <= 2429743884599 / 10000000000000 < 0.242974389.

This applies to every atom, in particular to the invariant projection at 1. It also bounds both temporal averages in Section 5 by 0.242974389 (the square-average bound alternatively follows from the maximum atom mass). The trial polynomial was chosen near the finite Toeplitz least-squares minimizer; soundness uses only the stated rational vector and upper interval endpoints. No optimality claim is made. This is a uniform upper bound on a temporal average, not an exponential upper bound on individual purities.

## 7. Exact limits of the finite-moment approach

We now demonstrate the need for additional arithmetic dynamics beyond the known prefix and basic spectral constraints. The proof works for every choice of actual moments p_j in the certified intervals above, so it matches the exact unknown values p_j=P_j, not just one arbitrarily rounded sample.

The Poisson kernel of parameter 1/2 has moments 2^(-|j|) and pointwise minimum 1/3 relative to Haar measure:

    f0(e^(i theta)) = (1-1/4)/(1-cos(theta)+1/4) >= 1/3.

Every p_j, j<=10, is at least 2^-j, and the exact sum of upper perturbation bounds is

    E = sum_(j=1)^10 (upper(p_j)-2^-j) = 1959561/16000000.

In particular altering only the first ten Fourier coefficients while keeping the Poisson tail produces a positive density with lower bound 1/3-2E=2121317/24000000. The actual eleven-by-eleven Toeplitz matrix is therefore at least that multiple of the identity: evaluate any degree-ten polynomial against this explicit positive measure with the same first ten moments. This is a certificate of strict positive definiteness, independent of a floating eigensolver.

Consider three possible tails, with n>=1 and a=p_10.

**Exponential continuation:** set p_(10+n)=a(3/5)^n. All tail moments dominate the Poisson moments since a>=2^-10 and the ratio exceeds 1/2. Their total excess over the Poisson tail is at most (3/2)upper(a)-2^-10. The Fourier series with these coefficients defines a density f with integral one. By the triangle inequality relative to f0 its pointwise lower bound is 1/3-2[E+(3/2)upper(a)-2^-10] = 119177/1500000>0. It has exponential decay and a holomorphic annulus.

**Polynomial continuation:** set p_(10+n)=a/(1+n/3)^2. The successive ratio is at least 9/16>1/2, so again the tail dominates Poisson. The total tail is at most 3a, by the integral of the decreasing positive function (1+x/3)^-2 on [0,infty). Its absolutely convergent Fourier series defines a continuous density at least 1/3-2[E+3upper(a)-2^-10]=51421/750000>0. This measure is nonatomic and its moments decay to zero, but their inverse-quadratic tail precludes exponential decay or a holomorphic annulus.

**Nondecaying continuation:** set p_(10+n)=a for all n>=1. Use the measure

    a delta_1 + [(1-a)+2 sum_(j=1)^10 (p_j-a) cos(j theta)] d theta/(2 pi).

It has mass one and the required Fourier moments. To certify positivity of its continuous part, compare with f0. For each j<=10 an upper bound on |p_j-a-2^-j| is the larger absolute value of the two interval endpoints obtained by subtracting the opposite endpoints of a. Bound the discarded Poisson tail by 2^-10 and the changed constant term by upper(a). The exact rational lower bound on the continuous density is 820793/6000000>0. The atom a lies in [0.003620,0.003630] and the purity moments have that nonzero limit.

For every continuation all moments are nonnegative and <=1. The prefix intervals imply the universal ratio bounds; every tail has successive ratio >=9/16 and <=1. Starting from p_10>=2^-10, each continuation therefore satisfies p_K>=2^-K. Since 9/16>1/1.98664, and the certified prefix lies above the coarse compressed-rank lower bound, every tail satisfies p_K>=1/[20(1.98664)^K] as well. They are all positive-definite sequences because the defining measures are positive. This last comparison uses the coarse analytic rank bound, not an assertion that all exact automaton counts or all physical constraints are matched.

These constructions show that the known finite moments, Toeplitz positivity, these ratio inequalities and the coarse rank bound together are insufficient even to choose between temporal mean mixing and persistent purity. They also show that proving the single invariant projection vanishes, while sufficient for density-one decay, will not by itself settle exponential decay. The explicit twisted dynamics in Section 4 is the additional structure that a successful temporal proof must exploit.

## 8. Verification and next target

Run Node.js 18+:

    node carry_spectral_checks.js > regenerated_spectral.json
    cmp carry_spectral_receipt.json regenerated_spectral.json

The checker uses exact BigInt fractions for the spectral inequalities. It independently computes small dense Choi flattenings and the two-replica swap trace with unnormalized integer Hadamards, checking normalization and the Toeplitz Gram condition by rational elimination. Integer representability of every dense sum is guarded explicitly. The boundary locality oracle compares truncated three-block corrections with full addition/subtraction on every basis input for its declared partitions, and the defect oracle checks the replica formula independently by composing full arithmetic with swaps and inverse arithmetic. The receipts record the exact counts. The finite checks corroborate the local formulas; the norm estimates and the infinite spectral construction are analytic arguments valid at arbitrary depth.

The previous 40-step stationary proposal failure and the successful depth-ten weighted certificate are left intact. This study does not run another expensive stationary solve at depth eleven. The temporal rate problem is unresolved. The next concrete theoretical target is to bound the projection of I onto ker(T-I) for the explicit boundary cocycle, then to control the regularity of the remaining spectral measure, or alternatively to prove an averaged weighted contraction directly. External review and Lean verification remain open. No GPU or QPU experiment is claimed.
