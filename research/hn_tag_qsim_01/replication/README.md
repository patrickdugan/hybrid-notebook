# Fez replication · the four-spin failure followed the layout

27 December 2026 · [Pre-execution freeze](https://github.com/patrickdugan/hybrid-notebook/tree/4471fdfaf158c7e37ecd1095a71a4be030ab60d7/research/hn_tag_qsim_01/replication) · [Original run](../hardware/README.md) · [All 12 comparisons](comparison.csv) · [Site measurements](sites.csv) · [Controls](controls.csv)

**The original path failed again. The alternate passed all 12 checks.** The four-site, two-kick mean X was 0.03369 originally, 0.03711 on the repeated path and 0.28003 on the alternate. The exact target is 0.26447. The absolute bias intervals were [0.14971, 0.30500] for the repeat and [0, 0.09321] for the alternate, on opposite sides of the frozen 0.12 limit.

We repeated the same eight circuits on paths A (physical 0–3 or 0–5) and B (6–9 or 6–11) in one job. Logical site 1 moved from physical 1 to 7. Pairs alternated AB and BA in submission order. The active instructions and classical readout matched the frozen QASM after relabeling, with identical CZ counts and depths. The history informed the design. Only new data enter the three primary contrasts.

## Prespecified layout contrasts

| Observable | Exact | A | B | B minus A | Simultaneous 95% interval |
|---|---:|---:|---:|---:|---:|
| Site 1 Z, one kick, both sizes pooled | 0.28000 | −0.42676 | 0.35986 | +0.78662 | [0.71825, 0.85500] |
| Mean X, four sites, two kicks | 0.26447 | 0.03711 | 0.28003 | +0.24292 | [0.14622, 0.33962] |
| Site 1 X, four sites, two kicks | 0.29684 | −0.20898 | 0.25293 | +0.46191 | [0.36522, 0.55861] |

All three differences are positive and B is closer to the ideal on each. The [registered intervals](PROTOCOL.md) assume independent shots and use the whole shot as the observation. They allow dependence among outcomes within each shot. Drift and serial correlation can weaken coverage. The comparison concerns these paths in this job. Physical sites, couplers and surrounding activity changed together.

| Original bias screen | Inside | Unresolved | Outside | Mean absolute gap |
|---|---:|---:|---:|---:|
| Historical A | 0 | 11 | 1 | 0.12773 |
| Matched A | 0 | 10 | 2 | 0.13762 |
| Matched B | 12 | 0 | 0 | 0.01322 |

The second A failure was four-site mean Z after one kick, 0.07617 versus 0.28. These are separate per-arm families. Passing mean-observable checks does not certify the full state or every individual site. B overshot pooled site 1 Z by 0.07986.

## Why qubit 1 matters

In the all-zero control physical 1 returned one **926 times out of 2,048 (45.21%)**. Physical 7 did so 10 times (0.49%). On the all-one control they returned zero 3.17% and 1.90% of the time. The calibration snapshot listed only 2.17% for reporting one after preparing zero on physical 1. The large asymmetry is consistent with downward shifts in both Z and X because both settings end in computational readout. These controls also include preparation, reset and simultaneous measurement on twelve sites. They cannot identify a hardware fault or separate those effects.

For four-site two-kick X, site 1 accounts arithmetically for 57.3% of the historical signed shortfall and 55.6% of the repeated shortfall. Divide its residual by the sum of site residuals. This is a decomposition of the observed mean, without a causal interpretation.

| Logical site | Exact X | Historical | A | B |
|---:|---:|---:|---:|---:|
| 0 | 0.23209 | 0.25098 | 0.28027 | 0.25781 |
| 1 | 0.29684 | −0.23242 | −0.20898 | 0.25293 |
| 2 | 0.29684 | 0.02441 | 0.00293 | 0.33789 |
| 3 | 0.23209 | 0.09180 | 0.07422 | 0.27148 |

**A simple explanation falls short.** As an exploratory check, model a fixed independent bit assignment channel at each site. For ideal mean m and observed control errors a = P(1 given 0), b = P(0 given 1), its predicted mean is (1−a−b)m + b−a. It predicts −0.27590 on physical 1 for one-kick Z versus −0.42676 observed. Applying it to all four ideal X means predicts 0.12319 on A versus 0.03711 observed, and 0.26791 on B versus 0.28003 observed. The controls capture part of the shift and leave a substantial residual on A. No shots or sites were removed and no correction entered the decisions.

## Execution and verification

The [plan](plan.json) and [analysis](design.py) were committed and pushed before submission. One real Open Plan SamplerV2 job on ibm_fez ran 18 PUBs × 2,048 shots. The [live target estimate](preflight.json) was 11.30123 s, the quick estimate 14.9024 s, and the service cap 15 s. IBM reported **12 charged seconds and 0.194842 resource units**. The [receipt](receipt.json) shows 9.554284032 s of circuit execution and 196.9 s elapsed from creation to completion. The job used no paid fallback, extra runs, postselection, twirling or mitigation.

From the parent study directory, with the original dependencies installed, run `python replication/replay.py`. It rebuilds the frozen design, unpacks all [measurement buffers](measurements.json), checks [SDK counts](counts.json), and reproduces [the analysis](analysis.json) and three CSV files. The [calibration fields](calibration.json) are in physical order 0–11. The receipt omits account and job identifiers. Replay checks internal consistency without access to the private service record.
