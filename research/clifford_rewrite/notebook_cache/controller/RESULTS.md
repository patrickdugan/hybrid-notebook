# NOTEBOOK-CONTROLLER-01: exact online selection, performance gate failed

[Prospectively frozen implementation](https://github.com/patrickdugan/hybrid-notebook/tree/28786f0b37251ff3cc16ca3528ea3f2cb101a7be/research/clifford_rewrite/notebook_cache/controller) · [Passing execution workflow](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48039930795). The computational test passed; the declared performance criterion failed. Receipt and timing JSON are retained from the completed job's structured log. The original downloadable artifact and its provider-reported digest are identified in ci-receipt.json.

## Correctness and scope

All 18,432 fresh-trace comparisons, 7,488 parity comparisons of the streaming refactor against the parent engine, and 48 causal-prefix checks passed. Twelve fresh seeded traces, 24 arrivals of eight generic ideal Pauli queries per trace. The controller used only the current group and previous labels at each four-arrival decision boundary. The 152-byte typed feature history was charged against its retained-storage budget; the ordinary fixed controls received the entire budget. No changes to the frozen hardware evidence or to the original IX-69 journal. The logical switching fee and reinitialization costs were charged. Fresh contraction was the default when the decision rule found insufficient evidence of useful reuse; no hard execution-time reserve is asserted.

## Frozen timing gate

The primary comparison selects the fastest fixed policy per known width/cap stratum using both test traces in that stratum, a conservative retrospective comparator. Five rotated cold-session repetitions after warmup; all setup, feature scans, switching and actual evaluation included. Oracle and result assertions outside the timer.

| Width | Typed cap B | Best fixed | Fixed aggregate median ms | Adaptive aggregate median ms | Adaptive overhead |
|---:|---:|---|---:|---:|---:|
| 6 | 2096 | state | 0.974 | 2.526 | 159.28% |
| 6 | 8384 | state | 0.913 | 2.447 | 168.10% |
| 8 | 2096 | split | 8.418 | 12.113 | 43.90% |
| 8 | 8384 | state | 3.682 | 4.719 | 28.16% |
| 10 | 2096 | split | 18.682 | 22.915 | 22.66% |
| 10 | 8384 | root | 20.170 | 24.436 | 21.15% |

Total fixed 52.839 ms versus adaptive 69.156 ms. The controller is 30.88% slower than the strongest fixed comparator, and misses its preregistered 20% improvement criterion in the aggregate. Every stratum loses. Secondary logical-work comparator: 3,784,534 fixed versus 4,666,521 adaptive units, 23.31% more work. Controller-specific feature and switching work totals 239,841 units and 21 policy changes. The work ledger is a logical proxy, not calibrated instruction cost.

The six cases where the controller consistently chose a prepared state still paid observation overhead. The other traces incurred cache losses on policy changes and/or less favorable decisions; timing and deterministic work do not identify a causal breakdown of the entire deficit. Repeated history quotient scans are particularly expensive in this implementation. The prepared-state fixed policy uses fresh fallback when its state does not fit; the benchmark does not test unrestricted statevector storage. No alternative controller was fitted after the gate.

## Memory and limitations

Every tested retained typed allocation fits its declared cap. Fresh subprocess high-water RSS was recorded for all arms on two selected cases and for fresh/adaptive on every other case (36 process measurements). Adaptive peak whole-process RSS ranges 56076–69908 KiB. Startup, JS runtime, fixture construction and transient allocations contribute to this number. This is not a hard whole-process memory bound or an equal-process-memory comparison; only retained typed allocations are matched. The study uses one hosted CPU, a small fixed synthetic grid and five timings per arm. The exact prepared-state reference shares its base preparation with the state arm. No claim about quantum hardware, arbitrary circuit equivalence, or asymptotic performance follows.

## Disposition

Retire this heuristic as a numerical performance candidate. Keep the verified signed rewrite authorization layer, normalized record contract and independent exact evaluator controls. The resource-controller architecture can be presented as a proposal with a measured negative result; no further controller tuning or QPU work is required for the paper. Prior separator specialization results remain valid as scoped finite comparisons. Archive all receipts and the unsuccessful gate, and prioritize manuscript consolidation and independent review.
