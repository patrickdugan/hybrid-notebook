# IX-27: adjoint Hadamard residual and terminal-event certificates

CPU-only follow-up stacked on IX-26 (8c46f21c14267748610cfde2082c9e3074188b59). No QPU job submitted. The 511-level, 64-layer HAD-QFT-18 hybrid state gives several nontrivial 0.005 acceptance certificates without preparing a residual.

## Adjoint identity and error ledger

Write the unitary evolution as U_1,...,U_T and the projected proxy as phi_j. Local discarded defects d_j=U_j phi_(j-1)-phi_j telescope to Delta=psi_T-phi_T=sum_j U_(>j)d_j. With F a Hermitian effect, ell I <= F <= u I, c=(ell+u)/2, G=F-cI, rho=(u-ell)/2, and normalized psi, set b=<phi,F phi>+c(1-||phi||^2). Then

p-b = 2 Re <G phi,Delta> + <Delta,G Delta>
    = sum_j 2 Re <U_(>j)^dagger G phi,d_j> + <Delta,G Delta>.

One reverse pass shares suffixes. Set S=sum_j ||d_j||; the quadratic remainder is bounded by rho S^2. If h_j is approximated by a coordinate-truncated reverse vector, E_j is an error bound built from the terminal truncation norm and the sum of later discarded reverse norms (unitary propagation preserves norm). The linear error is bounded by 2 sum_j E_j ||d_j||. These are exact-arithmetic inequalities, not binary64 interval guarantees. The repeated-projection control has exact p=1 even though its proxy norm loss is tiny; the quadratic bound does not mistakenly certify it.

The reconstruction independently rebuilds all 21 parent label trajectories from the parent fixture definitions and stored exact effect coefficients, including Walsh events and valuation shells. Max archived probability mismatch 1.11e-16; max adjoint mismatch 3.76e-16. Nine cases meet 0.005 using the exact linear correction and a quadratic bound, and the one-coordinate reverse approximation certifies the same nine. All 9 cases meeting the displayed proxy-only bound are recorded separately; computing that particular bound already uses the linear contraction. Dense direct evaluation is selected in 21/21. Costs count dense matrix-vector products, omit shared fixture construction from both comparators, and count reverse dots; truncation currently does not accelerate dense products. A cheap proxy-only bound is 2||G phi|| S + rho S^2. No asymptotic or hardware speedup is inferred.

The importance-sampling diagnostic draws defect index j with probability ||d_j||/S; sample 2 Re <h_j,d_j>/q_j has range [-2 S ||G phi||,2 S ||G phi||]. Hoeffding yields a linear-error half-width B sqrt(2 log(2/alpha)/N); add the quadratic bound. The diagnostic uses already-computed scalar terms, reports empirical RMSE and coverage and expected uncached suffix steps, and does not establish runtime savings. General low-rank operator kernels, sparse multiplication and reuse-aware end-to-end accounting remain open.

## Event-specific geometric certificate

For a normalized exact state psi, proxy phi with r=||phi||>0 and ||psi-phi||<=delta, Re <psi,phi/r> >= (1+r^2-delta^2)/(2r). Set alpha=2 asin(sqrt(clip((delta^2-(r-1)^2)/(4r),0,1))). For a projector P, beta=asin(||P phi||/r). The two orthogonal subspaces P and I-P and Cauchy-Schwarz give cos(beta-gamma) >= Re <psi,phi/r>, where gamma=asin(||P psi||). Thus |gamma-beta|<=alpha. The probability lies in

[sin^2(max(0,beta-alpha)), sin^2(min(pi/2,beta+alpha))].

If r=0 the method abstains to [0,1]. Use the interval midpoint with half-width as the deterministic absolute-error certificate. Unlike the general norm bound, this uses the event occupancy and normalized-state geometry. It can be very tight near zero or one; absolute tolerance is not relative accuracy.

Executed the actual pinned qft18 solve18 for all six cases and both sweep and hybrid modes. For each endpoint evaluate the fixed family of position/frequency cosets with depth in {1,2,3,4,8,16,64,n}, residue in {0,1}. The state lives in frequency coordinates; transform by inverse FFT for position. Projection and Gram norm use the upstream modulated coset primitives; no ambient statevectors or QPU. The event family was chosen during this exploratory follow-up, not preregistered. At 0.005: 297/384 event intervals, of which 9 have unnormalized proxy probability in [0.01,0.99]. Counts include duplicated fallback modes and correlated events, not independent trials. All failures retained. 4096 deterministic seeded two-dimensional geometry controls pass.

| 511-level hybrid event | Probability interval | Half-width |
|---|---:|---:|
| admitted, freq depth 8 residue 0 | 0.054406–0.061399 | 0.003497 |
| admitted, pos depth 511 residue 1 | 0.062302–0.069738 | 0.003718 |
| fresh, freq depth 8 residue 0 | 0.054506–0.061401 | 0.003448 |
| fresh, pos depth 511 residue 1 | 0.025001–0.029816 | 0.002408 |

The upstream hybrid certificate gives delta about 0.00749 (development) or 0.00738 (transfer), while the universal bound delta*(2+delta) exceeds 0.014. The coset projection gives substantially tighter intervals without residual preparation. The upstream candidate work and admission model remain unchanged; query charges record atom projections and pairwise Gram work. These results concern the pinned cyclic schedules and selected coset events, not ECDLP instances, arbitrary projectors, general BQP simulation or cryptographic-scale advantage. Independent directed-rounding bounds on Gram computations and upstream error accumulation are still required for machine-certified intervals. No exact large ambient probability was computed.

## Reproduce

Node 22; repository root:

```sh
node paper/strategy9/ix27_adjoint_hadamard/adjoint.mjs > /tmp/ix27-adjoint.json
git init /tmp/ix27-tensor-lab
git -C /tmp/ix27-tensor-lab fetch --depth=1 https://github.com/patrickdugan/tensor-lab.git 14e902728a77fe5fdb6a8292664e415a1d042151
git -C /tmp/ix27-tensor-lab checkout --detach FETCH_HEAD
node paper/strategy9/ix27_adjoint_hadamard/event.mjs /tmp/ix27-tensor-lab > /tmp/ix27-events.json
node paper/strategy9/ix27_adjoint_hadamard/verify.mjs /tmp/ix27-adjoint.json /tmp/ix27-events.json
```

Receipts: [adjoint_results.json](adjoint_results.json), [event_results.json](event_results.json). The source pins are the IX-26 parent and the upstream git commit above. CPU replay ran in the code execution environment with the pinned nine-module dependency graph; hosted replay is separate.
