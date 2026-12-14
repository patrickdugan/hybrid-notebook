# HN-MATH-01/02: sharp rank-one stability and signed witness moments

Status: HN_MATH_01_02_LEAN_VERIFIED / EXACT_REGRESSION_PASS.
This branch follows the successful 21-declaration generic AUDIT-02
checkpoint d1782a89f35321eef7d90c2398dece24276d964f (CI 49319568233).
All new work concerns abstract Hilbert spaces and labeled multiplicity
functions. No cryptographic circuit or entrant implementation is studied.

## HN-MATH-01: sharp ensemble stability

Let u be a unit vector in a complex Hilbert space E and let (v_h) be
a finite nonempty family with sum_h ||v_h||^2 = 1. Set

    c_h = <u,v_h>,
    r_h = v_h-c_h u,
    F = sum_h |c_h|^2.

The inner product is linear in its second argument. Since r_h is
orthogonal to u, the Pythagorean identity gives

    sum_h ||r_h||^2 = 1-F.

For arbitrary prescribed complex amplitudes w_h, including their phases,

    sum_h ||v_h-w_h u||^2 = 1-F + sum_h |c_h-w_h|^2.   (1)

Here F lies in [0,1]. In finite-dimensional vectorized channel problems,
this is the rank-one overlap with the normalized reference Choi vector,
assuming the whole vector ensemble is correspondingly normalized.

For w constrained by sum |w_h|^2 = 1, reverse triangle inequality
gives ||c-w|| >= |sqrt(F)-1|. If F>0, w=c/sqrt(F) attains equality;
if F=0 any unit w works (nonempty history index). Consequently

    min_{||w||=1} sum_h ||v_h-w_h u||^2 = 2-2 sqrt(F).  (2)

This is an exact, dimension-independent optimum for the stated
mathematical loss. It needs no preferred nonzero coordinate or
conditioning constant. With fixed record amplitudes, equation (1)
separates coherent leakage from the coefficient mismatch. At F=1
that mismatch can still be as large as 4 for unit w: choose w=-c.
Neither the optimal coefficient choice nor its existence establishes
a physical operation or a stricter phase-sensitive certificate.

The rank-one target and normalization are essential. Without them
the displayed normalized formula is not applicable. The candidate
Lean module proves the individual record decomposition, summed
orthogonal split, radial unit-sphere minimum, normalized lower
bound and attaining witness. It accepts an explicit unit history
vector in the zero-F case, which exists for a nonempty finite history.

## HN-MATH-02: finite labeled signed-multiplicity auditing

Fix n distinct rational labels x_i. Let p_i,m_i be positive and negative
witness multiplicities, represented in Q (the theorem also applies to
embedded nonnegative integer counts). For a mass function f define

    M_k(f) = sum_i f_i x_i^k,  k=0,...,n-1.

The map f -> M(f) is multiplication by the Vandermonde matrix, whose
determinant is nonzero because the labels are distinct. Hence equality
of all n moments implies equality of every mass coordinate.

A signed contraction sees s_i=p_i-m_i. Balanced additions a_i to both
p_i and m_i leave every signed moment unchanged, even if all degrees
are inspected. Also track the unsigned count function c_i=p_i+m_i.
If two ledgers agree on the first n moments of both s and c, then both
functions agree coordinatewise. The individual multiplicities follow:

    p_i=(c_i+s_i)/2,  m_i=(c_i-s_i)/2.

This is a certificate for equality of multiplicity functions over
known labels, not equality of individually named witnesses within
one label. The labels must identify whichever equivalence classes the
audit is intended to distinguish. The field and exact moment equality
matter; small modular residues or approximate numbers require other
hypotheses. Counting and generating witnesses can still be expensive.

For arbitrary rational masses, n moments are necessary in the worst
case. For n>=2 choose

    w_i = 1 / product_{j != i} (x_i-x_j).

Lagrange interpolation of polynomials of degree <= n-1 shows that
sum_i w_i x_i^k equals the leading degree-(n-1) coefficient of X^k:
zero for k<n-1, one for k=n-1. This yields a nonzero difference hidden
by the first n-1 moments. Multiplying by a common denominator gives
integer differences; splitting them into positive and negative parts
yields two nonnegative integer mass functions with the same truncated
moments. This general sharpness argument is analytic, with exact finite
checks. The Lean candidate includes full-moment injectivity and the
two-ledger uniqueness theorem using Mathlib's Vandermonde results,
as well as the balanced-duplicate obstruction.

## Exact reproducibility

Rational complex arithmetic and exact integer/rational moments only;
no floating point tolerances. The regression constructs orthonormal
pairs and ensembles with rational square roots of F, then checks
(1), (2), zero fidelity and maximal phase mismatch. It independently
enumerates two ledgers with per-label positive and negative counts
in {0,1,2}, up to four distinct labels. The barycentric sharpness
identity is tested on 2..32 distinct nonlinear integer labels.

| Check | Count |
| --- | ---: |
| Normalized complex ensemble families | 43,904 |
| Fixed-record split / lower bound | 175,616 |
| Exact attaining witnesses | 43,904 |
| Zero-fidelity controls | 6,272 |
| Perfect-fidelity maximal phase mismatch | 6,272 |
| Integer witness ledgers | 7,380 |
| Distinct paired moment ledgers | 7,380 |
| Signed-only repeated keys | 6,600 |
| Barycentric sharpness checks | 527 |

Reproduce from repo root:

    node research/hn_math_01_02/exact_regression.mjs > /tmp/hn-math.json
    cmp /tmp/hn-math.json research/hn_math_01_02/receipt.json

The 26 new Lean declaration targets (18 stability, 8 moments) are
accepted by strict standalone Mathlib CI. All 26 passed the axiom gate. Use a clean checkout
of Mathlib fadcf92bfcfe7575bbdf04c6f83ab3ada53e3d42 with Lean 4.28.0
and matching dependencies:

    bash research/hn_math_01_02/verify.sh /path/to/mathlib

Allowed axioms: propext, Classical.choice, Quot.sound.
The prior 111 accepted declarations are unchanged.

## Next research obligations

1. The strict gates on both modules are complete.
2. Formalize the general truncated-moment sharpness construction.
3. Extend the stability analysis to nonflat references and constrained
   record amplitudes; distinguish exact from approximate identifiability.
4. Investigate compositional certificate equality in a separate generic
   category of finite tensor networks. Keep the algebraic model and
   physical resource assumptions explicit.

## Verified checkpoint

All 26 declaration targets passed strict Lean and axiom verification
at 77ab0def5a2dcff17601bb1dff88a5551c6b87ff in
[workflow 49330157842](https://github.com/patrickdugan/hybrid-notebook/actions/runs/49330157842).
The exact regression passed in the same run. The complete
[lean_receipt.json](lean_receipt.json) identifies the verified blobs
and declaration-level axiom reports. Earlier failures concerned
absolute-value parsing and an explicit matrix argument; both were
corrected without weakening the theorem statements. The general
truncated-moment sharpness argument remains analytic.
