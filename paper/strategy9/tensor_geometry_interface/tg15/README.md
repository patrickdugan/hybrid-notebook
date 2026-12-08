# TG-15: Certified adaptive representative replacement

**Verdict: TARGETED_REPAIR_GAIN; AGGREGATE_GATE_FAIL.** Three-slot probation with two retained convolution vectors repairs initial wrong-plane admission. It reduces early/delayed elapsed time 33.05% and charged contractions 47.06% versus fixed2. The aggregate exact-radius winner is fixed3; repair3 is 9.34% slower and misses the 5% threshold. Retain the two-vector repair option only when its capacity constraint is meaningful.

Parent [TG-14](https://github.com/patrickdugan/hybrid-notebook/tree/258e3114b9193d331af7f9fb04c2694f3226777d/paper/strategy9/tensor_geometry_interface/tg14). [Frozen source and prospective protocol](https://github.com/patrickdugan/hybrid-notebook/tree/0fba369cf2d2eb3901812c0479cd6207312a5379/paper/strategy9/tensor_geometry_interface/tg15) before any theory/timing execution. Connector transfer mismatches in equivalent shuffle expression ordering and a semicolon corrected to the exact syntax-checked local bytes before freeze. No preliminary version executed. No applicable AGENTS.md at checked ancestor paths. Generic bounded synthetic signed-shift contractions; no cryptographic recovery, arbitrary-circuit simulation, GPU or QPU.

## Exact replacement mechanism

For a fixed coefficient operator f, z(h)=conv(f,h), M(h)=sum_j z(h)_j*m_j and R(h)=sum_j abs(z(h)_j)*r_j. The pinned kernel supplies nonnegative directed radius weights r_j. All dictionary/guard/memo arms return the original exact directed midpoint and radius. Zero rows return zero. Prior proportional classes have scalar result pairs; an exact cross-product test permits rational signed midpoint and absolute radius scaling with exact divisions.

Fixed2 retains the first two independent query rows and convolved vectors. A nonzero two-column determinant yields Cramer weights, certified against every query coordinate. Fixed3 adds the first independent escape and selects a nonzero third-column minor. For rank <=3 the signed determinant numerators w and positive denominator D satisfy D*h=sum_i w_i*a_i. Exact convolution linearity gives D*z(h)=sum_i w_i*z(a_i). Reconstruct each coefficient by checked division and accumulate the tight weighted L1 radius; compute the midpoint from scalar contractions. Number arithmetic is bounded by the frozen coefficient ranges: |f_i|<=14, |h_i|<=42, d<=512, determinant/numerator <=6*42^3 for a three-by-three minor, convolution coefficient <=512*14*42, and a three-term numerator <=3*6*42^3*512*14*42 < 2^53. The pinned kbound check covers convolution intermediates, and coefficient reconstruction additionally checks safe integers and divisibility. Scalar arithmetic uses BigInt. No arbitrary precision claim for unbounded inputs.

Repair1 and repair3 retain two convolved vectors plus respectively one or three probationary row references. Their scalar results remain in the same seen-class history as the guard. On a nonproportional escape, examine newest probation entries first and the two current representatives in order. Certify a pair spanning the current row, with both weights nonzero and a nonzero determinant. Only then keep one representative, evict the other, recompute the probationary vector, and reconstruct the current query. If no proposal succeeds, contract current row directly and append to bounded probation history. Evicted row references enter probation and promoted ones are removed. All metadata is current-batch only; no future row used. Replacements never invalidate already emitted results. A replacement costs one charged convolution, the same number as direct current service. Subsequent successful span hits earn the saving.

Let U count distinct nonzero proportional classes in a batch. The matched guard computes U convolutions. For every dictionary, each new class either costs one convolution or is a span hit; each replacement adds one rebuild to the span-hit path. Thus conv=U-spanHits+rebuilds, with rebuilds<=spanHits. The count never exceeds guard, independent of arrival order. This is not a bound on elapsed time because candidate discovery, reconstruction and rebuild magnitudes differ. The retained-vector contract counts two or three logical dictionary entries; all earlier scalar summaries, query row references, convolution scratch and garbage-collector memory are outside this count. No total memory/byte saving established.

A single swap cannot repair a disjoint plane. If current span W and desired span V are two-dimensional with W intersection V={0}, a candidate plane spanned by nonzero a in W and p in V meets V only in span(p). A nonproportional new row in V cannot certify such a pair. The switch control explicitly uses independent anchors for disjoint planes; even three retained representatives with fixed admission may miss later mixtures. No competitive-ratio guarantee or pooled acquisition theorem imported from IX-49.

## Frozen execution

Node v22.16.0, Linux AMD EPYC 9V74, CPU0 affinity. Pinned original IX-48 kernel. d128/512, two fresh seeds 150801/150802, six batches of ten queries for each of nine shapes. 36 cases, 2160 queries per arm per roster. Stable2 and sparse2 have rational mixes of two anchored rows, fixed operator; early has wrong second row, delayed inserts another independent miss before the first useful recurrence; interleaved starts with correct plane; switch changes query plane inside batch; permuted shuffles a mixed sequence; full has ten independent anchor directions; repeat uses one recurring proportional primitive. Early/delayed/interleaved/switch/permuted reset operator each batch, others stable. All generator work charged; only current and previously seen rows used by dictionary policies. Exact-radius forward, guard, memo and four dictionary arms are matched. Eager/lazy use the inherited global enclosing radius and meet the same normalized bound, but are not equal-tightness controls.

Nine arms, three shuffled repeats per case, 972 timed solves, separate dimension processes. Solver clock covers cosine basis, event generation, all planning, certificates, convolution/rebuild, decoding, checks of radius bound, and output retention. Reference solve, outer matched checks/hash, launch/exit and serialization excluded. No warmup discard or retuning. Whole campaign outer times 5.50s (d128), 30.38s (d512); user CPU 5.18/29.93s; process peak RSS 105596/115548 KiB. Whole-process RSS is not per-arm memory. One virtualized host, descriptive timing only.

## Timing

Sum of case median wall ms:

| Shape | Forward | Guard | Memo | Eager | Lazy | Fixed2 | Repair1 | Repair3 | Fixed3 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 1665.928 | 1488.983 | 1528.622 | 801.119 | 861.740 | 1249.819 | 1155.362 | 1125.673 | 1029.547 |
| Stable2 | 226.569 | 182.113 | 188.519 | 73.730 | 65.502 | 96.272 | 94.589 | 92.817 | 80.474 |
| Sparse2 | 40.680 | 35.653 | 52.891 | 40.284 | 39.519 | 35.089 | 39.119 | 55.286 | 40.771 |
| Early | 219.101 | 187.574 | 188.856 | 113.773 | 118.647 | 185.644 | 116.610 | 127.668 | 109.011 |
| Delayed | 214.336 | 197.598 | 214.017 | 114.535 | 126.893 | 206.196 | 153.224 | 134.672 | 111.768 |
| Interleaved | 246.298 | 195.481 | 203.672 | 121.577 | 130.465 | 121.001 | 147.386 | 113.468 | 117.486 |
| Switch | 220.744 | 240.795 | 228.140 | 121.431 | 129.742 | 204.785 | 207.616 | 213.251 | 192.256 |
| Permuted | 215.501 | 189.365 | 196.026 | 112.646 | 139.600 | 144.540 | 129.495 | 130.417 | 114.357 |
| Full | 215.721 | 225.738 | 224.647 | 58.784 | 75.002 | 219.786 | 233.626 | 221.484 | 226.518 |
| Repeat | 66.976 | 34.665 | 31.856 | 44.358 | 36.370 | 36.506 | 33.697 | 36.611 | 36.905 |

Gate 1 passes: repair3/fixed2=0.669505 on early+delayed (262.340 vs 391.841 ms, threshold <=0.90); 216 vs 408 charged convolutions. Gate 2 fails: repair3/strongest fixed exact comparator fixed3=1.093367 (threshold <=1.05). Repair3/fixed2=0.900669 overall; wins 21/36 case medians vs fixed2. On sparse2 repair3 incurs 1.576x aggregate and worst single-case 2.494x (d128 seed150801), despite identical convolution count and no replacements. Timing variability and implementation overhead may account for such differences; no isolated attribution. In switch and full all dictionary policies have identical convolution count; candidate tests are additional work, no arithmetic savings. Fixed3 uses 50% more logical retained vectors than repair3. Eager and lazy faster overall under the wider radius contract. CPU sum of medians ms forward 1662.456, guard 1489.144, memo 1528.790, eager 801.251, lazy 861.865, fixed2 1249.934, repair1 1155.451, repair3 1125.793, fixed3 1029.315.

## Structural results

| Shape | Guard conv | Fixed2 | Repair1 | Repair3 | Fixed3 |
|---|---:|---:|---:|---:|---:|
| Stable2 | 168 | 48 | 48 | 48 | 48 |
| Sparse2 | 168 | 48 | 48 | 48 | 48 |
| Early | 192 | 192 | 96 | 96 | 72 |
| Delayed | 216 | 216 | 144 | 120 | 96 |
| Interleaved | 192 | 96 | 96 | 96 | 96 |
| Switch | 240 | 192 | 192 | 192 | 192 |
| Permuted | 192 | 124 | 104 | 103 | 96 |
| Full | 240 | 240 | 240 | 240 | 240 |
| Repeat | 24 | 24 | 24 | 24 | 24 |
| Total | 1632 | 1180 | 992 | 967 | 912 |

One deterministic record per case, not summed over repetitions. Forward 2160 convolutions, memo 1612 (548 memo hits), eager 136 full builds, lazy 128 full and 152 coordinate builds. All dictionary and guard arms have 528 proportional hits and 84198 proportional pair visits. Fixed2/repair1/repair3/fixed3 span hits 452/695/720/720. Repair1 and repair3 both make 55 replacements and charged rebuilds, 188/213 later span hits respectively. Repair3 reduces 213 contractions relative to fixed2, including rebuilds. Three-slot history saves 24 further contractions on delayed and one on permuted vs one slot. Repair1/repair3 candidate tests 827/1691; total certificate visits fixed2 146616, repair1 228484, repair3 241955, fixed3 232716; radius visits 143872/222208/230400/230400. Pivot visits 432/3923/7811/813 respectively. Costs of rejected candidate tests are included in timed wall. Identical total span hits for repair3 and fixed3 on this roster, but 55 repair rebuilds account for their contraction gap; no equivalence claim on other sequences.

## Audit and reproduction

Independent d16 schoolbook audit across two separate seeds, nine shapes, six batches, ten cyclic query orderings; injected zero query in first ordering and zero operator in second. 1080 orderings, 172800 independent coefficient checks, 172800 interval predicates across four dictionary arms. Repair3 makes 185 replacements, records 588 later span hits, saves 3514 contractions relative to guard. Every logical retained-vector bound and contraction ledger checked. Theory replay byte-identical, outer elapsed 0.45/0.40s. 972 timed solves pass 233280 matched interval predicates; one-repeat replay 324 solves passes 77760, all case-arm counters, exact-radius counts and output digests match. Replay elapsed 2.04/11.34s. Timed exact arms all match forward digests; enclosing adjoints match each other. Reference is original pinned kernel; independent schoolbook audit limited to d16.

From tg15:
    python3 verify.py
    taskset -c 0 node tg15.js theory > /tmp/tg15-theory.json
    taskset -c 0 node tg15.js timing 128 1 > /tmp/tg15-a128.json
    taskset -c 0 node tg15.js timing 512 1 > /tmp/tg15-a512.json
    python3 verify.py /tmp/tg15-theory.json /tmp/tg15-a128.json /tmp/tg15-a512.json

Use allowed CPU index, repetition argument 3 for fresh timings; TG15_KERNEL optionally points to exact pinned kernel copy. Concatenate receipt.b64.00..04, base64 decode, gzip decompress. Compact archive retains all original and one-repeat wall/CPU samples, all deterministic counters, exact counts, result digests deduplicated within case and theory receipt. No per-query raw vectors archived. SHA256 JSON 69c32148374e4ad02e7318a5462cdda5ab6fe34b60fd8f9bf46e216d4c0a57aa; concatenated base64 f8d4a328ae737bf309590ffe9f907d3fe18689d7b45fbe07dbe86309edfb9706. Source/kernel pins in verifier. Local replay and remote Git blob comparisons passed. No hosted CI, Lean, native C++ or independent physical-host confirmation.

## TG-16 proposed

Keep fixed3 as the strongest exact-radius baseline; retain fixed2 and repair3 for constrained capacity. Examine a two-plane turnover policy with metadata-only prefilter and complete two-vector replacement after multiple certified recurrences, explicitly charging two rebuilds. A current-row miss can fund only one direct contraction, so full replacement introduces an extra acquisition cost. Use the TG-12 prefix guard or a separately proved amortization rule, and include adversarial alternating planes, sparse service and full-rank negatives. Freeze matched prospective tests with both fixed3 and a capacity-four dictionary. The present single-swap repair does not solve disjoint-plane turnover. No QPU needed.
