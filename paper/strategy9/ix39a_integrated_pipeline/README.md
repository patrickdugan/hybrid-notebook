# IX-39a: Integrated certified spectral pipeline

Separate continuation of IX-38a at fa611ac49a55a952fcd49521bb0f85d7656c95cc. The parent Radon replay and repaired IX-37a native workflow passed. This branch composes their unchanged C++ kernels. Zero QPU expenditure.

## Scope and comparison

Inputs are supplied binary grids, primitive directions at dyadic orders, and fixed nonnegative orbit weights, with declared batch horizons. The only recovery-labelled inputs are the 30 previously archived small toy fixtures (two masks each). All new calibration and confirmation cases are generic synthetic grid functionals with arbitrary seeded weights; they are normalized signed scalars, not quantum probabilities. The executable caps grid side at 512, directions at 1600 and batch size at 8; this is a finite arithmetic experiment, not an oracle or mask compiler or a cryptographic-size simulation.

Each fixed arm combines one of six histogram algorithms (direct folded, raw then fold, modular aggregated folded, modular aggregated raw then fold, planned Radon, cross-modulus Radon) with one of three native actions (forward, screened forward, eager cached adjoint). The exact numerical guarantees are inherited from IX-37a and IX-38a, with the 96-bit directed root reference and guarded low-precision integer evaluation. The current ordinary workload uses i32/i64; selected fractional precision is 8..13 on toy and 0..9 on synthetic batches. The reference uses direct raw-bin histograms and the native BigInt exact forward action. Every timed output must match all reference histograms and its interval must enclose the full directed reference interval with radius <= 0.005. For L<=64 an independent Python direct character-bin and weighted-unit summation implementation checks the exact reference itself without calling the shell or Radon code.

## Frozen policy

The calibration cohort has 42 batches and 132 queries with L in 16,32,64,128, generated with phase seed 390517. The confirmation cohort has 50 batches and 136 queries with L in 32,64,128,256,512, generated with different phase seed 390923. Geometry includes irregular, rectangle, sparse masks and full, clustered, few, multiscale directions; weights include few, dense, uniform and near-uniform controls. Batch horizon is two or four, known in advance. The toy suite is a separate replay and does not participate in fitting.

Fit histogram and action thresholds separately by equal-weight mean per-case relative stage cost against the fastest calibration stage, with lexicographic ties. The finite candidate grids contain 864 histogram rules and 80 action rules. The calibrated rule is recorded byte-for-byte at commit 2194b06ee6260afe9877166c1b977e6dd6b6c219 before synthetic confirmation. The local toy replay preceded that remote commit but followed the local freeze. No confirmation outcomes alter the rule. Input and calibration receipt hashes are in local_summary_compact.json.

Selected thresholds [density, radix, real, agg, cache, screen] = [0,4000,0,50,0,0]. In the actual rule, choose recursion when the independent-scan proxy divided by L^2 log2 L reaches 4; use cross-modulus recursion for multiscale directions. Otherwise choose raw then fold, with modular aggregation only when its proxy is below half of the direct proxy. For action, zero folded defect uses forward; the quantized symmetry ratio threshold selects screening at zero, otherwise a nonzero kernel with a known repeated batch selects eager cache. The selected confirmation arms are 5-2 (7), 1-2 (25), 1-0 (8), 6-2 (6), 5-0 (2), 6-0 (2). No screened arm was selected on confirmation. All toy cases choose 1-2. The rule is a calibrated fixed-batch heuristic. It has no online unknown-horizon, deterministic time-cap, or regret guarantee.

## Correctness

| Cohort | Batches | Queries | Timed interval checks |
|---|---:|---:|---:|
| Calibration | 42 | 132 | 7128 |
| Toy confirmation | 30 | 60 | 3420 |
| Generic confirmation | 50 | 136 | 7752 |

All 18,300 timed checks passed. Each timed arm also checks full histogram equality. The 60 toy R lines are byte-identical to the verified IX-38a native replay. The separate direct Python unit-sum check passes 102 calibration, 60 toy and 72 confirmation reference intervals (234 total). Above L=64, the direct raw plus BigInt forward reference is used; it shares the parent shell implementation with the tested forward arms. The hosted workflow checks every toy exact interval directly against the archived IX-35 JSON and compares deterministic reference digests. Maximum confirmation radius 0.003835020434154325. No new Lean declaration is claimed.

## Native timing pilot

Linux x86_64, AMD EPYC 9V74, one pinned CPU, g++ 14.2 -O3 -DNDEBUG -std=c++17. Each fixed arm and selector executes three times with cyclic arm rotation. Sum per-batch median complete solve wall times. The complete timer includes supplied input copies, projection planning/normalization, aggregation, histogram construction, native context and precision/overflow preflight, root table construction, action/cache construction, directed interval production, result retention and teardown within the timer. The root cache is cleared before every arm. Initial input generation/parsing, reference construction, result comparison and receipt printing are outside the timer. Same-process warm allocation and instruction caches remain; no isolated cold-start latency is claimed. The local confirmation run is divided by L, and all arms in a batch have the same resource boundary.

Best direct is the retrospective minimum per case across twelve fixed direct-projection pipelines, including eager caching and screening. Best fixed is the analogous minimum across eighteen fixed arms. Neither minimum is treated as a free executable selector.

| Cohort | Raw-forward ns | Best direct ns | Selector ns | Best fixed ns |
|---|---:|---:|---:|---:|
| Toy | 2628224 | 2349336 | 2512380 | 2349336 |
| Synthetic confirmation | 415573560 | 376688519 | 88120693 | 83876802 |

Synthetic selector wins 18/50 against best direct; aggregate ratio 0.23393517, median per-case ratio 1.01975693. The selector's aggregate time is 5.06% above the best fixed retrospective minimum. Full direction charts 0.17642 (7/13 wins); clustered 0.73318 (2/12); few 1.01743 (2/13); multiscale 0.31589 (7/12). Toy wins 1/30, aggregate ratio 1.06940. Larger dense cases dominate: the 512 full case is 30.331 ms versus 229.618 ms best direct; excluding it, the remaining synthetic aggregate ratio is 0.39294. The few-direction 512 case loses. The fixed selector has a measured per-batch feature-extraction cost; synthetic aggregate selector overhead is 153139 ns. Separate stage medians need not sum exactly to the median total.

The local calibration execution wall time was 1.62 s and replayed policy fitting was 1.19 s. These are one-time offline costs, separate from solve timings. Charging them to this single confirmation suite would erase its observed total saving. Calibration amortization, fresh machine performance and broad distribution shift remain open. No benefit is established for the toy cohort. These observations concern supplied-grid-to-interval computation; oracle/mask construction and input generation are outside the boundary.

Peak whole-process RSS was 16076 KiB on L=512; the fitting Python process peaked at 104200 KiB. These are not per-arm peak allocations. Local cgroup memory cap 4 GiB. No hardware, paid inference, or QPU use.

## Receipts and reproduction

The source blobs were checked against local Git hashes. The compact receipt is the exact local file. Full local repetitions, per-case medians, interval endpoints, independent verification receipts, time outputs, policy and source are in the exported IX39a_native_receipts.zip. SHA-256: 5dc7a93f5efa938a11f3b9546a232c6037f455d591e7e385525a7c332ceb49e1. The raw ZIP is provided separately in the conversation; CI regenerates and uploads its own logs.

From the repository root (Boost headers, C++17, Python 3.13):

    p=paper/strategy9/ix39a_integrated_pipeline
    g++ -O3 -DNDEBUG -std=c++17 "$p/pipeline.cpp" -o /tmp/ix39a
    python "$p/fixtures.py" confirm > /tmp/confirm.txt
    rule=$(python -c 'import json,sys;print(*json.load(open(sys.argv[1]))["rule"])' "$p/policy.json")
    /tmp/ix39a 3 $rule < /tmp/confirm.txt > /tmp/confirm.tsv
    python "$p/summarize.py" confirm /tmp/confirm.tsv --policy "$p/policy.json" --out /tmp/confirm_report.json
    python "$p/independent.py" confirm /tmp/confirm.tsv

Calibration uses the same runner without rule arguments and fits a separate output policy; never overwrite the frozen policy for confirmation. Toy mode also takes --parent paper/strategy9/ix35_observable_adjoint/results.json in summarize.py. Hosted correctness verification checks counts, digests, containment and frozen rule decisions, without requiring reproduction of environment-dependent timings. QPU seconds: zero.
