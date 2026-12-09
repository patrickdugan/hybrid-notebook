# Fez measurement and conditional-copy diagnostics

FEZ-COPY01 compared three eight-measurement sequences on physical sites `[3, 4, 16, 2]` without two-qubit gates. Conditional copy reset each next site and copied the preceding recorded bit. Reprepare reset and prepared the known bit on every visit. Repeat-read prepared each site on the first visit and measured it again on the second. Four cyclic rotations balanced site and position. Two fresh windows used reverse circuit orders, with 24 PUBs at 768 shots per window. The 64 registered contrasts used 6,144 observations per arm and stratum. Their simultaneous 95% Bonferroni–Hoeffding halfwidth was 3.57 percentage points under the independent-shot assumption.

| Prepared-one stratum | Copy error | Reprepare error | Repeat-read error | Copy minus reprepare (95% interval) | Reprepare minus repeat-read (95% interval) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Physical site 16, second visit | 13.70% | 3.22% | 3.42% | +10.48 pp [6.91, 14.06] | −0.20 pp [−3.77, 3.38] |
| Measurement position 7, all sites | 14.75% | 3.08% | 3.69% | +11.67 pp [8.10, 15.24] | −0.62 pp [−4.19, 2.96] |

The focal copy-minus-reprepare estimates were +10.22 and +10.74 points at site 16 in the two windows, and +11.00 and +12.34 points at position 7. All ten intervals that excluded zero favored reprepare over conditional copy for prepared one. They included the second visit to each site and positions 4–8. All prepared-zero and reprepare-minus-repeat-read intervals included zero. [All 64 contrasts, pooled and window-specific absolute rates](artifacts/contrasts.csv)

The fresh diagnostic resolved excess copy-one error at the historical focal site and position, with a broader pattern across sites and later positions. In the original rotation specifically, new position-7 errors among shots with a correct previous recorded bit were 22/666 (3.30%) and 20/671 (2.98%). The corresponding previous NATIVE05 values were 20/902 (2.22%) and 201/894 (22.48%). Thus the large historical conditional spike did not recur in these windows. The fresh pooled per-bit error rates are a separate observable and include shots that entered a copy step with the wrong recorded bit. The pattern is consistent with propagation of recorded errors in the copy chain. Preparation, measurement backaction, feedforward and time-dependent noise remain unresolved. Historical shots were excluded from every fresh estimate. [Per-PUB transition and error counts](artifacts/analysis.json)

The observations concern these finite instrument circuits on the four Fez sites. NATIVE04's registered practical threshold failed despite a positive retention contrast. NATIVE05's registered replication and width-superiority gates failed on control quality. The instrument diagnostics leave those decisions in place.

## Execution receipt

| Window | Fez job | Allocation before submission | Finalized QPU charge | Provider execution chunk |
| --- | --- | ---: | ---: | ---: |
| 1 | `dccbnsftgevs73f0hsj0` | 29 s | 7 s | 6.078 s |
| 2, reversed | `dccbobco4aoc73ffnn40` | 22 s | 7 s | 6.132 s |

Both windows used the 09:56 Singapore-time calibration snapshot on 9 December 2026. The requested limit was 13 seconds per job. The second window cleared the 16-second live balance gate, and outcomes remained sealed until both bills finalized. Provider-stored inputs matched all 48 frozen recursive identities. The archive preserves all 36,864 shots and all 48 scheduler traces. IBM billed 14 QPU seconds overall and reported 15 seconds remaining. [Frozen payload, calibration and provider receipts](artifacts)
