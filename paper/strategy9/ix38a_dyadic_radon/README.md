# IX-38a: Exact dyadic Radon histogram preparation

Separate continuation of IX-37a at 775ed58881205c02b0997447ebcf28719b3db230. The parent workflow originally failed to compile because Boost multiprecision headers were absent. The dependency repair and subsequent CPU replay passed. This study uses only the frozen order-7 and order-19 toy masks and independent generic synthetic grids. No QPU use.

## Projection identity

For an original L by L mask F, reduce each coordinate modulo M dividing L, adding colliding cell weights. For primitive direction (a,b) modulo M, at least one coordinate is odd. If a is odd choose chart x+t y with t=b/a mod M and multiply its output indices by the odd unit a. Otherwise transpose the coordinates, use t=a/b, and multiply output indices by b. Odd-unit reindexing preserves every raw bin and the total mass.

For one chart H_t(r)=sum_(x+ty=r mod M) F(x,y), split x=2i+e and y=2j+f, with e,f in {0,1}. Each child projection is modulo M/2 at slope t mod (M/2). Its bin z contributes to parent bin (2z+e+tf) mod M. Children are disjoint parity classes, so this gives every parent bin exactly once. Deduplicate child slopes, compute each nonempty child recursively and merge its bins. The full chart has T(M)=4T(M/2)+O(M^2), hence O(M^2 log M) arithmetic versus O(M^3) independent dense scans. With depth-first child reuse and a full output chart, O(M^2) working storage suffices for this recurrence; the implementation also has input and output storage and metadata.

For selected directions, let k_j be the number of distinct requested slope prefixes reduced modulo M/2^j, A_j the number of active subgrids, P the number of weighted points and d the recursion depth. Leaf visits are P*k_d; partition visits are at most P*d; merge visits are bounded by sum_(j=1..d) A_j*k_(j-1)*(M/2^j). The planner uses A_j<=min(P,4^j), charges output zeroing and a slope-map proxy, and chooses a depth before projection. Its proxy is not an exact bound on total CPU time. Leaf size is at least four except for original orders two and four. A depth-zero planned chart uses aggregated raw scanning and one final fold.

## Cross-modulus reuse

If M divides M' and t'=t mod M in the same chart, then H_(M,t)(r)=sum_(s=r mod M) H_(M',t')(s). Process requested directions in descending order, map each lower normalized direction to an already requested higher source when available, and derive the lower histogram by successive paired-bin additions. No extra direction is generated to obtain a reuse hit. Original odd multipliers are restored independently. Finally fold each raw projection into the real cosine coordinates used by IX-32, including the signed order-two and order-four cases.

The C++ implementation caps L at 512 and binary input mask support at L^2; exact int counters and int64 work ledgers fit the supplied finite cases. The identities are derived and tested here, not newly formalized in Lean.

## Executed replay

Seven arms: direct signed real folding per cell, direct raw-bin accumulation then one fold, both after modular aggregation, full recursion, selective recursion, and selective recursion with cross-modulus source reuse. Three recursive variants independently check raw bins against direct enumeration and mass conservation; all seven produce the identical folded vectors. Timed outputs are checked again outside each timer. The toy generator wraps IX-37a's frozen fixture generation to capture the masks and representatives. All 2,872 shared output histograms match the parent generator exactly. They are fed to the existing native contraction engine, which reproduces all 60 archived probability intervals; the local reference output matches the previous native receipt byte-for-byte. CI checks the original IX-35 JSON intervals directly.

The independent scaling set has 50 cases: L=32,64,128,256; three mask geometries (seeded irregular half-density, rectangle, sparse L-cell sample), four direction shapes (full primitive chart set, clustered slopes, 12 scattered directions, all dyadic levels); plus two L=512 irregular cases (full and few). Multipliers are seeded odd units. Five extra controls at L=16 exercise empty and full masks, singleton, negative complement sign and repeated normalized directions.

| Cohort | Directions | Raw bins checked per recursive arm |
|---|---:|---:|
| Toy (60 events) | 2872 | 66376 |
| Scale (50 cases) | 7728 | 1395816 |
| Edge controls (5 cases) | 245 | 2760 |

All folded outputs and raw checks passed. The aggregate output digest is recorded in local_summary_compact.json. Validation includes 60 exact parent intervals. No new curve recovery targets are used.

## Measured native pilot

One local x86_64 Linux process per cohort, CPU 0 pinned, g++ 14.2 -O3 -DNDEBUG -std=c++17. Seven repeats per ordinary case, cyclic arm rotation, median of the measured runs. Edge controls run once for correctness only. The complete histogram-stage timer includes direction normalization and mapping, per-modulus aggregation, point partition, recursion, merge, bin restoration, signed folding, allocation, work counting and preflight planning. It excludes input parsing, initial mask/oracle generation, validation and later spectral action/interval evaluation. This is a same-process warm CPU pilot, not independent cold process trials. Timing values are environment-dependent. The strongest direct reference is the retrospective minimum of the four measured direct-arm medians for each case; no free executable global selector is claimed. All losses remain in the receipts.

| Arm | Toy total median ns | Scale total median ns |
|---|---:|---:|
| Best of four direct arms per case | 610025 | 174148554 |
| Direct folded per cell | 1148826 | 788338543 |
| Direct raw then fold | 649393 | 186888692 |
| Aggregated folded per cell | 1030931 | 709548115 |
| Aggregated raw then fold | 650190 | 177174241 |
| Full Radon | 1965539 | 76303063 |
| Planned Radon | 961850 | 33101969 |
| Cross-modulus Radon | 1265559 | 31385584 |

Full, planned and shared recursion win 0/60 toy events versus the strongest direct baseline. Scale wins are 11/50, 17/50, 18/50. Shared aggregate ratio is 0.1802 (5.55x), but median case ratio is 1.4182. Large dense cases dominate the aggregate. For the full L=512 irregular case the best direct comparator is 112.103 ms, planned 12.772 ms and shared 13.232 ms. The L=256 irregular multiscale case takes 17.790 ms best direct, 4.164 ms planned and 3.056 ms shared.

The shared arm reduces toy source directions from 2872 to 1952 and cell visits from 553672 to 198398 leaf visits, plus 36702 partition visits, 65920 merge-bin reads, 25600 reuse-bin reads, 9015 aggregation visits and 66376 restoration/folding bins. The larger suite reduces 7728 requested directions to 5604 sources; 7,515,244 leaf visits instead of 171,335,099 original independent scans, with 8,929,792 merge-bin reads and other work charged separately. These are heterogeneous counters, not fungible machine instructions. The peak live raw histogram buffer is 349504 int slots (about 1.33 MiB) on scaling cases. This ledger excludes point vectors, maps, output and allocator metadata. Measured whole-process peak RSS, including validation and all arms, is 1792 KiB toy and 12484 KiB scale. The sandbox memory cgroup limit is 4 GiB; parent/scaling process wall times are 0.08 and 17.11 s respectively, including validation and repeated arms.

## Reproduction and receipts

Source files match the locally executed Git blobs. The full raw timing, per-case work counts, medians and exact reference output are in the separately exported IX38a_native_receipts.zip, whose SHA-256 is recorded in local_summary_compact.json. The compact repository receipt records actual totals and deterministic output digests; it does not pretend that local timing values can replay bytewise. Hosted CI produces its own full raw receipts and compares deterministic output digests and parent intervals. The synthetic generator is exercised with pinned Python 3.13. All branch changes are isolated from the other IX-38 thread.

From the repository root:

    p=paper/strategy9/ix38a_dyadic_radon
    g++ -O3 -DNDEBUG -std=c++17 "$p/radon.cpp" -o /tmp/radon
    python "$p/fixtures.py" toy > /tmp/toy.txt
    /tmp/radon 7 < /tmp/toy.txt > /tmp/toy.tsv
    python "$p/summarize.py" /tmp/toy.tsv --mode toy --out /tmp/toy_report.json --parent-native-input /tmp/from_radon.txt

Scale uses mode scale and seven repetitions, edge controls use controls and one. Compile the existing IX-37a native.cpp with Boost headers and run it with one repeat on from_radon.txt; verify_parent.py checks the resulting R rows against the archived IX-35 results JSON. No full-pipeline speedup, cryptographic-size simulation, non-exhaustive mask compiler or hardware advantage has been established. QPU expenditure zero.
