# IX-69: Compact exact separator-block storage

Parent [IX-68](https://github.com/patrickdugan/hybrid-notebook/tree/b9a7acee87f267baf09e49c16b4c1254ca4f2719/paper/strategy9/ix68_adaptive_bypass). CPU-only exact classical contraction; no QPU use.

## Block construction and exactness

The cache stores exact integer Pauli expectation numerators at a single immutable circuit-prefix depth. Raw tiles use quotient and remainder by 64 of the unsigned Pauli label. Orbit tiles use the span over GF(2) of up to six independent Pauli labels taken from the suffix rotation generators, scanning backward from the last gate to the chosen separator. Phase is irrelevant to the storage key, not to the underlying signed recurrence. The registered offsets are 3, 6, 9; auto chooses the first offset whose suffix span reaches rank six, or the smaller of 12 and depth minus one. Rank truncation is permissible because the key decomposition remains injective.

Eliminate pivots in insertion order: each newly inserted vector has zero bits at earlier pivots. The decomposition of label p into a reduced representative q and r-bit coordinate k is unique; reconstruct p by XORing q with the selected basis vectors. This is a quotient-space key, not a claim that every reachable orbit is complete or that every generator must occur in the basis. A direct-mapped block slot has a Uint32 tag, a validity bitmap and BigInt64 exact values. A tag mismatch invalidates the entire old bitmap before publication. Missing coordinates are evaluated in fresh scratch. No value is inferred for an invalid coordinate. Cached hits are copied into the active journal before contraction, so later replacement cannot invalidate an in-flight dependency.

For capacity C and block size b, allocate floor(C/b) slots, each 4+4*ceil(b/32)+8*b typed bytes. Orbit rank at most six; the rank-six 256-value cache has four 64-cell slots and 2096 typed bytes. At 1024 values, rank-six or raw tiles occupy 8384 bytes. This excludes active scratch, group maps, basis metadata, runtime overhead and RSS. The same circuit and separator are fixed for the cache lifetime.

## Accounting

Meter suffix metadata inspection, GF(2) elimination, setup allocation, layer tests, coordinate encoding, group insertion and per-block tag lookup. The grouping pass reads only the relevant bitmap/value cells on a matching tag. Evaluation reserves the full publication upper bound before execution. Each publication charges directory inspection, optional bitmap read/clear and tag replacement, and five slots per requested exact cell. The fixed replay uses the same 12-million-unit per-contraction cap and cold-work counterfactual as IX-68, with no state fallback. The block controls perform one directory lookup per group, rather than one retained-slot lookup per Pauli label, but still pay per-cell coordinate work, scratch imports and publication. Encoded group lists are temporary, and peak groups/requests are tracked separately. Bit arithmetic, hashing and popcount are charged as logical operations rather than measured instruction counts; allocation and object overhead remain outside the model. The legacy object control retains its parent's incomplete separate index-traffic ledger.

## Fixed schedule study

The 72 synthetic fixtures and 12 generated fixtures reuse the IX-68 fixed-schedule splits. Fourteen policies per synthetic fixture and twelve per generated fixture. Six arrival modes, three rotation depths, 12 five-label arrivals. Matched n=8,12 seed 0; fresh n=10,15 seed 2. Generated n=8,10, roots 72–74 or 84–86, six five-label arrivals. The synthetic cosets are constructed; these are deterministic stress cohorts, not independent random confirmation samples.

| Split | Mode | Policy | Work | Avoided rows | Index traffic | Retained bytes | Block tag hits/lookups |
|---|---|---|---:|---:|---:|---:|---:|
| Matched | disjoint | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | disjoint | reuse | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | disjoint | object-4096 | 2,288,734 | 0 | 0 | 0 | 0/0 |
| Matched | disjoint | lean-half-1024 | 2,282,808 | 0 | 340,968 | 16,384 | 0/0 |
| Matched | disjoint | separator-6-1024 | 1,986,296 | 0 | 44,456 | 16,384 | 0/0 |
| Matched | disjoint | sketch-half-1024 | 2,083,806 | 0 | 41,022 | 16,384 | 0/0 |
| Matched | disjoint | raw-3-1024 | 1,984,890 | 0 | 43,050 | 8,384 | 0/576 |
| Matched | disjoint | raw-6-1024 | 2,000,460 | 0 | 58,620 | 8,384 | 0/576 |
| Matched | disjoint | orbit-6-1024 | 2,049,492 | 0 | 107,652 | 8,384 | 0/72 |
| Matched | disjoint | orbit-auto-1024 | 2,049,492 | 0 | 107,652 | 8,384 | 0/72 |
| Matched | disjoint | orbit-auto-256 | 2,044,668 | 0 | 102,828 | 2,096 | 0/72 |
| Matched | paired | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | paired | reuse | 1,029,456 | 42,048 | 0 | 0 | 0/0 |
| Matched | paired | object-4096 | 1,221,738 | 42,048 | 0 | 0 | 0/0 |
| Matched | paired | lean-half-1024 | 1,797,259 | 19,678 | 267,688 | 16,384 | 0/0 |
| Matched | paired | separator-6-1024 | 1,591,486 | 18,457 | 36,803 | 16,384 | 0/0 |
| Matched | paired | sketch-half-1024 | 2,079,343 | 6,930 | 184,503 | 16,384 | 0/0 |
| Matched | paired | raw-3-1024 | 1,965,198 | 1,008 | 44,022 | 8,384 | 252/576 |
| Matched | paired | raw-6-1024 | 1,624,316 | 18,432 | 63,372 | 8,384 | 252/576 |
| Matched | paired | orbit-6-1024 | 1,279,740 | 36,864 | 114,348 | 8,384 | 36/72 |
| Matched | paired | orbit-auto-1024 | 1,279,740 | 36,864 | 114,348 | 8,384 | 36/72 |
| Matched | paired | orbit-auto-256 | 1,274,916 | 36,864 | 109,524 | 2,096 | 36/72 |
| Matched | common | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | common | reuse | 195,504 | 79,920 | 0 | 0 | 0/0 |
| Matched | common | object-4096 | 230,566 | 79,915 | 0 | 0 | 0/0 |
| Matched | common | lean-half-1024 | 266,370 | 79,591 | 54,732 | 16,384 | 0/0 |
| Matched | common | separator-6-1024 | 1,460,312 | 24,801 | 31,152 | 16,384 | 0/0 |
| Matched | common | sketch-half-1024 | 367,314 | 79,591 | 54,732 | 16,384 | 0/0 |
| Matched | common | raw-3-1024 | 439,338 | 71,712 | 47,514 | 8,384 | 528/576 |
| Matched | common | raw-6-1024 | 586,476 | 67,584 | 68,124 | 8,384 | 528/576 |
| Matched | common | orbit-6-1024 | 638,280 | 67,584 | 119,928 | 8,384 | 66/72 |
| Matched | common | orbit-auto-1024 | 638,280 | 67,584 | 119,928 | 8,384 | 66/72 |
| Matched | common | orbit-auto-256 | 633,456 | 67,584 | 115,104 | 2,096 | 66/72 |
| Matched | high-low | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | high-low | reuse | 1,157,808 | 35,952 | 0 | 0 | 0/0 |
| Matched | high-low | object-4096 | 1,366,522 | 35,947 | 0 | 0 | 0/0 |
| Matched | high-low | lean-half-1024 | 1,387,177 | 35,673 | 216,705 | 16,384 | 0/0 |
| Matched | high-low | separator-6-1024 | 1,746,728 | 11,283 | 38,160 | 16,384 | 0/0 |
| Matched | high-low | sketch-half-1024 | 1,323,122 | 35,673 | 51,706 | 16,384 | 0/0 |
| Matched | high-low | raw-3-1024 | 1,364,394 | 28,800 | 44,922 | 8,384 | 240/576 |
| Matched | high-low | raw-6-1024 | 1,357,740 | 30,720 | 62,940 | 8,384 | 240/576 |
| Matched | high-low | orbit-6-1024 | 1,408,032 | 30,720 | 113,232 | 8,384 | 30/72 |
| Matched | high-low | orbit-auto-1024 | 1,408,032 | 30,720 | 113,232 | 8,384 | 30/72 |
| Matched | high-low | orbit-auto-256 | 1,403,208 | 30,720 | 108,408 | 2,096 | 30/72 |
| Matched | low-high | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | low-high | reuse | 1,157,808 | 35,952 | 0 | 0 | 0/0 |
| Matched | low-high | object-4096 | 1,366,522 | 35,947 | 0 | 0 | 0/0 |
| Matched | low-high | lean-half-1024 | 1,869,645 | 16,016 | 274,889 | 16,384 | 0/0 |
| Matched | low-high | separator-6-1024 | 1,746,728 | 11,283 | 38,160 | 16,384 | 0/0 |
| Matched | low-high | sketch-half-1024 | 1,561,566 | 26,162 | 84,767 | 16,384 | 0/0 |
| Matched | low-high | raw-3-1024 | 1,364,394 | 28,800 | 44,922 | 8,384 | 240/576 |
| Matched | low-high | raw-6-1024 | 1,357,740 | 30,720 | 62,940 | 8,384 | 240/576 |
| Matched | low-high | orbit-6-1024 | 1,408,032 | 30,720 | 113,232 | 8,384 | 30/72 |
| Matched | low-high | orbit-auto-1024 | 1,408,032 | 30,720 | 113,232 | 8,384 | 30/72 |
| Matched | low-high | orbit-auto-256 | 1,403,208 | 30,720 | 108,408 | 2,096 | 30/72 |
| Matched | alternating | fresh | 1,941,840 | 0 | 0 | 0 | 0/0 |
| Matched | alternating | reuse | 1,157,808 | 35,952 | 0 | 0 | 0/0 |
| Matched | alternating | object-4096 | 2,184,538 | 4,075 | 0 | 0 | 0/0 |
| Matched | alternating | lean-half-1024 | 1,694,692 | 22,917 | 251,316 | 16,384 | 0/0 |
| Matched | alternating | separator-6-1024 | 1,782,672 | 9,704 | 38,608 | 16,384 | 0/0 |
| Matched | alternating | sketch-half-1024 | 1,323,122 | 35,673 | 51,706 | 16,384 | 0/0 |
| Matched | alternating | raw-3-1024 | 1,874,148 | 5,226 | 44,058 | 8,384 | 156/576 |
| Matched | alternating | raw-6-1024 | 1,893,476 | 5,632 | 61,428 | 8,384 | 156/576 |
| Matched | alternating | orbit-6-1024 | 1,536,324 | 24,576 | 112,116 | 8,384 | 24/72 |
| Matched | alternating | orbit-auto-1024 | 1,536,324 | 24,576 | 112,116 | 8,384 | 24/72 |
| Matched | alternating | orbit-auto-256 | 1,659,792 | 18,432 | 106,176 | 2,096 | 18/72 |
| Fresh | disjoint | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | disjoint | reuse | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | disjoint | object-4096 | 2,565,106 | 0 | 0 | 0 | 0/0 |
| Fresh | disjoint | lean-half-1024 | 2,561,782 | 0 | 389,002 | 16,384 | 0/0 |
| Fresh | disjoint | separator-6-1024 | 2,217,618 | 0 | 44,838 | 16,384 | 0/0 |
| Fresh | disjoint | sketch-half-1024 | 2,319,458 | 0 | 45,734 | 16,384 | 0/0 |
| Fresh | disjoint | raw-3-1024 | 2,216,190 | 0 | 43,410 | 8,384 | 0/576 |
| Fresh | disjoint | raw-6-1024 | 2,231,760 | 0 | 58,980 | 8,384 | 0/576 |
| Fresh | disjoint | orbit-6-1024 | 2,280,792 | 0 | 108,012 | 8,384 | 0/72 |
| Fresh | disjoint | orbit-auto-1024 | 2,280,792 | 0 | 108,012 | 8,384 | 0/72 |
| Fresh | disjoint | orbit-auto-256 | 2,275,968 | 0 | 103,188 | 2,096 | 0/72 |
| Fresh | paired | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | paired | reuse | 1,145,196 | 47,808 | 0 | 0 | 0/0 |
| Fresh | paired | object-4096 | 1,361,432 | 47,760 | 0 | 0 | 0/0 |
| Fresh | paired | lean-half-1024 | 1,953,980 | 24,890 | 298,722 | 16,384 | 0/0 |
| Fresh | paired | separator-6-1024 | 1,763,212 | 21,407 | 37,145 | 16,384 | 0/0 |
| Fresh | paired | sketch-half-1024 | 2,316,137 | 7,915 | 210,164 | 16,384 | 0/0 |
| Fresh | paired | raw-3-1024 | 2,196,498 | 1,008 | 44,382 | 8,384 | 252/576 |
| Fresh | paired | raw-6-1024 | 1,796,416 | 21,392 | 63,732 | 8,384 | 252/576 |
| Fresh | paired | orbit-6-1024 | 1,395,840 | 42,624 | 114,708 | 8,384 | 36/72 |
| Fresh | paired | orbit-auto-1024 | 1,395,840 | 42,624 | 114,708 | 8,384 | 36/72 |
| Fresh | paired | orbit-auto-256 | 1,391,016 | 42,624 | 109,884 | 2,096 | 36/72 |
| Fresh | common | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | common | reuse | 215,244 | 90,480 | 0 | 0 | 0/0 |
| Fresh | common | object-4096 | 253,862 | 90,464 | 0 | 0 | 0/0 |
| Fresh | common | lean-half-1024 | 296,940 | 89,898 | 60,228 | 16,384 | 0/0 |
| Fresh | common | separator-6-1024 | 1,301,348 | 42,905 | 31,062 | 16,384 | 0/0 |
| Fresh | common | sketch-half-1024 | 397,884 | 89,898 | 60,228 | 16,384 | 0/0 |
| Fresh | common | raw-3-1024 | 478,638 | 81,312 | 47,874 | 8,384 | 528/576 |
| Fresh | common | raw-6-1024 | 606,576 | 78,144 | 68,484 | 8,384 | 528/576 |
| Fresh | common | orbit-6-1024 | 658,380 | 78,144 | 120,288 | 8,384 | 66/72 |
| Fresh | common | orbit-auto-1024 | 658,380 | 78,144 | 120,288 | 8,384 | 66/72 |
| Fresh | common | orbit-auto-256 | 653,556 | 78,144 | 115,464 | 2,096 | 66/72 |
| Fresh | high-low | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | high-low | reuse | 1,292,748 | 40,752 | 0 | 0 | 0/0 |
| Fresh | high-low | object-4096 | 1,527,804 | 40,744 | 0 | 0 | 0/0 |
| Fresh | high-low | lean-half-1024 | 1,556,298 | 40,243 | 246,265 | 16,384 | 0/0 |
| Fresh | high-low | separator-6-1024 | 1,800,655 | 19,511 | 38,309 | 16,384 | 0/0 |
| Fresh | high-low | sketch-half-1024 | 1,467,936 | 40,243 | 56,959 | 16,384 | 0/0 |
| Fresh | high-low | raw-3-1024 | 1,518,894 | 32,640 | 45,282 | 8,384 | 240/576 |
| Fresh | high-low | raw-6-1024 | 1,493,040 | 35,520 | 63,300 | 8,384 | 240/576 |
| Fresh | high-low | orbit-6-1024 | 1,543,332 | 35,520 | 113,592 | 8,384 | 30/72 |
| Fresh | high-low | orbit-auto-1024 | 1,543,332 | 35,520 | 113,592 | 8,384 | 30/72 |
| Fresh | high-low | orbit-auto-256 | 1,538,508 | 35,520 | 108,768 | 2,096 | 30/72 |
| Fresh | low-high | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | low-high | reuse | 1,292,748 | 40,752 | 0 | 0 | 0/0 |
| Fresh | low-high | object-4096 | 1,527,804 | 40,744 | 0 | 0 | 0/0 |
| Fresh | low-high | lean-half-1024 | 2,190,735 | 14,427 | 326,757 | 16,384 | 0/0 |
| Fresh | low-high | separator-6-1024 | 1,800,655 | 19,511 | 38,309 | 16,384 | 0/0 |
| Fresh | low-high | sketch-half-1024 | 1,750,331 | 28,984 | 97,354 | 16,384 | 0/0 |
| Fresh | low-high | raw-3-1024 | 1,518,894 | 32,640 | 45,282 | 8,384 | 240/576 |
| Fresh | low-high | raw-6-1024 | 1,493,040 | 35,520 | 63,300 | 8,384 | 240/576 |
| Fresh | low-high | orbit-6-1024 | 1,543,332 | 35,520 | 113,592 | 8,384 | 30/72 |
| Fresh | low-high | orbit-auto-1024 | 1,543,332 | 35,520 | 113,592 | 8,384 | 30/72 |
| Fresh | low-high | orbit-auto-256 | 1,538,508 | 35,520 | 108,768 | 2,096 | 30/72 |
| Fresh | alternating | fresh | 2,172,780 | 0 | 0 | 0 | 0/0 |
| Fresh | alternating | reuse | 1,292,748 | 40,752 | 0 | 0 | 0/0 |
| Fresh | alternating | object-4096 | 2,396,232 | 6,545 | 0 | 0 | 0/0 |
| Fresh | alternating | lean-half-1024 | 2,012,492 | 21,621 | 301,893 | 16,384 | 0/0 |
| Fresh | alternating | separator-6-1024 | 1,972,030 | 11,747 | 38,737 | 16,384 | 0/0 |
| Fresh | alternating | sketch-half-1024 | 1,467,936 | 40,243 | 56,959 | 16,384 | 0/0 |
| Fresh | alternating | raw-3-1024 | 2,093,448 | 5,826 | 44,418 | 8,384 | 156/576 |
| Fresh | alternating | raw-6-1024 | 2,103,976 | 6,672 | 61,788 | 8,384 | 156/576 |
| Fresh | alternating | orbit-6-1024 | 1,690,824 | 28,416 | 112,476 | 8,384 | 24/72 |
| Fresh | alternating | orbit-auto-1024 | 1,690,824 | 28,416 | 112,476 | 8,384 | 24/72 |
| Fresh | alternating | orbit-auto-256 | 1,833,492 | 21,312 | 106,536 | 2,096 | 18/72 |

The quotient block substantially reduces directory lookups in paired cones. At fresh paired overlap, orbit-auto-256 costs 1,391,016 units versus 2,172,780 fresh and 1,361,432 object-4096, with 2096 retained typed bytes. Its cost advantage over the scalar separator is clear, but full persistent retention still wins. The raw tile at offset 3 beats the quotient layout on common cones: the expensive encoding and the selected boundary can outweigh fewer tag probes. Alternating cones favor the earlier sketch policy. The automatic cut selects the suffix rank threshold, not measured marginal savings, so it is not a generally optimal separator rule.

## Generated fixed schedules

| Split | Policy | Work | Net saving vs fresh | Retained bytes |
|---|---|---:|---:|---:|
| Matched | fresh | 6,071,004 | 0 | 0 |
| Matched | reuse | 6,063,724 | 7,280 | 0 |
| Matched | object-4096 | 7,233,299 | -1,162,295 | 0 |
| Matched | lean-half-1024 | 6,754,477 | -683,473 | 16,384 |
| Matched | separator-6-1024 | 6,087,481 | -16,477 | 16,384 |
| Matched | sketch-half-1024 | 6,099,197 | -28,193 | 16,384 |
| Matched | raw-6-1024 | 6,086,561 | -15,557 | 8,384 |
| Matched | orbit-3-1024 | 6,086,737 | -15,733 | 9,216 |
| Matched | orbit-6-1024 | 6,090,347 | -19,343 | 8,448 |
| Matched | orbit-9-1024 | 6,096,557 | -25,553 | 8,384 |
| Matched | orbit-auto-1024 | 6,090,531 | -19,527 | 8,384 |
| Matched | orbit-auto-256 | 6,085,728 | -14,724 | 2,096 |
| Fresh | fresh | 15,193,864 | 0 | 0 |
| Fresh | reuse | 14,346,016 | 847,848 | 0 |
| Fresh | object-4096 | 17,956,211 | -2,762,347 | 0 |
| Fresh | lean-half-1024 | 16,663,222 | -1,469,358 | 16,384 |
| Fresh | separator-6-1024 | 15,211,161 | -17,297 | 16,384 |
| Fresh | sketch-half-1024 | 15,249,252 | -55,388 | 16,384 |
| Fresh | raw-6-1024 | 15,210,614 | -16,750 | 8,384 |
| Fresh | orbit-3-1024 | 15,210,440 | -16,576 | 9,216 |
| Fresh | orbit-6-1024 | 15,214,468 | -20,604 | 8,448 |
| Fresh | orbit-9-1024 | 15,225,067 | -31,203 | 8,384 |
| Fresh | orbit-auto-1024 | 15,214,989 | -21,125 | 8,384 |
| Fresh | orbit-auto-256 | 15,210,187 | -16,323 | 2,096 |

Every bounded block policy incurs overhead on the generated fixed schedules. The small automatic orbit cache adds only about 0.11% in the fresh generated split. No promotion over cold discovery or unlimited retention.

## Budget-reserved reintegration

Separate experiment: six n=10,15 fixtures per split, same generated roots and five-label incremental arrivals. The state-vector fallback reserve is the parent IX-65/68 session invariant. Policies use the same 24M global cap and 25% probe bound, with admission requiring the contraction quote to fit the remaining slack plus released read reserve. All paid setup and coordinate work enters the probe ledger; incomplete discovery cannot publish. The remaining reserve is preserved after every arrival, and the statevector comparator checks every exact numerator. This is a classical statevector fallback, not physical quantum measurement scheduling.

| Split | Policy | Work | Probe work | State/demand arrivals | Retained bytes |
|---|---|---:|---:|---:|---:|
| Matched | state | 37,215,315 | 0 | 36/0 | 0 |
| Matched | fresh | 7,751,769 | 4,486,286 | 3/33 | 0 |
| Matched | reuse | 7,748,513 | 4,484,337 | 3/33 | 0 |
| Matched | object-4096 | 9,177,896 | 4,845,120 | 3/33 | 0 |
| Matched | separator-6-1024 | 7,768,056 | 4,500,118 | 3/33 | 16,384 |
| Matched | raw-3-1024 | 7,764,706 | 4,495,529 | 3/33 | 8,384 |
| Matched | raw-6-1024 | 7,766,824 | 4,496,456 | 3/33 | 8,384 |
| Matched | raw-9-1024 | 7,770,188 | 4,497,715 | 3/33 | 8,384 |
| Matched | orbit-3-1024 | 7,766,964 | 4,498,345 | 3/33 | 9,216 |
| Matched | orbit-6-1024 | 7,770,525 | 4,501,007 | 3/33 | 8,448 |
| Matched | orbit-9-1024 | 7,775,887 | 4,504,836 | 3/33 | 8,384 |
| Matched | orbit-auto-1024 | 7,770,575 | 4,501,033 | 3/33 | 8,384 |
| Matched | orbit-auto-256 | 7,765,766 | 4,496,206 | 3/33 | 2,096 |
| Fresh | state | 37,215,315 | 0 | 36/0 | 0 |
| Fresh | fresh | 19,032,800 | 5,481,594 | 5/31 | 0 |
| Fresh | reuse | 19,029,156 | 5,479,410 | 5/31 | 0 |
| Fresh | object-4096 | 19,491,632 | 5,335,244 | 5/31 | 0 |
| Fresh | separator-6-1024 | 19,049,090 | 5,495,534 | 5/31 | 16,384 |
| Fresh | raw-3-1024 | 19,045,673 | 5,490,913 | 5/31 | 8,384 |
| Fresh | raw-6-1024 | 19,047,135 | 5,491,531 | 5/31 | 8,384 |
| Fresh | raw-9-1024 | 19,051,166 | 5,493,126 | 5/31 | 8,384 |
| Fresh | orbit-3-1024 | 19,047,959 | 5,493,631 | 5/31 | 9,216 |
| Fresh | orbit-6-1024 | 19,050,570 | 5,495,552 | 5/31 | 8,384 |
| Fresh | orbit-9-1024 | 19,057,373 | 5,500,361 | 5/31 | 8,384 |
| Fresh | orbit-auto-1024 | 19,050,570 | 5,495,552 | 5/31 | 8,384 |
| Fresh | orbit-auto-256 | 19,045,756 | 5,490,726 | 5/31 | 2,096 |

All reserve checks passed. Across these generated sessions, block storage preserves the fresh policy's state/demand counts and stays close in total cost, with small positive overhead. The fixed-schedule result remains the appropriate comparison for isolated cache effects.

## Verification

1,152 fixed sessions, 156 budget-reserved sessions, 70,320 exact observable comparisons including audit, 25,920 fixed ledger and capacity checks, 8,087 cold-cost checks, 936 reserve checks, 156 hybrid session ledger checks, 64 unique orbit coordinates and 5 targeted checks. The audit includes partial basis setup, signed values and bitmap invalidation in a one-block eviction witness.

```sh
p=paper/strategy9/ix69_separator_blocks
for mode in audit matched fresh generated-matched generated-fresh hybrid-matched hybrid-fresh; do
  node "$p/study.js" "$mode" > "/tmp/ix69-$mode.json"
  cmp "/tmp/ix69-$mode.json" "$p/$mode.json"
done
node "$p/verify.js" > /tmp/ix69-summary.json
cmp /tmp/ix69-summary.json "$p/summary.json"
node --expose-gc "$p/timing.js"
```

CPU timing is a separate non-deterministic hosted experiment with two warmups, seven repetitions, rotated policy order and GC outside the timed region. No accelerator runs.

## Next

Use measured marginal cut costs to choose among several separator layers. Consider amortizing orbit coordinates by propagating a compact quotient index directly through contraction, rather than re-encoding every label at the boundary. Test a calibrated cut-selection policy against fixed offset controls and preserve the budget reserve. Keep fresh discovery as the generated-circuit default.

## Archived hosted CPU timings

Executable commit `fc3013d5299a52cf1ab6bfbee3e0fc47ab6a0c14` passed both hosted workflows and the dedicated IX-69 job. [Original hosted timing job](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47962255004/job/147127337267). Linux x64, AMD EPYC 9V74 80-Core Processor, Node v22.23.5, 4 reported logical CPUs. All 700 individual timings are archived in `timing-hosted.json`. All 100 case/policy work and retained-byte totals matched the deterministic fresh receipt, and seven-sample medians were independently recomputed. Two warmups, rotated policy order, explicit GC outside the timer, and exact reference validation after each sample. The timer includes the entire twelve-arrival session. Host scheduling, JIT and GC noise are uncontrolled; no RSS measurement or accelerator timing.

| Qubits | Arrival mode | Policy | Median ms | Min–max ms | Logical work | Retained typed bytes |
|---:|---|---|---:|---:|---:|---:|
| 10 | disjoint | fresh | 3.3576 | 3.0707–4.8245 | 323,640 | 0 |
| 10 | disjoint | reuse | 3.0915 | 2.914–11.4205 | 323,640 | 0 |
| 10 | disjoint | object-4096 | 21.6057 | 15.4715–26.2672 | 381,453 | 0 |
| 10 | disjoint | lean-half-1024 | 13.468 | 9.6614–27.3268 | 380,658 | 16,384 |
| 10 | disjoint | separator-6-1024 | 4.5645 | 3.8184–20.6405 | 331,059 | 16,384 |
| 10 | disjoint | sketch-half-1024 | 4.2291 | 3.9532–8.8394 | 347,282 | 16,384 |
| 10 | disjoint | raw-3-1024 | 3.595 | 3.2536–18.934 | 330,815 | 8,384 |
| 10 | disjoint | raw-6-1024 | 6.2626 | 3.4355–20.2911 | 333,410 | 8,384 |
| 10 | disjoint | orbit-6-1024 | 4.1527 | 3.4795–21.5647 | 341,582 | 8,384 |
| 10 | disjoint | orbit-auto-256 | 3.9976 | 3.389–18.5598 | 340,778 | 2,096 |
| 10 | paired | fresh | 3.4399 | 3.1361–7.4128 | 323,640 | 0 |
| 10 | paired | reuse | 4.7709 | 1.761–9.7682 | 171,576 | 0 |
| 10 | paired | object-4096 | 10.6501 | 2.8871–15.7474 | 203,630 | 0 |
| 10 | paired | lean-half-1024 | 11.1227 | 6.944–20.4824 | 298,361 | 16,384 |
| 10 | paired | separator-6-1024 | 3.9224 | 3.0828–12.5728 | 289,507 | 16,384 |
| 10 | paired | sketch-half-1024 | 4.3985 | 3.8659–7.1439 | 346,549 | 16,384 |
| 10 | paired | raw-3-1024 | 4.0891 | 3.4216–9.9446 | 327,533 | 8,384 |
| 10 | paired | raw-6-1024 | 3.846 | 2.9349–15.4067 | 280,618 | 8,384 |
| 10 | paired | orbit-6-1024 | 4.6522 | 3.2908–9.7658 | 213,290 | 8,384 |
| 10 | paired | orbit-auto-256 | 4.8427 | 2.1772–12.8858 | 212,486 | 2,096 |
| 10 | common | fresh | 3.1416 | 3.0373–14.2116 | 323,640 | 0 |
| 10 | common | reuse | 0.6203 | 0.4893–1.9814 | 32,584 | 0 |
| 10 | common | object-4096 | 1.5739 | 0.8805–3.205 | 38,390 | 0 |
| 10 | common | lean-half-1024 | 2.2246 | 0.9001–2.8006 | 43,886 | 16,384 |
| 10 | common | separator-6-1024 | 7.8125 | 2.4982–15.0845 | 248,864 | 16,384 |
| 10 | common | sketch-half-1024 | 2.9971 | 2.1923–4.0819 | 60,710 | 16,384 |
| 10 | common | raw-3-1024 | 2.7506 | 0.9555–4.7289 | 73,223 | 8,384 |
| 10 | common | raw-6-1024 | 3.3189 | 2.5695–5.0321 | 97,746 | 8,384 |
| 10 | common | orbit-6-1024 | 2.5091 | 1.7046–5.6642 | 106,380 | 8,384 |
| 10 | common | orbit-auto-256 | 2.7353 | 1.2779–6.365 | 105,576 | 2,096 |
| 10 | low-high | fresh | 3.4577 | 3.0458–12.4253 | 323,640 | 0 |
| 10 | low-high | reuse | 2.0218 | 1.8631–6.7084 | 192,968 | 0 |
| 10 | low-high | object-4096 | 6.8449 | 3.6406–15.9899 | 227,736 | 0 |
| 10 | low-high | lean-half-1024 | 12.0439 | 3.9443–19.7765 | 340,192 | 16,384 |
| 10 | low-high | separator-6-1024 | 3.2828 | 3.0448–11.5872 | 293,658 | 16,384 |
| 10 | low-high | sketch-half-1024 | 3.0103 | 2.7845–9.9391 | 250,986 | 16,384 |
| 10 | low-high | raw-3-1024 | 2.8814 | 2.2883–6.8054 | 227,399 | 8,384 |
| 10 | low-high | raw-6-1024 | 2.7954 | 2.266–14.2705 | 226,290 | 8,384 |
| 10 | low-high | orbit-6-1024 | 2.5054 | 2.3408–12.7929 | 234,672 | 8,384 |
| 10 | low-high | orbit-auto-256 | 2.7358 | 2.3768–4.9192 | 233,868 | 2,096 |
| 10 | alternating | fresh | 3.3044 | 3.0707–4.97 | 323,640 | 0 |
| 10 | alternating | reuse | 4.864 | 1.8119–7.2453 | 192,968 | 0 |
| 10 | alternating | object-4096 | 17.0279 | 12.7911–21.8792 | 378,036 | 0 |
| 10 | alternating | lean-half-1024 | 8.5191 | 5.9694–18.2838 | 288,082 | 16,384 |
| 10 | alternating | separator-6-1024 | 4.9643 | 3.0864–8.0429 | 305,823 | 16,384 |
| 10 | alternating | sketch-half-1024 | 2.4953 | 2.4291–3.0071 | 219,902 | 16,384 |
| 10 | alternating | raw-3-1024 | 3.4199 | 3.1048–16.0908 | 319,014 | 8,384 |
| 10 | alternating | raw-6-1024 | 7.5015 | 3.1761–17.3862 | 326,502 | 8,384 |
| 10 | alternating | orbit-6-1024 | 10.4617 | 2.923–14.6581 | 256,054 | 8,384 |
| 10 | alternating | orbit-auto-256 | 5.9065 | 2.838–13.6683 | 276,632 | 2,096 |
| 15 | disjoint | fresh | 3.7365 | 3.5479–6.8019 | 400,620 | 0 |
| 15 | disjoint | reuse | 3.7311 | 3.5175–7.3425 | 400,620 | 0 |
| 15 | disjoint | object-4096 | 6.5946 | 6.3212–17.4976 | 473,580 | 0 |
| 15 | disjoint | lean-half-1024 | 7.8611 | 6.8512–10.45 | 473,493 | 16,384 |
| 15 | disjoint | separator-6-1024 | 7.4428 | 4.0133–10.0417 | 408,139 | 16,384 |
| 15 | disjoint | sketch-half-1024 | 6.4504 | 4.0533–8.243 | 425,842 | 16,384 |
| 15 | disjoint | raw-3-1024 | 4.266 | 3.892–8.4497 | 407,915 | 8,384 |
| 15 | disjoint | raw-6-1024 | 4.5001 | 3.8853–9.4222 | 410,510 | 8,384 |
| 15 | disjoint | orbit-6-1024 | 4.5367 | 3.9549–10.6508 | 418,682 | 8,384 |
| 15 | disjoint | orbit-auto-256 | 5.1913 | 3.9457–8.6612 | 417,878 | 2,096 |
| 15 | paired | fresh | 6.2996 | 3.6937–22.2169 | 400,620 | 0 |
| 15 | paired | reuse | 4.7757 | 2.2944–6.3269 | 210,156 | 0 |
| 15 | paired | object-4096 | 8.3281 | 3.4878–16.1387 | 249,678 | 0 |
| 15 | paired | lean-half-1024 | 11.9899 | 7.911–22.6708 | 366,297 | 16,384 |
| 15 | paired | separator-6-1024 | 3.5139 | 3.423–8.4632 | 346,684 | 16,384 |
| 15 | paired | sketch-half-1024 | 5.7021 | 4.7498–8.6461 | 425,682 | 16,384 |
| 15 | paired | raw-3-1024 | 4.1702 | 3.7226–15.1303 | 404,633 | 8,384 |
| 15 | paired | raw-6-1024 | 7.6539 | 3.2511–19.924 | 344,918 | 8,384 |
| 15 | paired | orbit-6-1024 | 4.7409 | 2.4825–14.614 | 251,990 | 8,384 |
| 15 | paired | orbit-auto-256 | 2.8636 | 2.5391–7.8188 | 251,186 | 2,096 |
| 15 | common | fresh | 4.8844 | 3.5994–10.7776 | 400,620 | 0 |
| 15 | common | reuse | 0.8594 | 0.5361–1.4819 | 39,164 | 0 |
| 15 | common | object-4096 | 1.5235 | 1.2771–3.2854 | 46,060 | 0 |
| 15 | common | lean-half-1024 | 2.1981 | 1.5378–3.6025 | 52,445 | 16,384 |
| 15 | common | separator-6-1024 | 10.6913 | 6.0793–19.6829 | 329,892 | 16,384 |
| 15 | common | sketch-half-1024 | 2.4112 | 1.741–5.443 | 69,269 | 16,384 |
| 15 | common | raw-3-1024 | 2.7948 | 1.4606–6.1043 | 86,323 | 8,384 |
| 15 | common | raw-6-1024 | 3.3065 | 1.6486–7.2134 | 104,446 | 8,384 |
| 15 | common | orbit-6-1024 | 2.9041 | 1.4386–3.6536 | 113,080 | 8,384 |
| 15 | common | orbit-auto-256 | 2.2243 | 1.2782–3.9248 | 112,276 | 2,096 |
| 15 | low-high | fresh | 4.6632 | 3.5724–11.1303 | 400,620 | 0 |
| 15 | low-high | reuse | 2.3044 | 2.2094–3.7651 | 237,948 | 0 |
| 15 | low-high | object-4096 | 9.1273 | 3.985–12.0601 | 281,456 | 0 |
| 15 | low-high | lean-half-1024 | 14.328 | 8.4037–21.5633 | 426,834 | 16,384 |
| 15 | low-high | separator-6-1024 | 10.2254 | 3.7362–17.7239 | 372,531 | 16,384 |
| 15 | low-high | sketch-half-1024 | 4.2572 | 3.3174–7.0544 | 310,399 | 16,384 |
| 15 | low-high | raw-3-1024 | 2.8669 | 2.6648–3.1783 | 278,899 | 8,384 |
| 15 | low-high | raw-6-1024 | 3.1374 | 2.676–5.6815 | 271,390 | 8,384 |
| 15 | low-high | orbit-6-1024 | 3.1861 | 2.9348–12.9832 | 279,772 | 8,384 |
| 15 | low-high | orbit-auto-256 | 8.6305 | 2.7188–16.1607 | 278,968 | 2,096 |
| 15 | alternating | fresh | 3.8504 | 3.6169–5.83 | 400,620 | 0 |
| 15 | alternating | reuse | 4.9023 | 2.213–7.2278 | 237,948 | 0 |
| 15 | alternating | object-4096 | 13.6852 | 6.3078–26.6227 | 463,512 | 0 |
| 15 | alternating | lean-half-1024 | 8.6672 | 5.6082–23.003 | 367,620 | 16,384 |
| 15 | alternating | separator-6-1024 | 5.0621 | 3.6905–10.1871 | 384,903 | 16,384 |
| 15 | alternating | sketch-half-1024 | 3.0185 | 2.8791–5.0384 | 266,662 | 16,384 |
| 15 | alternating | raw-3-1024 | 4.228 | 3.8119–7.6246 | 396,114 | 8,384 |
| 15 | alternating | raw-6-1024 | 7.3455 | 4.0165–23.1474 | 403,602 | 8,384 |
| 15 | alternating | orbit-6-1024 | 4.8495 | 3.1311–16.2753 | 307,554 | 8,384 |
| 15 | alternating | orbit-auto-256 | 4.8585 | 3.2442–19.7838 | 334,532 | 2,096 |

The 15-qubit paired-cone case has a favorable median for the small orbit block: 2.8636 ms versus 6.2996 ms fresh, 3.5139 ms scalar separator and 8.3281 ms object-4096. The 10-qubit paired case reverses the comparison against fresh (4.8427 versus 3.4399 ms). Common cones still favor the unbounded journal or object cache. Thus the new packed representation is a memory-constrained candidate for structured overlap; the timings do not support a universal CPU speedup or a cross-host comparison with earlier IX-68 timing runs. No physical quantum-device calls or TPU/GPU runs occurred. The offset choices, maximum rank, block size, direct-map hash, and traffic weights are experimental. The initial parent-source transformation failed before committing any changes; the corrected implementation and all archived receipts passed replay. The basis construction and grouped-index costs are included in the work ledger, but the logical model is not a measured instruction or memory bandwidth model.
