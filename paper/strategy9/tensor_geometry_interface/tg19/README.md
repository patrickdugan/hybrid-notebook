# TG-19: Exact bordered-minor update and cost-aware rank admission

**Verdict: PASS_COST_AWARE_RANK_PILOT.** Both prospective primary and both secondary timing gates pass. The cheap-contraction bypass and block adjugate update retain the targeted rank-six/eight gains. The observed-span credit multiplier never changes an acquisition decision on this roster; the saturation cooldown loses 16 useful late span hits. Keep cost16 as the simpler controller for subsequent confirmation, with credit16 as a measured comparator. The latter has the smallest aggregate median sum here, by just 1.02% versus cost16; no significance is established.

Parent [TG-18](https://github.com/patrickdugan/hybrid-notebook/tree/0e5587a2fb3417366f8aacdacd61f4030d1eb94d/paper/strategy9/tensor_geometry_interface/tg18). [Prospective protocol and exact source hashes frozen before execution](https://github.com/patrickdugan/hybrid-notebook/blob/4a298fa7bbf3f76134145495a5cee25c7adb45ff/paper/strategy9/tensor_geometry_interface/tg19/PROTOCOL.md). The first local compile failed because the parent's own main macro defeated the nested entry-point rename. The corrected pre-execution preparation script checks the pinned parent SHA256 and strips only its benchmark entry point. Generated core header is reproducible, not a modified parent commit. No applicable AGENTS.md found in repository/ancestor paths. Original directed basis and native convolution retained. Generic bounded synthetic signed-shift observables only. No cryptographic workload, arbitrary-circuit simulation, GPU or QPU.

## 1. Exact bordered adjugate update

Let M be a nonsingular r-by-r query minor, D=det(M), A=adj(M), and B=[M u; v^T a]. Then E=det(B)=D*a-v^T*A*u. This follows from the Schur complement s=a-v^T*M^(-1)*u and det(B)=D*s. For E nonzero, the inverse block formula multiplied by E gives

    adj(B) = [ (E*A + (A*u)*(v^T*A))/D   -A*u ; -v^T*A   D ].

The signed D is retained throughout; all top-left divisions are exact over integer matrices since the result is the adjugate. If B is singular, E=0 rejects the candidate column. For an independent arriving row there is an extending nonzero minor; the implementation uses the same first extending column as TG-18. Compute A*u once, search columns using E, and for the accepted column compute v^T*A and the block update. The core update is quadratic in r, plus O(d*r) pivot search in the worst case. A complete cubic adj(B)*B=E*I identity check remains in the measured implementation. Full cofactor rebuild uses r^2 separate Bareiss determinants; the measured update avoids these calls. Rank-one initialization is the scalar determinant and adjugate [1]. The exact per-coordinate query relation D*h=sum_i w_i*a_i uses the positive denominator and signed Cramer weights as in TG-18. The pinned convolution is linear, so reconstruct its coefficients with exact division, accumulate the original weighted absolute-value radius, and combine scalar midpoint contractions. Proportional reuse still uses checked rational scaling. No loosened radius comparator here.

For r<=8 and |h|<=50, determinant and replaced-column/row minors have absolute value <=8!*50^8 < 2^63. A*u and v^T*A are replacement determinants of size r. Their intermediate sums fit int128, as does the update numerator (bounded by twice the square of the maximum minor bound). The inherited Bareiss intermediate product differences obey the same conservative bound. The ordinary |f|<=10, |h|<=50, d<=512 kernel recursion bound is within int64; sparse spike fixtures use the pinned single-nonzero operator path with |f|<=2^31, |h|<=25. A coefficient reconstruction uses int128 numerator and checked narrowing to int64. Original basis weights and all scalar products and sums fit the int256 scalar contract for these bounds. No arbitrary-input proof. Each new width is checked against actual convolution range and remaining units, with publication only after exact certificate construction. Rejections preserve the dictionary and already computed result.

## 2. Frozen admission rule

All arms share native State19 metadata layout, original 6*d int64 convolution scratch and an equal 16*d-byte dictionary arena (forward/guard reserve zero payload). Prior proportional scalar pairs remain in the batch history. update16 matches mix16's width and acquisition decisions, changing only minor preparation. cost16 and credit16 estimate F=min(3*k*l+d,kscore(d)+3*d) with k,l current operator/query support counts. For rank r, relation quote Qrel=(4*r+8)*d+4*r*r and admission quote Qadmit=(4*r+8)*d+8*(r+1)^3. If F<8*d, or current rank positive and F<Qrel, skip rank tests and acquisition and serve directly. Otherwise test relation to the current dictionary when nonempty. On a miss consider admission only with remaining rank/byte capacity. cost16 requires Qadmit<=F. credit16 allows Qadmit<=F*(1+min(3,prior span hits this batch)); after four consecutive failed saturated probes it also skips two subsequent eligible probes, then resumes. A successful relation resets cooldown. No unchecked extensions after skipped tests. The exact width scan is after current direct computation; if the width does not fit, serve already computed result. Reset all dictionary state each batch. All quotes are illustrative structural scores and do not include every actual operation; there is no wall-time cap, general competitive factor, measured cycle quote or proof of admission optimality. Actual scan, certificate, reconstruction, allocation and bookkeeping work is timed.

## 3. Execution and accounted memory

Linux AMD EPYC 9V74, C++20 g++ -O3 -march=native -Wall -Wextra, CPU0. Fresh seeds 190801/190802, dimensions 128/512, thirteen shapes, four batches x sixteen queries. Eleven original TG-18 families with fresh seeds. late8 uses a plane8 prefix (including its half-batch permutations), four separately anchored outsider rows, then four pairwise sums of earlier rows; this is a late-recurrence stress test, not a guarantee that every prefix has rank eight. costshift replaces every third query in a dense plane6 stream with a coordinate query; operator is unchanged inside each batch and regenerated by the parent fixture across batches. Four32/mix32/mix16 use the actual parent algorithms. All arms return the same tight directed center/radius/denominator, checked against independent schoolbook. 52*8*3=1248 timed solves, seeded shuffled order, one process. State construction/reset, all computation, certificate/codec/planning and output retention included in wall. Shared basis/fixture/reference, outer exact comparison and hash, startup/serialization and post-clock destruction excluded. No timing-based tuning or discarded completed measurements. Timed process 2.33 s wall, 2.32 s user, 2440 KiB peak RSS; one-repeat audit 1.40 s wall/user, 2552 KiB RSS; UBSan audit 3.46 s wall, 3.45 user, 3040 KiB RSS. Both final builds warning-free. These are campaign resource totals, not per-arm peak memory. Small absolute timings and three repeats on one host, descriptive only.

State19 sizeof=5552 bytes (112 bytes more than TG-18). All arms use this state size, 48*d scratch bytes, plus dictionary payload 16*d. At d128 explicit workspace 13744 bytes for dictionaries and 11696 for forward/guard; at d512 38320 and 30128 respectively. Run19 separately sizeof=9504. Logical payload peaks verified. This accounts for actual allocation requests and fixed metadata; excludes common input/basis, output/reference beyond Run19, compiler/ABI stack and temporary Rank18/block-update arrays, allocator/runtime and OS. No total-process equality or optimal metadata sizing claim. The common state has identical reserved metadata even when rank is lower. No QPU/GPU.

## 4. Timing

Sum of case median wall ms, lower is better:

| Shape | Forward | Guard | Four32 | Mix32 | Mix16 | Update16 | Cost16 | Credit16 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 68.827 | 67.676 | 55.597 | 56.031 | 61.842 | 51.091 | 48.257 | 47.766 |
| Stable2 | 7.505 | 6.622 | 2.435 | 2.573 | 2.641 | 2.503 | 2.511 | 2.545 |
| Plane4 | 7.510 | 7.828 | 4.181 | 3.692 | 3.758 | 3.875 | 3.970 | 3.801 |
| Plane6 | 7.678 | 7.899 | 5.945 | 6.055 | 4.889 | 4.520 | 4.481 | 4.645 |
| Plane8 | 7.416 | 7.836 | 7.334 | 7.338 | 6.989 | 5.526 | 5.370 | 5.396 |
| Return6 | 7.544 | 7.385 | 5.168 | 5.261 | 4.878 | 4.604 | 4.494 | 4.402 |
| Sparse8 | 1.575 | 1.485 | 1.428 | 1.336 | 4.110 | 3.002 | 1.750 | 1.177 |
| Full | 7.664 | 7.766 | 7.539 | 8.220 | 9.530 | 7.692 | 7.817 | 7.788 |
| Range32 | 2.086 | 2.171 | 2.248 | 2.250 | 2.417 | 2.149 | 2.136 | 2.086 |
| Range64 | 2.265 | 2.385 | 2.586 | 2.295 | 2.318 | 2.300 | 2.287 | 2.251 |
| Gap16 | 1.754 | 1.977 | 2.058 | 2.111 | 4.115 | 2.754 | 1.845 | 1.845 |
| Gap32 | 2.463 | 1.145 | 1.507 | 1.593 | 1.528 | 1.400 | 1.206 | 1.184 |
| Late8 | 7.773 | 7.537 | 7.657 | 7.767 | 8.067 | 6.489 | 6.303 | 6.621 |
| Costshift | 5.592 | 5.641 | 5.511 | 5.541 | 6.597 | 4.277 | 4.090 | 4.025 |

All frozen gates pass:

* Primary credit16/mix32 aggregate = 0.852486070 (<=1.05), 47.765618 vs 56.030966 ms.
* Primary credit16/four32 on plane6+plane8+return6 = 0.782935702 (<=0.85), 14.443150 vs 18.447428 ms; target contractions 320 vs 556.
* Secondary update16/mix16 aggregate = 0.826161669 (<=1.05), 51.091176 vs 61.841620 ms with identical core ledgers.
* Secondary credit16/update16 on sparse8+full+late8+costshift = 0.913798856 (<=1), 19.610319 vs 21.460214 ms.

Credit16 vs cost16 0.98982 aggregate; target cost16 14.3445 ms, slightly faster than credit16. CPU median sums in arm order ms 68.790, 67.633, 55.567, 55.987, 61.807, 51.015, 48.223, 47.732. Sparse8 credit16 and cost16 use the same service and no rank storage; their elapsed difference should be treated as timing variability and overhead rather than benefit of recurrence credit. Full has no contraction savings; credit16 wall/forward 1.0162. Late8 cost16 avoids 76 guard convolutions vs credit16 60. No global speedup or independent physical-host confirmation.

## 5. Deterministic counters and negative findings

One record per case, sum except maxima. All guard/dictionary paths have 144 proportional hits. Forward uses 3328 convolutions, guard 3184. All dictionary conv+span=guard. No representative rebuilds.

| Counter | Four32 | Mix32 | Mix16 | Update16 | Cost16 | Credit16 |
|---|---:|---:|---:|---:|---:|---:|
| Charged convolutions | 2449 | 2449 | 1896 | 1896 | 2195 | 2211 |
| Span hits | 735 | 735 | 1288 | 1288 | 989 | 973 |
| Determinant calls | 6724 | 6836 | 26531 | 0 | 0 | 0 |
| Full adjugate builds | 736 | 768 | 1216 | 0 | 0 | 0 |
| Block updates | 0 | 0 | 0 | 1216 | 751 | 751 |
| Block arithmetic terms | 0 | 0 | 0 | 56682 | 30924 | 30924 |
| Exact block divisions | 0 | 0 | 0 | 15904 | 9247 | 9247 |
| Adjugate identity comparisons (update path) | 0 | 0 | 0 | 24096 | 14196 | 14196 |
| Cheap-query bypasses | 0 | 0 | 0 | 0 | 1264 | 1264 |
| Cooldown skips | 0 | 0 | 0 | 0 | 0 | 48 |
| Admission quote rejections | 0 | 0 | 0 | 0 | 0 | 0 |
| Credit-enabled admissions | 0 | 0 | 0 | 0 | 0 | 0 |
| Exact relation probes (new paths) | 0 | 0 | 0 | 2976 | 1792 | 1744 |
| Remaining-budget rejects | 0 | 16 | 32 | 32 | 0 | 0 |
| Admissions after rejection | 0 | 16 | 32 | 32 | 0 | 0 |
| Peak rank | 4 | 4 | 8 | 8 | 8 | 8 |

Update16 and mix16 match all core counters, including pivot scans, relation visits, radius, load/store, byte peaks, exact results and width/budget behavior. Their implementation-specific counters differ; the parent also verifies adjugate identities, which are not separately counted by its original counter struct. The exact update does not use determinant calls on the main path; the independent preflight audit uses the old routine outside solve timing. The block arithmetic term count is not a count of individual hardware operations. All ordinary targets retain the same rank and contraction counts under both admission controllers. Cheap bypass skips all 256 sparse8 unique classes and all range32, range64 and gap16 classes, plus 144 gap32 unique classes and 96 costshift coordinate queries. Hence the guarded arms do not exercise wide acquisition in this roster; the unconditional mixed and update arms verify both remaining-capacity controls (32 rejections and 32 later admissions each). Cheap bypass loses 128 possible sparse span hits and 176 gap-family span hits, but reduces expensive certificate construction. On costshift it actually improves contractions from 180 to 175 by avoiding coordinate representatives that would occupy rank capacity. Cooldown skips 32 full-rank tests and 16 useful late8 tests, costing 16 more contractions relative to cost16. Recurrence credit never changes admission, so the study establishes no added value for that multiplier. Cost16 is a cleaner candidate for held-out confirmation.

## 6. Validation and replay

Each executable invocation checks 256 independent bounded d16 row sequences, including 64 rejected dependent extensions and negative pivots; 48128 adjugate entry equalities against full Bareiss/cofactor preparation, plus determinants/columns/row IDs checked separately. Parent codec audit also executes unchanged, including signed16/32 and signed64 extremes. All 1248 timed + 832 independent replay solves verify each result triple exactly against the schoolbook oracle, 399360 scalar equalities. Both one-repeat audits also compare every native convolution coefficient against schoolbook, 2129920 combined. The 416 deterministic case-arm counter and digest records match both audits; hashes are diagnostic, exact comparisons precede them. UBSan clean. Complete raw CSVs, logs and source pins retained. No per-query result-vector archive, hosted CI, Lean or second host. Git CLI DNS lookup failed; connector publication used.

From tg19 (g++ with Boost headers, Python 3):

    python3 prepare.py
    g++ -std=c++20 -O3 -march=native -Wall -Wextra tg19.cpp -o /tmp/tg19
    /tmp/tg19 1 audit ../tg17/basis.tsv > /tmp/tg19-audit.csv
    g++ -std=c++20 -O2 -march=native -Wall -Wextra -fsanitize=undefined -fno-sanitize-recover=all tg19.cpp -o /tmp/tg19-ubsan
    /tmp/tg19-ubsan 1 audit ../tg17/basis.tsv > /tmp/tg19-ubsan.csv
    python3 verify.py /tmp/tg19-audit.csv /tmp/tg19-ubsan.csv
    /tmp/tg19 3 timing ../tg17/basis.tsv > /tmp/tg19-new-timing.csv

The verifier checks frozen hashes and original timing gate results, both archived audit rosters and optional fresh audit ledgers ignoring timing fields. Timing values need not reproduce. Source and prepare pins in protocol and verifier. Original build and UBSan compile logs empty after correction; initial compile failure documented above.

## TG-20 proposed

Stop expanding rank for its own sake. Confirm the block update and cost16 on an independently frozen broader workload, with per-case timing uncertainty and a second native host. Compare cost16 against a no-admission direct path, mix32, and update16; replace hard cooldown with a non-destructive cheap pivot/anchor screen and explicit late-recurrence controls. The unused credit multiplier should remain off by default unless a fresh roster activates it and demonstrates incremental gain. Audit exact border update on non-anchor and ill-conditioned bounded minors; profile the cubic identity check and test a separately certified cheaper check, retaining exact row verification. Integrate only with generic observable services at the same directed-radius contract. No QPU needed.
