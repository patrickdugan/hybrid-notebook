# IX-44c execution protocol (fixed before new measurements)

Use the unchanged IX-44 worker from f1b77284bbbcc4582f387bac4e6b79a0fc772add; the actual kernel pin is 5f7bd2782dc135909290316853ee44cb9f995fe0. The prior review's roster is frozen byte-for-byte (Git blob aad2ba4733096e4b5b9e4a845f8052da20f62e36). No new policies, quotes or adaptive workload selection.

Run one 64-stream stress test, 256 timed workers + 64 references, 98,304 directed interval checks. Reference shares inherited arithmetic kernels. Every returned integer center and every interval must pass the inherited verifier. The actual operator identity change flag is audited against the supplied version changes; if a planned version does not change identity, stop and archive that outcome. No construction allowed on a geometry-ineligible singleton. The original aggregate 1.05x Repeat2/eager process-wall threshold is reported as a stress-test outcome, not an automatic failure of the already passed IX-44b experiment. Report native service separately, the ratio of aggregate costs and median of paired ratios per cell. These are finite descriptive results. No quote calibration. No GPU/QPU use.

The worker service timer excludes operator and batch generation, output, and startup; residual service includes admission and other work, so do not interpret it as a pure cached contraction timer. Record first/second/later service, build, fallback, cached-epoch service and residual service by chart, planned lifetime, realized lifetime, first dense age and initial geometry eligibility. Use raw traces for finer attribution. A truncated terminal operator is grouped by actual length. Reuse the same roster across hosts as a portability replay, not as a second independent seed confirmation. GitHub runner CPU model and local CPU model must be compared from recorded lscpu; do not claim physical-host independence merely from a runner label.

## Agent commands

Clean checkout of the commit-pinned research branch; read applicable AGENTS.md. Linux, GNU coreutils/time, Boost, C++17, Python 3.13 (3.12 acceptable). Driver enforces one pinned core and <=6 GiB address-space cap. Fetch full Git history for source pins. No reruns to select a faster result.

```sh
p=research/dyadic_observables/ix44_cumulative_admission/lifetime_review
node "$p/review.mjs" > /tmp/ix44c-review.json
python "$p/driver.py" selftest
/usr/bin/time -v -o /tmp/ix44c-time.txt python "$p/driver.py" run --host-label second-cpu --out /tmp/ix44c-second
python "$p/driver.py" verify --out /tmp/ix44c-second
```

Use fresh output directories. Archive full raw receipts, environment, source hashes, stdout/stderr, time and verifier result. Preserve failed or unfavorable outcomes. Push report, compact summaries and archive hashes (raw archive if practical) on the research branch. Report commit-pinned links and CI status. No credentials. No claims of cryptographic or complexity-class advantage.

The driver reuses the existing blocking external watchdog, parser, exact-center/directed-interval check and independent policy ledger audit. The standalone replay recomputes all reports from raw worker streams. Hosted workflow runs the same full roster and uploads receipts even if a gate fails. If the fixed aggregate threshold fails, report it rather than refit. Source receipt review was previously JS-tested; this driver awaits Python/native CI at creation.
