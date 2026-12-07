# IX-39 execution report

The corrected persistent-worker benchmark completed on Linux, Node v22.16.0, AMD EPYC 9V74, affinity to five logical CPUs with cgroup CPU quota four CPUs and a 4 GiB cgroup memory limit. No CPU affinity pinning, concurrent workers, hardware or paid inference.

144 sequential fresh worker processes: 12 cases × 4 modes × 3 repetitions. Every worker completed. There were 317,952 exact paired comparisons (four checks per output, including the forward reference). The separate deterministic audit passed 79,488 checks over 6,624 queries. All query midpoints and normalizing denominators matched exactly and cached directed radii contained the forward radii, meeting the normalized 0.005 target. This scalar normalization is not an acceptance-probability denominator.

Median solve times (ms), three repetitions per case. Each solve includes one root-table setup, all operator replacements, cache builds/updates, query generation, contractions and retained output rows.

| d | queries | replacements/epoch | forward | rebuild | incremental | lazy |
|---:|---:|---:|---:|---:|---:|---:|
|32|32|1|2.209|2.620|2.196|2.022|
|128|128|1|22.295|19.308|15.470|19.279|
|128|128|4|13.591|12.599|9.831|10.065|
|128|32|0|16.007|9.874|11.644|13.578|
|512|512|1|223.197|129.398|99.000|139.422|
|512|512|16|227.710|126.978|102.125|139.196|
|512|512|4|67.835|57.551|45.844|48.988|
|512|2048|1|340.306|99.570|65.743|61.562|
|512|128|512|80.578|86.339|173.394|223.035|
|1024|512|4|105.846|99.163|63.403|54.968|
|1024|2048|1|2011.404|591.550|499.283|668.761|
|1024|32|1024|77.147|109.979|266.902|399.059|

Relative to persistent forward, incremental wins 10/12 cases and lazy wins 10/12, rebuild 9/12. Median of per-case wall ratios: 0.68484 incremental, 0.73136 lazy, 0.85720 rebuild. Ratio of summed case medians: 0.42496 incremental, 0.55830 lazy, 0.42186 rebuild. The largest dense, 2,048-query case yields 4.03x incremental solve-wall gain over persistent forward; incremental is 1.18x faster than rebuilding there. The reused-support, d=512, 2,048-query case yields 5.53x for lazy. Full-density changes are negative controls: incremental slows the d=512 and d=1024 cases to 2.15x and 3.46x forward, respectively. Rebuild wins the aggregate across the fixed mix by a small amount versus incremental.

For the aggregate process-wall metric (includes startup/serialization), ratios are 0.48397 rebuild, 0.48643 incremental, 0.61623 lazy. Aggregate process-CPU median ratios are 0.49621 rebuild, 0.48148 incremental, 0.63987 lazy. The maximum sampled worker VmHWM was 73,024 KiB. Per-case memory varies; no uniform memory saving is established. Total corrected benchmark wall time was 28.130 s. These are descriptive measurements for a fixed exploratory suite on one host and three repeats, without independent held-out generalization or confidence intervals. The initial driver failed when it removed the forward reference rows too early; initial-failure.log preserves that failure. The corrected run restarted from the beginning. No hardware use. No runtime guarantee for the online controller, no claim of a speedup for arbitrary quantum circuits.

## Archive and replay

runtime_compact.json.gz retains all 144 workers' timing and counters in a column-indexed representation, in original execution order. The mode column stores an integer index into modes. Every output digest was identical across modes and repetitions of its case, so digests are stored once per case. All failure rows are retained; corrected run failures are empty. The archived source hashes match the local executed files byte-for-byte: persistent.js SHA-256 6b302827d4ba9021e8fecd15ceaaa06da306190678f084278d1714a886e25b4d; benchmark.py SHA-256 b3ef6097394e5e115631ac2b5225f580ebaf95e82586645bf2d313160b6c9915. Compressed receipt SHA-256 46945a07157d886e8183d73c4e059407ccfdd18859378925c68585b9c91adc73.

    python verify_receipt.py

This checks archive integrity, all worker records, arithmetic check count, median ratios, and independently regenerates the reference output digests. Replay does not assert that archived timings are reproducible on a new machine. For new measurements run the benchmark with a fresh output path as described in README.md.

Next: compare an adaptive update-or-rebuild dispatcher against all fixed arms on disjoint seeds and operator change densities. Charge maintenance decisions, initialization, and any discarded cache work. The present positive results apply to persistent synthetic scalar contractions with a fixed terminal observable and explicitly supplied coefficient changes, not arbitrary operators or cryptographic-size instances.
