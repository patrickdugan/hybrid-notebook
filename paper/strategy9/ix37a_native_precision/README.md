# IX-37a: Native precision-adaptive spectral engine

Separate continuation of IX-36a (PR #122, pinned aa06ac56e39866d532b69b7206086f821a0b9f7b). Parallel IX-38 measured the Node controller and found no end-to-end gain; this experiment tests compiled C++ native low-precision actions. Rust was not installed in the execution sandbox. Zero QPU use.

## Arithmetic

For the folded negacyclic shell action, the signed-shift or Karatsuba dispatcher is selected from a fixed arithmetic estimate. The transpose kernel has the opposite signed reversal. A cached observable stores nonzero coefficients in the canonical histogram basis; its scalar center agrees exactly with the quantized forward center. The DC term is exact. Quantization uses the 96-bit directed cosine endpoints and an integer midpoint rounded to a power-of-two scale Q. The global symmetry bound E is the sum over orbits of the maximum folded-shell l1 weight defect. Preflight budgets at most 1/512 of the normalization to root quantization and separately 1/512 to optional shell screening, including the complete high-precision reference interval. The screening comparator visits shells in fixed descending conductor order, uses the histogram l1 norm and eta, and charges its own work. All confirmation intervals pass radius 0.005.

A conservative integer guard bounds signed shift sums, Karatsuba recombination intermediates, the scalar accumulator and the declared calibration caps. The implementation chooses i32, i64, i128 or Boost cpp_int for the entire cohort before executing native operations. Ordinary input weights and histogram counts are bounded by the supplied fixtures, not a generic untrusted-input interface. Three oversized controls explicitly exercise i64, i128 and cpp_int. The arithmetic proof obligations are inherited from IX-36a; no new Lean theorem is claimed.

## Reproduction scope

The Python generator reconstructs the original order-7 and order-19 toy fixtures by exhaustive toy subgroup enumeration, and reconstructs IX-35's seeded synthetic histograms. The 256 parent exact probability/scalar intervals have the same FNV-64 digest as the archived parent (5952387a2b909298). The hosted replay compares every exact interval directly to the parent JSON, rather than relying on the digest. The 40 additional synthetic queries use orders 2^14, 2^16, 2^18 and 2^20. Dense kernels extend only through 2^16; the larger dimensions use four occupied weights and uniform weights. They are signed scalar controls, not recovery events. The extended reference uses once-rounded exact integer forward coefficients from the native shell kernel, so its agreement with the cached action and directed interval is not an independently implemented full polynomial transform.

The largest native certificate radius in the parent cohort is 0.0038267176925730418; scaling maximum 0.002928192995532989. All three oversized cases also pass. The exact reference is generated outside timed solves, and every timed output is checked again outside its timer. Interval construction and the radius check are inside timed solves.

## Timing protocol and measured pilot

One local Linux process on CPU 0; g++ -O3 -DNDEBUG -std=c++17; Boost multiprecision header library. Parent: five repetitions per fixture; extended: three; overflow: one. Rotate the four arms by repetition (forward, screen, eager cache, controller). Cache construction is charged on every eager repeat. Common preparation includes folded weight plans, precision planning, root quantization and overflow guards; cold root costs are measured once per order and charged per cohort as a conservative separate estimate. The median of per-repetition total times is reported. These are warm, same-process kernel timings after validation, not a randomized isolated-process production benchmark. Preparation is measured once per cohort and timing quotes can be noisy, especially sub-microsecond cases. Root construction is shared in the actual process. Python input generation, exhaustive toy oracle construction and representative histogram construction are excluded from solve timings. The parent and scale processes used 2624 KiB and 51616 KiB sampled peak RSS respectively, under a 4 GiB cgroup memory limit; process RSS is not a separate per-arm allocation measurement.

| Cohort | Cache wins vs forward | Warm aggregate ratio | Cold aggregate ratio | Cold vs per-case best forward/screen |
|---|---:|---:|---:|---:|
| 30 toy | 30 | 0.640 | 0.934 | 0.934 |
| 77 synthetic | 62 | 0.170 | 0.761 | 0.822 |
| 10 larger synthetic | 8 | 0.319 | 0.930 | 0.936 |

At unit warm-solve timings, the cache also wins 56 of the 77 synthetic cases against the better of the two forward arms, not 62. At order 8192 dense, eight queries cost 1.994 ms forward and 0.258 ms eager cache including cache construction; charging common prep and cold root creation makes the costs 4.344 ms and 2.608 ms. Near-uniform controls favor symmetry screening. At order 2^20 with four occupied weights, warm forward is 13.013 ms and cache 6.643 ms; cold totals are 320.800 ms and 314.430 ms. These data are conditional on supplied histograms and the observed local environment.

## Empirical admission, failure ledger

A per-cohort calibration draws two fresh seeded synthetic histograms with the declared shapes and caps. It uses 0.8 times the smaller forward sample as a lower quote and 1.25 times the larger measured sample as an upper quote, including one separately measured build. The controller attempts purchase only if cached service is cheaper than the quoted forward lower bound and its measured prior spend plus upper purchase/service quote fits 1.25 times the quoted accumulated forward lower bound. Only the current chosen arm is timed by the controller. Its overhead and calibration costs are charged. This is a heuristic inspired by IX-37, not a formal implementation of its deterministic cost guarantee: the empirical quotes need not hold, and falling back to forward can still exceed an internal or external timing cap. The controller and the separately measured forward prefixes are compared after both arms have run.

Across parent and scale: 8 purchases in 565 cohort repetitions; 33 quote violations; 221 paired-forward prefix violations of 1400 timed prefixes; 919 internal quoted-prefix violations. All are retained. After charging calibration, controller wins 0/117 ordinary cohorts. No end-to-end or online-controller speedup has been demonstrated. In particular the eager cache result assumes reuse known in advance.

## Files and commands

- native.cpp, fixtures.py, summarize.py are byte-identical to the locally executed source (Git blob IDs verified).
- local_medians.tsv contains every local cohort median, preparation, calibration, purchase and violation count. local_summary.json records derived aggregate ratios, environment and hashes of the full local raw logs. The raw local archive was exported separately in the conversation, not committed as a binary. CI uploads full new raw logs and reports as artifacts; their timing values will differ from the local run.

From repository root:

    p=paper/strategy9/ix37a_native_precision
    g++ -O3 -DNDEBUG -std=c++17 "$p/native.cpp" -o /tmp/ix37a
    python "$p/fixtures.py" parent > /tmp/parent.txt
    /tmp/ix37a 5 < /tmp/parent.txt > /tmp/parent.tsv
    python "$p/summarize.py" /tmp/parent.tsv --parent paper/strategy9/ix35_observable_adjoint/results.json --out /tmp/parent_report.json

Use fixture mode scale with 3 repetitions and overflow with 1. The hosted workflow pins its own exact input/reference stack and uploads raw timings without imposing a reproducible performance threshold. No cryptographic-scale or full simulation advantage is claimed. No QPU expenditure.
