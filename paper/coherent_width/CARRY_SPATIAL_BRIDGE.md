# The spatial reachability gap: a weighted-Gram bridge and a reversible counterexample

Companion to [CARRY_LOCAL_ENTROPY.md](https://github.com/patrickdugan/hybrid-notebook/blob/5dce4c096ccc4957e0b05d1fd5ef4f1b0dab64bb/paper/coherent_width/CARRY_LOCAL_ENTROPY.md).
Baseline: 5dce4c096ccc4957e0b05d1fd5ef4f1b0dab64bb.
All previous arithmetic, primitive-kernel, and spectral results remain intact.

## 1. Results

The exponential entropy of the local carry tensor can be transferred
to an actual spatial operator Schmidt spectrum using two weighted
boundary moments. The bridge is valid at finite spatial widths and
in the stationary limit, including singular carry Grams.

Let p_L be the normalized local column-Gram purity, D=2^L,
G,H the stationary spatial Grams normalized as in CARRY_STATIONARY,
and define

    g_L = D tr(G^2 H),   h_L = tr(G H^2).

For the stationary physical Schmidt spectrum sigma, define
r_delta(sigma) to be the smallest rank capturing weight at least
1-delta. We prove

    r_delta(sigma) >= (1-delta)^6 / [729 (g_L h_L)^2 p_L],
    Tr(sigma^2) <= min(1, 3 [(g_L h_L)^2 p_L]^(1/6)).

Consequently a uniform bound g_L h_L <= C 2^(gamma L) with
gamma < -log2(0.5549)/2 (approximately 0.42485015) suffices for
exponential approximate spatial rank and purity decay for homogeneous
addition. For arbitrary sign strings the corresponding sufficient
threshold is -log2(0.57)/2 (approximately 0.40548309).

The missing moment-growth estimate is genuinely arithmetic-specific.
We construct a homogeneous reversible finite-state carry transducer
whose physical memory has fixed dimension, whose local history
purity decays exponentially at a rate arbitrarily close to 1/2,
and whose spatial transfer has an algebraically simple eigenvalue
one and a depth-independent spectral gap. Its actual closed spatial
unitary nevertheless has Schmidt rank at most two at every cut and
every depth, and equals the identity at infinitely many depths.
Its stationary record bits are balanced and its history Grams
satisfy the usual temporal marginal consistency.

At physical dimension sixteen the example's local purity is bounded
by (2^(-7/8))^L < (0.5549)^L, a stronger numerical decay rate than
the current certified local arithmetic bound. The example uses a
different local reversible gate and identity temporal interleavers.
It does not disprove the stationary purity conjecture for the fixed-H
modular adder. It rules out deducing that conjecture solely from the
generic normalized carry-transfer, local entropy, and spatial mixing
properties.

## 2. The exact weighted local representation

For any fixed arithmetic depth and sign sequence write M_alpha
for its normalized one-site carry matrices, with alpha indexing
the physical input/output symbol. Use

    F(X)=sum_alpha M_alpha X M_alpha^*,
    E=F^*,
    G_(t+1)=E(G_t), H_(u+1)=F(H_u).

As in the stationary construction, tr G_t=1, diag H_u=1 and
tr(G_(t+1) H_u)=1 for the normalized unitary Choi contraction.
Also tr(sum M_alpha^* M_alpha)=D. The normalized local column
Gram is rho_loc=(sum M_alpha^* M_alpha)/D, with purity p_L.

Take the vertical stack of matrices

    A = stack_alpha (G_t^(1/2) M_alpha H_u^(1/2)).

Then

    A^* A = H_u^(1/2) G_(t+1) H_u^(1/2).

This is exactly a normalized density matrix with the squared
operator Schmidt coefficients of the actual closed circuit across
the cut after t+1 lower sites and before u upper sites.
In particular ||A||_F^2=1. No inverse of a Gram is required.

The unweighted normalized stack B=stack_alpha M_alpha/sqrt(D)
has ||B||_4^4=p_L, where the subscript 4 denotes the Schatten
four-norm. Multiplication by the two Gram square roots gives

    ||A||_4^4 <= (D ||G_t||_op ||H_u||_op)^2 p_L.

At stationarity this directly bounds physical purity. The
normalization factor D is indispensable: dropping it would
incorrectly identify the local and spatial entropies.

### 2.1 A support-mass bridge for exact rank

At stationarity let P,Q project onto supp G and supp H. Positivity
of the fixed-point equations implies M_alpha^* P has range in P
and M_alpha Q has range in Q. Define

    w = D^(-1) sum_alpha ||P M_alpha Q||_F^2.

Every row of P M_alpha Q is in the range of QP (identify row
covectors with vectors by adjoint). Its dimension is r=rank QP,
which equals the rank of the physical stationary density matrix
H^(1/2) G H^(1/2). The normalized projected stack has rank at
most r and squared Frobenius norm w. Orthogonal projection
does not increase any singular value of B. Therefore

    w <= sum_(j<=r) lambda_j(rho_loc) <= sqrt(r p_L),
    r >= w^2/p_L.

This gives another concrete sufficient target: an appreciable
unweighted support-overlap mass. Spatial mixing alone supplies
no lower bound on w.

## 3. Trimming large Gram eigenvalues

A worst-eigenvalue estimate can be wasteful. At finite widths
let P_a be the spectral projector of G_t onto eigenvalues <=a,
and Q_b the spectral projector of H_u onto eigenvalues <=b,
for a,b>0. Define the two weighted discarded masses

    m_G(a) = tr((I-P_a) G_t H_(u+1)),
    m_H(b) = tr((I-Q_b) H_u G_(t+1)).

They are nonnegative and at most one. They are squared norms
of the discarded portions of A under left blockwise projection
I_alpha tensor P_a and right projection Q_b, respectively.
These two projections commute as projections on matrix Hilbert
space. Therefore the retained stack

    A'=(I_alpha tensor P_a) A Q_b

satisfies

    ||A'||_F^2 >= 1-m_G(a)-m_H(b),
    ||A'||_4^4 <= (D a b)^2 p_L.

The second inequality is the same Schatten ideal bound on the
normalized local stack, now using the restricted eigenvalue bounds.

Write sigma=A^*A. If r=r_delta(sigma), take its best rank-r
singular-value truncation A_r, with ||A-A_r||_F^2<=delta.
Trimming A_r gives a rank at most r approximation to A' with
squared error at most delta. Hence the top r singular values
of A' have squared sum at least 1-m_G-m_H-delta. Applying
Cauchy-Schwarz to those squared singular values yields

    r_delta(sigma) >=
      [1-delta-m_G(a)-m_H(b)]_+^2 / [(D a b)^2 p_L].       (1)

This is a robust spatial rank bridge, valid for each t,u and
in the stationary limit (replace G_t,G_(t+1) by G and
H_u,H_(u+1) by H).

For a distributed unknown-input implementation of the actual
closed circuit, a hard cap b_wire on transmitted binary quantum
wires bounds every refined Choi branch's Schmidt rank by
2^b_wire when there is no preshared cross-cut entanglement.
Half diamond error at most delta implies ideal Choi projection
acceptance at least 1-delta. The Schmidt overlap bound then
requires 2^b_wire >= r_delta(sigma). Thus (1) is an operational
lower bound under that contract if the weighted masses can be
controlled. No claim about optimal routing or arbitrary
decision-only classical simulation is made.

## 4. Two scalar weighted moments suffice

At finite widths put

    g=D tr(G_t^2 H_(u+1)), h=tr(G_(t+1) H_u^2).

At stationarity these are g_L,h_L of Section 1. Spectral
calculus gives (I-P_a)G_t <= G_t^2/a and
(I-Q_b)H_u <= H_u^2/b. Multiplying by the corresponding
positive opposite Gram and taking trace gives

    m_G(a) <= g/(D a),    m_H(b) <= h/b.

For s=1-delta>0 choose a=3g/(D s), b=3h/s. The total discarded
mass is at most 2s/3, and D a b=9gh/s^2. Substitution into (1)
proves

    r_delta(sigma) >= s^6 / [729 (gh)^2 p_L].            (2)

These choices optimize the bound based on the two separate
first-moment Markov estimates: the product of the two allowed
tail masses and the remaining s minus their sum is maximized
when all three are s/3. Higher weighted moments or direct
spectral tails could improve this constant or exponent.

Taking s=lambda_max(sigma)>0 makes r_(1-s)=1. Equation (2)
then implies

    lambda_max(sigma) <= 3 [(gh)^2 p_L]^(1/6).

Since sigma has trace one, its purity is at most lambda_max.
This proves the second bound in Section 1.

For homogeneous arithmetic the earlier exact local bound
p_L<=1.01*(0.5549)^L converts a moment exponent gamma into
a lower bound on the asymptotic approximate spatial log-rank
rate of at least -log2(0.5549)-2gamma, and a positive
exponential purity-decay rate of at least
[-log2(0.5549)-2gamma]/6, provided gamma is below the stated
threshold. The same reasoning holds with 0.57 for arbitrary
sign strings. The moment hypothesis is sufficient, not
necessary. It has not been proved at arbitrary arithmetic depth.

The existing published exact fixed points at depths one and two
give these new weighted quantities without another stationary solve:

| L | p_L | physical purity | g_L | h_L |
|---:|---:|---:|---:|---:|
| 1 | 1/2 | 1/2 | 1 | 1 |
| 2 | 1/4 | 121/450 | 1 | 242/225 |

These small checks calibrate the normalization, not the
asymptotic exponent. The checker also verifies an explicit
noncommuting fixed-point fixture and the depth-two spectral trim.

## 5. A reversible clock transducer

Here we construct a counterexample to the generic local-to-spatial
inference. Fix an integer N>=2, independent of depth. One physical
site has states (j,b), where j is a clock modulo N and b is a bit.
Let h(j)=1[j!=0]. For an incoming carry bit c, put

    d = b xor c h(j),
    j' = j+1 mod N,
    b' = b xor c (h(j) xor h(j')).

In particular d=b' xor c h(j'). For each fixed c the physical
update U_c is a permutation, and the two record maps B_(c,d)
are its disjoint column restrictions. They satisfy

    sum_d B_(c,d)^* B_(c,d)=I,
    B_(c,0)+(-1)^e B_(c,1) is orthogonal for e=0,1.

Thus the local signed-sum unitarity and complete recorded
history normalization hold exactly, on a memory of dimension
2N. The temporal interleaver is identity. N a power of two
makes the physical dimension a power of two.

On a finite spatial register run the update from low to high,
passing each emitted bit d to the next site as its incoming
c. The first site's incoming bit is fixed to zero. Ignore the
last outgoing record. This is a reversible permutation:
invert in increasing site order, knowing the incoming carry
and using U_c inverse at each site. The next carry can be
recovered from the reconstructed input. Repeat this closed
spatial permutation L times. The usual open-history transfer
and Gram identities are valid for this reversible circuit.

### 5.1 Exact local entropy rate

For a fixed incoming temporal history and initial physical
state, the outgoing history is deterministic. Distinct record
histories correspond to disjoint sets of input columns. Hence
the normalized local outgoing Gram is diagonal, with probabilities
of its emitted histories when the physical initial memory
and incoming history are independently uniform.

Condition on initial clock j and average over its bit b.
The clock path is independent of every incoming history.
At each nonzero-clock time, the fresh uniform incoming bit
makes the output bit uniform conditional on the previous
outputs. At a time with clock zero that is not the first
time, the output repeats the preceding bit: the transition
from clock N-1 to zero set b' equal to the preceding output.
If clock zero is the first time, the initial uniform b gives
a uniform output bit. Thus the conditional distribution is
uniform on words satisfying the adjacent equality constraints
at those zero-clock times after the first.

Write L-1=Nq+r with 0<=r<N. There are N-r initial clock
phases giving q such constraints, and r phases giving q+1.
The constraint sets for distinct clock phases are disjoint
subsets of the L-1 edges of a path. Any subset of adjacent
equality constraints on a path is independent. If phases
j,k have n_j,n_k constraints, the squared norm of the
probability vector for one phase j is 2^(-L+n_j), while the
inner product for distinct phases is exactly 2^-L. Averaging
over the N phases proves the exact formula

    p_L = 2^(-L) [1-1/N + (N+r) 2^q/N^2].              (3)

For L>=1 put z=2^(-(1-1/N)). The ratio of (3) to z^L is

    2^(-(r+1)/N) [(1-1/N)2^(-q)+(1/N)(1+r/N)]
      <= 2^(-(r+1)/N)(1+r/N^2) <= 1.

For the last inequality use 2^x>=1+x log(2) and
log(2)>=1/2>=1/N, where log is natural. Formula (3) also
gives lim p_L^(1/L)=z. At N=8, z=2^(-7/8)<5549/10000;
the strict comparison is the integer inequality
2^7*5549^8>10000^8. The local robust rank therefore grows
at least as fast as (1-epsilon^2)^2 2^((1-1/N)L) for
relative Frobenius error epsilon, by the same local purity
argument as before.

### 5.2 Spatial stationary mixing with a depth-independent gap

Fix L and write c for the entire incoming history. For each
initial physical state s let d_s(c),t_s(c) be its outgoing
history and final physical state. For E the adjoint spatial
transfer, its action on matrix units is exactly

    E(|c><c'|) = (1/(2N)) sum_(s:t_s(c)=t_s(c'))
                    |d_s(c)><d_s(c')|.

This follows by contracting the identical physical input
and output symbol of the two tensor factors. Thus E is
completely positive, and its matrix in the matrix-unit
basis is entrywise nonnegative with column sums at most
one. It preserves trace on diagonal inputs.

For a constant run of the incoming word, the emitted
bit remains constant because U_c preserves its label d.
The number of switches in d_s(c) is at most the number of
switches in c. At the first switch of a nonconstant incoming
word, the physical state is uniform when its initial state
was uniform (all updates are permutations). With probability
1/N its clock is zero there, and the two possible record
labels coincide, so that switch disappears. Consequently
one random spatial step decreases the switch count with
conditional probability at least 1/N until it reaches zero.
The probability of still being nonconstant after k spatial
steps is bounded by

    eta_(L,k) = Pr[Binomial(k,1/N)<L-1].

For L=1 this is zero. One can couple each decrement event
before absorption with an independent Bernoulli(1/N)
success, using its conditional probability. This proves
the bound for any initial word.

Let C be the two-dimensional span of the two constant
histories, write D_0,D_1 for their diagonal matrix units,
X=|0^L><1^L|, and G_*=(D_0+D_1)/2. The restriction of E
to matrices on C is closed and has the exact formulas

    E(D_i)=G_*,
    E(X)=E(X*)=a G_* + (b/2)(X+X*),

where

    a=1/N, b=(N-1)/N   if N divides L;
    a=0,   b=(N-2)/N   otherwise.

Indeed, after a constant input history c the final clock
is j+L, and the final bit is its initial bit xor
c(h(j) xor h(j+L)). For a cross matrix unit the two final
physical states agree exactly when h(j)=h(j+L). When both
are one, the outgoing bits differ; when both are zero
they coincide. The diagonal case is balanced by the
initial uniform b. This proves the displayed formulas.

The eigenvalues of that block are 1,b,0,0, with 1 simple.
For the remaining block, consider the joint substochastic
chain on pairs of incoming histories; each surviving pair
evolves under the same random initial s. Dropping its
survival restriction gives the preceding marginal
nonconstant bound for either coordinate. Thus the
maximum column sum of the kth power of the transient
block is at most 2 eta_(L,k). At fixed L its nth-root
limsup is at most 1-1/N (a binomial lower tail with a
fixed number of successes is at most polynomial times
(1-1/N)^k). This proves that the entire spatial transfer
has simple eigenvalue one, with every other eigenvalue
of modulus <=1-1/N. In particular

    E^k(Y) -> G_* tr(H_* Y),

where H_* is positive, diag H_*=1, and tr(G_* H_*)=1.
Positivity follows from the completely positive limit
and diagonal normalization from the eventual constant
history distribution. The cross-entry of H_* on C is
a/(1-b), by the fixed-point equation, hence one or zero
according as N divides L or not.

There is even a dimension-free Choi convergence bound.
Let Omega_k be the normalized Choi of E^k and project
its output onto C and C^perp. Its output marginal is
diagonal, and the bad weight epsilon_k is <=eta_(L,k).
After applying E^m or its limiting CP map to the
diagonal good/bad blocks, their traces remain
1-epsilon_k and epsilon_k. Positivity of the resulting
two-by-two flagged operator block bounds each cross
trace norm by sqrt(epsilon_k(1-epsilon_k)).
This uses the standard PSD block inequality
||B||_1<=sqrt(tr A tr C) for [A,B;B*,C]>=0,
obtained by a Gram factorization and Hilbert-Schmidt
Cauchy-Schwarz. On C, for m>=1 the difference between
E^m and its limit vanishes on diagonal units and has
trace norm b^m on each cross unit, by the formulas above.
The good block's two cross-reference blocks have total
trace norm at most its trace. The triangle inequality gives

    ||Omega_(k+m)-Omega_inf||_1
        <= 2 epsilon_k + 4 sqrt(epsilon_k(1-epsilon_k)) + b^m
        <= 6 sqrt(eta_(L,k)) + (1-1/N)^m.

For example when k>=2N(L-1), the usual binomial lower
tail bound gives eta_(L,k)<=exp(-k/(8N)) for L>=2.
Thus fast spatial mixing, including normalized Choi
convergence at widths linear in depth for fixed N
and fixed tolerance, is compatible with the failure
of spatial entropy growth in this example.

### 5.3 The closed physical circuit has rank at most two

An external all-zero temporal incoming history gives
a constant output history at the first physical site.
Inducting over spatial sites, every site receives a
constant temporal history. Thus every closed lower
register of width t>=1 has G_t=G_*: its two output
histories have equal probabilities, and their partial
permutation operators have disjoint input columns.

Let R_0,R_1 be the two upper-register controlled
permutations for the two constant input histories.
Their normalized Hilbert-Schmidt overlap h_u on u sites
is the fraction of shared output columns. If N divides
L, each U_c^L is identity. Then both upper permutations,
and the entire closed circuit, are identity.

Otherwise compare the upper trajectories on the same
physical input. For opposite incoming constant bits,
local output physical states agree iff h(j)=h(j+L),
which occurs on N-2 of the N clocks. On those clocks
both labels equal one, so the two outgoing carry
bits still differ and the same test applies at the
next site. Independent uniform physical input clocks
therefore give

    h_u=1                             if N divides L;
    h_u=((N-2)/N)^u                   otherwise.

The closed operator is the sum of two lower orthogonal
partial permutations times the two upper unitaries.
Its squared Schmidt weights are exactly (1+h_u)/2
and (1-h_u)/2. The finite and stationary rank is at
most two, while stationary purity is one or one-half.

The stationary record density G_* is balanced at
each temporal position, block diagonal in the first
and final record bits, and has flat Walsh diagonal.
The normalized upper-history Gram H_*/2^L has flat
computational diagonal and consistent interval
marginals by the unitary controlled-history trace
identity (trace out an endpoint history bit to
cancel the common endpoint unitary). The stationary
lower Gram has consistent interval marginals as
well. The two final conditional branch weights are
both one-half. These additional properties do not
restore a generic entropy-transfer theorem.

At N=2 this example has physical dimension four, matching
the local physical dimension of the arithmetic chain, and
already exhibits the qualitative separation. At N=8 its
physical dimension is sixteen, and its local entropy
rate exceeds the preceding arithmetic certificate.
Larger fixed N make the entropy rate arbitrarily close
to one bit per layer. The stationary weighted moment
g_L equals D/2, since G_*^2=G_*/2, while h_L>=1 by
Cauchy-Schwarz with trace-one weight G_*. Thus the
counterexample violates the sufficient weighted
moment condition by an exponential margin.

The construction uses a different reversible gate;
in particular its ordinary dynamics are periodic,
and it does not satisfy the arithmetic-specific
Hadamard and carry formulas. The actual arithmetic
point-algebra and purity questions remain open.

## 6. Verification and next mathematics

Node.js 18+ standard library:

    node carry_spatial_bridge_checks.js > regenerated_spatial_bridge.json
    cmp carry_spatial_bridge_receipt.json regenerated_spatial_bridge.json

The exact checker constructs 30,600 local temporal paths,
15,300 phase-conditioned probability entries, 1,976
nonconstant-word merge checks and 3,632 constant-pair
transfer cases. It compares 42 closed spatial
permutation fixtures (48,256 basis columns) against the
two-branch factorization, with 3,872 independent
upper-permutation columns. It uses the previously published
depth-one and depth-two stationary matrices rather than
solving for them, verifies the normalization and weighted
moments, and checks an independent noncommuting
stationary fixture. The first development attempt
caught a missing factor four in the normalization
of the extra unnormalized rightmost Walsh matrix;
the final checker uses the correct denominator
4D^2 for the integer transfer products.

The new structural target is the arithmetic-specific
bound on g_L h_L (or the more general spectral masses
in (1)). In particular, proving its exponent below
0.42485015 for homogeneous addition would establish
both exponential approximate spatial rank and purity
decay from the already verified local entropy theorem.
The reversible counterexample explains why the
previous spatial mixing argument cannot, by itself,
supply this bound. No deep rank calculation,
stationary Gram solve, QPU/GPU, or compiler benchmark
was repeated. New analytic proofs await independent
review and Lean formalization.
