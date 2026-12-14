# Temporal purity identity and exact obstruction to uniform conditional balance

Companion to [CARRY_STATIONARY.md](CARRY_STATIONARY.md), [CARRY_OBSTRUCTION.md](CARRY_OBSTRUCTION.md), and [CARRY_SPECTRUM.md](CARRY_SPECTRUM.md). The previous spatial mixing theorem and its fixed-point normalization are used here; all earlier files remain intact. We examine the all-addition, fixed-H family. The temporal identity applies more generally to signed adder sequences.

## 1. Exact temporal marginal and block identities

Use a fixed paired spatial cut with t lower sites and u upper sites. Label temporal histories in chronological order, with the earliest bit least significant in the integer representation. Let G^(K) be the lower outgoing-history Gram and H^(K) the upper incoming-history Gram of the normalized physical Choi vectors (the normalization conventions of CARRY_STATIONARY). For the prefix of length K-1 write G,H. Set P_K=tr(G^(K) H^(K) G^(K) H^(K)), the operator Schmidt purity.

For the final step, the lower history operators have form Q_i U L_a, where i is the last recorded carry, Q_i is the corresponding orthogonal projection in output coordinates, U is the last local unitary (including the preceding Hadamard), and a is a prefix history. The final two lower record subspaces are orthogonal. Summing over the last record gives the prefix Gram. The upper history operators have form S^i V R_a, where V is the last upper local unitary and S is the fixed modular increment (or decrement). Thus

    G^(K) = diag(A,B),       A+B=G,
    H^(K) = [[H,C],[C*,H]].

Here A,B are positive, C is the cross Gram of the two final upper histories, and the equal diagonal blocks follow by unitarity. All of these statements hold at finite spatial widths; they pass to the unique stationary limits. The same lower prefix marginal holds after tracing the earliest record, for an appropriate suffix sign sequence, since the nonselective projective instrument is unital and the input was maximally mixed. The normalized upper history density has analogous interval marginals: tracing a later or earlier control cancels a common controlled unitary in the corresponding trace. This gives consistent interval processes for homogeneous sequences, but does not imply that their contracted purity is a consistent marginal.

In the stationary limit tr(AH)=tr(BH)=1/2. Indeed these traces are the squared norms of the two final-carry projected branches before the final upper controlled increment. Their sum is the unitary Choi norm. On a finite lower register of radix R=2^t, the last lower carry/borrow projector selects R(R-1)/2 of the R^2 uniformly weighted basis inputs, so its weight is (R-1)/(2R), with the complementary weight (R+1)/(2R). The limit follows.

## 2. A weighted temporal recurrence

Define

    p0=tr(A H A H),     p1=tr(B H B H),
    x=tr(A H B H),      y=tr(A C B C*).

These are nonnegative. Multiplying the blocks gives the exact identity

    P_(K-1) = p0+p1+2x,
    P_K     = p0+p1+2y.

Equivalently, define beta_K=x/P_(K-1) and gamma_K=y/P_(K-1). Then

    P_K/P_(K-1) = 1-2 beta_K+2 gamma_K.                 (1)

This is valid at each width and in the stationary limit, without invertibility of either Gram. For physical interpretation let sigma_0,sigma_1 be the two subnormalized upper reduced Choi densities after projecting the final lower carry, just before the upper controlled increment. Then x=tr(sigma_0 sigma_1) and y=tr(sigma_0 S sigma_1 S*), with the increment understood on upper output only. The purity lost in the final layer is precisely twice the reduction in this conditional overlap.

If rho_0=H^(1/2) A H^(1/2), rho_1=H^(1/2) B H^(1/2), then

    0 <= beta_K <= 1/4,
    1/2 <= P_K/P_(K-1) <= 2.

For the lower bound use p0+p1 >= 2x by the Hilbert-Schmidt Cauchy-Schwarz inequality. For the upper bound use y <= sqrt(p0 p1), also by Cauchy-Schwarz on the physical conditional densities, and p0+p1 <= P_(K-1). These universal bounds leave room for growth as well as decay. At the stationary point both rho_i have trace 1/2, which alone does not imply a positive uniform beta_K: their supports could be disjoint.

Equation (1) supplies a sufficient scalar target for the asymptotic problem. If beta_K-gamma_K >= eta>0 for all sufficiently large K, then P_K <= C(1-2 eta)^K. More generally an exponential upper bound is equivalent to a strictly negative upper asymptotic mean of log(1-2 beta_K+2 gamma_K) (for the version with a fixed rate rho<1 and an arbitrary finite prefactor). No uniform separation is proved here. The computational bounds in Section 4 give a finite-depth separation and Section 3 rules out an attractive stronger matrix inequality.

## 3. No uniform Loewner conditional balance from depth eleven onward

**Theorem (all-addition, fixed H).** For every K>=11 let A,B,G be the stationary final-record blocks of Section 1. On the support of G, the normalized positive operator

    E_K = G^(-1/2) A G^(-1/2)

has both eigenvalues 0 and 1 (inverses on support). Consequently there is no positive eta, even if allowed to depend on K, for which both A >= eta G and B >= eta G hold. This rules out a worst-direction balance proof. It does not establish that the weighted scalar overlap beta_K vanishes.

**Proof.** For an odd-layer output word w of length six write its eleven-bit virtual vector as fixed computational bits on the odd layers and the unnormalized plus vector on the five even layers. The common-kernel identities in CARRY_OBSTRUCTION and CARRY_STATIONARY give exact zero for w in {001000,111000,111011}, for every local incoming history and physical symbol. In particular, independently rechecking all 3*2048 incoming cases by integer 4-by-4 physical matrix products yields zero throughout.

Write such a vector as v tensor e_j, where v is the first ten history bits with the alternating fixed-bit/plus pattern and j is the last odd outcome. We must prove v has positive prefix weight in the infinite spatial limit. Nonzero finite-width amplitude by itself would not suffice.

Let T_alpha be the integral length-ten carry tensor. The stationary prefix Gram has trace one and is positive. Its kernel is invariant under every T_alpha, since the positive stationary equation is

    G_10 = 4^(-10) sum_alpha T_alpha* G_10 T_alpha.

If v belongs to the kernel, every word in the T_alpha applied to v belongs to it. The following exact rank certificate proves that the accumulated word orbit spans the entire dimension 1024 over the rationals. Construct T_alpha by a direct integral local basis map, reduce modulo prime 1009, and successively append all images of the current echelon basis under the sixteen T_alpha. Stop when rank reaches 1024.

| Word w | Ranks at word lengths at most 0,1,... | Last outcome forced to zero weight |
|---|---|---|
| 001000 | 1,3,27,274,1024 | 0 |
| 111000 | 1,3,18,118,1004,1024 | 0 |
| 111011 | 1,3,14,102,1004,1024 | 1 |

The full modular rank implies full rational rank: the unreduced integer word vectors have a square minor nonzero modulo 1009. Thus v cannot belong to the kernel of the nonzero trace-one stationary Gram. We have v*Gv>0 while the indicated outcome block annihilates v by the common-kernel identity. This proves the two extreme Rayleigh quotients at K=11. The witnesses are coherent combinations of histories; they need not correspond to computational-basis carry sequences of positive probability.

For K>11 place the same forbidden interval at the end of the history. Its local product vanishes for every earlier outgoing word by multiplication with the earlier factors. Hence the forbidden outcome block kills every vector of the form earlier word tensor v. The prefix Gram's last-ten marginal equals the stationary G_10, by the unital earlier instrument and the spatial limit. Summing the quadratic forms of G over an orthonormal earlier-word basis gives v*G_10 v>0. At least one such full-prefix vector therefore has positive G weight. It has zero weight in the forbidden block and full weight in the other. The construction works for either final outcome. Since 0<=A<=G, the corresponding generalized Rayleigh quotients attain 0 and 1 on support, completing the proof.

The finite certificate is part of the proof, not a floating rank estimate. The direct tensor builder is independently checked against products of physical 4-by-4 arithmetic and Hadamard matrices for every pair of incoming/outgoing histories through depth three. All modular products and integer accumulations are bounded within their declared types.

## 4. Certified stationary scalar intervals

For each K=2,...,8 the checker computes integer rounded iterates of the two Gram transfers with scale Q=2^48 and 40 steps. It then obtains an operator-norm radius around the true stationary matrix. This uses the uniform power bound from CARRY_SPECTRUM, the computed residual, and the one-ended spatial tail from CARRY_STATIONARY. More explicitly set D=2^K, q=2K+1, b=80, R=q b, n=40. With residual r in units of 1/Q, the distance from the rounded iterate to the exact width-R iterate is bounded by

    D [n(D/2)+(R-n)(r+D/2)]/Q.

The stationary trace-norm tail for G is at most 8 K ceil(sqrt(q+1)) 2^(-b/2). For H multiply this tail by D. This produces stationary operator-norm radii as well. All arithmetic in the certificate is integer or rational.

For clarity the mixed product error bound used in the checker is as follows. Suppose A_true,B_true are positive with traces at most one. Let their rounded approximations be Ahat,Bhat, and let Mhat approximate M_true. Denote the respective operator-norm errors by e_a,e_b,e_m. Set r_m to the larger of the absolute maximum row and column sums of Mhat, and r_b=min(1, max-row-sum(Bhat)+e_b). Then for f=tr(A_true M_true B_true M_true*) the absolute error against the rounded product is at most

    e_m (2 r_m+e_m) r_b + e_a r_m^2
                         + e_b r_m^2 (1+d e_a).

Here d is the block dimension. This follows by replacing M first, then A, then B, using positivity for the remaining true factors and the trace norm bound ||Ahat||_1<=1+d e_a. The checker evaluates rounded products with unbounded Python integers, converts to rational intervals, and rounds the endpoints outward. Ratios use positive lower denominators. In particular every certified interval below is for the stationary limit, not merely the 40-step value.

| K | beta_K interval | gamma_K interval | P_K/P_(K-1) interval |
|---:|---:|---:|---:|
| 2 | [0.249999,0.250001] | [0.018888,0.018889] | [0.537777,0.537778] |
| 3 | [0.241551,0.241552] | [0.022704,0.022705] | [0.562304,0.562306] |
| 4 | [0.236462,0.236463] | [0.021974,0.021975] | [0.571024,0.571026] |
| 5 | [0.236853,0.236856] | [0.024364,0.024366] | [0.575019,0.575025] |
| 6 | [0.235738,0.235761] | [0.025300,0.025305] | [0.579078,0.579133] |
| 7 | [0.232978,0.233315] | [0.027464,0.027534] | [0.588299,0.589111] |
| 8 | [0.228024,0.232824] | [0.027769,0.028834] | [0.589893,0.601618] |

In particular beta_K>0.22, gamma_K<0.03 and P_K/P_(K-1)<0.61 at all seven tested depths. At depth eight the directly certified ratio is tighter than the separate extrema of the two scalar intervals. These finite results establish a candidate weighted contraction margin, not an all-depth constant. The wider interval at depth eight reflects conservative rounding/transfer bounds.

## 5. Reproduction and scope

Python 3.10+ with NumPy, run beside carry_spectrum_checks.py from commit ca4871d96a2bbd87b3a246f45ccae836b375f556 (SHA-256 924b897fdfc7f5473c851c7fd693aec2d2996f0efc9d4a170ad09f4773caa8bc).

    OPENBLAS_NUM_THREADS=1 python carry_temporal_checks.py > regenerated_carry_temporal.json
    cmp carry_temporal_receipt.json regenerated_carry_temporal.json

The actual local run was split into depths 2--7 with the obstruction checks and isolated depth 8 using --min-depth 8 --max-depth 8 --skip-obstruction; the two rows lists were concatenated into the receipt using sorted, indented JSON. The full depth range, three modular rank witnesses, 6,144 zero products, 84 independent tensor fixtures and 1,344 tensor entries all passed. The checker and receipt hashes match the tested local files. The bundle includes the unchanged transfer dependency.

The failed Loewner strategy is a mathematically exact negative result. It is important to retain it: future work should target the weighted overlap separation in (1), or a temporal average of the logarithmic ratios, rather than a strictly positive worst-direction conditional carry probability. No all-depth purity upper bound, arbitrary-width global simulation lower bound, hardware benchmark, or formal verification is claimed. Independent mathematical review remains open.
