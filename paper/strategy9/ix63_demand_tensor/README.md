# IX-63: Demand-restricted compact Pauli batches and exact statevector baseline

Parent IX-62 at 272da352b54052a6a7f4cf5efc0c8e2469ee12cd. CPU-only deterministic JavaScript, no QPU seconds.

## Compact reachability and exact forward batches

For each predetermined cohort of requested final Pauli labels, work backward, deduplicating each layer's nonzero recurrence dependencies in a Map. Each output row has at most two child indices. Use two Uint32 index arrays (sentinel for absent edge) and an Int8 recurrence/sign array, nine typed bytes per planned output row. The backward pass builds descriptors, not values. Start the forward pass on the I/Z-only initial boundary with exact 0/1 values. Evaluate compact layer batches by indexed gathers and integer multiply-adds; free logically live descriptor and previous-value buffers once their layer is consumed. Retain the cohort's final vector. Distinct cohorts do not share dependency descriptors or values. Cohort sizes 1, 5, 30 isolate the width/reuse tradeoff. Cohorts and circuit roster are known before any shots; no truth-based demand selection.

Use Float64 exact integer arithmetic with a denominator product bound of 2^53-1, or BigInt64Array storage with a bound of 2^63-1 and arbitrary-precision intermediate arithmetic. Integer coefficient identity and numerator norm are checked. The recurrence and exact arithmetic argument are inherited from IX-62. The plan is genuinely demand-sized rather than allocated at 4^n, but the retained sum of per-layer descriptors may exceed a dense-addressed table. Typed byte peaks exclude JavaScript objects, Map overhead, allocator fragmentation, GC-retained arrays and outer residual storage; discovery labels and Map entries are tracked as separate logical metadata entries. No runtime memory peak claim.

## Exact integer statevector comparator

For a rational Pauli rotation (c,s,d), choose a:b=(d+c):s reduced by their gcd, using a=0,b=1 if c=-d and s=0. Then the gate is (aI-ibG)/sqrt(a^2+b^2), up to global phase. Store Gaussian-integer amplitude numerators in two BigInt64Arrays, with common squared normalization N equal to the product of a^2+b^2. Apply disjoint basis-index pairs in place (or diagonal updates when the X mask is zero), using exact BigInt intermediate arithmetic. Require N<=(2^63-1)^2 before allocation, so each stored component lies in range. The total normalization is exact since G is Hermitian and G^2=I. Expectation numerators are exact integer inner products. Divide by N and convert to the registered Pauli denominator D by checking exact divisibility of numerator*D by N. This provides an independent full-state algorithm without a floating-point tolerance in the exact certificate. A separate floating statevector checks numerical agreement only; its tolerance is not used as a deterministic certificate.

State preparation and each observable read are interruptible. Two typed amplitude arrays cost 16*2^n bytes, plus a small per-observable partial-sum map and gate metadata. The state read currently scans all basis indices, including both partners of non-diagonal pairs; faster implementations can exploit that symmetry or group observables. It is an optimized-in-storage exact comparator for these circuits, not a claim to match a production numerical statevector simulator.

## Meter and hybrid integration

Both engines use the same outer IX-62 residual and quantum reserve logic. The full circuit is the cut, so each request corresponds to its original observable. Demand and state preparation stages persist across purchases. On interruption the full unresolved coefficient returns to the residual frontier. Exact values are published only on completion; each scalar publication charges a lookup. Whole ready cohorts are not broadcast automatically to all query boxes. Conservative quotes are clipped by the cap-scaled bounded allowance. The caller's observable ID is passed to the quote so completed jobs can use a scalar price. All graph traffic is included in the inherited cost ledger.

Demand discovery: one row visit, one label read, three descriptor writes, and three prepaid lookup/insertion/append slots per possible child; charge descriptor zero initialization, value-buffer zero initialization, leaf read/write, layer transitions and cohort metadata. Forward evaluation: one row visit plus three descriptor reads, one output write and one slot for each actual gather. State: one updated amplitude-lane visit, four scalar read/write slots per lane, one scan slot per basis index and layer transition; charge initialization and read-job setup/finish, one expectation-lane visit and four read slots per basis index. These are explicit logical work weights, not measured instructions, bandwidth, joules or seconds. Prepaid unused slots remain charged, while JS allocation, gate phase calculations, quote/planner overhead, BigInt operations and instrumentation cost are not separately priced. Free-traffic arms are optimistic sensitivity tests. No device offload or measured transfer exists.

## Online results

Fourteen arms at three classical work prices. Six historical roots, three noise scenarios; twelve matched IX-62 roots 48--59 and twelve new roots 60--71, known 8% depolarization. Deterministic continuation of the circuit generator, not a hidden confirmation split. Multipliers 64/256/1024, batches and fee assumptions chosen experimentally.

### Matched roots

| Work price | Arm | Combined cost (shots) | Simulated shots | Visits | Graph/array ops | Peak typed bytes | Demand/state terms ready |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1/16 | isolated | 43865.5 | 36992 | 85740 | 0 | 0 | 0 |
| 1/16 | packed-1024 | 87197.25 | 63744 | 46322 | 314834 | 81920 | 0 |
| 1/16 | packed-64-free | 30480.625 | 26752 | 47636 | 314976 | 81920 | 0 |
| 1/16 | demand-1-256 | 205520.5 | 187904 | 24753 | 256575 | 19116 | 114 |
| 1/16 | demand-5-256 | 246873.875 | 228736 | 26281 | 263231 | 22643 | 80 |
| 1/16 | demand-30-256 | 277330.6875 | 259072 | 26573 | 264979 | 23787 | 120 |
| 1/16 | demand-5-1024 | 225266.125 | 177152 | 70302 | 699058 | 78129 | 185 |
| 1/16 | demand-30-1024 | 243379.0625 | 192000 | 78644 | 742914 | 79929 | 240 |
| 1/16 | demand-5-free | 118486 | 109184 | 148550 | 1445847 | 235754 | 240 |
| 1/16 | demand-30-free | 133701.625 | 124672 | 144184 | 1430499 | 242388 | 240 |
| 1/16 | state-64 | 84661.125 | 71680 | 36480 | 169448 | 1024 | 246 |
| 1/16 | state-256 | 104423.625 | 91648 | 36096 | 167804 | 1024 | 240 |
| 1/16 | state-1024 | 24329.125 | 9728 | 41920 | 191305 | 1024 | 331 |
| 1/16 | state-free | 5247 | 2560 | 42944 | 195441 | 1024 | 347 |
| 16/16 | isolated | 172646 | 143360 | 24414 | 0 | 0 | 0 |
| 16/16 | packed-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | packed-64-free | 167706 | 131456 | 32972 | 315140 | 81920 | 0 |
| 16/16 | demand-1-256 | 297637 | 292864 | 424 | 4340 | 2260 | 1 |
| 16/16 | demand-5-256 | 301052 | 294912 | 580 | 5548 | 2448 | 0 |
| 16/16 | demand-30-256 | 301061 | 294912 | 525 | 5612 | 2502 | 0 |
| 16/16 | demand-5-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | demand-30-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | demand-5-free | 296290 | 292864 | 3420 | 35652 | 30742 | 5 |
| 16/16 | demand-30-free | 281820 | 276480 | 5330 | 52293 | 29727 | 30 |
| 16/16 | state-64 | 354341 | 280576 | 11878 | 61306 | 1024 | 1 |
| 16/16 | state-256 | 301056 | 294912 | 976 | 5156 | 1024 | 0 |
| 16/16 | state-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | state-free | 280326 | 275328 | 4992 | 23998 | 1024 | 21 |
| 64/16 | isolated | 230336 | 190464 | 8936 | 0 | 0 | 0 |
| 64/16 | packed-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | packed-64-free | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-1-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-5-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-30-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-5-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-30-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-5-free | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-30-free | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | state-64 | 297964 | 294912 | 104 | 653 | 1024 | 0 |
| 64/16 | state-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | state-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | state-free | 294912 | 294912 | 0 | 0 | 0 | 0 |

### New roots

| Work price | Arm | Combined cost (shots) | Simulated shots | Visits | Graph/array ops | Peak typed bytes | Demand/state terms ready |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1/16 | isolated | 49173.1875 | 41472 | 94093 | 0 | 0 | 0 |
| 1/16 | packed-1024 | 91271.3125 | 67072 | 50073 | 319686 | 81920 | 0 |
| 1/16 | packed-64-free | 33568.0625 | 29440 | 51443 | 319862 | 81920 | 0 |
| 1/16 | demand-1-256 | 203286.125 | 185088 | 25665 | 264955 | 19332 | 110 |
| 1/16 | demand-5-256 | 243351.375 | 225280 | 26166 | 262277 | 25591 | 85 |
| 1/16 | demand-30-256 | 283194.75 | 264832 | 26521 | 266687 | 28170 | 90 |
| 1/16 | demand-5-1024 | 208916.75 | 160768 | 71928 | 697963 | 79416 | 215 |
| 1/16 | demand-30-1024 | 234983.875 | 185344 | 75520 | 718217 | 82701 | 210 |
| 1/16 | demand-5-free | 114955.375 | 106112 | 141242 | 1405620 | 238746 | 245 |
| 1/16 | demand-30-free | 127508 | 118656 | 141340 | 1427206 | 236430 | 240 |
| 1/16 | state-64 | 87181.0625 | 74240 | 36352 | 168941 | 1024 | 244 |
| 1/16 | state-256 | 103736.8125 | 90880 | 36352 | 168841 | 1024 | 244 |
| 1/16 | state-1024 | 25292.1875 | 10752 | 41728 | 190527 | 1024 | 328 |
| 1/16 | state-free | 5243 | 2560 | 42880 | 195182 | 1024 | 346 |
| 16/16 | isolated | 170565 | 140032 | 24923 | 0 | 0 | 0 |
| 16/16 | packed-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | packed-64-free | 176893 | 139392 | 33781 | 320064 | 81920 | 0 |
| 16/16 | demand-1-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | demand-5-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | demand-30-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | demand-5-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | demand-30-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | demand-5-free | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | demand-30-free | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | state-64 | 359957 | 286720 | 11782 | 60879 | 1024 | 0 |
| 16/16 | state-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | state-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 16/16 | state-free | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | isolated | 232248 | 193536 | 8652 | 0 | 0 | 0 |
| 64/16 | packed-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | packed-64-free | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-1-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-5-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-30-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-5-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-30-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-5-free | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | demand-30-free | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | state-64 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | state-256 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | state-1024 | 294912 | 294912 | 0 | 0 | 0 | 0 |
| 64/16 | state-free | 294912 | 294912 | 0 | 0 | 0 | 0 |

The exact statevector-1024 engine reduces low-price charged expenditure on new roots from 49,173.1875 to 25,292.1875 shot equivalents; the free-traffic state engine reaches 5,243. Demand-restricted arms lose to the statevector and IX-58 at all tested prices. At higher prices the inherited reserve and conservative gain/quote policy often prefers quantum-only or limited unsuccessful preparations. Thus IX-58 is still a useful default for higher classical prices; at six qubits the statevector is the new low-price reference, and a controller with a whole-state buy and cohort publication is a missing strong baseline.

## Scaling study

Three circuit kinds, 30 fixed labels per root, n=4,6,8,10,12,15, full exact classical evaluation and publication. The n=6 roster is the original; other dimensions use fixed single-site and deterministic pseudorandom Pauli labels. Each arm has a 24,000,000 logical-work cap; incomplete arms report completed terms and incurred cost in scale.json. Packed IX-62 is capped at n=10 by its existing implementation. Compare completed exact values to independent Gaussian-integer statevector values wherever available and every completed value to the floating statevector at tolerance 1e-10 (diagnostic only).

| Qubits | Root | State work | Demand-1 work | Demand-5 work | Demand-30 work | Packed work | Peak typed bytes, same arm order |
|---:|---:|---:|---:|---:|---:|---:|---|
| 4 | 0 | 3,911 | 30,650 | 27,081 | 22,330 | 5,302 | 256 / 1,807 / 3,858 / 12,672 / 5,120 |
| 4 | 1 | 4,687 | 126,159 | 106,357 | 56,945 | 11,720 | 256 / 5,165 / 12,935 / 30,589 / 5,120 |
| 4 | 2 | 6,336 | 1,691,277 | 583,954 | 143,864 | 33,078 | 256 / 41,613 / 55,901 / 71,634 / 5,120 |
| 6 | 0 | 16,009 | 20,191 | 18,991 | 18,741 | 28,158 | 1,024 / 1,189 / 2,843 / 10,127 / 81,920 |
| 6 | 1 | 19,089 | 61,899 | 60,123 | 57,761 | 50,998 | 1,024 / 3,255 / 9,093 / 31,851 / 81,920 |
| 6 | 2 | 25,634 | 1,817,803 | 1,477,042 | 862,626 | 319,244 | 1,024 / 119,469 / 297,214 / 449,074 / 81,920 |
| 8 | 0 | 66,699 | 32,997 | 31,323 | 31,043 | 313,666 | 4,096 / 1,801 / 4,907 / 17,107 / 1,310,720 |
| 8 | 1 | 78,995 | 84,136 | 78,717 | 78,317 | 446,674 | 4,096 / 9,237 / 17,063 / 42,905 / 1,310,720 |
| 8 | 2 | 105,124 | 1,680,804 | 1,675,167 | 1,644,664 | 1,109,788 | 4,096 / 127,364 / 314,488 / 899,230 / 1,310,720 |
| 10 | 0 | 278,669 | 28,678 | 26,708 | 26,398 | 4,401,734 | 16,384 / 2,025 / 4,027 / 14,160 / 20,971,520 |
| 10 | 1 | 327,829 | 240,546 | 237,515 | 235,985 | 4,838,294 | 16,384 / 31,285 / 49,127 / 128,609 / 20,971,520 |
| 10 | 2 | 432,294 | 3,093,700 | 3,062,176 | 3,059,976 | 12,209,724 | 16,384 / 377,729 / 668,036 / 1,627,237 / 20,971,520 |
| 12 | 0 | 1,163,407 | 38,597 | 35,585 | 34,458 | dimension limit | 65,536 / 2,281 / 6,357 / 18,408 / – |
| 12 | 1 | 1,360,023 | 154,266 | 152,058 | 150,764 | dimension limit | 65,536 / 11,575 / 32,583 / 81,318 / – |
| 12 | 2 | 1,777,832 | 6,511,596 | 6,494,353 | 6,493,638 | dimension limit | 65,536 / 672,289 / 1,381,723 / 3,480,536 / – |
| 15 | 0 | 9,896,082 | 48,317 | 46,469 | 46,084 | dimension limit | 524,288 / 2,629 / 6,715 / 24,336 / – |
| 15 | 1 | 11,468,954 | 232,052 | 228,614 | 228,109 | dimension limit | 524,288 / 22,581 / 67,647 / 121,680 / – |
| 15 | 2 | 14,811,307 | 27/30 | 25/30 | 0/30 | dimension limit | 524,288 / 7,374,333 / 10,211,281 / 13,858,295 / – |

1942 exact cross-engine comparisons, 2482 floating diagnostic comparisons, 84 accounting reconciliations and 2137 cap checks. Memory columns show only backing stores, not total RSS. Demand planning reduces allocation for narrow cones and can be more costly than the statevector at low n or wide cones. At larger n and sparse reachable cones the compact representation is useful, subject to the explicit work cap and integer guard. No extrapolation to Shor or arbitrary hard quantum circuits.

## Verification and reproduction

1764 controller runs, 31752 certified and covered queries, 152254 independent trace checks, 23882 purchase quote checks, 23882 classical containment checks, 105588 online checks. 81 aggregate fields reproduce archived IX-62 results. Targeted audit: 450 exact packed-reference comparisons, 23982 micro-budget checks, 180 parent-field comparisons, 35 additional checks. All replay receipts use corrected parent implementation; no existing experiment source was changed.

    p=paper/strategy9/ix63_demand_tensor
    node "$p/online.js" audit > /tmp/ix63-audit.json
    cmp /tmp/ix63-audit.json "$p/audit.json"
    node "$p/online.js" > /tmp/ix63-dev.json
    cmp /tmp/ix63-dev.json "$p/dev.json"
    node "$p/online.js" matched > /tmp/ix63-matched.json
    cmp /tmp/ix63-matched.json "$p/matched.json"
    node "$p/online.js" fresh > /tmp/ix63-fresh.json
    cmp /tmp/ix63-fresh.json "$p/fresh.json"
    node "$p/scale.js" > /tmp/ix63-scale.json
    cmp /tmp/ix63-scale.json "$p/scale.json"

Optional machine-dependent timing harness (not run on the target host):

    node "$p/bench.js" 8 5 1 > /tmp/ix63-local-timing.json

No AGENTS.md in the parent tree. No QPU/TPU/GPU run. No Lean proof. A next experiment should buy a shared state or compact plan once, publish all newly available scalar certificates in one action, use measured traffic costs, and compare demand-restricted kernels on genuinely sparse cones against statevector and tensor-network references.
