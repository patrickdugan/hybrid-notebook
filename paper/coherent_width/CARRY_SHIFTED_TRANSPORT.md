# Shifted-cut purity as operator transport

Companion to [CARRY_LOCAL_SPECTRAL.md](https://github.com/patrickdugan/hybrid-notebook/blob/83d570939ddc82b1d27e5bf06ff4c323ebc80785/paper/coherent_width/CARRY_LOCAL_SPECTRAL.md),
[CARRY_FIRST_RETURN.md](https://github.com/patrickdugan/hybrid-notebook/blob/d3df4c69e5b81914f9677b3f50b2d0cbace2cfb9/paper/coherent_width/CARRY_FIRST_RETURN.md)
and [CARRY_SCALAR_RETURN.md](https://github.com/patrickdugan/hybrid-notebook/blob/83d570939ddc82b1d27e5bf06ff4c323ebc80785/paper/coherent_width/CARRY_SCALAR_RETURN.md).
Baseline 83d570939ddc82b1d27e5bf06ff4c323ebc80785.

## 1. Results

Let p_(k,j) denote the stationary Choi purity with input cut at
site zero and output cut at site j, at integer time k in the
homogeneous fixed-H arithmetic chain. In particular p_(k,0)=P_|k|.
We use the joint spectral convention of CARRY_LOCAL_SPECTRAL.

The sequence F_k(j)=4^j p_(k,j) is the cumulative distribution of
an integer-valued right-edge variable J_k. Thus

    P_|k|=Pr(J_k<=0).

This law comes from averaged operator-space projections after the
full coherent evolution, without intermediate measurements.
For every operator X on the prefix of l paired sites of a finite
register of M sites, let E_r be the normalized-trace conditional
expectation onto its first r sites. The single-step conjugation
a_s by either signed modular adder preceded by Hadamards satisfies

    ||(I-E_(l+b)) a_s X||_2^2
         =2^(-b)|| (I-E_l) a_s X||_2^2,  0<=b<M-l.   (1)

The inverse step obeys the same identity. The tail vanishes at
the full-register endpoint. A uniform consequence at arbitrary
time and width is

    0<=1-4^j p_(k,j)
         <=min(1,(23/2)^(2|k|)(4/5)^(2(j+1))), j>=0.  (2)

In particular j>=12|k| gives a bound (2/3)^|k|.
This is a conservative upper bound on propagation, not a
positive lower bound on the displacement of the edge.

For fixed k the complex spatial Laurent series
g_k(v)=sum_(j in Z) p_(k,j) v^j obeys a stronger analytic constraint:
g_0-g_k extends holomorphically to 1/8<|v|<8, where g_0 is the
Poisson kernel F_(1/4). Thus g_k has the same two simple spatial
poles at 1/4 and 4 with the same principal parts as g_0.
The quotient g_k/g_0 extends through them with value one.

Finally define the actual conditional temporal moment at
spatial momentum zero,

    M_k=(3/5) sum_(j in Z) p_(k,j).

This is a nonnegative, even, positive-definite sequence,
with M_0=1 and M_1=43/70. We prove

    (3/5)P_|k| <= M_k <= 2 sqrt(P_|k|)-P_|k|.          (3)

Pointwise, Cesaro and exponential decay of the physical purity
are respectively equivalent to those of this single momentum
fiber. In particular phase-one atom exclusion at zero momentum
suffices for atomlessness of the original purity measure. The
previous positive-measure spatial-arc criterion is not needed
at this particular momentum.

All these statements are unconditional. The desired temporal
decay estimate, the scalar renewal envelope, and the dense
positive-return tail remain open.

## 2. Exact operator-space formula

Work on a finite register, with physical dimension four at each
paired site. Let U be its unitary and a=Ad_U its Schrödinger
conjugation. E_l is the orthogonal projection onto the prefix
algebra in normalized-trace operator Hilbert space. For input cut l
and output cut r let d_l=4^l, d_r=4^r. For orthonormal normalized-trace
matrix bases P,Q on those prefixes, the reduced normalized Choi
density has coefficients tau(Q U P^T U*) in Hermitian bases.
Expanding its ordinary Hilbert-Schmidt purity gives

    p=(1/(d_l d_r)) sum_(P,Q)|tau(Q U P^T U*)|^2.

The bases remain orthonormal after tensoring identities outside
their supports, and input transposition permutes orthonormal
directions. Summing over Q by orthogonal projection gives

    (d_r/d_l)p = (1/d_l^2) Tr_op(E_r a E_l a*).       (4)

Here Tr_op is the ordinary operator-Hilbert-space trace.
Increasing r increases E_r, so the right side is nondecreasing
and lies in [0,1]. It is also bounded by d_r^2/d_l^2, since
the second projection is at most identity. At r equal to
the full register length it equals one. Differences of adjacent
values are averaged squared projections onto orthogonal shells.

Take U to be the k-step homogeneous evolution (the extra
rightmost Hadamard is local for all paired cuts). Negative k
means the adjoint. Taking the stationary limit at r=l+j gives
the desired cumulative sequence with 0<=F_k(j)<=min(1,16^j).
Its left limit is zero. The right limit follows from (2), so
we do not interchange a finite-volume terminal mass with a
spatial limit. Its j=0 value is the physical purity.
The adjoint Choi vector exchanges output and reference and
complex conjugates the entries, preserving the corresponding
purity after the cuts are exchanged. Spatial translation in
the infinite-volume limit therefore gives
p_(k,-j)=p_(-k,j), without assuming a spatial reflection symmetry.

## 3. Geometric leakage

Split the finite register after l paired sites. The exact
single-step factorization is

    U_s=sum_(d=0,1) P_d V_- tensor S^(sd) V_+,

where V_-,V_+ are the base signed block adders with preceding
local Hadamards, P_d selects the low output carry/borrow, and
S increments the high y register. The upper base adder
commutes with the increment. For every prefix X,

    a_s(X tensor I)=sum_(d,e) X_de tensor S^(s(d-e)),
    X_de=P_d V_- X V_-* P_e.

The four low blocks are orthogonal for normalized HS norm,
by orthogonality of their left and right record supports.
For d=e there is no upper leakage. For d!=e, the upper
operator is an increment or decrement.

For b strictly less than the high width, partial trace onto
the first b high paired sites removes exactly the wrap
component of S or S^(-1). Indeed on the other residues the
shift acts entirely on the low b y bits. On the wrap residue
it also applies a nontrivial unit shift to the remaining high
y bits, whose normalized trace is zero. The wrap projector has
normalized trace 2^-b. Thus the squared 2-norm error of the
conditional expectation is exactly 2^-b, including b=0.
At full high width it is zero. Summing the orthogonal low
block errors proves (1). For the inverse step, first conjugate
by the opposite-sign adder, then by the local Hadamards,
which commute with the prefix expectations. This proves (1)
for both directions and arbitrary complex X.

At one step (4) and (1) also give the exact finite identity

    1-F_1^[finite](j)=2^-j (1-F_1^[finite](0))

before the far endpoint. In the stationary limit F_1(0)=1/2,
so F_1(j)=1-2^(-j-1) for j>=0, consistent with the earlier
exact first row of joint moments.

## 4. Tilted shell estimate

On the centered operator Hilbert space put
Delta_i=E_i-E_(i-1), 1<=i<=M. They are orthogonal
projections summing to identity there. The scalar direction
is fixed by conjugation. For i>j and X in range Delta_j,
equation (1) and orthogonal subtraction of two consecutive
tail norms give

    ||Delta_i a_s X||_2^2
      =2^(-(i-j))||(I-E_j)a_s X||_2^2, if i<M.

At i=M the terminal shell collects the whole remaining
tail, giving the corresponding bound with an extra factor
two. The inverse step and adjoint block identity give the
same bound for i<j. Therefore for either step or its inverse,

    ||Delta_i a Delta_j|| <=sqrt(2) 2^(-|i-j|/2), i!=j.

For 1<w<sqrt(2) let D_w=sum_i w^i Delta_i, invertible on
the centered finite-dimensional space. Subtract the unitary
a from D_w a D_w^(-1). Each off-diagonal block of the
difference has norm bounded by
sqrt(2)2^(-|i-j|/2)|w^(i-j)-1|, and the diagonal blocks
vanish. The scalar matrix of block norms bounds the
operator norm of the difference: apply the triangle
inequality on each block and then take the Euclidean norm.
Row and column sums are both bounded by the full two-sided
geometric sum. With r0=1/sqrt(2),

    ||D_w a D_w^(-1)||<=C(w)
     =1+sqrt(2)[r0 w/(1-r0 w)-(r0/w)/(1-r0/w)].

For centered X on l sites, ||D_w X||<=w^l||X||. The tilt
on shells in the tail after l+j is at least w^(l+j+1).
Applying the preceding estimate at each of |k| steps yields

    ||(I-E_(l+j)) a^k X||_2
      <= C(w)^|k| w^(-(j+1)) ||X||_2.                (5)

For general X subtract its scalar part, which has zero
leakage. The same bound holds for changing signs since the
constant is common. It is uniform in finite register
width, including empty tails. Average the square over an
orthonormal input-prefix basis in (4), then pass to the
stationary limit at fixed k,j.

For a simple rational choice w=5/4, use r0<5/7 and
sqrt(2)<3/2. The geometric difference is increasing in
r0, and hence

    C(5/4)<=1+(3/2)[25/3-4/3]=23/2.

The exact rational value [(23/2)(4/5)^12]^2 is
37225065669984256/59604644775390625 <2/3.
This establishes (2), including the linear cone and
the right limit of F_k. It defines the probability law
J_k with masses F_k(j)-F_k(j-1).
No shell measurements are inserted between the steps
of the actual circuit. Its lower tail near j=0 is
not determined by (5).

## 5. Spatial analytic extension

The previous joint spectral theorem gives
0<=p_(k,j)<=4^(-|j|). Set delta_(k,j)=4^(-|j|)-p_(k,j).
By (5) and cut reversal,

    delta_(k,j)<=4^(-|j|) C(w)^(2|k|) w^(-2(|j|+1)).

For every fixed k the Laurent series
Delta_k(v)=sum_j delta_(k,j)v^j thus converges normally
on 1/(4w^2)<|v|<4w^2. Taking w arbitrarily close to
sqrt(2) establishes holomorphy on 1/8<|v|<8.
On the original annulus Delta_k=g_0-g_k, with

    g_0(v)=(1-1/16)/[(1-v/4)(1-1/(4v))].

This rational function has simple poles at 1/4 and 4,
and no zeros in the enlarged annulus. Therefore
g_k continues meromorphically with exactly these
principal parts, while 1-Delta_k/g_0 extends through
the poles with value one.

There is a joint analytic consequence inside the time disk:
for fixed w, the sum over k>=0 of z^k Delta_k(v) converges
normally on its spatial annulus when |z|<C(w)^(-2).
This follows from the displayed coefficient bound on every
compact subannulus. On the original common domain it equals
g_0(v)/(1-z)-sum_(k>=0) z^k g_k(v). It does not give an
extension of the temporal resolvent through z=1.

## 6. Zero momentum

The commuting joint cyclic representation of the temporal
defect and cut translation in CARRY_LOCAL_SPECTRAL gives
a positive probability measure on the product of two
circles with Fourier coefficients p_(k,j). The spatial
density of its k-th temporal coefficient measure is the
continuous function g_k(v) on the spatial circle (up to
the Fourier sign convention, irrelevant at v=1). The
uniform absolute summability follows from 4^(-|j|).

For any finite polynomial in the temporal phase, multiplying
the joint measure by its squared modulus gives a positive
measure whose spatial density is the corresponding finite
quadratic combination of g_(j-i)(v). That density is
continuous and nonnegative almost everywhere, hence
nonnegative everywhere. Dividing by the strictly positive
g_0 gives a normalized positive-definite moment sequence
at each specified momentum. Thus M_k=g_k(1)/g_0(1) is
well defined as the moment of a probability measure,
without selecting a version of conditional probabilities
on an individual null set. We have g_0(1)=5/3; the
earlier exact first row
p_(1,j)=4^(-|j|)(1-2^(-|j|-1)) gives M_1=43/70.

Use the prior dimension comparisons

    0<=p_(k,j)<=min(4^(-|j|),4^|j| P_|k|).

The lower bound in (3) is the center term alone.
For the upper bound write P=P_|k|>0 and choose N>=0
such that 4^N sqrt(P)<=1<4^(N+1) sqrt(P). Each side
of the spatial sum is bounded by

    sum_(j>=1) p_(k,±j)
       <= (P/3)(4^(N+1)-4)+(1/3)4^-N.

Put x=4^N sqrt(P), so 1/4<x<=1. This equals
sqrt(P)(4x+1/x)/3-4P/3. The convex function
4x+1/x is at most five on [1/4,1] by its endpoint
values. Adding both sides and P and multiplying by
3/5 gives (3); P=0 follows from the same dimension
bounds. Evenness is by input-output reversal and
nonnegativity by physical purity.

For 1/16<r<1 the cumulative law yields by summation
by parts

    E[r^J_k]=(1-r) sum_j r^j F_k(j)=(1-r) g_k(4r).

The sums converge by the dimension bounds at negative
offsets and F_k<=1 at positive offsets. In particular
M_k=(4/5) E[4^(-J_k)]. This is a tilted front moment
in the exact coherent evolution.

Inequality (3) proves equivalence of pointwise and
exponential decay, with upper exponential rates
rho_P<=rho_M<=sqrt(rho_P). Jensen's inequality for
the square root proves the same equivalence of
vanishing Cesaro means. By the spectral theorem
these means converge to the phase-one atom masses.
For either sequence the coefficients are nonnegative;
the absolute phase-twisted Cesaro average is therefore
bounded by the untwisted average. Thus absence of the
phase-one atom is equivalent to absence of all atoms.
In particular the earlier flat-band exclusion problem
can be restricted to zero momentum alone. A proof of
exponential decay of this fiber would resolve the
central conjecture, and a proof of phase-one atom
exclusion would resolve the earlier atomlessness
target. Neither follows from the spatial estimates.

## 7. Verification and scope

Node.js >=18, standard library:

    node carry_shifted_transport_checks.js > regenerated_transport.json
    cmp carry_shifted_transport_receipt.json regenerated_transport.json

The exact BigInt checker independently constructs the
physical signed adder and Walsh matrices. It verifies
60 arbitrary local operator fixtures (100 geometric
leakage and shell identities), including both signs
and both time directions. It checks 42 dense shifted
Choi purities against independent averaged signed-Pauli
projections, 30 consecutive monotonicity inequalities,
42 adjoint cut reversals, and the terminal probabilities.
It verifies the rational cone constants, the pinned
first momentum moment and 576 geometric-split bounds.
These finite checks corroborate the local ingredients;
the all-width and infinite-depth identities above
have analytic proofs.

We chose operator transport as a complementary route
to scalar renewal. No new stationary Gram solve,
large temporal rank sweep, compiler benchmark, GPU/QPU
or Astra campaign was used. The dense return tail,
scalar renewal envelope and temporal purity conjecture
remain open. Independent review and Lean formalization
are outstanding.
