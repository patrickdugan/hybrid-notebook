# TG-14: Incremental partial rank-two dictionary with exact directed radii

**Verdict: PASS_INCREMENTAL_DICTIONARY_PILOT.** Both prospective performance gates pass. Partial2 is the strongest exact-radius fixed arm on this roster; eager full adjoint remains faster overall when the wider enclosing-radius contract is allowed. Keep both as distinct service options.

Parent [TG-13](https://github.com/patrickdugan/hybrid-notebook/tree/fe615832a17c3169d14d228ba083aa3a94e79e5b/paper/strategy9/tensor_geometry_interface/tg13). [Source and protocol frozen before execution](https://github.com/patrickdugan/hybrid-notebook/tree/eca457d3dd76927f985ca1b175529b184ab2d69b/paper/strategy9/tensor_geometry_interface/tg14). Source transcription initially used an equivalent denominator variable after a checked equality; corrected to the exact local bytes before protocol freeze. No execution on the mismatched source. Applicable AGENTS.md checked at repository and ancestor paths, all absent. Synthetic bounded signed-shift observable contractions only. No cryptographic input, recovery, arbitrary-circuit simulation, GPU or QPU.

## 1. Exact partial dictionary

For a fixed operator f, let z(h)=conv(f,h) be the integer negacyclic convolution, M(h)=sum_j z(h)_j*m_j and R(h)=sum_j |z(h)_j|*r_j, with nonnegative directed radius weights r_j. The forward reference returns M,R and the original normalization denominator. The incremental dictionary is batch-local and begins empty.

For each arriving query, zero returns zero. Check proportionality against earlier distinct nonzero queries by equality of sparse supports and exact coefficient cross-products. A hit allows signed midpoint scaling and absolute radius scaling by the rational ratio of first nonzero entries; divisions are checked. Otherwise the first two independent query rows a,b are retained along with their two convolved vectors and scalar results. Independence follows from the exact nonproportionality test. With a nonzero coordinate p of a, there exists q such that delta=a_p*b_q-a_q*b_p != 0 (otherwise b is proportional to a). Set D=abs(delta). For current h, derive u=sign(delta)*(h_p*b_q-h_q*b_p) and v=sign(delta)*(a_p*h_q-a_q*h_p), then verify D*h_j=u*a_j+v*b_j at every coordinate. On success,
    D*z(h)_j = u*z(a)_j + v*z(b)_j,
    D*M(h) = u*M(a) + v*M(b).
Use exact midpoint division and reconstruct the weighted L1 radius by coefficientwise exact division followed by absolute value. The frozen arithmetic is bounded: |f_i|<=14, |h_i|<=35, d<=512, determinants/numerators bounded by 2*35^2, so the coefficient reconstruction numerator is at most 2*(2*35^2)*512*14*35, below 2^53; the original kbound check covers convolution intermediates. BigInt is used for scalar contractions and scaling. This does not justify unbounded Number arithmetic.

On a failed certificate or skipped test, compute the exact forward contraction for that row, keep its scalar result for future proportional hits, and leave both representative convolution vectors unchanged. This is safe because adding a query to the arrival history does not change f or invalidate a certified identity for any other query. Reset the dictionary each batch. Any later row in the original span can still pass the exact test. Every path returns the tight original directed radius. No triangle relaxation is used in the dictionary arms.

The number of forward-style convolutions of partial2 or budget2 never exceeds the matched proportional guard for the same query order: they maintain the same set of previously seen distinct nonzero proportional classes, each new class is either evaluated once or reconstructed from the two vectors, and proportional hits need no new convolution. Hence guard.conv - partial2.conv = partial2.spanHits, with zero rows skipped by both. This is a contraction-count bound, not a time bound. Discovery can cost more than an inexpensive convolution. The dictionary cap is two retained convolved vectors, not a cap on total memory: scalar results and row references for up to the current batch's distinct nonzero proportional classes remain live. All input events are materialized by the shared generator inside the timed solve. No total memory or information-theoretic minimality claim.

Whole2 is a newly matched whole-batch baseline, not a replay of TG-13's original timings. It runs the same first-two/prop/certificate tests as a prepass, rejects at the first escaped nonproportional row and falls back to proportional guard; it evaluates the retained representatives only when the prepass succeeds. Partial2 instead processes one row at a time. Budget2 tests a nonproportional row only while fewer than two consecutive attempted misses have occurred and min(3*k*l+d,kscore(d)+3*d)>=8*d+32. A success resets the miss count. After two consecutive misses, further tests cease until the next batch; proportional hits are still checked. This fixed structural heuristic may skip a valuable dependency. It is not the IX-49/TG-12 cap theorem, a runtime bound or a learned selector.

## 2. Executed protocol

Node v22.16.0, Linux AMD EPYC 9V74, affinity CPU0. Original IX-48 kernel hash verified. Fresh dimensions 128,512, seeds 140801/140802, nine shapes, eight batches of eight queries: 36 cases, 2,304 queries per arm per roster, eight arms and three shuffled repetitions, 864 timed solves. Stable2/sparse2 use stable operators; churn2, lateescape, interleaved and earlyescape reset f every batch. Full queries have independent first-eight anchor columns. Rank-two queries include rational mixtures of 2a,3b and sign/scale variations, with a,b independently anchored. Lateescape sends six in-span rows before an outsider; interleaved has two escapes and subsequent genuine in-span hits; earlyescape deliberately makes the second representative an unrelated direction. Proportional generates a fresh primitive per batch; repeat keeps it. All arms share generator and input costs. No future query access by partial2/budget2; whole2 receives the current batch. Memo/adjoints reset when f resets; dictionary resets every batch even with stable f.

Timed wall includes basis construction, generator, certificate, plans, contractions, all reconstruction, radius assertion and output retention. Excludes outer reference, comparison, hashing, startup/exit and serialization. Separate dimension processes, fixed shuffled arm order, three repetitions; no discarded completed runs or timing retuning. Timed campaign outer elapsed 4.89 s and 27.00 s; user CPU 4.61 and 26.66 s; whole-process maximum RSS 105628/118628 KiB. These are campaign resources, not per-arm memory. Single host descriptive measurements, no significance or cross-host confirmation. Eager and lazy use inherited global enclosure, so compare them separately from equal-radius forward/guard/memo/whole/partial/budget. No QPU/GPU.

## 3. Timing

Sum of configuration median elapsed wall ms, lower is better.

| Shape | Forward | Guard | Memo | Eager | Lazy | Whole2 | Partial2 | Budget2 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 1658.138 | 1381.574 | 1469.887 | 889.355 | 891.953 | 1179.271 | 1053.393 | 1063.149 |
| Stable2 | 249.710 | 202.707 | 236.952 | 77.344 | 80.125 | 108.258 | 123.535 | 129.355 |
| Churn2 | 233.641 | 190.925 | 224.938 | 148.329 | 167.603 | 94.434 | 97.180 | 92.432 |
| Sparse2 | 45.544 | 38.266 | 42.006 | 40.578 | 35.087 | 35.896 | 40.720 | 40.774 |
| Lateescape | 255.917 | 209.780 | 244.858 | 168.056 | 174.708 | 234.548 | 128.620 | 129.388 |
| Interleaved | 249.595 | 207.533 | 204.585 | 149.045 | 152.880 | 194.630 | 154.174 | 164.303 |
| Earlyescape | 239.957 | 219.396 | 196.086 | 152.978 | 146.502 | 198.252 | 194.001 | 187.902 |
| Full | 237.703 | 236.159 | 248.222 | 61.003 | 61.440 | 236.398 | 239.726 | 239.595 |
| Proportional | 74.825 | 40.897 | 37.626 | 46.454 | 37.820 | 37.897 | 36.910 | 40.788 |
| Repeat | 71.246 | 35.911 | 34.615 | 45.567 | 35.788 | 38.958 | 38.528 | 38.612 |

Primary gate 1: partial2/whole2=0.658920835 on lateescape+interleaved (282.794 vs 429.177 ms, threshold <=0.85), and convolutions 224 vs 416. Pass. Gate 2: budget2/best fixed exact-radius comparator=1.009261502 (best partial2, threshold <=1.05). Pass. Partial2/guard=0.76245 and partial2/forward=0.63528 overall. Partial2/lazy=0.86326 on lateescape+interleaved, but 1.181 on the entire roster; it is not uniformly faster than wide-radius adjoints. Churn2 partial2 and budget2 beat lazy even at the tighter radius. Stable2 eager remains strongest on this roster. Full-rank partial2/guard=1.0151, earlyescape partial2 saves no convolutions and has 0.9786 ratio vs whole2; timing differences in equivalent service counts are descriptive, not attributed to a mathematical compression. Worst single partial2/guard case 1.9548 (d128 seed140801 sparse2); worst budget2/guard 1.4394 (d128 seed140801 stable2). CPU sums of case medians ms: forward 1658.044, guard 1381.496, memo 1469.913, eager 889.476, lazy 891.699, whole2 1179.054, partial2 1051.443, budget2 1063.056.

## 4. Structural counters and negative controls

Counters sum one deterministic record per case. Peak is a maximum.

| Counter | Guard | Whole2 | Partial2 | Budget2 |
|---|---:|---:|---:|---:|
| Convolutions | 1504 | 1120 | 928 | 1056 |
| Proportional hits | 800 | 800 | 800 | 800 |
| Nonproportional span hits | 0 | 384 | 576 | 448 |
| Post-miss span hits | 0 | 0 | 64 | 64 |
| Proportional comparison pair visits | 103342 | 103760 | 103342 | 103342 |
| Pivot visits | 0 | 480 | 480 | 480 |
| Certificate coordinate visits | 0 | 164192 | 185952 | 144032 |
| Radius reconstruction visits | 0 | 122880 | 184320 | 143360 |
| Span-test misses | 0 | 0 | 416 | 224 |
| Skipped span tests | 0 | 0 | 0 | 320 |
| Whole-batch rejections | 0 | 128 | 0 | 0 |
| Peak representative vectors | 0 | 2 | 2 | 2 |

Partial2 saves 576/1504 = 38.30% of guard convolutions overall. Direct forward has 2304 convolutions, memo 1476 (828 memo hits including within-batch hits), eager 148 full builds, lazy 136 full builds and 232 partial coordinate builds. All exact-radius arms match the forward result digests for all 2304 queries; the two global enclosing adjoint arms match each other. The radius contract differs.

| Shape | Guard conv | Whole2 conv | Partial2 conv | Budget2 conv | Partial2 post-miss span hits |
|---|---:|---:|---:|---:|---:|
| Stable2 | 192 | 64 | 64 | 64 | 0 |
| Churn2 | 192 | 64 | 64 | 64 | 0 |
| Sparse2 | 192 | 64 | 64 | 192 | 0 |
| Lateescape | 224 | 224 | 96 | 96 | 0 |
| Interleaved | 192 | 192 | 128 | 128 | 64 |
| Earlyescape | 192 | 192 | 192 | 192 | 0 |
| Full | 256 | 256 | 256 | 256 | 0 |
| Proportional | 32 | 32 | 32 | 32 | 0 |
| Repeat | 32 | 32 | 32 | 32 | 0 |

The mixed-escape reduction is 192/416 = 46.15% in convolutions. Lateescape benefits by preserving already valid span results before the miss; interleaved proves actual reuse after the miss. In earlyescape the first two independent representatives span a and an outsider c, whereas later nonproportional mixtures involve b. A two-representative dictionary with fixed admission cannot recover those mixtures. This is a deliberate failure of representative selection; correct direct fallback is retained. The budget skips all 128 potentially useful sparse span hits, plus 64 earlyescape and 128 full-rank tests. It reduces coordinate visits while giving back some reuse, with no aggregate timing improvement over partial2. No broader competitive ratio claimed.

## 5. Validation and reproduction

Independent schoolbook reference at d16: 128 fixtures, eight cyclic orderings per fixture (1024 permutations). Includes zero query, zero operator, rational weights, repeated rows, escapes and wrong representative orders. Each schoolbook convolution is compared with the pinned kernel, then all three dictionary arms compared against schoolbook-derived intervals. Per theory campaign: 131072 coefficient comparisons, 98304 interval predicates (4 per query triple across 3 arms), 384 post-miss span hits, 1216 span hits and 1216 saved contractions vs guard for partial2. Budget2 skips 640 tests. Checks dictionary cap and convolution count bound in every ordering. Theory receipts byte-identical; elapsed 0.35 and 0.36 s respectively.

864 timed solves: 221184 recorded matched interval predicates. Independent one-repeat replay 288 solves: 73728 predicates, all pass; all 288 deterministic case-arm records, exact-radius counts and SHA256 output digests match. Replay dimension elapsed 2.02 and 9.92 s, maxRSS 103048/117336 KiB. These are separate replay observations, not included in performance medians. No Lean or hosted CI.

From tg14:
    python3 verify.py
    taskset -c 0 node tg14.js theory > /tmp/tg14-theory.json
    taskset -c 0 node tg14.js timing 128 1 > /tmp/tg14-a128.json
    taskset -c 0 node tg14.js timing 512 1 > /tmp/tg14-a512.json
    python3 verify.py /tmp/tg14-theory.json /tmp/tg14-a128.json /tmp/tg14-a512.json

Use an available CPU index, repetition count 3 for new timing. TG14_KERNEL optionally points to a local copy of the exact pinned kernel. Source and kernel pins in verify.py. Concatenate receipt.b64.00..04, base64 decode and gzip decompress. Compact archive contains all 864 wall/CPU timing samples, one-repeat times, deterministic counters, exact counts and result digests deduplicated within case, theory receipt. No raw individual result-vector archive. Archive raw SHA256 74cfa6ac3a6035640ef18a553ea9b69c591ed04004ce8ba5eb8ab4ce4b3402b5; base64 d3e9c92325ec9a1263c1055cf96abad4f101b97c989e7fcf670ac3ad3e392577. Local and remote source/receipt/verifier blobs match. Git CLI DNS lookup unavailable; GitHub connector commits/readbacks supply remote publication. No hosted CI.

## TG-15 proposed

Test an admission/replacement rule for the two-representative dictionary with a small probationary scalar history. The earlyescape control shows why a fixed first-two policy is brittle. A possible policy stores the convolution vector of a new promising out-of-span row, replaces the less useful prior representative only after a certified repeated relation, and charges every reconstruction/replacement. Compare against fixed partial2, rank-three capacity, proportional guard, and exact-radius forward with fresh order permutations, delayed recurrence and churn. Separate metadata-only prospective estimates from actual wall timing, and keep a fixed two-vector memory contract where possible. Also test a matched exact-radius fast adjoint-plus-vector route only if it preserves the same directed interval; comparisons against the global enclosure are a distinct precision tradeoff. No QPU allocation warranted.
