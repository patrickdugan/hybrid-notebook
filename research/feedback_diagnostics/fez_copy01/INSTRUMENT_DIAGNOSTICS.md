# Fez measurement and conditional-copy diagnostics

FEZ-COPY01 compared three eight-measurement sequences on physical sites `[3, 4, 16, 2]` without two-qubit gates. Conditional copy reset each next site and copied the preceding recorded bit. Reprepare reset and prepared the known bit on every visit. Repeat-read prepared each site on the first visit and measured it again on the second. Four cyclic rotations balanced site and position. Two fresh windows used reverse circuit orders, with 24 PUBs at 768 shots per window. The 64 registered contrasts used 6,144 observations per arm and stratum. Their simultaneous 95% Bonferroni–Hoeffding halfwidth was 3.57 percentage points under the independent-shot assumption.

| Prepared-one stratum | Copy error | Reprepare error | Repeat-read error | Copy minus reprepare (95% interval) | Reprepare minus repeat-read (95% interval) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Physical site 16, second visit | 13.70% | 3.22% | 3.42% | +10.48 pp [6.91, 14.06] | −0.20 pp [−3.77, 3.38] |
| Measurement position 7, all sites | 14.75% | 3.08% | 3.69% | +11.67 pp [8.10, 15.24] | −0.62 pp [−4.19, 2.96] |

The focal copy-minus-reprepare estimates were +10.22 and +10.74 points at site 16 in the two windows, and +11.00 and +12.34 points at position 7. All ten intervals that excluded zero favored reprepare over conditional copy for prepared one. They included the second visit to each site and positions 4–8. All prepared-zero and reprepare-minus-repeat-read intervals included zero. [All 64 contrasts, pooled and window-specific absolute rates](artifacts/contrasts.csv)

## Copy-one error by previous recorded bit

For copy-one, a correct recorded bit is `1`. Each conditional rate is the fraction of current bits recorded as `0` among shots with the indicated preceding bit. The original rotation `[3, 4, 16, 2]` puts site 16's second visit at measurement seven in both experiments.

| Original rotation | Window | Error after correct previous bit | Error after wrong previous bit | Total error |
| --- | ---: | ---: | ---: | ---: |
| NATIVE05 | 1 | 20/902 (2.22%) | 120/122 (98.36%) | 140/1,024 (13.67%) |
| NATIVE05 | 2 | 201/894 (22.48%) | 109/130 (83.85%) | 310/1,024 (30.27%) |
| FEZ-COPY01 | 1 | 22/666 (3.30%) | 102/102 (100.00%) | 124/768 (16.15%) |
| FEZ-COPY01 | 2 | 20/671 (2.98%) | 96/97 (98.97%) | 116/768 (15.10%) |

The second NATIVE05 window had 170 more position-seven errors than the first at the same shot count. Errors after a correct preceding bit increased by 181, while errors after a wrong preceding bit fell by 11. The 22.48% historical conditional spike did not recur in either fresh window. [NATIVE05 raw counts](../../toy_ec_notebook/native05/artifacts/live)

The fresh site-specific analysis pools the second visit to site 16 across positions 5–8. The position-specific analysis pools measurement seven across all four sites.

| FEZ-COPY01 stratum, all rotations | Window | Error after correct previous bit | Error after wrong previous bit | Total error |
| --- | ---: | ---: | ---: | ---: |
| Site 16, second visit | 1 | 91/2,740 (3.32%) | 328/332 (98.80%) | 419/3,072 (13.64%) |
| Site 16, second visit | 2 | 92/2,739 (3.36%) | 331/333 (99.40%) | 423/3,072 (13.77%) |
| Measurement seven | 1 | 80/2,711 (2.95%) | 356/361 (98.61%) | 436/3,072 (14.19%) |
| Measurement seven | 2 | 93/2,684 (3.46%) | 377/388 (97.16%) | 470/3,072 (15.30%) |

Across the four fresh stratum-window pairs, 78–82% of current errors followed a wrong preceding record. This descriptive breakdown is consistent with propagation through the copy chain. The individual contributions of preparation, measurement backaction, feedforward and time-dependent noise remain unresolved. Historical shots and fresh shots were counted separately. [FEZ-COPY01 raw counts](artifacts/live) · [Per-PUB transition and error counts](artifacts/analysis.json)

The observations concern these finite instrument circuits on the four Fez sites. NATIVE04's registered practical threshold failed despite a positive retention contrast. NATIVE05's registered replication and width-superiority gates failed on control quality. The instrument diagnostics leave those decisions in place.

## Execution receipt

| Window | Fez job | Allocation before submission | Finalized QPU charge | Provider execution chunk |
| --- | --- | ---: | ---: | ---: |
| 1 | `dccbnsftgevs73f0hsj0` | 29 s | 7 s | 6.078 s |
| 2, reversed | `dccbobco4aoc73ffnn40` | 22 s | 7 s | 6.132 s |

Both windows used the 09:56 Singapore-time calibration snapshot on 9 December 2026. The requested limit was 13 seconds per job. The second window cleared the 16-second live balance gate, and outcomes remained sealed until both bills finalized. Provider-stored inputs matched all 48 frozen recursive identities. The archive preserves all 36,864 shots and all 48 scheduler traces. IBM billed 14 QPU seconds overall and reported 15 seconds remaining. [Frozen payload, calibration and provider receipts](artifacts)
