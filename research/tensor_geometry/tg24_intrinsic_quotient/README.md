# TGB-24: Intrinsic quotient decoder for signed Pauli heralds

Parent TGB-23: 12f07f73882ccb99dcf105ce691ac45e7a5e3950. This CPU-only standalone study bypasses the
generator-intersection graph from TGB-22. It optimizes exactly the same
fixed-site signed-Pauli scalar gadget ledger on a supplied binary wire tree,
using signed lifts of intrinsic linear-code quotient states. Earlier compiler
files are unchanged.

## 1. Model and relation to prior work

Let C be the binary label space of an independent commuting signed Pauli
stabilizer group. Its unique signed lift S(c) has S(0)=I and
S(c+d)=S(c)S(d). A signed Hermitian target P is given; the allowed
representatives are P S(c), retaining only Hermitian words supported
entirely at the chosen site. This is the TGB-20/21 reachable-code contract:
each retained representative agrees with P on the code, hence gives the
same success and failure Kraus maps there, also with a reference.
The usual Pauli phase convention i^r X^x Z^z is used.

For a wire set A, let C_A denote the codewords supported in A. Use
Q_A=C/(C_A+C_(complement A)), dimension lambda(A).
The unsigned linear tree-realization construction is classical coding
theory, as in Navin Kashyap, "On Minimal Tree Realizations of Linear Codes"
(https://arxiv.org/abs/0711.1383). Our adaptation retains the signed Pauli
instrument and the physical measurement gadget objective. No priority claim
is made for the classical quotient construction.

## 2. Signed quotient gluing theorem

At a node A select an arbitrary linear section r_A(q) of Q_A. Define
D_A(q) to be the *positive Hermitian Pauli word* whose label restricted
to A is p_A+r_A(q)|A; it acts as identity outside A. The local candidate
is

    W_A(q,a)=D_A(q) S(a),  a in C_A.

Retain a table indexed by q, the signed-word phase h modulo four,
and an OR bit indicating nonempty support. Each entry is the minimum
additive local cost of W_A, with a witness a. The phase h is r-#Y modulo
four in canonical coordinates, and can be odd at an intermediate node.
At a leaf enumerate C_A (dimension at most one by isotropy).

At an internal node A=L disjoint-union R, choose representatives a0
of C_A/(C_L+C_R). For fixed q and a0 set c=r_A(q)+a0. Let q_L,q_R be
the two child quotient states of c. Decompose

    c - r_L(q_L) = b0 + b_out,  b0 in C_L,
    c - r_R(q_R) = d0 + d_out,  d0 in C_R,

where the outside terms lie in their respective complementary subcodes.
The two terms of each decomposition are unique by disjoint support.
The parent W_A(q,a0) and the tensor product
W_L(q_L,b0) W_R(q_R,d0) have the same unsigned Pauli label. Therefore
there exists a unique shift delta modulo four with

    W_A(q,a0) = i^delta W_L(q_L,b0) W_R(q_R,d0).

For arbitrary child witnesses b,d, multiply by the internal stabilizers
S(b+b0) and S(d+d0). These commute and have disjoint support. The result is

    W_A(q,a0+b0+d0+b+d) = i^delta W_L(q_L,b) W_R(q_R,d).

Thus the same shift applies to *all* choices of child witnesses in these
states. Combine additive costs, OR the support bits, and add the phases
and shift modulo four. The label-derived local costs are independent of
phase; retain the cheapest witness for each resulting state. Every
parent a is represented by exactly one a0 plus elements of C_L and C_R,
so the recurrence covers all possibilities. Conversely the reconstructed
parent witness belongs to C_A and realizes the stated phase and cost.
Induction proves exactness. Tie-breaking need not minimize the global
input coefficient mask; it returns an attaining minimum.

At the root Q=0 and D is the positive word with target labels. Restore
the original signed phase of P, reject odd phase, and apply the residual
TGB-22 gadget charges. The root is a signed word P S(c); its cost is
recomputed directly from its physical ledger.

## 3. Complexity

For a supplied tree let w=max_A lambda(A). At the split (L,R,O), with O
outside A, the number of quotient join tuples is 2^t, where

    t = lambda(A)+dim C_A-dim C_L-dim C_R
      = dim C-dim C_L-dim C_R-dim C_O.

The quotient by C_L+C_R+C_O injects into any pair of the three cut
quotient spaces. For example if a codeword maps to zero at both L and R,
its projection to L is the restriction of a word in C_L, and its
projection to R is the restriction of a word in C_R. Subtract these
two words; the remaining word belongs to C_O. Hence
t <= min(lambda(L)+lambda(R), lambda(L)+lambda(A),
lambda(R)+lambda(A)) <= 2w. The argument also applies with O empty
at the root. Each join combines at most 8*8 table entries. A leaf has
at most 2^(lambda+1) candidate lifts. Gaussian elimination for kernel
bases, quotient sections and tagged reductions is polynomial in n,k,
as are witness reconstruction and signed Pauli multiplication.
Therefore the exact decoder on a supplied tree uses

    poly(n,k) * 2^(2w) work,
    poly(n,k) * 2^w DP table entries.

The implementation caches polynomial-size Pauli words for visited masks,
so its total storage can include up to poly(n,k)*2^(2w) cached work
witnesses; the DP table bound is not a total RAM bound. It explicitly caps
w at 10 and the maximum join/leaf tuple exponent at 14 by default, and
returns QUOTIENT_WIDTH_CAP before enumeration. It does not find an
optimal decomposition tree, or establish universal runtime lower bounds.
Coordinate transformations change sections and witness masks but not
lambda, the set of signed representatives, or the minimum cost.

## 4. Physical objective

Same scalar prices as TGB-22 on work, live qubit-ticks, latency, transit
and notification distance; the local gadget has zero quantum transit.
For support k'>0 let B=#X+2#Y and neg be the final negative sign.
Work=2B+2k'-1+2neg and duration before notification=2B+6k'+1+2neg.
Price additive local work 2B+2k' and duration 2B+6k'; add the residual
constant and sign, flag-volume, and notification costs only at the root.
Positive identity is free, negative identity has its separate gadget.
Disallowed site support is rejected locally. Input prices are nonnegative
safe integers, with a conservative safe-integer bound on the full ledger.
This solves a fixed-site scalar objective; a full itinerary can scan
boundary/site queries with the same prefix/success/suffix pricing as
TGB-22 if every query fits the caps. That integration was not performed.

## 5. Evidence

All costs are synthetic. Single omitted path or complete-graph generator
fixtures contain positive Z on the omitted wire in the coset. Every
nonzero stabilizer has a nonzero X label, so identity is excluded and
positive single Z attains the minimum nonidentity gadget cost. For the
85-omitted path fixture each disjoint triple centered at an omitted
wire needs at least one nonidentity; positive Z on all omitted wires
attains the lower bound. The original and star-scrambled bases encode
identical signed groups by invertible generator additions.

| Code | Wires | Generator clique width lower (scrambled) | Tree cut width | Join exponent | Join tuples | Peak entries in one node | Exact gadget score |
|---|---:|---:|---:|---:|---:|---:|---:|
| Path |32|30|4|6|690|32|239|
| Path |64|62|4|6|1810|33|463|
| Path |128|126|4|6|4210|33|911|
| Path |256|254|4|6|9170|33|1807|
| Path, 85 omissions |256|170|3|4|2746|16|131503|
| Complete graph |128|126|2|3|1008|9|911|

The original complete graph basis is already a clique. Both the original
and scrambled bases give the same width, join counts, and costs, without
gauge recovery. Tuple counts exclude polynomial preprocessing and the
constant-size phase/support joins; these are not timings or total memory.
The 64-wire path with an even/odd interleaved wire tree has width 63 and
is correctly rejected. Seeded dense random graph controls at 24 and 32
wires are also rejected by the declared caps (widths 23 and 30); these
are instance widths of the chosen tree, not optimal intrinsic widths.

Verification: 510 fixed-site comparisons with full
coset enumeration, 8762 populated table cells with
direct exhaustive local-subcode comparisons, 224
basis-invariance cases and 56 tree-invariance
cases; six explicit controls include anti-Hermitian remote obstruction,
signed identity and a basis-cost tie. The oracle shares signed
multiplication and the physical cost formula; it independently enumerates
the search domain, and is not a statevector instrument verifier. Random
small fixtures are graph codes with local Clifford changes, not uniform
random stabilizer codes. All tests ran in V8 with assertions enabled.
No Lean proof, separate Node CLI execution, GPU/QPU use or hardware
speedup is claimed. AGENTS.md at the applicable pinned paths returned 404.

## Replay

Node.js 18+ standard library: run `node study.cjs --verify`.
The source writes the deterministic receipt to stdout when run without
--verify. The archive contains the source, this report, receipt and manifest.
