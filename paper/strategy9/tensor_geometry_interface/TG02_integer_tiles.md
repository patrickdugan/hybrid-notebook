# TG-02: Exact integer tile interfaces and partial-cache admission

2026-12-07. Continuation of [TG-01](README.md), pinned at 1239bd7fd63e712e618e75ca0374f1b55d862722. Generic synthetic dyadic observables only. CPU-only, no cryptographic inputs, QPU, GPU, or complexity-class claim. No applicable AGENTS.md was found at the four ancestor paths.

## Exact rank 12 at every grid size divisible by four

Let N=4k, k>=1. Tile (a,b), with a,b in {0,1,2,3}, consists of x in [ak,(a+1)k), y in [bk,(b+1)k). Its observable incidence row contains the counts for x, y, x+y mod N, x-y mod N. In each of the four coefficient blocks the tile row is the same translated profile determined by a, b, a+b mod 4, a-b mod 4 respectively. The axis profiles have value k on their k coordinates. The sum profile has its unique peak k at index k-1 relative to its start and support [0,2k-2]. The difference profile peaks at zero and is supported on [-(k-1),k-1]. Hence the 16 rows at size N are the coarse 4x4 singleton incidence rows composed with a block-diagonal linear map that sends each coarse indicator to its translated profile. This map is injective: sample x or y at coarse block starts, the sum block at each translated peak, and the difference block at each translated peak. Each sampled coordinate sees precisely its own profile with coefficient k. This gives an exact left inverse over Q. The coarse rank is 12: the union of the two axial and two diagonal Fourier lines on Z_4^2 has 12 characters. Equivalently, exact signed relations and a nonzero modular minor witness rank 12. Thus every union of the 16 disjoint tiles belongs to a 12-dimensional rational row space, and the singleton-tile queries attain the rank.

Use tile order 4a+b, basis IDs 0,1,2,3,4,5,6,7,8,9,10,12. The four dependent rows have the signed integral coefficients in tile_cache.py. The exact integer reconstruction checks are independent of the finite-field lower bound. The Python certificate checks every coefficient in all 16 rows and rank 12 mod 65537. The identities were also checked with exact rational elimination at N=8,16,32 and the script's certificate passed at N=4,8,16,32,64.

For any integer coefficient center vector c and nonnegative integer uncertainty vector r, direct incidence row A has exact center A*c and interval radius A*r. If A=w*V then both center and radius are the same signed combination of the basis values; because the final A is nonnegative the reconstructed radius is nonnegative. This is exact integer arithmetic, with no independent-error assumption between basis values. Treating basis intervals as independent and propagating absolute weights would in general give a wider radius. The code stores two arbitrary-precision integers per basis coordinate, 12 pairs (24 scalars), and can reconstruct all 65,536 tile unions. Multiplying the interval by a common exact dyadic scale is immediate; approximate coefficients, rounding and the existing native kernels need integration and an independent audit.

The associated bipartite placed tensor price for this rank-12 interface is ell*log2(12) at site separation ell, per TG-01. Rank, arithmetic cost, information bits for arbitrary input c, and memory bytes including decoder metadata are distinct.

## Executed benchmark

24 cases: N=16,32; seeds 20261208,20261209; 6 shapes; 24 batches x 8 raw integer bitmask queries each. Stable epochs last 12 batches, churn one, sparse/mixed four, random/repeat 12. Every current coefficient vector contains arbitrary integer centers bounded in magnitude by 1e9 and nonnegative radii below 1e6. Mixed workloads include 25% random masks. No shape or future lifetime is supplied to the policy. Repeated masks are handled by memoization inside every arm; plan metadata survives coefficient changes. Structured forward and partial arms use the same dictionary compiler, membership test and plan construction. Novel nonmember masks use exact generic incidence. Grid eagerly stores all point pairs. Partial arms acquire the basis eagerly, on a second eligible batch, via IX-49 rent with rho=1/4, or one basis coordinate at a time on demand. Cached service is used only when the sparse term count is smaller than the direct row. Rent quotes count sparse dot terms for both center and radius as one paired term, excluding planning overhead; the modeled cap is not a wall-time guarantee. Grid's operation counter uses a different addition-only convention, so do not compare it as an exact common operation price.

Three repeats per case/arm, seeded randomized order (504 total runs) on one Intel Xeon Platinum 8573C, CPU affinity pinned to logical CPU 0, Python 3.13.5, Linux. In-process perf_counter_ns wall starts before certification/solver setup and includes plan construction, decoding, admission, cache build, invalidation, output retention and assertions. Input generation and independent pointwise reference are shared and excluded from solver times; Python launch, JSON serialization, cleanup after return and process exit are outside each solve timer. Same process carries all runs, so allocator/host effects are possible. No warmup discard, failed run or elapsed-time calibration. Outer process 12.46 seconds elapsed, 12.12 user + 0.29 system seconds, max RSS 100376 KiB for the entire campaign, not per-arm memory.

All 193,536 exact center/radius comparisons passed. Separate audit-mode rerun passed 64,512 comparisons and all per-case deterministic counters equal the original receipt (three repeats share counters). All 576 distinct rent-policy batch prefixes checked per replay, max observed excess ratio 1.190217391304348, within the modeled bound 5 and the 1.25 forward cap. This cap is against structured forward only, with fixed basis and quote, not multi-cache acquisition.

Sum of case median elapsed times, ms (lower is better):

| Shape | Grouped | Structured | Grid | Eager12 | Repeat12 | Rent12 | Lazy12 |
|---|---:|---:|---:|---:|---:|---:|---:|
| All | 538.783 | 374.748 | 538.096 | 367.509 | 374.879 | 370.257 | 376.413 |
| Stable | 170.147 | 99.543 | 125.621 | 82.113 | 77.651 | 80.360 | 78.148 |
| Churn | 152.148 | 79.296 | 190.479 | 82.831 | 83.756 | 82.081 | 87.177 |
| Sparse | 3.718 | 15.279 | 24.705 | 18.608 | 21.315 | 15.805 | 16.739 |
| Mixed | 131.877 | 80.612 | 122.361 | 77.672 | 92.231 | 84.774 | 84.328 |
| Random | 78.063 | 88.126 | 65.506 | 94.362 | 88.170 | 94.571 | 98.491 |
| Repeat | 2.830 | 11.893 | 9.425 | 11.924 | 11.756 | 12.666 | 11.530 |

Relative to the best fixed aggregate baseline (structured), eager12 is 0.9807x and repeat12 is 1.00035x. Stable repeat12 is 0.780x structured (22% reduction). Against the retrospective per-case best of grouped/structured/grid, aggregate eager12=1.2265x, repeat12=1.2511x, rent12=1.2357x, lazy12=1.2563x; stable repeat12=1.0952x. These are descriptive comparisons, not a deployable hindsight selector. Eager12 reduces paired dot terms from 301094 to 177440 across all cases, with 1920 basis-coordinate builds and 2484 cached query services. Rent12 uses 177629 terms, 1536 builds and 2111 cached services. Max partial cache 12 pairs vs grid 1024 pairs; all arms also keep geometry plans and output memoization, so this is not a total memory saving. Sparse and repeated-mask cases have substantial setup regressions. The implementation does not include a 16-tile unreduced cache comparator, so the measured speedups cannot be attributed specifically to rank-12 compression rather than tile factorization. No fresh prospective remote protocol commit preceded this timing, no CI run, no confidence intervals, and no native integration. Verdict: CONDITIONAL_PILOT; no advancement claim.

## Reproduction and full raw receipt

From this directory:

    base64 -d tile_cache_receipt.json.gz.b64 | gzip -dc > /tmp/tile-timed.json
    sha256sum /tmp/tile-timed.json tile_cache.py
    python3 tile_cache.py --audit > /tmp/tile-audit.json
    python3 - <<'PY'
    import json
    r=json.load(open('/tmp/tile-timed.json'))
    a=json.load(open('/tmp/tile-audit.json'))
    assert a['integer_checks']*3==r['integer_checks']==193536
    assert len(a['cases'])==len(r['cases'])==24
    assert all({k:v for k,v in x.items() if k!='ns'}=={k:v for k,v in y.items() if k!='ns'} for x,y in zip(a['cases'],r['cases']))
    print('receipt replay passed')
    PY

    python3 tile_cache.py > /tmp/tile-new-timing.json

Timing receipts need not match. Original raw JSON SHA-256 982d1efff732d6d5f17b09f613fb42702c6d748db58c13d60c1faedcc521852a; compressed gzip SHA-256 3ed24a96415c3ae9a422c1a45605e1dbab17d2e715d97ec3407148db54783590. Source SHA-256 516229e5aba58bb20accdc42fe48cb7a9d652062eecac741e201c48de7d7a98f. Remote source blob b02332592576378e85bb16601ef0845cb554d16c and base64 archive blob 94351fe8a8fa277c06aa9d1253ec200a7397ae24 match local Git hashes.

## Next protocol

Freeze a new independent roster before executing. Add unreduced 16-tile cache with matched compiler and acquisition policy, a deferred certificate and cheap bitmask eligibility check, and a grouped-forward comparator with the same cheap structured decoder but no rank machinery. Charge metadata, certificate discovery, all setup, admission, memory and invalidations. Use held-out irregular and high-rank families, novel masks and short/long epochs. Compare same-case paired medians across independently seeded roots, at least a second host and a native signed/dyadic implementation. Seek a low-overhead admission rule that preserves memoized forward on sparse/repeated masks; include a no-cache fallback. Freeze a >=15% improvement criterion on compressible cases and <=5% all-in overhead against strongest frozen online baseline. Preserve the retrospective oracle as a diagnostic only.
