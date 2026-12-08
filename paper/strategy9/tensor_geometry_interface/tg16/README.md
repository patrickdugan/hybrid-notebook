# TG-16: Prefix-safe full two-vector turnover

**Verdict: TARGETED_TURNOVER_GAIN; AGGREGATE_GATE_FAIL.** Turn25 repairs disjoint-plane changes, reducing charged convolutions 48.15% and elapsed time 19.93% versus single-swap repair on switch+cold. Fixed4 is the strongest exact-radius fixed comparator overall; turn25/fixed4=1.108444 exceeds the frozen 1.05 aggregate threshold. Retain fixed4 where its logical capacity is affordable; turn25 is the useful constrained-capacity pilot.

Parent [TG-15](https://github.com/patrickdugan/hybrid-notebook/tree/b07d3c4ebba1ddd0acd4a7c585849e5ce39fc8d7/paper/strategy9/tensor_geometry_interface/tg15). [Protocol and exact source frozen before theory or timing](https://github.com/patrickdugan/hybrid-notebook/tree/4c45863c61c86a3f5cb65d8a28f15fcf0be29caf/paper/strategy9/tensor_geometry_interface/tg16). Source Git blob matched local syntax-checked bytes at first publication. No applicable AGENTS.md found in repository/ancestor paths. Generic bounded synthetic signed-shift scalar observables only. No cryptographic recovery, arbitrary-circuit simulation, GPU or QPU.

## 1. Exact dictionary and turnover

For the fixed operator f and a query row h, let z(h)=conv(f,h), M(h)=sum_j z(h)_j*m_j, R(h)=sum_j abs(z(h)_j)*r_j with the pinned nonnegative radius weights. Prior proportional classes reuse their exact scalar pairs through signed midpoint and absolute radius scaling with checked division. Each dictionary stores independent query rows and their convolved vectors. For dimension r<=4, retain a nonzero r-column minor of those rows (matrix transposed in code), then use Cramer's rule to obtain a positive denominator D and integer weights w for the current row. Verify D*h=sum_i w_i*a_i at every coordinate before using it. Nonzero minor proves independence; when a new row is outside the span, an extending column exists. Linearity yields D*z(h)=sum_i w_i*z(a_i), so exact coefficientwise division followed by absolute value gives the original tight R(h); scalar midpoint combination gives M(h). All exact paths match forward, including its denominator. No loose enclosure comparator in this experiment.

Frozen coefficient bounds are |f_i|<=10, |h_i|<=25, d<=512. Determinants and Cramer numerators have magnitude <=4!*25^4; convolution coefficients have magnitude <=512*10*25; a four-term reconstruction numerator is <=4*(4!*25^4)*512*10*25<2^53. The original kbound check covers convolution intermediates, and reconstruction checks safe integers/divisibility. Scalar contractions use BigInt. No claim for unbounded Number arithmetic.

Fixed2/3/4 acquire the first independent rows until their capacity, then serve out-of-span rows directly. Repair3 uses the TG-15 single-swap logic with three prior probationary row references. Both new turnover arms first attempt that same single swap. After an unsuccessful swap proposal on a nonproportional active-plane miss, a shadow pair is kept as **row metadata only**. Two previous misses can seed an independent candidate plane. Each subsequent miss can be tested by an exact Cramer relation against this pair; a valid relation with both weights nonzero increments its recurrence count. Failed tests reseed from the last escape and the current row. On an active-span hit or a successful single swap, clear the shadow. Zero/proportional hits bypass shadow work. At two successful shadow recurrences the controller may drop both retained vectors, recompute both shadow vectors and reconstruct the current row, subject to the cap. If denied, serve directly, keeping valid shadow evidence. Evicted row references join the bounded probation list. The rule needs no future query and no declared plane labels. All prior scalar results remain valid. It does not explicitly test that planes are disjoint; the certificate works for any independent candidate and the fixtures include disjoint anchored planes.

Logical retained vector cap two for repair3, turn0 and turn25, three/four for fixed3/fixed4. Shadow and probation store row references, not convolved vectors. Source drops both old retained entries before constructing the new vectors. Scratch, original query rows, prior scalar results, allocator/GC retention and other metadata are outside this cap. No whole-memory byte comparison.

## 2. Prefix-count theorem and the cold-start obstruction

Let U count distinct nonzero proportional classes seen in a batch, equal to the proportional guard's contraction count. Let C count all charged forward-style convolutions including rebuilds. For ordinary new-class service the increment to C is at most one: direct/initial build costs one, ordinary span reconstruction costs zero, and a single swap costs one rebuild. A full turnover costs exactly two rebuild convolutions; it replaces the one direct contraction for the current row, incurring one extra contraction. Proportional/zero queries leave U and C unchanged. Thus if C<=alpha*U on a completed prefix with alpha>=1, ordinary service preserves the inequality at the next new class. Permit a full turnover only when C_previous+2<=alpha*U_new; this also preserves it. Initialization C=U=0 and induction prove the cap for every completed query prefix. Resetting each batch and summing preserves the same bound over completed batches plus current prefix. The source tests alpha=1 (turn0) and alpha=5/4 (turn25) by integer inequalities. This is a count-price model (one unit per convolution), not a cap on actual cycles, wall time, arbitrary weighted work or all overhead. Certificate, pivot, reconstruction and allocation costs are measured separately in wall; no general competitive ratio is implied.

For each dictionary, each new class is either contracted directly/initially or reconstructed as a span hit. Replacement increments rebuilds; hence C=U-spanHits+rebuilds and rebuilds=single+2*turns. Both formulas are checked. In cold, the first plane has only its two independent anchors, so there are no saved contractions before switching. At the first two-recurrence opportunity, U=6 and C_previous=5. Replacing both would give 7/6>1 but <=5/4. With zero slack and no later active-plane hits the same obstruction repeats: no purchase can fit. The 25% allowance buys the two vectors and can repay the extra count through future hits. This is specific to the defined controller and count ledger; it does not make every turnover profitable.

## 3. Frozen execution

Node v22.16.0 on Linux AMD EPYC 9V74, affinity CPU0. Two dimensions 128/512, seeds 160801/160802, eight shapes and four batches of sixteen queries: 32 cases, 2048 queries per arm per roster. Stable has a single rank-two plane, switch has six P rows then ten Q rows, cold two P then fourteen Q, return five P then six Q then five new P, alternating interleaves the two anchored disjoint planes, early begins with a misplaced second representative, sparse has the same switch order with sparse f and rows, full has sixteen independent anchor rows. Stable and full keep the operator fixed across batches; the other shapes replace it each batch. All dictionaries reset each batch (even stable); no persistent cross-batch scalar/adjoint arm in this equal-radius experiment. Generator, exact root basis, planning, all contraction and rebuild, certification, reconstruction, output retention and radius assertion inside solver clock. Reference, outer comparison/hash, startup/exit and serialization excluded. Eight arms, three deterministically shuffled repetitions, 768 timed solves. Whole timing tranche resources: d128 wall 3.20 s, user 2.95 s, sys 0.24 s, process maxRSS 78316 KiB; d512 wall 14.60 s, user 14.27 s, sys 0.32 s, maxRSS 125488 KiB. A streamed launch was rejected by execution interface before running; bounded invocations succeeded, no completed observations dropped. Three repeats on one host, no confidence interval or causal cycle attribution. The common new determinant implementation is a generic recursive cofactor routine for sizes <=4, including the matched repair3 comparator; these are not direct timing replays of specialized TG-15 code. All eight arms have the same tight radius contract.

## 4. Timing and structural results

Sum of configuration median elapsed wall ms (lower is better):

| Shape | Forward | Guard | Fixed2 | Repair3 | Fixed3 | Fixed4 | Turn0 | Turn25 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 746.882 | 750.522 | 644.887 | 642.238 | 596.254 | 539.525 | 657.957 | 598.033 |
| Stable | 116.768 | 116.186 | 64.570 | 76.838 | 61.606 | 53.161 | 59.018 | 64.775 |
| Switch | 103.128 | 97.496 | 84.168 | 91.018 | 87.919 | 69.719 | 74.547 | 82.045 |
| Cold | 98.838 | 91.474 | 93.790 | 97.943 | 91.784 | 66.481 | 114.863 | 69.249 |
| Return | 93.129 | 93.903 | 75.354 | 77.929 | 70.908 | 58.686 | 87.557 | 85.954 |
| Alternating | 98.490 | 104.492 | 98.065 | 91.403 | 87.168 | 68.351 | 90.146 | 81.100 |
| Early | 96.686 | 101.380 | 92.091 | 57.414 | 54.461 | 58.704 | 55.896 | 60.365 |
| Sparse | 43.629 | 46.400 | 41.070 | 48.273 | 41.319 | 54.345 | 66.018 | 40.877 |
| Full | 96.213 | 99.191 | 95.779 | 101.420 | 101.090 | 110.078 | 109.912 | 113.669 |

Targeted turn25/repair3 0.8006611964 (151.294 vs 188.961 ms, threshold <=0.85) and 224 vs 432 contractions: pass. Aggregate turn25/fixed4=1.1084440412 (threshold <=1.05): fail. Turn25/fixed3=1.002985 aggregate, turn25/fixed2=0.927346 and turn25/repair3=0.93117. Worst single turn25/repair3 case 1.71227 (stable d128 seed160801). Cold turn25/turn0=0.60289, and 112 vs 240 charged contractions. Turn25 saves contractions on sparse but absolute times are small; turn0/sparse repair3=1.3676 despite identical structural counts with turn25. This timing difference is descriptive variability and overhead, not a proven effect of cap slack. CPU sum of medians ms in arm order forward 747.000, guard 750.613, fixed2 645.008, repair3 642.359, fixed3 596.338, fixed4 539.634, turn0 658.071, turn25 598.127.

| Shape | Guard conv | Fixed2 | Repair3 | Fixed3 | Fixed4 | Turn0 | Turn25 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Stable | 224 | 32 | 32 | 32 | 32 | 32 | 32 |
| Switch | 256 | 192 | 192 | 192 | 64 | 112 | 112 |
| Cold | 240 | 240 | 240 | 240 | 64 | 240 | 112 |
| Return | 256 | 128 | 128 | 128 | 64 | 192 | 192 |
| Alternating | 256 | 256 | 176 | 160 | 64 | 176 | 176 |
| Early | 240 | 240 | 64 | 48 | 48 | 64 | 64 |
| Sparse | 256 | 192 | 192 | 192 | 64 | 112 | 112 |
| Full | 256 | 256 | 256 | 256 | 256 | 256 | 256 |
| Total | 1984 | 1536 | 1280 | 1248 | 656 | 1184 | 1056 |

Return incurs 192 vs 128 contractions with either turnover policy (50% more) because both switch away and switch back. It is a meaningful negative control for recurrence alone as a lifetime estimate. Alternating incurs no full turnovers and has no contraction benefit over repair3; full rank also incurs no turns and no arithmetic savings. Early single-swap recovery remains intact. Fixed4 spans both independent planes and is strongest in aggregate, requiring four retained vectors. The full-rank fixed4 control retains a capacity-four dictionary with planning/reconstruction overhead but no savings. No universal dominance.

One deterministic record per case, sum except peak/max:

| Counter | Fixed2 | Repair3 | Fixed3 | Fixed4 | Turn0 | Turn25 |
|---|---:|---:|---:|---:|---:|---:|
| Convolutions | 1536 | 1280 | 1248 | 656 | 1184 | 1056 |
| Span hits | 448 | 736 | 736 | 1328 | 960 | 1120 |
| Single replacements | 0 | 32 | 0 | 0 | 32 | 32 |
| Full turnovers | 0 | 0 | 0 | 0 | 64 | 80 |
| Rebuild convolutions | 0 | 32 | 0 | 0 | 160 | 192 |
| Shadow relation tests | 0 | 0 | 0 | 0 | 496 | 352 |
| Shadow hits | 0 | 0 | 0 | 0 | 304 | 160 |
| Later active-span hits after turnover | 0 | 0 | 0 | 0 | 240 | 384 |
| Cap rejects | 0 | 0 | 0 | 0 | 160 | 0 |
| Candidate tests (single swap) | 0 | 4768 | 0 | 0 | 3808 | 2944 |
| Pivot visits | 160 | 16496 | 272 | 368 | 16384 | 14624 |
| Cert coordinate visits | 148512 | 265936 | 240592 | 427664 | 411184 | 407328 |
| Radius coordinate visits | 143360 | 235520 | 235520 | 424960 | 307200 | 358400 |
| Peak retained vectors | 2 | 2 | 3 | 4 | 2 | 2 |

All guard/dictionary arms have 64 proportional hits and 24278 sparse proportional comparison visits. Turn25 spends 192 rebuilds; 80 full turnovers account for 160 and the 32 single swaps for the rest. It saves 224 contractions relative to repair3 overall. Largest observed modeled prefix ratio 7/6 (rounded-up 1166667 ppm) for turn25, 1 for turn0; each has 1984 checked nonzero distinct class prefixes per roster. The 160 cap rejects all occur in cold. Zero/proportional prefixes do not change the ledger. No guarantee of measured time from these counts.

## 5. Verification and reproduction

Independent d16 schoolbook oracle: two seeds, eight shapes, four batches, sixteen cyclic orderings, zero row/operator controls. 1024 orderings, 262144 schoolbook coefficient comparisons, 393216 exact interval predicates across six dictionary arms per campaign. Turn0 makes 432 full turnovers, 312 cap rejects, 1224 later span hits and saves 7416 convolutions relative to guard. Turn25 makes 536 full turnovers, zero rejects, 1576 later span hits and saves 7376 convolutions (thus more turnover does not always improve aggregate contraction savings on reordered controls). 15816 distinct-class prefix checks per turnover arm per theory run. Theory replay byte-identical; each 1.09 s elapsed. Timing campaign 768 solves passed 196608 matched interval predicates; one-repeat replay 256 solves passes 65536, all 256 deterministic case-arm counters and output hashes agree. All exact paths equal forward hashes in every case. Replay elapsed d128 1.41s and d512 5.35s. Schoolbook reference independent for d16 only. No sanitizer, Lean, native C++, second physical host or hosted CI.

From tg16:

    python3 verify.py
    taskset -c 0 node tg16.js theory > /tmp/tg16-theory.json
    taskset -c 0 node tg16.js timing 128 1 > /tmp/tg16-a128.json
    taskset -c 0 node tg16.js timing 512 1 > /tmp/tg16-a512.json
    python3 verify.py /tmp/tg16-theory.json /tmp/tg16-a128.json /tmp/tg16-a512.json

Use an available CPU index and repetition count 3 for new timing; TG16_KERNEL may point to an exact local copy of the pinned kernel. Concatenate receipt.b64.00..03, base64 decode, gzip decompress. Compact archive retains every wall/CPU sample, replay wall/CPU observations, deterministic counters, shared exact output digest per case and theory receipt. Does not include individual output vectors or full prefix ledgers. Raw SHA256 d36b0eebbf26ea5e997e7bf56d1a78a0e02422cbaa2782737dc5fdb9601c7ee7; base64 SHA256 ecc7ae68db52d0f7e129d82183ec273b550b0bb8c065bc7faa461e6af0f4d42c. Source, archive chunks, verifier and verifier log compared to local Git blob hashes. Git CLI DNS failed; connector commits verified. No hosted CI.

## TG-17 proposed

Measure a typed exact-radius dictionary with adaptive retained capacity and actual peak retained bytes (including row metadata and decoder scratch), plus a capacity-matched fixed4 compression experiment. Return and alternating controls suggest maintaining both planes can outperform eviction; ask whether lossless coefficient range packing can fit four vector payloads in the same byte budget as two ordinary vectors. Measure packing/decoding and determinant cost, check safe integer widths, test bounds and overflow fallback before claiming an equal-memory improvement. Compare with native fixed2/3/4 and turnover, freeze independent seeds and order permutations, and keep exact radius semantics. No QPU needed.
