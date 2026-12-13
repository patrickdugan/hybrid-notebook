# Coherent width, phase transport, and the price of interference

**Working paper v0.1 | 14 December 2026 | CPU only.** This is a separate
mathematical study, based on the published TGB-18 commit
856b4ac025d2f9e7bf0f3c12f62e448435dad495. The TGB-19 native compilation
results are motivation from a local report, pending publication. No
compiler benchmark has been repeated. We make no priority claim for
individual results; the relation to existing coherent communication and
entanglement-cost literature needs a systematic novelty audit.

## Abstract

Physical gate savings, coherent communication, and classical simulation
measure different properties of a circuit. We study diagonal phase
oracles as a tractable interface between these properties. A rank lower
bound and a coherent-label upper bound give exact prices for bilinear
phases and for all nonconstant cyclic sign phases of prime order.
For the odd sign patterns used in the Hybrid Notebook fixtures, a binary
cyclic polynomial criterion identifies every cancellation of translated
phases. The four inherited toy orders have no nontrivial cancellation
modulo global sign. This creates a discrete jump from no crossing to
ceil(log2 q) crossings. Approximation breaks this rigidity: the equality
phase oracle on N labels admits a shared-hash protocol and matching
order-of-growth lower bound in diamond distance. A transcript
stability argument closes the worst-input mean bound to an additive
constant, uniformly in the label count and error. Random translated residuals
typically retain a logarithmic crossing floor at constant error.
We then isolate sufficient conditions for classical simulation, including
a Clifford-frame Pauli support invariant and the computationally
tractable-state criterion. None gives an unconditional collapse of BQP.
We propose two precise open directions: a uniform approximate spectral
price for phase oracles, and an interference-width certificate for
compositions of phase-optimized arithmetic.

## 1. Contracts and notation

Alice and Bob hold quantum input registers with orthonormal bases X,Y.
The inputs may be unknown and entangled with private references.
They must return the specified quantum outputs on the original shores.
Local operations and classical communication (LOCC), including shared
random seeds, are free in the crossing ledger. There is no preshared
entanglement, direct nonlocal gate, or uncharged coherent side channel.
Count every binary quantum wire crossing in either direction. A hard
budget b bounds the count on every branch, including failed branches;
the mean price is the supremum over inputs of the expected count.
Postselection is excluded. Local circuit sizes and physical memory must
be priced separately when making efficiency claims. All finite tables
are known in the communication model. A uniform construction additionally
needs efficient reversible local access to the described functions.

For a sign matrix A in {+1,-1}^{X x Y}, define the diagonal unitary
D_A|x,y> = A_xy |x,y>. More generally phases can have unit modulus.
Write Q(A) for the minimum hard crossing budget of an exact implementation
as a channel. Write Q_delta(A) for the approximate price when
one-half the diamond norm distance to the target channel is at most
delta. Let Qbar_delta(A) be the corresponding optimal worst-input mean.

A channel ignores a single overall scalar phase. A fixed global sign
can be restored locally when the compiler has a declared coherent
control. An unknown control or a coherent superposition of *protocols*
requires its own interface analysis; the channel model does not imply
that an arbitrary adaptive implementation can itself be controlled
coherently. We retain absolute phases in the algebraic rewrite rules.

An exact hard budget of b is equivalent to implementing the channel by
LOCC with b supplied Bell pairs: teleport every transmitted wire in one
direction of the reduction, and prepare the b Bell pairs by sending one
half of each in the other. This equivalence concerns a hard cap and
free classical communication, rather than a count of all classical bits
or an assumption of a free entanglement supply.

## 2. Transporting phase through reversible operations

Let U be an exact compute operation, and let a cheaper implementation
be U D, where D is diagonal unitary. If the uncompute is its adjoint,
the replacement preserves the entire compute-operate-uncompute matrix
precisely when

    [D, U^dagger W U] = 0.

Indeed the new matrix is D^dagger U^dagger W U D. This criterion includes
all coherent input superpositions. A pairwise match of Toffoli controls
is a special sufficient condition, not a general characterization.

If V|x> = v(x)|pi(x)> is monomial and D|x> = omega^{f(x)}|x>,
omega=exp(i*pi/4), the residual on the input is

    D^dagger V D |x> =
      omega^{f(x)-f(pi(x))} V|x>.

Exact cancellation holds iff f is constant modulo eight on the cycles
of pi. Otherwise the formula gives the exact correction; it can be
transported to the output by composing with pi^{-1}. This generalizes
to arbitrary phase functions by taking ratios. The product of consecutive
diagonal sign defects corresponds to the entrywise product of their sign
matrices. The rank is submultiplicative under that product, and local
phase multipliers or local permutations preserve rank. Two individually
large defects may cancel.

**Hadamard boundary lemma.** On a context x and one bit b, the block of
H D H is

    1/2 [[u+v, u-v], [u-v, u+v]],

where u=omega^{f(x,0)} and v=omega^{f(x,1)}. It is diagonal iff u=v.
It is monomial iff u=v or u=-v. Thus a phase difference of four modulo
eight can be transported as a conditional bit flip, with the remaining
phase retained. Every other nonzero difference forces two nonzero
amplitudes per column in that block. This marks a concrete boundary of
a monomial-only compiler. Independent copies of H T H already have
exponential column support while still admitting trivial product-state
simulation. Branch support alone cannot be a complexity invariant.

## 3. Exact coherent crossing price

For any A let r=rank_C(A), let R be the number of distinct rows modulo
a scalar sign, and let C be the analogous column count. Then

    ceil(log2 r) <= Q(A) <= ceil(log2 min(R,C)).

For the lower bound prepare local uniform superpositions of X and Y.
The resulting state has coefficient matrix A/sqrt(|X||Y|) and Schmidt
rank r. Refine every instrument outcome and every locally discarded
environment in a product basis. Each local Kraus map preserves or
decreases rank; transmitting a D-dimensional carrier multiplies it by at
most D. Every exact output branch is proportional to the same pure
target, so b binary crossings require r<=2^b. This also applies to
the target applied to local maximally entangled input-reference pairs;
its operator Schmidt rank is r. See Stahlke and Griffiths [3] for
related entanglement-resource lower bounds.

For the upper bound, normalize each row by its first entry:
A_xy=s(x) a_{l(x),y}, with l a class label. Let k=ceil(log2 R).
Alice applies s(x), computes l(x) into a k-bit clean register coherently,
and sends that register to Bob. Bob applies the corresponding sign
a_{l,y}. He measures the label in the Walsh basis and reports z.
The unnormalized Kraus coefficient is
2^{-k/2} (-1)^{z dot l(x)} A_xy. Alice applies the known correction
(-1)^{z dot l(x)} locally. Every branch is then 2^{-k/2} D_A.
The outcomes are uniform and independent of the input, even with
external references. Reversible local scratch is cleaned. The column
protocol exchanges roles. This is a direct controlled-unitary protocol;
related resource costs are studied in [3,4]. Its labels may be expensive
to compute from a succinct description.

The row count obeys R<=2^{r-1} for signs: choose r independent columns,
whose signs determine every row, then quotient by simultaneous negation.
Thus Q(A)<=r-1. The classical deterministic log-rank conjecture [5]
would give a polylogarithmic alternative upper bound: coherently simulate
the deterministic protocol, keep the transcript and workspace, apply
its output phase, and reverse the simulation. A fixed padded schedule
with one potential bit in each direction per round costs at most
4(D(f)+1) quantum crossings, including reversal and an output bit.
This is a conditional relation, with no converse asserted. An ordinary
classical protocol for basis inputs does not itself implement a quantum
phase oracle.

### 3.1 Bilinear phases

For x in F2^a, y in F2^b and a binary matrix M, consider
A_xy=(-1)^{x^T M y}. Write t=rank_F2(M). The distinct rows are the 2^t
characters indexed by x^T M; they are orthogonal and each occurs equally
often. Hence r=R=C=2^t, and

    Q(A)=t.

Local invertible linear changes of coordinates reduce the gate to t
parallel CZ interactions. The label protocol sends exactly t binary
wires and needs t classical bits of correction. The uniform product
input gives a flat Schmidt spectrum of rank 2^t. At channel error
delta<1/2 a hard cap of t-1 is impossible (for t>=1). For a variable
crossing count B, target fidelity is at most E min(1,2^{B-t}).
Convexity of 2^b on [0,t] gives the mean bound

    Qbar_delta(A) >= t max(0, 1-delta/(1-2^{-t})).

This lower bound concerns diamond error and can be weaker than the
actual optimal mean. Under the weaker Choi-fidelity contract it is
attainable: for one CZ the local product S tensor S has normalized
Choi overlap squared 1/2; take tensor products and local conjugations,
then mix that product gate with the exact gate. The statement does
not claim diamond-error attainment.

### 3.2 Why a fixed direct-label representation can be wasteful

Let I_m have rows u in F2^m and columns j in {1,...,m}, with entries
(-1)^{u_j}. It has m orthogonal columns and 2^{m-1} projective rows.
Define a square phase on Alice's (u,i) and Bob's (v,j):

    A_{(u,i),(v,j)} = (-1)^{u_j+v_i}.

Up to reordering this is I_m tensor I_m^T. Its rank is m^2, and both
projective label counts are m 2^{m-1}. A fixed direct-label strategy
from either shore needs ceil(log2(m 2^{m-1})) bits in its label.
Implement the two factors separately, with Bob sending j coherently
for the first and Alice sending i for the second. The price is
2 ceil(log2 m). For m a power of two, this attains the exact rank
lower bound 2 log2 m. The direct-label cost grows linearly in m.
This is a separation of two specific compiler representations, not a
lower bound on all protocols with messages in only one direction:
a protocol can distribute Bell pairs in one direction and then use LOCC.

## 4. Prime-order phase rigidity and a binary cancellation theorem

For odd prime q, nonzero d mod q, and a sign vector g of length q, let

    A(g,d)_{a,b}=g(a+db mod q).

If g is nonconstant, A(g,d) has full rank q. Indeed, after a permutation
it is circulant (up to reversal). Its Fourier eigenvalues are
G(zeta^s), where G(z)=sum_x g(x) z^x and zeta is a primitive q-th root.
The zero-frequency value is an odd nonzero integer. A vanishing
nonzero-frequency value would imply that the minimal polynomial
Phi_q(z)=1+z+...+z^{q-1} divides G over Q, forcing all coefficients
equal. Thus the exact crossing price is ceil(log2 q): the rank lower
bound and sending the local label agree. Constant g has price zero.
This uses a known local phase function, not an algorithm for obtaining
a hidden discrete logarithm. The original trusted preparation
verification and reproduction of a classical output distribution are
different contracts.

Suppose now g(x)=(-1)^{s_x}, and a compiler transports an accumulation
of translated phase copies. Reduce their multiplicities modulo two
and write the mask m in F2^q. Let

    h_m(x)=prod_j g(x-j)^{m_j},
    S(z)=sum_x s_x z^x, M(z)=sum_j m_j z^j.

All polynomials in this paragraph are over F2. The residual sign
exponent has polynomial S M mod (z^q-1). A constant sign is exactly
the zero class modulo Phi_q. Consequently

    h_m is constant iff (Phi_q/gcd(S,Phi_q)) divides M.

Proof: divide out the gcd and use coprimality. This gives the complete
cancellation kernel for translated copies, including composite q if
Phi is replaced by 1+...+z^{q-1} and the rank conclusion is omitted.
If the gcd is one, the only constant masks are the empty mask and
the full mask. Every other residual at prime order has exact crossing
price ceil(log2 q).

**Odd sign corollary.** Assume g(0)=1 and g(-x)=-g(x) for x!=0.
Then s_0=0, s_{-x}=1+s_x, so on nontrivial q-th roots over F2,

    S(z)+S(z^{-1}) = Phi_q(z)+1 = 1.

If -1 lies in the multiplicative subgroup generated by 2 mod q, every
nontrivial q-th root and its inverse are related by a Frobenius power.
If S vanished on either root, it would vanish on both, contradicting
the identity. Therefore gcd(S,Phi_q)=1. The condition holds for the
four pinned TGB-15 phase fixtures, at q=11,13,17,29, with multiplicative
orders of 2 equal to 10,12,8,28 respectively.

For those fixtures a compiler can exactly eliminate the phase crossings
of a translated residual only when the net mask is empty or full.
At order 17 there are 131,070 nonconstant masks out of 131,072 masks,
all with a five-crossing exact price. The full mask gives the global
sign (-1)^{(q-1)/2}. This is a structural obstruction to extrapolating
local gate savings into arbitrary elimination of coherent interfaces.
The result depends on the translation family, prime order and
specified input-output ports. Arbitrary changes of algorithm or
measurement-only semantics can evade it.

## 5. Robust and fragile residuals

The rank discontinuity is an exact theorem. Approximate implementations
must be priced using spectra and channel semantics.

### 5.1 Most uniformly masked residuals retain logarithmic price

When gcd(S,Phi_q)=1, multiplication by S permutes the masks modulo
the all-ones vector, and hence permutes residual signs modulo overall
sign. A uniform random mask has the same spectral distribution as
independent uniform random signs g_x. Let

    c_t=sum_x g_x g_{x+t},
    P=Tr(rho_A^2)=sum_t c_t^2/q^3

for the uniform-input phase state. This follows from its normalized
Fourier singular values, or by computing its Gram matrix directly.
For odd q, E c_0^2=q^2 and E c_t^2=q for t!=0: in the double sum
only equal starting positions survive (the reversed edge would
require 2t=0). Thus

    E P=(2q-1)/q^2.

By Markov, for at least a fraction 1-alpha of the masks,
P <= (2q-1)/(alpha q^2). For a rank cap r, the largest possible
squared overlap with the target is the sum of its largest r Schmidt
weights, at most sqrt(r P). Channel distance delta guarantees fidelity
at least 1-delta on this product input. Therefore, on that fraction
of masks,

    2^b >= alpha (1-delta)^2 q^2/(2q-1).

For fixed alpha,delta this is a log2 q minus constant crossing floor.
The probability statement is for uniformly chosen masks, not for an
assumption about the distribution generated by a real compiler.

### 5.2 Equality is a sharp counterexample to uniform approximate rigidity

Consider N>=4 labels and the sign matrix E=J-2I, with a negative sign
precisely at equality. Exact rank is N, so Q(E)=ceil(log2 N).
In the cyclic prime family this is a single negative entry in the
sign vector, with a local permutation of one input. When the binary
cancellation map is invertible modulo constants, such a residual is
indeed represented by a translated mask. It can be cheap to approximate
even in diamond distance.

For 0<delta<1/2, we prove

    min(log2 N-1, log2(1/delta)) <= Q_delta(E)
         <= min(ceil(log2 N), ceil(log2(4/delta))).

In particular Q_delta(E) = Theta(min(log N, log(1/delta))) uniformly
up to constants and the displayed additive rounding. This is a
coherent phase-channel statement, not the usual decision
communication complexity of Equality (compare [6]).

**Hash upper bound.** Embed the N labels in bit strings of length
ceil(log2 N). Share a uniform random binary k-by-n matrix H. Apply
the exact phase for equality of the hashes, by sending the k-bit
coherent label Hx using Section 3. Distinct labels collide with
probability p=2^{-k}. Let P_H project onto the false-positive pairs
x!=y with Hx=Hy. Composing with the ideal channel leaves the error
unitary I-2P_H. Average over the seed and let Pbar=E P_H<=pI.
For any density operator rho, including an arbitrary reference,

    Lambda(rho)-rho
      = -2(Pbar rho+rho Pbar)+4 E[P_H rho P_H].

Tensor all projectors with identity on the reference. The trace norm
of each multiplication by Pbar is at most p, and the positive last
term before its factor of four has trace <=p. Thus the half diamond
distance is at most 4p. The seed is traced out; the corrected quantum
outputs remain in place. This improves the square-root bound obtained
by taking a norm before averaging. Local hashing, comparison and
phase correction have polynomial-size reversible implementations.

For the specific uniform linear hash protocol, choose M distinct
nonzero XOR differences v=x xor y. The collision indicators for any
two distinct nonzero differences are independent over random H.
On the equal superposition of one representative per difference,
the relative channel shrinks every off-diagonal entry by (1-2p)^2.
Its distance from the target on that input is

    4p(1-p)(1-1/M).

Thus for large M and small p the constant four in the upper estimate
is asymptotically sharp for this hash construction. This is not an
optimality proof over all protocols.

**Spectral lower bound.** Choose any common subset of L>=4 labels
and supply uniform superpositions on it at both ports. The target
has squared Schmidt coefficients (L-2)^2/L^2 and 4/L^2 repeated
L-1 times. With Schmidt rank cap r<=L the target fidelity is at
most 1-4(L-r)/L^2 (the leading coefficient is largest for L>=4).
Diamond error delta then requires delta>=4(L-r)/L^2.
A zero-wire cap is excluded for delta<1/2 by taking L=4. For
r=2^b>=2 with 2r<=N, take L=2r and obtain delta>=1/r.
If 2r>N then b>log2 N-1. This proves the lower bound even for
adaptive instruments with free classical communication. Restricting
the input to a subset is essential; testing only the full uniform
Choi state gives a much weaker bound for large N.

**Worst-input mean bound.** For every power of two L=2^ell in [4,N],
refine the protocol on the same uniform-subset input. Put
R=min(2^B,L) for the branch crossing count B. The preceding spectral
bound implies E R >= L-delta L^2/4. Convexity on the integer
interval [0,ell] gives B >= ell(R-1)/(L-1). Hence

    Qbar_delta(E) >=
      max_{L=2^ell<=N, ell>=2}
      ell max(0,1-delta L^2/(4(L-1))).

This applies to the worst-input mean since each L chooses an allowed
input; no branch-dependent selection of that input is used. For
N large enough and K=log2(1/delta) tending to infinity, take L the
largest power of two at most 1/(delta K). Then

    K-log2 K-O(1) <= Qbar_delta(E) <= K+O(1).

The single-input bound leaves an additive log-log gap. We can close
it by comparing the transcript distributions of different test inputs.

**Transcript stability lemma.** Let a channel Lambda be within half
diamond distance delta of a unitary U. For any two pure inputs psi,
phi and any classical record of an implementation (including variable
crossing count), their record distributions differ in TV by at most

    eta = min(1, sqrt(8 delta)).

To prove this, compose the output with U^dagger and let V be an
isometric dilation retaining the entire record in its environment.
On the reference-flagged input
Omega=(|0> psi+|1> phi)/sqrt(2), the reduced system-reference output
has overlap squared at least 1-delta with Omega. Project the full
output onto Omega and normalize the resulting environment vector e.
Its squared Euclidean distance from Omega tensor e is
2(1-||projection||)<=2 delta. Orthogonality of the flag states yields

    ||V psi-psi tensor e||^2 + ||V phi-phi tensor e||^2 <= 4 delta.

The trace distance of two pure states is bounded by their Euclidean
distance, and measuring the environment cannot increase it. Applying
the triangle and Cauchy-Schwarz inequalities gives eta. This argument
requires the uniform channel guarantee on the flagged input. A
separate approximation guarantee for each individual basis input
would not suffice.

For any fixed pure input psi_0 and each integer k>=1 with
2^{k+1}<=N, use the uniform-subset product input of size 2^{k+1}
from the spectral lower bound. On any branch with B<=k its target
fidelity is at most 1-2^{-k}. Therefore

    Pr_{psi_0}(B<=k) <= delta 2^k + eta.

For k=0, the size-four test gives Pr_{psi_0}(B=0)<=4 delta/3+eta.
The transcript stability lemma lets us transfer each threshold to
the *same* fixed input before adding them; separate expected-count
lower bounds cannot otherwise be summed.

Let K=min(floor(log2 N)-1, floor(log2(1/delta))). Using the
tail-sum identity for the nonnegative integer crossing count gives

    E_{psi_0} B >= (K+1)(1-eta)-2.

Indeed, sum the first K+1 tails; the sum of the delta terms is
delta(2^{K+1}-2/3)<=2. In fact eta(K+1)<=4: with d=floor(log2(1/delta)), this follows
from K+1<=d+1, eta<=1 and (d+1)^2<=2^{d+1} for d>=3.
Combining with the hard-budget hash upper bound, we obtain

    Qbar_delta(E) = min(log2 N, log2(1/delta)) + O(1),

with uniform additive constants for N>=4 and 0<delta<1/2.
Explicitly, writing W=min(log2 N,log2(1/delta)), the lower and
upper estimates give W-7 <= Qbar_delta(E) <= W+3.
The lower bound actually holds on every fixed pure input; the
worst-input mean conclusion follows immediately. This strengthens
the single-subset LP. It needs no premise that the adaptive
protocol has an input-independent running time.

More generally, let d_k be the supremum, over allowed product
inputs, of the deficit of the largest 2^k squared Schmidt weights
of the ideal output. Whenever d_k>0, the same argument yields
Pr(B<=k)<=min(1, delta/d_k+eta) on any fixed pure input.
Summing a finite set of these tails is a reusable mean-price bound
that can combine distinct spectral tests under one uniform
channel guarantee.

For fixed delta and growing N, the exact and approximate prices
therefore diverge. The equality phase establishes the logarithmic
approximate cost, including adaptive variable-length protocols, up
to an additive constant.

These examples show why a single approximate Choi rank is inadequate:
the sparse equality defect has full exact rank and a cheap approximate
channel, yet typical random masks retain logarithmic cost even at
constant error. The quantity must track the demanded approximation
norm and all allowed input subsets.

## 6. Consequences for P, BPP and BQP

### 6.1 Which width would imply a collapse?

Fix a uniform family of polynomial-time quantum computations over a
finite algebraic gate set, with polynomial-time classical control.
If a uniform efficient compiler gives at most w(n) live qubits
throughout (counting all retained quantum systems), classical
simulation of an adaptive branch costs poly(n) 2^{O(w(n))}.
In particular w=O(log n) gives a randomized polynomial-time simulation
and a universal compiler of that kind would imply BQP=BPP.

To justify finite precision, refine discards into basis outcomes and
carry the unnormalized pure vector on the sampled history. For
Clifford+T and basis measurements its entries lie in the fixed
cyclotomic number field Q(zeta_8), with common power-of-two
denominators and coefficient bit lengths O(T+log dimension) for T
elementary steps (a constant-factor bound per local gate suffices).
Conditional outcome probabilities are ratios of squared norms.
Fixed-degree algebraic arithmetic evaluates them to polynomially
many bits in polynomial time; zero-probability outcomes can be
recognized exactly. Round each conditional distribution to total
variation O(1/T) with a sufficiently small prefactor. Coupling
successive histories bounds the total simulation error by the sum.
A polynomial-time classical controller can use the sampled records.

For a deterministic strong simulation, an additional condition is
needed. If the classical controller has polynomially many explicitly
enumerable reachable summaries with efficiently computed transitions,
propagate one unnormalized density matrix per summary, adding blocks
with the same next summary. Each update is linear in that block.
The same exact number field argument (now for density matrices)
gives polynomial bit complexity and runtime poly(n) 4^{O(w(n))}.
A fixed nonadaptive schedule is a special case. Such a universal
compiler would imply P=BQP. With unrestricted polynomial-size
classical histories, exponentially many summaries can be needed:
BPP itself can be implemented using a single repeatedly measured
qubit and a classical controller. A logarithmic live width alone
therefore establishes BPP=BQP, not a deterministic collapse.

These statements require polynomial uniform compilation and
execution, a bounded-error decision output, and no hidden quantum
memory or postselection. Merely reducing gate count by a constant
or polynomial factor leaves the complexity question open.
Preserving an unknown distributed n-qubit identity channel across
an obligatory time cut can require n live coherent bits (test it
on a maximally entangled reference); its classical basis-input
decision behavior is trivial. Thus quantum-interface lower bounds
cannot by themselves separate P from BQP.

### 6.2 A computable sufficient invariant beyond gate counts

For a fixed Clifford+T circuit, push all Clifford factors to the
left. Write the circuit as C R_s ... R_1, with
R_i=alpha_i I+beta_i P_i, where P_i is a Pauli obtained by conjugating
Z through the appropriate accumulated Clifford frame. This is efficient
with the stabilizer tableau. Each Pauli acts on basis words by an
X-shift a_i in F2^n and a phase i^{c_i}(-1)^{z_i dot x}.
Define the binary subspace L=span{a_i}, with dimension r.

On basis input zero, every intermediate state in this rotation frame
has support inside L: each update either retains x or adds a_i.
Choose a binary basis matrix B for L, identify x=B u, and simulate
the 2^r amplitudes. R_i becomes a two-term operator with shift
B^{-1} a_i (the unique coordinate vector) and phase linear form
B^T z_i. For an output bit, conjugate its Z observable through C.
Its expectation is a sum over the 2^r amplitudes and is zero if
the Pauli's shift lies outside L. Consequently exact algebraic
single-bit probabilities can be computed in poly(n,T) 2^r bit time,
up to polynomial factors for coefficient arithmetic.

There is a simple stronger sufficient condition. If a chosen basis
splits L into coordinate blocks and each pair (B^{-1}a_i,B^T z_i)
is supported in one block, the rotation-frame state factors across
the blocks. The output Pauli also factors (or has zero expectation).
The cost is polynomial times the sum of 2^{block dimension}, even
when r is extensive. Basis choice matters. These are constructive
sufficient tests, not necessary conditions for classical simulation
or new universal simulation algorithms. They complement tensor
network treewidth [1], path-sum representations [2], and
Clifford-augmented MPS simulation [7]. The phase-aware gate reductions
reported in TGB-19 do not yet certify any decrease in these invariants.

### 6.3 One large monomial island is tractable for a single output bit

Suppose a Clifford prepares a stabilizer state, an efficiently
computable monomial circuit applies a reversible permutation and
phases, and a second Clifford precedes a single Z measurement.
The intermediate state psi has a uniform magnitude on its support
(the permutation of an affine stabilizer support), with efficiently
computable amplitudes and efficient sampling in the computational
basis. For the Pauli P from the final Clifford, whose basis action is
P|x>=p(x)|pi(x)>, estimate

    <psi|P|psi> =
      E_{x~|psi_x|^2} [p(x) psi_{pi(x)}^*/psi_x^*].

The integrand has magnitude at most one on this support. Sample
polynomially many x for bounded additive error. Reversible
arithmetic can be arbitrarily large within the monomial island.
This is a specialization of the computationally tractable-state
simulation method of Van den Nest [8]. It is restricted to the
observable contract; arbitrary classical processing of a full
measurement output is a different problem.

Exact amplitude evaluation can remain #P-hard even for a single
phase island. Let F be a Boolean formula on n bits, and let F'
equal F only when two extra bits are both zero. Start from H^{n+2}|0>,
apply the sign (-1)^{F'} with a clean reversible computation, then
apply H^{n+2} again. The zero-word probability is

    (1-#SAT(F)/2^{n+1})^2.

Its exact value recovers #SAT, because the amplitude is positive.
Additive bounded-error estimation need not resolve exponentially
close probabilities. Even circuits with no relative-phase defect
are universal once Hadamards and exact Toffolis are allowed [9].
Any general reduction to small interference width must deal with
that obstruction.

## 7. Open problems for targeted continuation

**A. Uniform approximate spectral price.** For probability vectors p
on X and q on Y, let L_{p,q}(r) be the top-r normalized squared
singular weight of diag(sqrt p) A diag(sqrt q). Define

    R_delta(A)=max_{p,q} min{r : L_{p,q}(r)>=1-delta}.

The branch rank argument gives Q_delta(A)>=ceil(log2 R_delta(A)).
Equality and bilinear phases give useful positive tests for the
spectral approach. Can one turn weighted spectra into an actual
uniform approximate-channel protocol with Q_{c delta}(A) bounded by
O(log R_delta(A)) or a polylogarithm (state clearly which, and allow
a fixed slack c>1)? Or construct an explicit separation? An upper
bound on individual approximate output-state ranks is insufficient
without one common protocol for all inputs, including references.
Rank and approximate rank of ordinary communication matrices, Choi
fidelity, and this weighted spectral invariant must be kept distinct.
The equality mean lower bound above already closes its log-log gap.
The general uniform spectral upper bound remains open here. See also
the known exact entanglement-cost distinctions [3,4].

**B. Global interference width after phase transport.** Find a
compositional invariant for interleaved Clifford frames and efficiently
reversible monomial islands that guarantees polynomial-time strong or
weak classical simulation under a specified output contract, while
strictly extending the Pauli-support block criterion in Section 6.2.
A useful first target is to compress interacting rotations when
their shifts and phase functionals have a small shared separator
but the total support span is extensive. Derive an explicit
simulation or an obstruction, and relate the invariant to standard
tensor network contraction width and computationally tractable states.
Per-gate phase rank is bounded for universal local gates and cannot
be the sought sufficient condition. Do not assume that an efficient
representation can be found from its existence alone.

## 8. Reproduction and scope

The self-contained checks.js uses exact integer, binary polynomial,
and cyclotomic coefficient checks. It reads no network data, and
embeds the four published TGB-15 signs and source blob identity.
From this directory run Node.js 18+:

    node checks.js > regenerated.json
    cmp receipt.json regenerated.json

The preflight was executed in a V8 runtime; Node is the offline replay
target. It includes all 1,024 selected sign matrices (all 3x3 and
normalized 4x4), 87,072 branch coefficient checks, 512 binary bilinear
matrices and 32,768 Gram entries, 64 Hadamard phase pairs, 98,304
four-point permutation/phase cases, all binary hash matrices for
n=2,3,4 and k=1,2,3, 858 mean-envelope cases, 9,900 transcript-tail arithmetic cases,
three index-product
fixtures, and all 141,312 masks at orders 11,13,17. It checks the
binary gcd at order 29 and samples 437 masks there. It also verifies
the exact prime-order ranks for all 66 inherited nonzero d, and
enumerates random-sign purity expectations at orders 11 and 13.
The proofs of the general theorems do not rely on extrapolation
from the enumerations. Sections 6.1-6.3 are mathematical derivations,
not new simulator performance measurements. No Lean proof or independent
peer review of these new results has yet been obtained. Zero QPU
seconds, zero new native compilation runs. The compiler study and
its prior manuscript remain unchanged.

## References and prior work

[1] I. Markov and Y. Shi, *Simulating Quantum Computation by Contracting
Tensor Networks*, SIAM J. Comput. (2008).
https://arxiv.org/abs/quant-ph/0511069

[2] M. Amy, *Towards Large-scale Functional Verification of Universal
Quantum Circuits* (2018).
https://arxiv.org/abs/1805.06908

[3] D. Stahlke and R. Griffiths, *Entanglement requirements for implementing
bipartite unitary operations*, Phys. Rev. A 84, 032316 (2011).
https://doi.org/10.1103/PhysRevA.84.032316

[4] L. Chen and L. Yu, *Entanglement cost and entangling power of bipartite
unitary and permutation operators*, Phys. Rev. A 93, 042331 (2016).
https://doi.org/10.1103/PhysRevA.93.042331

[5] S. Lovett, *Recent advances on the log-rank conjecture in communication
complexity* (2014). https://arxiv.org/abs/1403.8106
See also Hambardzumyan, Lovett and Shirley, *The Log-Rank Conjecture:
New Equivalent Formulations* (2025).
https://arxiv.org/abs/2510.02583

[6] *Randomized and Quantum Communication Complexities of Equality*,
FSTTCS 2023. This studies the decision task rather than the distributed
phase-channel metric.
https://doi.org/10.4230/LIPIcs.FSTTCS.2023.32

[7] Z. Liu and B. Clark, *Classical simulability of Clifford+T circuits
with Clifford-augmented matrix product states*, Phys. Rev. Research
8, 023116 (2026). https://doi.org/10.1103/ybnf-rjw8

[8] M. Van den Nest, *Simulating quantum computers with probabilistic
methods*. https://arxiv.org/abs/0911.1624

[9] D. Aharonov, *A Simple Proof that Toffoli and Hadamard are Quantum
Universal*. https://arxiv.org/abs/quant-ph/0301040

Internal baselines: [TGB-15 trusted terminal verifier](https://github.com/patrickdugan/hybrid-notebook/tree/9c9b78d2f9c78bd1a5ed506ec5e3ee089fb121ba/research/tensor_geometry/tg15_terminal_locality)
and [TGB-18 physical compiler](https://github.com/patrickdugan/hybrid-notebook/blob/856b4ac025d2f9e7bf0f3c12f62e448435dad495/research/tensor_geometry/tg18_physical_cost_geometry/REPORT.md).
