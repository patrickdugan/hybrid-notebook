# The Hybrid Notebook: Benchmarking a New Paradigm of Classical-Quantum Computing Through Tensor Geometry-Inspired Shor Experiments

**Working manuscript v0.5 | December 13, 2026**

Author order, affiliations, contribution, funding and AI-assistance declarations require human review. This paper introduces the Hybrid Notebook as a research architecture and uses finite Shor-style order-finding and generic spectator experiments as its first benchmark campaign. The reported experimental evidence stands independently of unresolved mathematical conjectures. Original hardware source snapshot: `e208b65c4d676e5836b2d84ebba7a02b23ccf989`. Exploratory parity-sector hardware source: `ebd39732b7a7f5dca4d64fd760919ba80f154dc3`.

## Abstract

The Hybrid Notebook is a research architecture in which persistent classical records link certified finite representations, retained quantum states, compilation and empirical validation. We study how quantum register width can be reduced while preserving a specified ideal computation and evaluating its physical performance. For a public finite order-finding fixture with modulus 7, base 2 and four counting bits, an invariant-parity-sector encoding reduces the work register from three to two qubits. Combined with two-bit counting-register recycling, it gives a four-active-site circuit with the same ideal four-bit output distribution as a seven-site coherent circuit. Matched native compilation reduces CZ count from 169 to 103. In a one-job exploratory IBM Fez pilot with 448 algorithm shots per design, the four-site circuit achieved 37.28% raw acceptance (simultaneous 95% interval 28.78–45.77%), versus 23.88% for the seven-site comparator. The four-site lower bound exceeds the 25% uniform reference; all pairwise recovery intervals include zero. An earlier registered seven-to-five-site recycling pilot failed its advancement gate. A separate structural-synthesis experiment improved observed acceptance from 19.43% to 33.74%. We also derive a prefix-resolved spectral diagnostic of ideal continuation and verify a lower-cost readout factorization offline. Matched-exposure Ramsey measurements resolve transverse spectator response, with magnitude loss unresolved. The six hardware studies comprise 72,704 shots across eight jobs and 36 finalized billed QPU seconds, including controls. This finite evidence supports physical feasibility of the encoded design and motivates prospective replication; it establishes no general factoring advantage. A separate CPU-only appendix derives sharp fidelity-identification bounds for stipulated generic bipartite observables and documents a negative finite-shot certification result. It does not establish distributed quantum resource savings.

## 1. Introduction

Mid-circuit measurement and feedforward are established quantum-computing tools. The semiclassical Fourier transform [1], register economy [2], and previous theoretical and experimental work on Shor's algorithm [3,4] motivate dynamic circuits. We study a deliberately small instance of order finding and generic spectator diagnostics. Our principal experimental question is how much coherent quantum width is needed for a specified finite output distribution, and how the resulting circuit performs on hardware. We distinguish ideal distribution agreement, compiled resource geometry, physical recovery and matched-schedule calibration. The invariant-sector and recycling constructions supply a concrete finite example of the notebook's use of persistent classical information.

A classical record can persist after measurement. This makes a hybrid notebook useful for storing finite contractions, error certificates, distributions and execution receipts. The retained quantum information has a separate lifetime including waiting, readout, reset and feedback. We record active sites, native counts, depth, recovery, scheduler duration and finalized QPU charges separately.

OpenAI's Euclidean tensor-price framework [5] motivates distinguishing interface geometry from the cost of implementing it. The finite probability matrices and response vectors used here are classical representations of specified experiments. Algebraic spectral prices are not device duration, host memory or a measured complexity separation. The companion Strategy IX work concerns certified finite observables and reusable contractions. Its conjectural and asymptotic claims are outside this experimental argument.


### The Hybrid Notebook as a research architecture

The notebook's classical side retains verified finite computations and experiment records so that subsequent decisions can use earlier evidence. Its quantum side supplies measurements of explicitly specified circuits. A proposed interface selects which information to retain, which computation to perform, and which measurements to request, subject to the accuracy and resource constraints of the particular task. Tensor geometry motivates the study of structured representations and interfaces; it does not itself certify the cost of a hardware implementation.

This architecture suggests a broader experimental program in which one accounts for reusable classical work, the cost of acquiring quantum evidence, the lifetime of any coherent state that must be retained, and the uncertainty of the resulting decision. The present Shor-style benchmark tests selected components of that program. The experimental campaign supports the resource and identification claims recorded in the ledger; broader superiority of the proposed computing paradigm remains a research objective.


### Related work and positioning of the benchmark

**Tensor geometry and exact classical computation.** Strassen's asymptotic spectrum [35] and the survey of Wigderson and Zuiddam [13] provide the algebraic setting. The November 24, 2026 OpenAI preprint [5], Theorem 1.1, assigns a distance-based price to a shared bit at two placed sites in a real Hilbert space and extends this to finite collections using normalized mean width of their convex hull. This is the principal mathematical motivation for studying representation structure and interface cost in the Hybrid Notebook. The companion release reports a logarithmic exponent for classical finite Fourier transforms [11], a square matrix-multiplication exponent [12], and arithmetic hierarchy separations associated with graph geometries [15]. The Fourier result concerns binary linear gates over suitable fields, a different model from native quantum gate sequences. Vrana and Zuiddam's November 25 preprint [14] reports path-connectedness of the asymptotic spectrum of complex tensors of fixed order at least three. We cite these results in their authors' stated scope. The manuscript does not reprove them or establish a mapping from algebraic spectral prices to experimental resource costs.

**Representations and hybrid architectures.** Markov and Shi [16] connect tensor-network simulation complexity to circuit-graph treewidth. Gray and Kourtis [17] address contraction planning, and the recent Geerts et al. [18] and ArcTN [19] preprints study representation-aware simulation and the cost of planning and executing contractions. These give context to the notebook's companion finite-contraction program, including reusable records, finite separator representations and charged preparation. The closest architectural comparator is qTPU [20], which proposes an integrated hybrid tensor-network abstraction, compiler and runtime and reports experiments across heterogeneous devices. The Hybrid Notebook emphasizes persistence of certified computations and empirical evidence, decision gates, and the cost of quantum evidence acquisition. A matched evaluation against qTPU has not been conducted, so these experiments cannot establish general architectural priority or superiority. Circuit cutting with classical side information [21] further motivates charging interface costs. The recycling experiments preserve a retained quantum state within a shot, a distinct setting from reconstructing results from independent cut circuits.

**Recent order-finding benchmarks and classical inference.** Gomes dos Santos et al. [22] report structured-instance order-finding measurements on IBM superconducting processors with explicit controlled arithmetic, checkpoint verification and compiled resource counts. Li et al. [23] provide a recent small-instance compiled synthesis experiment, while Wu et al. [24] report dynamic-circuit demonstrations on a hybrid superconducting qubit-cavity processor. These establish related prior work on arithmetic structure, topology and reuse. Our prime toy and fixed raw acceptance event have a narrower scope; the devices, circuit families and metrics differ and do not support a cross-paper performance ranking. Markidis et al. [25] report theory-informed classical inference from noisy distributions using Fourier neural operators. This is particularly relevant to our negative calibration-transfer results, although their method was not implemented in our study. Ekerå's analysis [31] reinforces the need to specify the recovery rule when comparing order-finding studies; its theoretical guarantees are distinct from our fixed-bin metric.

**Dynamic circuits, spectator response and temporal information.** The dynamarq preprint of Shirgure et al. [26] investigates application-level metrics and feature-based prediction for dynamic circuits. Our campaign uses narrower frozen estimands with scheduler-audited diagnostic sequences. Hothem et al. [27] investigate mid-circuit measurement errors through quantum-instrument randomized benchmarking and report spectator disturbance; Hashim et al. [6] discuss potential sources of measurement-induced spectator dephasing. Koh et al. [28] study readout-error mitigation for feedforward under stated channel assumptions. Our Ramsey controls measure exposure and aggregate response; they do not isolate a microscopic process or assess these mitigation methods. The operational treatment of process memory [29] and the causal tensor-network representation of multitime processes [30] also motivate preserving temporal evidence in a notebook. Our classical feedback fits and single-time Ramsey vectors cannot identify such a multitime process.

**Connection to the Hadamard and certified-contraction portfolio.** OpenAI's preprint on exact Fourier certificates for complex Hadamard matrices of order six [32] illustrates finite algebraic verification methodology. Its circulant Hadamard paper [34] concerns a restricted conjecture. The October construction survey of Egan et al. [33] addresses the wider existence problem and remaining open orders. These belong in the companion certificate research; the order-finding and Ramsey evidence of the present paper is independent of their mathematical conclusions. The [portfolio literature map](LITERATURE_MAP.md) records the connections and boundaries, and [literature.json](literature.json) records bibliographic source provenance.


## 2. Methods

### Finite fixture and comparisons

The algorithm studies use the public prime toy modulus 7, base 2, four counting bits and order 3. The ideal accepted-order probability is 0.57676775; the uniform four-bit reference has accepted probability 0.25. The acceptance event was fixed before hardware execution and all shots remain in the denominator. This is elementary order finding, with no composite factorization result.

The initial study compares two exact synthesis routes having identical ideal output distributions. Dense-unitary synthesis is the generic baseline; a certified structural representation applies to the special-form fixture. This comparator is limited relative to optimized general arithmetic. Two approximate alternatives failed CPU acceptance gates and were never submitted. Reported native metrics describe the frozen compiled artifacts; routing and measurement maps remain potential confounders.

The recycling pilot compares four counting-register widths. Its advancement gate requires at least 15% active-site reduction, lower confidence bounds on coherent and five-site recovery above the uniform reference, a lower contrast endpoint of at least -7.5 percentage points, and passing basic deterministic feedback controls. Those controls probe the classical feedback path and its measured output; they do not characterize the full quantum channel.

### Certified invariant-sector representation

For the specified finite permutation U, acting as multiplication by 2 modulo 7 on words 0 through 6 and fixing word 7, the action is a cyclic rotation of the three binary coordinates. Write the bits of a work word as x0, x1, x2, with x0 least significant. Over the binary field, introduce the invertible coordinates

\[
q_0=x_1+x_2,\quad q_1=x_0+x_1,\quad p=x_0+x_1+x_2 .
\]

All additions here are modulo two. The parity coordinate p is invariant and the induced permutation on (q0,q1) is independent of p. On the fixed odd sector, the words 1, 2, 4 and 7 map to quotient labels 2, 3, 1 and 0 respectively. Let E be the isometric embedding of this four-dimensional quotient into the odd sector of the full work space, and V the induced permutation. Then

\[
UE=EV .
\]

The equality extends to each controlled power and its composition with counting-register gates. Measurement and conditional updates of the counting register preserve the intertwiner, including the outcome probabilities of the block-two instrument. The initial work state is prepared directly in encoded coordinates, so the invariant parity wire need not be allocated. The encoded space represents the entire specified odd sector, including the fixed word 7. Opposite-parity words have the same quotient label; errors that leave the odd sector fall outside the equivalence guarantee.

The public multiplication table determines this finite construction; no supplied order is needed to generate the quotient, and the known order defines the benchmark acceptance event. The [logical and native audit](https://github.com/patrickdugan/hybrid-notebook/tree/d871f74622408f5b3c537beb20989e2311a6d4a8/paper/finite_order_finding/application_benchmarks/direct_acceptance) checks 576 controlled-basis/intertwiner entries and 2,112 paired probability entries; the separately compiled comparison checks 4,608 matrix/probability entries. This is a special-form invariant-sector reduction, in combination with established semiclassical Fourier readout [1,2]. General modular multiplication can lack this symmetry.

### Uniform-448 exploratory physical pilot

HYBRID-SHOR-PILOT-01 compares four uncorrected designs on the same finite fixture: full and encoded work registers, each with either four coherent counting wires or two recycled counting wires. It retains the original all-shot acceptance event, bins 5, 6, 10 and 11. Historical-topology native compilation uses the same Qiskit version and frozen selection rule for all four arms. The actual Fez packet preserves these circuit fingerprints, physical mappings and order. The planned mixed-shot acquisition was amended before submission to a uniform 448 shots for each of 16 PUBs: four algorithm PUBs, eight basic controls and four mixed-prefix phase controls. The [frozen execution report](https://github.com/patrickdugan/hybrid-notebook/blob/ebd39732b7a7f5dca4d64fd760919ba80f154dc3/paper/finite_order_finding/application_benchmarks/nine_second_pilot/UNIFORM_448.md) records all changes, local serialization checks and the final provider receipts.

The controls exercise mapped endpoint measurements and selected reset/conditional operations. The mixed-prefix diagnostics cover the actual conditional phase operands and angles. They omit work-register evolution and cannot certify identical physical context or a complete readout channel. For this exploratory pilot the frozen family contains all sixteen bounded success rates, with a common simultaneous 95% Hoeffding halfwidth of sqrt(log(32/0.05)/(2*448)) = 0.0849203. Pairwise recovery intervals are obtained by subtracting the corresponding simultaneous rate rectangles. Point control agreement above 90% is a descriptive quality screen. All outcomes enter the denominator. The original recycling gate is unchanged; the new study was registered as exploratory and supplies no prospective noninferiority decision.

### Calibration series

TG05 compares static and conditional phase sequences with common measurement/reset preparation and X or Y readout. TG07 changes the preparation timing of an independent spectator: early preparation exposes it during the intermediate operations and late preparation supplies a short-exposure reference. Provider timing verifies the intended order.

TG08 measures both quadratures at matched gaps. Every early spectator gap is 1,024 backend cycles and every late gap is zero. The backend cycle of 4 ns was corroborated by archived timing and calibration comparisons and a live receipt. The gap is measured from the end of the first spectator SX to the start of the second. It describes the implemented schedule, not a physical coherence time. The spectator is unentangled in the intended circuit. Related superconducting experiments have documented spectator disturbance from mid-circuit measurements [6], and Ramsey measurements are a standard means of studying phase and envelope behavior [7].

### Statistical protocol

Report raw binary acceptance proportions and signed (+1/-1) calibration means, equally weighted across the declared commands. Confidence statements are conditional on independent bounded shots. We use Hoeffding's inequality [8] with the original Bonferroni family sizes. Coverage is within each study; no simultaneous guarantee across the adaptive campaign is asserted. Drift and shot dependence can invalidate nominal coverage.

For TG08, write L=(X_l,Y_l) and E=(X_e,Y_e) for effective late and early aggregate vectors. Eight signed means span two modes, two timings and two axes, each using two 256-shot PUBs. The simultaneous component halfwidth is sqrt(log(16/0.05)/256)=0.150108. Clip component intervals to [-1,1] to form rectangles. The norm interval runs from the closest point in the rectangle to the farthest corner. Subtract the early norm interval from the late interval for aggregate norm loss. Bound the transverse response X_l Y_e - Y_l X_e by product-interval arithmetic using the same rectangles. The derived intervals follow from the same component-coverage event. A transverse interval excluding zero establishes noncollinearity; a positive lower norm-loss endpoint establishes magnitude loss. The point relative angle is atan2 of cross product and dot product. Separate-circuit quadratures require comparable ensembles for effective vector interpretation. The original conservative projection can extend above unit norm.

### Accounting

We preserve frozen registries, raw uncorrected counts, provider input checks, hashes, finalized billing and available scheduler traces. IBM scheduler timing and workload charge are distinct [9,10]. Each completed job is counted once, including controls and mixed-arm jobs. No per-arm billed-time estimate is available.

Conservative pre-submission dynamic timing bounds were unavailable for the dynamic pilot and later calibrations. Individual timing overrides were explicitly authorized. TG05 changed its shot count from 512 to 2,048 per PUB before submission, retaining the original contrasts at the actual sample size. Its 11-second charge met the amended cap, leaving the allocation one second below the earlier reserve. TG07/08 operated under a separately approved 64-second reserve. Realized billing within a cap does not retrospectively establish a conservative preflight bound. For the new pilot, the account reported nine seconds available. The provider offered no dry-run charge estimate; the account holder explicitly accepted the remaining billing uncertainty and authorized a single submission with an eight-second requested runtime limit. The completed job had one provider chunk, with all sixteen scheduler traces and stored parameters verified. Final billing was four seconds and the reported remaining allocation was five seconds. These are historical receipts, not a live balance or a prospective upper bound on charge.

## 3. Results

<!-- BEGIN EVIDENCE TABLES -->
### Table 1. Hardware campaign, including controls

| Study | Jobs | Shots | Billed QPU s | Study result |
|---|---:|---:|---:|---|
| SHOR-01 | 2 | 8192 | 6 | Synthesis comparison passes |
| TG-SHOR-04 | 2 | 12288 | 8 | Recycling advancement fails |
| TG-SHOR-05 | 1 | 32768 | 11 | Both aggregate contrasts unresolved |
| TG-SHOR-07 | 1 | 8192 | 4 | Both X exposure losses resolved |
| TG-SHOR-08 | 1 | 4096 | 3 | Both transverse responses resolved; norm loss unresolved |
| HYBRID-SHOR-PILOT-01 | 1 | 7168 | 4 | Exploratory width comparison; relative recovery unresolved |
| **Total** | **8** | **72704** | **36** | Selected campaign only |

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
### Table 5. Exploratory parity-sector pilot on IBM Fez (uniform 448 shots)

| Arm | Active sites | Native CZ | Accepted / 448 | Recovery | Simultaneous 95% interval | TV to ideal |
|---|---:|---:|---:|---:|---|---:|
| Full coherent | 7 | 169 | 107 | 23.88% | [15.39%, 32.38%] | 0.5154 |
| Sector coherent | 6 | 129 | 125 | 27.90% | [19.41%, 36.39%] | 0.4682 |
| Full block-two | 5 | 140 | 158 | 35.27% | [26.78%, 43.76%] | 0.3457 |
| Sector block-two | 4 | 103 | 167 | 37.28% | [28.78%, 45.77%] | 0.3530 |

<!-- END EVIDENCE TABLES -->

### Structural synthesis and recycling

The structured arm improves raw recovery by 14.31 percentage points (simultaneous interval [9.47,19.14]). Both job-level differences favor the structured arm. This supports the finite comparison against the specified baseline, without assigning the recovery difference solely to native gate count.

The five-site candidate's difference relative to the seven-site reference is -4.49 points (interval [-9.74,+0.75]). Its lower recovery bound of 24.61% falls below 25%, and the lower contrast endpoint misses the -7.5-point margin. The width and basic control gates pass. The registered advancement decision remains false. The five-site distribution is descriptively closer to ideal in TV, illustrating that a fixed acceptance event and distribution fidelity can behave differently. No isolated arm runtime improvement is measured.

### Physical qubit economy in the parity-sector pilot

The encoded block-two circuit physically executed on four active Fez sites, with 103 native CZ operations versus 169 for the matched seven-site coherent comparator (Table 5). This represents 42.86% fewer active sites and 39.05% fewer CZ operations. Its raw recovery was 167/448 (37.28%) versus 107/448 (23.88%), a difference of +13.39 percentage points with simultaneous rectangle interval [-3.59, +30.38] points. The four- and five-site lower raw acceptance bounds exceed the uniform 25% reference. All six pairwise intervals include zero. The four-site design has the highest observed recovery, while the five-site design has the smallest TV to the exact ideal distribution.

All twelve controls exceeded 90% point agreement (419–445 exact outcomes of 448); only one simultaneous lower bound exceeds 90%. The study uses one job on one device, and the mappings, routing and schedules differ by design. Its four-site circuit uses two encoded work wires and two recycled counting wires, distinct from the previous four-site single-count-wire recycle1 circuit. The original seven-to-five-site recycling advancement failure remains on record. The new result establishes physical execution of the finite encoded design and a raw acceptance bound above uniform, with the relative recovery unresolved.

The two-by-two design permits descriptive contrasts: encoding changes recovery by +4.02 points within the coherent arms and +2.01 within the recycled arms; recycling changes it by +11.38 within full-register arms and +9.38 within encoded arms. The difference of differences is -2.01 points. These are arithmetic summaries of one exploratory acquisition with physical implementation differences, not isolated causal effects. Replication across acquisition windows and matched mappings is needed before a confirmatory factorial conclusion.

### Retained classical information and a sufficient boundary diagnostic

Let j denote the recorded two-bit prefix after the first block, with subnormalized retained work state rho_j. For the ideal second-block instrument let L_(k|j) be its conditional Kraus operator. In the specified finite fixture each L is a polynomial in the same work permutation U. Define the acceptance effect

\[
A_j=\sum_{k:\,j+4k\in\{5,6,10,11\}}L_{k|j}^{\dagger}L_{k|j}.
\]

The complete instrument implies 0 <= A_j <= I. Its ideal continuation acceptance equals the sum over j of Tr(A_j rho_j). The A_j are polynomials in U and its adjoint, so they share a spectral basis. This yields a single-setting work measurement whose outcome and stored prefix give a bounded classical score with exactly that expectation. Measuring the full spectral space also supplies the indicator for leakage outside the one-excitation orbit. Discarding the prefix cancels the three orbit-pair coherences in the ideal ensemble, while their prefix-resolved Euclidean norms are 1/sqrt(8), 1/sqrt(8) and 1/4. The persistent classical prefix carries information needed to interpret the remaining quantum state.

The [boundary audit](https://github.com/patrickdugan/hybrid-notebook/tree/1f06fd1545aeda6e810051e6d517f3e34381b014/paper/finite_order_finding/application_benchmarks/boundary) and [factorized readout](https://github.com/patrickdugan/hybrid-notebook/tree/2eb9cffc9fcbd16c7ba3dc05b89555e2de1a72c2/paper/finite_order_finding/application_benchmarks/spectral_factor) verify the measurement over the full eight-state space. The binary parity/difference encoder followed by a two-qubit Fourier block reduces the isolated historical native readout from 37 CZ to 8 with an edge-constrained encoder. A distinct three-CX encoder minimizes the integrated diagnostic on the tested roster, reducing the compact-corrected five-wire circuit from 107 to 79 CZ. The measurement certifies an ideal-continuation score under the stated model; its physical readout and subsequent noisy work dynamics remain unmeasured. The separate [synthetic readout-calibration audit](https://github.com/patrickdugan/hybrid-notebook/tree/04737e5d82a383ec0883735625f01b7668f3209a/paper/finite_order_finding/application_benchmarks/readout_calibration) found the affordable uniform-label certification gate failed. We therefore use the raw observed application endpoint for the physical pilot. See [Supplementary evidence](SUPPLEMENT.md) for phase-correction hypotheses and acquisition limits.

### Calibration transfer and identification

The retrospective copy-chain model predicts deterministic feedback errors better than independent marginals, but simple transfer to the actual order-finding distribution fails. TG05 leaves both aggregate X/Y contrasts unresolved. Prefix-specific and calibrated mixture fits fail to beat the smoothed empirical comparator on the retrospective windows. A stochastic-channel completion argument shows why endpoint controls alone cannot identify latent acceptance. Detailed figures and the exact ambiguity witness are retained in [Supplementary evidence](SUPPLEMENT.md).

### Spectator exposure

TG07 resolves large negative X differences in both paths. Minimum prefix agreement is 97.66%, and late means are near one. Static early gaps average 851 cycles versus 1,022.5 dynamic. Projecting the simultaneous bounds gives the extra dynamic exposure contrast -0.10645 with interval [-0.29147,+0.07858]. Its additional penalty remains unresolved, and exposure duration confounds the comparison. X-only data leave orientation and magnitude ambiguous.

TG08 removes the observed pulse-gap disparity. The static late vector is (0.99609,-0.03516) and the early vector is (0.36328,-0.65625). Dynamic late is (0.98828,-0.08203) and early is (0.37891,-0.69531). Both transverse-response intervals exclude zero in the same direction. Relative-angle point estimates are -59.01 and -56.67 degrees. The norm-loss intervals include zero; the derived extra dynamic norm-loss interval [-0.62694,+0.54526] includes zero as well. Equal gaps establish the schedule but do not establish identical operation context. The experiment lacks an exposure-matched idle-only control and a duration sweep. It cannot distinguish frequency offset, readout crosstalk, preparation effects, phase kicks, heterogeneous phases or relaxation, nor identify the entangled work-register response.

### Compact endpoint models and ambiguity

Compact complex endpoint fits fail to improve on the direct training average in held-out command and mode comparisons. Distinct passive response laws agree at the observed exposure endpoint and disagree away from it; phase mixtures and attenuation can also share the same observed vector. The [supplement](SUPPLEMENT.md) retains the original fitted values, counterexamples and limitations. The matched spectator response does not calibrate a physical phase correction for the retained work state.

## 4. Classical finite-interface controls

TG01's synthetic periodic Fourier dictionary has exact ranks 9 and 30 at two tested resolutions, with 2,400 direct DFT comparisons. Its adaptive two-stage sampling fails to beat the fixed 48-shot comparator on the tested proxy. TG02 verifies ideal blockwise/full distribution agreement in 390 finite cases (149,760 probability entries, maximum TV residual below 5.54e-13). Independent latent refresh is a negative control. These distribution checks do not establish that independent quantum jobs preserve state.

TG03's compact CPU score reduction improves on its original implementation but remains slower than the strongest matched NumPy baseline. At batch 2,048 the BF16 compact timings are 0.447 ms versus 0.214 ms (periodic) and 6.788 ms versus 2.034 ms (generic dense). No TPU timing was measured. Numerical controls pass; the CPU performance gate fails. A compact classical representation alone does not establish end-to-end efficiency. Subsequent [exact summary-interface experiments](https://github.com/patrickdugan/hybrid-notebook/tree/a96b39812f82ae89b77569c8549423c223bf2a10/paper/finite_order_finding/application_benchmarks/six_stage) reduce Q64 histogram transport from 512 raw int64 bytes to 72 rank-coordinate bytes for the declared summary, while a direct summary uses 96 bytes. Ordinary CPU FFT and cached-result baselines remain strong. A [local paced socket comparison](https://github.com/patrickdugan/hybrid-notebook/tree/dadaefd0bcd3bbcbf05be74b2c575c56dc9dd378/paper/finite_order_finding/application_benchmarks/followup) shows a 19.82% descriptive summary-only transfer-time reduction against the direct summary, but the combined warm target fails. Full distribution fidelity and unforeseen queries still require the appropriate additional information.

## 5. Discussion and limitations

The principal architectural result is finite qubit economy under an explicit representation contract. Structural synthesis improves observed recovery in the first comparison, while the original recycling study fails its registered performance gate. The new parity-sector construction proves ideal equivalence on the fixed sector and physically executes the four-wire design. Its measured acceptance clears the uniform reference under the frozen interval family, and its comparative performance remains uncertain. The notebook's prefix-conditioned spectral representation clarifies the information needed at the dynamic boundary. The existing spectator and readout-calibration work motivates physical qualification of that representation.

Limitations include the tiny special-form public instance, the dense-unitary comparator in SHOR-01, one-device acquisition, a single new factorial job, differences in routes and measurement maps, possible shot dependence and drift, and an unentangled spectator. The parity code assumes the specified invariant sector; parity-changing errors and general modular arithmetic need separate treatment. The ideal spectral witness and synthetic phase interventions are not measured mitigation results. Timing overrides, denominator amendments and realized billing remain visible in the evidence record. The reported resource counts refer to the compiled and executed finite circuits. No per-arm billed-time reduction, general factoring speedup, cryptographic-scale inference, physical detuning or T2, TPU throughput advantage or complexity separation follows from these experiments. The paper's conclusions require no further QPU use.

## 6. Conclusion

The Hybrid Notebook supplies a finite experimental framework for composing certified representations, persistent classical side information and quantum measurements. On the public order-finding fixture, exact invariant-sector encoding and within-shot recycling reduce seven active sites to four and the matched native CZ count from 169 to 103. The new four-site Fez pilot reaches 37.28% raw acceptance, with a simultaneous lower bound above uniform and unresolved pairwise recovery contrasts. The prior registered recycling failure and the calibration-transfer limitations motivate prospective replication. The independently verified synthesis improvement, representation identities and matched-exposure spectator results provide complementary evidence. Together they establish a scoped starting point for investigating quantum resource economy in broader hybrid workloads.

## Appendix A. Distributed coherent boundaries and classical records (CPU-only)

Khattar, Zalcman, Ekerå, Babbush and Gidney, [arXiv:2612.13694v1](https://arxiv.org/abs/2612.13694v1) (8 December 2026), motivate distinguishing distributed computation latency from local coherent register width. The present appendix examines a narrower information-interface question on generic bipartite states. It does not implement the paper's discrete-logarithm construction, simulate distributed arithmetic, or infer cryptographic resource requirements.

For two parties A and B with m sites each (m = 1,...,6), compare a product of local GHZ states, a single shared GHZ state, and a product of m Bell pairs crossing the partition. The equal-coefficient Schmidt ranks R are 1, 2 and 2^m respectively. Supply the exact state as a mathematical input; its preparation, distribution, communication latency, ancilla costs and error correction are outside the experiment.

Define the classical-record surrogate by dephasing the shared Schmidt label and retaining the conditional local states. For a flat Schmidt spectrum, the pure reference and the surrogate are

    |psi> = R^(-1/2) sum_j |a_j>|b_j>
    rho_record = R^(-1) sum_j |a_j b_j><a_j b_j|.

The two reduced density matrices are unchanged by orthogonality, and the computational-basis distributions coincide for these fixtures. With squared Uhlmann fidelity (pure reference overlap), F = 1/R. The trace distance is 1 - 1/R: in the R-dimensional correlated support, the difference has eigenvalues 1 - 1/R (once) and -1/R (R - 1 times). This tests a particular dephasing substitution, not an arbitrary distributed measurement estimator. The initial entropy across this partition is log2(R) ebits. These quantities are information diagnostics, not a physical resource ledger.

### Appendix Table A1. Twelve-site boundary audit

| Family | Sites per party | Schmidt rank | Entropy (ebits) | Fidelity | All-X total variation | All-Z total variation |
|---|---:|---:|---:|---:|---:|---:|
| Product of local GHZ states | 6 | 1 | 0 | 1 | 0 | 0 |
| Shared GHZ | 6 | 2 | 1 | 0.5 | 0.5 | 0 |
| Crossing Bell pairs | 6 | 64 | 6 | 0.015625 | 0.984375 | 0 |

The [executable audit](distributed_boundary/audit.mjs) independently sums real and imaginary integer amplitudes and evaluates closed-form parity probabilities for six fixed X/Y measurement patterns and a computational-basis control, across 18 family-size cases. For the coherent and dephased distributions, 229,320 outcome comparisons, 252 normalization checks, and 32,760 reduced-matrix entry comparisons pass exactly. Repeated patterns at the smallest size are counted as executed, not as distinct settings. Two executions of the same JavaScript implementation reproduce the [receipt](distributed_boundary/receipt.json) byte-for-byte. Run from the paper directory:

    node distributed_boundary/audit.mjs > /tmp/distributed-boundary.json
    cmp /tmp/distributed-boundary.json distributed_boundary/receipt.json

The all-X distributions attain the trace distance in each fixture. The fully local product is an exact positive control. The shared states show that even exact local marginals and one matching global basis do not certify coherent continuation. A classical description may reproduce the chosen observables; that possibility does not establish preservation of a live quantum state or efficient execution of an arbitrary continuation. The supplied entanglement, preparation cost and actual network operations remain unmeasured. This appendix leaves the six-study hardware campaign and its decisions unchanged, with zero new QPU seconds.


### A.2 Nonuniform Schmidt spectra and sparse coherence witnesses

Let p_i > 0 sum to one. For this extension the reference is the normalized pure state sum_i sqrt(p_i)|a_i b_i>. Restrict the comparison state to the same correlated support, with matrix entries sqrt(p_i p_j) C_ij, where C is a positive semidefinite correlation matrix with unit diagonal. This is a fixed-population, no-leakage hypothesis. All local marginals coincide. Uniform partial dephasing of strength lambda replaces C by (1-lambda)J + lambda I, so the squared fidelity is F = sum_ij p_i p_j Re(C_ij) = 1-lambda(1-sum_i p_i^2). In particular complete dephasing gives the reduced-state purity, which need not be close to the reciprocal rank.

There is also a sparse witness bound without assuming uniform dephasing. Fix a reference label 0 and define S = sum_i p_i (1-Re(C_0i)). Then

    2 p_0 S <= 1-F <= min(1, 2 S).

For the lower bound expand the fidelity loss as a sum of nonnegative ordered-pair contributions and retain only pairs containing label 0. For the upper bound take unit Gram vectors v_i for C and let mu = sum_i p_i v_i. The variance identity gives 1-F = sum_i p_i ||v_i-mu||^2 = sum_i p_i ||v_i-v_0||^2 - ||mu-v_0||^2 <= 2 S. The observable count is R-1 real coherence entries, versus R(R-1)/2 for the entire real off-diagonal matrix. This count is neither a count of physical measurement settings nor a shot-complexity bound. It can itself grow exponentially with subsystem width. It does not certify arbitrary leakage or population errors.

The [nonuniform audit](distributed_boundary/nonuniform_audit.mjs) uses ranks 2, 4, 8, 16, 32, 64; weights proportional to 1, i+1, or (R^2,1,...,1); and nine mixtures of ideal, complete or partial dephasing, phase flips and quadrature phases. Each matrix is constructed from convex combinations of phase Gram matrices and the identity. It checks exact integer coherence entries, Hermiticity, unit diagonals, two independent fidelity expressions (entry contraction and squared weighted phase sums), and witness inequalities. Integer products fit within JavaScript's exact safe-integer range for this roster. The deterministic [receipt](distributed_boundary/nonuniform_receipt.json) records 162 cases, 147,420 entry-magnitude checks, 147,420 Hermiticity checks, 3,402 diagonal checks, 162 fidelity equalities, 324 witness inequalities and 77 model checks. The two same-code executions in the initial CPU run agree byte-for-byte.

| Rank-64 spectrum | Fidelity at lambda=0.25 | Fidelity at lambda=1 | Star-certified infidelity interval at lambda=1 |
|---|---:|---:|---:|
| Uniform | 0.75390625 | 0.01562500 | [0.03076172, 1] |
| Ramp | 0.75516827 | 0.02067308 | [0.00096108, 1] |
| Concentrated | 0.99248434 | 0.96993736 | [0.02983683, 0.03029574] |

The intervals are deterministic bounds, not confidence intervals. A single (0,1) pair reports zero loss despite positive actual loss in 45 of the synthetic cases. In particular a uniform rank-64 reference with half its Schmidt labels phase-flipped is orthogonal to the reference while C_01 = 1. Both local marginals still agree. The complete star bound catches every zero-witness false pass in this roster, as also follows from the bound. It can be loose: for uniform rank-64 full dephasing the upper bound is trivial. The concentrated fixture gives a much tighter interval because its reference label carries almost all population. These are diagnostics of specified finite states, not evidence of an efficient arbitrary-state simulation, a hardware measurement protocol, or a cryptographic resource saving.

Reproduce from the manuscript directory:

    node distributed_boundary/nonuniform_audit.mjs > /tmp/nonuniform-boundary.json
    cmp /tmp/nonuniform-boundary.json distributed_boundary/nonuniform_receipt.json

The hardware campaign is unchanged. No physical device, network or credentials were used.


### A.3 Leakage and population drift: unconditional fidelity

The preceding witness assumes that the state has the reference populations. Here the target |psi> = sum_i sqrt(p_i)|a_i b_i> has p_i > 0 and sum_i p_i = 1. Let P project onto its correlated basis support, rho be a positive trace-one state, and s = Tr(P rho) the survival probability. If s = 0, the target overlap is zero. Otherwise write sigma = P rho P / s and q_i = sigma_ii. The q_i sum to one. On indices with q_i > 0, sigma_ij = sqrt(q_i q_j) C_ij, with C a positive semidefinite unit-diagonal Gram matrix. Zero-population rows and columns vanish by positivity. Off-support coherence makes no contribution to the target overlap because P|psi> = |psi>.

Define h = sum_i sqrt(p_i q_i), r_i = sqrt(p_i q_i)/h, and a reference index j with q_j > 0. The assumptions above ensure h > 0. Set S_r = sum_i r_i (1-Re(C_ji)), omitting indices of zero q_i. Then the squared fidelity with the full, unconditioned state obeys

    F = s h^2 sum_ik r_i r_k Re(C_ik)
    s h^2 max(0, 1-2 S_r) <= F <= s h^2 (1-2 r_j S_r) <= s h^2.

The identity follows by expanding <psi|rho|psi>. Apply the Gram-vector proof in A.2 to r rather than p for the two inequalities. The population-only ceiling s h^2 follows also by the triangle inequality for unit Gram vectors. Survival, target basis populations and conditional coherences are assumed known exactly; a single nonzero-population label suffices as the reference. These are deterministic state-fidelity bounds, not a finite-sampling or device calibration result.

The [leakage audit](distributed_boundary/leakage_audit.mjs) constructs generic density-state mixtures using positive integer target amplitudes, nonnegative integer comparison amplitudes and exact quarter-weight mixtures of phase Gram matrices. Population profiles include matched, reversed, shifted, missing first label and collapse to the final label. A scalar survival factor of 1, 3/4, 1/2 or 0 allocates the remaining probability to an orthogonal leakage level. The fixtures are block diagonal with respect to P; the analytical identity also applies when off-support coherences exist. The audit covers reference ranks 2, 8, 32, 64, three amplitude profiles, five population profiles, six phase models and four survival levels. Amplitude products and overlap numerators are safe integers for this roster, with BigInt cross-multiplication for comparisons of old and new denominators.

Across 1,440 cases the CPU audit checks 466,920 projected-entry Cauchy-Schwarz inequalities (before survival sweeps), 1,440 full trace ledgers, 1,440 independently accumulated fidelity equalities, 1,440 population ceilings and 1,440 corrected intervals. Every assertion passes. There are 360 zero-survival fixtures and 576 fixtures with zero entries in the stipulated comparison population profile; these counts overlap. When all comparison populations and survival are positive, the old A.2 expression can be evaluated numerically but its validity hypothesis need not hold. Of those 648 evaluations, 283 old lower bounds exceed the actual fidelity and eight old upper bounds fall below it; 92 old certificates report perfect fidelity despite positive loss. The last count is a subset of the lower-bound failures. This is a misuse control, not a counterexample to A.2 under its stated assumptions.

| Rank-64 synthetic disturbance | Survival | Actual squared fidelity | Corrected interval | Old interval |
|---|---:|---:|---:|---:|
| Flat, matched, ideal phase | 0.75 | 0.75 | [0.75, 0.75] | [1, 1] |
| Ramp amplitudes, reversed, ideal phase | 1 | 0.26176312 | [0.26176312, 0.26176312] | [1, 1] |
| Flat, missing first label, ideal phase | 1 | 0.984375 | [0.984375, 0.984375] | Undefined |
| Flat, single final label, ideal phase | 1 | 0.015625 | [0.015625, 0.015625] | Undefined |
| Concentrated, matched, fully dephased | 0.75 | 0.72745302 | [0.72727819, 0.72762238] | [0.96970426, 0.97016317] |

The concentrated amplitude profile is (R,1,...,1), so its probabilities coincide with the concentrated profile in A.2. The ramp here denotes amplitudes, with probabilities proportional to their squares. The old bounds in the last row describe conditional fidelity while the target of this extension is unconditional fidelity. Neither the exact interval nor the population-only ceiling substitutes for a physical measurement of survival or joint coherence.

Reproduce from the manuscript directory:

    node distributed_boundary/leakage_audit.mjs > /tmp/leakage-boundary.json
    cmp /tmp/leakage-boundary.json distributed_boundary/leakage_receipt.json

The [receipt](distributed_boundary/leakage_receipt.json) retains the scope, case accounting and selected examples. Two executions of the same CPU implementation agree byte-for-byte. No hardware, network, cryptographic computation or new resource estimate is involved. The existing six-study hardware evidence remains unchanged.


### A.4 Finite-shot confidence bounds and a negative certification result

Retain the generic pure target and correlated support of A.3. In this diagnostic the available measurements are stipulated ideal projective measurements on independent identical copies of an unknown positive trace-one state rho. Write a_i = sqrt(p_i), d_i = <i|rho|i> for the unconditional target-support populations, with |i> denoting the correlated basis vector. An additional population outcome records everything outside the support. Fix anchor 0 before acquisition, including when its population vanishes. For each i > 0 define c_i = 2 Re(<0|rho|i>), the expectation of the Hermitian observable |0><i| + |i><0|. Its outcomes are +1, -1, 0, with probabilities (d_0+d_i+c_i)/2, (d_0+d_i-c_i)/2, and 1-d_0-d_i. These are abstract joint observables; their physical compilation cost is unspecified.

Let T = sum_i a_i sqrt(d_i) and B = a_0 d_0 + sum_{i>0} a_i c_i/2. Positivity gives the two exact inequalities

    B^2/d_0 <= F <= T^2 - 2 sum_{i>0} a_0 a_i (sqrt(d_0 d_i)-c_i/2),

when d_0 > 0. The lower inequality follows by Cauchy-Schwarz in the positive semidefinite form induced by rho. For d_0 = 0 use lower bound zero. The upper inequality expands T^2-F as a sum of nonnegative pair deficits and retains only terms containing 0. The upper bound remains valid if the anchor vanishes. The population-only ceiling is T^2 <= 1. This is a different lower bound from A.3, selected here to avoid dividing by an estimated small conditional population without accounting for uncertainty.

Use n independent shots in one population setting and n in each of R-1 pair settings. For a nominal per-trial joint confidence of 1-alpha, put k=2R-1 and e=sqrt(log(2k/alpha)/(2n)). Hoeffding's inequality and the union bound give simultaneous intervals D_i=[l_i,u_i] for d_i using radius e, and C_i=[v_i,w_i] for c_i using radius 2e, clipped to the unit interval and [-1,1] respectively. Independence across different settings or population coordinates is unnecessary for the union bound; the shots within a setting must satisfy the stated concentration assumptions. Form

    T_U = min(1, sum_i a_i sqrt(u_i))
    B_L = a_0 l_0 + sum_{i>0} a_i v_i/2
    B_U = a_0 u_0 + sum_{i>0} a_i w_i/2
    L = dist(0,[B_L,B_U])^2/u_0
    U = T_U^2 - 2 sum_{i>0} a_0 a_i max(0,sqrt(l_0 l_i)-w_i/2).

Take L=0 when u_0=0, intersect [L,U] with the unit interval, and return the unit interval if the bounds are inconsistent. On the joint input-coverage event the interval contains F, so the nominal coverage is at least 1-alpha for each trial under the acquisition model. This is not a simultaneous confidence guarantee for the entire simulation roster. The population-only comparator uses [0,T_U^2]. A statistical reference assumes an ideal global two-outcome projector onto the target state, with Rn Bernoulli shots and a two-sided Hoeffding interval at the same nominal confidence. The projector may be inaccessible or costly in practice; matched shot counts do not establish matched gate, communication, time, or hardware costs.

The [finite-shot diagnostic](distributed_boundary/finite_shot_audit.mjs) uses ranks 4, 8, 16; target amplitude profiles flat, ramp and concentrated (as in A.3); seven fixtures (ideal, 25% dephasing, 25% leakage, reversed populations, split phase flip, missing anchor, and full leakage); and n in {128,512,2048}. Reversed flat populations duplicate the ideal state, which is retained in the factorial roster. For each of 189 cells, 96 seeded trials were run with alpha=0.05. A certificate accepts if its lower endpoint is at least 0.9 and rejects if its upper endpoint is below 0.9. These are exploratory diagnostic decisions, not a registered confirmatory study. The ideal projector count is sampled from its binomial distribution using a mode-centered numerical CDF; population and pair outcomes use the fixed xorshift32 generator directly. All probability arithmetic here is floating point. The [receipt](distributed_boundary/finite_shot_receipt.json) preserves the full cell accounting and seed. Two same-code CPU runs produced identical receipts.

| n per sparse setting | Trials | Sparse mean width | Population-only width | Ideal projector width | Sparse accept / reject | Ideal projector accept / reject |
|---:|---:|---:|---:|---:|---:|---:|
| 128 | 6048 | 0.85490930 | 0.93098180 | 0.06985459 | 0 / 1152 | 1708 / 3964 |
| 512 | 6048 | 0.72470673 | 0.86689956 | 0.03525189 | 0 / 1548 | 1769 / 4149 |
| 2048 | 6048 | 0.59324949 | 0.80818677 | 0.01767400 | 0 / 2241 | 1824 / 4224 |

All 18,144 sparse fidelity intervals cover the stipulated truth, including six trials where the simultaneous input event fails. The code checks that no joint input-coverage event is followed by a missed fidelity interval. There are no inconsistent-bound fallbacks or false threshold decisions. The ideal projector covers 18,129 of 18,144 trials; its 15 coverage misses do not cause threshold decision errors in this roster. The sparse method certifies none of the 5,472 high-fidelity trials (truth at least 0.9). At the largest budget it rejects 2,241 of 4,224 low-fidelity trials; the ideal projector classifies all 6,048 trials. The sparse acquisition simulates 16,257,024 population outcomes and 135,475,200 pair outcomes, totaling 151,732,224, with the same number of projector-equivalent outcomes represented by binomial counts. These are synthetic sample counts, not actual device shots or costs.

This negative result separates validity from decision utility. Even an ideal flat rank-16 state at n=2048 has a mean sparse interval width of 0.93309170. The concentrated ideal fixture has width 0.19029212 at the same budget; neither yields an acceptance. A missing anchor further weakens the fixed-anchor witness. The nominal concentration guarantee requires ideal calibrated measurements of the specified observables and an identical-state shot model. Hardware drift, systematic bias, and the actual realization of the global projector or the sparse joint observables remain outside this study. The finite diagnostic establishes no cryptographic computation, distributed execution, or hardware resource reduction.

Reproduce from the manuscript directory:

    node distributed_boundary/finite_shot_audit.mjs > /tmp/finite-shot-boundary.json
    cmp /tmp/finite-shot-boundary.json distributed_boundary/finite_shot_receipt.json

No new QPU work was performed. The original six-study hardware campaign remains unchanged.


### A.5 Identifiability with exact anchor observables

The negative finite-shot result in A.4 has two potential sources: uncertainty about the measured expectations and uncertainty about unmeasured matrix elements. This section isolates the latter by supplying exact expectation values as mathematical inputs. No new measurement outcomes are acquired.

Use the notation of A.4, with target amplitudes a_i = sqrt(p_i), unconditional diagonal entries d_i, and c_i = 2 Re(rho_0i) for i > 0. Since rho is positive semidefinite, its restriction to the correlated support has a Gram representation. The real parts are also a real positive semidefinite Gram matrix: one may realify the complex Gram vectors. For d_0 > 0, choose the first coordinate along the anchor and put

    x_0 = sqrt(d_0), x_i = c_i/(2 sqrt(d_0)) for i > 0
    l_i = a_i sqrt(d_i - x_i^2)
    b = sum_i a_i x_i
    L_max = sum_i l_i
    L_min = max(0, 2 max_i l_i - L_max).

When d_0 = 0, positivity forces all c_i to vanish; put every x_i = 0. The quantities l_i are the lengths of the weighted Gram vectors perpendicular to the anchor (or the unrestricted vectors when the anchor vanishes). The target overlap is the squared norm of their weighted sum including its fixed parallel component. The sharp identified interval for the squared fidelity is

    b^2 + L_min^2 <= F <= b^2 + L_max^2.

The triangle and reverse triangle inequalities give the endpoint bounds. Both are attained: align all residual vectors for the upper endpoint; oppose the longest with the others when it dominates, or form a closed planar polygon otherwise. Equivalently the attainable length after adding one vector is the union of the triangle intervals over the previous attainable lengths. Induction yields the displayed interval, including zero lengths. Continuous rotation also attains intermediate lengths. A real Gram matrix constructed from these vectors is positive semidefinite with exactly the prescribed diagonals and anchor real coherences. It extends to a density operator by assigning any unused trace to an orthogonal leakage level if available (when the support is the full space the diagonals already sum to one). Thus the interval is sharp for arbitrary density operators compatible with these observables and the known support, without assumptions on the hidden phases or unmeasured off-diagonal entries. This does not address uncertainty in the input estimates.

The [identifiability audit](distributed_boundary/identifiability_audit.mjs) reconstructs the 63 underlying A.4 fixtures (three ranks, three amplitude profiles and seven disturbances), and adds 25 flat-spectrum controls at ranks 4, 8, 16, 32 and 64 with constant real anchor correlations of 0, 1/4, 1/2, 3/4 or 1. It calculates the exact-data A.4 bounds, the sharp formula, and the stipulated truth. For each interval endpoint it independently constructs residual vectors by backward feasible triangle-length selection and forward planar vector construction. It then recomputes the measured populations, anchor coherences and target overlap from the resulting Gram vectors. All 88 truth-containment and refinement checks and all 176 endpoint constructions pass, including 2,416 diagonal checks, 2,240 anchor checks and 176 overlap comparisons. Numerical checks use a tolerance of 3e-7; the formula itself is analytical. The [receipt](distributed_boundary/identifiability_receipt.json) records all fixtures, rounded intervals and decisions. Two executions in the same CPU environment produced identical receipt bytes.

| Method on the 63 underlying fixtures | Accept | Reject | Ambiguous | Mean width |
|---|---:|---:|---:|---:|
| A.4 exact-data bounds | 15 | 36 | 12 | 0.18499069 |
| A.5 sharp exact-data bounds | 15 | 38 | 10 | 0.12828168 |

The 0.9 threshold is retained from A.4. The sharp formula accepts 15 of the 19 high-fidelity fixtures and rejects 38 of the 44 low-fidelity fixtures. Four high-fidelity and six low-fidelity fixtures have exact identified intervals straddling the threshold. This classification uses the same stipulated finite roster, including duplicate ideal/reversed-flat fixtures; the counts are not estimates for a population of general states. The exact-data calculation shows that the absence of positive certifications in A.4 cannot be attributed solely to its selected observables: for 15 high-fidelity fixtures the exact inputs suffice even with the original A.4 analytical bounds. Conversely, improving precision alone cannot resolve the four high-fidelity ambiguous fixtures under this measurement model.

A flat rank-16 split-phase control has exact fidelity zero. The A.4 exact-data interval extends from 0 to 0.875; the sharp interval collapses to zero. The flat rank-16 dephasing control has an identified interval from 0.58618164 to 0.97070313, while the stipulated truth is 0.765625. As an additional ambiguity control, a flat rank-32 state with zero anchor correlations has the same exact observed populations and anchor coherences for endpoint states with fidelities 1/1024 and 962/1024. Both sides of the 0.9 threshold are physically compatible with the observations. This counterexample concerns generic density-state identification, not a distributed quantum arithmetic implementation.

The mean width improvement is an exact-input comparison, rather than a finite-shot confidence interval or a physical measurement-cost reduction. The A.4 finite-shot failure remains unchanged. No new device work, network execution or cryptographic resource estimate is involved.

Reproduce from the manuscript directory:

    node distributed_boundary/identifiability_audit.mjs > /tmp/identifiability.json
    cmp /tmp/identifiability.json distributed_boundary/identifiability_receipt.json


### A.6 Synthesis and disposition

Appendix A separates the mathematical preservation of joint quantum coherence, the identification of fidelity from specified observables, and statistical confidence under finite sampling. Its sharp exact-input intervals resolve the information question for the chosen populations and real anchor coherences. On the matched synthetic roster, exact data suffice for 15 of 19 high-fidelity fixtures; four high-fidelity and six low-fidelity fixtures are intrinsically ambiguous at the retained threshold. The finite-shot study, despite conservative nominal coverage under its assumptions, certifies no high-fidelity fixture at the tested budgets. The result limits the claims that can be made about sparse state diagnostics. It provides no inference about the quantum width, runtime, or practical feasibility of a distributed cryptographic computation. The physical acquisition of the stipulated joint observables is untested. The [CPU closeout and replay index](distributed_boundary/README.md) fixes the evidence and ends this synthetic investigation without further hardware use.

## Appendix B. Physical costs of phase-sensitive compilation (CPU-only)

The preceding hardware campaigns used small order-finding and spectator circuits. Here we ask a separate question about the cost of implementing exact interfaces in the order-17 Fourier sampler. The [TGB-18 report](../../research/tensor_geometry/tg18_physical_cost_geometry/REPORT.md) gives the cost model, proofs, source pins and replay instructions. No additional hardware jobs or shots enter the experimental ledger.

For a finite two-module Clifford network we preserved the unitary including its scalar phase, charged the two physical adapters and enumerated the Pareto frontier over gates, CX gates, coherent wire-time, latency and message distance. On the direct link the seven-gate plan uses four CX gates, 39 live qubit-ticks and 24 elapsed ticks. The nine-gate plan uses two CX gates, 29 live qubit-ticks and 19 elapsed ticks. If the module boundary may disappear, the same matrix requires only five gates. Both plans attain the same one-wire communication floor for the exact Bell target. That floor presupposes product inputs and a trusted premeasurement state contract.

We then compiled the existing 120-wire arithmetic circuit and its terminal sampler. A separate finite search enumerated parity networks for the diagonal core of each Toffoli. The resulting implementation can trade extra logical interactions for fewer nonlocal ones. On the 20-wire modular adder, using a fixed connected subgraph of the Fez topology, the following counts include the full cost of restoring intermediate routing wires.

| Synthesis policy | Logical gates | Logical CX | Adjacent CX equivalents | Serial duration proxy (ns) |
|---|---:|---:|---:|---:|
| Original lowering | 1,927 | 842 | 13,798 | 1,606,448 |
| Minimum per-gadget gate count after cancellation | 1,337 | 586 | 10,130 | 1,178,656 |
| Geometry-aware lowering | 1,481 | 730 | 8,822 | 1,026,928 |

All 289 canonical pairs were replayed with exact amplitudes, including scratch cleanup. The phase tape agreed with direct public point evaluation on all 1,024 padded scalar pairs. The final measurement and feed-forward contract is unchanged. The separate randomized-reflection verifier retains its private setting, mandatory range checks and joint tagged-law criterion. Its source communication bound applies under the original trusted-handoff assumptions. The raw Fourier output law alone supplies no such bound.

The [resource ledger](../../research/tensor_geometry/tg18_physical_cost_geometry/results/ledger.csv) uses a serial schedule and extrapolates archived instruction durations from a small patch across the layout. The [price sweep](../../research/tensor_geometry/tg18_physical_cost_geometry/results/prices.csv) shows where charging logical work more heavily removes the advantage. The full circuit estimates exceed plausible coherent execution times. The demonstrated saving concerns routed resource expenditure in a specified model, with no fidelity, wall-clock or large-instance complexity claim.

## Data and code availability

The [original source snapshot](https://github.com/patrickdugan/hybrid-notebook/tree/e208b65c4d676e5836b2d84ebba7a02b23ccf989/research/shor_toy_efficiency) preserves the initial five studies (seven jobs, 65,536 shots, 32 billed seconds). The [uniform-448 execution archive](https://github.com/patrickdugan/hybrid-notebook/blob/ebd39732b7a7f5dca4d64fd760919ba80f154dc3/paper/finite_order_finding/application_benchmarks/nine_second_pilot/UNIFORM_448.md) adds one job, 7,168 shots and four billed seconds. Its native and provider replay is preserved at the [exact execution head](https://github.com/patrickdugan/hybrid-notebook/actions/runs/48247901184). Five immutable public pilot receipts are copied into this paper's evidence tree with original Git blob hashes. The [claim ledger](CLAIMS.md), [source manifest](sources.json), [evidence tables](TABLES.md) and [audit](audit.mjs) verify the six-study accounting and raw count arithmetic, with original registered decisions unchanged. The paper audit is a CPU replay of the archived receipts, not a new SDK execution or provider query. Additional CPU and native compiler sources are pinned in the text and [supplement](SUPPLEMENT.md). The [distributed-boundary appendix archive](distributed_boundary/README.md) indexes five CPU-only simulations, receipts, and their replay provenance separately from the hardware campaign. External release requires human author, data and literature review.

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
