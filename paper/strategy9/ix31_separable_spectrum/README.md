# IX-31: Separable spectral envelopes

CPU-only follow-up stacked on IX-30 (PR #113, f09edab7766886343b9f0f35b686a6b8e80d2392). The 60 frozen toy binary recovery masks are unchanged. Four synthetic geometry controls are separate. Zero QPU time.

## Identity and certificate

Group identical nonempty row supports A_g of a binary event mask, with B_g the corresponding row indices. Then K(a,b) = sum_g Ahat_g(a) Bhat_g(b). The row-axis bound is sum_g |B_g| |Ahat_g(a)|; the grouped bound is sum_g |Ahat_g(a)| |Bhat_g(b)|. Transpose for column bounds. For nonzero frequencies use the smaller of the mask and complement, with the corresponding sign. Intersect available envelopes with the cardinality bound. The DC contribution uses the original event cardinality.

Compute one-dimensional character sums as integer cyclotomic polynomials in Z[z]/(z^(L/2)+1). Enclose real and imaginary parts using the pinned IX-30 integer cosine bounds at scale 2^96, round the square root of the sum of squared absolute upper endpoints upward, and round product bounds upward by integer ceiling division. Conjugate symmetry reuses magnitudes and reconstructs coefficients. Cache identical index sets within each orientation and cache row/column axis bounds. Use exact integer sort keys and stopping checks. The signed sum of evaluated paired terms plus the symmetric weighted tail is clipped to [0,1]; stop at width <=0.01. All integer polynomial coefficients are safe at the explicit toy caps L<=32, group order<=19. BigInt carries the directed endpoint arithmetic.

The audit verifies 4,572 paired-lag envelope controls (the independent magnitude enclosure can differ by a few fixed-point units due to rounding), exact integer group product identities, containment of the full exact probability intervals, and agreement with the parent and independent law FFT. All 60 events pass. The full event FFT is not needed by the cutoff arms.

## Cost

| Method | Retained terms | Direct phase visits |
|---|---:|---:|
| Full sparse | 4572 | 890917 |
| IX-30 generic cutoff | 4452 | 880514 |
| Cached axis | 4279 | 833041 |
| Cached grouped | 4238 | 826295 |

Axis construction adds 174884 phase visits, grouped construction 195516. Totals are 1007925 and 1021811 respectively. Neither wins on any of the 60 masks even on this phase-visit-only accounting. The full sparse exact comparator accumulates integer coefficients and rounds once, avoiding sorting and stopping checks. It wins all 60 under the three illustrative operation score weights (1,4,16). The grouped exact comparator pays for the selected orientation's polynomial tables only, without modulus construction; both orientations are scanned for grouping. Scores distinguish structural operations from weighted directed integer products, square roots and divisions. They are not measured runtimes or a universal bit-complexity bound. Shared exhaustive toy group, fibre and mask construction costs are recorded separately. Validation overhead is excluded from each candidate's operation score.

## Fixed geometry controls

Same first order-19 toy lag table, L=32. Rectangle u<8,v<16; checkerboard (u+v) even; repeated rows u mod 4=v mod 4; irregular mask from fixed LCG seed 310517 and density 1/4.

| Control | Full | Axis retained | Grouped retained |
|---|---:|---:|---:|
| Rectangle | 79 | 28 | 18 |
| Checkerboard | 79 | 1 | 1 |
| Repeated rows | 79 | 2 | 2 |
| Irregular | 79 | 75 | 75 |

Axis wins the first three controls at unit weight; at higher weights the exact grouped polynomial comparator wins checkerboard and repeated rows. These are conditional geometric wins, not wins on the recovery masks. No cryptographic-size generalization, runtime advantage, new Lean proof, or non-exhaustive recovery algorithm is claimed.

## Replay

From repo root:

    node paper/strategy9/ix31_separable_spectrum/audit.mjs > /tmp/ix31.json
    cmp /tmp/ix31.json paper/strategy9/ix31_separable_spectrum/results.json

The toy oracle, roots and cyclotomic transform helpers are copied from the pinned IX-30 source. Both the initial and cached-envelope studies are preserved in git history. The final receipt includes all events and all controls.
