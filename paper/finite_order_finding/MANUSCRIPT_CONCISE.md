# The Hybrid Notebook: Finite Order-Finding and Resource-Aware Quantum Experiments on IBM Fez

Technical exploratory manuscript v0.6 | December 8, 2026

Author, contribution, funding, conflict and AI-assistance declarations remain subject to author approval.

## Abstract

We propose a classical-quantum research architecture that retains certified finite computations and experimentally verified execution records. Across nine IBM Fez jobs (74,752 shots; 39 billed QPU seconds, including controls), exact special-form synthesis improved accepted-order recovery on a seven-qubit toy instance from 19.43% to 33.74% relative to dense-unitary synthesis, with a simultaneous 95% interval of [9.47,19.14] percentage points for the difference. At a matched 4.096-microsecond exposure, both static and dynamic spectator paths exhibited resolved transverse responses; aggregate magnitude loss remained unresolved. Register recycling, a ten-qubit feasibility test and independent replication of an exploratory period signature failed their decision criteria. Exact endpoint counterexamples delimit the calibration information. A separate classical retention experiment illustrates when reuse can reduce contraction work. These component results motivate a resource-aware notebook; integrated acceleration and scalable factoring remain open.

## 1. Introduction

The semiclassical Fourier transform (Griffiths and Niu), qubit-recycling work (Parker and Plenio; Martín-López et al.) and earlier Shor experiments motivate measuring the resources of dynamic order-finding circuits. We study finite order finding and independent spectator diagnostics. The notebook retains certified contractions, distributions and execution evidence across classical computations; the quantum state has a separate lifetime during waiting, readout, reset and feedback. Active sites, native gates, depth, accuracy, schedule and billed execution are measured separately.

OpenAI's Euclidean tensor-price framework motivates distinguishing information content from the cost of its representation. Its algebraic prices have no established mapping to the device costs here. The implemented special-form synthesis uses a checked public wire permutation, and no spectral-price calculation. Markov and Shi relate tensor-network contraction to circuit-graph treewidth; Gray and Kourtis study contraction planning. qTPU is a relevant integrated hybrid runtime comparator. The present experiments test selected notebook components, with a matched integrated runtime comparison outstanding. Earlier compiled Shor and Fredkin/permutation-synthesis studies constrain claims of originality. See the [literature map](https://github.com/patrickdugan/hybrid-notebook/tree/62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220/paper/finite_order_finding/LITERATURE_MAP.md) and [bibliography](https://github.com/patrickdugan/hybrid-notebook/tree/62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220/paper/finite_order_finding/references.bib) for the full literature discussion.

## 2. Methods

The initial synthesis and recycling studies use modulus 7, base 2, four counting bits and order 3. The fixed acceptance event has ideal probability 0.57676775 and uniform probability 0.25. The full controlled-multiplier truth tables, including the unused work-register encoding, are checked against all 16 columns of each target permutation. Public repeated squaring determines the powers without a supplied period. The dense-unitary and structured exact circuits have identical ideal marginals; routing and measurement maps may differ.

The ten-wire follow-up uses prime modulus 31, base 2, five work and five counting qubits. Direct Fourier summation verifies all nine compiled variants; the acceptance probability is 0.6849552 ideally and 0.1875 under uniform output. The selected variant's 372 CZ gates versus 383 for the fixed compiler baseline miss the 10% reduction criterion, motivating a single-arm feasibility test. A retrospective 30-template period scan motivates an independent fresh-shot replication with a conditional independent-bit background. The latter requires at least 3,072 nonzero outcomes, a unique period-five likelihood winner and a fitted-null full-scan bootstrap tail at most 0.05. The 8,192-draw bootstrap refits the background and takes the maximum over alternatives.

The Ramsey diagnostics compare static and conditional phase sequences and early versus late preparation of an intended unentangled spectator. The matched-gap experiment measures X and Y. Every early gap is 1,024 scheduler ticks at 4 ns per tick, measured between spectator SX operations; every late gap is zero.

Raw acceptance proportions and signed means retain all selected shots in their denominators. Confidence intervals use Hoeffding bounds with within-study Bonferroni family sizes, conditional on independent bounded shots. For the matched-gap study, simultaneous component intervals have halfwidth 0.150108; rectangle geometry bounds the early and late vector norms, and interval multiplication bounds the transverse response X_l Y_e − Y_l X_e. An interval excluding zero establishes noncollinearity under the effective-ensemble interpretation.

## 3. Results

### 3.1 Exact synthesis and register recycling

| Exact synthesis route | Active sites | Native CZ | Depth | Accepted / 2048 | Recovery (simultaneous 95% interval) |
|---|---:|---:|---:|---:|---:|
| Dense unitary | 7 | 340 | 1223 | 398 | 19.43% [16.01%,22.85%] |
| Structured | 7 | 143 | 348 | 691 | 33.74% [30.32%,37.16%] |

The improvement is 14.31 percentage points (simultaneous interval [9.47,19.14]); both hardware windows favor the structured arm. The result concerns the specified baseline. A subsequent CPU comparator in the v0.5 review reports 140 CZ gates and depth 387 for stock wire-permutation synthesis, versus 143 and 348 for the original structured route. Its matched marginals agree to within 1.2e-14. This limits claims of novelty; no hardware comparison against stock wire-permutation synthesis has been performed.

The five-site recycling candidate recovers 580/2048 (28.32%), versus 672/2048 (32.81%) for the seven-site coherent reference. The difference is −4.49 points (interval [−9.74,+0.75]); its recovery lower bound is 24.61%, below the 25% uniform reference, and the contrast misses the −7.5-point noninferiority margin. Width and basic feedback controls pass. The six- and four-site arms recover 27.34% and 22.71%. The full recycling data and control fits remain in the archive.

### 3.2 Matched spectator exposure

| Contrast | Estimate | Simultaneous 95% interval |
|---|---:|---:|
| Static transverse | −0.6409 | [−0.8654,−0.3331] |
| Dynamic transverse | −0.6561 | [−0.8814,−0.3342] |
| Static late minus early norm | 0.2466 | [−0.1099,0.4678] |
| Dynamic late minus early norm | 0.1998 | [−0.1591,0.4353] |

The earlier conditional-phase study resolves neither primary X/Y contrast. The subsequent X-only exposure study resolves losses in both paths, with unequal exposure durations. Matching the durations and measuring both quadratures establishes transverse response in both paths, with relative-angle point estimates of −59.01 and −56.67 degrees. The intervals leave aggregate magnitude loss and additional dynamic penalty unresolved. An idle-only matched control and a duration sweep are absent; a microscopic noise mechanism cannot be inferred.

A partial stochastic-channel model illustrates the transfer problem. If columns corresponding to unmeasured inputs can be completed arbitrarily, two stochastic completions agreeing on all measured columns can differ in acceptance probability by the input mass on those unmeasured columns. The construction sends that mass wholly into or outside the acceptance set. The finite witness has probability width 0.66125.

A single measured complex endpoint c = r exp(iθ), 0 < r ≤ 1, also admits distinct passive response families at normalized time s:

$$
r^s e^{i\theta s},\qquad r^{s^2}e^{i\theta s},\qquad
\cos(s\arccos r)e^{i\theta s}.
$$

All agree at s=0 and s=1, while generally differing elsewhere. Heterogeneous phase ensembles can reproduce the same mean vector as attenuation. Retrospective compressed calibration and endpoint fits fail to outperform the strongest reported empirical baselines. They establish no predictive transfer or recovery gain.

### 3.3 Ten-wire follow-up

| Run | Accepted / selected shots | Recovery | 95% interval |
|---|---:|---:|---:|
| Feasibility | 210 / 1024 | 20.51% | [16.26%,24.75%] |
| Fresh replication | 746 / 4096 | 18.21% | [16.09%,20.33%] |

Both use the same 372-CZ, depth-746 circuit. The first misses the feasibility criterion of 236 accepted shots. The independent replication supplies 3,974 nonzero outcomes; period five shares rank 14 with zero likelihood gain and a full-scan bootstrap tail of 0.6453. The exploratory period-five fit does not replicate. The two ordinary-recovery intervals include the uniform acceptance reference. These results do not establish distributional equality with uniform output. See the [feasibility and confirmation archive](https://github.com/patrickdugan/hybrid-notebook/tree/62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220/research/shor_toy_efficiency/shor_final10).

The complete campaign uses 39 billed QPU seconds in nine jobs, counting controls. No isolated arm runtime savings are measured; conservative dynamic timing bounds were unavailable for some submissions.

## 4. Classical components

The periodic Fourier dictionary has exact ranks 9 and 30 at two tested resolutions, verified in 2,400 direct DFT comparisons. Ideal blockwise/full distributions agree in 390 finite cases (149,760 entries; maximum TV residual below 5.54e-13). Adaptive sampling and compact CPU scoring fail to outperform their strongest tested comparators. These distribution checks do not establish that independent quantum jobs preserve state.

The v0.5 review reports a separate Strategy IX retention ablation on a constructed 15-qubit common-dependency-cone fixture: fresh contraction uses 200,310 logical work units and median 2.7415 ms, versus 35,870 units and 1.0082 ms with retention. For disjoint cones the logical work is identical and fresh evaluation is faster (2.9325 versus 6.3686 ms). These exact-output comparisons are component evidence on one CPU, with no integrated notebook speedup established.

## 5. Discussion

The finite hardware comparison supports exact synthesis against the original dense-unitary baseline. The matched-duration measurements establish a spectator response with unresolved mechanism. Recycling, ten-wire recovery and independent period replication delimit the current approach. The two tiny prime fixtures, one device, limited windows, routing differences, shot-independence assumptions and retrospective model choices constrain the findings. Formal Clifford certificates apply only to selected unitary fragments. General Shor acceleration, scalable factoring and comparative architectural advantage require additional evidence.

## Data and code availability

The [pinned evidence snapshot](https://github.com/patrickdugan/hybrid-notebook/tree/62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220), [claim ledger](https://github.com/patrickdugan/hybrid-notebook/tree/62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220/paper/finite_order_finding/CLAIMS.md), [source manifest](https://github.com/patrickdugan/hybrid-notebook/tree/62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220/paper/finite_order_finding/sources.json), [evidence tables](https://github.com/patrickdugan/hybrid-notebook/tree/62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220/paper/finite_order_finding/TABLES.md) and [offline audit](https://github.com/patrickdugan/hybrid-notebook/tree/62558ac67a74a1cf2cc6e9bac2a9f0d06bc0b220/paper/finite_order_finding/audit.mjs) preserve raw counts, confidence calculations, all negative results and provider records. The full v0.5 review supplied the post-campaign comparator, retention ablation and literature context; those statements retain their original finite scope. The archived manuscript and its audit remain unchanged. The compact edition has no new experimental or mathematical claims.

