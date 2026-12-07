# IX-44: Cumulative-cost admission for generic spatial fields

Parent: the public generic-observable import at c5b6c355cc4d114ccb8ec572ae8119956b040ba3 (PR #2). The corrected IX-43b results show 2.029x acceleration on density transitions, but an overall hit-first/eager ratio of 1.165. In particular, repeated sparse queries can leave an otherwise reusable field permanently unbuilt.

## Fixed online policies

The worker consumes one supplied operator/geometry event at a time. It builds each generic signed observable using the unchanged IX-42 kernels and uses the existing exact coefficient, direction, normalization, and bound checks. On an operator identity change it discards the field and resets observed age and expenditure. The admission object has no access to the next event, version number, future lifetime, or total epoch count.

| Arm | Admission on a cold miss |
|---|---|
| batch | Never retain a field; use the IX-40a batch rule |
| eager | Always build |
| hit | Build when the existing geometry predicate passes |
| repeat2 | Build on geometry admission or the second observed epoch of this operator |
| rent | Build on geometry admission or when prior cumulative fallback service reaches the frozen construction quote |
| rent_only | Build only when prior cumulative fallback service reaches the frozen construction quote |

All retained-field arms reuse valid fields on hits. Before construction, the fallback is the existing batch selector, including ephemeral fusion where admitted. The measured gross fallback service (not an estimate of net savings over cached contraction) increments a saturating integer expenditure counter after service. The construction decision is made before the next query batch. This is a measured-cost heuristic inspired by ski rental; it has no claimed competitive guarantee, since quotes are estimates, cached service is nonzero, and decisions are made at batch boundaries.

## Independent construction quotes

Freeze a median construction-only time from three separate workers for each structural key (side, chart). The key set is fixed by the workload roster, rather than a fitted policy. Each calibration worker generates independently seeded coefficients, times one construction, then verifies four fresh generic queries against the parent BigInt reference. Six structural keys, 18 quote workers, 72 planned quote checks. Calibration seed 440117. The full wall cost of calibration, including its independent checks and receipt preparation up to the policy serialization, is charged once to each quote-dependent arm for the suite-level all-in comparison. Each per-stratum diagnostic additionally charges the relevant structural key's full bill. Calibration-free arms incur no new quote cost; all arms rely on historical frozen kernels and geometry thresholds, whose development cost is treated as sunk.

Freeze and hash the quote file before confirmation plans are generated. No refitting or choosing a winning admission policy after confirmation.

## Fresh confirmation

Ten workload strata, four fresh seeds each (440923 + 101*i + 10007*rep). Each uses the same explicit stream across all arms, with cyclic arm order. The reference runs in its own fresh process. Input generation, process startup, operator invalidation, construction, contraction, serialization, teardown, and external watchdog overhead are charged in process wall. The Python driver uses blocking subprocess waits with GNU timeout, as in IX-43b. Native service and cumulative clocks are recorded separately and must satisfy service <= cumulative <= outer wall.

| Workload | L | Epochs | Queries per epoch | Operator lifetime |
|---|---:|---:|---:|---|
| Few directions, sparse fixed | 32 | 96 | 2 | Fixed |
| Full directions, sparse fixed | 64 | 96 | 4 | Fixed |
| Full directions, dense refresh | 64 | 64 | 4 | One epoch |
| Full directions, sparse refresh | 64 | 64 | 4 | One epoch |
| Full directions, sparse bursts | 64 | 128 | 2 | Seeded variable |
| Mixed directions, sparse-first | 64 | 128 | 4 | Seeded variable |
| Clustered directions, rectangle | 64 | 128 | 4 | Fixed |
| Few directions, sparse variable | 64 | 96 | 1 | Seeded variable |
| Long full sparse | 128 | 256 | 4 | Fixed |
| Long full alternating density | 128 | 256 | 4 | Fixed |

Variable lifetimes are sampled from the fixed list [1,1,2,3,8,16,32], truncated at the stream boundary. Sparse-first geometry alternates four sparse and four dense epochs from each new lifetime's start. The long alternating case switches density every four epochs. Plans and hashes are retained in the raw artifact. None of these lifetimes is passed to the admission object. The worker generates only generic seeded signed grid functionals; it does not operate on recovery predicates or actual cryptographic instances.

The confirmation expects 240 timed workers, 40 reference workers, and 108,288 timed interval checks. Every fused center must exactly equal the parent unscreened BigInt center; every interval must contain the directed reference and have radius <=0.005. Replay all admission, expenditure, cache, age, route, and invalidation events independently in Python using the batch arm's observed geometry decision. Four inherited stale-cache controls and four new deterministic admission controls must pass. Report actual build-time/quote ratios, service and wall costs, all negative strata, and complete lifecycle counts. The reference shares parent arithmetic kernels; this is finite correctness evidence rather than a formal theorem.

## Advancement gate (predeclared)

Primary arm: rent (hybrid cost and geometry admission). On the six designated cold-miss strata, aggregate worker wall speedup over hit must be at least 1.15x. On the full roster the primary arm must cost at most 1.05x eager, both worker-only and after charging the full incremental calibration bill. The repeat2 and rent_only arms are fixed comparison controls, not post-hoc replacements for the primary arm. A failed gate remains a valid outcome.

## Reproduce

From the repository root on Linux with Python 3.13, GNU time, GNU coreutils, Boost headers, and a C++17 compiler:

```sh
p=research/dyadic_observables/ix44_cumulative_admission
python "$p/prepare.py"
g++ -std=c++17 -O3 -DNDEBUG "$p/worker.cpp" -o /tmp/ix44
cpu=$(python -c 'import os;print(min(os.sched_getaffinity(0)))')
taskset -c "$cpu" /tmp/ix44 controls
taskset -c "$cpu" python "$p/benchmark.py" cal /tmp/ix44-cal /tmp/ix44-policy.json
sha256sum /tmp/ix44-policy.json > /tmp/ix44-policy.sha256
chmod a-w /tmp/ix44-policy.json
taskset -c "$cpu" python "$p/benchmark.py" confirm /tmp/ix44 /tmp/ix44-confirm /tmp/ix44-policy.json
sha256sum -c /tmp/ix44-policy.sha256
```

Status: hosted execution completed; arithmetic verified, primary all-in performance gate failed. No paid inference or QPU use. No cryptographic-scale, complexity-class, or hardware-advantage claim.



## Hosted confirmation

[Run 47786591097](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47786591097) and the public smoke run 47786590950 both succeeded. The primary performance gate failed on its all-in component. The structured source records are archived in [hosted_summary.json](hosted_summary.json); original worker artifacts remain in the Actions run.

- 108,288/108,288 directed interval checks, 81,758/81,758 integer center checks, 72/72 quote checks; all eight rejection/admission controls passed.
- Hybrid rent: 4.096734x cold-miss acceleration over hit-first, 1.034814x eager aggregate worker cost, 1.185757x eager aggregate all-in cost.
- Incremental construction quote calibration: 170.615799 ms.
- Repeat2 is a pre-existing comparison arm. Its observed worker ratio to eager is 1.019491, and its cold-miss speedup over hit-first is 4.321335. This is a descriptive result, not a registered advancement verdict for Repeat2.

| Arm | Aggregate worker wall (s) | Aggregate all-in wall (s) |
|---|---:|---:|
| batch | 3.583898 | 3.583898 |
| eager | 1.130335 | 1.130335 |
| hit | 2.280293 | 2.280293 |
| rent | 1.169687 | 1.340303 |
| rent_only | 1.165563 | 1.336179 |
| repeat2 | 1.152367 | 1.152367 |

Hybrid rent builds 359 fields, including 95 cost-triggered builds, and executes 580 fallback epochs. Repeat2 builds 387 fields, including 123 repeat-triggered builds, and executes 434 fallback epochs. Eager builds 698 fields. The finite roster indicates that avoiding the quote-calibration bill is worth examining on a fresh local validation.

A separately registered local-agent handoff will use Repeat2 as the primary candidate without altering the original IX-44 outcome. See [AGENT_HANDOFF.md](AGENT_HANDOFF.md). No new hardware or complexity claim.

The [IX-44b local validation](results/local/README.md) completed both the historical replay and the independent fresh run. Repeat2 passed all fresh gates. The original quote-dependent policy again failed its all-in gate. The local report links both complete raw archives.
