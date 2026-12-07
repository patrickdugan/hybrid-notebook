# IX-40a Stage B: standalone native pilot

Local CPU result, separate from the native IX-39a pipeline. Stage A hosted replay passed at run 47750160698. This stage generates fresh generic signed integer coefficients and binary grids, with seed base 402917. It tests 62 batches, 208 queries, 1872 timed center comparisons through side 512. Every center matches the independently accumulated direct raw histogram with int128 dot product. A conservative integer guard bounds every int64 addition and multiplication. No quantum probability, directed interval or recovery experiment is performed.

Three fixed arms: direct raw histogram + dot product; forward parity projection + dot product; cached full spatial adjoint + query summation. The latter two share the chart normalization. Timing includes input guard, normalization, recursion, temporary allocation, per-query application and field teardown. It excludes fixture generation, reference construction, result comparison and reporting. Three rotated repetitions, medians per batch, same-process warm caches. The standalone forward arm uses fixed recursion depth and lacks optimized parent planning, shared-level projection, precision construction and selection; therefore these results cannot be used as a comparison to the executable IX-39a selector.

Local compiler g++ 14.2, one pinned AMD EPYC 9V74 CPU. Whole process peak RSS 15004 KiB; wall time including all reference and timed work 3.55 s. Compiler emits a nonfatal parentheses warning. Source and complete case-median CSV are hash-pinned in receipt.json. No per-repetition times or per-arm peak allocations were recorded.

| Cohort | Direct ms | Forward ms | Fused ms | Retrospective best of direct/forward ms | Best/fused |
|---|---:|---:|---:|---:|---:|
| All 62 | 678.650074 | 143.894165 | 110.563740 | 122.011893 | 1.1035 |
| Full | 455.552650 | 56.978399 | 50.725604 | 54.557107 | 1.0755 |
| Cluster | 16.929330 | 9.416176 | 4.663871 | 8.804731 | 1.8879 |
| Mixed | 199.258115 | 54.537121 | 34.814945 | 51.740076 | 1.4861 |
| Few | 6.909979 | 22.962469 | 20.359320 | 6.909979 | 0.3394 |
| Dense | 592.361500 | 108.226236 | 63.624871 | 95.112980 | 1.4949 |
| Rectangle | 83.578240 | 26.985560 | 25.084000 | 24.188579 | 0.9643 |
| Sparse | 2.710334 | 8.682369 | 21.854869 | 2.710334 | 0.1240 |
| Full dense | 427.480653 | 46.741081 | 34.954946 | 46.508543 | 1.3305 |

The unconditional fused arm wins 17/62, median ratio 1.53518 versus the retrospective best per case. Sparse wins 0/20. Largest full dense 512 case: 36.235125 ms forward, 27.044498 ms fused. These are development measurements; no selector has been fitted or frozen on these cases. The proposed overall 10% regression gate fails for unconditional fusion, and the proposed parent-specific 1.20x criterion has not been tested. Treat all stage B inputs as development data; reserve independently generated inputs for any future confirmation. No cryptographic-scale inference, no new Lean theorem, no QPU.

## Reproduce

    cd paper/strategy9/ix40a_fused_adjoint_pilot/stage_b
    g++ -std=c++17 -O3 -DNDEBUG -Wall -Wextra native.cpp -o /tmp/ix40a_b
    cpu=$(python -c 'import os;print(min(os.sched_getaffinity(0)))')
    /usr/bin/time -v timeout 90 taskset -c "$cpu" /tmp/ix40a_b > /tmp/ix40a_b.csv

CI validates exact source and local timing hashes, reruns all integer comparisons and archives machine-dependent timing receipts without requiring latency equality.
