# Fez D3 · Neither intervention recovered four-spin X

28 December 2026 UTC · [Pre-execution freeze](https://github.com/patrickdugan/hybrid-notebook/tree/78266409dfc9137603a6a8767ad14601f4a5d6f3/research/hn_tag_qsim_01/d3) · [Protocol](PROTOCOL.md) · [All predictions and measurements](comparison.csv) · [Joint bounds and decisions](analysis.json)

**The original failure reproduced on qubits 0–3.** Phase compensation brought mean X closer to the target and beat the opposite sign. Its advantage over the unmodified circuit remained unresolved. Echo still failed the absolute error test. On control qubits 6–9 the unmodified circuit already passed, and compensation made the estimate less accurate.

![Direct four-spin mean X with joint intervals on both paths, alongside the noiseless and phase-only predictions](comparison.png)

## What the hardware measured

The [pilot](../hardware/README.md) measured 0.03369, the [repeat](../replication/README.md) 0.03711 and [D1](../diagnostic/README.md) 0.10205 on the original path. D3 used a fresh baseline and the same exact target **0.264465**, with absolute tolerance **0.12**. Each direct result uses 12,288 shots. The noiseless column simulates the circuit as written. The D2 column adds the frozen per-CZ phase inferred from [Ramsey sweeps](../d2/README.md) on supported edges. Neither prediction uses D3 data.

| Path | Circuit | Noiseless | D2 model | Fez direct | Absolute error bounds | Decision |
|---|---|---:|---:|---:|---:|---|
| A | Original | 0.26447 | 0.17768 | 0.08911 | 0.14173–0.20898 | Fail |
| A | Phase −θ | 0.33735 | 0.26447 | 0.13542 | 0.09542–0.16267 | Unresolved |
| A | Phase +θ | 0.17768 | 0.08291 | 0.02364 | 0.20720–0.27445 | Fail |
| A | Echo | 0.26447 | 0.19955 | 0.11043 | 0.12041–0.18766 | Fail |
| A | Pulse control | 0.26447 | 0.17768 | 0.08301 | 0.14783–0.21508 | Fail |
| B | Original | 0.26447 | 0.18029 | 0.26591 | 0–0.03507 | Pass |
| B | Phase −θ | 0.33636 | 0.26447 | 0.33590 | 0.03781–0.10506 | Pass |
| B | Phase +θ | 0.18029 | 0.09044 | 0.18953 | 0.04130–0.10856 | Pass |
| B | Echo | 0.26447 | 0.20706 | 0.26412 | 0–0.03397 | Pass |
| B | Pulse control | 0.26447 | 0.18029 | 0.25126 | 0–0.04683 | Pass |

## Did the treatments beat their controls?

Positive gain means lower absolute error. Recovery required a fresh failure, a treatment pass and both gain intervals strictly above zero. Simultaneous 95% Hoeffding bounds cover the ten means and the sums and differences used for all eight comparisons, assuming independent shots. Mean and gain radii are 0.033626 and 0.047554. Drift or correlated shots can compromise coverage.

| Path | Treatment | Gain vs original [bounds] | Gain vs matched control [bounds] | Recovery |
|---|---|---:|---:|---|
| A | Phase −θ | +0.04631 [−0.00125, +0.09386] | +0.11178 [+0.06422, +0.15933] | No |
| A | Echo | +0.02132 [−0.02623, +0.06888] | +0.02743 [−0.02013, +0.07498] | No |
| B | Phase −θ | −0.06999 [−0.11754, −0.02243] | +0.00350 [−0.04406, +0.05105] | No baseline failure |
| B | Echo | +0.00110 [−0.04645, +0.04865] | +0.01286 [−0.03470, +0.06041] | No baseline failure |

The phase control used the opposite sign at identical virtual rotation slots. The echo control used the same X pulse count and duration with the pulses moved after the gate. Echo on A narrowly failed, with its lower error bound 0.00041 above tolerance. Neither echo contrast resolved a gain.

**The phase model transferred poorly in absolute terms.** It predicted perfect compensation on both paths. On A the observed phase shift from baseline was +0.04631 versus +0.08679 predicted. Echo shifted A by +0.02132 versus +0.02187 predicted, but the uncertainty includes zero. On B the compensated value 0.33590 was close to the noiseless modified circuit's 0.33636. Adding the correction can itself shift X even without a hardware phase error. D2 sampled even depths with excited neighbors. Its effective phase need not apply to a spin chain with intervening rotations and changing neighbor states.

## Where the A deficit appeared

In all-zero controls physical qubit 1 returned one **27.77%** of the time, versus **0.62%** for qubit 7. For the all-one input the corresponding zero rates were 3.24% and 2.31%. These include preparation and measurement. The [preflight calibration](calibration.json) listed only 2.17% for qubit 1 returning one given zero. The same-job controls provide a different view of the error.

| A measurement | Site 0 | Site 1 | Site 2 | Site 3 | Mean |
|---|---:|---:|---:|---:|---:|
| Exact target | 0.23209 | 0.29684 | 0.29684 | 0.23209 | 0.26447 |
| Original, direct | 0.26742 | 0.00309 | 0.03125 | 0.05469 | 0.08911 |
| Original, half-difference | 0.25423 | 0.26855 | 0.04867 | 0.03939 | 0.15271 |
| Phase −θ, direct | 0.18034 | −0.05225 | 0.21468 | 0.19889 | 0.13542 |
| Phase −θ, half-difference | 0.17627 | 0.21216 | 0.23226 | 0.18262 | 0.20083 |

Taking half the difference between direct and terminally inverted readings suppresses a shared additive offset. Site 1 moved close to target on the original circuit while sites 2 and 3 remained low. Phase compensation raised sites 2 and 3 while lowering sites 0 and 1. The mean conceals these opposing shifts. Flip errors and attenuation remain possible. These secondary estimates have no role in recovery decisions. The [CSV](comparison.csv) provides every site's readings and all four direct block means.

## Resources and replay

One Open Plan SamplerV2 job on ibm_fez completed 96 circuits × 3,072 shots = **294,912 shots**. There was no paid fallback, resubmission, automated twirling, dynamical decoupling, postselection or fitted correction. Each science circuit had 12 CZ gates. [Live duration estimates](preflight.json) for direct readout were 2.636 µs for original and both phase signs, 2.828 µs for echo and pulse control on A and 2.732 µs for those on B. The repetition delay was 250 µs.

| Quick estimate | Live estimate | Circuit execution | Charged time | Cap | Elapsed |
|---:|---:|---:|---:|---:|---:|
| 105.22 s | 76.48 s | 76.50 s | 79 s (1.313240 RU) | 135 s | 101.41 s |

From the study directory with [pinned dependencies](../requirements.txt), run

```sh
python d3/design.py
python d3/test_d3.py
python d3/replay.py
python d3/plot.py
```

The offline replay rebuilds the [frozen circuits](plan.json), checks duration matching, decodes [classified shot buffers](measurements.json), compares [SDK histograms](counts.json) and reproduces the decisions and CSV. The [receipt](receipt.json) records timing and private-record hashes. Offline checks establish internal consistency. Independent authentication of the job requires account access.
