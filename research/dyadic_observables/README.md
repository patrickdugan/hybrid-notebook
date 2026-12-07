# Certified dyadic observables and persistent contraction

## Current evidence

| Experiment | Measured result | Verification |
|---|---|---|
| IX-39a | 4.27x aggregate synthetic acceleration versus retrospective best direct pipeline; calibration excluded | Historical native correctness replay passed |
| IX-40a A | 186/186 generic integer queries, 3,904 individual cells | Historical deterministic replay passed |
| IX-40a B | 1,872/1,872 integer center checks; unconditional fused arm fails overall regression gate | Historical native replay passed |
| IX-40a C | 1.373x aggregate and 1.450x dense speedup versus frozen IX-39a selector | 1,503 confirmation intervals; 90 independent references; pilot gate passes |
| IX-42b | Corrected all-in crossover 234 epochs (936 queries); individual crossovers 231–238 | 33,792 intervals; 23,808 centers; pilot gate passes |
| IX-43b | Corrected 2.029x density-transition speedup; 1.165x eager cost ratio | 76,800 intervals; 55,008 centers; combined performance gate fails |

The original IX-42 and IX-43 process measurements used Python's timeout-based child wait, which distorted short process timings. The [corrected replay](ix43b_blocking_clock/) uses blocking waits and an external GNU watchdog. Its results supersede the earlier 206-epoch crossover and 20.42% overhead estimate. The corrected IX-42 incremental calibration cost is 280.829 ms. Long dense median batch wall is 1.052017 s, persistent adaptive worker wall 0.430433 s, and adaptive all-in wall 0.711262 s. Corrected IX-43 aggregate wall times are 3.981 s (batch), 2.666 s (wait1), 1.697 s (hit-first), and 1.456 s (eager).

All five IX-43 lifecycle counts reproduced: 432 builds, 3,520 hits, 1,452 rescued hits, 1,040 gated misses, 404 invalidations. Eager reuse remains the fastest measured aggregate comparator. [IX-44](ix44_cumulative_admission/) now contains the registered cumulative-cost admission experiment for unknown operator lifetimes. Its new native confirmation is tracked separately from these corrected historical measurements.

## Mathematical object

For generic integer coefficient arrays c_d and binary grid P, evaluate

```
z(P) = s * sum_(x,y in P) sum_d c_d[(a_d*x+b_d*y) mod M_d].
```

For a normalized chart of size N=2H, substitute x=2X+e, y=2Y+f. The exact adjoint recurrence is

```
C_child[v,r] = sum_(t mod H = v) C_parent[t,(2*r+e+t*f) mod N].
```

Spatial fields are reused only under exact operator identity. Directed intervals use finite integer bounds and quantized cosine references. These synthetic measurements establish neither a cryptographic-scale result nor quantum advantage.

## Reproduce

Linux, C++17, Boost headers, Python 3.13, Node 22, GNU time and coreutils are required. From repository root:

```sh
p=research/dyadic_observables
node "$p/ix40a_fused_adjoint_pilot/pilot.mjs" > /tmp/pilot.json
diff -u "$p/ix40a_fused_adjoint_pilot/receipt.json" /tmp/pilot.json
python "$p/ix43_cache_hit_first/prepare.py"
g++ -std=c++17 -O3 -DNDEBUG "$p/ix43_cache_hit_first/worker.generated.cpp" -o /tmp/hybrid-native
/tmp/hybrid-native controls
python "$p/smoke.py" /tmp/hybrid-native /tmp/hybrid-smoke
```

For the historical-roster corrected timing replay:

```sh
cpu=$(python -c 'import os;print(min(os.sched_getaffinity(0)))')
taskset -c "$cpu" python "$p/ix43b_blocking_clock/replay.py" audit /tmp/clock-audit
python "$p/ix42_persistent_fusion/prepare.py"
g++ -std=c++17 -O3 -DNDEBUG "$p/ix42_persistent_fusion/worker.cpp" -o /tmp/ix42b
taskset -c "$cpu" python "$p/ix43b_blocking_clock/replay.py" ix42 /tmp/ix42b-results --binary /tmp/ix42b
taskset -c "$cpu" python "$p/ix43b_blocking_clock/replay.py" ix43 /tmp/ix43b-results --binary /tmp/hybrid-native
```

The stage-specific READMEs preserve historical instructions; replace the original repository prefix with this directory. For IX-39a, the generic calibration and confirmation modes are supported; private toy mode was removed. Historical timings depend on the host. Corrected clock replays use existing workloads, and earlier prefix exit overhead remains estimated. Historical parent policy calibration is treated as sunk cost.

The [hardware preparation](ix41q_fez_observable/) includes a frozen 15-circuit logical specification and exact reference manifest. Run `python "$p/ix41q_fez_observable/run.py" preflight` for CPU-only arithmetic checks. Qiskit is needed for logical circuit export; this repository's workflow does not submit hardware jobs. No hardware measurement or billed usage receipt is included.

## Provenance

The [provenance records](provenance/) identify source commits and original Git blob hashes; four fixture and analysis scripts were adapted to remove private toy dependencies. The source repository is private, so upstream links embedded in historical documentation may require authorization. The historical structured summaries are committed; raw upstream CI artifact archives and unrelated private material are excluded.

Historical verification runs: IX-39a 47749500503; IX-40a A 47750160698, B 47750957489, C 47752401376; IX-42 47754456330; IX-43 47761231714; corrected IX-43b 47767180678. The destination's own workflow independently checks the public checkout, including the notebook and CPU-only preflight. Its status must be verified separately from historical runs.
