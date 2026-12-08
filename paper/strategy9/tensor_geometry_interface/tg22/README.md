# TG-22: Modular independence screening in the exact observable service

**All three prospective gates pass.** Use screen8 when dependence is unknown and cost-aware rank admission is desired. Keep the plain proportional guard as the default for the original IX workloads; screening remains slightly slower than it. Generic bounded synthetic integer observables only; no cryptographic workload, hardware or broad quantum simulation claim.

Parent TG-21 `f18d281e1eaad9f90489e6a6b601751273af7fbe`. [Frozen protocol/source](https://github.com/patrickdugan/hybrid-notebook/tree/9c811663d41d645c52f122b12497b3b3b4861847/paper/strategy9/tensor_geometry_interface/tg22). Read applicable AGENTS.md paths; none found. Parent header generator checks exact source pins. Pre-freeze compile ambiguity and a two-row audit-fixture indexing error corrected before any execution. Final ordinary/UBSan builds clean.

## Certificate

Let H have the u distinct nonzero representatives after exact sparse proportional grouping. Each column of H is an integer vector of length u. Scan ascending active columns, at most min(32,2u+4); reduce modulo prime 251 by exact Gaussian elimination with pivot normalization. A certificate of u independent columns modulo 251 exhibits a u-by-u minor with determinant nonzero modulo 251. Its integer determinant is nonzero, so the u rows are independent over Q. Every later representative in this batch is independent of its predecessors and cannot be a nonproportional span hit. Thus the certified branch can contract each representative once with no rank acquisition. Proportional outputs scale both midpoint and absolute radius exactly. If the screen is inconclusive, the cost16 controller still tests and certifies exact relations. Failure does not prove rational dependence. Explicit collision control H=[[16,5],[1,16]] has determinant 251 and is inconclusive despite rank two over Q. No probabilistic correctness assumption.

Screen32 uses the bounded screen on every nontrivial expensive batch; screen8 abstains above eight distinct classes. Both bypass when at most one class or all class forward quotes are <8*d. The latter is already the cost16 no-admission condition. group_cost isolates the pregrouped implementation without screening. The distinct-class fallback uses identical cost16 current-row quotes, certified integer inverse update, exact arithmetic and width checks. No speculative state change or cross-batch dictionary. Same validated TG21 input/output frames, operator identity, count and signed coefficient limits. The proportional prepass sees the current request, not future requests. Metadata and modular scratch are local fixed arrays; accounted Service22 7456 bytes plus inherited work/payload allocations, Run22 544 separately, with unmeasured compiler stack/temporaries, fixture/basis, conversion and response allocations separately tracked as in TG21. No total process-memory equality claim.

## Results

Original 71 cases with the pinned TG21 request/reference manifest (16840 queries, 2468 batches, 493 epochs), plus 16 fresh d128/512 cases using seeds 220801/220802 and parent plane6/plane8/tailmiss/shortstop. 87 x5 arms x3 repetitions =1305 timed solves. In-process solve wall includes service construction/destruction, validation, conversion, grouping, screening, acquisition/fallback, output encoding and retention. Fixture load, independent reference, outer exact comparisons/digest and serialization outside. Linux AMD EPYC 9V74, g++ C++20 -O3 -march=native, assertions, CPU0; separate dimensions, three shuffled repetitions. One host descriptive, no significance. No dropped completed runs. Sum of case median wall ms:

| Stratum | Guard | Cost16 | Screen32 | Screen8 | Group_cost |
|---|---:|---:|---:|---:|---:|
| All | 1032.441 | 1060.254 | 1049.759 | 1047.972 | 1067.669 |
| Original | 1004.766 | 1038.303 | 1025.892 | 1026.044 | 1045.825 |
| Original d128 | 23.462 | 25.168 | 24.292 | 23.949 | 25.723 |
| Original d512 | 262.377 | 278.214 | 267.148 | 270.178 | 275.637 |
| Original d1024 | 718.928 | 734.922 | 734.452 | 731.917 | 744.465 |
| Fresh all | 27.674 | 21.950 | 23.868 | 21.927 | 21.844 |
| Fresh target | 24.812 | 18.866 | 20.842 | 18.882 | 18.796 |

Frozen primary gates screen8: original builds 24/10642=0.0022552 (<=0.05); original wall/guard 1.021177 (<=1.05); fresh target wall/cost16 1.000823 (<=1.05). All pass. Original 1913 screen certificates, 3 inconclusive batches, 552 trivial/cheap bypass; 13400 columns, 257206 modular reduction terms, 171703 proportional pair visits. d128 eliminates all 2563 builds; d512 retains 16 of 4748, d1024 retains 8 of 3331. No original nonproportional span hits. All original dictionary arms perform 15898 contractions; all preserve 942 proportional hits. Fresh 358 span hits and 498 contractions (target 352 hits and 416 contractions); screen8 avoids 56 unnecessary builds on short controls; 48 large batches abstain and 5 fresh screens inconclusive. Screen32 incurs target overhead 1.1047x cost16 while screen8 avoids those tests. No general speedup: original guard faster than screen8 and the measured savings mainly remove unproductive acquisitions, not convolution count.

## Audit and reproduction

Each invocation runs 1024 small modular screen fixtures: 785 accepted exact nonzero-minor witnesses, 239 deliberately dependent/inconclusive cases, plus the determinant-251 collision. Exact arbitrary integer Bareiss determinant independently checks each accepted minor and divisibility. 90 malformed/stale-frame controls and 15 valid transition checks each invocation. All 1305 timed and 870 independent replay solves compare every exact framed scalar to original JS oracle or fresh independent schoolbook (1,339,800 scalar equalities). Each of ordinary and UBSan audits compares 818176 convolution coefficients, 1,636,352 combined. All 435 deterministic case-arm ledgers and output digests match. FNV diagnostic digest follows exact equality. UBSan clean. No formal Lean, hosted CI or second host. Source pins and exact raw CSV SHA256 in verifier. Archive is lossless JSON/gzip/base64 map of nine original CSV texts. No individual result vectors archived; original fixture generator and reference available in TG21.

From tg22:

    python3 prepare.py
    node ../tg21/export.js ../tg21/fixtures
    g++ -std=c++20 -O3 -march=native -Wall -Wextra tg22.cpp -o /tmp/tg22
    g++ -std=c++20 -O2 -march=native -Wall -Wextra -fsanitize=undefined -fno-sanitize-recover=all tg22.cpp -o /tmp/tg22-ubsan
    for d in 128 512 1024; do
      /tmp/tg22 1 audit "$d" ../tg21/fixtures > /tmp/tg22-audit$d.csv
      /tmp/tg22-ubsan 1 audit "$d" ../tg21/fixtures > /tmp/tg22-ubsan$d.csv
    done
    python3 verify.py

Run three repetitions for new timings. Compare deterministic fields excluding rep, ns, cpu_ns, cold_ns, warm_ns; timing samples are not expected to reproduce. Source/verifier/receipts archived and remotely checked.

## Next

Test an exact necessary orbit invariant after proportional grouping, then canonicalize only candidates that share the invariant. Keep direct service on singleton invariant classes. Compare against the original orbit and guard paths on the same original streams and fresh collision controls. This addresses the remaining expensive selector rather than growing artificial rank.
