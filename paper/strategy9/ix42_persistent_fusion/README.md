# IX-42: Persistent fused observables (generic finite arithmetic)
 
Stacked on IX-40a Stage C, commit 26124ef2fb7c9f1476b3cc4344e0d0e99c8df3b1, PR #131. Stage C's hosted correctness and pilot performance gate passed (run 47752401376): 1.37x aggregate and 1.45x dense short-batch acceleration versus the IX-39a selector, 1503 interval checks. Its fitted rule [250,0,125,2] is frozen as an existing baseline. IX-38 eager-reuse PR #135, commit 41f191d8a67f704d9c26c23e69d8ac9e00d4b0ab, found an unrelated dense 1024-cell fixed-operator crossover at 973 epochs after charging its own 8.43 s calibration. Those are separate measurements; this study tests a common persistent-field setting and does not multiply their speedups.

## Scope, exactness and invalidation

Only fresh generic synthetic binary masks, signed normalized scalar observables and nonnegative seeded weights, L<=128; no recovery-labelled instances, oracle construction or cryptographic-scale claim. We preserve the parent's IX-39a frozen selector and IX-40a batch rule. The new persistent field is built with worst-case query mass L^2. In the generic normalization D=W*max(1,H), zero DC, the parent's precision choice uses total W and folded defect E, independent of the actual nonempty query mass. Cache reuse verifies exact direction order, moduli, full weight arrays, query denominator, sign and mass. The parent shell guard must fit int64 and the further absolute cache bound times L^2 must fit int64. Each query rechecks the directed error inequality. Root cache entries are discarded after builds; the Context retains its own quantized roots and error scalar. Four negative controls reject changed operator, direction, denominator and coefficients. Exact integer centers must equal the unscreened parent BigInt reference and every interval must contain its exact directed interval with radius <=0.005. The reference is computed in a separate fresh process using the parent's raw histograms; it is not independent of all parent shell code. Query masks are internally generated with unique in-range unit-weight points.

## Four actual strategies

- parent: existing IX-39a frozen selector; rebuild as in IX-39a.
- batch: existing IX-40a frozen geometry selector; no field reuse between epochs.
- eager: build at first epoch of each observed operator lifetime, use persistent field thereafter.
- adaptive: batch geometry gate plus a calibrated minimum age (1,2,4,8 observed consecutive epochs), or batch only. No future lifetime is passed to the decision rule. Cache retained during temporarily ineligible geometry and invalidated on full operator mismatch.

Each arm runs in a separate persistent native process. Process wall includes startup, generation of matching operators and queries, cache builds, invalidation, service, output serialization and exit. Reference workers are outside timed confirmation strategies. Per-epoch service and elapsed process clock prefixes are separately recorded. Prefix crossover uses the measured full-process non-epoch overhead as a constant, so earlier prefix exits are estimates; endpoint wall is measured. No caching across trials, no latency guarantee.

## Frozen plan

Calibration: five cases with fixed, every-epoch refresh, short bursts, dense/rectangle/sparse and varying query support, 12–16 epochs. Each of five candidate strategies runs in a fresh process; choose minimum total process wall, ties favor the listed earlier candidate. All outputs checked. Charge the full incremental calibration wall (including reference generation and validation) once to every standalone adaptive comparison; also report suite-level amortization once. The frozen historical Stage C and IX-39a calibration costs are not recharged in incremental comparisons, so these results are conditional on their existing policies. Report that explicitly.

Confirmation: seven strata including long fixed dense L=128 at 512 epochs, refresh every epoch, eight-epoch bursts, mixed varying geometry, and few-direction sparse controls. Two disjoint seeds per stratum, one fresh worker per arm and seed, cyclic arm order. No confirmation input or result is used for policy fitting. Policy bytes are hashed before confirmation. All raw results, process wall, prefixes, build/route counts, RSS, compiler and CPU metadata are retained. Report both service-only and full process costs, individual and median-curve crossover with and without the full incremental calibration bill. Null means no sustained break-even within the frozen horizon. The paired median curve is descriptive with only two trials; no statistical confirmation claim.

Provisional pilot gate: for the long fixed dense stratum, adaptive median all-in savings versus batch must be positive and both individual comparisons must be positive after the new calibration bill. Also report every refresh/sparse loss. No tuning after seeing confirmation. A failed pilot is a result, not a reason to extend the frozen horizon without a separate registration.

## Reproduction
```sh
p=paper/strategy9/ix42_persistent_fusion
python "$p/prepare.py"
g++ -O3 -DNDEBUG -std=c++17 "$p/worker.cpp" -o /tmp/ix42
/tmp/ix42 controls
cpu=$(python -c 'import os;print(min(os.sched_getaffinity(0)))')
ulimit -v 6291456
taskset -c "$cpu" python "$p/benchmark.py" cal /tmp/ix42 /tmp/ix42-cal /tmp/ix42-policy.json
sha256sum /tmp/ix42-policy.json > /tmp/ix42-policy.sha256
chmod a-w /tmp/ix42-policy.json
taskset -c "$cpu" python "$p/benchmark.py" confirm /tmp/ix42 /tmp/ix42-confirm /tmp/ix42-policy.json
sha256sum -c /tmp/ix42-policy.sha256
```

Status: hosted CPU pilot completed and passed the registered gate; see results below. No QPU expenditure, no Lean theorem, no hardware advantage.


## Hosted result, 2026-12-07

[Run 47754456330](https://github.com/patrickdugan/semaev-index-calculus/actions/runs/47754456330), job 146414526569, source commit 41951e6df7840b70c012bd2add1991dea603a6ef. All four rejection controls passed. Calibration selected wait1 and cost 319.684454 ms. Confirmation passed 33,792 interval checks and 23,808 exact integer center checks. Maximum reported worker RSS 6608 KiB. Both hosted jobs passed.

The long dense L=128 fixed-operator stratum passed the registered pilot gate. Median process wall: parent 2668.678 ms; batch 1291.222 ms; eager 514.588 ms; adaptive 514.483 ms. Adaptive including the full new calibration: 834.167 ms. Median paired all-in saving versus batch 457.055 ms. Individual sustained crossover epochs 195 and 217, median curve 206, corresponding to 824 queries at four queries per epoch. Earlier prefix exit costs are estimated as documented above; endpoint costs are measured.

| Stratum | Batch median ms | Eager median ms | Adaptive median ms | Adaptive all-in paired median saving vs batch ms |
|---|---:|---:|---:|---:|
| Few sparse fixed | 7.480 | 3.421 | 7.483 | -319.688 |
| Full fixed | 113.934 | 63.802 | 63.794 | -269.545 |
| Full refresh | 63.815 | 63.862 | 63.867 | -319.737 |
| Full burst | 63.787 | 31.705 | 31.744 | -287.641 |
| Mixed varying | 113.964 | 31.739 | 63.774 | -269.494 |
| Cluster rectangle | 31.714 | 15.690 | 15.598 | -303.568 |
| Long full fixed | 1291.222 | 514.588 | 514.483 | +457.055 |

Suite total worker wall: parent 6.527492 s, batch 3.371833 s, eager 1.449614 s, adaptive 1.521486 s. Adaptive all-in suite wall 1.841171 s with a single calibration bill, saving 1.530663 s against batch. The fixed eager arm is faster overall on these workloads and requires no new policy fit, so the adaptive strategy does not establish an advantage over eager reuse. The few-sparse and mixed-vary strata expose the cost of reapplying the inherited per-batch geometry gate even when a persistent cache could serve the query. That motivates a separately registered cache-hit-first experiment. Historical policies' calibration costs remain excluded. Two seeds per stratum are descriptive pilot evidence. No extrapolation from the separate IX-38 crossover or cryptographic-scale inference.

See [hosted_summary.json](hosted_summary.json) for the exact structured calibration, confirmation and gate outputs extracted from successful job logs; complete raw receipts remain in the hosted artifact. No QPU used.
