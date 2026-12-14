# Bell-return transfer and finite-index spectral alternatives

Companion to the two-wall atomic factorization theorem at 32be8d2a0cc80d880760000a1897108ef8326b8c and the independent Jones-index note CARRY_INDEX.md, pinned at d1666c347396d798319ac0bf90f9adbc22feb70f. The parallel index proof was published while this calculation was running; we preserve it unchanged. We independently obtained the same index-density identity. This companion supplies further spectral restrictions, a return-channel criterion, and exact arithmetic formulas. No new deep stationary solve is needed.

## 1. Index density and spectral alternatives

Let M be the bilateral tracial matrix chain of four-dimensional paired sites, beta its spatial translation, a the ordinary single-copy Heisenberg automorphism, and N its pure-point algebra. Let d=4^j for j consecutive sites and K_j be the compression of the trace-preserving expectation E_N to that local operator space. Write I_N for the Jones trace of identity in the basic construction (possibly infinity).

The concurrent CARRY_INDEX.md theorem proves

    c_j = Tr(K_j)/16^j decreases to 1/I_N,
    A^2 <= 1/I_N,

where A is the total atomic mass of the one-wall temporal measure. In particular positive A forces an irreducible finite-index II1 subfactor N. The index proof works for initially nonfactor N. We independently checked its twirl argument: the Pauli conjugation average of the Jones projection e_N is an orthogonal projection in the basic trace L2 space, and its squared norm equals c_j. The nested averages converge to a bounded positive contraction commuting with left M. Translation invariance of the limit and spatial ergodicity force that contraction to be scalar. Its scalar value is 1/I_N by inner product with identity, or zero when the identity has infinite basic trace. The five exact finite-matrix fixtures below check the normalization, not the unknown actual index.

There are additional necessary restrictions on a finite-index N. Let Gamma be the ordinary temporal point eigenphases. It is a countable subgroup of the circle. Indeed, nonzero bounded eigenoperators x,y at phases lambda,mu have a nonzero product x beta^r(y) for some r, since

    ||x beta^r(y)||_2^2 = tau(x* x beta^r(y y*))
        -> ||x||_2^2 ||y||_2^2 >0.

The product has phase lambda mu and adjoints give inverses. Bounded eigenoperators suffice for every point eigenphase by bounded Cesaro spectral projections and L2 density. Countability follows from separability.

The closure of the ordinary time powers on N in pointwise L2 topology is a faithful compact abelian group of automorphisms: take the closure of the tuples (lambda^k) in the product of circles indexed by Gamma. The resulting diagonal actions on the eigenspaces preserve multiplication and adjoints, by uniformly bounded L2 limits; inverse tuples give inverse automorphisms. Every member commutes with beta. When N is a factor, a member implemented by a unitary v in N would have beta(v)=z v for a scalar phase z, by factoriality and commutation. Spatial mixing of beta forces v scalar. Thus every nonidentity member of this compact action is outer if I_N is finite.

### Finite eigenphase dichotomy

If Gamma is finite, it is a cyclic group of order q. Then a^q fixes N pointwise. For finite I_N its standard implementing unitary U_(a^q) on L2(M) commutes with left and right N, hence belongs to N' intersect the basic construction B. This is finite dimensional: the finite-index Jones tower gives [B:M]=[M:N] and [B:N]=[M:N]^2 and its relative commutants are finite dimensional. Therefore U_(a^q) has finite spectrum, so U_a has finite spectrum as well. Every vector is pure point and N=M; in particular a^q=id. Thus a proper finite-index N must have an infinite, dense eigenphase group.

For the one-wall twisted evolution T=L_D alpha, alpha=a tensor a, an ordinary period q implies a period of the wall moments. Let gamma be the lower-half replica exchange automorphism. At finite volume the half swap S gives D=S alpha(S) and Ad(D) alpha=gamma alpha gamma. This persists in the strong L2 limits on bounded local vectors from CARRY_SPECTRAL. Iteration gives

    Ad(T^k I) alpha^k = gamma alpha^k gamma.

If a^q=id, the unitary T^q I is central in the two-copy factor. Its trace is the nonnegative purity P_q, so T^q I=I. Hence T^q=id and P_(k+q)=P_k=P_(-k). Consequently if Gamma is finite, either I_N is infinite and the wall measure is atomless, or the whole ordinary automorphism is periodic and the wall measure is fully atomic. The pinned all-addition P_0,...,P_10 are strictly decreasing. All periods q<=10 are excluded by P_q=1; periods 11 through 19 are excluded by P_10=P_(q-10). Any periodic alternative must have period at least 20. This is not an all-period exclusion.

Standard background on the finite-index tower and relative commutants: Popa, Shlyakhtenko and Vaes, *Cohomology and L2-Betti numbers for subfactors and quasi-regular inclusions*, section 2.5, https://academic.oup.com/imrn/article/2018/8/2241/2870667 . The new deductions use the ordinary dynamics and spatial mixing; the basic-construction facts themselves are established mathematics.

## 2. Weak returns identify the index with local Bell fidelities

For any finite interval J of j sites define the compressed channel Phi_(k,J)=E_J a^k restricted to M_J, where E_J is trace-preserving local conditional expectation. Put

    f_(k,j) = d^(-2) Tr_HS(Phi_(k,J))
            = d^(-2) sum_b tau(P_b* a^k(P_b)),

with normalized Hilbert-Schmidt Pauli basis P_b and d=4^j. This normalized superoperator trace is the usual maximally mixed input entanglement fidelity (expand the normalized channel Choi state in matrix units), hence is real and between zero and one.

There exists a common increasing sequence k_r of positive times with U_a^(k_r) weakly convergent to E_N. Here are the details. For finitely many eigenphases simultaneous returns to a given neighborhood of one are syndetic: finitely many translates of that neighborhood cover the compact closure of the phase tuples. For finitely many continuous-spectral vectors and arbitrary test vectors, their correlations are small on a set of density one, by the Cesaro mean-square estimate for atomless complex spectral measures. The estimate follows by integrating the geometric sum against the product of the measure and its conjugate; the diagonal has mass zero. Intersect these times with the syndetic return set. Diagonalizing over countable dense test lists and decreasing tolerances gives the claimed common subsequence. This is a weak, not strong, limit on the continuous subspace.

It follows for every fixed j that lim_r f_(k_r,j)=c_j. Therefore

    1/I_N = lim_j lim_r f_(k_r,j),
    A^2 <= lim_j limsup_(k->infty) f_(k,j).              (1)

The second right side exists because local Bell probabilities decrease under interval inclusion. In particular a uniform-in-late-time spatial upper bound forcing it to zero suffices for wall atomlessness. This reformulates the index target as a scalar contraction in ordinary one-copy dynamics. It still requires control of arbitrarily late temporal powers.

More generally any weak operator cluster limit C of U_a^k preserves the norm of each pure-point vector, and the point subspace and its complement reduce C. Thus ||E_N(x)||_2<=||C(x)||_2. A weakly vanishing sequence of iterates of x certifies E_N(x)=0. For a family x_i in M the basic trace Cauchy-Schwarz calculation gives

    I_N >= (sum_i ||x_i||_2^2)^2 /
               sum_(i,j) ||E_N(x_i* x_j)||_2^2.

In fact use Y=sum_i x_i e_N x_i*: its trace and squared trace are the numerator before squaring and the denominator respectively. For unitaries with off-diagonal expectation norms at most delta this gives I_N>=r/[1+(r-1)delta^2]. Families with r unbounded and delta tending to zero would resolve the index target. The proof note already establishes this for unitaries; the weak-limit criterion explains how actual temporal mixing witnesses could certify the terms.

## 3. Bell graph interpretation and order of limits

Use the doubled quasilocal algebra with one copy opposite. For a^k or E_N define the channel state on local elementary tensors by

    omega_Phi(x^op tensor y)=tau(x Phi(y)).

Complete positivity yields a positive functional on each finite matrix tensor algebra, and the definitions are consistent under embeddings. Let b_i be the normalized maximally entangled projection of the two copies on site i, expressed in matrix units as (1/4)sum_(p,q) E_pq^op tensor E_qp. Its product b_J over an interval is the corresponding local Bell projection. We have omega_(a^k)(b_J)=f_(k,j), omega_(E_N)(b_J)=c_j. The probability of passing every spatial Bell test in omega_(E_N) is exactly c=1/I_N.

This is also the maximum weight of the identity graph state omega_id in a positive decomposition of omega_(E_N). To prove it, in the GNS representation let P be the decreasing projection limit of all finite Bell products. For finite J let P_out impose every test outside J. The expectation of P_out-P is zero: it is an event with a nonempty finite failure set in J, and every fixed nonempty finite failure set has probability zero by spatial invariance and infinitely many distinct disjoint translates of the event. Thus P_out Omega=P Omega for the state vector. For any positive local observable x in the doubled algebra on J, P_out commutes with x, and

    omega_(E_N)(x) >= <P_out Omega,x P_out Omega>
                    = <P Omega,x P Omega>
                    = c omega_id(x).

The last equality uses P=b_J P_out and the rank-one projection b_J. Density extends the inequality to positive quasilocal observables. Conversely any identity-state weight is at most omega_(E_N)(b_J) for every J, hence at most c.

Equivalently the greatest coefficient c for which E_N-c id is completely positive equals 1/I_N. For the equivalence, positivity of the channel functional on all local tensor algebras is precisely Choi positivity for every finite input matrix restriction followed by finite output expectation. Exhaust the output lattice and approximate bounded general inputs by local expectations; L2 convergence and boundedness preserve matrix positivity in each fixed amplification. All maps here are normal. Thus the index has an operational graph-state interpretation, rather than just a formal trace in the basic construction.

For fixed k the graph state omega_(a^k) is spatially mixing. On local elementary tensors its correlations become traces of bounded fixed factors and their spatial translates; approximate all fixed factors, including a^k of local matrices, by bounded local matrices in L2. The separated approximants commute and their traces factor. Density gives mixing for local doubled observables. If p=f_(k,1)<1, the variance of the spatial average of j commuting site Bell projectors tends to zero by mixing. Passing every test forces this average to one, so f_(k,j) tends to zero. If p=1, the one-site channel has maximally entangled pure Choi state and hence is identity. Equality in the L2 norm under the local expectation forces a^k to fix the site algebra pointwise. Translation then gives a^k=id globally. We have proved

    lim_j f_(k,j) = 0 when a^k != id, and 1 otherwise.

This statement for individual fixed k cannot be used to exchange the limits in (1). The time of a weak return can depend on the chosen interval length. Establishing the missing uniformity is a precise remaining problem.

## 4. Exact trace transfer for the arithmetic chain

In a finite register of m=l+j+u sites, let W=A_s H_all, where s is the fixed addition/subtraction sign. Let J be the j middle sites. Kraus operators for the local compressed channel are the exterior-index blocks of W^k (or their adjoints), divided by the square root of exterior dimension. Summing their squared traces yields

    f_(k,j)(l,u)= ||(tau_J tensor id)(W^k)||_(2,J^c)^2.

Define C^(k)_(o,i)[c,d] as the integral local carry tensor of W^k, with k unnormalized two-bit Hadamard matrices. Incoming and outgoing carry histories use chronological temporal order. The normalized Choi tensor is C/2^(k+1). Projection on a local Bell vector replaces it by

    B_k=sum_(i=0)^3 C^(k)_(i,i),
    Z_k=B_k/2^(k+2).

The virtual Grams G_(k,l),H_(k,u) from the original U_k chain are unchanged by the extra input-local Hadamard in W^k=U_k H_all. Thus

    f_(k,j)(l,u)=tr(G_(k,l) Z_k^j H_(k,u) (Z_k^j)*),
    f_(k,j)=tr(G_k Z_k^j H_k (Z_k^j)*).                  (2)

The latter is the spatial stationary limit established earlier. All matrices are real here. This scalar trace-transfer contraction is distinct from the completely positive spatial carry transfer.

For k=1 the direct binary local trace calculation (both signs) gives

    B_1 = [[-1,-1],[1,1]],  B_1^2=0,
    G_1=I/2, H_1=I, Z_1=B_1/8.

Thus f_(1,1)=1/32 and f_(1,j)=0 for j>=2, even at finite widths with both exteriors nonempty. This cancellation is an ordinary channel trace identity; it does not imply absence of the scalar eigenoperator.

For k=2 the integer contraction gives

    B_2=4I+N0,
    N0=column(1,1,1,1) row(1,-1,-1,1), N0^2=0,
    G_2=I/4,
    H_2=[[1,0,0,1/3],[0,1,-1/5,0],
         [0,-1/5,1,0],[1/3,0,0,1]].

Both exact stationary equations are checked with transfer denominator 64, so uniqueness from CARRY_STATIONARY identifies the Grams. Since Z_2=B_2/16, Z_2^j=4^(-j)(I+(j/4)N0). Substitution in (2) proves

    f_(2,j)=16^(-j)(1+(2/15)j+(4/15)j^2).

| j sites | first temporal return | second temporal return |
|---:|---:|---:|
| 1 | 1/32 | 7/80 |
| 2 | 0 | 7/768 |
| 3 | 0 | 19/20480 |
| 4 | 0 | 29/327680 |

Both signed chains have these first two rows. These are exact spatial formulas, not a uniform temporal contraction theorem.

## 5. Verification

Run Node >=18 with no dependencies:

    node carry_index_fixture_checks.js > regenerated_index.json
    cmp carry_index_fixture_receipt.json regenerated_index.json
    node carry_bell_return_checks.js > regenerated_return.json
    cmp carry_bell_return_receipt.json regenerated_return.json

The first checker explicitly constructs the finite Jones projection on vectorized matrix units for five inclusions. It verifies the canonical weighted trace, 22 local Pauli twirls, expectation norm, nested projection Pythagoras, local commutation and module-frame lower bounds. For a block inclusion direct sum of M_r tensor I_s in M_D, the canonical basic trace of identity is sum s^2 and the trace weight on vectorized columns of that block is s/(D r). A product factor has paired-site density 4^-j, global parity fixed subalgebra density 1/2, and unequal nonfactor blocks give full finite twirl density 3/16 strictly greater than 1/6. These are finite normalization fixtures, not estimates of the actual ordinary point algebra.

The second checker verifies both trace tensors, exact stationary Gram equations and 34 polynomial checks, compares 32 finite dense partial traces and carry contractions through depth four for both signs, and performs 24 independent Pauli supertrace checks using 17,301,504 integer summands. It also checks the 19 excluded periods against the pinned earlier moment intervals included in the bundle. All recorded numerical values use integer/rational arithmetic with guarded dense integer sums.

The next target is a uniform upper bound on the late-time trace-transfer contraction (2), or unbounded nearly N-orthogonal families. Neither the actual index nor the infinite-time spectral type has been determined. Temporal atomlessness and exponential purity decay remain open. No additional deep stationary solve, compiler benchmark, GPU or QPU experiment was performed. Formal verification and independent review remain outstanding.
