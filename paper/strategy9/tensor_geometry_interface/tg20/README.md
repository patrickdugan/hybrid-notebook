# TG-20: held-out cost-aware admission, exact rejection witnesses and inductive border certification

**Verdict: COST16_HELD_OUT_PASS; BORDER_VERIFICATION_PILOT_PASS; WITNESS_VISIT_GATE_FAIL.** Five of six prospective gates pass. Cost16 improves on mixed32 by 13.82% aggregate and four32 by 24.30% on the target families. Border16 is the fastest aggregate observed arm, but its 1.29% difference from cost16 is small relative to repeat variation. Witness screening preserves exact decisions and recovers the 96 dependencies missed by credit16 cooldown on the late controls; the 36.88% tailmiss visit reduction misses the registered 40% gate. Keep cost16 as the confirmed baseline, border16 as a candidate implementation, and the exact witness as a specialized rejection optimization. Do not tune the frozen threshold retrospectively.

Parent [TG-19](https://github.com/patrickdugan/hybrid-notebook/tree/458a199ca72e6b58cccb12dfba6583f82ed2f202/paper/strategy9/tensor_geometry_interface/tg19). [Prospective protocol with exact source and parent hashes](https://github.com/patrickdugan/hybrid-notebook/blob/5a149963623735244106d29672765cfab0b342d4/paper/strategy9/tensor_geometry_interface/tg20/PROTOCOL.md) committed before timing or audit execution. Pre-freeze compilation corrected an ambiguous inherited NA name and misleading indentation. Prepare.py pins the three parent sources and basis, invokes the prior deterministic header generator and removes the TG-19 benchmark entry point; it does not modify committed parent source. No applicable AGENTS.md was found at checked ancestor paths. Generic bounded synthetic signed-shift scalar observable interface only; no cryptographic workload, arbitrary-circuit or quantum simulation claim, no GPU/QPU.

## Exact screen

With a certified independent rank-r dictionary, its nonsingular minor M and A=adj(M), compute signed integer Cramer weights w and positive denominator D. Membership is exactly the conjunction of all coordinate identities D*h_j=sum_i w_i*a_ij. The witness is merely an index of the last failed identity for this unchanged dictionary. Check that coordinate first, then every remaining coordinate in natural order if it passes; a failure rejects membership immediately. Accepted queries therefore satisfy the identical certificate as cost16. Width checks, acquisition quotes, proportional history and output radius remain unchanged. Clear the witness when the rank changes or batch resets. No stale negative decision is carried forward: even the first screened equality is recomputed for the current row. Thus there is no false rejection or acceptance relative to full relation testing under the existing exact arithmetic contract. The screen can incur overhead or delay rejection when a later failure occurs at an earlier coordinate. This is a coordinate ordering heuristic, not a probabilistic fingerprint or guarantee of fewer checks for every sequence.

## Inductive bordered certificate

Use the TG-19 bordered adjugate identity for B=[M u; v^T a], D=det M and A=adj M. Let L=A*u, R=v^T*A, E=D*a-v^T*L. If E!=0, adj(B) has top-left (E*A+L*R)/D, off-diagonal blocks -L and -R, bottom-right D. This follows from the block inverse and Schur complement. Starting from rank one with signed determinant equal to its only matrix entry and adjugate [1], the verifier checks retained row and pivot identities, recomputes L,R,E from the previous certified A and immutable row values, checks the new determinant and every proposed block entry by exact multiplication (including D*newAdj[i,j]=E*A[i,j]+L[i]*R[j]). Since the old identity is exact and D!=0, the checked new entries are uniquely the true adjugate. By induction this establishes the same new inverse relation as the cubic matrix product; it assumes the old state remains valid and is not an independent arbitrary-memory-corruption check. Verification is quadratic in the retained rank, with exact signed int128 arithmetic and checked int64 narrowing, plus the original pivot search. Full exact coordinate relation verification and weighted absolute-value radius reconstruction remain mandatory. The old cubic path remains in update16/cost16/screen16. The inherited bounded integer contract is |h|<=50, r<=8, ordinary |f|<=10 and d<=512, or a sparse single-spike f<=2^31 in inherited range fixtures with |h|<=25. The conservative minor bound 8!*50^8 fits int64; twice its square fits signed int128. Scalar arithmetic uses fixed int256 under the pinned basis bounds. No arbitrary-input guarantee.

## Frozen execution

AMD EPYC 9V74, Linux virtual machine, g++ 14.2.0, C++20 -O3 -march=native -Wall -Wextra, assertions enabled, CPU0; ordinary and -O2 UBSan builds warning-free after the pre-freeze correction. Fresh dimensions 128/512, seeds 200801,200802,200901,200902 (two seed cohorts), sixteen shape families, four batches of sixteen query slots per case. The thirteen TG-19 families use fresh seeds. Tailmiss has eight independent anchored rows, four near-span rows perturbed at the last coordinate, then four valid mixtures; denseminor uses lower triangular combinations of anchored rows; shortstop retains four or eight nonzero queries per batch and replaces remaining slots with exact zeros. Separate preflight audit uses arbitrary dense and nearly dependent common-row-plus-unit minors, plus intentionally dependent attempts. 128 cases * 10 arms * 5 shuffled repeats = 6400 timed solves, two independent one-repeat campaigns of 1280 solves each. All arms share basis/fixture and reference outside solve wall; state allocation/reset, all certificate and planning work, contraction, width scan/store/load, reconstruction, output retention and radius assertions are included. Outer comparison/hash, serialization, process setup/exit and destruction after endpoint excluded. All exact directed midpoint, radius and normalization denominator triples compared to independent schoolbook oracle. No completed samples discarded and no timing tuning.

Explicit common State20 sizeof 5600 bytes, common 48*d scratch, dictionary payload 16*d (forward/guard zero), Run20 separately 9552 bytes. At d512 dictionary workspace 38368 bytes, forward/guard 30176; at d128 13792 and 11744. All dictionary arms use the same reserve. Compiler/ABI stack and temporaries, common fixture and basis, additional output/reference, allocator/runtime/OS excluded. Equal accounted workspace only; no total process-memory equality. Timing process 9.33 s elapsed/9.32 user, 2472 KiB peak RSS; ordinary audit 3.77 s elapsed/3.74 user, 2472 KiB; UBSan audit 9.21 s elapsed/9.17 user, 3152 KiB. Whole-process campaign maxima, not per-arm memory. One host; descriptive repeat variation, no confidence interval or independent-host confirmation.

## Timing

Sum of per-case median wall milliseconds, lower is better:

| Shape | forward | guard | four32 | mix32 | update16 | cost16 | credit16 | screen16 | border16 | screenborder16 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 169.309 | 166.183 | 143.127 | 143.372 | 128.958 | 123.561 | 125.945 | 122.490 | 121.968 | 123.254 |
| stable2 | 14.860 | 12.772 | 5.056 | 4.941 | 5.006 | 4.976 | 4.961 | 4.947 | 4.877 | 4.910 |
| plane4 | 14.705 | 14.960 | 7.371 | 7.453 | 7.190 | 7.394 | 7.319 | 7.313 | 7.235 | 7.368 |
| plane6 | 15.591 | 14.826 | 12.446 | 12.452 | 8.972 | 9.236 | 9.063 | 9.130 | 8.844 | 9.139 |
| plane8 | 15.250 | 15.380 | 15.074 | 15.021 | 10.848 | 10.713 | 10.808 | 10.771 | 10.872 | 10.749 |
| return6 | 14.801 | 14.857 | 10.569 | 10.560 | 8.870 | 8.884 | 9.147 | 8.906 | 8.783 | 9.084 |
| sparse8 | 2.365 | 2.393 | 2.559 | 2.585 | 4.482 | 2.347 | 2.443 | 2.406 | 2.306 | 2.395 |
| full | 14.424 | 14.370 | 14.763 | 15.282 | 15.092 | 14.770 | 15.121 | 14.677 | 14.879 | 15.032 |
| range32 | 4.260 | 4.331 | 4.480 | 4.481 | 4.400 | 4.303 | 4.334 | 4.268 | 4.146 | 4.247 |
| range64 | 4.541 | 4.608 | 4.861 | 4.709 | 4.712 | 4.656 | 4.582 | 4.574 | 4.478 | 4.590 |
| gap16 | 3.707 | 3.589 | 4.252 | 4.151 | 5.526 | 3.520 | 3.688 | 3.495 | 3.521 | 3.550 |
| gap32 | 3.206 | 2.199 | 2.872 | 2.961 | 2.933 | 2.300 | 2.305 | 2.276 | 2.253 | 2.373 |
| late8 | 15.129 | 15.313 | 14.829 | 15.119 | 12.670 | 12.808 | 13.412 | 12.698 | 12.641 | 12.627 |
| costshift | 11.101 | 11.112 | 11.498 | 11.175 | 8.838 | 8.222 | 8.105 | 8.249 | 8.048 | 8.138 |
| tailmiss | 14.968 | 14.988 | 13.790 | 13.768 | 13.386 | 13.415 | 14.466 | 12.681 | 13.064 | 12.946 |
| denseminor | 15.040 | 15.209 | 13.228 | 13.263 | 10.691 | 10.565 | 10.761 | 10.769 | 10.676 | 10.784 |
| shortstop | 5.361 | 5.275 | 5.479 | 5.452 | 5.341 | 5.453 | 5.429 | 5.330 | 5.343 | 5.324 |
| Target plane6+plane8+return6 | 45.641 | 45.063 | 38.089 | 38.033 | 28.691 | 28.833 | 29.017 | 28.806 | 28.499 | 28.971 |

| Prospective gate | Observed ratio | Threshold | Status |
|---|---:|---:|---|
| Cost16 / Mix32 aggregate | 0.861817 | <=1.05 | PASS |
| Cost16 / Four32 target | 0.756993 | <=0.85 | PASS |
| Screenborder16 / Cost16 aggregate | 0.997518 | <=1.05 | PASS |
| Screenborder16 / Cost16 tailmiss certificate visits | 0.631214 | <=0.60 | FAIL |
| Border16 / Cost16 aggregate | 0.987109 | <=1.05 | PASS |
| Screenborder16 / Four32 target | 0.760618 | <=0.85 | PASS |

Both seed cohorts confirm cost16: aggregate cost16/mix32 ratios 0.860943 and 0.862683, target cost16/four32 0.758293 and 0.755676. Screenborder16/cost16 aggregate 0.999938 and 0.995121 across those cohorts; border16/cost16 0.994714 and 0.979581. Across 128 cases, median case ratio and maximum ratio to cost16: screen16 0.989205 and 1.255408 (84 wins); border16 0.982397 and 1.156518 (88 wins); screenborder16 0.990729 and 1.257925 (79 wins). Median per-case range (max-min)/median of five repeats: cost16 15.61%, screen16 14.23%, border16 15.43%, combined 17.31%. Small aggregate differences are descriptive. No statistical claim that border or screen is faster on general streams. Full-rank and short-horizon overhead remains; sparse cheap-contraction bypass preserves forward-style service. CPU medians follow the same broad pattern: forward 169.230 ms, guard 166.111, four32 143.044, mix32 143.297, update16 128.889, cost16 123.489, credit16 125.877, screen16 122.404, border16 121.910, combined 123.185.

## Deterministic counters

Sum over one record per case (not over repetitions). Dictionary convolution count plus span hits equals guard convolutions; proportional hit count matches guard. Exact screen/border variants match cost16's deterministic core ledger, except coordinate visits and implementation-specific verification counters. In particular, there are no extra rebuilds or changed admissions.

| Counter | Update16 | Cost16 | Credit16 | Screen16 | Border16 | Screenborder16 |
|---|---:|---:|---:|---:|---:|---:|
| conv | 4625 | 5213 | 5309 | 5213 | 5213 | 5213 |
| span | 2957 | 2369 | 2273 | 2369 | 2369 | 2369 |
| certVisits | 1010190 | 810046 | 778462 | 779422 | 810046 | 779422 |
| updateBuilds | 3124 | 2195 | 2195 | 2195 | 2195 | 2195 |
| identityChecks | 64332 | 44568 | 44568 | 44568 | 0 | 0 |
| blockChecks | 0 | 0 | 0 | 0 | 47115 | 47115 |
| blockTerms | 0 | 0 | 0 | 0 | 153698 | 153698 |
| skipCheap | 0 | 2528 | 2528 | 2528 | 2528 | 2528 |
| skipProbe | 0 | 0 | 160 | 0 | 0 | 0 |
| screenTests | 0 | 0 | 0 | 648 | 0 | 648 |
| screenReject | 0 | 0 | 0 | 96 | 0 | 96 |
| witnessSet | 0 | 0 | 0 | 2237 | 0 | 2237 |
| rejectBudget | 64 | 0 | 0 | 0 | 0 | 0 |
| afterReject | 64 | 0 | 0 | 0 | 0 | 0 |
| creditUses | 0 | 0 | 0 | 0 | 0 | 0 |
| skipAdmission | 0 | 0 | 0 | 0 | 0 | 0 |

Forward has 7872 charged nonzero convolutions; guard has 7582 and 290 proportional hits. On the target families cost16 preserves the high-rank gains (see complete ledger). The old credit multiplier again enables zero acquisitions. Cooldown skips 160 probes and loses 96 useful span hits across late8 and tailmiss, for 96 additional convolutions. Screened arms recover them all. The only certificate-visit reductions in this roster occur in tailmiss: 83040 -> 52416, 96 early witness rejects. Late8 has no witness rejects and identical visit count to cost16. The combined screen/border gate demands <=49824 visits on tailmiss, so the observed 52416 falls short by 2592 visits. This is a failed registered gate, not retroactively a pass. Unconditional update16 repeats the capacity-gap controls with 64 rejected acquisitions and 64 later admissions; cost-aware arms bypass the cheap spike families, so these do not independently exercise budget rejection. Maximum rank eight retained on qualifying targets. The border verifier counts 47115 block-entry comparisons and 153698 arithmetic terms; old cubic verifier counts 44568 scalar identity entries, so raw comparison counts are not a comparable operation metric. The formula reduces asymptotic verification arithmetic, but timing only shows near parity at these small ranks. All arithmetic/width/budget/ledger checks are exact under the pinned bounds.

## Verification and reproduction

Preflight in every invocation: 256 d16 sequences, 48128 adjugate entry equalities against full Bareiss/cofactor preparation, 64 dependent attempts, 960 successful extensions in the near-dependent family, 50368 inductive block checks; determinants, columns and row IDs checked separately. The parent boundary codec audit runs unchanged. 6400 timed solves plus 2560 independent replay solves: 1720320 exact scalar equalities against independent schoolbook. Both replays compare every native convolution coefficient against schoolbook: 5242880 combined. All 1280 deterministic case-arm records match ordinary and UBSan replays. UBSan clean. Output digests are diagnostic FNV after exact equality, not cryptographic proofs. The archive retains every original CSV byte, including all trial timings and original row order, in four ordered timing CSV parts plus two raw replay CSVs on GitHub (the portable ZIP uses three lossless gzip/base64 text files). No individual query result vectors archived. Verifier checks source and raw receipt SHA256 pins, exact roster, all digests and ledgers and frozen gate outcomes; optional fresh audit CSVs may be compared ignoring elapsed values. No hosted CI, Lean, or second native host. Git CLI DNS resolution failed, so connector publication is used.

From tg20:

    python3 prepare.py
    g++ -std=c++20 -O3 -march=native -Wall -Wextra tg20.cpp -o /tmp/tg20
    /tmp/tg20 1 audit ../tg17/basis.tsv > /tmp/tg20-audit.csv
    g++ -std=c++20 -O2 -march=native -Wall -Wextra -fsanitize=undefined -fno-sanitize-recover=all tg20.cpp -o /tmp/tg20-ubsan
    /tmp/tg20-ubsan 1 audit ../tg17/basis.tsv > /tmp/tg20-ubsan.csv
    python3 verify.py /tmp/tg20-audit.csv /tmp/tg20-ubsan.csv
    /tmp/tg20 5 timing ../tg17/basis.tsv > /tmp/tg20-timing.csv

For raw timing receipts on GitHub: concatenate timed.csv.part00 through part03 in order; audit.csv and ubsan.csv are raw. The portable ZIP instead uses .csv.gz.b64 files, which can be base64-decoded and gzip-decompressed. The verifier handles either format. SHA256 of original CSV bytes and all source pins in verify.py. Timings need not reproduce. The verifier explicitly accepts the original 5/6 gate vector, including the failure.

## TG-21 proposed

Stop growing synthetic rank families. Integrate the simpler cost16 and inductively certified border update into a generic observable service with immutable operator identity, exact directed-radius contract, checked bounded inputs, explicit cache invalidation, and matched forward fallback. Keep the witness screen behind a measured option for repeated late-coordinate escapes; remove cooldown and unused recurrence credit. Replay original IX-style query streams as well as fresh near-span perturbations; charge input conversion, codec, setup, invalidation, warm and cold service, retained and scratch bytes, and verify actual wall and exact output across a second native host if available. Freeze gates before execution; no broader deployment claim without that confirmation. No QPU allocation needed.
