# Weighted second moments for temporal purity contraction

Companion to the stationary algebra and weighted deterministic-mass study at `8f29d0a4538b925c3f023b9baf0b6310209fb019`, and the exact temporal recurrence. We use the fixed all-addition/all-Hadamard sequence, in paired-bit order and the stationary spatial limit. The identities below also hold at finite spatial widths and for signed arithmetic sequences whenever the last-record Gram identities hold. All earlier proofs and bundles are retained.

## 1. Two positive moment weights

Use the previous notation, with G,H the prefix Grams and A,B,C the last-layer blocks:

    G_K = diag(A,B), A+B=G,
    H_K = [[H,C],[C*,H]].

Put P=tr(G H G H)=P_(K-1)>0, Delta=A-B, and define

    R=G^(1/2) H G^(1/2), F=G^(-1/2) Delta G^(-1/2),
    X=H^(1/2) A H^(1/2), Y=H^(1/2) B H^(1/2),
    J=H^(-1/2) C H^(-1/2).

All inverse powers act on support (zero on the kernel). Since 0<=A,B<=G, Delta is supported on G and -I<=F<=I there. Positivity of the full H_K implies that C is supported on H on both sides: applying the quadratic form to a vector in ker H and an arbitrary vector in the opposite block forces the off-diagonal pairing to vanish. Compressing the positive block matrix by H^(-1/2) yields [[I,J],[J*,I]]>=0 and hence ||J||<=1. Define the nonnegative weights

    mu=tr(F^2 R^2)/P,
    s=[tr(X^2 J J*)+tr(Y^2 J* J)]/P.

Here 0<=mu<=1, and 0<=s<=(tr(X^2)+tr(Y^2))/P<=1. Their meaning is the purity-weighted second moment of conditional imbalance and the combined conditional weight in the compressed shift. The two weights allow large operator norms in sparsely weighted directions. They involve positive quadratic norms and need no spectral threshold or selection of nearly deterministic eigenvectors.

## 2. Exact identity and an all-depth sufficient condition

Write beta=tr(A H B H)/P and gamma=tr(A C B C*)/P. Since E=(I+F)/2 on support,

    beta = [1-tr(F R F R)/P]/4.

The cross terms cancel in expanding tr((I+F)R(I-F)R). For Hermitian F,R,

    ||[F,R]||_F^2 = 2 tr(F^2 R^2)-2 tr(F R F R).

Also gamma=tr(X J Y J*)/P. Expanding the Hilbert-Schmidt norm of XJ-JY gives

    ||XJ-JY||_F^2/P = s-2 gamma.

Consequently the exact previous recurrence P_K/P=1-2 beta+2 gamma becomes

    P_K/P = 1/2+mu/2+s
            -||[F,R]||_F^2/(4P)-||XJ-JY||_F^2/P.             (1)

In particular, if mu_K+2 s_K<=1-eta for a fixed eta>0 at all sufficiently large K, then

    P_K <= C0 (1-eta/2)^K

for a finite prefactor C0 (or start the recurrence at the first certified depth). A strictly negative asymptotic mean of log of the positive upper factors 1/2+mu/2+s also suffices. This moment condition is sufficient, not necessary, since (1) has two potentially substantial nonnegative subtractions. It is an alternative to the previous threshold inequality; it does not yet bound either moment uniformly in K.

The purity-weighted mass m_tau outside [tau,1-tau] for E, with 0<tau<1/2, satisfies

    m_tau <= mu/(1-2 tau)^2.

Indeed in the eigenbasis of F, mu is the mean of the squared eigenvalue with probabilities (R^2)_ii/P, and the excluded values have absolute eigenvalue greater than 1-2 tau. In particular the endpoint mass is at most mu. This includes all near-deterministic directions, not only the four exact null witnesses at depth ten.

## 3. Root-free formulas and certified inverse products

Using the support inverses, the weights have the equivalent formulas

    mu P = tr(G^+ Delta H G H Delta),
    s P = tr(H^+ C* A H A C) + tr(H^+ C B H B C*).

Each is a sum of terms tr(W^+ Z* M Z) with M,W positive and Z a product of two known blocks. At depth ten both prefix Grams (depth nine) are positive definite, as independently certified in CARRY_WEIGHTED. The new computation avoids diagonalizing any conditional effect. In the singular case the formulas remain valid; numerical inverse certification would need to restrict to a known support or add its complementary orthogonal projector to W, with Z annihilating the kernel. That extension is not exercised by the current numerical checker.

We generate dyadic stationary candidates using the earlier `certify_candidate` routine. It proves trace-norm radii for the true stationary Grams using exact integer residuals, the uniform transfer power bound, and the established spatial tail estimate. The maps extracting the blocks are trace-norm contractions; for A+B and A-B this follows from trace norm additivity on block-diagonal matrices (or from pinching first). Thus the same full-Gram error radius suffices for each extracted prefix or difference. The Gram candidates use Q=2^58. Products and inverse proposals use a separate S=2^40 grid to keep integer representations bounded.

For the inverse step propose a symmetric dyadic V approximately W^(-1) using floating-point linear algebra. All acceptance inequalities are rational. Let e_W be the certified trace-norm error of the candidate What. If the exact rounded product certificate gives

    r >= ||I-What V||_op + e_W ||V||_op, r<1,

then ||I-W V||_op<=r and W is invertible, hence positive definite. By similarity to the Hermitian W^(1/2) V W^(1/2), its eigenvalues belong to [1-r,1+r]. In particular V is positive and

    V/(1+r) <= W^(-1) <= V/(1-r).

No smallest numerical eigenvalue is used. To enclose the remaining norm, calculate a rounded candidate Zhat for the product Z, with operator error e_Z. Form a rounded candidate Yhat for Zhat V Zhat*, with error e_Y obtained by telescoping two rounded products. A matrix product is evaluated by exact integer limb BLAS in `exact_product` (the integer representability bounds are asserted) and rounded entrywise to the S grid. For m-by-n output its operator error is at most sqrt(m n)/(2S), bounded by max(m,n)/(2S). For the known dyadic Mhat, compare the exact trace tr(Mhat Yhat) to tr(M Zhat V Zhat*) using

    |error| <= e_M (||Yhat||+e_Y) + (t_M+e_M) e_Y,

where t_M is an upper bound on the true trace of M. This uses ||Mhat||_1<=tr M+e_M. Finally the square roots of the desired positive traces differ by at most

    sqrt(t_M ||V||) e_Z,

by the triangle inequality for ||M^(1/2) Z V^(1/2)||_F. All square roots are enclosed by integer square-root bounds. Squaring the resulting nonnegative norm interval and applying the relative Loewner factors gives the reported certificate. Absolute row/column sums are used for operator-norm upper bounds throughout. Acceptance relies on the exact checks, independent of how the floating proposals were generated.

## 4. Depth-ten stationary result

The earlier depth-ten full stationary Gram calculation exceeded its execution limit. The present study isolates the last-block products, keeps the expensive contractions in prefix dimension 512, and uses split proposal iterations at full dimension 1024. The successful run certifies:

| Quantity | Outward interval / bound |
|---|---:|
| P_9 | [0.006023,0.006029] |
| P_10 | [0.003620,0.003630] |
| P_10/P_9 | [0.600604,0.602531] |
| beta_10 | [0.228734,0.229458] |
| gamma_10 | [0.029775,0.029984] |
| mu_10 | [0.173468,0.185624] |
| s_10 | [0.095964,0.108035] |
| 1/2+mu_10/2+s_10 | <=0.700846 |
| m_0.1 at layer 10 | <=0.290037 |

The last two rows are computed using exact rational endpoints before outward rounding. The trace-norm radii are <=178529/10^12 (G_10) and <=3537/10^9 (H_10); the relative inverse defects for the prefix metrics are <=0.004102 and <=0.000513. Thus the stationary contraction factor is below 0.61 through ten layers, including the onset of deterministic directions. Even the weaker positive-moment upper bound is below 0.701. Using the displayed intervals, the commutator loss satisfies ||[F,R]||_F^2/P >= 2(0.173468+4*0.228734-1)=0.176808, and the shift mismatch loss is at least 0.095964-2*0.029984=0.035996. The two losses quantify why the simple moment bound is conservative.

This supplies a certified finite-depth test of a new sufficient condition. It does not prove an upper bound on either moment for arbitrary temporal depth, and the prior endpoint mass remains much tighter for the exactly deterministic subspace. The new tail bound concerns the whole set outside [0.1,0.9].

## 5. Reproduction and scope

Python 3.10+ and NumPy, standard binary64 BLAS for integer-valued operations with the existing explicit range guards. Use the unchanged `carry_weighted_checks.py` (SHA-256 `8020c232a7c36c61f196c12f8d45af6f7fbc0fa79e300a2f60962d544f273282`). A successful local proposal from the earlier depth-nine candidate also passed. To reproduce the fresh run from the trivial spatial boundary seeds, use these split commands from this directory:

    export OPENBLAS_NUM_THREADS=4
    python carry_moment_checks.py --steps 20 --propose-only --save c20.npz
    python carry_moment_checks.py --steps 20 --candidate c20.npz --propose-only --save c40.npz
    python carry_moment_checks.py --steps 20 --candidate c40.npz --normalize --propose-only --save c60.npz
    python carry_moment_checks.py --steps 0 --candidate c60.npz

The actual run normalized the 40-step seed using the exact same NumPy expressions now in `--normalize`. The final checker was replayed on the resulting 60-step candidate. Checkpoints are disposable proposal matrices, not trusted proof data. A fresh 40-step candidate failed the requested acceptance bounds (the conservative G trace-norm radius was too large); we retained that negative observation rather than treating a numerical convergence tolerance as proof. Different BLAS proposals can lead to different last digits or require extra iterations; the exact acceptance thresholds are ratio<0.61, moment bound<0.75 and tail<1/3. The receipt records the successful run, and the source is pinned. No QPU, GPU or native compiler experiment was performed. Independent mathematical review and formal verification remain open. The next target is an all-depth estimate for mu+2s using the temporal history structure, or for its logarithmic average, allowing the two exact losses in (1) if necessary.
