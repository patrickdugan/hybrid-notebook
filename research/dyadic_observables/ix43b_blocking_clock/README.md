# IX-43b: Correct process-wall timing and frozen replay

Stacked on IX-43 (96024c4cd3e3f41c79ced9f4623363e2625216e3, PR #140). The completed IX-43 run 47761231714 passed 76,800 interval checks, 55,008 fused integer center checks and the exact lifecycle audit. It reported 1.89x transition acceleration and 20.42% overhead versus eager. Its process-wall timing is compromised by the timeout implementation in the inherited IX-42 Python driver. IX-42's previously reported 206-epoch crossover and 319.684 ms calibration cost are also provisional until corrected.

## Local diagnostic

CPython 3.13.5 on the preparation environment reproduced the plateau behavior on /bin/sleep (six repeats per mode, medians, milliseconds):

| Requested | Python timeout polling | Blocking wait with GNU timeout |
|---:|---:|---:|
| 0 | 1.382 | 1.896 |
| 3 | 7.489 | 4.748 |
| 7 | 15.611 | 8.698 |
| 15 | 31.805 | 16.987 |
| 30 | 31.862 | 32.114 |
| 60 | 64.067 | 62.352 |

Inspection of subprocess.Popen._wait confirmed the POSIX WNOHANG loop, doubling the sleep interval from 1 ms to a 50 ms cap when a Python timeout is provided. The blocking path uses waitpid without WNOHANG. These diagnostic controls are not workload timings. The hosted audit repeats controls with the actual GNU time wrapper in both paths and verifies the external watchdog's timeout exit code.

## Correction and replay plan

Only change the worker launch/timer layer. Do not alter native kernels, query seeds, cache identity, certificate checks, roster, arm order, or advancement gates.

The corrected driver invokes GNU timeout --kill-after=2s 120s outside GNU time, then calls subprocess.run(check=True) without Python timeout. Charge the entire invocation to the nanosecond process-wall clock, including both wrappers, startup, input generation, result serialization and exit. The external watchdog is retained for safety. GNU time records worker peak RSS and coarse elapsed/user/system seconds. Every worker's native sum of service intervals, native cumulative clock and outer wall must satisfy service <= cumulative <= wall. Archive the residual wall minus final native cumulative for each worker, group diagnostics, full per-epoch streams, source hashes and timing metadata. That residual includes startup, exit, final receipt output and wrappers; it is not claimed to be exact process startup alone.

IX-43b replays the original ten strata, four seeds each, four fixed arms, using the same generated IX-43 worker. Require exactly 76,800 interval checks, 55,008 integer center checks and the previous lifecycle counts. Keep the 1.15x transition and 1.05x eager-ratio gate fixed. Zero new policy calibration.

Separately replay the original IX-42 worker with its original five calibration cases and seven confirmation strata. Refit only the already registered five candidates under the corrected clock, freeze and hash the selected policy before confirmation, and charge the full corrected incremental calibration bill. Require 33,792 interval checks and the original gate. If the corrected calibration chooses something other than wait1, additionally run the historical wait1 arm on the frozen roster with the corrected bill explicitly marked as a counterfactual. Do not overwrite the fitted policy. Earlier prefix exit overhead remains an estimate; endpoint process cost is directly measured.

These are measurement replays of previously used synthetic rosters, not fresh statistical confirmation. Report failed performance gates and all negative strata. Prior arithmetic results remain valid. Historical IX-39a and IX-40a costs remain sunk in these comparisons. IX-38 used a separate timing supervisor and is not remeasured here.

## Reproduce

From repository root, on Linux with Python 3.13, GNU time/coreutils and Boost headers:

```sh
p=paper/strategy9/ix43b_blocking_clock
p42=paper/strategy9/ix42_persistent_fusion
p43=paper/strategy9/ix43_cache_hit_first
cpu=$(python -c 'import os;print(min(os.sched_getaffinity(0)))')
taskset -c "$cpu" python "$p/replay.py" audit /tmp/ix43b-audit
python "$p42/prepare.py"
g++ -O3 -DNDEBUG -std=c++17 "$p42/worker.cpp" -o /tmp/ix42b
taskset -c "$cpu" /tmp/ix42b controls
taskset -c "$cpu" python "$p/replay.py" ix42 /tmp/ix42b-results --binary /tmp/ix42b
python "$p43/prepare.py"
g++ -O3 -DNDEBUG -std=c++17 "$p43/worker.generated.cpp" -o /tmp/ix43b
taskset -c "$cpu" /tmp/ix43b controls
taskset -c "$cpu" python "$p/replay.py" ix43 /tmp/ix43b-results --binary /tmp/ix43b
```

Scope: generic finite signed dyadic grid functionals, no recovery-labelled inputs, no cryptographic-scale or complexity-class claim. QPU expenditure zero. Native corrected benchmark results pending hosted execution at initial registration.



## Corrected hosted results (2026-12-07)

Both matrix jobs of [run 47767180678](https://github.com/patrickdugan/semaev-index-calculus/actions/runs/47767180678) passed, as did the inherited sampling audit. Exact structured log records are archived in [hosted_summary.json](hosted_summary.json). Complete worker receipts remain in the hosted artifacts. The watchdog control returned 124 on both runners. Timer controls reproduced the polling plateaus; all corrected worker clocks obeyed service <= native cumulative <= outer wall.

IX-42: calibration selected wait1 again, costing 280.828952 ms. Confirmation passed 33,792 intervals and 23,808 exact fused centers. The original long dense gate passes. On the 512-epoch stratum the measured median parent, batch, eager and adaptive worker wall times were 2100.086, 1052.017, 431.555 and 430.433 ms, respectively. Adaptive with the full new calibration bill costs 711.262 ms. Median paired all-in saving versus batch is 340.755 ms; both paired trials save time. Sustained crossover is 234 epochs (936 queries), individual crossovers 231 and 238. The earlier 206-epoch estimate is superseded. Prefix exit overhead is still estimated. Suite worker wall totals: parent 5.044736 s, batch 2.647318 s, eager 1.145512 s, adaptive 1.201085 s; adaptive with calibration 1.481914 s. Only the long dense stratum recovers the full incremental calibration on a standalone basis. No historical wait1 counterfactual is required, since it was the fitted rule.

IX-43: 76,800 intervals and 55,008 exact integer centers passed. Lifecycle exactly reproduces 432 builds, 3,520 hits, 1,452 rescued hits, 1,040 gated misses and 404 invalidations. Transition aggregate speedup versus wait1 is 2.029394x, above the 1.15x gate. Overall hit-first/eager wall ratio is 1.165448, above the allowed 1.05x. Combined performance gate remains failed. Corrected wall totals: batch 3.980740 s, wait1 2.665692 s, hit-first 1.696617 s, eager 1.455764 s. Native service totals respectively 2.832129 s, 1.485562 s, 0.566247 s and 0.329522 s. Outer minus native cumulative median ranges from 5.375 to 5.530 ms for the four timed arms, with comparable wrapper overhead across arms.

| IX-43 stratum | Batch median ms | Eager median ms | Wait1 median ms | Hit-first median ms |
|---|---:|---:|---:|---:|
| Few sparse fixed | 8.582 | 5.794 | 8.411 | 8.617 |
| Full sparse fixed | 39.587 | 8.613 | 39.439 | 39.601 |
| Full dense fixed | 88.573 | 36.751 | 36.687 | 36.869 |
| Full dense refresh | 48.624 | 50.081 | 48.915 | 49.722 |
| Mixed alternating | 102.359 | 33.513 | 67.604 | 33.969 |
| Mixed sparse first | 101.184 | 33.965 | 66.211 | 49.205 |
| Full late sparse | 53.378 | 10.070 | 51.956 | 10.043 |
| Full short lifetime | 55.823 | 32.697 | 45.394 | 41.656 |
| Cluster rectangle | 24.730 | 11.586 | 11.488 | 11.665 |
| Long full alternating | 462.269 | 138.977 | 283.637 | 139.167 |

The correction preserves both original advancement verdicts while superseding the earlier wall-clock figures. Full sparse fixed exposes a persistent admission problem: zero builds under the inherited per-batch rule, despite substantial lifetime reuse benefit on these fixtures. The next distinct generic workload experiment should examine cumulative service cost or a bounded admission heuristic on cold misses, with eager retained as the comparator. No new confirmation data or new calibration were used for IX-43b, and no generalization beyond the finite roster is claimed. Historical parent calibration remains excluded. No QPU usage.
