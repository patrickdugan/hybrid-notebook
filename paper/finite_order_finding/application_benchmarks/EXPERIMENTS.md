# Hybrid Notebook application benchmarks: Shor-style order finding

**CPU preflight completed; device work remains a proposal.** This supplements manuscript v0.3 in [PR #38](https://github.com/patrickdugan/hybrid-notebook/pull/38), pinned at 604e84a083bce28a64015fa36a2400f95920beaf, without modifying its evidence tables, past gates or claims. No QPU jobs submitted. Last recorded balance in TG08 is 66 seconds with an existing 64-second reserve; do not infer live balance, a fresh timing bound or authorization.

## 1. Close the synthetic service loop

The [TG22 modular independence screen](https://github.com/patrickdugan/hybrid-notebook/tree/ce8e63ea874c6dcbb96a21fd589d9aef9254229e/paper/strategy9/tensor_geometry_interface/tg22) eliminates 10,618 of 10,642 original-stream builds while preserving all fresh dependent-query span hits; 3/3 gates pass. 1,339,800 exact scalar comparisons, 1,636,352 schoolbook coefficient checks and 435 deterministic case-arm records matched across ordinary and UBSan replays. Original screen8/guard=1.021177, fresh target screen8/cost16=1.000823.

The [TG23 orbit prefilter](https://github.com/patrickdugan/hybrid-notebook/tree/780b37024f438003e95af0fb74898973d86e659d/paper/strategy9/tensor_geometry_interface/tg23) preserves all 426 nonproportional original orbit hits and reduces original canonicalizations from 16,840 to 500; all five registered gates pass. 1,653,840 scalar comparisons, 1,800,192 independent convolution coefficient checks and 570 case-arm records match the replay builds. Combined dispatch loses 144 valid rank-span hits in a deliberately mixed orbit/rank workload (176 convolutions versus screen8's 48); this negative result is material. Keep mechanisms available independently; do not claim universal adaptive performance. Aggregate time differences against the guard are small, single-host and descriptive.

Stop adding synthetic selector variants for now. Test actual finite application queries and actual device constraints.

## 2. Executed CPU application preflight

[Prospective protocol](https://github.com/patrickdugan/hybrid-notebook/blob/4214f23eec18edffa59107cba1fdd6ecb4ccaa4c/paper/finite_order_finding/application_benchmarks/PROTOCOL.md), [source](https://github.com/patrickdugan/hybrid-notebook/blob/214310bb56a194e5963cd6a113931217371dfd68/paper/finite_order_finding/application_benchmarks/audit.mjs), and [receipt](https://github.com/patrickdugan/hybrid-notebook/blob/041cc72fd6578b267cbe7ea3a261a5f905bb7450/paper/finite_order_finding/application_benchmarks/receipt.json). All seven evidence inputs verified at the pinned manuscript source snapshot; the source and protocol were published before compute. The exact JS core ran twice and reproduced byte-identical JSON; an additional replay extracted and executed the remotely read-back source and matched the committed receipt byte for byte. Standalone Node CLI wrapper and hosted CI are not executed in this turn. Run from a clone at this branch with `node paper/finite_order_finding/application_benchmarks/audit.mjs > /tmp/app-audit.json`; compare with receipt.json (allow negligible floating math differences across engines, but every rational decoder/count identity is exact). No wall-time claim for this audit.

### A. Exact classical histogram interface

All twenty SHOR01/TG04 count PUBs and six aggregated algorithm histograms are replayed. Let x be the integer histogram on 16 four-bit outcomes; a registered linear output is Hx. Select independent rows of H by exact rational elimination and certify the complete decoder entrywise. In a linear field-coordinate model rank(H) is sufficient and necessary for arbitrary input x. Known total imposes an affine constraint, which may reduce the number of free counters by one for profiles containing total; no global optimal binary coding claim.

| Profile | Requested outputs | Rank |
|---|---:|---:|
| Acceptance only | 1 | 1 |
| Acceptance and total | 2 | 2 |
| Total, acceptance, four bit marginals, four high-two-bit prefix counts | 10 | 7 |
| Nine reflection-pair counts, acceptance and total | 11 | 9 |
| All bins plus linear summary | 26 | 16 |

The rank-seven basis consists of total, acceptance, bit0 through bit3, and the high-two-bit prefix 00 count. 800 exact row-coordinate checks and 1,300 exact output-count reconstructions pass. Independent prime-7/base-2 Q16 double-sum Fourier reference matches the archived ideal distribution within 2.78e-16, ideal accepted mass 0.5767677536661787. The folded acceptance identity uses bins 5,6,10,11 as two complete reflection pairs, so it is exact even for asymmetric measured histograms. Pair-sum counts are not a sufficient interface for all bin queries or full TV. With symmetric ideal probability q for both members of a pair and observed pair mass m, the possible contribution to full TV ranges from |m-2q|/2 to (q+|m-q|)/2. Independent pairs give sharp sum bounds. Do not substitute folded TV for full TV.

| Arm | Raw acceptance / 2048 | Full TV | Folded TV (lower bound) | Maximum TV consistent with pair sums |
|---|---:|---:|---:|---:|
| Generic exact | 398 | 0.621201 | 0.621201 | 0.710958 |
| Structured exact | 691 | 0.411939 | 0.406358 | 0.495117 |
| Coherent4 | 672 | 0.462721 | 0.452677 | 0.551290 |
| Block3 | 560 | 0.477369 | 0.469346 | 0.553731 |
| Block2 | 580 | 0.412705 | 0.412705 | 0.489766 |
| Recycle1 | 465 | 0.521592 | 0.521592 | 0.584981 |

The structured arm has reflection-asymmetry TV 0.12890625. Preserve raw full counts for the paper. The nine-counter interface can be used for the exact acceptance decision and reflection-invariant diagnostics; a one-counter acceptance accumulator (plus shot total when unknown) is the strongest simple comparator for acceptance alone. This compression changes classical output size, not QPU shot count, coherent state, or native quantum execution.

### B. Conditional sample-size calculation for the old recycling gate

Recompute the original registered seven-comparison Hoeffding thresholds, conditional on independent bounded shots. At archived point rates p(coherent)=672/2048=0.328125 and p(block2)=580/2048=0.283203125, the desired margin -0.075 leaves 0.030078125 slack in the expected difference. The expected point-rate lower bounds clear both recovery and noninferiority requirements at n=6229 equal shots per arm (strict lower recovery >0.25). This is a threshold on expected point-rate intervals, not a power guarantee. Sum the independent binomial joint distribution with the original seven-contrast widths; assume width and deterministic feedback gates already pass:

| n per arm | Conditional probability of clearing the two recovery gates at archived point rates | Hypothetical block2 p=0.33 (same reference) |
|---:|---:|---:|
| 2048 | 0.05553 | 0.95291 |
| 4096 | 0.24494 | 0.99994 |
| 8192 | 0.70358 | approximately 1 |
| 16384 | 0.98819 | approximately 1 |

These are illustrative independent-shot planning calculations, conditional on exact point rates and the old multiplicity family, with no accounting for uncertainty in those rates or drift. Any new treatment arms or extra primary comparisons require new family and power calculations. More shots can resolve sampling precision but do not repair a genuine recovery deficit. Keep the original advancement failure unchanged.

### C. Endpoint-model discrimination

The TG08 raw witness count audit reproduces all 16 signed means (4,096 shots) and the archived pooled descriptive transfer: modulus 0.77386176, angle -57.85578 degrees at T=4.096 microseconds. Three manuscript laws coincide at 0 and T and predict normalized envelope factors at 2T=8.192 microseconds of 0.598862 (exponential), 0.358636 (Gaussian), 0.197724 (symmetric two-frequency ensemble). At 2T the smallest pairwise maximum component difference across the four archived late-vector cells is 0.146616. With the illustrative family of 96 simultaneous signed means, alpha=.05 and fixed known model means, Hoeffding halfwidth sqrt(2 log(2*96/.05)/n) less than half this gap requires n=3072 per cell, or 294,912 equal-allocation shots. This deliberately conservative separation design ignores nuisance-fit uncertainty, drift and model misspecification; it is not a forecast of Fez, a required live job size, or a hardware cost estimate. Prefer a staged, preregistered smaller contrast with fresh training/confirmation windows if resources permit.

## 3. Proposed experiments, in priority order

### SHOR-APP-01: application-level classical service benchmark (CPU first)

Use the exact published count traces, public finite ideal order-finding fixtures and explicitly hypothetical calibrated response models. Freeze a realistic query roster: acceptance only; acceptance with per-bit and prefix diagnostics; full distribution TV; and repeated post-processing requests over unchanged operator/model epochs. Use variable finite counting resolutions, e.g. Q16/Q32/Q64, with actual toy modular-exponent equality classes generated from the declared toy circuit rather than supplying its order as a synthesis shortcut. Include deliberate asymmetric model/data controls. For model-generated probabilities, compare exact finite contraction with vectorized direct/FFT evaluation at equal accuracy; for measured histograms compare optimized sparse integer sums and batched mask matrix multiplication, not a repeated DFT of an already available histogram. Compare raw full-count transfer, predeclared minimal query counters, exact rank decoder, and optional notebook screen/codec. Record cold setup, warm query service, validation/invalidation, certificate cost, retained and peak scratch bytes, data movement, complete pipeline wall/CPU and exact output equality or registered numerical bounds. No claims of QPU shot savings. Proposed performance gate: at least 15% improvement in a held-out repeated multi-observable workload over the strongest matched baseline and <=5% cold aggregate overhead, with no loss of requested information; record negative results. This is the direct bridge from TG22/23 to the application.

### SHOR-APP-02: exposure/context and duration sweep (CPU design, then gated device work)

Preserve the TG08 verified two-quadrature measurement and fixed command set. Include late preparation as zero-exposure reference, matched achievable T=1024 ticks, 1.5T and 2T positive exposures in idle-only, static measurement/reset, and dynamic feedforward contexts, and both X/Y with balanced commands. Require the actual provider schedule to confirm the gap and ordering, not just nominal barriers. Do not demand a positive exposure shorter than the real operation sequence permits. Counterbalance physical layout/order, record both quadratures and prefix quality, and reserve an independently acquired window or duration for prediction. Fit candidate models on new training data and test preregistered held-out contrasts against a simple empirical predictor, including phase aliases. Conditional historic planning values above identify 2T as more discriminating than T/2 for the three example laws; they do not select a physical mechanism. Start with a small separately registered contrast; the full 96-cell plan is expensive. Live conservative charge bound and reserve authorization mandatory.

### SHOR-APP-03: retained-work witness and phase-intervention preflight

The manuscript's spectator is unentangled. Prepare a small known coherent/entangled work-register test state on the same candidate retained work wires, exercise the actual scheduled measurement/reset/conditional sequence, and independently measure two logical off-diagonal quadratures (e.g. a controlled two-state coherence witness) plus population/leakage. Compare an exposure-matched idle reference, uncorrected sequence, independently calibrated inverse-phase intervention and sign-reversed/sham control, holding timing and mapping fixed where possible. Verify intended ideal output on CPU and confirm native schedule. All outcomes remain in the denominator; no postselection by correct prefixes. Freeze a signed coherence contrast and leakage/control quality gate before data. Require a fresh held-out improvement relative to uncorrected and sham before attempting application transfer. This tests the retained work state's response under this particular sequence; finite witnesses do not identify a complete channel. Do not directly apply the archived spectator's -58-degree point estimate to an entangled work state.

### SHOR-APP-04: actual five-site recycling rescue (application-level gate)

Reuse the registered public prime-7/base-2 Q16 fixture, four-bit raw acceptance bins, coherent seven-site reference and block2 five-site candidate. Matched arms: original block2, witness-calibrated correction (only if APP03 passes), sham, coherent reference; consider a matched duration-only schedule control separately. Align shared physical wires and counterbalance routes/arm order and independent windows. Re-register multiplicity, primary treatment contrasts, sample-size/power under conservative alternatives, accepted bins, all-shots denominator, raw TV secondary, minimum feedback quality and native schedule/charge bounds. Preserve the substantive old criteria (both lower recovery bounds above 0.25, candidate-reference lower difference >= -0.075, >=15% active-site reduction, >=90% deterministic feedback controls), with simultaneous bounds appropriate to the new family. Add a predeclared correction-over-sham/uncorrected requirement if claiming intervention efficacy. Measure actual active coherent qubit-duration, native two-qubit operations/depth, measurement/reset/feedback gaps, classical planning time and finalized job-level usage. No isolated per-arm billing claim from a mixed-arm job. No run until updated live balance and timing gate support it. The old failure remains part of the paper regardless of this experiment.

### SHOR-APP-05: stronger finite synthesis and resource comparison

Broaden CPU-first to small public toy instances such as prime 7 and composites 15 and 21, using ordinary complete reversible modular arithmetic with ancilla cleanup and a stated out-of-range convention as the strong baseline, plus dense exact and certified structural synthesis. Verify controlled arithmetic including relative phases and ancilla cleanup on the complete specified finite basis, then ideal coherent and semiclassical readout distributions. The true small toy order is used only for scoring and independent verification; do not compile away the unknown period in an algorithmic comparator. Compare logical interface dimension at declared circuit cuts, placed-interface surrogate and realized schedule separately, with width, two-qubit counts/depth, coherent-state lifetime, classical compilation time and raw success. Include at least a dyadic and non-dyadic order control. Hardware follows only a successful CPU/preflight gate and new authorization. No scalable factoring or cross-paper ranking claim.

### SHOR-APP-06: notebook versus matched hybrid runtime

Once APP01/04 have usable traces, compare repeated fresh computation against the notebook with cached certified interfaces on the same inputs and fidelity targets, charging compilation, startup, validation, CPU memory, device jobs, transfer, calibration and failed acquisition. Include a strong ordinary batching/cache comparator and, if accessible, a matched qTPU implementation (the manuscript's closest architectural comparator). Keep the geometric price and empirical resource ledger distinct; test predictive usefulness prospectively on held-out layout/circuit families. Current evidence supports no general architectural superiority.

## 4. Decision and handoff

CPU results are complete for the archived histogram and conditional shot-planning preflight. The paper itself needs no additional QPU use to preserve its existing scoped claims. Run APP01 next as the application benchmark; compile and schedule-audit APP02/03 without submission. APP04 is the priority hardware endpoint only if the retained-state intervention and budget preflights pass. No live Fez calls, hardware submissions, changes to the original registered outcomes, publication claims, or resource spending authorized by this plan. Further synthetic rank/orbit selector expansion is deferred because its gains are small relative to the unresolved application questions.
