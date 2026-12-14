# HN-MATH-05C: serial instrument certificate consistency

Status: HN_MATH_05C_LEAN_VERIFIED / EXACT_REGRESSION_PASS.
Parent: a6a6626b74a364ea71928d493a08952e0b221782 (verified abstract
flat-source bound). The results concern generic finite-dimensional
linear maps and necessary information-preservation conditions. No
target circuit, physical implementation, or optimization is included.

## Model

Let E, M, N be complex Hilbert spaces of dimensions D, m, n, with
D>0. The full history uses maps

    A_(z,i): E -> M
    C_(z,y,j): M -> N
    B_(z,y,k): N -> E.

The first communicated classical symbol is z, from Z possible labels;
the second is y, from Y possible labels. The complete public prefix
(z,y) is available at the final stage. The indices i,j,k are private.
Each stage satisfies the norm identities

    sum_(z,i) ||A_(z,i) x||^2 = ||x||^2
    sum_(y,j) ||C_(z,y,j) v||^2 = ||v||^2   for each z
    sum_k ||B_(z,y,k) w||^2 = ||w||^2      for each z,y.

No other quantum memory or classical information crosses either cut.
In particular, the second stage depends on the first public label
and the carried quantum system, with no additional dependence on
the earlier private record. This assumption is required for the
grouping used below.

## Cut consistency

At the first cut, regard (y,j,k) as a private index of a composite
continuation with map B_(z,y,k) C_(z,y,j). Its norm identity follows
from the final-stage identity inside the sum, then the middle-stage
identity. The transmitted alphabet at this cut has size Z.

At the second cut, the encoder family is C_(z,y,j) A_(z,i) with public
prefix (z,y) and private pair (i,j). Its joint normalization follows
by summing first over y,j, then z,i. The alphabet has size ZY.
The full prefix is needed unless independent evidence establishes
that some earlier label can be discarded.

Both descriptions compute exactly the same branch overlap sum:

    F = (1/D^2) sum_(z,i,y,j,k) |tr(B C A)|^2.

Associativity and finite sum commutation prove this without assuming
statistical independence of public labels. With

    G(D,d,L) = min(1, d/D, L(d/D)^2),

the previously verified flat-source theorem applied to each cut
gives the necessary condition

    F <= min(G(D,m,Z), G(D,n,ZY)).

The two-cut theorem checks actual linear maps and norm identities.
The statement is a simultaneous upper bound, not a product of
separately measured stage fidelities.

The same grouping transfers analytically to arbitrary normalized
source weights using the separate HN-MATH-05B theorem: replace
G(D,d,L) by min(L_d, L L_d^2), where L_d is the sum of the largest
min(D,d) source eigenvalues. The weighted transfer is not in the
new Lean declaration count.

## Counterexample to fidelity multiplication

On a two-dimensional Hilbert space, consider the single-branch
unitary diag(1,-1) twice, against the identity target. Each local
identity overlap is zero; their composite is identity and has
overlap one. A claim that the final fidelity is bounded by the
product of local identity fidelities would therefore be false.
This counterexample is independent of any implementation.

## Exact regression

All tests use real integer numerators with denominator five for
each stage. Stage and regrouped Gram matrices are checked entrywise;
the final overlap is computed through both parenthesizations. The
ranges are D,m,n=1..5, Z,Y=1..3, two fixtures per tuple.

| Check | Count |
| --- | ---: |
| Abstract three-stage families | 2,250 |
| Gram entries | 247,500 |
| Full private-history branches | 61,200 |
| Flat cut-bound comparisons | 4,500 |
| Weighted cut-bound comparisons | 4,500 |
| First cut strictly tighter | 606 |
| Second cut strictly tighter | 538 |
| Ties | 1,106 |
| Zero-mass prefixes | 3,567 |

The test families allow varying private cardinalities by label; zeros
can pad these to the uniform finite index sets used in Lean without
changing normalization or overlap. The weighted checks use decreasing
rational spectra. All are finite controls, not general proof or
physical performance evidence.

## Reproduction

    node research/hn_math_05_composition/exact_regression.mjs > /tmp/cuts.json
    cmp /tmp/cuts.json research/hn_math_05_composition/receipt.json
    git fetch origin 634dcac1864500d92a2f7d0c04f9a1bd9b488bd3
    git fetch origin 6ac5f1c3b583353cd8018c4e09e799a20468acf5
    bash research/hn_math_05_composition/verify.sh /path/to/pinned/mathlib

Nine new Lean declaration targets; the verifier rechecks 24 prior
generic declarations, Lean 4.28.0 and Mathlib
fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42. Only propext,
Classical.choice and Quot.sound are allowed. Strict kernel acceptance passed all nine new targets.

## Verified checkpoint

All nine declaration targets passed strict Lean and axiom verification
at cd46518a82b7943fe1cf5c97910bde77e2f20477 in
[workflow 49395856351](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49395856351).
The exact serial regression and 24 dependency declarations passed.
[lean_receipt.json](lean_receipt.json) records the verified blobs and
declaration-level axiom reports. The weighted transfer remains analytic
at this checkpoint.
