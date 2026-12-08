# The Hybrid Notebook: Benchmarking a New Paradigm of Classical-Quantum Computing Through Tensor Geometry-Inspired Shor Experiments

**Working manuscript v0.2 | December 8, 2026**

Author order, affiliations, contribution, funding and AI-assistance declarations require human review. This paper introduces the Hybrid Notebook as a research architecture and uses finite Shor-style order-finding and generic spectator experiments as its first benchmark campaign. The reported experimental evidence stands independently of unresolved mathematical conjectures. Source snapshot: `e208b65c4d676e5836b2d84ebba7a02b23ccf989`.

## Abstract

We propose the Hybrid Notebook, a classical-quantum computing architecture in which a persistent classical record links certified finite contractions, resource-aware interfaces, quantum execution, and experimentally tested response models. Inspired by the geometry of tensor representations, the architecture treats quantum execution and the lifetime of retained quantum information as resources to be evaluated alongside classical computation. We present a first benchmark campaign based on small Shor-style order-finding circuits, including register recycling and three progressively targeted Ramsey calibrations on IBM Fez. Five hardware studies delivered 65,536 shots across seven jobs at 32 finalized QPU seconds, including controls. A special-form exact synthesis path improved raw accepted-order recovery from 19.43% to 33.74% relative to dense-unitary synthesis, with a simultaneous 95% interval of [9.47,19.14] percentage points for the difference. A subsequent seven-to-five-active-site recycling pilot failed its registered recovery and noninferiority gates. A direct conditional-phase calibration resolved neither primary discrepancy. An unentangled spectator exposed during measurement and reset exhibited large reductions in X response. With matched 4.096-microsecond exposure and both X and Y measurements, transverse response resolved in both static and dynamic paths. Point-estimate magnitudes decreased, with simultaneous intervals leaving magnitude loss unresolved. Exact counterexamples establish that a single nonzero exposure endpoint does not identify a unique evolution law. Compact classical response models also fail to beat empirical baselines in retrospective comparisons. The archive preserves failed tests, provider schedules and resource accounting to distinguish finite circuit correctness from demonstrated performance.

## 1. Introduction

Mid-circuit measurement and feedforward are established quantum-computing tools. The semiclassical Fourier transform [1], register economy [2], and previous theoretical and experimental work on Shor's algorithm [3,4] motivate dynamic circuits. We study a deliberately small instance of order finding and generic spectator diagnostics. The experimental contribution sought is a documented separation between ideal distribution agreement, resource geometry, device recovery, and information from matched-schedule calibration.

A classical record can persist after measurement. This makes a hybrid notebook useful for storing finite contractions, error certificates, distributions and execution receipts. The retained quantum information has a separate lifetime including waiting, readout, reset and feedback. We record active sites, native counts, depth, recovery, scheduler duration and finalized QPU charges separately.

OpenAI's Euclidean tensor-price framework [5] motivates distinguishing interface geometry from the cost of implementing it. The finite probability matrices and response vectors used here are classical representations of specified experiments. Algebraic spectral prices are not device duration, host memory or a measured complexity separation. The companion Strategy IX work concerns certified finite observables and reusable contractions. Its conjectural and asymptotic claims are outside this experimental argument.


### The Hybrid Notebook as a research architecture

The notebook's classical side retains verified finite computations and experiment records so that subsequent decisions can use earlier evidence. Its quantum side supplies measurements of explicitly specified circuits. A proposed interface selects which information to retain, which computation to perform, and which measurements to request, subject to the accuracy and resource constraints of the particular task. Tensor geometry motivates the study of structured representations and interfaces; it does not itself certify the cost of a hardware implementation.

This architecture suggests a broader experimental program in which one accounts for reusable classical work, the cost of acquiring quantum evidence, the lifetime of any coherent state that must be retained, and the uncertainty of the resulting decision. The present Shor-style benchmark tests selected components of that program. The experimental campaign supports the resource and identification claims recorded in the ledger; broader superiority of the proposed computing paradigm remains a research objective.


## 2. Methods

### Finite fixture and comparisons

The two algorithm studies use the prime toy modulus 7, base 2, four counting bits and order 3. The ideal accepted-order probability is 0.57676775; the uniform four-bit reference has accepted probability 0.25. The acceptance event was fixed before hardware execution and all shots remain in the denominator. This is elementary order finding, with no composite factorization result.

The initial study compares two exact synthesis routes having identical ideal output distributions. Dense-unitary synthesis is the generic baseline; a certified structural representation applies to the special-form fixture. This comparator is limited relative to optimized general arithmetic. Two approximate alternatives failed CPU acceptance gates and were never submitted. Reported native metrics describe the frozen compiled artifacts; routing and measurement maps remain potential confounders.

The recycling pilot compares four counting-register widths. Its advancement gate requires at least 15% active-site reduction, lower confidence bounds on coherent and five-site recovery above the uniform reference, a lower contrast endpoint of at least -7.5 percentage points, and passing basic deterministic feedback controls. Those controls probe the classical feedback path and its measured output; they do not characterize the full quantum channel.

### Calibration series

TG05 compares static and conditional phase sequences with common measurement/reset preparation and X or Y readout. TG07 changes the preparation timing of an independent spectator: early preparation exposes it during the intermediate operations and late preparation supplies a short-exposure reference. Provider timing verifies the intended order.

TG08 measures both quadratures at matched gaps. Every early spectator gap is 1,024 backend cycles and every late gap is zero. The backend cycle of 4 ns was corroborated by archived timing and calibration comparisons and a live receipt. The gap is measured from the end of the first spectator SX to the start of the second. It describes the implemented schedule, not a physical coherence time. The spectator is unentangled in the intended circuit. Related superconducting experiments have documented spectator disturbance from mid-circuit measurements [6], and Ramsey measurements are a standard means of studying phase and envelope behavior [7].

### Statistical protocol

Report raw binary acceptance proportions and signed (+1/-1) calibration means, equally weighted across the declared commands. Confidence statements are conditional on independent bounded shots. We use Hoeffding's inequality [8] with the original Bonferroni family sizes. Coverage is within each study; no simultaneous guarantee across the adaptive campaign is asserted. Drift and shot dependence can invalidate nominal coverage.

For TG08, write L=(X_l,Y_l) and E=(X_e,Y_e) for effective late and early aggregate vectors. Eight signed means span two modes, two timings and two axes, each using two 256-shot PUBs. The simultaneous component halfwidth is sqrt(log(16/0.05)/256)=0.150108. Clip component intervals to [-1,1] to form rectangles. The norm interval runs from the closest point in the rectangle to the farthest corner. Subtract the early norm interval from the late interval for aggregate norm loss. Bound the transverse response X_l Y_e - Y_l X_e by product-interval arithmetic using the same rectangles. The derived intervals follow from the same component-coverage event. A transverse interval excluding zero establishes noncollinearity; a positive lower norm-loss endpoint establishes magnitude loss. The point relative angle is atan2 of cross product and dot product. Separate-circuit quadratures require comparable ensembles for effective vector interpretation. The original conservative projection can extend above unit norm.

### Accounting

We preserve frozen registries, raw uncorrected counts, provider input checks, hashes, finalized billing and available scheduler traces. IBM scheduler timing and workload charge are distinct [9,10]. Each completed job is counted once, including controls and mixed-arm jobs. No per-arm billed-time estimate is available.

Conservative pre-submission dynamic timing bounds were unavailable for the dynamic pilot and later calibrations. Individual timing overrides were explicitly authorized. TG05 changed its shot count from 512 to 2,048 per PUB before submission, retaining the original contrasts at the actual sample size. Its 11-second charge met the amended cap, leaving the allocation one second below the earlier reserve. TG07/08 operated under a separately approved 64-second reserve. Realized billing within a cap does not retrospectively establish a conservative preflight bound.

## 3. Results

<!-- BEGIN EVIDENCE TABLES -->
### Table 1. Hardware campaign, including controls

| Study | Jobs | Shots | Billed QPU s | Registered result |
|---|---:|---:|---:|---|
| SHOR-01 | 2 | 8192 | 6 | Synthesis comparison passes |
| TG-SHOR-04 | 2 | 12288 | 8 | Recycling advancement fails |
| TG-SHOR-05 | 1 | 32768 | 11 | Both aggregate contrasts unresolved |
| TG-SHOR-07 | 1 | 8192 | 4 | Both X exposure losses resolved |
| TG-SHOR-08 | 1 | 4096 | 3 | Both transverse responses resolved; norm loss unresolved |
| **Total** | **7** | **65536** | **32** | Selected campaign only |

### Table 2. Finite structural synthesis comparison

| Arm | Active sites | Native CZ | Depth | Accepted / 2048 | Recovery | Simultaneous 95% interval |
|---|---:|---:|---:|---:|---:|---|
| Generic exact | 7 | 340 | 1223 | 398 | 19.43% | [16.01%, 22.85%] |
| Structured exact | 7 | 143 | 348 | 691 | 33.74% | [30.32%, 37.16%] |

### Table 3. Recycling pilot

| Arm | Active sites | Native CZ | Accepted / 2048 | Recovery | Simultaneous 95% interval | TV to ideal |
|---|---:|---:|---:|---:|---|---:|
| Coherent | 7 | 157 | 672 | 32.81% | [29.10%, 36.52%] | 0.4627 |
| Block 3 | 6 | 157 | 560 | 27.34% | [23.63%, 31.05%] | 0.4774 |
| Block 2 | 5 | 128 | 580 | 28.32% | [24.61%, 32.03%] | 0.4127 |
| Recycle 1 | 4 | 127 | 465 | 22.71% | [19.00%, 26.41%] | 0.5216 |

### Table 4. Calibration contrasts

| Study | Contrast | Estimate | Simultaneous 95% interval | Decision |
|---|---|---:|---|---|
| TG05 | Dynamic minus static X | -0.0193 | [-0.0655, 0.0270] | Unresolved |
| TG05 | Dynamic minus static Y | -0.0212 | [-0.0675, 0.0250] | Unresolved |
| TG07 | Static early minus late X | -0.4951 | [-0.5876, -0.4026] | Loss resolved |
| TG07 | Dynamic early minus late X | -0.6016 | [-0.6941, -0.5090] | Loss resolved |
| TG08 | Static transverse | -0.6409 | [-0.8654, -0.3331] | Resolved |
| TG08 | Dynamic transverse | -0.6561 | [-0.8814, -0.3342] | Resolved |
| TG08 | Static late minus early norm | 0.2466 | [-0.1099, 0.4678] | Unresolved |
| TG08 | Dynamic late minus early norm | 0.1998 | [-0.1591, 0.4353] | Unresolved |
<!-- END EVIDENCE TABLES -->

### Structural synthesis and recycling

The structured arm improves raw recovery by 14.31 percentage points (simultaneous interval [9.47,19.14]). Both job-level differences favor the structured arm. This supports the finite comparison against the specified baseline, without assigning the recovery difference solely to native gate count.

The five-site candidate's difference relative to the seven-site reference is -4.49 points (interval [-9.74,+0.75]). Its lower recovery bound of 24.61% falls below 25%, and the lower contrast endpoint misses the -7.5-point margin. The width and basic control gates pass. The registered advancement decision remains false. The five-site distribution is descriptively closer to ideal in TV, illustrating that a fixed acceptance event and distribution fidelity can behave differently. No isolated arm runtime improvement is measured.

### Calibration transfer and identification

In an exploratory analysis, 69 of the 92 fewer accepted five-site outcomes occur in one bin selected after observation. Among 172 incorrect deterministic feedback-control words, 165 contain a chronological suffix run of errors. A copy-chain model fitted on one job and scored on the other gives mean TV 0.00653 versus 0.07800 for independent marginal bit errors. This describes the deterministic task only. Transferring the simple measured marginal errors predicts roughly 52.5% recovery, compared with 28.32% observed. These are hypothetical transfer tests rather than channel identification.

TG05 leaves both aggregate X/Y contrasts unresolved, with both quality flags passing. A fixed calibration-transfer model predicts 55.98% accepted recovery and TV errors 0.37761 and 0.40691 to the earlier two windows. A fitted two-parameter calibrated mixture gives mean held-out TV 0.10027; an eleven-parameter prefix-specific conditional model gives 0.05592; a fifteen-parameter smoothed empirical table gives 0.04899. Models were selected retrospectively. Same-device held-out windows do not establish new-calibration generalization. No compressed model demonstrates a recovery gain.

A general obstruction follows from partial stochastic-channel knowledge. Suppose the known columns of a hypothetical output channel are restricted to probed inputs. For a fixed input distribution p and nonempty proper acceptance set A, let U denote the unmeasured input columns. Two completions send every unmeasured column into A or its complement while agreeing on measured columns. Their acceptance probabilities differ by the total input mass on U. This follows by linearity and stochastic normalization. The finite archived example gives a 0.66125 probability-width witness. These extreme hypothetical completions do not identify a physical channel; the actual controls need not even correspond to columns of one common channel.

### Spectator exposure

TG07 resolves large negative X differences in both paths. Minimum prefix agreement is 97.66%, and late means are near one. Static early gaps average 851 cycles versus 1,022.5 dynamic. Projecting the simultaneous bounds gives the extra dynamic exposure contrast -0.10645 with interval [-0.29147,+0.07858]. Its additional penalty remains unresolved, and exposure duration confounds the comparison. X-only data leave orientation and magnitude ambiguous.

TG08 removes the observed pulse-gap disparity. The static late vector is (0.99609,-0.03516) and the early vector is (0.36328,-0.65625). Dynamic late is (0.98828,-0.08203) and early is (0.37891,-0.69531). Both transverse-response intervals exclude zero in the same direction. Relative-angle point estimates are -59.01 and -56.67 degrees. The norm-loss intervals include zero; the derived extra dynamic norm-loss interval [-0.62694,+0.54526] includes zero as well. Equal gaps establish the schedule but do not establish identical operation context. The experiment lacks an exposure-matched idle-only control and a duration sweep. It cannot distinguish frequency offset, readout crosstalk, preparation effects, phase kicks, heterogeneous phases or relaxation, nor identify the entangled work-register response.

### Compact endpoint models and ambiguity

A descriptive classical endpoint model writes z_e=c z_l with z=X+iY. A constrained passive complex least-squares fit to four mode/command cells gives modulus 0.77386 and argument -57.86 degrees. The original simultaneous bounds still leave norm loss unresolved. Component RMSE on held-out command cells is 0.12911 versus 0.12160 for the direct training early-vector average. Held-out mode RMSE is 0.07783 versus 0.06949. Observed test late vectors are explanatory inputs; these comparisons are conditional. The model's predictive advantage is unestablished.

For a generic passive endpoint c=r exp(i theta), 0<r<=1, set s=t/T. Three distinct response families, r^s exp(i theta s), r^(s^2) exp(i theta s), and cos(s arccos(r)) exp(i theta s), all equal 1 at s=0 and c at s=1. The latter two arise from different symmetric quasistatic frequency distributions. Phase shifts by integer multiples of 2 pi produce further endpoint aliases. A fixed event-phase context model provides another ambiguity when the operation context changes. All are legitimate passive response factors under their stated assumptions. The unaliased envelope magnitudes at twice the measured exposure are approximately 0.599, 0.359 and 0.198 for the pooled point fit. These are illustrative model predictions, not device forecasts. The CPU study verifies 36 endpoint equalities across three fits and six laws.

Even exact equatorial X/Y marginals at one exposure cannot distinguish attenuation from a heterogeneous phase ensemble with the same mean vector: averaging equal-radius vectors at angles theta+phi and theta-phi multiplies the mean radius by cos(phi). Thus the observed transverse response and unresolved magnitude loss cannot identify a microscopic mechanism.

## 4. Classical finite-interface controls

TG01's synthetic periodic Fourier dictionary has exact ranks 9 and 30 at two tested resolutions, with 2,400 direct DFT comparisons. Its adaptive two-stage sampling fails to beat the fixed 48-shot comparator on the tested proxy. TG02 verifies ideal blockwise/full distribution agreement in 390 finite cases (149,760 probability entries, maximum TV residual below 5.54e-13). Independent latent refresh is a negative control. These distribution checks do not establish that independent quantum jobs preserve state.

TG03's compact CPU score reduction improves on its original implementation but remains slower than the strongest matched NumPy baseline. At batch 2,048 the BF16 compact timings are 0.447 ms versus 0.214 ms (periodic) and 6.788 ms versus 2.034 ms (generic dense). No TPU timing was measured. Numerical controls pass; the CPU performance gate fails. A compact classical representation alone does not establish end-to-end efficiency.

## 5. Discussion and limitations

A reduced resource count is insufficient to certify hardware advantage. The finite synthesis comparison succeeds while recycling fails its registered performance gate. A phase-sensitive, schedule-verified experiment resolves a response without identifying its cause. The notebook allows independent review of these distinctions by retaining frozen decisions, raw evidence and retrospective fits.

The limitations include the tiny special-form instance, limited dense-unitary comparator, two algorithm windows on one device, one window per calibration, differences in routes and measurement maps, shot-independence assumptions, drift and an unentangled spectator. We disclose timing overrides and the shot amendment. The study establishes no per-arm billed-time savings, physical detuning or T2, compensation efficacy, general Shor speedup, scalable factoring, cryptographic-scale inference, TPU throughput gain or complexity-class separation. The paper does not depend on more QPU use.

## 6. Conclusion

The finite exact-synthesis comparison passes; the recycling advancement gate fails. Matched-duration calibration resolves a transverse spectator response in both paths, with unresolved aggregate norm loss. These data motivate exposure-aware validation of dynamic circuits and explicit limits on calibration transfer. Provenance and negative results support independent review of the finite claims.

## Data and code availability

The [source snapshot](https://github.com/patrickdugan/hybrid-notebook/tree/e208b65c4d676e5836b2d84ebba7a02b23ccf989/research/shor_toy_efficiency), [claim ledger](CLAIMS.md), [manifest](sources.json), [evidence tables](TABLES.md) and [audit](audit.mjs) preserve the selected studies. The audit replays raw-count estimands, intervals, decisions and campaign totals, checks pinned blobs and verifies the manuscript's table text. Original device receipt validators supply QPY and provider verification separately. The five-study totals exclude unrelated work. No current account query or live execution occurs. External release requires human data, author and literature review.

## References

1. R. B. Griffiths and C.-S. Niu. Semiclassical Fourier Transform for Quantum Computation. *Phys. Rev. Lett.* 76, 3228–3231 (1996). [DOI](https://doi.org/10.1103/PhysRevLett.76.3228).
2. S. Parker and M. B. Plenio. Efficient Factorization with a Single Pure Qubit and log N Mixed Qubits. *Phys. Rev. Lett.* 85, 3049–3052 (2000). [DOI](https://doi.org/10.1103/PhysRevLett.85.3049).
3. P. W. Shor. Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer. *SIAM J. Comput.* 26, 1484–1509 (1997). [DOI](https://doi.org/10.1137/S0097539795293172).
4. T. Monz et al. Realization of a scalable Shor algorithm. *Science* 351, 1068–1070 (2016). [DOI](https://doi.org/10.1126/science.aad9480).
5. OpenAI. Euclidean geometry in the asymptotic spectrum of tensors. Preprint, November 24, 2026 edition. [Manuscript](https://github.com/openai/math/tree/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026).
6. Efficient generation of multi-partite entanglement between non-local superconducting qubits using classical feedback. *APL Quantum* 2, 046108 (2025), especially Appendix E. [DOI](https://doi.org/10.1063/5.0291637).
7. Practical Guide for Building Superconducting Quantum Devices. *PRX Quantum* 2, 040202 (2021), coherence measurements. [DOI](https://doi.org/10.1103/PRXQuantum.2.040202).
8. W. Hoeffding. Probability Inequalities for Sums of Bounded Random Variables. *JASA* 58, 13–30 (1963). [DOI](https://doi.org/10.1080/01621459.1963.10500830).
9. IBM Quantum. [Visualize circuit timing](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/qiskit-runtime-circuit-timing), accessed December 8, 2026.
10. IBM Quantum. [Workload usage](https://qiskit.qotlabs.org/docs/guides/estimate-job-run-time), accessed December 8, 2026.
