# The exact three-time carry law and an entropy-rate ceiling

Companion to [Carry reflection spectral decimation](https://github.com/patrickdugan/hybrid-notebook/blob/d442a99c5d13fb4ba43f521ab60f58c4490b0a83/paper/coherent_width/CARRY_REFLECTION_DECIMATION.md).
Baseline: d442a99c5d13fb4ba43f521ab60f58c4490b0a83.
All earlier local, spatial, and primitive-kernel results are retained.

## 1. Main theorem

For the actual lower-record process of the binary modular adder with
all-wire Hadamards, consider three consecutive arithmetic signs
s1,s2,s3 in {+1,-1}. Use normalized physical trace tau. Pull the three
output carry reflections to a common temporal frame and denote them
R0,R1,R2. In the infinite lower-width limit,

    tau(R0 R2)       = -4/15 if s1=s3,  1/3 otherwise,
    tau(R0 R1 R2 R1) = -1/15 if s1=s3,  0 otherwise,
    tau(R0 R1 R2)    = 0.

The previous adjacent-reflection free-pair theorem is therefore
compatible with substantial, exactly computable next-nearest
correlations. The three reflections are not a free family.

The normalized stationary three-record density G_3 has the following
exact eigenvalue multisets, independent of the middle arithmetic sign:

| Endpoint signs | Eigenvalues and multiplicities | Collision purity |
|---|---|---|
| Equal | 11/120, 19/120, 7/60, 2/15 (each twice) | 467/3600 |
| Opposite | 1/6, 1/12 (each twice), 1/8 (four times) | 19/144 |

Both adjacent two-record marginals are I/4. Nevertheless, the
three-record conditional mutual information is strictly positive.
This gives a direct obstruction to a first-order quantum Markov model
of the actual stationary lower-history process.

Let H_2 denote binary Shannon entropy in bits, and define

    Delta_equal = 1-[H_2(19/30)+H_2(8/15)]/2,
    Delta_opposite = [1-H_2(2/3)]/2.

Their approximate values are 0.0275650622 and 0.0408520830.
For arbitrary arithmetic signs at every L>=2,

    S(G_L) <= L - sum_(j=3..L) Delta(s_(j-2),s_j)
           <= L - Delta_equal (L-2).

Thus the von Neumann entropy per lower-history bit has upper
asymptotic rate approximately 0.972434938, strictly below one.
A completely rational conservative ceiling is 1-17/630.
These are entropy upper bounds; the previous logarithmic lower
bounds remain in force.

There is also an exact classical consequence. If d_j are the measured
computational carry record bits, then

    E[(-1)^(d_j+d_(j+2))] = -s_j s_(j+2)/6.

For every L>=3 the stationary G_L assigns at least 1/11 of its
weight to an explicitly specified diagonal subspace of dimension
at most 2^L exp(-(L-2)/288). This uses all L-2 lag-two edges,
rather than assuming independent three-record blocks in the actual
history state.

These results concern the true one-sided lower-history density.
They do not yet bound the joint spatial Schmidt density or resolve
the arithmetic-specific weighted J_L growth condition.

## 2. Reduction to three finite transfer problems

Use n paired sites of radix R=2^n and physical dimension q=4^n.
Let F_o(x,y)=(-1)^[y<x] and F_i(x,y)=(-1)^[x+y>=R].
The associated diagonal matrices are the output and input reflections
of addition; subtraction reverses their roles. Let H be the normalized
Walsh on all paired sites and V_s=A_s H the signed arithmetic step.

Use the common frame immediately following the first step. For the
three successive output reflections,

    R0 = R_out,s1,
    R1 = H R_in,s2 H,
    R2 = H A_s2^* H R_in,s3 H A_s2 H.

This follows from pulling the second and third reflections through
their preceding unitary factors. In particular
A_s^* R_out,s A_s = R_in,s, and H^2=I.

Set a to the comparison type of R_out,s1 and b to the comparison
type of R_in,s3. Write D=R_in,s2,
X=H R_a H and Z=A_s2^* H R_b H A_s2. Conjugating by H shows that
the three required trace expressions are

    C_0 = tau(X Z),
    C_1 = tau(X D Z),
    C_2 = tau(X D Z D).

They are respectively tau(R0 R2), tau(R0 R1 R2), and
tau(R0 R1 R2 R1). The matrices are real. A single insertion on
the other side of Z gives the same trace by transposition and
cyclic invariance.

For a comparison function F, write its normalized Walsh coefficient

    hat F(w) = q^(-1) sum_x F(x) (-1)^(x dot w).

Here x denotes the complete paired computational word. The matrix
H diag(F) H has entry hat F(u xor v). Hence C_e equals

    q^(-1) sum_(u,v)
      hat F_a(u xor v) hat F_b(A_s2 u xor A_s2 v)
      times D(u) [if e>=1] times D(v) [if e=2].

The factor D(u) for e=1 can be interchanged with D(v). All the
integer variables in this formula can be processed in increasing
bit significance.

### 2.1 Two-state Fourier coefficient recursion

At one paired site use basis 00,10,01,11 (index x+2y).
On the most significant site the comparison functions satisfy

    F_o = [(1+Z_x Z_y)/2] F_o,lower + (Z_x-Z_y)/2,
    F_i = [(1-Z_x Z_y)/2] F_i,lower + (Z_x+Z_y)/2,

where Z_x,Z_y are the corresponding binary sign functions.
The zero-site function is one. Expanding recursively gives a sum
over the deciding site and an all-passing term.

For a two-bit Walsh index d, define the integer matrix

    T_a(d) =
      [[2 1[d=0], 1[d=1]+epsilon_a 1[d=2]],
       [0,         1[d=0]-epsilon_a 1[d=3]]],

where epsilon_o=-1, epsilon_i=+1. State 0 is below the chosen
deciding site; state 1 is above it or belongs to the all-passing
term. With row u=(1,1), column v=(0,1)^T,

    hat F_a(w) = 2^(-n) u T_a(w_0)...T_a(w_(n-1)) v.

The scale two per site includes both the Fourier normalization
and the expansion coefficients. This identity also follows by
induction from the displayed comparison recursion. In particular,
it is valid for all n and both comparison types.

### 2.2 Integer spatial transfer

The transfer state consists of the two incoming arithmetic bits
for the independent inputs u,v, the two Fourier automaton states,
and e extra bits that track the inserted comparisons D. The
dimension is 16*2^e, at most 64.

At each site sum over independent bits x,y,X,Y of the two inputs.
Given arithmetic bits c,c', form

    z=y+s2(x+c),    Z=Y+s2(X+c'),
    next c=floor(z/2) mod 2, next c'=floor(Z/2) mod 2,
    d=(x xor X)+2(y xor Y),
    f=(x xor X)+2((z mod 2) xor (Z mod 2)).

Use the product of the two Fourier transitions T_a(d),T_b(f)
as the integer weight. An inserted input comparison sign bit
starts at zero and is overwritten whenever a more significant
deciding pair is encountered: for type out overwrite at x!=y
with 1[x>y]; for type in overwrite at x=y with x. At the final
boundary multiply by (-1) to the sum of those comparison bits.

The initial vector fixes both arithmetic bits and the inserted
comparison bits to zero, while each Fourier flag may be 0 or 1.
The terminal vector requires both Fourier flags to be 1,
sums over the outgoing arithmetic bits, and supplies the inserted
sign. Thus for an explicitly constructed integer M_e and boundary
vectors u_e,v_e,

    C_e(n) = 16^(-n) u_e^T M_e^n v_e.

The denominator follows from the two factors 2^-n in the Fourier
coefficients and q^-1 in the physical trace. It is not a numerical
fit. All local sums are finite integer sums over sixteen input
pairs and the possible next Fourier flags.

## 3. Exact scalar generating functions

For F(z)=sum_(n>=0) C_e(n) z^n, the following table gives
F=P/Q. Polynomial coefficients are listed in ascending order.
The same rows hold for either middle arithmetic sign.

| a,b | e | P | Q |
|---|---:|---|---|
| out,out | 0 | (-8,6,1) | (-8,14,-7,1) |
| in,in | 0 | (-8,14,-7) | (-8,14,-7,1) |
| mixed | 0 | (16,-16,-4) | (16,-16,-1,1) |
| out,out | 1 | (-64,24,2) | (-64,56,-14,1) |
| in,in | 1 | (-64,56,-14) | (-64,56,-14,1) |
| mixed | 1 | (16,-10) | (16,-10,1) |
| equal | 2 | (-4) | (-4,1) |
| mixed | 2 | (16,-12,-5) | (16,-16,-1,1) |

Mixed means either ordering of in and out. These expressions
were obtained by symbolic rational elimination on the small
transfer matrices, and the exact independent certificate verifies
them without a symbolic algebra dependency.

Specifically put a_n=u_e^T M_e^n v_e, d=degree Q, N=dim M_e.
For n=0,...,d+N-1, the checker verifies

    sum_(j=0..min(n,d)) Q_j 16^j a_(n-j)
        = 16^n P_n.

As degree P<d, the homogeneous recurrence residual for n>=d
is a matrix coefficient of M_e^(n-d), with a fixed polynomial
in M_e applied to v_e. By Cayley-Hamilton, N successive zero
values imply that every later coefficient is zero. This proves
each scalar generating function at all widths, rather than
inferring a recurrence from several sample widths.

For the equal-type e=0 case Q=(z-1)(z-2)(z-4).
For the mixed e=0,2 case Q=(z-1)(z-4)(z+4).
The remaining denominator roots have modulus at least two.
All listed roots are simple. The coefficient limit is zero
when 1 is absent, and otherwise is -P(1)/Q'(1). The other
terms decay at least as fast as 2^-n. Thus

| Types | C_0(infinity) | C_1(infinity) | C_2(infinity) |
|---|---:|---:|---:|
| Equal | 1/3 | 0 | 0 |
| Mixed | -4/15 | 0 | -1/15 |

Since a is the first output type and b is the last input type,
equal endpoint arithmetic signs give mixed types. This proves
the claimed three-reflection identities, including arbitrary
sign choices.

For example the homogeneous next-nearest correlation has the
explicit finite-width formula

    C_0(n) = -4/15 + (7/6)4^(-n) + (1/10)(-1/4)^n,

and its conjugated counterpart is

    C_2(n) = -1/15 + (7/6)4^(-n) - (1/10)(-1/4)^n.

These follow by partial fraction expansion of the mixed-type
rows. The formulas are valid at n=0 as well.

## 4. The complete three-time stationary lower-history density

Apply the temporal Walsh transform to the coherent record index.
The normalized history Gram in that basis is the Gram of eight
equally weighted signed-unitary histories. Indeed the two Kraus
operators P_d V transform to (V,R_out V)/sqrt(2) at each
time. Pull their reflections to the common frame of Section 2.
For e,f in {0,1}^3, after cyclically moving common endpoint
factors and cancelling equal reflections, the resulting trace
has the form

    (G_3^W)_(e,f) =
      (1/8) tau(R0^(e0 xor f0) R1^e1 R2^(e2 xor f2) R1^f1).

All these identities hold at finite width before taking limits.

If either outer bit agrees, the trace reduces to a trace of the
identity, a single reflection, or a pair of adjacent reflections.
The latter two types have zero trace in the stationary limit by
the preceding two-reflection theorem. If both outer bits differ,
the trace equals C_0 for e1=f1=0, C_2 for e1=f1=1, and C_1
when e1!=f1. Real traces make the two possible orders of C_1
identical.

Thus in the stationary limit G_3^W has diagonal 1/8. Its only
possible nonzero off-diagonal entries connect histories that
differ in both outer bits and agree on the middle bit. Their
values are c/8 or d/8 according to the middle bit, with
c=C_0(infinity) and d=C_2(infinity).
Each of the two middle-bit sectors splits into two identical
2-by-2 blocks. The eigenvalues are (1+c)/8,(1-c)/8 and
(1+d)/8,(1-d)/8, each twice. The trace of the square is

    tr(G_3^2) = 1/8 + (c^2+d^2)/16.

This proves the table in Section 1. Both adjacent marginal
matrices are I/4, either by partial trace or by the two-time
reflection law. Stationary contiguous marginal consistency of
G_L was established in CARRY_TEMPORAL.md by unitality of the
earlier nonselective instruments and cancellation of later
summed records. Thus these three-time laws apply at every
contiguous triple of a longer sign sequence.

The conditional mutual information in bits is

    I(record 1 : record 3 | record 2)
      = S(G_12)+S(G_23)-S(G_2)-S(G_123)
      = 3-S(G_123)
      = Delta(s1,s3),

where the subscripts in this equation denote the stated
subsystems, not arithmetic depths. The exact positive deficits
are those of Section 1. In particular, adjacent maximally
mixed records do not give a first-order quantum Markov chain.

## 5. Arbitrary-depth consequences

### 5.1 Entropy-rate ceiling

For t in [0,1] write f(t)=1-H_2((1+t)/2). It is increasing,
convex and f(0)=0. Convexity implies f(a)+f(b)<=f(a+b)
for a,b>=0 with a+b<=1 (apply convexity to each summand
between zero and a+b). Thus

    Delta_equal=[f(4/15)+f(1/15)]/2
       <= f(1/3)/2=Delta_opposite.

Also f''(t)=1/[ln(2)(1-t^2)]>=1/ln(2), so integrating
twice using f(0)=f'(0)=0 gives f(t)>=t^2/(2 ln(2)).
In particular

    Delta_equal >= 17/(900 ln(2)) > 17/630.

The rational last inequality follows from ln(2)<7/10,
since the first four terms of the exponential series at
7/10 already sum to more than two.

Strong subadditivity of von Neumann entropy gives

    S(record j | records 1,...,j-1)
        <= S(record j | records j-2,j-1)
        = S(G_(j-2,j-1,j))-S(G_(j-2,j-1))
        = 1-Delta(s_(j-2),s_j).

The first two records have entropy two. Summing the chain
rule proves the asserted uniform ceiling for L>=2.
Monotonicity of Renyi entropies also gives the collision
purity lower bound

    tr(G_L^2) >= 2^(-L+sum_(j=3..L) Delta(s_(j-2),s_j)).

This is a lower bound on one-sided purity, not a new upper
bound on it. In particular a hypothetical entropy rate
exactly one for the stationary lower history is excluded.
The previously proved lower bound of order log L/2 on
collision entropy and the new linear upper bound leave
the actual entropy rate open. No independence across
overlapping triples is assumed.

### 5.2 Exact measured record law

Undo the temporal Walsh change of basis to obtain the
computational measurement distribution. Its three-bit
diagonal is exactly

    Pr[d0,d1,d2] =
       (1/8)[1 - (s1 s3/6) (-1)^(d0+d2)].

To verify, the diagonal of W G_3^W W^* is obtained by
summing the four ordered off-diagonal entries in each
middle-bit sector with the sign of the flipped outer
bits. Their combined coefficient is (c+d)/2, equal to
-s1 s3/6 in both cases. Hence the probabilities are
5/48 or 7/48 as asserted.

All adjacent measured pairs are independent fair bits,
and the middle bit is independent of the pair of outer
bits within each triple. The lag-two parity has the
exact signed mean

    E[(-1)^(d_j+d_(j+2))] = -s_j s_(j+2)/6.

The classical three-bit conditional entropy given the
preceding two bits is H_2(7/12), strictly below one.
The Shannon chain rule and monotonicity under conditioning
therefore give an additional upper bound

    H(d_1,...,d_L) <= 2+(L-2)H_2(7/12)

for the computational measured record distribution,
again at arbitrary depth and for arbitrary sign words.
The quantum entropy bound of Section 5.1 is sharper for
the density itself.

### 5.3 A positive-mass exponentially small subspace

Define, for the actual measured record bits, the signed
edge scores

    Y_j = -s_j s_(j+2) (-1)^(d_j+d_(j+2)), j=1,...,L-2.

Each is in {-1,1} and has stationary expectation 1/6.
Under the uniform distribution on all L-bit record words,
the L-2 scores are independent uniform signs. The reason
is elementary: choose the first two record bits freely,
then the given scores and arithmetic signs determine every
later bit by the edge recursion. Every score word has
exactly four preimages, for every sign pattern.

Let Q_alpha be the diagonal projector in the computational
record basis onto words with average score at least alpha,
for 0<alpha<1/6. The actual state has average score 1/6
in expectation, and that score is bounded above by one.
Therefore

    tr(G_L Q_alpha) >= (1/6-alpha)/(1-alpha).

This requires no independence of scores in the actual
history process. For the uniform word distribution,
the independent-sign Chernoff bound yields

    rank Q_alpha / 2^L <= exp[-(L-2) alpha^2/2].

One elementary derivation uses cosh(t)<=exp(t^2/2) for
real t, followed by exponential Markov with t=alpha.
The cosh inequality follows by comparing its series
coefficients to those of exp(t^2/2).

Taking alpha=1/12 gives the advertised lower mass 1/11
and the rank bound 2^L exp(-(L-2)/288).
This is an actual concentration statement for the lower
history in an explicitly selected exponentially small
fraction of its ambient space. In terms of rank needed
to capture a fixed fraction of the state's probability,
it gives an upper bound for retaining 1/11 of its mass.
It does not prove a comparable compression at small
discarded probability, nor control the overlap of
this subspace with the upper-history Gram H_L.

## 6. Verification and remaining problem

Node.js >=18, standard library:

    node carry_three_time_checks.js > regenerated_three_time.json
    cmp carry_three_time_receipt.json regenerated_three_time.json

The exact checker reconstructs the 24 integer transfers
(all comparison types, signs and insertions) and checks
956 integer generating-function coefficients, including
enough consecutive zero residuals for the Cayley-Hamilton
argument. Independently it multiplies 192 signed-unitary
history matrices and compares 1,536 Gram entries across
all 24 finite-width/three-sign fixtures at n=1,2,3.
It verifies the stationary triple eigenvalues, purity,
256 adjacent reduction entries and all 64 computational
probabilities, with no stationary fixed-point solve.
The signed-edge reconstruction is checked on 87,360
record/sign pairs over 504 sign words of lengths 3,...,8.
The bijection and entropy arguments above prove their
general versions.

The initial discovery used small floating trace probes and
symbolic rational transfer elimination. Every certificate
used in the paper is then checked by the independent integer
implementation. Committed code and receipt were fetched again
and replayed byte-identically. No GPU/QPU, compiler benchmark,
deep stationary Gram solve, or repeated dense temporal rank
sweep was used.

The earlier reflection theorem supplies a free pair, while
the present calculation demonstrates why extending it by
assuming a free family at longer times is invalid. The
arithmetic-specific joint weighted estimate for
J_L=2^L tr(G_L^2 H_L^2) remains open. A useful continuation
is to study whether the explicit signed-parity subspaces of
the lower history have controlled H_L weight, or to obtain
longer-block joint trace certificates without assuming
independent temporal increments. External mathematical
review and Lean formalization of the new proofs remain open.
