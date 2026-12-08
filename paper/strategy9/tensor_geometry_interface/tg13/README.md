# TG-13: certified rank-two midpoint and directed-radius dictionary

**Verdict: EXACT_DEPENDENT_QUERY_GAIN; GENERAL_DISPATCH_GATE_FAIL.** Discovered rank-two exact-radius reuse passes the dependent-family gate (0.634499 of proportional guard). Its enclosing-radius variant fails the aggregate gate (1.313706 of eager full adjoint). Retain a specialized dictionary path for certified dependence and a matched adjoint comparator.

Parent [TG-12](https://github.com/patrickdugan/hybrid-notebook/tree/458c62ee82ddb6bbaa5f6e1f77dc905de880ad2f/paper/strategy9/tensor_geometry_interface/tg12). [Protocol and source hashes frozen before execution](https://github.com/patrickdugan/hybrid-notebook/blob/c8ace650941385f1077b3871ff1bc17470339072/paper/strategy9/tensor_geometry_interface/tg13/PROTOCOL.md). Source subsequently published with the identical Git blob hash. Applicable AGENTS.md checked at the repository and ancestor paths; none found. Generic bounded synthetic signed-shift observable contractions. No cryptographic input, arbitrary-circuit simulation, GPU or QPU.

## Certificate and proof

Let h_i in Z^d denote the arriving query rows, a a nonzero representative, and p a coordinate with a_p nonzero. Find a second representative b and coordinate q with nonzero determinant Delta=a_p*b_q-a_q*b_p. If none exists among the rows, every row is proportional to a (verify this by the rank-one equations). The all-zero batch has rank zero.

For the rank-two case, Cramer's rule gives D=abs(Delta), u_i=sign(Delta)*(h_ip*b_q-h_iq*b_p) and v_i=sign(Delta)*(a_p*h_iq-a_q*h_ip). Check D*h_ij=u_i*a_j+v_i*b_j at every coordinate j. If these checks pass, the rows are in the span and the nonzero minor proves rank exactly two. A failed check rejects this basis and, since a,b are independent, rejects rank <=2. No unchecked modular or numerical rank decision is used. Declared mode receives representative indices on the constructed low-rank batches and verifies them, otherwise it falls back. Discovered mode scans the current rows only. Both reject rank-three or higher and fall back to the exact proportional guard. Declared metadata is a privileged comparator, not a discovered policy.

For any fixed operator f, write z(h)=conv(f,h) and M(h)=sum_j z(h)_j*m_j. Then D*z(h_i)=u_i*z(a)+v_i*z(b) and D*M(h_i)=u_i*M(a)+v_i*M(b). The representative midpoints are integers in the pinned directed fixed-point kernel; the midpoint numerator is exactly divisible by D. For rank one take D=abs(a_p), u_i=sign(a_p)*h_ip, v_i=0; rank zero gives zero.

The exact directed radius is R(h)=sum_j |z(h)_j|*r_j, r_j>=0. Retaining the one or two representative convolution vectors permits checked exact coefficientwise division followed by absolute value, reproducing R(h_i). Alternatively, the scalar summary radius satisfies
    R(h_i) <= ceil((|u_i| R(a)+|v_i| R(b))/D).
This follows from the triangle inequality coordinatewise and outward rounding. The inherited global radius G(h_i)=||f||_1 ||h_i||_1 max_j r_j also encloses the same exact forward radius. Taking min of these two enclosing bounds remains safe. In general the tight weighted L1 norm of a combination is not determined by the two individual norms alone (e.g., equal versus opposite unit vectors); the exact path preserves the needed coefficient information. Bound mode needs only scalar summaries after representative evaluations in principle; the frozen implementation still retains the representative vectors until the batch returns. No measured memory saving is claimed.

The bounded Number arithmetic is exact under the frozen sizes and coefficient bounds. f magnitude <=14, h magnitude <=35; the original kbound check covers the chosen convolution. Determinants/numerators have magnitude <=2*35^2 and the combined coefficient numerator is bounded by 2*(2*35^2)*512*14*35, below 2^53. Exact radius reconstruction checks safe integer numerator and divisibility; scalar contraction uses BigInt. These arguments do not license unbounded inputs. Directed radius comparisons use the original synthetic normalization denominator, not an acceptance probability.

## Frozen benchmark

Node v22.16.0 on Linux AMD EPYC 9V74, affinity CPU0. D=128,512, seeds 130801/130802, eight shapes, eight batches of six queries, 32 cases and 1536 queries per arm per roster. Dense2 and sparse2 use a,b and four nonproportional mixtures, with the first two anchor coordinates certifying independence. Rational2 uses 2a,3b and four other integer mixtures; recovering mixtures can require a rational combination of these representatives; f changes each batch. Proportional generates a new primitive each batch; repeat retains one primitive. Full has rank at least three by its first three anchor columns. Latefail perturbs the last coordinate of the sixth query in an otherwise rank-two batch, giving rank three, and changes f every batch. Mixed interleaves rank-two, rank>=3, proportional and latefail cases and changes f every two batches. All values are synthetic. Timed policies process one batch at a time and invalidate caches on resets. Fixtures are materialized inside the solver, with no future-query access in policy decisions. Every arm pays the same generator costs, including the construction of declared metadata.

Nine arms: pinned forward, sparse cross-product proportional guard, persistent primitive memo, eager full adjoint, lazy support/full-quote acquisition, declared exact/bound dictionaries and discovered exact/bound dictionaries. Eager and lazy use the original global enclosing radius; grouping and memo preserve exact forward radii. Consequently comparisons to eager/lazy have a different radius contract (both meet the shared limit); exact-radius comparisons use forward, guard and memo separately. Dictionary rejection falls back to proportional guard for the whole batch, including the latefail dependent subset. The implementation deliberately has no partial rank-three rescue. Rank-one discovery still scans dense columns for second pivots and the exact decoder reconstructs dependent coefficient vectors even for proportional rows, so proportional guard is a relevant cheap comparator.

Three repetitions per case, deterministic shuffled arm order, separate process per dimension, 864 timed solves; timed wall includes basis construction, generation, grouping, certificate, acquisition, contraction, decoder, radius assertions and retaining outputs. Excludes outer reference, comparison, hash, startup/exit and serialization. No retuning, no dropped completed observations. Whole timed tranche elapsed 4.40 s and 21.83 s; user CPU 4.09 and 21.49 s; process maxRSS 87884 and 121436 KiB. RSS is whole-process, not per-arm total memory. One-repeat replay elapsed 1.75 and 8.02 s (maxRSS 81324 and 120988 KiB). No native C++/cross-host confirmation, hosted CI, confidence intervals or statistical inference.

## Timing

Sum of configuration median elapsed ms:

| Shape | Forward | Guard | Memo | Eager | Lazy | Declared exact | Declared bound | Discover exact | Discover bound |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 1101.721 | 1021.672 | 1012.486 | 651.476 | 659.400 | 855.503 | 833.086 | 900.525 | 855.847 |
| Dense2 | 193.171 | 192.057 | 205.861 | 60.003 | 66.745 | 124.847 | 104.901 | 107.216 | 100.770 |
| Sparse2 | 51.406 | 43.408 | 38.949 | 40.806 | 38.599 | 49.475 | 41.946 | 41.044 | 37.792 |
| Rational2 | 180.528 | 172.741 | 164.777 | 144.503 | 140.194 | 87.887 | 91.777 | 110.746 | 89.429 |
| Proportional | 61.603 | 50.252 | 37.871 | 43.899 | 39.002 | 43.272 | 48.911 | 55.884 | 38.838 |
| Full | 184.529 | 184.356 | 184.169 | 67.106 | 58.809 | 185.952 | 183.452 | 196.407 | 203.731 |
| Latefail | 202.515 | 185.486 | 192.362 | 135.436 | 145.718 | 190.430 | 189.391 | 200.694 | 189.161 |
| Mixed | 162.972 | 152.294 | 152.606 | 112.201 | 130.077 | 131.272 | 132.465 | 147.203 | 156.790 |
| Repeat | 64.997 | 41.078 | 35.891 | 47.521 | 40.255 | 42.367 | 40.244 | 41.332 | 39.338 |

The first frozen gate passes: discovered exact rank-two-strata sum 259.006 ms / guard 408.206 ms = 0.634499 (threshold <=0.85). The second fails: discovered bound/eager 1.313706 (threshold <=1.05). Discovered exact/eager 1.382285. Relative to the strongest exact-radius fixed baseline (memo), discover exact is 0.889421 and discover bound is 0.845293; the latter enlarges some intervals. On rational2 churn, discover exact/lazy=0.7900 and bound/lazy=0.6379. On dense2 the stable eager adjoint remains faster. On proportional controls exact discovery/guard=1.1121; on full and latefail 1.0654 and 1.0820. Worst single exact-discovery/guard case 1.49997 (d512, seed130801, proportional). Worst bound/guard 1.50415 (d128, seed130802, full). These are descriptive timings, no universal advantage or tail latency claim.

CPU median sums (ms): forward 1101.841, guard 1021.677, memo 1012.549, eager 651.601, lazy 659.568, declared exact 853.952, declared bound 833.169, discover exact 900.511, discover bound 855.435. Differences between declared and discovered are not an isolated causal measurement of the pivot scan.

| Counter | Forward | Guard | Memo | Eager | Lazy | Declared exact | Discover exact | Discover bound |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Convolutions | 1536 | 1144 | 1116 | 0 | 0 | 760 | 760 | 760 |
| Full builds | 0 | 0 | 0 | 100 | 88 | 0 | 0 | 0 |
| Partial coordinates | 0 | 0 | 0 | 0 | 400 | 0 | 0 | 0 |
| Pivot visits | 0 | 0 | 0 | 0 | 0 | 208 | 115568 | 115568 |
| Certificate coordinate visits | 0 | 0 | 0 | 0 | 0 | 337920 | 440440 | 440440 |
| Radius reconstruction visits | 0 | 0 | 0 | 0 | 0 | 248320 | 248320 | 0 |
| Exact radius matches | 1536 | 1536 | 1536 | 0 | 0 | 1536 | 1536 | 1152 |

One deterministic record per case, not summed across repetitions. Declared bound has the same counters as declared exact except zero radius reconstruction visits. Discovered paths correctly certify 104 rank-two and 72 rank-one batches; all 80 out-of-span batches rejected. Both avoid 776 forward convolutions vs direct, or 384 vs guard overall. Rank-two strata specifically use 192 vs 544 guard convolutions (64.7059% reduction). Exact radius matches all queries. Bound mode enlarges 384 queries, preserves 1152, mean radius ratio 1.112186 and maximum 2.749332; no zero forward radii in timing roster and no global-bound clamps triggered. Eager/lazy mean radius ratio 411.496214, maximum 1342.680721. All meet normalized radius limit 0.005; ratio statistics do not imply the absolute radius is large. The separate exact arithmetic audit includes zero queries and checks enclosure without dividing by zero.

## Verification and reproduction

Independent d16 schoolbook negacyclic reference, 128 fixtures split equally among rank0/1/2 and rank-three latefail, six cyclic permutations per fixture. 576 accepted cases (192 per rank), 192 rejections, 55296 schoolbook coefficient checks and 27648 exact/enclosing interval comparisons per theory campaign. Byte-identical theory replay. Theory elapsed 0.34 s and 0.33 s respectively. Timing and one-repeat replay compare to pinned exact forward; 165888 + 55296 = 221184 recorded interval predicates, 288/288 deterministic case-arm counters, exact/loose radius statistics and result SHA256 digests matched. Timing digest also agrees for all exact-radius paths with forward, for both bound paths with one another, and for eager/lazy. The theory audit provides independent convolution checks for small fixtures only. No Lean verification, sanitizer or hosted CI run.

From tg13 (requires the pinned sibling IX-48 kernel):

    python3 verify.py
    taskset -c 0 node tg13.js theory > /tmp/tg13-theory.json
    taskset -c 0 node tg13.js timing 128 1 > /tmp/tg13-a128.json
    taskset -c 0 node tg13.js timing 512 1 > /tmp/tg13-a512.json
    python3 verify.py /tmp/tg13-theory.json /tmp/tg13-a128.json /tmp/tg13-a512.json

Use an available logical CPU index and repetition argument 3 for new timings. TG13_KERNEL optionally points to a local copy of the exact kernel. Concatenate receipt.b64.00..04, base64 decode and gzip decompress. Compact archive retains all three timing/CPU samples, one replay timing/CPU sample, all deterministic counters/radius statistics, hashes and theory receipt; identical per-arm digests within a case stored once. It does not contain raw per-query output vectors. Archive SHA256 raw 03cc9447e5e675e929b4eb0b3b7b14452992df806fb2881bbe445629804c75cd, concatenated base64 d21820dae2b0ae5fec40420fd2045224ed1e4046a30c83a6fd247703a1d27cc2. Source and kernel SHA256 pinned in verifier. Original source, five archive parts, verifier and verifier log all verified against local Git blob hashes.

## TG-14 proposed

Exploit the useful churn regime with a certified partial dictionary: allow rank-one fast scaling and preserve the accepted low-rank subset if a later row escapes the span. Compare a bounded-rank incremental exact dictionary against cheap proportional guard, lazy/eager adjoint and direct forward, with independently seeded mixed-rank and short/stable streams. Charge every pivot, certification, reconstruction and fallback. Include same-radius comparators and an explicit radius-quality budget; avoid claiming speed at equal precision from comparisons to the wide global enclosure. A small adaptive dictionary should retain exact center/radius semantics and skip further discovery when the current structural quote predicts a loss. Keep no general timing or nonseparable competitive guarantee unless separately established. No QPU work warranted.
