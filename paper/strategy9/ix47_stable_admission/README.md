# IX-47: Stability-aware full-adjoint admission

Parent IX-46 4fac659897eb48c14aa90b85170fa389bd334f98; both hosted checks passed. Generic synthetic signed-shift scalar contractions only. No recovery data, cryptographic-size inputs, arbitrary-circuit simulation claim or QPU work.

## Online rule

Fix a full-cache build quote B>=0 for each unchanged operator. Arriving batches reveal forward and cached service quotes F_i,G_i>=0, with no future lifetime or support information. These are exact definitions of an illustrative structural cost model, not certified runtime bounds. Let r_i=max(F_i-G_i,0). Before acquiring the cache, rent forward until accumulated positive rent including the arriving batch reaches B; buy immediately before serving that batch if F_i>G_i. Once bought, use cheaper service. Complete coefficient deltas identify operator changes; invalidate the cache and reset the ledger at every change.

Offline optimum among forward-only and one full-cache purchase in the stable epoch is sum min(F_i,G_i)+min(B,sum r_i). If never buying, accumulated rent is at most B. If buying, previously paid excess rent is less than B for B>0; total excess is prior rent+B<2B, with B=0 trivial. This gives a factor-two bound on excess over the common baseline for every stopping prefix. It excludes partial caches, grouped-forward comparators, planning overhead and timing variability.

The separate capped rule additionally requires 4*(A+B+G_i)<=5*(L+F_i), where A,L are previously spent and forward-only modeled costs. Forward preserves A<=1.25L, acquisition is guarded, subsequent service costs no more than forward. Thus the prefix bound holds by induction. There is no factor-two claim for this capped policy. Actual purchases are charged even when discarded. With nonzero kernel support k and d>=128, fQuote(d,k,l)>=d+16*l>=9*l+8=gQuote(l), so an already acquired adjoint can be served without grouping, union or quote planning. The k=0 case has an explicit quote check. Directed midpoint/radius kernels are unchanged from IX-46. The synthetic normalization is not a quantum acceptance probability.

## Validation and timing protocol

24 new seeded cases, eight shapes per dimension 128,512,1024: short single-query batches, churn, bursts of variable stable lifetime, abrupt support/operator shifts, fixed sparse, fixed dense, proportional and signed-shift orbits. Stable streams use 64 eight-query batches. Seven arms and three repetitions, separately randomized dimension tranches. No calibration or tuning on measured timings. All input generation, setup, planning, construction, invalidation, query work and output retention are charged. Process wall also includes startup, serialization and exit.

The abstract audit exhausts 168,070 length-five policy/price sequences, passing 1,680,700 checks, with maximum observed uncapped excess ratio 1.9375 and modeled cap ratio 1.25. Integrated audit: 166,656 arithmetic/prefix/ledger checks over 6,144 queries. All 504 workers completed; 571,392 paired arithmetic checks and 32,292 archived prefix checks passed. The raw analyzer matches timed deterministic counters and decisions to the audits. One outer execution timeout occurred after all mid-dimension workers and before completion of high audit 23. The incomplete audit was rerun before high timing. No timing records discarded or worker errors.

Host: Node v22.16.0, Linux AMD EPYC 9V74, five logical CPUs in affinity, cgroup quota four CPUs, 4 GiB memory limit. Sequential workers, 512 MiB Node heap ceiling (not hard RSS cap). Completed timing chunks total 76.680 seconds. Peak sampled worker RSS 119,076 KiB. No uniform memory saving.

Ratios of sums of per-case medians relative to optimized persistent forward:

| Arm | Wins/24 | Median case ratio | Solve wall | CPU | Process wall |
|---|---:|---:|---:|---:|---:|
| Forward | 0 | 1 | 1 | 1 | 1 |
| Proportional | 4 | 1.3254 | 1.2040 | 1.2918 | 1.1641 |
| Orbit | 7 | 1.3246 | 1.2223 | 1.3281 | 1.1778 |
| Parent persistent | 16 | 0.8752 | 0.7857 | 0.9005 | 0.8315 |
| Eager | 18 | 0.6558 | 0.7041 | 0.7611 | 0.7615 |
| Rent | 19 | 0.7086 | 0.6483 | 0.7540 | 0.7172 |
| Capped rent | 18 | 0.7544 | 0.6662 | 0.7799 | 0.7289 |

Rent builds 87 full caches, serves 735 cached batches including 648 fast hits, falls back 93 times and discards 38,272 coordinate slots. Capped rent builds 87, serves 713 cached batches including 626 fast hits, falls back 115 times. Both abstain on all 48 short batches. Both buy on 18 of 36 dense-churn batches and lose in that family (1.5757x and 1.6020x forward). Grouped proportional forward remains strongest on proportional controls (0.4969x aggregate); orbit sharing is strong on shift-orbit controls (0.7009x). Rent improves bursty, abrupt and fixed-dense aggregates (0.6632x, 0.5716x, 0.3209x). Eager is stronger on fixed sparse. On fixed dense all three full-cache policies acquire on the first batch and then execute essentially the same cached service path; their timing differences do not establish a better admission rule. At d1024,512 queries, median solve times forward 546.407 ms, rent 155.256 ms, capped rent 152.535 ms; median process times 591.623,190.995,185.916 ms. Sustained crossings of paired median cumulative solve differences occur at 24 queries for both rent arms, 32 for eager. These include preparation but cannot apportion process startup to a prefix. Three repetitions on one host are descriptive, without confidence intervals or general runtime guarantees.

## Replay and archive

    node stable.js abstract
    node stable.js audit 0
    python3 verify_repo.py
    python3 benchmark.py /tmp/ix47-lo --dim 128 --limit 42
    python3 benchmark.py /tmp/ix47-lo --dim 128 --limit 126

Use fresh directories for new campaigns; the driver resumes completed worker keys until 168 per dimension. The compact repository receipt retains all 168 case/arm medians, source and raw hashes, counters and exact output digests. The full downloadable IX47_full_receipts.zip (SHA-256 c581d824a30acaf6aeb538536efd38f11a0adf89cb161a02b7f7bd98a666512d) contains all worker arrays, prefix timings, local analyzer, provenance and audit records. Hosted replay verifies the exact source and audit hashes, regenerated forward digests and summary median arithmetic. Historical timing is not reproduced by the replay. No new Lean proof or manuscript edit. Zero QPU and paid inference.

Next: a preregistered churn-aware minimum-tenure or completed-lifetime policy, matched against rent and grouped forward on new lifetime distributions. Structural spending caps cannot alone eliminate the measured dense-churn penalty.
