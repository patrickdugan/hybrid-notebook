# IX-44b lifetime review and proposed IX-44c cross-host stress test

Source: [frozen IX-44b receipts](https://github.com/patrickdugan/hybrid-notebook/tree/5f7bd2782dc135909290316853ee44cb9f995fe0/research/dyadic_observables/ix44_cumulative_admission/results/local). Both source workflows passed. No new timed benchmark in this review; the original gate remains passed.

## Derived receipt analysis
Fresh Repeat2 avoids 308 of 704 eager builds (43.75%). It costs 1.0160x eager aggregate wall and 1.0483x aggregate measured native service. The eager fraction outside the measured service timer is 74.26%; this includes query/operator generation, serialization, startup and other overhead, and is not purely process launch cost. Additional Repeat2 wall is 13.974 ms; additional service 10.863 ms.

| Stratum | Historical wall ratio | Fresh wall ratio | Historical service ratio | Fresh service ratio | Fresh builds eager → Repeat2 |
|---|---:|---:|---:|---:|---:|
| few-sparse-variable | 1.0322 | 1.0913 | 1.1832 | 1.3625 | 54 → 37 |
| full-sparse-bursts | 1.1313 | 1.1702 | 1.2688 | 1.3464 | 52 → 35 |
| full-sparse-refresh | 0.8897 | 0.8958 | 0.8213 | 0.8292 | 256 → 0 |
| mixed-sparse-first | 1.1466 | 1.1556 | 1.3258 | 1.3993 | 66 → 48 |

Ratios are ratios of per-arm medians across four seeds. These are descriptive post-hoc summaries. On the fresh roster, the original rent policy can charge at most 10.000 ms incremental calibration to satisfy its 1.05x gate with worker timings unchanged. The actual charge was 120.120 ms, 12.01x the allowance.

## Mechanism to test
For an operator whose first sparse query is geometry-ineligible, let F1 be first-epoch fallback cost, C1 cached service excluding construction, B1 and B2 construction costs at epochs 1 and 2. With matched later service, a one-epoch lifetime costs Repeat2 minus eager approximately F1-C1-B1; for a lifetime of at least two epochs the difference is approximately F1-C1+B2-B1. This is a bookkeeping model, not a competitive bound. Instrument admission overhead and subsequent service separately and report measured rather than assumed equality. In particular, postponing admission again can hurt if first fallback already costs more than building. The observed sparse-burst penalties may arise from repeatedly paying first-epoch fallback; per-epoch receipts are needed to attribute them.

## Proposed frozen design, pending execution-driver integration
Keep Repeat2 and all native kernels fixed. Use a physically distinct CPU host from the local Ryzen AI 9 365 WSL2 host; Linux, one pinned core, 6 GiB address-space limit, C++17 and Boost. Record compiler, CPU, OS and affinity. No GPU or QPU. Hold out 64 streams, four seeds per cell of two chart/geometry cases (full sparse with two queries; mixed sparse-first with four queries) by eight operator lifetimes 1,2,3,4,5,8,16,32. Every stream has 128 epochs at side 64. Geometry in sparse-first switches to dense at fifth epoch of each lifetime, then alternates four-epoch blocks. At lifetime 3 or 5, final operator can be truncated; classify it by realized lifetime in offline audit. Operator lifetime and future geometry remain hidden from admission. Manifest generator is deterministic and must be frozen before execution. The four arms are batch, eager, hit, repeat2; no new quote calibration. Run reference separately. Counterbalance four arms cyclically across four seeds. Preserve full receipts, including all exact centers returned by each route, directed intervals with radius <=0.005, lifecycle audits, first/second epoch build/fallback costs, cached service, outer wall, and service by realized lifetime. Record actual identity changes separately from planned versions.

Proposed primary acceptance criteria (freeze or revise explicitly *before* new measurements): all arithmetic and ledger checks pass; zero builds in geometry-ineligible single-epoch lifetimes; report the original aggregate Repeat2/eager 1.05x gate and report each lifetime cell separately; do not require an improvement in sparse bursts to accept replication of the existing rule. Since this is a deliberately different workload mix, failure of the aggregate gate is a valid stress-test outcome and does not invalidate the old gate. Report median paired ratios and the ratio of aggregate costs separately; four seeds per cell is a small descriptive sample. Include both wall and measured service. Do not fit another policy on confirmation data. If developing Repeat3 or a feature-based rule, use separate development streams followed by another sealed test. No broad complexity or cryptographic claims.

The current benchmark confirmation path hardcodes the original roster and 108,288 checks. The new roster needs a separate driver using its existing run/check/audit functions, not edits to the original frozen study. Expected 256 timed workers, 64 reference workers and 98304 directed interval checks. This is a design/analysis bundle, not a runnable second-host benchmark.

## Replay
From this directory, run `node review.mjs` and compare its JSON output to receipt.json. The same functions were executed on both GitHub summaries in the tool runtime, including both receipt validation sets and four roster assertions. Node CLI and new hosted CI not independently run.
