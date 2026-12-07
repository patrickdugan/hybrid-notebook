# IX-38 · CPU runtime and memory execution

The opportunistic controller selected optimized forward contraction on all
3,200 queries, as did the patient controller. Across the 56 confirmation
cases, the opportunistic controller's median case-wise solve wall ratio was
**1.0108×** versus optimized forward. It won 24 cases and lost 32. The ratio
of summed case medians was **0.9985×**. The small difference in that
aggregate arose while both arms executed forward contraction. The controller
showed no reproducible CPU or memory saving in this campaign.

## Measured arms

Each row pools 280 fresh worker processes across 56 cases. Time is in
milliseconds and RSS is in KiB. CPU time is worker user plus system time
inside the timed solve. The full process measurement is from the driver.
The last column is the median of per-case solve-wall ratios versus the
optimized exact forward arm. Every individual losing case remains in the
analysis. [Per-case and pooled results](receipts/analysis.json)

| Arm | Solve wall | CPU | Median peak RSS | Max peak RSS | Node start to solve | Process wall | Median case ratio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original audited forward | 15.183 | 31.000 | 49,990 | 65,216 | 26.870 | 78.477 | 1.3471× |
| Optimized exact forward | 7.900 | 16.000 | 48,168 | 55,232 | 26.487 | 71.243 | 1.0000× |
| Eager full adjoint cache | 7.169 | 16.000 | 45,726 | 55,288 | 26.807 | 72.664 | 0.9571× |
| Lazy coordinate cache | 8.129 | 16.000 | 46,924 | 54,024 | 26.599 | 70.192 | 0.9168× |
| Capped opportunistic | 7.992 | 16.000 | 48,138 | 55,248 | 26.679 | 71.225 | 1.0108× |
| Capped patient | 8.125 | 16.000 | 48,176 | 55,108 | 26.805 | 72.691 | 1.0212× |

Node startup to entry into the timed solve includes V8, module imports, and
the quote file read when applicable. The six Node bootstrap medians ranged
from 14.30 to 14.50 ms. For optimized forward and opportunistic, the median
per-worker process time outside the solve was 57.764 ms and 58.171 ms.
That interval also includes OS launch, serialization, exit and driver
reaping. Setup, controller decisions, cache builds, and per-query timer
instrumentation are inside solve wall time. The median opportunistic
controller accounted for 22.7 µs of decision and accounting time.

Worker CPU measurements on this Windows host were coarse: 98 of 280
optimized forward workers and 99 of 280 opportunistic workers recorded
zero CPU time inside the solve. The 16 ms medians cannot resolve small
CPU savings. Opportunistic median peak RSS was 30 KiB lower and its
maximum was 16 KiB higher than optimized forward. The unconditional
eager cache won 42 of 56 solve-wall comparisons and reduced the sum of
case medians by 4.7%, while its pooled process wall median rose. The lazy
cache won 40 individual cases and raised the sum of case medians by 3.5%.

## Frozen calibration and amortization

The fixed plan used three repetitions of 28 calibration cases and five
repetitions of 56 separate confirmation cases over six arms. All workers
ran sequentially in the frozen randomized order with the supplied 25-second
timeout. The smoke quote file was separate. The full calibration quote
file was marked read-only before confirmation. The SHA-256
`aa4f423c29ed8465f5737f31660ed4aecbc73a68e4a77ae2029bffe1dca1da13`
matched before and after confirmation. The analyzer reconstructs every
quote from calibration samples and checks source hashes, fixture
disjointness, and worker counts. Confirmation samples never enter the
quote calculation. [Calibration quotes](receipts/calibration/quotes.json) ·
[Confirmation manifest](receipts/confirmation/manifest.json)

Calibration cost **7.575 s** summed isolated worker wall time and
**4.551 s** worker CPU inside calibration. Including the driver and
process overhead, the supervised calibration phase took **7.710 s wall**
and **9.406 s aggregate user-plus-system CPU**. Calibration solves
alone accounted for **3.042 s wall**.

One subsequent epoch means one fresh process serving one comparable case.
Across the equally weighted confirmation cases, the mean paired
difference of solve medians favored opportunistic by **19.97 µs per
epoch**. If that small difference persisted, it would take **152,329
epochs** to recover solve-only calibration or about **386,081 epochs**
if the full calibration wall bill were charged against solve-only savings.
The mean difference of full process medians was **0.609 ms per epoch
slower** for opportunistic, so that end-to-end measurement has **no
break-even**. A mechanical worker-CPU projection gives 1,401 epochs on
the coarse solve-CPU readings. It does not resolve a CPU saving. These
projections assume the observed case mix and calibration transfer.

## Early stop and abrupt support changes

Prefixes use cumulative wall since solve entry. They include already paid
setup, purchases, controller work and query validation. Each entry below
is the median of the 56 case medians. Full streams contain 8 or 12 queries;
the receipt preserves each intermediate prefix. Timings after support
changes use increments of that same cumulative wall. [Prefix results](receipts/analysis.json)

| Arm | Stop after one query, ms | First fresh support, query 5, µs | First dense support, query 9, µs |
| --- | ---: | ---: | ---: |
| Original audited forward | 7.079 | 167.45 | 1,168.05 |
| Optimized exact forward | 5.877 | 81.70 | 304.95 |
| Eager full adjoint cache | 6.294 | 9.45 | 31.90 |
| Lazy coordinate cache | 6.445 | 72.05 | 663.95 |
| Capped opportunistic | 5.843 | 78.60 | 271.35 |
| Capped patient | 5.990 | 78.05 | 284.00 |

The two shift columns use the 12 abrupt-change cases. Eager had
already paid for its cache, so the query-9 step was cheap. Lazy had to
fill missing coordinates after the shift to dense support. Both capped
controllers selected forward at every shift. Prefix results are
observations from the recorded full stream, with no restart or
retuning at the hypothetical stop.

## Spending guarantee and observed violations

The IX-37 prefix guarantee applies to the controlled work under valid
cost bounds. The empirical quotes here use half the minimum measured
forward time and twice each measured maximum. They are timing estimates.
Only one of 16 quote buckets had cached-service upper cost no larger
than the estimated forward lower cost. In that bucket the maximum
observed purchase allowance after reserving service was 4.083 ms.
The cheaper quoted first purchase was a 25.227 ms eager build. Neither
controller bought a cache or a coordinate.

| Controller | Forward below lower | Forward above upper | Cache or purchase overruns | Internal 1.25× cap | Above 1.25× paired forward |
| --- | ---: | ---: | ---: | ---: | ---: |
| Opportunistic | 0 | 49 | 0 | 0 | 437 / 3,200 |
| Patient | 5 | 44 | 0 | 0 | 502 / 3,200 |

The internal check uses the policy's recorded lower ledger. On an
all-forward trace it adds the same selected time to spending and to the
ledger. The separate paired check uses a different forward worker's
prefix for the same fixture and repetition. Its 939 exceedances capture
timing variability even when the algorithms perform the same work.
They establish neither a deterministic timing cap nor a purchase
overspend. As an additional independent diagnostic, the unconditional
optimized forward runs had 42 forward quote violations. Eager had 25
cached-service upper violations and lazy had 24. These observations
were unavailable to the online controllers. [Violation locations and amounts](receipts/analysis.json)

## Correctness, resource enforcement and reproduction

All 1,680 confirmation workers completed, with zero timeouts or
worker failures. The driver and independent analyzer checked 19,200
paired directed intervals. Midpoints and denominators agreed exactly
as integers. All reported radii contained the forward radius and were
at most 0.005. The audited and optimized forward radii also agreed
exactly. The separate all-case test performed 4,800 checks over 960
queries on all 84 frozen inputs.

The full campaign ran locally on an AMD Ryzen AI 9 365 host, Windows
x64, Node 24.22.3, and Python 3.12.10. Each phase started its Node driver
suspended, enrolled it in a Windows Job Object, verified membership and
the limit, and then resumed it. Windows inherited membership for its
worker processes. The kernel confirmed a hard **6 GiB aggregate job
commit** limit. It bounds tree-wide committed virtual memory. The receipt
records peak worker resident working set separately from the limit.
Confirmation peaked at **105.59
MiB job commit** across the driver and its sequential workers. There
were zero observed memory-limit notifications or worker failures. Hard
limit notifications are best effort on this platform. The 512 MiB
Node old-space option was also active for workers.
[Windows memory semantics](https://learn.microsoft.com/en-us/windows/win32/api/winnt/ns-winnt-jobobject_extended_limit_information) ·
[Confirmation supervisor](receipts/confirm-supervisor.json)

From this directory, the Windows wrapper takes an exclusive log path,
an exclusive supervisor receipt path, and the benchmark command. Use
a fresh parent directory and run these in order. The packaged quote
path is relative to its phase directory.

```powershell
python windows_job.py run/test.log run/test-supervisor.json node test.js --all
python windows_job.py run/smoke.log run/smoke-supervisor.json node run.js smoke run/smoke
python windows_job.py run/calibrate.log run/calibrate-supervisor.json node run.js calibrate run/calibration
$q = Get-Item run/calibration/quotes.json
$q.IsReadOnly = $true
(Get-FileHash -LiteralPath $q.FullName -Algorithm SHA256).Hash.ToLowerInvariant() | Set-Content run/quotes.sha256
python windows_job.py run/confirm.log run/confirm-supervisor.json node run.js confirm run/confirmation run/calibration/quotes.json
python analyze.py run
```

`python analyze.py receipts` verifies the published gzip streams, source
pins, quote lock, caps, measurements and archived analysis inputs.
Hosted CI checks all fixtures, runs an independent Linux smoke and
reproduces the published Windows analysis. The parent PR's initial
smoke failed in the driver before starting any workers and is recorded
in provenance. Build cost and conservative empirical quotes remain
the obstacles to a cache purchase on this host. These timings concern
synthetic signed-shift contractions at the frozen dimensions.
QPU usage and paid inference were both zero. [Receipt provenance](receipts/provenance.json)
