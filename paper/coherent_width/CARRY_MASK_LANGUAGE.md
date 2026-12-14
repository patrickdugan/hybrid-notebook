# Primitive relations in every sufficiently large degree

Companion to [Full carry-kernel non-finite generation](https://github.com/patrickdugan/hybrid-notebook/blob/18e6eb877c1b284673c0e512fa324ca510aed313/paper/coherent_width/CARRY_FULL_PRIMITIVE.md).
Baseline: d83b948ccd6192826149cc5ad73980a3be2415fa.

## 1. Result and limitation

For the fixed all-addition, all-Hadamard carry contraction, write
E=C^2 and K_L for the full homogeneous kernel in degree L.
Define Q_L(K)=K_L/(E tensor K_(L-1)+K_(L-1) tensor E).

**Theorem (finite exact automaton certificate).**
For every L>=15, dim Q_L(K)>=1.

Thus a complete homogeneous presentation needs a new independent
relation at *every* sufficiently large degree, not just the previously
certified progression 10+8j. The certificate also supplies a uniform
algorithm producing an explicit product relation and a separating
product covector in time polynomial in L, without constructing the
2^L-dimensional carry tensor.

The method gives a precise negative result about its own scope:
among the four-letter product masks, the number of primitive
witness masks certified by the bounded-block split-lift procedure
below never exceeds 1494. Consequently this class of dual witnesses
alone cannot establish exponential primitive growth. It neither
bounds dim Q_L(K) from above nor excludes other dual constructions,
larger blocks, arbitrary product directions or non-product covectors.
No assertion about the Hilbert series or P versus BQP follows.

## 2. Bounded-block row lifts

Use the local B_(c,d)=A_(d,c) W, W=2(H tensor H), of
CARRY_FULL_PRIMITIVE.md. The extra rightmost W is invertible.
For a block b of r mask letters, let ell_b(d) be the tensor product
of its letter covectors, with d in {0,1}^r in temporal order.
Write U_(c,d)=B_(c_r,d_r)...B_(c_1,d_1).

Given a physical ket subspace S, the block forward lift consists
of t for which there are x_c in S satisfying

    sum_c U_(c,d) x_c = ell_b(d) t   for every d.

The block backward lift on bras consists of t with x_c in S and

    sum_c x_c U_(c,d) = ell_b(d) t   for every d.

These subspaces are computed exactly: concatenate the 4-component
outputs for all d, span the rows indexed by incoming c and a
basis of S, compute the annihilator, then substitute ell_b tensor t
in its equations. All arithmetic is rational. For r<=3 the widest
elimination has 32 columns.

For a cap k, start with the entire physical space. In forward
reading order define S_0=C^4 and, for the first n letters,

    S_n = sum_(1<=r<=min(k,n)) lift_(last r letters)(S_(n-r)).

For backward reading reverse the input word and use backward lifts,
restoring the temporal order within each block. Retain the last k
subspaces and k-1 letters as the finite-state description. The
recurrence allows sums of expressions from different block
partitions. By induction every direction in S_n is a valid row
lift of the first n letters of the reading word. This assertion
requires no completeness of the lifts for arbitrary row spaces.

The exact reachable orbit closes with 16, 75 and 332 states for
k=1,2,3 respectively, in each direction. These counts include the
history needed for the recurrence. Closure is checked by computing
every transition over rational numbers from the initial state;
no extrapolation of a finite-depth sweep is used.

## 3. Joining a forward and a backward lift

A mask m can certify row membership even if neither one-ended
lift reaches a nonzero final subspace. Split m into alpha beta.
Suppose the forward lift of alpha supplies a ket x, and the
backward lift of beta supplies a bra y, with y(x) nonzero.
Their defining equations imply that a linear combination of the
entries of the full carry contraction equals

    ell_alpha(d_left) ell_beta(d_right) y(x).

Indeed choose the incoming-history dependent ket and bra
coefficients furnished by the two lifts and sum independently
over their incoming words. Contract the two resulting equations
at their shared physical boundary. Dividing by the nonzero scalar
proves ell_m in K_len(m)^perp. The empty prefix or suffix is allowed.
This is a certificate for the entire linear kernel, not merely
the null product words.

To recognize existence of such a split, let F and R denote the
forward and backward state automata. Store f(w), the forward state,
and D(w), a set of backward states. For a backward state s,
membership in D(w) means that some split of w has a nonzero
pairing between its forward prefix lift and its suffix lift,
where backward processing of that suffix starts at s. (Starting
at s=0 is the physical initial condition.) A state's current
subspace, not its history, is used in the pairing. Initially D
is the set of states with nonzero current subspace. When appending
a letter a,

    f(wa) = F_a(f(w)),
    D(wa) = R_a^(-1)(D(w)) union O(f(wa)),

where O(f) consists of the backward states with nonzero bilinear
pairing against the forward subspace in f. The preimage accounts
for all splits before the appended letter; the union accounts
for the split at the new endpoint. This proves the recursion by
induction. The split test accepts precisely when 0 belongs to D.
For comparison, the one-ended test uses no O union and accepts
when either the final forward subspace is nonzero or 0 lies in
the reverse-acceptance set. All these tests are sufficient row
membership certificates.

## 4. Primitive mask language

As before use letters 0,1,2,3 for e_0,e_1,e_0+e_1,e_0-e_1;
the covector of letter a annihilates precisely that letter's
product direction. The physical product-null automaton has 30
states, zero being the absorbing state. For each mask letter a,
propagate the set of physical states by every letter except a.
This checks existence of a compatible product null, including
the existential choice of each product direction.

A full mask m is a certified primitive witness if both
endpoint-deleted masks pass the row test, and the excluded-letter
physical automaton admits a null product lift. Its product
covector annihilates E tensor K_(L-1)+K_(L-1) tensor E, while
its pairing against the compatible product null is nonzero.
It therefore gives a nonzero functional on Q_L(K).

A single deterministic prefix automaton implements these conditions:
store the lift-test state for the whole prefix, that for the
prefix without its first letter, and the subset of compatible
physical states. When the new excluded subset first contains
zero, accept on that edge exactly when the previous whole
prefix and the new first-deleted prefix pass the row test.
No longer word extending such a null-compatible prefix could
pass the deleted-last test: extend the null product lift by
arbitrary letters different from the subsequent mask letters,
using the ideal property, to contradict row membership. Thus
the accepting and rejecting edges are terminal. This pruning
also applies when a compatible null appears but the edge fails
one of the lift tests. In the one-ended comparisons a state
with both lift machines permanently dead can also be pruned;
all stored forward subspaces zero and an empty reverse preimage
guarantee permanence. Split tests do not use that extra pruning.

Exact breadth-first closure and trimming to states that can
reach acceptance give the following certificate sizes.

| Block cap | Split allowed | Reachable prefix states | Co-accessible states, including accept | Maximum accepted masks at any degree |
|---:|:---:|---:|---:|---:|
| 1 | no | 640 | 54 | 12 |
| 2 | no | 2016 | 73 | 17 |
| 3 | no | 6260 | 83 | 44 |
| 1 | yes | 7671 | 131 | 228 |
| 2 | yes | 9466 | 310 | 553 |
| 3 | yes | 14444 | 634 | 1494 |

These counts are for this defined certificate language. Distinct
accepted masks need not induce independent functionals. Acceptance
is sufficient for a nonzero primitive class and the count is
an upper bound on the dimension of the span of the *individual
accepted mask functionals*.

## 5. All-degree proof by count-vector periodicity

For the trimmed finite graph, let a_L count paths of length L
to each nonterminal state. The next vector is obtained by the
fixed integer transition-count matrix; the accepted count is
the number of outgoing accept edges, weighted by a_L. The
initial vector counts the four first letters, including coincident
states with their multiplicities. The checker proves equality
of the *whole count vectors* at L=19 and L=31 in the first
five variants, and at L=21 and L=33 in the cap-three split
variant. Consequently each subsequent trajectory repeats with
period twelve. This is an integer identity of finite vectors,
rather than empirical periodicity of scalar counts.

For cap three with a split, the positive accepted counts at
L=15,...,21 are respectively

    990,1422,1080,414,225,153,927.

The complete period (L=22,...,33) is

    1494,1134,351,207,261,981,1422,1080,423,261,189,927.

Every entry is positive, establishing dim Q_L(K)>=1 for every
L>=15. The same test supplies positive counts in degrees
10,11,12; a zero count in degrees 13 or 14 says nothing about
the actual primitive dimension. The earlier exact dimension
results remain intact. The maximum 1494 is certified over
the entire transient and one full period, which proves the
negative statement in Section 1.

## 6. Constructive witness generation and verification

Given L, backward dynamic programming on the trimmed graph
recovers an accepting mask path of that length. The 30-state
excluded-letter graph similarly recovers a compatible product
null. Direct forward and backward passes on each deleted mask
supply a split, its ket and bra and their nonzero pairing.
The full mask-product pairing is a product of L nonzero
integer letter pairings. These algorithms use a fixed finite
graph and polynomial work in the requested output length.

For example, at L=15 the mask 000022220110111 and null word
121213303302020 have pairing 4. The two deleted masks have
certified splits 10 and 2, respectively, with nonzero physical
pairings equal to one. The receipt records explicit examples
at 15,21,25 and the certificates for 1024 and 1025 by hash.
These examples are not needed for the all-degree inference.

Use Python 3.10+ standard library only, with the pinned
carry_full_primitive_checks.py dependency in this directory:

    python carry_mask_language_checks.py > regenerated.json
    cmp carry_mask_language_receipt.json regenerated.json
    python carry_mask_language_checks.py --degree 1025

The local exact replay took about six seconds and 128 MiB
maximum resident memory. A second run matched the receipt
byte for byte. It recomputes the physical and lift orbits,
the six trimmed graphs and exact count-vector recurrences,
and directly constructs the five representative witnesses.
No dense temporal rank, stationary Gram, QPU or GPU calculation
is involved. The reproducibility bundle contains the checker,
receipt, note, and dependency with SHA-256 hashes.

The next structural target remains exponential primitive growth
for the full ideal. This computation shows that extending the
previous product masks merely to blocks of size at most three
and allowing a joining split does not by itself prove it.
Independent proof review and Lean verification remain open.
