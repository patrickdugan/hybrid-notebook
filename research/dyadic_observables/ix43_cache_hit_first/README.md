# IX-43: Cache-hit-first dispatch for generic persistent fields

Parent IX-42, commit 1f6243b518137a5bb108b88059d3df30e373ca60 (PR #136). IX-42 passed its long dense gate, recovering its new calibration bill at 206 epochs. Its frozen wait1 arm still reapplied the geometry rule on cache hits. Eager reuse was faster over the suite. This experiment isolates the dispatch issue on generic finite signed grid observables.

## Fixed intervention

Derive the new worker from the parent source via four asserted exact replacements in prepare.py. The arithmetic kernels, full operator equality, field construction, query-domain guard, directed certificate and reference are unchanged.

1. Invalidate on a complete operator mismatch, as before.
2. If a valid field exists, use it regardless of current query geometry.
3. On a miss, apply the frozen IX-40a admission rule [250,0,125,2] and build only if eligible; otherwise use the parent selector.

The comparison includes the original fresh batch selector, unconditional eager, and the original IX-42 wait1 strategy. No fitted parameters or new timing calibration. Historical IX-39a and IX-40a calibration, and the already-selected IX-42 wait1 rule, are treated as available sunk policy costs. Zero new calibration does not mean zero historical development cost.

## Frozen roster and verification

Ten strata, four fresh seeds per stratum (430923+101*i+10007*rep), four timed arms in rotated order and one separate reference worker per seed. Horizons and input shapes are fixed in benchmark.py. Generic binary masks with unit-weight points, nonnegative seeded observable weights, normalized signed scalar; no recovery-labelled or cryptographic-scale workload. Maximum grid side 128.

The variable-density controls include dense-to-sparse, sparse-first, and a one-dense-epoch then sparse sequence. Short lifetimes and every-epoch refresh force invalidation. Pure sparse fixed workloads test admission misses. All 76,800 output intervals must contain the parent BigInt directed reference interval with radius <=0.005. Every reported fused center must exactly match the parent unscreened BigInt center. Reference uses the parent kernels; no independent Lean formalization is claimed. The inherited four rejection controls must pass.

For every seed, replay the entire hit-first route/build sequence using the original wait1 arm's eligibility decisions on identical inputs. Track builds, valid hits, rescued hits (a valid field used on a geometry-ineligible epoch), gated misses and invalidations. Assert that cached fields do not survive changed operator lifetimes, that all transition strata exercise rescued hits, and that sparse fixed cases build nothing while full dense refresh builds every epoch. No adaptive changes after scoring.

## Timing

Separate fresh persistent processes, one pinned CPU. Charge startup, input generation, invalidation, admission decisions, construction, contraction, result output and teardown. Reference generation is outside the measured arms. Report paired process wall and in-worker service time, RSS, full per-epoch streams and route/build counts. Use sums across the four seeds for the aggregate comparison; per-stratum medians and paired wins are descriptive. One machine, four seeds per stratum; no population-level confidence claim.

Predeclared advancement gate: aggregate wall acceleration >=1.15x versus original wait1 on the four density-transition strata, and total hit-first process wall <=1.05x eager on the full roster. Report both components even if the combined gate fails. Sparse-only and refresh losses remain visible. No new calibration, QPU use, cryptographic-scale inference or quantum speedup.

## Reproduce

```sh
p=paper/strategy9/ix43_cache_hit_first
python "$p/prepare.py"
g++ -O3 -DNDEBUG -std=c++17 "$p/worker.generated.cpp" -o /tmp/ix43
/tmp/ix43 controls
cpu=$(python -c 'import os;print(min(os.sched_getaffinity(0)))')
ulimit -v 6291456
taskset -c "$cpu" python "$p/benchmark.py" /tmp/ix43 /tmp/ix43-results
```

Status: implementation and frozen plan committed; native confirmation pending hosted execution.
