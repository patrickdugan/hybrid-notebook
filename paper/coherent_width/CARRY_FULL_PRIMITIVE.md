# The full carry-kernel ideal is not finitely generated

Companion to [the product-null primitive-growth theorem](https://github.com/patrickdugan/hybrid-notebook/blob/bcbb719c6066bcde707cd58a41952808cb0dd419/paper/coherent_width/CARRY_PRIMITIVE.md).
Baseline: 2a01849460ee67230ced63a7361d566328495f43.

The present result resolves the full-kernel finite-generation
question posed in that note. We use the fixed all-addition chain
with all-wire Hadamard interleavers throughout.

## 1. Theorem

Let E=C^2 and let K_L be the common right kernel of the sixteen
local carry matrices at temporal depth L. Let K=direct_sum_L K_L
be its homogeneous two-sided ideal in T(E), with K_0=0.
Define

    Q_L(K) = K_L / (E tensor K_(L-1) + K_(L-1) tensor E).

For every integer j>=0,

    dim Q_(10+8j)(K) >= 1.

In particular K is not finitely generated as a two-sided ideal.
This includes generators that are arbitrary linear combinations
of carry words, with arbitrary complex coefficients, and does not
assume that K equals the four-letter product-null span P.

The proof explicitly gives a product relation r_j and a product
covector lambda_j at each of these degrees. The covector
annihilates *all* relations inherited from earlier degrees,
including every non-product relation. Its pairing with r_j
is (-1)^j. All necessary checks involve physical subspaces of
dimension at most four and linear systems of width at most eight.

This strengthens the earlier infinite-generation theorem for P.
The exponential lower bound proved there for primitive dimensions
of P is not asserted for K; the argument here establishes a
positive lower bound along an infinite arithmetic progression.

## 2. Local matrices and the exact carry contraction

Use the physical basis index x+2y with x,y in {0,1}. Let
A_(d,c) be the partial permutation

    A_(d,c)|x,y> =
      1[floor((x+y+c)/2)=d] |x,(x+y+c) mod 2>.

Let W=2(H tensor H) be the integral Walsh matrix. Put
B_(c,d)=A_(d,c) W. For a carry tensor v with coefficients v_d,
define the physical matrix indexed by each incoming history c by

    F_L(v)[c] =
      sum_d v_d B_(c_L,d_L)...B_(c_1,d_1).

This has an extra rightmost W compared with the earlier carry
contraction convention. W is invertible, so the kernel is
unchanged. In particular K_L=ker F_L. The image condition is
vanishing as a four-by-four matrix for every incoming history.
Tensoring a kernel vector on either side inserts a zero
contracted matrix in the physical product, proving the ideal
property for arbitrary linear combinations.

Use the four-letter alphabet with vectors

    v_0=(1,0), v_1=(0,1), v_2=(1,1), v_3=(1,-1).

A word w denotes their ordered tensor product v(w). For a mask
letter a define the covector ell_a by

    ell_0=(0,1), ell_1=(1,0),
    ell_2=(1,-1), ell_3=(1,1).

The tensor covector ell(m) of a mask word m is the product of
its letter covectors in temporal order. We use the algebraic
bilinear pairing (no complex conjugation). All certificates
have rational coefficients.

## 3. Bidirectional row-lift lemma

The key new step is to certify membership in the full row space
K_L^perp, rather than testing annihilation only on product nulls.

Write U=C^4. For a subspace S of ket vectors and a mask letter a,
define the forward lift

    L_a(S) = {t in U: there exist x_0,x_1 in S with
        B_(0,d) x_0 + B_(1,d) x_1 = ell_a(d) t
        for both d=0,1}.

Start from U and apply these maps in the order of the mask letters.
If the final subspace is nonzero, then ell(m) belongs to K_L^perp.

Indeed, by induction every ket t in the current lifted subspace
admits an expression

    sum_c B_(c_n,d_n)...B_(c_1,d_1) x_c
         = ell(m)(d) t

for every outgoing word d of length n, with initial kets x_c that
may depend on the incoming history c. At length zero this is
immediate. If t is obtained from x_0,x_1 by the next local lift,
substitute their inductively constructed expressions into the
displayed two equations. Concatenating each choice of the last
incoming bit with the earlier incoming word gives the next
expression. No factorization of the original carry vector is
assumed. A final linear functional taking t to one extracts
ell(m) as a linear combination of actual entries of the full
carry contraction map. Hence ell(m) annihilates every vector
in K_L.

For the backward lift on bra subspaces use

    R_a(S) = {t in U*: there exist x_0,x_1 in S with
        x_0 B_(0,d) + x_1 B_(1,d) = ell_a(d) t
        for both d=0,1}.

Start from U* and read the mask from its last letter to its first.
The analogous induction, extending the history at the other end,
again shows that a nonzero final subspace certifies ell(m) in
K_L^perp. These are sufficient row-membership certificates;
we do not need their completeness for arbitrary row vectors.

**Computing either lift exactly.** Store the basis vectors of S
as rows. For each c and each basis vector s form the concatenated
eight-coordinate row (B_(c,0)s, B_(c,1)s) in the forward case,
or (s B_(c,0), s B_(c,1)) in the backward case. In the former
case regard the two output kets as rows for this calculation.
Let M be the span of these rows. Then t is in the lift precisely
when (ell_a(0)t,ell_a(1)t) is in M. Compute a rational basis N
of the annihilator of M. Substitution into its equations yields
at most eight homogeneous linear constraints in four coordinates
of t. Exact nullspace elimination computes the next subspace.

This calculation treats the contraction as a linear map on
the *entire* history space. In particular the certificate remains
valid on entangled carry-coordinate vectors.

## 4. Constant-size pumping certificate

Let the following subspaces be given by the displayed bases, in
the physical basis order x+2y. In forward lifts the rows
represent kets; in backward lifts they represent bras.

    S = span{(1,0,0,-1),(0,1,0,1)}
    X = span{(1,1,0,0)}
    Y = span{(0,1,0,1)}
    Z = span{(0,1,0,0),(0,0,0,1)}.

For ordinary product-vector propagation define

    D_a(S') = sum_(c=0,1)
              [v_a(0) B_(c,0)+v_a(1) B_(c,1)] S'.

Its successive application to U gives the span of all
physical images, with incoming bits ranging independently.
A zero terminal subspace certifies v(w) in K_L.

In each row of the table, apply the indicated single-letter map
successively in the written order. Thus these are execution-order
words, not an algebraic left-to-right product of matrices.

| Map | Start | Word | End |
|---|---|---|---|
| forward L | U | 1100 | S |
| forward L | S | 1100 | S |
| forward L | S | 0 | X |
| backward R | U* | 0011 | S |
| backward R | S | 0011 | S |
| backward R | S | 00111 | Y |
| product D | U | 02021 | Z |
| product D | Z | 33120331 | Z |
| product D | Z | 33121 | 0 |

All equalities follow from the four explicit local B matrices
and the subspace recurrences above. The checker independently
computes each using exact rational row reduction, verifies
the specified bases, and records the intermediate dimensions.
This is a finite certificate for all repetitions of the loops.

For j>=0 choose

    m_j = 11100 (11001100)^j 11000,
    w_j = 02021 (33120331)^j 33121,
    lambda_j = ell(m_j), r_j = v(w_j).

Both words have length L=10+8j.

The product recurrence in the last three table rows proves
r_j in K_L. The mask with the first letter deleted is

    (m_j)_(2..L) = (1100)^(2j+2) 0.

Its forward lift starts at U, reaches S on the first block,
remains there for all subsequent blocks, and ends at X,
which is nonzero. By the row-lift lemma the corresponding
covector belongs to K_(L-1)^perp.

The mask with its last letter deleted, read in reverse order,
is

    reverse((m_j)_(1..L-1)) = (0011)^(2j+1) 00111.

Its backward lift reaches S, remains there, and ends at Y.
Again the endpoint-deleted covector belongs to K_(L-1)^perp.

Finally the local letter pairings multiply, and direct
evaluation gives

    ell(11100)(v(02021)) = 1,
    ell(11001100)(v(33120331)) = -1,
    ell(11000)(v(33121)) = 1.

Consequently lambda_j(r_j)=(-1)^j, nonzero for every j.

## 5. Non-finite generation of the full ideal

By the two deleted-mask certificates,

    lambda_j(E tensor K_(L-1)) = 0,
    lambda_j(K_(L-1) tensor E) = 0.

Thus lambda_j induces a well-defined functional on Q_L(K)
and evaluates nontrivially on the class of r_j. This proves
dim Q_(10+8j)(K)>=1 for all j.

For a homogeneous two-sided ideal in T(E), the degree-L
part generated by all strictly lower degrees is exactly
E tensor K_(L-1) + K_(L-1) tensor E. To see this, every
embedded earlier relation is multiplied by a nonempty word
on at least one side; removing the outermost letter leaves
an element of K_(L-1) by the ideal property. The opposite
inclusion is immediate.

Any finite generating set of K, even if its members are not
homogeneous, has a finite maximum degree. Since K is
homogeneous, each homogeneous component of each generator
belongs to K. Those components would form a finite
homogeneous generating set for the same ideal. Its primitive
quotients must vanish above that maximum degree, contradicting
the pumping certificate.

Therefore the **full** ideal has no finite two-sided
presentation by linear relations. In any complete homogeneous
presentation there must be at least one generator in each
degree 10,18,26,34,... . This obstruction applies to
arbitrary complex linear relations, not just the eleven
previously proposed product generators.

## 6. Scope and remaining questions

The proof resolves finite generation of K for this fixed
carry tensor. It leaves open its exact Hilbert series, the
primitive growth rate of K, the equality K=P, and exact
spatial OSR at arbitrary depth. In particular an exponential
lower bound on primitive dimensions for P does not imply the
same bound for K without additional dual witnesses.

Infinite generation here rules out a finite list of exact
homogeneous local linear identities generating every
temporal carry-kernel relation. It does not rule out finite
automata, algorithms with parametric rules, nonlocal
representations, approximate contractions, or polynomial-time
decision simulation under other semantics. P versus BQP
remains unresolved. This is a statement about the algebra
of a specific arithmetic/Hadamard tensor family.

A focused continuation would ask whether several independent
pumping blocks admit bidirectional row lifts and a
nonsingular block-pairing matrix. That could strengthen
dim Q_L(K)>=1 to exponential growth for the full ideal.
No dense rank sweep is required by the present proof.

## 7. Verification and reproduction

Use Python 3.10+ standard library only:

    python carry_full_primitive_checks.py > regenerated_full_primitive.json
    cmp carry_full_primitive_receipt.json regenerated_full_primitive.json

The local exact check passed all nine subspace pumping
identities and the three block pairings. It also directly
checks four representative depths 10,18,26,34 with exact
rational arithmetic; the general result is proved by induction
on the fixed loops, not by extrapolating the examples.
The largest row reduction has eight columns. No QPU, GPU,
compiler benchmark, or prior large-rank/Gram replay was run.

The proof is a working mathematical result, pending
independent review and Lean formalization. The preceding
product-primitive, stationary-spectrum, and concurrent
weighted-moment results are retained unchanged.
