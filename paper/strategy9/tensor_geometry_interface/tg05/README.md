# TG-05: Native signed popcount cache

**Verdict: KEEP_LAZY16; decoder sparsity alone fails the timing gate.**

Parent TG-04 a20751c1a569d952c7ec3a0c209d11975bb8f2c6. Protocol and exact source hashes frozen at e5af4414f5e7139a35c731e8362cb5350014c382 before the first timed run. Uploaded source, generator and header match those hashes. Applicable AGENTS.md checked at repo root, paper, paper/strategy9 and tensor_geometry_interface: all absent. Generic synthetic finite integer observables only. No QPU, GPU, cryptographic workload, or complexity-class claim.

## Implementation and contract

C++20 native port of the fixed TG-04 optimal signed dual representation, alongside lazy/eager direct16, memoized forward, and the four best restricted original-tile dictionaries of sizes 12,13,14,15. The header is generated from the exact pinned TG-04 receipt using Fraction inversion for intermediate dictionaries and exact reconstruction assertions. The signed decoder uses two hardware popcounts on positive/negative column masks per tested coordinate; both center and radius share each computed integer weight. All reduced dictionary paths use the same mask decoder; direct16 visits set bits. The dual encoder constructs sparse signed combinations of lazily prepared original tile rows. Value caches are invalidated every epoch; immutable row plans persist. Lazy builds needed values; eager buys every coordinate on first tile query in each epoch. Direct forward memoizes sparse incidence plans and exact outputs. Every arm shares epoch-local result-ID memoization and explicit-point fallback.

Input is a tagged 16-bit tile-union mask or explicit point list. No charge for recognizing whether an arbitrary raw mask is a tile union. Distinct explicit point-list IDs are not deduplicated even when identical, equally for all arms. This narrower contract isolates cache arithmetic and does not reproduce TG-03's raw-mask compiler cost. Reference enumerates selected points independently of sparse row construction, using the common four-direction index function. Integer bounds are conservative: N<=64, each tile row has L1 mass 4*(N/4)^2<=1024, and transformed rows have L1 bounded by the corresponding encoder-row L1 times that mass. Even using 24 decoder contributions of magnitude at most twice the largest transformed value and a generous encoder-row L1 bound of 24, all intermediates are below 1.2e15, well within signed int64. Final radii are nonnegative and exact. UBSan validation below checks actual execution; no claim of arbitrary coefficient precision.

## Executed protocol

AMD EPYC 9V74, Linux, g++ 14.2.0, C++20 -O3 -march=native, assertions enabled, logical CPU 0 pinned. This CPU has POPCNT. Source and workload differ from TG-03's Python benchmark; no cross-language speedup inferred. Three sizes N=16,32,64; two fresh seeds 20261221/22; seven shapes; 42 cases, each with 1024 queries and nine arms. Five seeded shuffled repeats per case, 1890 timed solves. All completed, none discarded. Timing includes solver setup, decoder mask compilation, row construction, value builds, invalidation, service, counters, internal allocation destruction and output retention. Shared roster generation and independent pointwise reference, outer output comparison, process startup/exit and serialization excluded; final output vector destruction after return excluded. Timed process elapsed 2.04 s, user 1.96 s, system 0.08 s, maximum RSS 10052 KiB for whole campaign (not per-arm). Same process runs all arms. Standard-library shuffle and vector capacity can vary across implementations; replay counters tested with the specified compiler/library on this host. The build emits a -Wmisleading-indentation warning on the compact final loop; braces define the intended scope. No code changed after frozen timing.

All 3,870,720 center/radius comparisons pass. Matrix audit checks 35,840 entries across five reduced dictionaries and three sizes, plus 786,432 exhaustive signed decoder weights (all 65536 masks x12), 822,272 checks total. A second run with one repetition passes 774,144 output comparisons and all 378 deterministic case/arm records match the timed archive; repeated matrix audit passes. A separate -O2 -march=native -fsanitize=undefined -fno-sanitize-recover=all build passes the same one-repeat audit and all counters match, no sanitizer diagnostics. These audit runs are not timing observations.

## Timing results

Sum of per-case median solve times in milliseconds; lower is better. These are descriptive one-host measurements, no confidence intervals. Individual timings and all counters retained in the compressed archive.

| Stratum | Forward | Lazy16 | Eager16 | Lazydual | Eagerdual | Tile12 | Tile13 | Tile14 | Tile15 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 53.581 | 28.145 | 29.036 | 29.679 | 30.039 | 28.991 | 29.784 | 30.523 | 29.874 |
| Stable+burst | 13.386 | 0.427 | 0.430 | 0.948 | 1.025 | 0.909 | 1.030 | 1.145 | 1.224 |
| Stable | 6.891 | 0.201 | 0.202 | 0.484 | 0.502 | 0.446 | 0.502 | 0.558 | 0.596 |
| Burst | 6.496 | 0.227 | 0.228 | 0.464 | 0.522 | 0.463 | 0.527 | 0.587 | 0.628 |
| Churn | 6.760 | 0.689 | 0.665 | 0.971 | 0.944 | 0.821 | 0.875 | 0.976 | 1.031 |
| Sparse | 0.836 | 0.802 | 0.787 | 0.914 | 0.886 | 0.842 | 0.827 | 0.853 | 0.836 |
| Repeat | 0.124 | 0.122 | 0.121 | 0.112 | 0.136 | 0.097 | 0.105 | 0.122 | 0.119 |
| Mixed | 10.884 | 4.881 | 5.057 | 5.099 | 5.302 | 5.060 | 5.263 | 5.293 | 5.431 |
| Random | 21.590 | 21.224 | 21.976 | 21.636 | 21.746 | 21.260 | 21.685 | 22.134 | 21.233 |

Lazydual/lazy16=1.054528 aggregate (gate <=1.05), 2.217634 stable+burst (gate <=0.85). Both performance gates fail. Lazy16 is strongest fixed aggregate comparator. Lazydual/eager16 is not a matched admission comparison. Eagerdual/eager16=1.034549 aggregate and 2.385303 stable+burst. Lazydual wins 6/42 against lazy16; 1.071552 relative to retrospective per-case best fixed-comparator choice (hindsight diagnostic). Per-size lazydual/lazy16: 1.1870,1.0833,1.0313 for N=16,32,64; relative to best fixed comparator in each size 1.1870,1.1098,1.0313. Random stratum uses no tile caches at all; timing differences on it do not evidence a rank effect. Repeat workloads are extremely short (many memo hits); modest differences are descriptive. Baselines forward and cache arms share novel fallback; random accounts for most aggregate solve time and dilutes the tile-interface regression.

## Mechanism: structural counts, not cycle attribution

Sum of one deterministic case-arm record per case:

| Counter | Lazy16 | Lazydual |
|---|---:|---:|
| Value pair builds | 9,988 | 7,488 |
| Build sparse terms | 539,128 | 547,464 |
| Service terms (including novel fallback) | 1,343,580 | 1,337,355 |
| Signed decoder weight tests | 0 | 292,896 |
| Nonunit decoder terms | 0 | 37,984 |
| Negative decoder terms | 0 | 81,283 |
| Tile-cache services | 24,408 | 24,408 |
| Result memo hits | 7,848 | 7,848 |
| Max live cached value pairs | 16 | 12 |
| Sparse row payload capacity bytes summed across cases | 9,617,408 | 9,828,096 |

Stable+burst alone: 12,213 tile-cache services, 75 result memo hits. Lazydual saves 144 of 576 value builds, but has 31,464 vs 31,104 build nonzeros and 93,458 vs 97,913 service nonzeros. It performs 146,556 weight tests (two popcounts per tested coordinate in source), with 42,182 negative and 20,044 nonunit service terms. The control iterates only set bits. Sparse row payload capacity sums are 192,512 vs 114,688 bytes; transformed geometry costs more to retain in this implementation. Thus the 25% coordinate saving corresponds to 64 bytes in the maximum live int64 center/radius value buffer, and does not imply total-memory savings. Row capacity counter excludes vector headers, memo, result, allocator overhead and input; sums across independent cases are not simultaneous live bytes. No per-arm RSS measurement. Counters include instrumentation, and no CPU cycle profiler isolates individual causes of the timing regression.

## Reproduce

From the tg05 directory:
```sh
python3 gen.py ../tg04/receipt.json  # regenerates basis.hpp deterministically
g++ -std=c++20 -O3 -march=native -Wall -Wextra tg05.cpp -o /tmp/tg05
taskset -c 0 /tmp/tg05 1 > /tmp/tg05-audit.csv
python3 verify.py /tmp/tg05-audit.csv
python3 verify.py --csv > /tmp/tg05-original.csv
taskset -c 0 /tmp/tg05 5 > /tmp/tg05-new.csv
g++ -std=c++20 -O2 -march=native -fsanitize=undefined -fno-sanitize-recover=all tg05.cpp -o /tmp/tg05-ubsan
taskset -c 0 /tmp/tg05-ubsan 1 > /tmp/tg05-ubsan.csv
python3 verify.py /tmp/tg05-audit.csv /tmp/tg05-ubsan.csv
```
Use an available CPU index if CPU 0 is outside affinity. Do not use -DNDEBUG. Timing values need not match. verify.py reconstructs all 1890 original CSV records including exact order, all five times and repeated deterministic counters, byte-for-byte. Raw CSV SHA-256 fc199af0c30abc4ab800f06cd53b20c9f4eda3ac0f50218712a7cf29c18b5f89; compact JSON SHA-256 a82e1868c3ddab690cb6e61bfde37f07f427a07e3c432923c9f25ed832d593d5; concatenated archive base64 SHA-256 a957d4db653b982f6b879abe6c6a9de8142399fe65062673bffd5b08d126a6a1. Verified local archive reconstruction and both audit runs. Source, header, generator, archive chunks and verifier independently read back by Git blob identities. Hosted CI not executed in this campaign.

## TG-06 direction

Keep lazy16 for local tile queries. TG-04's sharp sparsity theorem concerns linear decoder coefficients, not instruction count. Next examine genuinely lower-overhead service: bit-sliced or packed weight generation, and matched precomputed small-block subset-sum tables for both representations (charge their build, storage and invalidation). Include an equal-memory experiment, since more lookup storage changes the resource tradeoff. The rank-12 cache has a separate possible use as an exact inter-worker message: 12 rather than 16 int64 pairs is 192 vs 256 payload bytes for this bounded integer contract; a receiver can reconstruct all 16 values once then run lazy16 service, charging reconstruction and framing. This is a proposed communication experiment, not a measured gain or QPU protocol. Evaluate it before spending hardware allocation. No native Python parity on the identical fresh roster, full memory audit, raw-mask integration or Lean formalization yet.
