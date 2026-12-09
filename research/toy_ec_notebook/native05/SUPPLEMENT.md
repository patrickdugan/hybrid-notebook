# NATIVE05 experimental supplement

## Campaign result

The registered replication gate failed because three of twelve controls missed the required 820 exact outcomes. Retained work had positive simultaneous interval lower bounds against reset work and uniform, and it used fewer native CZs than either wider implementation. The registered width-superiority gates also failed because they required every control to pass.

## Question and scope

This matched comparison measures recovery from a fixed seven-point synthetic group on IBM Fez. The registered question is whether fresh data reproduce the positive retained-work effect and what recovery changes are compatible with reducing physical circuit width at fixed precision. The earlier NATIVE04 practical gate failed. It produced 635/4,608 retained and 441/4,608 reset-work acceptances, a difference of 4.21 percentage points with a simultaneous 95% interval of [1.13, 7.29] points. Both feedback controls passed. These outcomes motivate the replication and are excluded from the NATIVE05 estimates.

## Frozen comparison

All arms use four-bit precision, the same encoding and verified-outcome rule, and the same six public synthetic cases. The retained and reset arms use one recycled control and three work sites. The reset sham breaks work coherence by design. The sequential implementation reuses four coherent controls with three work sites. The fully coherent implementation uses two four-bit control registers and three work sites. A nested connected graph holds initial work and first control positions common. Later routing, readout sites, gate counts, dynamic scheduling and noise can differ.

NATIVE05 reused all fourteen NATIVE04 source circuits, with only their names allowed to change. For each wider arm and each case, the CPU study compared three exact synthesis policies at three fixed seeds and selected lexicographically by CZ count, conservative depth, seed and policy. It checked all 108 candidate distributions and all 30 selected distributions. Maximum ideal total variation was 1.26 × 10⁻¹⁴. Live calibration chose sites `[3, 4, 16, 2, 5, 23, 1, 6, 22, 0, 7]` from 1,374 valid ordered mappings. Two extend the prior four-site star. The four-site arms used the original star, and the seven-site circuits used the first seven sites.

| Implementation | Active physical sites | Native CZ range | Conservative compact depth range |
| --- | ---: | ---: | ---: |
| Retained work | 4 | 465–483 | 1,813–1,864 |
| Reset sham | 4 | 465–483 | 1,813–1,868 |
| Sequential | 7 | 623–656 | 1,955–2,042 |
| Fully coherent | 11 | 696 | 2,386–2,390 |

Counts are per algorithm circuit across the six cases. Depth uses the registered conservative recursive count. Live target durations and provider execution timing are tracked separately. The compilation figure shows the median and full six-case range. [Native CZ resource figure](figures/native-cz-resources.pdf)

## Registered analysis

The protocol specifies two windows with 30 PUBs each and 1,024 shots per PUB. The second reverses the complete first-window order. Both windows use the same physical device mapping, conditional gates and readout identities. The analysis weights all six cases equally, pools only these fresh windows and counts six measurement and feedback controls per window. Each control requires at least 820 exact outcomes. These controls check nominal measurement or copying paths at each width. They do not isolate in-circuit noise.

For two windows, each arm contains 12,288 shots. The four registered contrasts compare retained work with reset work, a known uniform reference, the seven-site sequential implementation and the eleven-site coherent implementation. The two-sided Bonferroni–Hoeffding halfwidth is 2.03 percentage points for two measured arms and 1.44 points against the uniform reference. Replication requires both reference intervals to exclude zero in the positive direction and every control to pass. The maximum retained recovery loss compatible with a wider-arm interval is the positive part of the negated lower endpoint. The confidence calculation assumes independent bounded shots. An incomplete campaign yields descriptive results only.

## Recovery and controls

| Implementation | Window 1 accepted | Window 2 accepted | Pooled accepted | Recovery |
| --- | ---: | ---: | ---: | ---: |
| Retained work (4 sites) | 865 | 741 | 1,606 / 12,288 | 13.07% |
| Reset sham (4 sites) | 592 | 661 | 1,253 / 12,288 | 10.20% |
| Sequential (7 sites) | 684 | 682 | 1,366 / 12,288 | 11.12% |
| Fully coherent (11 sites) | 645 | 603 | 1,248 / 12,288 | 10.16% |

The known uniform reference was 11.00%. The retained-minus-reset point estimates were 4.44 and 1.30 percentage points in windows 1 and 2. The registered intervals pool both windows. [Recovery and native CZ figure](figures/recovery-and-native-cz.pdf) · [Registered contrast figure](figures/registered-contrasts.pdf)

| Retained work minus comparator | Difference (percentage points) | Simultaneous 95% interval (points) | Maximum compatible retained loss (points) |
| --- | ---: | ---: | ---: |
| Reset sham | +2.87 | [0.84, 4.91] | — |
| Uniform | +2.07 | [0.63, 3.50] | — |
| Sequential (7 sites) | +1.95 | [-0.08, 3.99] | 0.08 |
| Fully coherent (11 sites) | +2.91 | [0.88, 4.95] | 0.00 |

The seven-site interval accommodates a small retained recovery loss and a larger retained gain. The eleven-site interval lies above zero under the registered confidence calculation. Both inferred width comparisons remain subject to the failed control gate.

| Control | Window 1 exact / 1,024 | Window 2 exact / 1,024 |
| --- | ---: | ---: |
| Four-site copy zero | 957 | 960 |
| Four-site copy one | 856 | **661** |
| Seven-site zero | 905 | 832 |
| Seven-site one | **807** | **819** |
| Eleven-site zero | 939 | 910 |
| Eleven-site one | 863 | 872 |

Bold counts fall below 820. The largest control shift was in the four-site copy-one control. Window 2 also used the reversed order after a new calibration snapshot. These observations leave readout, preparation, feedforward and time-dependent noise unresolved. [Registered analysis and per-case counts](artifacts/analysis.json)

## Provider execution and accounting

| Window | Job | Allocation before submission | Finalized charge | Provider chunk duration |
| --- | --- | ---: | ---: | ---: |
| 1 | `dcc1bacaia7s73etsd7g` | 53 s | 12 s | 10.809 s |
| 2 | `dccb9h7tgevs73f0gpp0` | 41 s | 12 s | 13.631 s |

Window 1 queued during maintenance and completed at 03:04 Singapore time on 9 December 2026. Window 2 completed at 09:54 that day. Submission calibrations were timestamped 21:53 on 8 December and 09:43 on 9 December, respectively. Each job used the same frozen physical circuits and one provider execution chunk. Window 2 passed the 28-second balance gate and used the reversed full roster. The two windows produced all 61,440 shots. Both stored Runtime inputs matched the frozen envelopes, all 60 recursive fingerprints matched, and all 60 PUBs included scheduler timing. Outcomes remained sealed until both finalized bills were available.

The 25-second requested limit was applied to each of the two guarded submissions. IBM billed 24 seconds overall, leaving 29 seconds. The original one-chunk timing scenario estimated 13.304 seconds per window. Provider chunk durations, scheduled circuit execution time and finalized QPU charges are distinct quantities. [Allocation gate](artifacts/live/balance-gate.json) · [Window 1 receipts](artifacts/live/window1) · [Window 2 receipts](artifacts/live/window2)

## Interpretation limits

The experiment addresses these finite compiled circuits on one Fez device and one nested layout. Results do not isolate physical width from the differing gate sequences, timing, routing, readout locations or dynamic circuit operations. A confidence interval crossing zero leaves a range of potential recovery losses. A positive retained-versus-sham effect measures the cost of deliberately breaking coherence on this fixture. It cannot establish an advantage over an optimized classical or quantum alternative.

The [FEZ-COPY01 instrument diagnostics](../../feedback_diagnostics/fez_copy01/INSTRUMENT_DIAGNOSTICS.md) tested the original four sites afterward. The registered NATIVE05 decisions stand.
