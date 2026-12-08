# NATIVE05 experimental supplement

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

Counts are per algorithm circuit across the six cases. Depth uses the registered conservative recursive count. Live target durations and provider execution timing are tracked separately.

## Registered analysis

The protocol specifies two windows with 30 PUBs each and 1,024 shots per PUB. The second reverses the complete first-window order. Both windows use the same physical device mapping, conditional gates and readout identities. The analysis weights all six cases equally, pools only these fresh windows and counts six measurement and feedback controls per window. Each control requires at least 820 exact outcomes. These controls check nominal measurement or copying paths at each width. They do not isolate in-circuit noise.

For two windows, each arm contains 12,288 shots. The four registered contrasts compare retained work with reset work, a known uniform reference, the seven-site sequential implementation and the eleven-site coherent implementation. The two-sided Bonferroni–Hoeffding halfwidth is 2.03 percentage points for two measured arms and 1.44 points against the uniform reference. Replication requires both reference intervals to exclude zero in the positive direction and every control to pass. The maximum retained recovery loss compatible with a wider-arm interval is the positive part of the negated lower endpoint. The confidence calculation assumes independent bounded shots. An incomplete campaign yields descriptive results only.

## Interpretation limits

The experiment addresses these finite compiled circuits on one Fez device and one nested layout. Results do not isolate physical width from the differing gate sequences, timing, routing, readout locations or dynamic circuit operations. A confidence interval crossing zero leaves a range of potential recovery losses. A positive retained-versus-sham effect measures the cost of deliberately breaking coherence on this fixture. It cannot establish an advantage over an optimized classical or quantum alternative.
