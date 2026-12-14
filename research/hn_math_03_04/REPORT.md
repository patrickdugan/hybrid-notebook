# HN-MATH-03/04: abstract word kernels and tensor certificate composition

Status: HN_MATH_03_04_LEAN_VERIFIED / EXACT_REGRESSION_PASS.
Independent branch from the verified generic RecordAudit checkpoint
d1782a89f35321eef7d90c2398dece24276d964f. No application-specific
arithmetic maps, circuit optimization or cryptographic implementation
is included.

## 1. Joint kernels of all words

Let V be a finite-dimensional vector space over a field and A_i:V->V
an arbitrary indexed family of linear maps. Write K_n for the common
kernel of all products of exactly n maps; K_0=0, since the empty
product is identity. Use the convention that the first letter acts
first. Then

    K_(n+1) = intersection_i A_i^(-1)(K_n).

The equality follows by considering the first letter of every word,
including the vacuous positive-length condition when the index is
empty. The operator Phi(K) on the right is monotone in K. Since
K_0 is bottom, induction gives K_n <= K_(n+1).

If K_n=K_(n+1), applying Phi repeatedly proves permanent equality.
Hence strict growth at n implies strict growth at every earlier
step. Dimension increases by at least one at each strict step.
For d=dim(V), necessarily K_d=K_(d+1), and every K_n is contained
in K_d. This bound is sharp for abstract nilpotent shifts on d
coordinates. The result requires finite ambient dimension, while the
index family need not be finite.

In particular K_1=0 implies every K_n=0. The stable sector K_d is
the largest subspace whose vectors are killed uniformly by all
words of some fixed length. It is invariant under every A_i, and
the induced family on V/K_d has zero joint kernel: if every A_i x
belongs to K_d, the recursion forces x to belong to K_d. The Lean
statement expresses this quotient property directly as the stable
membership equivalence, without constructing quotient maps.

This describes common annihilation. It does not classify the full
linear span of words when the common kernel is trivial. For example,
the family consisting solely of identity on a space of dimension
at least two has no joint kernel at any depth, yet all word spans
are one-dimensional. The two questions are logically separate.

## 2. Tensor certificates

For arrays u and v, let (u tensor v)(i,j)=u(i)v(j). Define the
unnormalized Choi array of a finite family f by J(f)_{ik} =
sum_h f_h(i) conj(f_h(k)). For an independent Cartesian record
family (f_h tensor g_j) the exact identity is

    J(f tensor g) = J(f) tensor J(g),

with the indices paired appropriately. This follows by distributing
the two independent finite sums. If the respective local Choi
arrays equal the outer products of references u and v, the joint
array equals the outer product of u tensor v. Prescribed strict
record amplitudes multiply under the same tensor construction.

A separate exact algebraic statement concerns individual nonzero
simple tensors. Suppose u(a) and v(b) are nonzero. Then

    p tensor q = u tensor v

if and only if there is a nonzero complex scalar c such that
p(i)=c u(i) for all i and c q(j)=v(j) for all j. To prove this,
evaluate at (a,b) to see p(a),q(b) are nonzero. Set c=p(a)/u(a).
Evaluating the tensor equality at (a,j) determines c q(j)=v(j),
and at (i,b) determines p(i)=c u(i) by cancellation. The converse
is multiplication. One nonzero matched coordinate p(a)=u(a)
fixes c=1. Thus even exact equality of simple tensors allows a
reciprocal scalar ambiguity before the local anchor is imposed.

## 3. Correlations invalidate marginal-only certificates

Use the real two-coordinate vectors x_0=(1,1), x_1=(1,-1).
Consider the equal-weight pairings (x_0 tensor x_0,x_1 tensor x_1)
and (x_0 tensor x_1,x_1 tensor x_0). The two ensembles have identical
local marginals, including each branch weight, but their joint
outer-product sums have opposite (00,11) entries, +2 and -2 before
normalization. This proves that marginal-only checks cannot certify
the joint array in the presence of correlations.

The controls are abstract vector-space examples; no physical state
preparation or gate realization is asserted. The independent-history
hypothesis is part of the first composition theorem.

## 4. Exact regression and proof scope

The test suite enumerates all pairs of 2x2 matrices over GF(2),
512 deterministic pairs of 3x3 matrices, abstract shifts in dimensions
1..8 and the empty generator family. It compares the recursive
membership computation against direct enumeration of words and
checks permanence and the dimension bound. Separately it enumerates
small integer simple tensors and compares exact equality against the
reciprocal scalar condition, then checks Cartesian Choi sums.

| Check | Count |
| --- | ---: |
| Abstract generator families | 777 |
| Direct word-kernel comparisons | 29,222 |
| Monotonic membership comparisons | 29,222 |
| Stable membership checks | 5,638 |
| Shift sharpness checks | 44 |
| Simple tensor comparisons | 360,000 |
| Equal simple tensor cases | 1,408 |
| Local anchor cases | 576 |
| Independent two-family combinations | 6,561 |
| Exact joint Choi entries | 104,976 |

All passed in the independent exact regression. Lean targets:
14 in WordKernel and 13 in TensorCertificate. The strict gate
recompiles the 21-declaration pinned RecordAudit dependency. The strict gate passed all new modules and the recompiled dependency.

    node research/hn_math_03_04/exact_regression.mjs > /tmp/kernel-tensor.json
    cmp /tmp/kernel-tensor.json research/hn_math_03_04/receipt.json
    bash research/hn_math_03_04/verify.sh /path/to/pinned/mathlib

Use Mathlib fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42 and Lean 4.28.0.
The axiom allowlist is propext, Classical.choice and Quot.sound.

## 5. Remaining obligations

Strict replay is complete. A future purely
mathematical audit can study tensor products of linear-map families
and conditions for joint certificates under explicitly given record
couplings. No transfer to any particular arithmetic tensor, resource
metric, physical circuit or cryptographic benchmark is established.

## Verified checkpoint

All 27 new declaration targets passed strict Lean compilation and the
axiom audit at 3da37595fde45515d47278e1af336b89c0b00eb3 in
[workflow 49330014730](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49330014730).
The verifier recompiled 21 pinned RecordAudit declarations. The exact
regression receipt also passed. [lean_receipt.json](lean_receipt.json)
records the audited declarations and source blob identities.
