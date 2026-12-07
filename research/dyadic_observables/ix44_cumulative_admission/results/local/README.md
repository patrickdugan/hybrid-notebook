# IX-44b · Local validation of calibration-free persistent field admission

**Repeat2 passed the predeclared fresh advancement gate.** On the
40 fresh streams it cost **1.0160× eager** overall, gave **4.4111×**
cold-miss acceleration over IX-43 hit-first, and cost **0.9976×
batch** on sparse single-epoch refresh while building **zero fields**
on that stratum. Repeat2 used zero incremental quote calibration.

The benchmark ran the frozen source at
`0177c8a4b8ecb4732bec5f3c0072473ebd928463`. Historical and fresh
runs used separate output directories and completed once in order.
The confirmation policies, workload roster, seeds, time boundary
and thresholds were kept as supplied.

| Repeat2 gate | Threshold | Historical replay | Fresh confirmation |
| --- | ---: | ---: | ---: |
| Aggregate worker wall vs eager | ≤1.05× | 1.0161× | 1.0160× |
| Cold-miss speedup vs hit-first | ≥1.15× | 4.3489× | 4.4111× |
| Sparse single-epoch refresh median vs batch | ≤1.05× | 0.9967× | 0.9976× |
| Sparse single-epoch refresh builds | 0 | 0 | 0 |
| Directed intervals verified | All | 108,288 / 108,288 | 108,288 / 108,288 |
| Returned exact integer centers verified | All | 81,615 / 81,615 | 81,379 / 81,379 |

Each mode ran 240 timed and 40 reference workers, 18 quote workers
with 72 quote checks, and all eight inherited and admission
controls. The reference shares parent arithmetic kernels.
Both quote policies were frozen and rehashed after confirmation.
The number of exact centers varies with the routes actually taken
by the quote-dependent arms. [Historical summary](historical/confirm/summary.json) ·
[Fresh summary](fresh/confirm/summary.json) · [Raw replay verification](verification.json)

## Costs and negative cases

Times are sums of process wall over the full roster, in seconds.
The driver includes startup, watchdog overhead, invalidation, field
construction, contraction, output, and teardown. The all-in column
charges the full independently measured quote bill to each of the
two quote-dependent arms. All other arms incur zero new calibration.

| Arm | Historical worker | Historical all-in | Fresh worker | Fresh all-in |
| --- | ---: | ---: | ---: | ---: |
| Batch | 2.7399 | 2.7399 | 2.7099 | 2.7099 |
| Eager | 0.8672 | 0.8672 | 0.8736 | 0.8736 |
| Hit-first | 1.7504 | 1.7504 | 1.7663 | 1.7663 |
| Repeat2 | 0.8812 | 0.8812 | 0.8876 | 0.8876 |
| Rent | 0.9027 | 1.0247 | 0.9073 | 1.0274 |
| Rent-only | 0.9069 | 1.0289 | 0.8978 | 1.0179 |

The historical and fresh quote bills were **122.022 ms** and
**120.120 ms**. The original rent policy passed the cold-miss
and worker-only gates in both runs. It failed the all-in gate
at **1.1816×** and **1.1761×** eager. Repeat2 made 396 builds in
fresh confirmation, including 132 triggered by its second
observed epoch. It served 4,412 cache hits and 440 fallback
epochs, with 362 cache invalidations.

The next table retains the fresh stratum-level costs. Ratios use
per-arm medians across the four seeds. The overall gate uses aggregate
worker wall. In particular, Repeat2 was slower than eager on the
full sparse bursts, mixed sparse-first, and few sparse variable cases.

| Fresh stratum | Repeat2 / eager | Repeat2 / batch | Repeat2 builds |
| --- | ---: | ---: | ---: |
| Few sparse fixed | 0.9921 | 0.7077 | 4 |
| Full sparse fixed | 1.0270 | 0.2208 | 4 |
| Full dense refresh | 0.9956 | 0.9981 | 256 |
| Full sparse refresh | 0.8958 | 0.9976 | 0 |
| Full sparse bursts | 1.1702 | 0.3527 | 35 |
| Mixed sparse-first | 1.1556 | 0.4547 | 48 |
| Cluster rectangle fixed | 0.9817 | 0.4697 | 4 |
| Few sparse variable | 1.0913 | 0.7593 | 37 |
| Long full sparse | 1.0325 | 0.0795 | 4 |
| Long full alternating | 1.0071 | 0.3317 | 4 |

Historical replay is a cross-machine check. The earlier hosted
historical roster gave descriptive Repeat2 ratios of 1.0195× eager
and 4.3213× cold-miss speedup. The local run reproduced the direction
and similar magnitudes. These observations apply to the finite roster.
[Earlier hosted check](https://github.com/patrickdugan/hybrid-notebook/actions/runs/47786591097)

## Environment and measured expenditure

Ubuntu 24.04.5 under WSL2 ran on the local AMD Ryzen AI 9 365.
The launcher pinned CPU 0 and applied a **6 GiB address-space cap**
before the driver or descendants started. The driver also set its
own affinity and `RLIMIT_AS`. The source and raw outputs lived on the
Linux filesystem. The toolchain was g++ 13.3.0, Python 3.12.3 and
Boost 1.83. The existing Ubuntu distribution failed to launch.
A checksum-verified Ubuntu Base image provided an isolated WSL2
environment for the benchmark. [Startup recovery](startup-recovery.json) ·
[Environment](launcher-environment.txt) · [CPU details](fresh/lscpu.txt)

| Phase | Wall | User CPU | System CPU | Maximum RSS |
| --- | ---: | ---: | ---: | ---: |
| Self-check | 0.05 s | 0.02 s | 0.01 s | 20,248 KiB |
| Historical | 57.61 s | 55.69 s | 1.58 s | 611,220 KiB |
| Fresh | 57.15 s | 55.51 s | 1.42 s | 611,344 KiB |

The phase totals were **114.81 s wall** and **114.23 CPU-s**,
including compilation and verification inside the driver. Peak native
worker RSS was 6,516 KiB, separate from the full-phase peak. Timings
exclude environment provisioning and archive verification. There
were no failed benchmark commands. Both builds emitted inherited
warnings about the renamed parent entry points, retained in the
stderr logs. The run used **zero QPU seconds** and no GPU work.
[Historical GNU time](historical.time) · [Fresh GNU time](fresh.time)

## Reproduction and raw receipts

Use a clean checkout of the pinned benchmark source. Run the
three commands in [the handoff](../../AGENT_HANDOFF.md) on Linux.
For the same outer enforcement and archival procedure, the
[launcher](execute-local.sh) takes the pinned checkout path and
a new archive directory as arguments. Run the separate
receipt audit from the results commit:

```sh
p=research/dyadic_observables/ix44_cumulative_admission
python "$p/verify_local.py" "$p/results/local"
```

The two compressed archives preserve every plan, worker stream,
paired receipt, policy, source hash, and per-worker timing. Their
hashes are in [raw-archives.sha256](raw-archives.sha256).
[Historical raw archive](historical-raw.tar.gz) ·
[Fresh raw archive](fresh-raw.tar.gz)

**Next experiment.** Keep Repeat2 fixed and preregister held-out
short-burst and sparse-first streams stratified by operator lifetime
and first dense epoch. Measure first- and second-epoch build and
fallback costs on a second CPU host. That directly tests where the
observed stratum-level regressions arise, while preserving the fresh
advancement result from this run.
