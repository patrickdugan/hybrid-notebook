# Paired-fiber simulation and arithmetic obstructions
## Coherent Width, Problem B — companion note, 14 December 2026

Parent: [Coherent Width v0.1, PR #99](https://github.com/patrickdugan/hybrid-notebook/tree/8a1096c9c5617e4db402aa8d70b1343df8faf6a9/paper/coherent_width).
Problem A has a reported negative solution in local commit 18501ba
(affine incidence); that proof was unavailable remotely and is not
reconstructed or audited here. This companion is on a separate branch
to avoid conflicting with the unpublished manuscript revision.

**Results.** We obtain an explicit compositional sufficient condition
for additive classical simulation based on preserved sector algebras,
paired-sector interference and conditional active blocks. For Pauli
rotations the half-rank of the commutation matrix is the optimal
X-shift width over Clifford frames; sampling retains inter-sector
coherence. A componentwise construction with stabilizer input
generators and a limited number of exceptional rotations can handle
extensive total rank. We also classify all generator-wise Pauli
transport through binary modular addition and through encoded
odd-order group addition. For m>=2, four m-bit binary adders separated
by all-wire Hadamards admit only the scalar Pauli sector algebra, even
with nonlinear permutations of joint eigenspaces and moving Clifford
frames. All 2m qubits must remain active in this certificate. The
proofs are mathematical working results. Prior-art coverage and
independent review remain incomplete.

## 1. The sector algebra

Let the n-qubit space have a declared decomposition with sector label
z and active register of dimension D, written

    H = direct_sum_z H_z,   H_z = |z> tensor C^D.

A fiber map V is a unitary specified by an efficiently computable
bijection pi_V on labels (both directions) and a unitary V_z such that

    V |z> |v> = |pi_V(z)> V_z |v>.

This is exactly the normalizer of the commutative algebra spanned by
the sector projectors. Conjugation must permute the minimal projections;
conversely such a permutation implies the block form above. Its
composition law is

    pi_WV = pi_W o pi_V,
    (WV)_z = W_{pi_V(z)} V_z.

The label space can have exponential cardinality. No enumeration of
labels is required. A sequence may use different specified Clifford
coordinate frames at its boundaries: express each gate G_j in those
coordinates as F_{j+1} G_j F_j^dagger. The frames telescope. We require
an efficient description of each resulting sector map, not merely
existence of a basis or an abstract center.

For a monomial island with computational permutation (z,a) -> (z',a')
and phase phi(z,a), a fixed-coordinate fiber certificate is that z'
depends on z alone and defines a bijection. The restriction to a fiber
is a phase-sensitive active permutation. A diagonal phase island,
including a reversible compute/phase/uncompute macro, always passes
the sector test for any computational partition. A general Clifford
may fail it. With a Pauli-linear center one can use tableau operations
to check transport of the center generators.

## 2. Paired-sector simulation theorem

Write the normalized input as

    |psi> = sum_z |z>|v_z>,   p_z = ||v_z||^2.

Assume p is efficiently samplable and, for given z, v_z and its norm
are computable in poly(n) 2^{O(k)} time for active width k=log2 D.
The initial stabilizer state in a known Clifford frame satisfies this:
sample its affine support, keep z, and evaluate the amplitudes on
the fiber using the usual stabilizer phase representation. Zero fibers
are allowed. To make the numerical contract concrete, gates may be
from a finite algebraic gate set such as Clifford+T, with efficient
exact descriptions of monomial permutations and phases. More generally
we require polynomial bit complexity for the conditional calculations
and sampling at the precision used below.

Let U,V be two sequences of efficient fiber maps and let O be a
fiber-map unitary observable (in particular an arbitrary Pauli).
Define

    w(z) = pi_V^{-1}(pi_O(pi_U(z))),
    a_z = <V_{w(z)} v_{w(z)} | O_{pi_U(z)} U_z v_z>.

The notation U_z includes the entire transported active product, with
its absolute phase. Direct orthogonality of the sector labels gives

    <V psi | O | U psi> = sum_z a_z.

Both the pairing w and its inverse are efficiently computable.
Cauchy-Schwarz gives |a_z| <= sqrt(p_z p_{w(z)}). Sample z from

    mu_z = (p_z + p_{w(z)})/2

by a fair coin: either draw z from p, or draw y from p and set z=w^{-1}(y).
Return

    X(z) = 2 a_z/(p_z+p_{w(z)}).

Set X=0 on a zero-probability denominator. Then E X is exactly the
desired overlap and |X| <= 1, by the arithmetic-geometric mean
inequality. Crucially, the pairing uses the second sector even for
observables that flip its labels. Replacing the state by its sector
dephasing would lose those terms.

Hoeffding, applied to real and imaginary parts, estimates the overlap
to additive error epsilon with failure probability eta using
O(epsilon^{-2} log(1/eta)) samples. The polynomial cost of evaluating
two active states and the observable is incurred per sample.
In particular a polynomial-size fiber circuit with k=O(log n)
permits a BPP simulation of its bounded-error single-output-bit
decision problem. It need not have few live physical qubits.

For exact algebraic circuits, evaluate the unnormalized vectors in
their fixed number field. Denominators and coefficient bit lengths
grow polynomially with circuit length and active-vector size. The
bounded estimator can be rounded to O(epsilon) absolute error using
polynomially many bits, even if a nonzero sector weight is exponentially
small. Sampling can be exact for stabilizer sectors; finite-precision
path choices below can be coupled to the ideal ones. This excludes
oracles providing only low absolute precision on tiny amplitudes.

### 2.1 Many active blocks

Suppose each fiber is itself a tensor product of blocks of widths k_i,
and, on a nonzero sector, the initial conditional vector is a
computable tensor product times an explicit complex scalar. Allow
each gate's fiber map to apply independent block unitaries, permute
equal-size blocks, and multiply by a sector phase. All of these
choices may depend on the entire sector label. Assume O has the same
form (a Pauli does). This representation stays closed. Each a_z is
a scalar times a product of block inner products. Cost per paired
sample is

    poly(n,T) sum_i 2^{O(k_i)}

instead of exponential in sum_i k_i. No small Schmidt rank across
all of the original wire cuts is assumed. The conditional product
hypothesis is essential; arbitrary initial entanglement between
active blocks is outside this conclusion.

If the initial state is a stabilizer and the conditional product
property has been proved, one can construct the product data without
enumerating the entire active fiber. Solve its affine support equations
with z fixed to find a nonzero reference word a^0. Evaluate its
complex amplitude c_z. The i-th factor at a_i can be obtained as
psi_z(a_i,a^0_{-i})/c_z. Their product times c_z gives the original
conditional vector; each factor's norm contributes to p_z. This
preserves the phases between different sectors.

### 2.2 Exceptions with a controlled branch budget

At selected places allow a specified decomposition of a gate into
fiber-map unitaries,

    G_j = sum_l c_{j,l} V_{j,l},    L_j=sum_l |c_{j,l}|.

Let Lambda=product_j L_j, with L_j=1 for ordinary gates. Assume the
individual terms preserve the declared block product structure in
the many-block version. Expanding the product gives U=sum_a c_a U_a.
Draw a,b independently with probabilities |c_a|/Lambda and
|c_b|/Lambda, by independent choices at each exceptional gate.
Then take the paired-sector estimator for U_a,U_b,O, multiply by

    Lambda^2 (c_a/|c_a|) conjugate(c_b/|c_b|).

Its expectation is <U psi|O|U psi>, with magnitude bounded by Lambda^2.
The variance is at most Lambda^4 and the runtime is

    O(poly(n,T) Lambda^4 epsilon^{-2} log(1/eta)
      sum_i 2^{O(k_i)}).

For one block substitute 2^{O(k)} for the sum. Only two paths are
evaluated per sample; there is no enumeration of the exponential
linear combination. For example H on a sector bit is (X+Z)/sqrt(2).
A Pauli rotation exp(i theta P) has terms cos(theta) I and
i sin(theta) P. Every Pauli is a product of single-qubit Paulis and
is a fiber map in every Clifford frame. Its cost factor L_j is
|cos(theta)|+|sin(theta)| <= sqrt(2). Thus O(log n) such exceptions
preserve polynomial sampling when the block sizes are logarithmic.
A large number of small-angle exceptions can also qualify by their
actual product Lambda. This is a sufficient cost, not a lower bound
or a claimed optimal decomposition.

### 2.3 Output and complexity contracts

For a final Clifford followed by a single Z readout, pull Z back to
a Pauli observable. The theorem estimates its expectation, hence
the decision probability. For m=O(log n) readout bits, estimate
all 2^m parity expectations. Fourier inversion and Parseval bound
the total L1 probability error by the Euclidean norm of the errors
in those expectations. Estimating each parity to
O(epsilon/2^{m/2}), then clipping negative values and renormalizing,
gives an O(epsilon) total-variation marginal sampler, with polynomial
overhead. The same argument does not give an efficient sampler of
all n bits or an arbitrary classical postprocessing of them.

One can sum deterministically when the input sector support and the
path expansion have polynomially many efficiently enumerable terms.
In general the estimator is randomized. Even k=0, Lambda=1 is
#P-hard for *exact* single-bit probabilities. For a Boolean formula
F on n bits, prepare |+>^{n+1}, apply the diagonal sign
(-1)^{b F(z)}, and read X_b. Its expectation is

    1 - 2 #SAT(F)/2^n.

The phase is implemented by a polynomial reversible circuit with
clean scratch, and all active widths in the diagonal basis are
zero. Exact output probability recovers #SAT. Additive estimation
does not need exponential precision. A universal certificate with
polynomial sampling cost for all BQP decision circuits would imply
BPP=BQP; a universal efficient deterministic decision simulation
would imply P=BQP. Neither is proved here.

## 3. Constructing a Clifford certificate for Pauli rotations

Push the Cliffords in a Clifford+Pauli-rotation circuit to its
boundary. The remaining rotations have Hermitian Pauli generators
P_j with binary symplectic vectors p_j. Let W be their span, and let

    G_ij = <p_i,p_j>_symp over F2,
    k = rank_F2(G)/2.

The rank is the rank of the alternating form restricted to W
(the generating map onto W is surjective). It is even. Alternating
Gaussian elimination chooses hyperbolic pairs u_i,v_i and the
radical R, with W equal to the orthogonal direct sum of their
nondegenerate planes and R. Extend them to a symplectic basis of the
whole 2n-dimensional space. A Clifford maps each pair to an active
qubit's X and Z, and the isotropic radical into Z directions on
the remaining n-k qubits. These steps, including standard Clifford
tableau synthesis, require polynomial time. The half-rank and
symmetry reduction are known in the Hamiltonian literature [1,2].

In that frame every ordinary P_j acts on k active qubits and is
diagonal on all sector bits. Each rotation is therefore a fiber map
with identity sector permutation. Initial stabilizer amplitudes and
a final Pauli satisfy Section 2. A circuit with k=O(log n) is
additively simulatable for one output bit regardless of the number
of rotations or the total rank of W.

**Optimality within Clifford shift frames.** For any Clifford, the
rank of the X-coordinate projection of W is dim W - dim(W intersect L)
where L is the preimage of the computational Z Lagrangian.
An isotropic subspace of W has dimension at most dim W - k, by
quotienting by R and using the 2k-dimensional symplectic quotient.
Conversely take one vector of each pair and all of R, and extend
that isotropic space to a Lagrangian of the ambient space. Therefore

    min_Clifford rank(span of rotated X-shifts) = k.

This extends Section 6.2 of the parent manuscript by permitting a
changed stabilizer input and stochastic sector pairing. It is an
optimal frame parameter, not an optimal simulation cost over all
representations.

**Explicit separation.** Take the generators X_1, Z_1 and, for
i=2,...,n, the pairs X_i, Z_1 X_i. Their X-shifts span n dimensions;
their symplectic rank is two. Even after a change of basis within the
old X-shift space, the old block-factorization test cannot keep its
blocks small: X_i and Z_1 X_i have the same nonzero shift, while the
phase functional of Z_1 X_i is nonzero on the shift of X_1.
Consequently each X_i must belong to the block containing X_1.
In the new Clifford frame (Hadamards on qubits 2 through n) there
is only one active qubit. All the remaining bits are sectors.
This is a separation of sufficient certificates for the specified
representation, not a claim of computational hardness for the old
method or a universal gate-count reduction.

### 3.1 Constructible component certificate, including input

The preceding one-block algorithm needs only the rotation generators.
To obtain many active blocks with extensive total symplectic rank,
include an independent generating set of the initial stabilizer in
the following graph. Vertices are the ordinary rotation generators
and these stabilizer generators; join two vertices when they
anticommute. Exclude a supplied set of exceptional rotations.

Let W_i be the span of each connected component. Distinct spans are
symplectically orthogonal. Reduce W_i into its hyperbolic planes
N_i and its radical R_i. The N_i form an orthogonal nondegenerate
direct sum; sum_i R_i is isotropic and orthogonal to every W_j.
Radicals may intersect, so their dimensions must not be added
without quotienting. One Clifford maps N_i to a separate active
block of k_i=rank(W_i form)/2 qubits and the combined radical to
sector Z coordinates. Each ordinary generator then acts on at most
one active block and any sector Z's. Central-only generators
contribute a sector-dependent scalar.

Every initial stabilizer generator has that same property. It
commutes with sector Z. Upon projection onto a sector z, its
stabilizer projector

    product_j (I+S_j)/2

restricts to a product of commuting block projectors and sector
scalars. If nonzero it has rank one, since it is the restriction of
the original pure-state projector. Each block projector product
therefore has rank one. This proves the required conditional
product structure. Use the explicit support/phase factorization
in Section 2.1 to recover its data.

Every excluded Pauli rotation can be expanded as in Section 2.2,
because its Pauli term still factors across all active blocks and
permutes sector bits. Consequently, for a supplied exception set,
the graph and symplectic blocks give a polynomially checkable
sufficient certificate with runtime

    poly(n,T) epsilon^{-2} log(1/eta)
       [product_{j exceptional} (|cos theta_j|+|sin theta_j|)]^4
       sum_i 2^{O(k_i)}.

The choice of initial stabilizer generating set can change the
component sizes. Choosing a good exception set or stabilizer basis
is a separate search problem. One-block analysis can instead omit
initial stabilizers and allow an arbitrary conditional active
stabilizer state. Adding them can increase its width.

For example take X_i and Z_i rotations on every wire, together
with one exceptional rotation about X_1 ... X_n, at an arbitrary
position in the word, and a computational-basis input. Without
the exception all components have width one, even after including
Z_i stabilizers. The full graph is connected with symplectic rank
2n; the exception costs at most a factor four in sample count.
The many-block estimator therefore handles this extensive-rank
example efficiently. It retains the two coherent branches of the
global interaction.

## 4. What can transport through arithmetic?

The certificate in Section 1 permits nonlinear sector permutations.
A narrower, useful model demands generator-wise Pauli transport:
each commuting charge is a Pauli on both sides of every declared
arithmetic macro (the generators may be reexpressed within their
transported subgroup). This is what can be verified by pure
Clifford-tableau propagation at the interfaces. We derive exact
limitations of this narrower model.

For a monomial U|x>=phi(x)|pi(x)> and a Pauli X^a Z^b (scalar
suppressed), its conjugate on |pi(x)> acts by the permutation
pi(x xor a) and phase

    (-1)^{b dot x} phi(x xor a)/phi(x).

It is a Pauli iff there exist a',b' and an allowed constant scalar
such that

    pi(x xor a) xor pi(x) = a',
    (-1)^{b dot x} phi(x xor a)/phi(x)
        = scalar (-1)^{b' dot pi(x)}

for all x. The equations describe exactly what the compiler must
certify. For a center algebra that may transport nonlinearly,
the second condition is too restrictive: the conjugated charges
can become general functions of the output sector bits.

### 4.1 Full binary modular addition

Let N=2^m and A|x,y>=|x,x+y mod N>, on two full m-bit registers.
Write a Pauli as X_x^a X_y^b Z_x^l Z_y^r. Let e=2^{m-1}.
For m>=2 the set of Paulis mapped to Paulis by A is exactly

    a,b in {0,e}; l arbitrary; r in {0,1}.

(The m=1 case is Clifford and all Paulis qualify.) For the
permutation condition a fixed XOR shift c on the output second
port must satisfy

    (x xor a)+(y xor b) = (x+y) xor c  (mod N).

At x=y=0, c=a+b mod N. Set f_c(t)=(t xor c)-c mod N.
Setting one input to zero and then comparing both gives

    f_c(x+y)=f_c(x)+f_c(y),   f_a=f_b=f_c.

An additive endomorphism of Z/N is multiplication by f_c(1),
which equals +1 or -1. But

    f_c(2^j)=(1-2 c_j)2^j.

Thus for j<m-1 all bits c_j must equal c_0, and the same holds
for a and b with their common low bit c_0. The case c_0=1 is
impossible since c=a+b has low bit zero when a,b both have low
bit one. Hence all lower m-1 bits vanish, and the remaining
top-bit shifts indeed work.

For the phase, the condition for Z_x^l Z_y^r to become
Z_x^{l'} Z_y^{r'} is

    l dot x + r dot y = l' dot x + r' dot (x+y) (mod 2).

Setting x=0 gives r'=r, setting y=0 gives l'=l xor r.
The resulting parity character y -> r dot y is a homomorphism
Z/N -> F2. It is either zero or the least significant bit.
These suffice independently of the shift. Thus, modulo scalar
Pauli phases, A acts on its entire transportable space W by

    (a,b,l,r) -> (a,a xor b,l xor r,r).

W has dimension m+3. Its restricted symplectic form has rank two:
only X on the most significant bit of x and Z on that bit make
a hyperbolic pair. X on the top bit of y commutes with Z on
the bottom bit of y when m>=2. The maximal commuting charge
dimension is consequently m+2, attained by all Z_x bits, Z on
the low bit of y and X on its high bit. In a certificate requiring
2m-k independent generator-wise Pauli sector charges, this single
adder forces k>=m-2.

### 4.2 Four alternating binary adders erase this certificate

Let H_all be the Hadamard on every one of the 2m wires. Between
successive copies of A insert H_all. Track the space of initial
Paulis that remain Pauli at *all* macro boundaries. For m>=2,
A maps W bijectively to itself, and H_all exchanges X and Z.

The intersection W intersect H_all W is the two-dimensional
plane V spanned by X and Z on the high bit of x. For two adders,
surviving charges at the second input must lie in V, which has
maximal commuting dimension one. A third adder requires that
the second adder map its input into V before the next H_all.
A(X_high,x) includes X_high,y and is outside V; A(Z_high,x)
is unchanged. Hence only the Z_high,x line survives at the
second input, and it becomes X_high,x at the third. A fourth
adder is impossible for this nonidentity line, since A again
introduces X_high,y and H_all maps it outside W.

| Number of A macros | Surviving initial Pauli dimension | Max commuting charges |
|---:|---:|---:|
| 1 | m+3 | m+2 |
| 2 | 2 | 1 |
| 3 | 1 | 1 |
| 4 or more | 0 | 0 |

All statements are insensitive to scalar signs and to changing the
Clifford coordinate frame at the stated boundaries: the charges
can be pulled back to physical Paulis at each boundary. The
m=1 exception has all four Pauli dimensions at every step.

For four macros the restricted certificate requires all 2m active
qubits. Section 5.1 derives the same bound for nonlinear transport
of a Pauli sector algebra by reducing it to this generator-wise result.

### 4.3 Odd-order encoded group addition

Let G be any finite group of odd cardinality, encoded injectively
as a subset S of m-bit computational words. Write d for the
binary affine-span dimension of S. On the canonical code subspace
use A_G|g,h>=|g,gh>. Work modulo overall phase.

A Pauli preserving the code has no nonzero XOR shift: such a
translation would act freely with orbits of size two on S, but
|S| is odd. On two product code ports the same condition holds
separately. Each admissible Pauli is therefore diagonal on the
physical encoding. If its sign functions on the ports are
chi_a(g), chi_b(h), Pauli transport requires

    chi_a(g) chi_b(h) = constant chi_a'(g) chi_b'(gh)

on all g,h. Normalize the functions to one at the group identity.
Setting either input to the identity gives chi_b=chi_b' and
chi_b(gh)=chi_b(g)chi_b(h). The only homomorphism from an
odd-order group to the two-element multiplicative sign group
is trivial. Thus the second-port mask must be constant on
the code. The first-port masks are arbitrary.

The space of second-port constant masks has dimension m-d.
The maximum dimension of commuting transported physical Pauli
charges preserving the canonical subspace is exactly 2m-d,
including charges acting trivially up to scalar on the code.
There are only d independent nontrivial charges on the code,
all on the first port. Consequently a generator-wise Pauli
sector certificate on these 2m physical bits must leave at
least d active bits if it demands that its charges preserve
the canonical subspace.

For the standard binary encoding of Z/q, odd q and
m=ceil(log2 q), the affine span is full (zero and all
single-bit words occur); the maximum is m and the active-width
lower bound in this restricted model is m. This includes
q=17, and extends to arbitrarily large odd group encodings
without requiring a discrete logarithm. No statement is made
about arbitrary padding extensions, charges that leave the code,
or arbitrary reversible group addition circuits with retained
workspace. A monomial adder by itself still normalizes the
full computational diagonal algebra through a nonlinear
permutation. The obstruction concerns linear Pauli transport
rather than the existence of all fiber representations.

## 5. Limits of sector certificates

A small *spatial* coherent separator alone cannot ensure simulation.
A star of qubits with a one-qubit hub and arbitrary hub-leaf gates
can implement every quantum circuit: swap one desired data qubit
into the hub, perform a gate with a second leaf and swap back.
The repeated use of that interface matters. Theorem 2 handles
restricted temporal mixing (or a priced exceptional expansion),
not arbitrary traffic across a narrow spatial cut.

There is also a certificate-finding obstruction even for one
active bit. For a Boolean formula F(z), consider the succinct
self-inverse reversible map

    (a,z,t) -> (a,z,t xor a F(z)).

Take a active, (z,t) sector. The prescribed partition is preserved
iff F is unsatisfiable. Non-preservation has a polynomial witness
(two active words in one sector mapped to distinct sectors).
Checking the semantic fiber property of a succinct reversible
permutation for a fixed partition is therefore coNP-complete.
A syntactic reversible-arithmetic certificate, a restricted macro
family, or an explicit proof witness is required for practical
recognition. This is a complexity result about checking the
certificate, not about evaluating a supplied certificate.

### 5.1 Nonlinear sector transport through four alternating adders

**Theorem.** At each boundary of A H_all A H_all A H_all A, allow
any algebra generated by commuting Paulis. Require each macro to
conjugate the incoming algebra onto the outgoing one, with arbitrary
permutation of the minimal joint projectors. For m>=2 the maximum
complex algebra dimension is **one**. Equivalently, the maximum
number of independent sector bits is zero and the minimum total
active width is **2m**. For m=1 the gates are Clifford and a full
two-bit center transports, of algebra dimension four.

Work in physical coordinates. Pulling each center back through its
own Clifford frame gives another commuting Pauli algebra, and the
frame changes cancel in the transport equations. A Hadamard layer
absorbed into a neighboring macro can likewise be split off by
transporting the boundary algebra through that Clifford.

Write C_i^- and C_i^+ for the algebras immediately before and after
adder i, so C_{i+1}^- = H_all C_i^+ H_all. Bit 0 is least significant.
A center with r independent Paulis is the complex span of their 2^r
products, equivalently the span of their 2^r joint projectors by
binary Fourier inversion. Each projector has rank 2^{2m-r}, since
only the identity term contributes to its trace. Pauli orthogonality
implies that **every Pauli with a nonzero coefficient in any member
of the algebra belongs to it**, up to scalar. We use this fact
without assuming that a conjugated generator is a Pauli.

**Translations.** Suppose a computational permutation U with basis
map pi transports C to C'. If the pure translation X^a belongs to C,
then C' contains X^d for every attained difference

    d = pi(w xor a) xor pi(w).

Indeed the coefficient of X^d in U X^a U^dagger is the fraction of
words w giving that difference. There are no phases to cancel it.
If X^b also belongs to C, then U X^b U^dagger commutes with each
such X^d. Apply this commutation to |pi(w)> using the difference
at that w. It gives

    pi(w xor a xor b) xor pi(w xor b) = pi(w xor a) xor pi(w).

In particular the two low-bit translations X_{x,0}, X_{y,0} cannot
both belong to a center transported through A or its inverse. At
w=(0,0) the XOR of the four second-port words is 2 for addition
and 2^m-2 for subtraction, both nonzero for m>=2.

**A carry forces two low-bit charges.** Suppose a pure diagonal
Pauli Z_x^l Z_y^r at either end of an adder has highest set bit t>=1
in r. Conjugation to the other end gives a diagonal sign with exponent

    f(x,y) = l dot x + r dot (y +/- x mod 2^m)    over F2,

where the choice of sign depends on direction. Let D be the space
of pure Z masks in the receiving algebra. All Walsh frequencies of
this sign lie in D by Pauli orthogonality. Hence f is invariant
under every XOR translation v in D^perp.

In the multilinear Boolean polynomial for f, the part of highest
degree t+1 is exactly

    x_0 y_0 product_{j=1}^{t-1} (x_j + y_j).

To see this, the incoming carry (or borrow) starts at c_0=0 and
bit i of the result is x_i + y_i + c_i. The recurrences over F2 are

    carry:   c_{i+1} = x_i y_i       + (x_i + y_i) c_i,
    borrow:  c_{i+1} = x_i (1+y_i)   + (1+x_i+y_i) c_i.

Both give the displayed leading part by induction. Lower output
bits and the linear mask cannot affect it. Taking the difference
f(w xor v)+f(w) lowers degree by at least one. Its degree-t terms
come only from replacing one factor of the displayed product by
its value on v. Thus the monomials y_0 x_1 ... x_{t-1} and
x_0 x_1 ... x_{t-1} have coefficients v_{x,0} and v_{y,0}, respectively.
This also covers t=1 with empty products. Every period must have
both coefficients zero. Taking orthogonal complements shows that
D contains the two individual low-bit masks. The low-bit map
(x_0,y_0) -> (x_0,x_0 xor y_0) is invertible and linear in either
direction, so **both ends** contain Z_{x,0} and Z_{y,0}.

Every adder has a neighboring adder across H_all. That neighbor
would receive both forbidden low-bit translations, using inverse
transport if the neighbor is earlier. Thus at every end of every
adder, a pure Z mask has second component in {0,1}.

**The two middle adders.** For i=2,3, both ends face a Hadamard
layer. Exchanging X and Z gives the same second-component restriction
for pure X at both ends. Suppose X_x^a X_y^b belongs to C_i^-.
Then b is in {0,1}, and by the translation argument every value

    d(x,y) = ((x xor a) + (y xor b) mod 2^m) xor (x+y mod 2^m)

is in {0,1} as well. Its low bit is fixed at a_0 xor b_0, so d
is constant. Section 4.1 now applies to this translation. Both
a and b must be in {0,2^{m-1}}, and d = a xor b. Since b and d
are also in {0,1}, a=b=0. No nonidentity pure X can occur at the
output either, since inverse transport would force at least one
nonidentity pure X at the input.

Every adder faces a middle adder across at least one Hadamard layer
(1 faces 2, 2 faces 3, 3 faces 2, 4 faces 3). On that side a
nonidentity pure Z would give a forbidden pure X at the middle
adder. Thus the diagonal part of the center on that side consists
only of scalars, by Pauli orthogonality. An adder preserves the full
computational diagonal algebra in both directions, so the same holds
at its other end. This is where the four-island length enters.

**Reduction to Section 4.2.** In such a center, two distinct Pauli
labels cannot share an X shift. Their quotient would be a nontrivial
pure Z up to scalar. Consequently a linear combination of its Paulis
with h nonzero coefficients has exactly h nonzeros in every column.
Each adder conjugates a Pauli to a monomial matrix, so membership in
the next center forces h=1. Hadamards already preserve Paulis.
The entire chain therefore transports generators as Paulis, and
Section 4.2 leaves only the identity. The scalar center attains the
bound.

The same conclusion holds at Lambda=1 in Section 2.2. Each L_j is
at least one by the triangle inequality, hence all equal one. Absorb
coefficient phases into the fiber unitaries. A convex combination
G = sum_l p_l V_l that is unitary satisfies

    sum_l p_l ||V_l - G||_F^2 = 0,

by expanding the squares. Every positive-weight term already equals
G, so this expansion cannot enlarge the admissible centers.

The bound concerns total active width at the stated macro boundaries.
It leaves open a factorization into small active blocks, other
contractions, macro fusion and unrestricted classical simulation.

## 6. Evidence and prior work

Run Node.js 18+ in this directory:

    node fiber_checks.js > regenerated_fibers.json
    cmp fiber_receipt.json regenerated_fibers.json

Exact CPU checks enumerate all 32,768 subsets of two-qubit nonidentity
Paulis and 491,520 Lagrangian projections; construct hyperbolic
decompositions and component ranks. They independently compare dense
Gaussian-integer propagation with product-fiber propagation and
paired estimators in 128 seeded fixtures, 512 paths, 2,048 path pairs,
and 12,288 sector pairs (10,496 cross-sector pairs, including
zero-weight cases). The tests use complex relative phases and
sector-dependent block permutations. Direct coherent propagation
checks the total path interference. Arithmetic tests exhaust 1,364
binary shift-mask pairs and 62 phase masks across m=1,...,5,
299,584 transported basis cases, and 328 mask checks at nine odd
orders, including composites. They check generator-wise transport
at all four chain lengths. Section 5.1 is an algebraic proof and
uses no enumeration of centers. The general statements follow from
the proofs independently of the finite checks. No new compiler
benchmark, Lean formalization, hardware run, full sampler analysis
or independent proof review was attempted.

The relationship to prior work matters: the symplectic normal form
and conserved-charge tapering are established constructions [1,2].
Efficient sector sampling is related to computationally tractable
states and sparse operations [3]; the paired estimator explicitly
retains off-sector overlaps, and the exception expansion is related
to linear-combination/stabilizer sampling methods [4]. A fiber
circuit with one small active block can itself be efficiently sparse
in its coordinate basis; the product-fiber variant can be dense
on the entire active space. These are sufficient structural
simulation certificates, and a priority claim for the combined
theorems would require a broader literature audit. Standard
tensor-network contraction [5] prices a different representation;
we prove the separations from the parent shift-width and specified
Pauli-linear certificates, not a separation from optimal tensor
network contraction.

[1] Bravyi, Gambetta, Mezzacapo, Temme, *Tapering off qubits to simulate
fermionic Hamiltonians*, https://arxiv.org/abs/1701.08213

[2] Gunderman, Jena, Dellantonio, *Minimal qubit representations of
Hamiltonians via conserved charges*, Phys. Rev. A 109, 022618 (2024),
https://arxiv.org/abs/2308.01986

[3] Van den Nest, *Simulating quantum computers with probabilistic
methods*, https://arxiv.org/abs/0911.1624

[4] *Symmetry-Accelerated Classical Simulation of Clifford-Dominated
Circuits*, PRX Quantum (2026), https://doi.org/10.1103/nnzz-481j

[5] Markov and Shi, *Simulating quantum computation by contracting tensor
networks*, https://arxiv.org/abs/quant-ph/0511069
