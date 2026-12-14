# HN-MATH-05B: weighted-source transcript obstruction

Status: ANALYTIC_PROOF_AND_EXACT_REGRESSION_PASS.
Parent: 6ac5f1c3b583353cd8018c4e09e799a20468acf5 (flat-source
transcript audit). This independent continuation concerns abstract
finite-dimensional Hilbert spaces and necessary conditions on
information preservation. No circuit or implementation is constructed.

## Weighted theorem

Let rho be a positive semidefinite, trace-one operator on E of
dimension D. Write its eigenvalues in decreasing order, and let

    L_d = sum_(i=1)^min(d,D) lambda_i.

Use the same one-way finite instrument as HN-MATH-05: the only
communicated resources are a d-dimensional system M and one
classical label z in an alphabet of size Z. The encoder maps A_za
are jointly normalized, and the decoder maps B_zb are normalized
separately for each z. The indices a,b are private.

Set K_zab=B_zb A_za, p_z=sum_a tr(rho A_za^* A_za), and
F_z=sum_(a,b) |tr(rho K_zab)|^2. Then

    F_z <= min(L_d p_z, L_d^2),
    F = sum_z F_z <= sum_z min(L_d p_z,L_d^2)
                  <= min(L_d, Z L_d^2).

This includes zero eigenvalues, mixed instruments, and zero-mass
communicated labels. It reduces to the flat-source result for
rho=I/D and d<=D; for d>D the normalized upper bound is 1.
All assertions are necessary conditions in this particular
factorization model.

## Proof of the mass-sensitive term

For fixed K, let P be the orthogonal projection onto its range.
The factorization implies rank(P)<=d. The weighted overlap is

    tr(rho K) = <P sqrt(rho), K sqrt(rho)>_HS.

Cauchy-Schwarz gives its squared modulus at most
tr(P rho) tr(K rho K^*). By the Ky Fan eigenvalue bound
tr(P rho)<=L_d. Summation over a,b and the decoder normalization
gives F_z<=L_d p_z. This proof also handles zero-mass branches.

## Proof of the alphabet-sensitive term

Fix z and suppress it from the notation. For an arbitrary complex
array w_(a,b) with sum |w_(a,b)|^2=1, define

    K(w) = sum_(a,b) w_(a,b) B_b A_a.

The encoder label is norm nonincreasing because it is a subfamily
of the full normalized encoder. The normalized decoder and
vector-valued Cauchy-Schwarz imply ||K(w)||_op<=1:

    ||K(w)x|| <= (sum_(a,b)||B_b A_a x||^2)^(1/2) <= ||x||.

Choose an orthonormal basis e_j of M. Define the linear maps

    A^j:E -> C^I,     (A^j x)_a = <e_j,A_a x>,
    B^j:C^J -> E,     B^j f_b = B_b e_j,

where f_b is the standard basis. Let W:C^I -> C^J have entry
W_(b,a)=w_(a,b). Then

    K(w) = sum_j B^j W A^j.

For each j, ||A^j||_op<=1, ||B^j||_HS=1, and ||W||_HS=1.
The Schatten product inequality and the Hilbert-Schmidt ideal
property yield

    ||B^j W A^j||_1 <= ||B^j||_HS ||W A^j||_HS <= 1.

The trace norm of K(w) is consequently at most d.

In an eigenbasis of rho, the diagonal magnitudes of K(w) are at
most one and their sum is at most its trace norm (by trace
duality with a diagonal phase operator). Hence the scalar linear
program with weights lambda_i has maximum L_d:

    |tr(rho K(w))| <= sum_i lambda_i |K(w)_ii| <= L_d.

Equivalently one may apply the usual singular-value trace
inequality. Duality of the finite Euclidean norm gives

    F_z = sup_(sum |w|^2=1) |tr(rho K(w))|^2 <= L_d^2.

If the private-index set is empty, F_z=0 directly. Summation
uses sum_z p_z=1. This completes the analytic proof. It uses
standard spectral and Schatten inequalities; those steps have not
yet been formalized in Lean for this extension.

## Exact weighted regression

The script reuses the deterministic abstract rectangular-array
fixtures from the parent regression and independently checks four
normalized rational spectra per instrument: uniform, decreasing,
pure, and deterministic nonuniform. Each inequality is compared
after clearing positive denominators using Gaussian integers.

| Check | Count |
| --- | ---: |
| Instrument families | 960 |
| Weighted source cases | 3,840 |
| Per-label weighted inequalities | 11,520 |
| Aggregate weighted inequalities | 3,840 |
| Probability ledger strictly stronger than aggregate cap | 474 |
| Zero-weighted-mass labels | 4,137 |
| L_d strictly below d lambda_max | 2,665 |

The last count includes d>D cases; it is a comparison of spectral
bounds, not a count of improved measured channel fidelities.
All checks passed. These fixtures do not establish sharpness or
sufficiency. The argument is a general analytic upper bound; the
tests are independent finite controls.

Reproduce:

    node research/hn_math_05_weighted/weighted_audit.mjs > /tmp/weighted.json
    cmp /tmp/weighted.json research/hn_math_05_weighted/receipt.json

## Next formal gate

Formalize the weighted rank bound and the trace-norm duality
argument, preserving the all-vector normalization conditions,
the actual private Kraus summation and the no-extra-side-information
hypothesis. The flat-source Lean audit is separate. No new
weighted-source Lean acceptance or physical resource measurement
is claimed.
