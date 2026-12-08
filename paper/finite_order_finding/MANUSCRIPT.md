# The Hybrid Notebook: Benchmarking a New Paradigm of Classical-Quantum Computing Through Tensor Geometry-Inspired Shor Experiments

**Working manuscript v0.5 | December 8, 2026**

Author order, affiliations, contribution, funding and AI-assistance declarations require human review. This paper introduces the Hybrid Notebook as a research architecture and uses finite Shor-style order-finding and generic spectator experiments as its first benchmark campaign. The reported experimental evidence stands independently of unresolved mathematical conjectures. Source snapshot: `e208b65c4d676e5836b2d84ebba7a02b23ccf989`.

## Abstract

We propose the Hybrid Notebook, a classical-quantum research architecture that retains certified ideal computations and experimental evidence under explicit resource constraints. Tensor geometry motivates the representation of these records. We evaluate components of the architecture using finite order finding, spectator diagnostics and exact CPU contraction controls. Five studies on IBM Fez delivered 65,536 shots across seven jobs at 32 finalized QPU seconds, including controls. Special-form exact synthesis improved accepted-order recovery from 19.43% to 33.74% relative to dense-unitary synthesis (simultaneous 95% difference interval [9.47,19.14] percentage points). A seven-to-five-active-site recycling pilot failed its registered recovery and noninferiority gates. At matched 4.096-microsecond exposure, Ramsey measurements resolved transverse spectator response in both static and dynamic paths; aggregate norm loss remained unresolved. Exact endpoint counterexamples and retrospective prediction tests delimit calibration transfer. Signed Clifford certificates authorize reuse of scoped ideal expectation records. On constructed CPU workloads, root caching and orbit separators reduce charged work, while the frozen online controller is 30.88% slower than the strongest feasible fixed comparator across twelve fresh mixed-demand sessions. All six timing strata lose. These results support finite certification, resource accounting and exposure-aware validation as separately testable notebook components. They leave general architectural acceleration and scalable order-finding performance open.

## 1. Introduction

Mid-circuit measurement and feedforward are established quantum-computing tools. The semiclassical Fourier transform [1], register economy [2], and previous theoretical and experimental work on Shor's algorithm [3,4] motivate dynamic circuits. We study a deliberately small instance of order finding and generic spectator diagnostics. The experimental contribution sought is a documented separation between ideal distribution agreement, resource geometry, device recovery, and information from matched-schedule calibration.

A classical record can persist after measurement. This makes a hybrid notebook useful for storing finite contractions, error certificates, distributions and execution receipts. The retained quantum information has a separate lifetime including waiting, readout, reset and feedback. We record active sites, native counts, depth, recovery, scheduler duration and finalized QPU charges separately.

OpenAI's Euclidean tensor-price framework [5] motivates distinguishing interface geometry from the cost of implementing it. The finite probability matrices and response vectors used here are classical representations of specified experiments. Algebraic spectral prices are not device duration, host memory or a measured complexity separation. The companion Strategy IX work concerns certified finite observables and reusable contractions. Its conjectural and asymptotic claims are outside this experimental argument.


### The Hybrid Notebook as a research architecture

The notebook's classical side retains verified finite computations and experiment records so that subsequent decisions can use earlier evidence. Its quantum side supplies measurements of explicitly specified circuits. A proposed interface selects which information to retain, which computation to perform, and which measurements to request, subject to the accuracy and resource constraints of the particular task. Tensor geometry motivates the study of structured representations and interfaces; it does not itself certify the cost of a hardware implementation.

This architecture suggests a broader experimental program in which one accounts for reusable classical work, the cost of acquiring quantum evidence, the lifetime of any coherent state that must be retained, and the uncertainty of the resulting decision. The present Shor-style benchmark tests selected components of that program. The experimental campaign supports the resource and identification claims recorded in the ledger; broader superiority of the proposed computing paradigm remains a research objective.


### The record contract and resource comparison

An ideal record has a semantic key consisting of a preparation, ordered sites, an epoch and a signed Hermitian Pauli query. When two circuit spellings are certified to produce the same ideal normalized expectation for that key, one record can serve both spellings; representation-specific numerator scales are restored on retrieval. The certificate establishes equality for the admitted ideal operation. A device observation carries its own circuit, schedule and provenance, with no inferred equality of physical channels.

For a finite demand trace, the evaluation cost includes preparation, observation and discovery, cache maintenance and switching, and the final contractions. The work ledger counts declared logical operations; elapsed time measures the complete timed session. Typed retained bytes and whole-process high-water memory are separate resource measurements. The frozen controller comparison uses the minimum measured fixed-policy aggregate in each width/cap stratum, which is a retrospective benchmark and is not an online policy with future information available at deployment.

### Related work and positioning of the benchmark

**Tensor geometry and exact classical computation.** Strassen's asymptotic spectrum [35] and the survey of Wigderson and Zuiddam [13] provide the algebraic setting. The November 24, 2026 OpenAI preprint [5], Theorem 1.1, assigns a distance-based price to a shared bit at two placed sites in a real Hilbert space and extends this to finite collections using normalized mean width of their convex hull. This is the principal mathematical motivation for studying representation structure and interface cost in the Hybrid Notebook. The companion release reports a logarithmic exponent for classical finite Fourier transforms [11], a square matrix-multiplication exponent [12], and arithmetic hierarchy separations associated with graph geometries [15]. The Fourier result concerns binary linear gates over suitable fields, a different model from native quantum gate sequences. Vrana and Zuiddam's November 25 preprint [14] reports path-connectedness of the asymptotic spectrum of complex tensors of fixed order at least three. We cite these results in their authors' stated scope. The manuscript does not reprove them or establish a mapping from algebraic spectral prices to experimental resource costs.

**Representations and hybrid architectures.** Markov and Shi [16] connect tensor-network simulation complexity to circuit-graph treewidth. Gray and Kourtis [17] address contraction planning, and the recent Geerts et al. [18] and ArcTN [19] preprints study representation-aware simulation and the cost of planning and executing contractions. These give context to the notebook's companion finite-contraction program, including reusable records, finite separator representations and charged preparation. The closest architectural comparator is qTPU [20], which proposes an integrated hybrid tensor-network abstraction, compiler and runtime and reports experiments across heterogeneous devices. The Hybrid Notebook emphasizes persistence of certified computations and empirical evidence, decision gates, and the cost of quantum evidence acquisition. A matched evaluation against qTPU has not been conducted, so these experiments cannot establish general architectural priority or superiority. Circuit cutting with classical side information [21] further motivates charging interface costs. The recycling experiments preserve a retained quantum state within a shot, a distinct setting from reconstructing results from independent cut circuits.

**Recent order-finding benchmarks and classical inference.** Gomes dos Santos et al. [22] report structured-instance order-finding measurements on IBM superconducting processors with explicit controlled arithmetic, checkpoint verification and compiled resource counts. Li et al. [23] provide a recent small-instance compiled synthesis experiment, while Wu et al. [24] report dynamic-circuit demonstrations on a hybrid superconducting qubit-cavity processor. These establish related prior work on arithmetic structure, topology and reuse. Our prime toy and fixed raw acceptance event have a narrower scope; the devices, circuit families and metrics differ and do not support a cross-paper performance ranking. Markidis et al. [25] report theory-informed classical inference from noisy distributions using Fourier neural operators. This is particularly relevant to our negative calibration-transfer results, although their method was not implemented in our study. Ekerå's analysis [31] reinforces the need to specify the recovery rule when comparing order-finding studies; its theoretical guarantees are distinct from our fixed-bin metric.

**Dynamic circuits, spectator response and temporal information.** The dynamarq preprint of Shirgure et al. [26] investigates application-level metrics and feature-based prediction for dynamic circuits. Our campaign uses narrower frozen estimands with scheduler-audited diagnostic sequences. Hothem et al. [27] investigate mid-circuit measurement errors through quantum-instrument randomized benchmarking and report spectator disturbance; Hashim et al. [6] discuss potential sources of measurement-induced spectator dephasing. Koh et al. [28] study readout-error mitigation for feedforward under stated channel assumptions. Our Ramsey controls measure exposure and aggregate response; they do not isolate a microscopic process or assess these mitigation methods. The operational treatment of process memory [29] and the causal tensor-network representation of multitime processes [30] also motivate preserving temporal evidence in a notebook. Our classical feedback fits and single-time Ramsey vectors cannot identify such a multitime process.

**Connection to the Hadamard and certified-contraction portfolio.** OpenAI's preprint on exact Fourier certificates for complex Hadamard matrices of order six [32] illustrates finite algebraic verification methodology. Its circulant Hadamard paper [34] concerns a restricted conjecture. The October construction survey of Egan et al. [33] addresses the wider existence problem and remaining open orders. These belong in the companion certificate research; the order-finding and Ramsey evidence of the present paper is independent of their mathematical conclusions. The [portfolio literature map](LITERATURE_MAP.md) records the connections and boundaries, and [literature.json](literature.json) records bibliographic source provenance.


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

For TG08, write $L=(X_l,Y_l)$ and $E=(X_e,Y_e)$ for effective late and early aggregate vectors. Eight signed means span two modes, two timings and two axes, each using two 256-shot PUBs. The simultaneous component halfwidth is $\sqrt{\log(16/0.05)/256}=0.150108$. Clip component intervals to [-1,1] to form rectangles. The norm interval runs from the closest point in the rectangle to the farthest corner. Subtract the early norm interval from the late interval for aggregate norm loss. Bound the transverse response $X_lY_e-Y_lX_e$ by product-interval arithmetic using the same rectangles. The derived intervals follow from the same component-coverage event. A transverse interval excluding zero establishes noncollinearity; a positive lower norm-loss endpoint establishes magnitude loss. The point relative angle is atan2 of cross product and dot product. Separate-circuit quadratures require comparable ensembles for effective vector interpretation. The original conservative projection can extend above unit norm.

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

A descriptive classical endpoint model writes $z_e=cz_l$ with $z=X+iY$. A constrained passive complex least-squares fit to four mode/command cells gives modulus 0.77386 and argument -57.86 degrees. The original simultaneous bounds still leave norm loss unresolved. Component RMSE on held-out command cells is 0.12911 versus 0.12160 for the direct training early-vector average. Held-out mode RMSE is 0.07783 versus 0.06949. Observed test late vectors are explanatory inputs; these comparisons are conditional. The model's predictive advantage is unestablished.

For a generic passive endpoint $c=r\exp(i\theta)$, $0<r\leq 1$, set $s=t/T$. Three distinct response families, $r^s\exp(i\theta s)$, $r^{s^2}\exp(i\theta s)$, and $\cos(s\arccos(r))\exp(i\theta s)$, all equal 1 at $s=0$ and $c$ at $s=1$. The latter two arise from different symmetric quasistatic frequency distributions. Phase shifts by integer multiples of 2 pi produce further endpoint aliases. A fixed event-phase context model provides another ambiguity when the operation context changes. All are legitimate passive response factors under their stated assumptions. The unaliased envelope magnitudes at twice the measured exposure are approximately 0.599, 0.359 and 0.198 for the pooled point fit. These are illustrative model predictions, not device forecasts. The CPU study verifies 36 endpoint equalities across three fits and six laws.

Even exact equatorial X/Y marginals at one exposure cannot distinguish attenuation from a heterogeneous phase ensemble with the same mean vector: averaging equal-radius vectors at angles theta+phi and theta-phi multiplies the mean radius by cos(phi). Thus the observed transverse response and unresolved magnitude loss cannot identify a microscopic mechanism.

## 4. Classical finite-interface controls

TG01's synthetic periodic Fourier dictionary has exact ranks 9 and 30 at two tested resolutions, with 2,400 direct DFT comparisons. Its adaptive two-stage sampling fails to beat the fixed 48-shot comparator on the tested proxy. TG02 verifies ideal blockwise/full distribution agreement in 390 finite cases (149,760 probability entries, maximum TV residual below 5.54e-13). Independent latent refresh is a negative control. These distribution checks do not establish that independent quantum jobs preserve state.

TG03's compact CPU score reduction improves on its original implementation but remains slower than the strongest matched NumPy baseline. At batch 2,048 the BF16 compact timings are 0.447 ms versus 0.214 ms (periodic) and 6.788 ms versus 2.034 ms (generic dense). No TPU timing was measured. Numerical controls pass; the CPU performance gate fails. A compact classical representation alone does not establish end-to-end efficiency.

### Signed Clifford subcircuit certificates (CPU-only)

A local rewrite checker extends MathCan's unsigned CNOT support pullback to signed Hermitian Pauli images. It compares all 2n signed output-generator pullbacks and independently checks exact Gaussian-integer matrix proportionality with normalized pivot modulus in Lean 4.35.0. The negative control distinguishes dropping Z on the positive X eigenstate with an X measurement (expectations -1 and +1). Six contiguous unparameterized Clifford slices from the original SHOR-01 and TG04 frozen registries are checked by exchanging pairs of disjoint native gates. The [certificate report](../../research/clifford_rewrite/PAPER_CERTIFICATES.md) lists exact registry row names, zero-based half-open native index ranges, sites and local operations. The certificates cover only those slices; no circuit was changed or executed. The full order-finding circuit, non-Clifford operations, dynamic control flow, physical schedule and any performance improvement are outside this certificate. All existing hardware results and registered decisions remain unchanged.

### Proof-gated reuse of ideal notebook boundary records (CPU pilot)

A subsequent CPU-only adapter admits direct equivalent Clifford prefix representations into a shared ideal-expectation cache, after checking their actual circuit pairs in Lean. It binds the record to preparation, ordered site labels, epoch and Hermitian Pauli convention. Normalized expectations permit the caller's positive integer denominator to be applied at retrieval, avoiding reuse of representation-dependent raw numerators. Eleven equivalent aliases were admitted; 20,304 comparisons on generic synthetic request traces agree with an independent exact matrix oracle. In the favorable cross-spelling trace, 832 cached records serve a second circuit spelling, reducing evaluations from 1,664 to 832. The certified arm is slower than the best ordinary evaluator on all five measured traces, even before its approximately 112-second proof-book setup is included. The [source-pinned results](https://github.com/patrickdugan/hybrid-notebook/blob/1104e519308679534c71bea7016371cc13347c36/research/clifford_rewrite/notebook_cache/RESULTS.md) retain both correctness and the negative timing result. The adapter is an opt-in finite boundary prototype, not a change to the production journal, the frozen order-finding circuits or the physical measurement protocol.

### Contextual certification and scalar-record reuse (CPU pilot)

A second finite CPU study checks small local Clifford certificates after an identical rational-rotation preparation, with an ordered injective wire map. Scalar homogeneity and finite-product context lemmas are kernel-checked in Lean; their interpretation as complex tensor extension and composition uses the standard matrix-algebra argument. Six local aliases and one distinguishing pair passed, and 10,080 exact trace comparisons plus 1,024 directional-wire comparisons agreed with the independent Gaussian-integer oracle on generic four-, six- and eight-wire fixtures. A more granular ordinary cache keyed by the positive pulled-back Pauli, with its sign applied on retrieval, requires fewer root calls than the proof-gated endpoint cache on all three cross-spelling traces. The exact prepared-state control is fastest on all seven traces, even excluding 4.923 s of local proof-book setup. The proof roster differs from the previous pilot, so the two setup measurements are not a matched proof-speed comparison. These [source-pinned results](https://github.com/patrickdugan/hybrid-notebook/blob/808d189429843b2c541ebc1877e01b6b3748cae8/research/clifford_rewrite/notebook_cache/contextual/RESULTS.md) motivate a distinction between rewrite authorization and the numerical evaluation policy. There is no performance advance, full formalized embedding theorem, device measurement, or change to the frozen order-finding experiments.

### Signed separator records under retained-storage caps (CPU pilot)

A generic synthetic follow-up uses the pinned, unchanged IX-69 discovery/evaluation journal with signed query pullbacks, direct-mapped root records and raw or orbit separator blocks. At two retained typed-storage caps (2,096 and 8,384 bytes), all 7,488 exact session comparisons and 640 direct pullback checks pass. In the ten-wire small-cap development traces, root caching reduces charged work by 87.27% for repeated queries and orbit blocks reduce it by 51.20% for constructed overlapping cones, relative to a fresh journal. The latter orbit median is 1.114 ms versus 2.280 ms fresh on the hosted CPU. Disjoint queries and a fixed split-budget control expose the limits of cache overhead and block collisions. These [pinned results](https://github.com/patrickdugan/hybrid-notebook/blob/b2fb45947abf764ffadca40561f040fa3eb94467/research/clifford_rewrite/notebook_cache/separator/RESULTS.md) motivate online demand-aware allocation. The statevector control is eligible only when its retained typed amplitudes fit the cap; transient journals and other process memory are not matched. The fixed synthetic workload and three interleaved timings per arm support descriptive comparisons, not general performance or physical quantum claims. No production journal or hardware circuit was changed.

### Online resource selection (CPU pilot)

NOTEBOOK-CONTROLLER-01 prospectively freezes a causal selector over current and historical positive pulled-back Pauli labels. Twelve fresh seeded mixed-demand sessions cover widths 6, 8 and 10, two retained typed-storage caps (2,096 and 8,384 bytes) and two traces per stratum. Each session has 24 arrivals of eight requests. Hidden demand phases are unavailable to the selector, which makes a decision every fourth arrival using the current group and a 32-label history ring. The rank-six suffix basis and ring cost 152 retained typed bytes. The ordered policy is:

1. If at least half of the current labels occurred in the history ring, select the signed-root cache.
2. Otherwise, if the exact prepared-state amplitudes fit the remaining storage, select the prepared-state evaluator.
3. Otherwise, if at least half of the current labels share a dependency quotient with another current or past label, select orbit separator blocks.
4. Otherwise, select fresh contraction.

The same policy preserves its evaluator session across decisions; a change discards that session and incurs new setup and a logical switching fee. Fixed controls (fresh, syntax, root, raw blocks, orbit blocks, split, and prepared state with fresh fallback) receive the full retained-storage budget. The fresh evaluator is also the default in the absence of sufficient reuse evidence. No hard execution-time reserve is asserted.

All 18,432 exact oracle comparisons, 7,488 streaming-refactor comparisons and 48 causal-prefix checks pass. Every tested retained typed allocation fits its declared cap. Five rotated cold-session timings per arm include preparation, feature observation, history updates, switching, disposal and evaluation; result and oracle assertions are outside the timer. The strongest fixed comparator is selected retrospectively within each width/cap stratum from the sums of complete-session medians for its two traces. The registered advancement criterion requires at least a 20% reduction in the summed medians, with exactness, retained-storage and causal-prefix checks passing.

### Table 5. Frozen online controller versus strongest feasible fixed policy

| Qubits | Retained cap (B) | Best fixed | Fixed (ms) | Adaptive (ms) | Overhead |
|---:|---:|---|---:|---:|---:|
| 6 | 2096 | state | 0.974 | 2.526 | +159.28% |
| 6 | 8384 | state | 0.913 | 2.447 | +168.10% |
| 8 | 2096 | split | 8.418 | 12.113 | +43.90% |
| 8 | 8384 | state | 3.682 | 4.719 | +28.16% |
| 10 | 2096 | split | 18.682 | 22.915 | +22.66% |
| 10 | 8384 | root | 20.170 | 24.436 | +21.15% |
| **Total** | | | **52.839** | **69.156** | **+30.88%** |

Each cell reports the sum of the two trace-level medians in its width/cap stratum; the total sums the six strata. State denotes the prepared-state policy, split divides the typed cache budget between root records and separator blocks, and root denotes signed-root caching. The controller takes 69.156 ms versus 52.839 ms and is 30.88% slower, losing in all six strata. The separate logical-work comparator is the minimum-work fixed policy per stratum: 4,666,521 adaptive versus 3,784,534 fixed units (23.31% more). Feature observation and switching contribute 239,841 logical units, and 21 policy changes occur. This ledger is a proxy rather than a calibrated instruction cost. The six sessions that consistently select a prepared state still incur observation overhead. Other sessions also lose cache contents on changes and/or select less favorable evaluators; these measurements do not uniquely decompose the runtime deficit.

All 36 fresh-process high-water RSS measurements are preserved, including startup and transient allocations. Adaptive high-water RSS spans 56,076–69,908 KiB. Only retained typed storage is matched; total process memory is a separate diagnostic. These timings describe a small synthetic grid on one hosted CPU. The prepared-state arm shares base preparation with the exact amplitude reference.

The [frozen protocol and negative result](https://github.com/patrickdugan/hybrid-notebook/tree/71ed031d038f822c949b41d1b8ff4c9be8317799/research/clifford_rewrite/notebook_cache/controller) retire this numerical controller heuristic without post-gate tuning. The signed Clifford authorization layer, normalized record contract, specialized separator caches and independent exact evaluator interfaces remain available as scoped components. The completed campaign supports review of these finite claims without further hardware work. No hardware circuit, original gate or registered hardware result changes.

## 5. Discussion and limitations

The finite synthesis comparison demonstrates an improvement against a specified exact baseline; the recycling pilot illustrates that a reduction in active sites can fail the declared hardware performance gate. The schedule-verified phase-sensitive measurement identifies a transverse aggregate response, with its physical cause unresolved. The CPU controls yield a further empirical distinction: certifying that an ideal record is reusable can establish its validity, while actual reuse carries implementation costs. Specialized root and separator caches reduce work on particular demand patterns, and the frozen selector loses to the retrospective strongest fixed comparator across the entire tested grid. The notebook preserves the evidence needed to evaluate each claim independently.

The limitations include the tiny special-form instance, limited dense-unitary comparator, two algorithm windows on one device, one window per calibration, differences in routes and measurement maps, shot-independence assumptions, drift and an unentangled spectator. We disclose timing overrides and the shot amendment. The study establishes no per-arm billed-time savings, physical detuning or T2, compensation efficacy, general Shor speedup, scalable factoring, cryptographic-scale inference, TPU throughput gain or complexity-class separation. The controller timings describe one hosted CPU and a small synthetic workload grid with matched retained typed storage; an equal bound on total process memory and a statistically general runtime advantage remain untested. The original controller archive digest is available from provider metadata; independent verification of the ZIP bytes remains outstanding. The paper does not depend on more QPU use.

## 6. Conclusion

The experiments establish a finite synthesis advantage against the declared dense-unitary baseline and resolve a transverse spectator response under matched exposure. The recycling gate fails, and the observed data leave aggregate norm loss and transferable response models unresolved. Signed Clifford checks authorize scoped ideal record reuse, while the frozen online selector fails its runtime gate. The Hybrid Notebook offers a research architecture for testing such claims with retained evidence, exact certificates and charged resource comparisons. Broader architectural acceleration requires separate evidence. The archived positive and negative results support review of the bounded claims without additional hardware execution.

## Data and code availability

The [source snapshot](https://github.com/patrickdugan/hybrid-notebook/tree/e208b65c4d676e5836b2d84ebba7a02b23ccf989/research/shor_toy_efficiency), [claim ledger](CLAIMS.md), [manifest](sources.json), [evidence tables](TABLES.md) and [audit](audit.mjs) preserve the selected studies. The audit replays raw-count estimands, intervals, decisions and campaign totals, checks pinned blobs and verifies the manuscript's table text. Original device receipt validators supply QPY and provider verification separately. The five-study totals exclude unrelated work. No current account query or live execution occurs. External release requires human data, author and literature review.

## References

1. Griffiths and Niu. *Semiclassical Fourier Transform for Quantum Computation*. Physical Review Letters 76, 3228–3231 (1996). [DOI](https://doi.org/10.1103/PhysRevLett.76.3228).
2. Parker and Plenio. *Efficient Factorization with a Single Pure Qubit and log N Mixed Qubits*. Physical Review Letters 85, 3049–3052 (2000). [DOI](https://doi.org/10.1103/PhysRevLett.85.3049).
3. Shor. *Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer*. SIAM Journal on Computing 26, 1484–1509 (1997). [DOI](https://doi.org/10.1137/S0097539795293172).
4. Monz and others. *Realization of a scalable Shor algorithm*. Science 351, 1068–1070 (2016). [DOI](https://doi.org/10.1126/science.aad9480).
5. OpenAI. *Euclidean geometry in the asymptotic spectrum of tensors*. OpenAI Math Release preprint (2026, 11-24). [Pinned manuscript](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/paper.pdf) · [Metadata source](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/README.md).
6. Hashim et al.. *Efficient generation of multi-partite entanglement between non-local superconducting qubits using classical feedback*. APL Quantum 2, 046108 (2025, 11-10). [DOI](https://doi.org/10.1063/5.0291637).
7. Gao et al.. *Practical Guide for Building Superconducting Quantum Devices*. PRX Quantum 2, 040202 (2021). [DOI](https://doi.org/10.1103/PRXQuantum.2.040202).
8. Hoeffding. *Probability Inequalities for Sums of Bounded Random Variables*. Journal of the American Statistical Association 58, 13–30 (1963). [DOI](https://doi.org/10.1080/01621459.1963.10500830).
9. IBM Quantum. *Visualize circuit timing*. IBM Quantum documentation (2026). [Source](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/qiskit-runtime-circuit-timing).
10. IBM Quantum. *Workload usage*. IBM Quantum documentation (2026). [Source](https://qiskit.qotlabs.org/docs/guides/estimate-job-run-time).
11. OpenAI. *The logarithmic exponent of finite Fourier transforms*. OpenAI Math Release preprint (2026, 11-24). [Pinned manuscript](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-logarithmic-exponent-of-finite-Fourier-transforms-November-24-2026/paper.pdf) · [Metadata source](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-logarithmic-exponent-of-finite-Fourier-transforms-November-24-2026/README.md).
12. OpenAI. *The matrix multiplication exponent is nine fourths*. OpenAI Math Release preprint (2026, 11-24). [Pinned manuscript](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/paper.pdf) · [Metadata source](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/README.md).
13. Wigderson and Zuiddam. *Asymptotic spectra: Theory, applications, and extensions*. Bulletin of the American Mathematical Society 63, 199–331 (2026, 02-18). [DOI](https://doi.org/10.1090/bull/1880).
14. Vrana and Zuiddam. *The asymptotic spectrum of tensors is connected*. arXiv preprint (2026, 11-25), arXiv:2611.34664. [arXiv](https://arxiv.org/abs/2611.34664).
15. OpenAI. *Paths, trees and grids separate Valiant's hierarchy*. OpenAI Math Release preprint (2026, 11-24). [Pinned manuscript](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Paths-trees-and-grids-separate-Valiants-hierarchy-November-24-2026/paper.pdf) · [Metadata source](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Paths-trees-and-grids-separate-Valiants-hierarchy-November-24-2026/README.md).
16. Markov and Shi. *Simulating Quantum Computation by Contracting Tensor Networks*. SIAM Journal on Computing 38, 963–981 (2008). [DOI](https://doi.org/10.1137/050644756).
17. Gray and Kourtis. *Hyper-optimized tensor network contraction*. Quantum 5, 410 (2021). [DOI](https://doi.org/10.22331/q-2021-03-15-410).
18. Geerts et al.. *Unifying and Extending Strong Simulation of Quantum Circuits*. arXiv preprint (2026, 09-30), arXiv:2610.00547. [arXiv](https://arxiv.org/abs/2610.00547).
19. Liu et al.. *ArcTN: Efficient Tensor-Network Contraction Planning for Quantum Circuit Simulation*. arXiv preprint (2026, 10-22), arXiv:2610.31554. [arXiv](https://arxiv.org/abs/2610.31554).
20. Tornow et al.. *qTPU: Hybrid Tensor Networks for Quantum-Classical Acceleration*. 20th USENIX Symposium on Operating Systems Design and Implementation (OSDI 26), 2367–2388 (2026, 07). [Source](https://www.usenix.org/conference/osdi26/presentation/tornow).
21. Piveteau et al.. *Circuit cutting with classical side information*. Physical Review Research 7, 033063 (2025, 07-15). [DOI](https://doi.org/10.1103/38mx-36k6).
22. Gomes dos Santos et al.. *Factoring some integers using Shor’s algorithm on real quantum hardware*. Scientific Reports 16, 34537 (2026, 10-09). [DOI](https://doi.org/10.1038/s41598-026-69823-6) · [Metadata source](https://www.nature.com/articles/s41598-026-69823-6).
23. Li et al.. *Experimental demonstration of Shor’s algorithm for factoring N=21 on Tianyan-176 superconducting processor via Fredkin gate synthesis*. IEICE Electronics Express 23, 20260366 (2026, 09-18). [DOI](https://doi.org/10.1587/elex.23.20260366) · [Metadata source](https://www.jstage.jst.go.jp/article/elex/advpub/0/advpub_23.20260366/_article).
24. Wu et al.. *Demonstrating advantages of dynamic quantum circuits on a hybrid superconducting qubit-cavity processor*. arXiv preprint (2026, 08-05), arXiv:2608.04780. [arXiv](https://arxiv.org/abs/2608.04780).
25. Markidis et al.. *Theory-Informed Quantum Error Mitigation for Shor Order Finding with Fourier Neural Operators*. arXiv preprint (2026, 11-24), arXiv:2611.32923. [arXiv](https://arxiv.org/abs/2611.32923).
26. Shirgure et al.. *Characterizing and Benchmarking Dynamic Quantum Circuits*. arXiv preprint (2026, 04-03), arXiv:2604.03360. [arXiv](https://arxiv.org/abs/2604.03360).
27. Hothem et al.. *Measuring error rates of mid-circuit measurements*. Nature Communications 16, 5761 (2025, 07-01). [DOI](https://doi.org/10.1038/s41467-025-60923-x) · [Metadata source](https://www.nature.com/articles/s41467-025-60923-x).
28. Koh et al.. *Readout Error Mitigation for Mid-Circuit Measurements and Feedforward*. PRX Quantum 7, 010317 (2026, 01-26). [DOI](https://doi.org/10.1103/cj89-4h5t).
29. Pollock et al.. *Operational Markov Condition for Quantum Processes*. Physical Review Letters 120, 040405 (2018). [DOI](https://doi.org/10.1103/PhysRevLett.120.040405).
30. Jørgensen and Pollock. *Exploiting the Causal Tensor Network Structure of Quantum Processes to Efficiently Simulate Non-Markovian Path Integrals*. Physical Review Letters 123, 240602 (2019). [DOI](https://doi.org/10.1103/PhysRevLett.123.240602).
31. Ekerå. *On the Success Probability of Quantum Order Finding*. ACM Transactions on Quantum Computing 5(2), Article 11 (2024). [DOI](https://doi.org/10.1145/3655026) · [Metadata source](https://kth.diva-portal.org/smash/person.jsf?faces-redirect=true&language=sv&pid=authority-person%3A79831&searchType=LIST_LATEST).
32. OpenAI. *Exact Fourier certificates for complex Hadamard matrices of order six*. OpenAI Math Release preprint (2026, 09-24). [Pinned manuscript](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Exact-Fourier-certificates-for-complex-Hadamard-matrices-of-order-six-September-24-2026/Exact-Fourier-certificates-for-complex-Hadamard-matrices-of-order-six-September-24-2026.pdf) · [Metadata source](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Exact-Fourier-certificates-for-complex-Hadamard-matrices-of-order-six-September-24-2026/README.md).
33. Egan et al.. *Recent progress in the construction of Hadamard matrices*. arXiv preprint (2026, 10-19), arXiv:2610.27175. [arXiv](https://arxiv.org/abs/2610.27175).
34. OpenAI. *The circulant Hadamard conjecture*. OpenAI Math Release preprint (2026, 09-23). [Pinned manuscript](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-circulant-Hadamard-conjecture-September-23-2026/paper.pdf) · [Metadata source](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-circulant-Hadamard-conjecture-September-23-2026/README.md).
35. Strassen. *The asymptotic spectrum of tensors*. Journal für die reine und angewandte Mathematik 384, 102–152 (1988). [DOI](https://doi.org/10.1515/crll.1988.384.102).
