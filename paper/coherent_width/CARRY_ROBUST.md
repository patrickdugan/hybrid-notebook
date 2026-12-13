# Carry-channel primitivity, approximate crossing prices, and all-depth generic saturation

Companion to [Carry Tensors](CARRY_TENSOR.md) and the nonlinear-sector
and active-block rigidity notes. Parent commit
516f7e1f38e8ed9cc4a7266df996cf8616ef4063. We keep all prior results,
source files and bundles intact. This note distinguishes the fixed
all-Hadamard chain from a larger family of locally interleaved adders.

## 1. Results and scope

For the fixed Hadamard chain, we strengthen exact operator-rank
certificates to a **width-independent approximate communication
obstruction**, through five arithmetic layers. For every cut with
at least the certified number of paired bit sites on both sides,
the full L-crossing hard price is necessary at half diamond error
0.001, for L=1,...,5. In particular the four-adder result survives
error 0.0206. No small-error lower bound on approximate rank at
arbitrary L is inferred from these finite certificates.

For general interleavers local to the two shores, we give an
**all-depth sharp theorem**, with one repeated local Clifford as an
explicit witness. It produces L Bell pairs (up to local encodings)
from a product input whenever each shore has at least L bit
positions per register. Its operator Schmidt rank is exactly 2^L;
its hard approximate crossing price is L for every half diamond
error below 1/2. A polynomial deformation proves exact rank
saturation outside a finite exceptional set along a path from the
original repeated all-Hadamard interleaver to this witness.

A partial-isometry specialization further proves all-depth exact
rank saturation for almost every **single identical two-qubit**
interleaver, repeated at all bit sites and times, with explicit
algebraic deformations arbitrarily near the original H tensor H.
The remaining problem is whether the original Hadamard point itself
saturates at *every* depth. We isolate a stronger, sufficient
transfer-algebra condition below. Genericity is no proof of the
fixed-point claim.

## 2. The normalized carry transfer

As in CARRY_TENSOR.md, order the 2m physical wires by paired bit
position. Fix L adders, D=2^L virtual carry histories, and the sixteen
D-by-D integral local matrices T_alpha (alpha=4*out+in). Each Hadamard
on a paired site contributes 1/2; normalization of the local Choi
ket contributes another 1/2. Thus use

    M_alpha = 2^{-L} T_alpha,
    Phi(X) = sum_alpha M_alpha X M_alpha^T.

The tensors are real for this circuit. Write E00=e_0 e_0^T and
J=11^T. Across a cut with t low sites and u high sites, define

    G_t = (Phi^*)^t(E00),   K_u = Phi^u(J).

They are the Gram matrices of the normalized local Choi vectors of
the left and right carry-history operators. To see this, expand the
coefficient of each physical input/output word as a product of the
M_alpha matrices with the zero-carry and summed-carry boundary
vectors. The two contractions give exactly the displayed Gram
recursions.

For clarity, the local carry decomposition can also be written
directly. On the lower t bits, P_c projects onto the computational
inputs giving overflow c. The adder with recorded overflow is A_t P_c,
and the pair of these Kraus operators is trace preserving. On the
higher u bits, A_{u,c} is ordinary modular addition with a known
extra increment c, a unitary. The full adder is the sum of the two
tensor products; the intervening H gates are local to the shores.
Composition gives 2^L terms L_c tensor R_c for temporal carry
histories c. The L_c form a complete Kraus family, and every R_c is
unitary. Consequently for every t,u (including zero as a virtual
boundary),

    G_t >= 0,   tr G_t=1;
    K_u >= 0,   tr K_u=D.

For positive physical widths, the normalized pure Choi state of the
full unitary has squared Schmidt weights equal to the nonzero
eigenvalues of

    G_t^{1/2} K_u G_t^{1/2}.

Its trace is one. This follows by writing its coefficient matrix
as a product of matrices whose columns are the local Choi vectors;
their Gram matrices are real, so no conjugation convention changes
the spectrum.

## 3. A certificate uniform over register widths

Use the unnormalized Choi matrix of the linear map Phi^h:

    C_h[(a,i),(b,j)] = [Phi^h(|i><j|)]_{a,b}.

Assume we have established the rational inequality

    C_h >= alpha I,   alpha>0.

Then Phi^h minus the map X -> alpha tr(X) I is completely positive:
the latter map has Choi matrix alpha I, and positive Choi matrices
are precisely those admitting a Kraus factorization. Taking adjoints
preserves complete positivity, and the subtracted map is
self-adjoint. Hence for all positive matrices X,

    Phi^h(X) >= alpha tr(X) I,
    (Phi^*)^h(X) >= alpha tr(X) I.

For *every* t,u>=h, apply these inequalities to G_{t-h} and K_{u-h}.
The trace identities give

    G_t >= alpha I,    K_u >= D alpha I.

Therefore all D squared Schmidt weights of the normalized unitary
Choi state are at least D alpha^2, uniformly in t and u. In particular
the operator Schmidt rank is D on those cuts. The bound is stronger
than nonsingularity of a particular finite flattening.

### 3.1 Operational lower bounds with approximation

Consider arbitrary adaptive LOCC with quantum transmissions across
this cut, no initial cross-cut entanglement or uncharged nonlocal
operation, and free classical messages. The required channel is
the entire U_{m,L} on unknown quantum inputs. Approximation is
half diamond distance at most delta from its ideal unitary channel.
Apply the channel to local maximally entangled input/reference pairs.
The ideal output is the normalized Choi state. Its projector accepts
the implemented output with probability at least 1-delta.

A branch with B transmitted binary wires has Schmidt rank at most
2^B, by refining all discarded local environments and instruments
and using the multiplicative dimension bound for each transmission.
The overlap with the ideal Choi state on a branch of rank r is
at most the sum of the largest r Schmidt weights, so the deficit
is at least

    D alpha^2 (D-min(D,2^B)).

If a hard cap b<L holds on every branch, the uniform approximation
error must satisfy

    delta >= D alpha^2 (D-2^b).

In particular, b<=L-1 is excluded whenever

    delta < D^2 alpha^2/2.

Since the carry protocol from CARRY_TENSOR.md implements the exact
channel with L crossings, the hard approximate optimum is exactly L
in this range.

For mean cost, let B'=min(B,L). The convex chord inequality for
2^b on [0,L] gives

    B' >= L (2^B'-1)/(D-1).

Use the branch deficit bound and average to get

    E B >= L max(0, 1-delta/[D(D-1)alpha^2]).

The bound applies to the chosen Choi input; hence it also lower-bounds
the worst-input mean (the reference leaves the crossing distribution
unchanged for the reduced mixed system input, which is an average
of pure inputs). We do not assume fixed schedules, pure branch
outputs on unobserved systems, or an input-independent transcript.

### 3.2 Exact finite certificates

The new checker forms the superoperator matrix of Phi using the
integral T_alpha, raises it to power h over the integers, and
reshuffles it to the Choi matrix. A floating Cholesky factorization
of C_h minus a slightly larger diagonal shift only proposes a
factor. Round its entries to an integer matrix B on a grid of
Q=2^25. Check the exact integer symmetric residual

    E = Q^2(C_h-alpha I) - B B^T.

Every row has strictly positive diagonal dominance margin:
E_ii - sum_{j!=i}|E_ij| > 0. By Gershgorin (or expanding its quadratic
form), E is positive definite. Therefore C_h > alpha I, regardless
of the numerical proposal's accuracy. The code verifies that all
integer products and partial sums in this certificate are exactly
representable: the local amplitudes and sums fit Int32, matrix-power
partial sums are bounded by max-entry times row L1 norm below 2^53,
and each rounded factor row has squared norm at most Q^2, bounding
each dot-product absolute sum by Q^2. The residual and row-sum
integer checks are explicit. No estimated eigenvalue is used as
a lower bound.

| L | h | alpha | Excluded half-rank error threshold | Mean lower at delta=0.001 |
|---:|---:|---:|---:|---:|
| 1 | 2 | 1/4 | 0.125 | 0.992000 |
| 2 | 3 | 1/8 | 0.125 | 1.989333 |
| 3 | 4 | 5/128 | 0.048828125 | 2.964891 |
| 4 | 5 | 13/1024 | 0.0206298828125 | 3.896590 |
| 5 | 5 | 1/512 | 0.001953125 | 3.678709 |

Mean decimals are rounded downward. The integer residual margins
and dyadic denominator appear in carry_robust_receipt.json. These
are sufficient thresholds for t,u>=h, not the optimal error
thresholds, and the prior exact rank certificates on smaller cuts
remain unchanged. For L=5, the checked Choi matrix has dimension
1024. We make no approximate claim for L=6,7,8 from the earlier
exact rank certificates alone.

## 4. All-depth saturation for a repeated local Clifford

Now replace every intermediate all-wire H by the *same*
interleaver W=W_low tensor W_high, where each part is a Clifford
on its own shore. The cut is still by paired bit positions, with
t low and u high positions per register. No extra qubits, gates
crossing the cut, or measurement-assisted shortcuts are inserted
in the interleaver.

**Theorem.** For every L<=min(t,u), there is such a time-homogeneous
interleaver for which the L-adder chain has exact operator Schmidt
rank 2^L. It generates a flat rank-2^L bipartite state from a
product input.

**Construction.** In the low x register prepare the L most
significant bits in |+> and all remaining bits in |0>. Set
y_low=2^{t-1}. Set both high registers to zero.

After each adder except the last, W_low first applies parallel
bitwise CNOTs from x_low to y_low, then cyclically rotates the
t bits of x_low toward higher significance by one position.
W_high cyclically rotates the u bits of y_high toward higher
significance by one position and leaves x_high unchanged.
These are fixed local CNOT and SWAP words, repeated at every
intermediate time.

For any computational component of the initial product input, the
low adder with y_low=2^{t-1} gives

    y'_low = x_low xor 2^{t-1},
    carry = the top bit of x_low.

The CNOT layer restores y_low to its initial constant, and the
rotation moves the next initially selected bit to the top. In the
high module x_high=0 always. Before the next adder y_high has a
fresh zero low bit, since at most L-1 prior carry bits have been
rotated into higher positions and L<=u. Thus the incoming carry
is written at that bit without further overflow. Rotation makes
the next low bit fresh. After the last adder, y_high stores the
entire carry history as an L-bit word. All 2^L histories occur
once in the input superposition. The corresponding low output
basis states remain distinct because x_low was only permuted.

The final state is exactly

    2^{-L/2} sum_c |low(c)> |high(c)>,

with orthonormal words on both shores. This proves a rank-2^L
lower bound on the unitary's operator Schmidt rank. The one-carry
upper protocol works for arbitrary local interleavers, proving
the matching upper bound. Local inverse encodings would extract
L standard Bell pairs.

By the same Schmidt-rank argument applied to this product input,
the hard approximate channel price is L for every delta<1/2,
with mean lower bound

    L max(0,1-delta/(1-2^{-L})).

For the upper mean bound, mix the exact L-crossing implementation
with a local arbitrary channel of probability delta. This is
within half diamond distance delta, using expected crossings
(1-delta)L independently of the input. The difference between
these upper and lower mean bounds is at most L delta/(2^L-1).
These estimates are uniform in L and widths for this new
interleaver family. They do not transfer the flat Schmidt spectrum
to the fixed Hadamard chain.

## 5. A one-parameter exact-rank deformation

For fixed L,t,u satisfying Section 4, choose a word of g local
involutions H, CNOT and SWAP for W_witness H_all^dagger, distributed
across the two shores (each elementary H is local). All are
Hermitian unitaries. For such an elementary G let

    G(z) = (I+G)/2 + z (I-G)/2.

This is unitary for |z|=1, with G(1)=I and G(-1)=G.
Replace every G in the word by G(z), then multiply by H_all.
The resulting W(z) is local to the cut and time homogeneous.
W(1)=H_all and W(-1)=W_witness.

All matrix entries of the full L-adder unitary are polynomials
in z of degree at most g(L-1), with coefficients in Q(sqrt(2)).
At z=-1 a D-by-D minor of its operator Schmidt flattening is
nonzero, by Section 4. That minor is therefore a nonzero polynomial
p(z) of degree at most

    d = 2^L g(L-1).

Its roots are finite. Except at at most d exceptional values
of z along the unit circle, the operator Schmidt rank is exactly
2^L. This is a rank statement for this repeated interleaver
family, and applies arbitrarily close to the all-Hadamard point.

There is also an explicit algebraic choice without identifying
the nonzero minor. Let z=exp(2 pi i / 2^k), for k>=3 with
2^{k-2}>d. Its degree over Q is 2^{k-1}; its degree over
Q(sqrt(2)) is at least 2^{k-2}. It cannot be a root of p.
The bound on k is O(L+log(gL+1)), and increasing k preserves
the guarantee. These exact gates have a growing algebraic
field degree; this is not a fixed Clifford+T construction.

Each elementary factor differs from its z=1 value in operator
norm by at most |z-1|. Telescoping over the repeated word and
the L-1 interleavers gives

    ||U(z)-U(1)|| <= g(L-1)|z-1|.

The half diamond distance of the unitary channels is bounded
by this same quantity (use the two unitary actions on a state
and its reference and the triangle inequality). Thus exact
rank saturation can be forced by an arbitrarily small local
deformation. This says nothing about the stability of its
smallest Schmidt weights at z=1. In particular the fixed H
claim cannot be proved by noting that the interleavers are
generic. For L=1 the circuit is independent of z and the
minor is already nonzero.

### 5.1 Stronger: one identical two-qubit interleaver at every site and time

The preceding unitary witness uses rotations of wires within each
shore. We can eliminate this freedom for the *generic exact-rank*
result. Let a single two-qubit matrix W act independently on every
paired bit site after every adder except the last. The identical
W is repeated across both space and time, exactly as H tensor H in
the original family. The following theorem holds:

For each L<=min(t,u), a nonzero polynomial minor in the entries of W
certifies operator Schmidt rank 2^L. Consequently almost every
two-qubit unitary W gives exact rank 2^L for *all* integer triples
(t,u,L) satisfying that inequality. There are explicit algebraic
unitaries arbitrarily close to H tensor H with full rank at any
specified triple.

**A partial-isometry specialization.** Let x,y denote the two bits
at one site. Define P=|+><+|_x tensor I_y and
V=CNOT_{y->x}(H_x tensor I_y). The rank-two partial isometry R=VP
has the exact action

    R |b,c> = |c,c>/sqrt(2).

Temporarily specialize the polynomial interleaver to R, which is
not a unitary. Prepare both bits at each site in the same
computational word b; equivalently x=y=b. Then an adder acts as

    (b,b) -> (b, 2b mod 2^m).

Applying R to every site replaces the equal-pair word by b shifted
one place toward higher significance, with the same nonzero scalar
2^{-m/2} on each basis input. Repeat L-1 times. If b originally
contains arbitrary bits in the top L positions of the lower shore
and zeros elsewhere, its final adder output is

    x = 2^{L-1} b,   y = 2^L b,

without loss of those selected bits, since u>=L. In particular the
upper y register now holds the entire selected word, and the upper
x register holds that word shifted down by one. The selected word
can be coherently prepared with a reference on the lower shore:
the normalized input is the uniform sum over its 2^L values, with
an orthogonal lower reference label for each value. This is a
product across the cut, though not across the input and its local
reference. The output of the specialized linear operator has
Schmidt rank exactly 2^L across the cut, because both the lower
reference labels and the upper output words are orthogonal.
Its scalar normalization is nonzero. Thus the operator Schmidt
rank at W=R is at least 2^L; the carry decomposition provides the
upper bound even for arbitrary site-local linear interleavers.

This establishes a nonzero minor as a polynomial in sixteen
complex matrix entries. It is legitimate to use a nonunitary
specialization solely to prove a polynomial is nonzero; it does
not represent a physical postselected resource protocol. No claim
of a flat output spectrum for nearby unitaries follows.

A polynomial in complex matrix entries that vanishes on all
U(4) must vanish identically. One proof fixes any unitary U and
Hermitian K, uses the identity theorem on the entire function of
z obtained by substituting U exp(i z K), and evaluates at z=-i.
Polar decomposition then covers every invertible matrix, a dense
set. A nonzero minor polynomial restricted to the connected real
analytic manifold U(4) consequently has Haar-null zero set.
Take the countable union of exceptional sets for the integer
triples. Almost every *single* fixed W gives the maximal rank
simultaneously for all these triples. This generic statement does
not require W to depend on the register size.

**An explicit local two-parameter deformation.** For a Hermitian
unitary G define G(w)=(I+G)/2+w(I-G)/2, as above. Write H_2=H_x H_y.
With C=CNOT_{y->x}, put

    W(z,w) = C(w) H_y(w) H_2 [P+z(I-P)].

At (z,w)=(0,-1), W= C H_y H_2 P = V P = R.
At (1,1), W=H_2. The same W acts on every site and at every
intermediate time. On the unit two-torus it is unitary. The
nonzero minor at R is a nonzero polynomial p(z,w) with coefficients
in Q(sqrt(2)); its degrees in z and w are at most n_0 and 2 n_0,
respectively, where n_0=2^L m(L-1). Nonzero polynomials in two
variables have a measure-zero set of zeros on the torus (fix one
variable, use the one-variable root bound, and exclude the finite
set where all coefficients vanish). Thus almost every point of
this explicit two-parameter family also works for all triples
simultaneously, including arbitrarily near (1,1).

For an exact one-parameter algebraic construction at a specified
triple, set B=2 n_0+1 and substitute z=s^B,w=s. The exponents of
the monomials z^i w^j are distinct, since 0<=j<B. Therefore the
resulting polynomial is nonzero and has degree at most
n_0(B+2). For L>=2 choose s=exp(2 pi i / 2^k) with

    2^{k-2} > n_0(B+2).

Its degree over Q(sqrt(2)) is at least 2^{k-2}, so this
specified repeated *two-qubit* unitary gives rank 2^L. No minor
needs to be found computationally. The required k is
O(L+log(mL)); any larger k also works. The all-Hadamard chain is
approximated in operator norm to at most

    m(L-1)(B+2)|s-1|,

by telescoping the local factors and using |s^B-1|<=B|s-1|.
As k grows this tends to zero. Again the exact gate field degree
grows, and the exact rank assertion has no uniform error promise
for these deformations. The fixed H_2 point may be exceptional;
only the earlier fixed-depth certificates rule that out at the
tested depths.

## 6. The remaining fixed-H theorem

A sufficient all-depth claim, stronger than the necessary
one-sided reachability conditions of CARRY_TENSOR.md, is:

    For every L>=1, there is h(L) such that
    span{ T_{a_1} ... T_{a_h} : a_j in {0,...,15} } = Mat_{2^L}(C).

Indeed C_h is a positive sum of outer products of vectorized
Kraus words, so its full rank is equivalent to this exact-length
span condition. Its least eigenvalue is then a positive alpha_L,
giving exact rank 2^L on all sufficiently wide cuts and a
width-independent approximate threshold by Section 3. The
finite certificates in this note establish this stronger
condition for L<=5. They do not prove that h(L) is O(L), nor
that alpha_L has a favorable depth dependence. A positive
alpha_L alone need not be enough for constant-error lower
bounds as L grows.

The concrete mathematical task is to exploit the four-state
local full-adder/Hadamard recurrence to establish this span
condition, or find a nontrivial invariant subspace or periodic
decomposition obstructing it. If the full-matrix claim is false,
the weaker two one-sided reachability spaces may still saturate.
Proof must treat the fixed all-Hadamard point, not the generic
deformation or the different Clifford of Section 4.

We have no all-depth proof for that fixed point. We explored
temporal endpoint induction, transfer-algebra generation and
padding via cyclic vectors; none supplied a valid general
argument. A separate subsequent question is the depth
dependence of the actual Choi Schmidt spectrum. Unrestricted
classical simulation remains open in polynomial arithmetic
depth.

## 7. Reproduction

Use Node.js 18+ in this directory:

    node carry_robust_checks.js > regenerated_robust.json
    cmp carry_robust_receipt.json regenerated_robust.json

The checker also verifies the explicit homogeneous witness on
204 width/depth fixtures, 2,868 distinct classical carry histories
and 14,632 adder steps. Independently the site-local partial-isometry
witness is checked on the same 204 width/depth fixtures, 2,868 words,
14,632 adder steps and all 16 local matrix entries. The general proof does not depend on these
bounded tests. The new work is mathematical derivation plus small
CPU certificate checks; no previous compiler benchmarks or QPU
experiments were repeated. No Lean formalization or independent
external review is claimed. No priority claim is made for the
standard Choi, Kraus, convexity or polynomial-deformation facts.
