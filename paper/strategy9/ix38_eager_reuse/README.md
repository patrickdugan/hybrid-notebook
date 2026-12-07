# IX-38 follow-up · Reusing an eager adjoint across epochs

For the dense 1,024-cell fixed-operator workload, one eager adjoint
build per persistent worker beat optimized forward even after charging
the full independent calibration. The median paired all-in saving was
**1.61 seconds at 1,024 epochs**, and all six paired trials saved time
at that endpoint. The median cumulative curve stayed ahead from
**epoch 871** through the endpoint. A separate, longer validation put
the sustained crossover at **epoch 973**. Rebuilding the dense cache
every epoch lost at both tested dense dimensions.

## Fair reuse and costs

For fixed operator coefficients (f) and the pinned midpoint basis
(b), the existing kernel builds the signed-shift adjoint once. It
then contracts each new query vector (h) against that cache. The
fresh workload changes queries in every epoch and includes transitions
from reused sparse support to fresh sparse and then dense support.
The refresh controls change (f) every epoch. A stale-cache negative
control detected a midpoint mismatch in that setting.

Each trial compares two fresh persistent Node workers, one per arm.
Both reuse dimension-only basis construction and pay the same
operator and query generation rules. Forward calls the IX-38 optimized
exact kernel. Eager times full construction on the first epoch and on
every operator refresh, with no cache file loaded from another worker.
One epoch serves eight fresh queries. The process clock includes
startup, computation, result serialization and exit. Both workers
return all exact output centers and directed radii.

The independent 24-epoch calibration used different seeds and cost
**8.430 seconds wall** and **9.703 seconds aggregate CPU**, across
32 workers and their driver under the external supervisor. The forecast
was frozen before confirmation. Eager pays the entire 8.430-second wall
bill once in every standalone break-even comparison. No original
IX-38 timing quotes enter the measured strategies. The 1024-cell
fixed-operator forecast was 1,535 epochs. The confirmation and long
validation compare observed process costs with the same frozen
calibration bill.

The break-even prefix is the first epoch after which the median paired
saving stays strictly above calibration cost through the frozen horizon.
Shorter prefix costs include the observed non-solve overhead from the
complete worker, so earlier exits have estimated startup and exit
overhead. Endpoint process timings are measured directly.

## Confirmation results

Each stratum pairs two fresh seeds at three repetitions. Positive
paired savings favor eager. Individual paired medians need not equal
the difference between the two arm medians.

| Cells and workload | Operator | Epochs | Forward process wall | Eager process wall | Paired saving before calibration | All-in break-even |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 128 sparse | Fixed | 128 | 79 ms | 83 ms | −2 ms | Outside horizon |
| 128 sparse | Refresh | 128 | 100 ms | 102 ms | +3 ms | Outside horizon |
| 512 sparse | Fixed | 128 | 268 ms | 129 ms | +141 ms | Outside horizon |
| 512 sparse | Refresh | 128 | 281 ms | 241 ms | +32 ms | Outside horizon |
| 512 dense | Fixed | 128 | 425 ms | 156 ms | +306 ms | Outside horizon |
| 512 dense | Refresh | 128 | 531 ms | 545 ms | −84 ms | Outside horizon |
| 1,024 dense | Fixed | 1,024 | 11.219 s | 1.107 s | +10.038 s | 871 epochs |
| 1,024 dense | Refresh | 64 | 624 ms | 793 ms | −208 ms | Outside horizon |

On the primary fixed workload, median one-time cache construction was
14.74 ms. Median Node startup to entry into the solve was 37.69 ms
for forward and 32.08 ms for eager. Median solve CPU was 11.093 s and
1.063 s. Median peak RSS was about 252 MiB and 178 MiB, respectively.
For the matching refreshed operator, eager spent a median 608 ms
building caches over 64 epochs. The paired worker timings expose this
rebuild cost directly. The small rank reversals between pooled medians
and paired savings for some short cases are compatible with startup
and scheduling variability.

All 96 original confirmation workers completed. Their 89,088 paired
queries had identical integer midpoints and normalizing denominators.
Each eager directed interval contained the forward interval and met the
0.005 radius. The original benchmark's frozen arithmetic implementation
was reused. Windows enforced a 6 GiB hard aggregate job commit limit.
The original confirmation peak job commit was 282.86 MiB. QPU use and
paid inference were both zero.

## Longer validation with fresh seeds

The 24-epoch calibration forecast motivated the separately frozen
2,048-epoch validation before the original confirmation was scored.
It used two additional seeds at two repetitions per arm. All four
pairs saved time after paying the entire original calibration bill.
The median cumulative crossover was epoch **973** and individual
crossovers ranged from **953 to 1,057**. At the measured 2,048-epoch
endpoint, median forward process wall was **21.621 s** versus **1.648 s**
for eager. Adding calibration to the eager median gives **10.078 s**.
Median paired savings after calibration were **11.543 s**.

Eager paid a median **12.68 ms** for its one build. Median Node startup
was 27.06 ms for forward and 29.01 ms for eager. Median solve CPU was
21.524 s and 1.672 s. The longer run also passed all 65,536 paired
integer midpoint and interval checks with zero worker failures. These
crossovers apply to persistent workers with unchanged operators and the
measured hardware, software, and query mix.

## Reproduce

Run from this folder with Python 3.12 and Node 24. Create a fresh
parent output directory before using the Windows Job Object wrapper.

```powershell
$job = '../ix38_runtime_prep/windows_job.py'
python $job run/verify.log run/verify-supervisor.json node worker.js verify
python $job run/smoke.log run/smoke-supervisor.json node run.js smoke run/smoke
python $job run/calibration.log run/calibration-supervisor.json node run.js calibration run/calibration
python analyze.py freeze run run/forecast.json
$q = Get-Item run/forecast.json
$q.IsReadOnly = $true
(Get-FileHash -LiteralPath $q.FullName -Algorithm SHA256).Hash.ToLowerInvariant() | Set-Content run/forecast.sha256
python $job run/confirmation.log run/confirmation-supervisor.json node run.js confirmation run/confirmation run/forecast.json
python analyze.py report run run/analysis.json
```

For the historical longer validation, use a fresh output directory
with the archived `forecast.json` and `forecast.sha256`. The long plan
pins those exact independent calibration bytes. Then run
`python $job run/long.log run/long-supervisor.json python long.py run run`.
`python analyze.py report receipts <new-output>` and
`python long.py report receipts --output <new-output>` independently
recompute the archived analyses and interval checks. The compressed
raw streams, supervisor logs, case manifests and forecasts are in
[receipts](receipts/).
