# TG-12: prefix-safe partial acquisition and cheap proportional guard

**Verdict: SHARP_SEPARABLE_EXTENSION; NONSEPARABLE_PREFIX_CAP_PASS; TIMING_GATE_FAIL.** The mathematical cap and the cheap guard pass their respective checks. The new staged controller loses 15.69% aggregate wall time versus lazy support acquisition. Retain lazy as the strongest fixed baseline.

Parent [TG-11](https://github.com/patrickdugan/hybrid-notebook/tree/076b1a316581f5ee00cf6ba92da6d8f6dca9801c/paper/strategy9/tensor_geometry_interface/tg11). [Protocol frozen](https://github.com/patrickdugan/hybrid-notebook/blob/8aeb34d50c9d6fdb15491e1130b0b63e9c35b466/paper/strategy9/tensor_geometry_interface/tg12/PROTOCOL.md) and [source committed](https://github.com/patrickdugan/hybrid-notebook/blob/d437d53414b4a85b8f88eb9c3bf59d46376ae17e/paper/strategy9/tensor_geometry_interface/tg12/tg12.js) before execution. No applicable AGENTS.md found at ancestor paths. Generic synthetic signed-shift scalar contraction only, no cryptographic workload, arbitrary-circuit simulation, GPU or QPU.

## 1. Sharp extension of IX-49 for separable resources

At each prefix let j index independent permanently acquirable resources, with fixed nonnegative build prices B_j. Each stage reveals nonnegative forward and acquired service prices F_ij,G_ij. Define L_j=sum_i F_ij, C_j=sum_i min(F_ij,G_ij), R_j=sum_i max(F_ij-G_ij,0). There are no coupled build discounts, capacity constraints, evictions, unpriced operations or interactions between service prices of different resources.

For each resource, run the IX-49 threshold independently: acquire on a positive-rent stage when R_j>=B_j and B_j<=r_ij+rho L_j, with r_ij=max(F_ij-G_ij,0). After acquisition choose min(F_ij,G_ij). The original proof gives A_j<=(1+rho)L_j, and for rho>0, A_j-C_j<=max(2,1+1/rho)min(B_j,R_j). Offline optimum for a prefix is C_j+min(B_j,R_j): acquisition is permanent and any offline purchase can move to the first stage, since cheaper service remains optional.

Under separability the offline optimum is the sum of those individual optima. Summing inequalities proves a global cap A<=(1+rho)L and the same competitive factor on excess A-C, relative to sum_j min(B_j,R_j). The single-resource lower-bound family from IX-49 is included, so the factor remains sharp uniformly over the class with any number of independent resources and arbitrary nonnegative prices. This is deterministic, pathwise and prefix-wise. At rho=0 the single-resource counterexample precludes a finite universal excess factor. The summed cap may be stricter than a pooled-budget policy on a particular instance; no claim of instance-optimal pooled allocation.

Exhaustive finite audit: two resources, nine build-price pairs from {0,1,4}, four price pairs per resource, three stages and four caps {0,1/4,1,2}. 147456 sequences, 442368 joint prefixes and 2101248 recorded logical comparisons. Both local and global caps, the offline lower bound and positive-cap competitive inequality hold. The finite sample's maximum observed excess ratio is 2, not a tight asymptotic lower-bound experiment.

## 2. Complementarity and a general prefix-safe admission guard

For a whole query requiring both resources, let service cost be 1 unless both are acquired, then 0. Each acquisition costs 1. At the empty state each singleton has zero immediate marginal rent. A threshold accumulating only those singleton marginal rents never buys either. After t repetitions it spends t, while the uncapped offline optimum pays min(t,2). The ratio is unbounded as t increases. This counterexample concerns that particular marginal-rent rule; it is not an impossibility theorem for all nonseparable online controllers.

A generic prefix guard is still possible. Suppose current cumulative charged spend A and forward comparator L satisfy A<=(1+rho)L. The next representative request has known forward cost F>=0. Set L'=L+F. Forward is feasible since A+F<=(1+rho)L'. A planner with known cost P>=0 may execute when A+F+P<=(1+rho)L'. Having paid P, consider any feasible acquisition/service transition with quoted incremental total Q>=0. Accept it only if A+P+Q<=(1+rho)L'; otherwise serve forward. If planning is disallowed serve forward without paying P. Every branch preserves the cap; induction gives all prefixes. When cached service is available without planning, a service quote no larger than F also preserves it. Invalidation restarts the ledger; summing capped epochs preserves the global inequality. This proof is independent of how candidate transitions are proposed. It requires known complete prices in the defined model. It gives no competitive factor for the proposed nonseparable heuristic, nor a guarantee on actual elapsed time unless every operation has a valid cost bound in those units.

The separate small AND-support audit checks 102400 sequences, 307200 prefixes (two resources, costs 0..4, caps in quarter increments 0..1, nonnegative service and optional planner fees, all frozen length-three encoded demand/price combinations). Every cap holds. This finite audit exercises the generic guard, not every implementation path of the integrated staged policy; the latter has its own checks.

## 3. Integrated policy and new workload controls

The archived IX kernel computes exact integer centers and directed interval bounds. For each current batch the cheap proportional guard compares sorted sparse supports and exact coefficient cross-products using the first nonzero coefficient. For a representative a and proportional b, the scalar ratio is b_first/a_first. Scale midpoint by that signed ratio and radius by its absolute value, with exact BigInt divisions checked. In this bounded fixture the Number cross-products are exact. Grouping and memo arms preserve the original forward radius. Cached service uses the inherited conservative enclosure; it must contain the forward interval and satisfy the original normalized radius limit of 0.005. Nonproportional linear dependencies can permit center reuse, but do not generally imply linear combinations of tight radii.

The staged arm processes representative queries with F,G,B from the historical IX-47/48 structural quote functions. It reserves P=4*l+4 (l nonzero query entries) if planning plus fallback fits a 1.25x prefix cap. Scan missing support, distribute floor(max(F-G,0)/l) to each missing coordinate's credit; offer a partial purchase when its cost is covered by current rent or accumulated missing credits. Offer a full purchase when accumulated full rent reaches B. Choose the cheapest currently proposed acquisition+service price that fits the cap, else forward. Full purchase charges the full price even if previous partials are discarded. Credit attribution is a heuristic; full and partial quotes are alternative actions, not separate independent rent guarantees. Grouping, scaling and other common/unpriced work are outside the structural ledger, but included in measured wall. This is a cap relative to grouped representative forward quotes. The numerical cap is not a CPU or all-in wall bound.

Fresh seeds 120601 and 120602; dimensions 128,512; seven shapes dense, sparse, churn, proportional, repeat, dependent, mixed; 16 batches of four queries per case. Dense/sparse stable; churn replaces f every batch; mixed resets each four batches. f magnitude <=15, h <=45. Proportional generates a new primitive per batch, repeat reuses a primitive through the epoch. The dependent control uses a,b,a+b,a-b with anchor coordinates (1,0),(0,1) for a,b, so every one of 64 dependent batches has rational rank exactly 2 while containing four pairwise nonproportional rows. This is a constructive counterexample to extrapolating TG-11's min(primitive count, support) equality outside its audited roster. The integrated timing intentionally does not use a general rank decoder; no rank-aware speedup claimed for the dependent family. Fixture materialized once inside each timed solver; only current event and retained state used for policy.

Eight arms: ordinary forward, string-key grouping, cross-product guard, persistent memo, eager full, lazy support/full quote, batch key dispatcher, staged. Eager performs a support scan before full acquisition; dispatcher continues grouping after full acquisition. These are the frozen implementations, not optimized lower bounds or byte-identical copies of TG-11. The timing includes basis construction, generation, group/plan work, acquisition, service and retained outputs. Oracle solve, outer comparisons and digest, process startup/exit and serialization are outside timing. Node v22.16.0 Linux Intel Xeon Platinum 8573C; CPU0 affinity; 28 cases x8 arms x3 repetitions, separate process per dimension, seeded shuffled arm ordering. Initial theory elapsed 0.66 s, maxRSS 62796 KiB; 128 timing 4.27 s/82360 KiB; 512 timing 23.83 s/119080 KiB. One-repeat replay and second theory audit together 12.02 s/120496 KiB. No timing records discarded. Different processor type from TG-11's EPYC, and different workload; not a cross-host matched confirmation. No statistical inference or native C++.

## 4. Timing and ledgers

Sum of case median elapsed wall ms (lower is better):

| Shape | forward | key | guard | memo | eager | lazy | dispatch | staged |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| all | 1239.475 | 1234.076 | 1143.535 | 1173.584 | 848.995 | 838.561 | 946.879 | 970.127 |
| dense | 273.868 | 296.060 | 266.275 | 275.750 | 92.101 | 86.308 | 112.614 | 139.929 |
| sparse | 55.093 | 76.048 | 57.739 | 61.770 | 51.620 | 45.387 | 52.124 | 46.267 |
| churn | 276.840 | 267.217 | 269.073 | 279.949 | 360.314 | 332.573 | 393.177 | 297.279 |
| proportional | 98.874 | 59.382 | 60.949 | 64.470 | 70.325 | 53.623 | 63.624 | 63.555 |
| repeat | 97.131 | 60.778 | 61.670 | 56.687 | 67.951 | 57.913 | 61.040 | 61.547 |
| dependent | 251.942 | 277.491 | 256.325 | 254.656 | 79.519 | 86.202 | 94.693 | 120.272 |
| mixed | 185.726 | 197.100 | 171.503 | 180.301 | 127.166 | 176.555 | 169.606 | 241.279 |

Staged/(dense+sparse forward)=0.566011 passes <=0.85. Staged/lazy (strongest fixed overall)=1.156895 fails <=1.05. Staged wins 8/28 case medians against lazy; worst 1.847241 (d512, seed120602, dense). Mixed staged/forward 1.2991. Guard/key 0.926633 aggregate; equal representative convolution counts and exact result digests. Guard does not dominate key on every shape. The repeat control gives persistent memo 240 cross-batch hits (zero elsewhere); exact radius preservation. Peak memo 64 entries, not whole memory.

CPU median sums (ms) forward 1237.968, key 1233.160, guard 1142.273, memo 1173.634, eager 845.725, lazy 838.241, dispatch 935.566, staged 968.359. Similar ordering to elapsed wall.

| Counter, sum across one deterministic record per case | forward | key | guard | memo | eager | lazy | dispatch | staged |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Convolutions | 1792 | 1408 | 1408 | 1348 | 0 | 0 | 128 | 476 |
| Full builds | 0 | 0 | 0 | 0 | 100 | 88 | 88 | 24 |
| Partial coordinate builds | 0 | 0 | 0 | 0 | 0 | 560 | 400 | 560 |
| Partial coordinate terms | 0 | 0 | 0 | 0 | 0 | 211072 | 141440 | 211072 |
| Key coefficient visits | 0 | 303198 | 0 | 303198 | 0 | 0 | 303198 | 0 |
| Guard pair visits | 0 | 0 | 10858 | 0 | 0 | 0 | 0 | 10858 |
| Exact forward radius matches | 1792 | 1792 | 1792 | 1792 | 0 | 0 | 512 | 584 |

Pair visits and key coefficient visits are distinct structural units, not equal-time operations. Staged 1408 group prefix checks per roster, 280 candidate cap rejections, zero plan skips; 28 partial acquisition actions, 24 full acquisition actions. Largest rounded-up prefix ratio 1.246695. Total charged 82104422 vs grouped-forward 158584832, ratio 0.51774. The structural quote advantage does not imply real timing superiority. Churn makes no acquisitions, uses 256 representative convolutions, pays planning fees, incurs 7.38% wall overhead over forward and saves 10.61% against lazy. Dense staged delays acquisition (24 forward convolutions across four cases), contributing to its loss. Mixed staged builds 16 full caches and 320 partial coordinates; extra work and planning do not recover. No general inference beyond frozen roster.

## 5. Audit and reproduction

Theory replay byte-identical. 672 timed solves (43008 result triples), 172032 recorded matched interval comparisons, plus 224 one-repeat solves (57344 comparisons). All 224 case-arm counter records, exact-radius counts and SHA256 output vector digests reproduced. 4224 timed and 1408 replay staged prefix checks. Forward oracle uses original pinned kernel; independent nonproportional rank anchors verified, no new independent numerical kernel or Lean proof. SHA256 compact archive 2bdd2504a3cf797c459f8db087bb0040cda87017f8a02a7b4074195e887b5673. Archive retains all individual timing/CPU samples, one-repeat times and deterministic counters/digests, theory receipt; it is not a raw full per-query output archive. No hosted CI.

From tg12:
    python3 verify.py
    taskset -c 0 node tg12.js theory > /tmp/tg12-theory.json
    taskset -c 0 node tg12.js timing 128 1 > /tmp/tg12-a128.json
    taskset -c 0 node tg12.js timing 512 1 > /tmp/tg12-a512.json
    python3 verify.py /tmp/tg12-theory.json /tmp/tg12-a128.json /tmp/tg12-a512.json

Run with argument 3 for fresh timing campaign. Use any available CPU index. Optional TG12_KERNEL points to a local copy of the exact pinned kernel. Source and kernel SHA256, archive hashes, roster and assertions in verifier; all remote readbacks compared with local Git blobs. Source tg12.js dcbd0d2244671188e35f20cd893984b4fa5285fe; kernel 018b88457484dd5f0aeb95269e8df408c7b0d277; receipt chunks a1cf6b1be2c3343be36efeedf482c315d76db15e, af2055b036fca551f67fefdefb89bf49a75bad7f, 79b606c57307d9977e38b01ca3b3e8ddde33249c, 3866909623ab1e8cab3ce21ff63a35a5febe4415; verify.py 93e253cd68acf7ac22ddba7fccc964fe362dcd93.

## TG-13 proposed

Keep lazy support baseline. Examine a small certified two-representative dictionary for the explicit dependent-row family. Derive a midpoint relation test using anchored exact integer elimination or known declared dictionary; separately evaluate exact forward radii, versus safely enclosing radii using triangle bounds, and charge their calculation. Compare cheap proportional guard, direct grouped forward, lazy, declared rank-two dictionary, discovered dictionary, and robust fallback on full-rank controls. Freeze new seeds and cost accounting before timing, include sparse and dense variants and short epochs. A useful target is a dictionary that exploits nonproportional dependencies without costly generic elimination. The separable cap theorem is available only when its hypotheses hold; retain the nonseparable guard if needed. No new QPU allocation warranted.
