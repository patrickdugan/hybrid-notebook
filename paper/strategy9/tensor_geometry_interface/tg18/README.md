# TG-18: Checked 16/32/64-bit dictionaries with rank-eight capacity

**Verdict: PASS_MIXED_WIDTH_PILOT; KEEP_CHEAPER_ADAPTIVE_32_FOR_UNSELECTED_STREAMS.** The three prospective performance gates pass. The adaptive 16/32/64-bit dictionary improves dense rank-six/eight target workloads at the existing explicit workspace budget, but adaptive 32/64-bit is the overall elapsed-time winner. Retain 16-bit capacity for genuinely dependent higher-rank query streams; high rank alone does not justify acquisition.

Parent [TG-17](https://github.com/patrickdugan/hybrid-notebook/tree/f70876f5d8dc4f372166422e39ec9110c7153048/paper/strategy9/tensor_geometry_interface/tg17). [Frozen source and protocol before execution](https://github.com/patrickdugan/hybrid-notebook/tree/8b2cc490e2e4095d40a0b3eb8faaa3bdddd1f0fd/paper/strategy9/tensor_geometry_interface/tg18). No applicable AGENTS.md at the checked ancestor paths. Reuses pinned TG-17 native convolution, original IX directed basis and independent schoolbook reference. The parent translation unit is included with its main renamed and unused; the GCC return-type warning for that renamed function is suppressed. New source compile is otherwise warning-free. Generic bounded synthetic signed-shift contractions, no cryptographic workload, arbitrary-circuit simulation, GPU or QPU.

## Exact arithmetic and admission

The native negacyclic convolution of bounded integer vectors f,h produces z. For a dictionary of independent rows a_i, retain a nonzero r-column minor M, with 1<=r<=8. Cramer's weights satisfy D*h=sum_i w_i*a_i, where D=abs(det M); verify every coordinate before using the relation. Linearity gives D*z(f,h)=sum_i w_i*z(f,a_i), so the original signed midpoint and weighted absolute-value radius are recovered by exact division followed by the original directed dot/radius contraction. Proportional reuse is independently checked using sparse coefficient cross-products. All arms return identical centers, exact original radii and denominators. No widened adjoint radius is used.

Compute minors using fraction-free Bareiss elimination with row pivoting and checked exact division. For |h_j|<=25, every minor has magnitude <=8!*25^8 < 2^63; intermediate Bareiss product differences fit signed int128 since they are bounded by twice the square of this maximum minor bound. Rank extension searches for a nonzero additional pivot column and checks success. Cached mode computes the cofactor adjugate when admitting a representative, verifies adj(M)*M=det(M)*I exactly, then obtains signed Cramer weights by matrix-vector multiplication. The matched mix16_cramer comparator recomputes determinants for each query instead. The latter keeps the same reserved metadata layout. No unchecked floating-point rank or coefficient calculation. Reconstruction uses int128 intermediate numerators and checked narrowing to int64. The int256 scalar arithmetic is ample under the frozen |z|<=512*10*25 ordinary bound or the sparse single-spike |z|<=2^31*25 bound. Basis midpoint weights <=2^97; scalar products, sums and products by determinant weights remain below the int256 bound. This argument is restricted to the bounded fixture contract.

Each acquisition first computes the exact answer and scans every actual convolution coefficient. Store using the fixed or narrowest admissible signed width, 2/4/8 bytes, in a native-endian memcpy arena. One unit is 2*d bytes. A width failure or insufficient remaining units returns the already computed direct answer, without publishing a partial vector or changing the certified rank. A later narrower representative can fit the remainder. Existing certified rows remain valid. No eviction, future query access, approximate rank or general online competitive guarantee. Reset every batch. Zero/proportional rows bypass new acquisition. For all dictionaries, charged convolutions + nonproportional span hits = guard convolutions; no rebuilds. This is a contraction-count identity only.

Signed16/32 and signed64 extremes: 13 boundary values x7 dictionary modes, 91 width decisions and 1200 exact readback scalar checks per invocation. The int64 codec uses overflow-safe unsigned magnitude, including INT64_MIN. These are explicit synthetic codec checks; the convolution fixtures do not contain arbitrary int64 extrema. All ordinary published representatives fit int16; maximum absolute coefficient among mix16 acquisition candidates scanned in ordinary cases is 5748, despite the conservative worst-case bound 128000 exceeding signed16. This is an observed property of these inputs, not a universal ordinary-input int16 bound.

## Workspace accounting

Common State18 sizeof=5440 bytes (Meta18=5216), including eight representative slots, row-ID and pivot metadata, cached adjugate, seen scalar history, two ordinary matrices, one int128 elimination matrix and weight scratch. Common heap work 6*d int64, payload separate. Exact requested sizes, peak live payload independently tracked. Run18 with result triples occupies another 9424 bytes, same across arms. The compiler/ABI stack (including copied Rank18/Meta18 and function temporaries), common fixtures and basis, outer reference, allocator/runtime/OS overhead and process peak memory are excluded. No total-memory equality; common metadata reserve is deliberately identical, and is 2864 bytes larger than TG-17's four-slot State. Thus equality is within TG-18, not with the smaller prior TG-17 workspace.

| Arm | Payload d128 | Workspace d128 | Payload d512 | Workspace d512 |
|---|---:|---:|---:|---:|
| forward/guard | 0 | 11584 | 0 | 30016 |
| two64/four32/eight16/mix32/mix16/mix16_cramer | 2048 | 13632 | 8192 | 38208 |
| eight32 | 4096 | 15680 | 16384 | 46400 |

Eight int16 representatives have the same payload as two int64 or four int32. At d512 the equal-budget arena saves 8192 bytes, 17.66% of accounted workspace, relative to eight32. Adaptive capacity is at most eight, and varies with actual widths; neither per-vector compression beyond signed widths nor a globally optimal dictionary selection is claimed.

## Frozen roster and timing

AMD EPYC 9V74, Linux, g++ C++20 -O3 -march=native -Wall -Wextra, assertions enabled, first allowed CPU0. d128/512, seeds 180801/180802, 11 shapes, four batches of sixteen queries. Fresh generic synthetic integer fixtures: stable2, plane4, plane6, plane8, return6 (revisits first plane after two others), sparse8 and full rank are ordinary; half of plane4/6/8 and return6 batches shuffled; stable2/full keep f, all other shapes regenerate. Rank families are anchored on independent coordinates and mixed by bounded signed coefficients. range32, range64, gap16, gap32 use single-spike f of 2^15, 2^31, 2^14 and 2^30 respectively. The two gap controls have seven/three signed-unit representatives, a subsequent magnitude-three independent row too wide for the remaining one/two units, and a later signed-unit row fitting the remainder. No timing-calibrated selection or future information.

44 cases x9 arms x3 shuffled repetitions=1188 timed solves. State allocation/reset, all arithmetic, certificate, scanning/packing, exact reconstruction, output retention inside wall. Common basis, fixture, independent schoolbook reference, outer comparison/digest, post-clock destruction, serialization, process setup/exit excluded. Same native kernel/clock within campaign. No dropped completed observations. Whole timing campaign 2.16s wall, 2.14s user, peak RSS 2268 KiB; exact audit 1.25s wall/user and 2504 KiB; UBSan audit 3.04s wall, 3.03s user and 3056 KiB. These are whole-process campaign peaks, not per-arm RSS. Single host and small elapsed values; three repeats, descriptive only. No CI, Lean, second physical host, significance or generalized performance claim.

Sum of case median elapsed wall ms (lower is better):

| Shape | forward | guard | two64 | four32 | eight16 | eight32 | mix32 | mix16 | mix16_cramer |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 56.187 | 55.854 | 49.634 | 45.742 | 46.652 | 49.022 | 43.436 | 46.892 | 48.868 |
| Ordinary | 48.203 | 48.355 | 41.667 | 37.578 | 35.580 | 36.417 | 35.179 | 36.585 | 38.298 |
| Stable2 | 8.056 | 7.649 | 2.555 | 4.142 | 2.497 | 2.850 | 2.913 | 2.971 | 2.519 |
| Plane4 | 7.565 | 7.769 | 8.100 | 3.727 | 3.779 | 3.827 | 3.660 | 3.911 | 4.041 |
| Plane6 | 7.865 | 8.049 | 7.727 | 6.660 | 4.827 | 4.764 | 6.434 | 4.859 | 6.155 |
| Plane8 | 8.296 | 8.298 | 7.849 | 7.959 | 6.954 | 6.876 | 7.686 | 6.768 | 7.402 |
| Return6 | 7.592 | 7.609 | 6.670 | 5.800 | 4.649 | 4.998 | 5.618 | 5.080 | 5.023 |
| Sparse8 | 1.238 | 1.140 | 1.200 | 1.362 | 3.602 | 3.540 | 1.245 | 3.644 | 3.865 |
| Full | 7.591 | 7.841 | 7.566 | 7.929 | 9.271 | 9.562 | 7.622 | 9.353 | 9.294 |
| Range32 | 2.143 | 2.115 | 2.204 | 2.256 | 2.364 | 4.190 | 2.316 | 2.182 | 2.328 |
| Range64 | 2.327 | 2.319 | 2.455 | 2.416 | 2.373 | 2.579 | 2.341 | 2.534 | 2.325 |
| Gap16 | 1.740 | 1.768 | 1.928 | 2.041 | 5.113 | 4.089 | 2.077 | 4.082 | 4.214 |
| Gap32 | 1.774 | 1.297 | 1.380 | 1.452 | 1.222 | 1.745 | 1.523 | 1.508 | 1.703 |

All three prospective gates pass: mix16/best equal-budget fixed (four32) 1.025144<=1.05; mix16/four32 on plane6+plane8+return6 0.818218<=0.85; mix16/eight32 ordinary 1.004615<=1.05 at half payload. Target conv 320 vs 581. Mix32 is fastest overall, 43.436ms, so mix16 is 7.96% slower than the best adaptive arm. On ordinary strata, mix16 and eight16 have identical deterministic counters, with timing differences attributable only descriptively. Cached/Cramer at matched width and same ledger=0.959579 overall, but cached builds more determinants (18784 vs 12262); cofactor preparation has a substantial upfront cost. Sparse8 mix16/forward=2.943 and full=1.232; high-rank certification can dominate cheap contractions or independent streams. CPU median sums in arm order ms 56.156,55.820,49.582,45.692,46.616,48.983,43.411,46.865,48.838. No evidence of a general speedup or timing-based admission theorem.

## Deterministic arithmetic counters

One record per case, sum except maxima.

| Counter | two64 | four32 | eight16 | eight32 | mix32 | mix16 | mix16_cramer |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Charged conv | 2368 | 1989 | 1600 | 1424 | 1989 | 1536 | 1536 |
| Span hits | 304 | 683 | 1072 | 1248 | 683 | 1136 | 1136 |
| Determinants | 1192 | 5239 | 17520 | 21536 | 5351 | 18784 | 12262 |
| Adjugate builds | 352 | 608 | 800 | 992 | 640 | 960 | 0 |
| Range visits | 112640 | 281600 | 471040 | 404480 | 209920 | 317440 | 317440 |
| Store visits | 112640 | 194560 | 256000 | 317440 | 204800 | 307200 | 307200 |
| Load visits | 194560 | 720000 | 1853824 | 2222464 | 720000 | 1935744 | 1935744 |
| Rejected width | 0 | 272 | 672 | 272 | 0 | 0 | 0 |
| Rejected budget | 0 | 0 | 0 | 0 | 16 | 32 | 32 |
| Published int16 | 0 | 0 | 800 | 0 | 0 | 800 | 800 |
| Published int32 | 0 | 608 | 0 | 992 | 608 | 128 | 128 |
| Published int64 | 352 | 0 | 0 | 0 | 32 | 32 | 32 |
| Later admissions after budget rejection | 0 | 0 | 0 | 0 | 16 | 32 | 32 |
| Peak rank | 2 | 4 | 8 | 8 | 4 | 8 | 8 |

Forward 2816 contractions; guard 2672 with 144 proportional hits. All ordinary mix16 672 int16 publications. At range32 fixed int16 rejects all 256 attempts; mix16 publishes 64 int32, rank four. At range64 fixed32 and fixed16 reject 256 each; mix16 publishes 32 int64, rank two. Both adaptive widths are exact. On gap16 there are 16 insufficient-unit rejections followed by 16 successful narrow admissions (one each per batch across four cases), achieving rank eight at the full budget. On gap32 same 16+16, rank four. This closes TG-17's missing remaining-capacity control. Exact outputs verified even for rejected acquisitions. Some widths may yield no subsequent reuse: range64 uses 256 contractions for all equal-budget arms. No eviction or claim of optimal byte-budget allocation.

## Replay

From tg18 (Linux, g++ with Boost headers, Python 3):

    g++ -std=c++20 -O3 -march=native -Wall -Wextra tg18.cpp -o /tmp/tg18
    /tmp/tg18 1 audit ../tg17/basis.tsv > /tmp/tg18-audit.csv
    g++ -std=c++20 -O2 -march=native -Wall -Wextra -fsanitize=undefined -fno-sanitize-recover=all tg18.cpp -o /tmp/tg18-ubsan
    /tmp/tg18-ubsan 1 audit ../tg17/basis.tsv > /tmp/tg18-ubsan.csv
    python3 verify.py /tmp/tg18-audit.csv /tmp/tg18-ubsan.csv
    /tmp/tg18 3 timing ../tg17/basis.tsv > /tmp/tg18-timing.csv

Exact center/radius/denominator comparisons across 1188 timed solves and two 396-solve audit campaigns: 380160 scalar equalities. Independent schoolbook coefficients 901120 per audit, 1802240 combined. Each invocation runs the codec audit. All 396 deterministic case-arm receipts and diagnostic FNV digests match across both replays; digest is not cryptographic evidence, exact equality precedes it. No sanitizer diagnostics, builds warning-free. Verifier checks pins, roster, counters, exact-path digests, workspace budget, overflow/gap controls, matched cached/Cramer invariants and three gates. CSVs complete for recorded counters/timings; individual raw output vectors are not archived. Timings need not reproduce.

## TG-19 proposed

Test a certified rank-admission guard based on marginal contraction cost, current span-hit credit and actual remaining bytes, with a no-admission sparse/full-rank path. Keep mix32 and mix16 at matched budget, preserve the cold/rank6/8 gain and charge all pivot/adjugate work. Use a cheaper fraction-free inverse update or sparse support signature as an alternative to building every cofactor; measure determinant costs separately. Require <=5% aggregate overhead versus mix32, and preserve at least 15% targeted improvement over four32. Fresh seeds plus a second native host or integration with the original generic observable service are needed before broadening claims. No QPU needed.
