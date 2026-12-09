# Publication handoff for draft PR #53

The author-review record covers the fixed public seven-point elliptic-curve fixture and the Fez instrument study that followed it. The separate FEZ-SPIN05 supplement covers a public spin unitary with known period five. [Draft PR #53](https://github.com/patrickdugan/hybrid-notebook/pull/53)

## Elliptic-curve results

**Suggested manuscript wording.** On a fixed seven-point synthetic elliptic-curve group, a four-site circuit that retained its work state produced more accepted outcomes than a circuit that deliberately reset it. NATIVE04 failed its registered practical threshold. Fresh NATIVE05 data again favored retention over reset and uniform sampling in the prespecified intervals. Three controls missed their registered threshold, so the replication and width-superiority gates failed. The width comparison reports resource savings and measured recovery for the specific compiled circuits on Fez.

### NATIVE04 state retention

Retained work accepted **635/4,608 (13.78%)**, compared with **441/4,608 (9.57%)** for the reset sham and an **11.00%** uniform reference. The retained-minus-reset gain was **194 outcomes**, or **+4.21 percentage points**, with simultaneous 95% interval **[1.13, 7.29]** points. The retained-minus-uniform gain was **+2.78 points [0.60, 4.96]**. The observed counts fell below both practical thresholds of 838 retained outcomes and 373 additional outcomes over reset work. The copy-zero and copy-one controls passed at 729/768 and 654/768 exact. [Pinned NATIVE04 results, raw counts and billing](https://github.com/patrickdugan/hybrid-notebook/tree/35393e0b9618022fc1e19d17e68ca2170f40cecf/research/toy_ec_notebook/native04/hardware_execution)

### NATIVE05 matched-width comparison

Two fresh, order-reversed windows yielded 12,288 shots per arm on a common nested Fez layout. The four-site retained arm recovered **1,606/12,288 (13.07%)**. Reset work recovered 1,253/12,288 (10.20%), seven-site sequential phase estimation recovered 1,366/12,288 (11.12%), and eleven-site coherent phase estimation recovered 1,248/12,288 (10.16%). The four-, seven- and eleven-site data circuits used 465–483, 623–656 and 696 native CZs, respectively. The CPU replay passed all 108 wider compilation comparisons and all 30 selected distributions. [Pinned NATIVE05 supplement and native resources](https://github.com/patrickdugan/hybrid-notebook/tree/9c0a787e344c2c3e2f9cdeceb262e8999f16986b/research/toy_ec_notebook/native05)

| Registered retained-minus-comparator contrast | Estimate (pp) | Simultaneous 95% interval (pp) |
| --- | ---: | ---: |
| Reset work | +2.87 | [0.84, 4.91] |
| Uniform reference | +2.07 | [0.63, 3.50] |
| Seven-site sequential | +1.95 | [−0.08, 3.99] |
| Eleven-site coherent | +2.91 | [0.88, 4.95] |

The seven-site interval includes zero and allows up to 0.08 points of retained recovery loss. The eleven-site interval lies above zero under the registered interval model. The control requirement failed for both width comparisons. The seven-site one control returned 807 and 819 exact outcomes in the two windows, and the four-site copy-one control returned 661 in window 2, all below 820/1,024. The seven-site comparison leaves equivalence unresolved. Gate sequences, scheduling, routing and measurement differ across the compiled implementations. The reset sham deliberately breaks coherence. Limit the claim to this fixture and the measured implementations. [Claim ledger](https://github.com/patrickdugan/hybrid-notebook/blob/9c0a787e344c2c3e2f9cdeceb262e8999f16986b/research/toy_ec_notebook/native05/CLAIMS.md) · [Registered analysis](https://github.com/patrickdugan/hybrid-notebook/blob/9c0a787e344c2c3e2f9cdeceb262e8999f16986b/research/toy_ec_notebook/native05/artifacts/analysis.json)

## FEZ-COPY01 instrument diagnostics

On the original four Fez sites, two fresh windows compared conditional copy, independent reprepare and repeat-read with the site order rotated. For prepared one, copy minus reprepare increased error by **10.48 pp [6.91, 14.06]** on site 16's second visit and **11.67 pp [8.10, 15.24]** at measurement seven. Excess copy error also appeared at the second visit to the other three sites. The intervals for reprepare minus repeat-read included zero at both focal strata. The full archive contains all 64 registered contrasts. [Pinned instrument section and receipts](https://github.com/patrickdugan/hybrid-notebook/tree/84aa4716108ab7939296232eed8d838c494c9f14/research/feedback_diagnostics/fez_copy01) · [All 64 contrasts](https://github.com/patrickdugan/hybrid-notebook/blob/84aa4716108ab7939296232eed8d838c494c9f14/research/feedback_diagnostics/fez_copy01/artifacts/contrasts.csv)

In the original rotation, a correct preceding bit was followed by an error at position seven in **22/666 (3.30%)** and **20/671 (2.98%)** fresh shots, versus **20/902 (2.22%)** and **201/894 (22.48%)** in NATIVE05. Across the fresh focal analyses, 78–82% of current errors followed a wrong preceding record. The observed pattern is consistent with error propagation through the copy chain. The historical spike did not recur, and the physical mechanism remains unresolved. The diagnostic supplies instrument evidence while the original NATIVE04 and NATIVE05 decisions stand. [Conditional-error breakdown](https://github.com/patrickdugan/hybrid-notebook/blob/84aa4716108ab7939296232eed8d838c494c9f14/research/feedback_diagnostics/fez_copy01/INSTRUMENT_DIAGNOSTICS.md#copy-one-error-by-previous-recorded-bit)

## Standalone FEZ-SPIN05 spin-clock result

The public product unitary has known period five by construction. On Fez the 17-site hybrid used 316 native CZs and recorded **32.32%** peak-bin mass, while the 20-site coherent arm used 490 CZs and recorded **34.57%**. The registered ideal and uniform references were 79.47% and 31.25%. Coherent minus uniform was **+3.32 pp [0.53, 6.11]**, hybrid minus uniform was **+1.07 pp [−1.72, 3.87]**, and hybrid minus coherent was **−2.25 pp [−6.19, 1.70]**. The width contrast remains unresolved. Elementary controls were 91.67%–96.22% exact. [Pinned spin-clock supplement and complete Fourier distributions](https://github.com/patrickdugan/hybrid-notebook/tree/3c524ff36d3d2559c94299545a932d6bb57df060/research/phase_clock/fez_spin05)

Both coherent PUBs exceeded the uniform count in the registered bins. Removing bins 10 and 13 in the retrospective check left +11 and +35 counts after subtracting the corresponding uniform expectations. Removing hybrid bin 3 left +15 and +2. Both spectra were far from ideal, with total variation distances of 0.4714 for hybrid and 0.4490 for coherent. The same-job comparisons and full-spectrum alignment are descriptive. Use this section as standalone known-period instrument evidence. The elliptic-curve results above provide the evidence for the elliptic-curve claims. [Retrospective full-spectrum audit](https://github.com/patrickdugan/hybrid-notebook/blob/793b4ea4b750aa69e4407cbba259c2552e750c95/research/phase_clock/fez_spin05/RETROSPECTIVE_SPECTRUM.md)

## Reproduction and accounting

The registered confidence intervals assume independent bounded shots. The experimental supplements preserve separate raw counts, frozen circuit identities, timing, controls and provider charges. The accounting below is the finalized campaign record.

| Study | Fez jobs | Shots | QPU charge | Offline reproduction |
| --- | --- | ---: | ---: | --- |
| NATIVE04 | `dcc0gc4o36ts73d6io6g` | 10,752 | 6 s | [Archive audit and registered replay](native04/hardware_execution/README.md#offline-replay) |
| NATIVE05 | `dcc1bacaia7s73etsd7g`, `dccb9h7tgevs73f0gpp0` | 61,440 | 24 s | [Provider-result replay and figure commands](native05/REPRODUCE.md) |
| FEZ-COPY01 | `dccbnsftgevs73f0hsj0`, `dccbobco4aoc73ffnn40` | 36,864 | 14 s | [Provider-result replay and 64 contrasts](../feedback_diagnostics/fez_copy01/README.md#archived-replay) |
| FEZ-SPIN05, standalone | `dccd77ntgevs73f0lfl0` | 12,288 | 6 s | [Provider-result replay and registered spectra](../phase_clock/fez_spin05/README.md#archived-replay) |

The last finalized provider receipt records nine seconds remaining after FEZ-SPIN05. The publication review should use the four pinned evidence bundles above and retain the negative registered results alongside the observed effects. [Final billing receipt](https://github.com/patrickdugan/hybrid-notebook/blob/90d502b0c4d0351fcf071ab88989ce0730daccdc/research/phase_clock/fez_spin05/artifacts/live/execution.json)
