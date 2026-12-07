# IX-34: Galois weight symmetry and certified shell omission

CPU-only continuation of IX-33, pinned at 0fc7d55848c255e402f6c463843c5972f0e6d4c6. The parent CPU and Lean jobs passed after adding the pinned Finset.Sigma import. The 60 frozen toy recovery masks are unchanged. No QPU use.

## Certificate

Within the conductor 2^s shell of dimension d=2^(s-3), the signed shift T is orthogonal and T^d=-I. Aliased weights give the folded kernel f_j=w_j-w_(j+d), and eta=sum |f_j|. Thus A=sum_j f_j T^j satisfies ||Ah||_2 <= eta ||h||_2 by the triangle inequality. Also ||Ah||_1 <= eta ||h||_1. Uniform weights cancel every nonconstant shell exactly.

Let c be the signed cosine evaluation vector. Its squared Euclidean norm is d/2: in the usual positive cosine basis the odd indices k in (0,2^s/4) are paired by k -> 2^s/4-k, for which the two squared cosines sum to one. A signed permutation of the basis preserves this norm. Therefore |c dot Ah| <= eta ||h||_2 sqrt(d/2). The alternative bound eta ||h||_1 follows from |c_j|<=1.

The weight-only arm uses eta times the number of cells in the smaller mask, an upper bound for the l1 norm of any of its signed representative histogram shells. The post-histogram arm intersects this bound with both shell-specific bounds. It takes the minimum of eta*||h||_1 and an upward integer square root of eta^2*d*||h||_2^2/2 at fixed-point scale 2^96. The latter uses an exact integer ceiling before the ceiling square root. To cover the independently rounded exact reference interval, both arms also add eta times their l1 cap times the maximum width of a directed cosine interval. The reference enclosure can be wider than a bound on the underlying exact real number; this allowance is explicit rather than a numerical tolerance.

All screening keys, tails and stopping comparisons are exact integers. The constant terms are always evaluated. Zero folded kernels are skipped exactly by the exact folded baseline too. A deterministic merge sort orders the other shell bounds by increasing magnitude. Omit a prefix whose summed upper bound fits the budget floor(denominator/201). Evaluate the retained shells using the same sparse/Karatsuba dispatcher as the exact folded comparator. Round the combined exact retained coefficients once, add the symmetric omitted tail and clip to [0,1] only for actual probabilities.

The probability denominator for the toy recovery audit is 2^96*(L^2)^2. For synthetic signed scalar functionals the normalization is 2^96*sum(weights)*||h||_1 (with a floor of 2^96); synthetic outputs are not probabilities. All 60 toy and 154 synthetic queries pass the normalized radius 0.005 target and contain the full direct exact reference interval. The implementation checks each individual directed shell interval against its padded bound. Exact folded and direct coefficients agree. Toy intervals match IX-32 byte-for-byte; synthetic exact contractions also match the independent canonical weighted-permutation implementation.

The Lean module proves a finite integer weighted scalar bound. The Hilbert-space triangle inequality, cosine norm, shell isomorphism, and directed rounding implementation are not formalized by this lemma. Hosted Lean compilation, kernel and axiom verification are separate from the executed CPU audit.

## Frozen toy results

| Arm | Evaluated shells | Positive-bound omissions | Zero-certified omissions |
|---|---:|---:|---:|
| Direct | 6704 | 0 | 0 |
| Exact folded | 6664 | 0 | 40 |
| Weight-only | 6552 | 112 | 40 |
| Histogram-conditioned | 5174 | 990 | 540 |

The post-histogram arm's zero omissions include 40 weight-zero shells and 500 additional zero-histogram shells. The greatest post-histogram probability radius is 0.0049618114. All 30 fixtures favor direct contraction in each of the three score settings after charging the two-mask shared build.

| Action and certification score (unit weights, two masks per fixture) | Total |
|---|---:|
| Direct | 169626 |
| Exact folded | 199520 |
| Weight-only | 354072 |
| Histogram-conditioned | 475280 |

No advantage is established on this exhaustive toy recovery suite.

## Synthetic scaling

77 weighted-orbit cases (orders 8 through 8192, seven families, two integer histograms per case). Singleton, sparse, quarter-occupied, dense, uniform and half-paired families follow the earlier geometry; near-uniform weights equal 31 with increments of one on a seeded subset of size max(1,R/16). All are new deterministic algebraic controls, not new recovery targets. The post-histogram arm evaluates 431 of 924 shells, against 766 for exact folding. It skips 333 positive-bound and 160 zero-certified shells. The pre/post candidates strictly beat both exact comparators on 9/77, 9/77 and 5/77 cases at directed-operation weights 1, 4 and 16.

At order 8192, two-query scores including one build:

| Family | Exact folded | Post-histogram |
|---|---:|---:|
| Singleton | 67615 | 88519 |
| Sparse | 1357507 | 1376416 |
| Quarter | 2678179 | 2690984 |
| Dense | 2678179 | 2671468 |
| Uniform | 34863 | 39012 |
| Half-paired | 901603 | 896409 |
| Near-uniform | 1201651 | 64128 |

Both near-uniform histograms omit all 11 nonconstant shells. This is an 18.74x modeled reduction relative to the exact folded action for that control. Uniform weights already cancel exactly and favor the exact baseline.

## Cost boundary

The illustrative score counts additions, multiplications, visits, coefficient slots, sort comparisons, branch checks and weighted directed integer products/root evaluations and square roots. The shared kernel build is charged once per pair of queries; screen preparation, norm statistics, ordering and tail checks are charged to their own arms. The direct and folded action paths use the same basis, with the folded path selecting sparse or Karatsuba before execution. Orbit/phase histogram construction (553672 phase visits in the frozen toy replay), exhaustive group/fibre/mask preparation, root tables and basis plans are shared; the phase visits are retained per event. The certificates do not avoid those histogram scans. Metadata, allocator overhead, square-root internal bit operations, index arithmetic, and independent exact validation are outside this arithmetic score. There is no measured wall-clock speedup, scalable public input compiler, or end-to-end cryptographic-size advantage.

The first local validation caught the root enclosure boundary; the final implementation pads the bound by a directed width allowance and checks full containment. A second replay corrected missing work-counter fields in synthetic preparation, which had produced null score totals; it now asserts finite safe-integer scores. Both initial and corrected receipts remain in git history. All mathematical pass counts above refer to the corrected replay.

## Reproduction

From repo root:

    node paper/strategy9/ix34_weight_symmetry/audit.mjs > /tmp/ix34.json
    cmp /tmp/ix34.json paper/strategy9/ix34_weight_symmetry/results.json

The result archive contains all toy and synthetic queries, exact intervals, shell counts and per-method work receipts. Helpers for the toy oracle, integer roots and exact shell actions come from the pinned IX-33 audit. CI repeats the CPU result and audits the finite Lean lemma. Zero QPU expenditure.
