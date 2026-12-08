# Literature map and source audit (v0.5)

Metadata/abstract/official source checks as of 2026-12-08. The six OpenAI institutional citation records were re-fetched at `231fff3d84657fd4e36282e32c099d048bbe6b68` and matched all recorded README Git blobs. Their release IDs are listed in the manuscript. This does not independently verify mathematical proofs or all full texts. Six historical references were verified from publisher or arXiv records; Strategy IX and IBM scheduler documentation were added. Recent-paper metadata was checked against accessible publisher/index results; direct arXiv/DOI openings failed for several entries, so full-text and author-list review remains a release gate.

**[1] Semiclassical Fourier Transform for Quantum Computation** (1996). Semiclassical Fourier readout; register recycling is established background. [Reference](https://doi.org/10.1103/PhysRevLett.76.3228). Existing manuscript reference retained

**[2] Efficient Factorization with a Single Pure Qubit and log N Mixed Qubits** (2000). Register-economy background. [Reference](https://doi.org/10.1103/PhysRevLett.85.3049). Existing manuscript reference retained

**[3] Circuit for Shor's algorithm using 2n+3 qubits** (2003). General register economy and explicit arithmetic; not a special-case circuit. [Reference](https://arxiv.org/abs/quant-ph/0205095). Publisher paper and arXiv abstract verified

**[4] Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer** (1997). Original algorithmic setting; our small prime-modulus fixture is a narrower order-finding test. [Reference](https://doi.org/10.1137/S0097539795293172). Existing manuscript reference retained

**[5] Experimental realization of Shor's quantum factoring algorithm using nuclear magnetic resonance** (2001). Early NMR implementation for N=15. [Reference](https://doi.org/10.1038/414883a). Publisher metadata and PubMed abstract verified

**[6] Experimental realization of Shor's quantum factoring algorithm using qubit recycling** (2012). Prior photonic recycling demonstration. [Reference](https://doi.org/10.1038/nphoton.2012.259). Publisher metadata and abstract verified

**[7] Realization of a scalable Shor algorithm** (2016). Historical experimental comparison. [Reference](https://doi.org/10.1126/science.aad9480). Existing reference retained; abbreviated author list

**[8] Experimental study of Shor's factoring algorithm using the IBM Q Experience** (2019). Prior period inference via distribution overlap; semiclassical compiled circuits. [Reference](https://doi.org/10.1103/PhysRevA.100.012305). Publisher metadata and abstract verified

**[9] Demonstration of Shor’s factoring algorithm for N = 21 on IBM quantum processors** (2021). Compiled IBM N=21 proof of concept. [Reference](https://doi.org/10.1038/s41598-021-95973-w). Publisher metadata and abstract verified; publisher lists corrections

**[10] Euclidean geometry in the asymptotic spectrum of tensors** (2026). Principal inspiration: placed tensor indices and mean-width prices. Algebraic price is distinct from hardware duration and physical cost. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/paper.pdf). Institutional author and release citation confirmed from pinned README; proof audit not performed. Release ID: `OAI:Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026`.

**[11] IX-66: overlap-aware exact prefix caching (research archive)** (2026). Fresh versus retained discovery ablation, separate CPU workload. [Reference](https://github.com/patrickdugan/hybrid-notebook/tree/2f5cb4af389336beb7b23f23c90f3be3256220bc/paper/strategy9/ix66_overlap_cache). Pinned README and hosted timing table checked

**[12] The asymptotic spectrum of tensors** (1988). Original asymptotic spectrum framework. [Reference](https://doi.org/10.1515/crll.1988.384.102). Bibliographic citation checked against reference record

**[13] Asymptotic spectra: Theory, applications, and extensions** (2026). Foundations of asymptotic spectra and rank duality. [Reference](https://doi.org/10.1090/bull/1880). Published reference; metadata/abstract reviewed where newly added

**[14] The logarithmic exponent of finite Fourier transforms** (2026). TG01 finite Fourier interfaces, TG02 distribution checks; classical binary linear-gate model, distinct from QFT depth. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-logarithmic-exponent-of-finite-Fourier-transforms-November-24-2026/paper.pdf). Institutional author and release citation confirmed from pinned README; proof audit not performed. Release ID: `OAI:The-logarithmic-exponent-of-finite-Fourier-transforms-November-24-2026`.

**[15] The matrix multiplication exponent is nine fourths** (2026). Algebraic complexity context for contraction and batched score computations. The claimed exponent is not a throughput prediction. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/paper.pdf). Institutional author and release citation confirmed from pinned README; proof audit not performed. Release ID: `OAI:The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026`.

**[16] Paths, trees and grids separate Valiant's hierarchy** (2026). Topology and algebraic circuit models; reported hierarchy separations are outside experimental claims. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Paths-trees-and-grids-separate-Valiants-hierarchy-November-24-2026/paper.pdf). Institutional author and release citation confirmed from pinned README; proof audit not performed. Release ID: `OAI:Paths-trees-and-grids-separate-Valiants-hierarchy-November-24-2026`.

**[17] The asymptotic spectrum of tensors is connected** (2026). Recent structural result relating spectral points and flattening ranks; finite notebook rank checks do not test it. [Reference](https://arxiv.org/abs/2611.34664). Preprint; author list, date and abstract checked; peer-review status not asserted

**[18] Simulating Quantum Computation by Contracting Tensor Networks** (2008). Foundational geometry-sensitive contraction complexity. [Reference](https://doi.org/10.1137/050644756). Published reference; metadata/abstract reviewed where newly added

**[19] Hyper-optimized tensor network contraction** (2021). Contraction planning and cost comparisons for classical evaluation. [Reference](https://doi.org/10.22331/q-2021-03-15-410). Published reference; metadata/abstract reviewed where newly added

**[20] Unifying and Extending Strong Simulation of Quantum Circuits** (2026). Representation-aware exact simulation and separator symmetry; context for companion contraction studies. [Reference](https://arxiv.org/abs/2610.00547). Preprint; author list, date and abstract checked; peer-review status not asserted

**[21] ArcTN: Efficient Tensor-Network Contraction Planning for Quantum Circuit Simulation** (2026). Planning, execution and intermediate-space costs; no matched notebook comparison. [Reference](https://arxiv.org/abs/2610.31554). Preprint; author list, date and abstract checked; peer-review status not asserted

**[22] qTPU: Hybrid Tensor Networks for Quantum-Classical Acceleration** (2026). Closest architectural comparator: integrated hybrid tensor-network programming, compiler and runtime. [Reference](https://www.usenix.org/conference/osdi26/presentation/tornow). Published conference paper; USENIX abstract and citation metadata checked

**[23] Circuit cutting with classical side information** (2025). Classical side information and sampling costs of interface boundaries; distinct from retaining quantum state. [Reference](https://doi.org/10.1103/38mx-36k6). Published reference; metadata/abstract reviewed where newly added

**[24] Oversimplifying quantum factoring** (2013). Avoid compiling the answer into the circuit; limits of special-form demonstrations. [Reference](https://doi.org/10.1038/nature12290). Publisher metadata and abstract verified

**[25] Factoring some integers using Shor’s algorithm on real quantum hardware** (2026). Recent structured-instance baseline with explicit arithmetic and compiled resources; different task and metrics. [Reference](https://doi.org/10.1038/s41598-026-69823-6). Publisher page and experiment summary checked; abbreviated author list

**[26] Experimental demonstration of Shor’s algorithm for factoring N=21 on Tianyan-176 superconducting processor via Fredkin gate synthesis** (2026). Recent compiled small-instance symmetry-aware synthesis study; limits novelty of our finite comparator. [Reference](https://doi.org/10.1587/elex.23.20260366). Published reference; metadata/abstract reviewed where newly added

**[27] Demonstrating advantages of dynamic quantum circuits on a hybrid superconducting qubit-cavity processor** (2026). Recent dynamic-circuit demonstrations on a distinct hardware architecture; no direct ranking. [Reference](https://arxiv.org/abs/2608.04780). Preprint; author list, date and abstract checked; peer-review status not asserted

**[28] Theory-Informed Quantum Error Mitigation for Shor Order Finding with Fourier Neural Operators** (2026). Contemporary learning-based inference from noisy order-finding outcomes; our retrospective transfer models did not reproduce this method. [Reference](https://arxiv.org/abs/2611.32923). Preprint; author list, date and abstract checked; peer-review status not asserted

**[29] On the Success Probability of Quantum Order Finding** (2024). Need to specify the classical recovery rule; our fixed-bin metric differs from end-to-end theoretical guarantees. [Reference](https://doi.org/10.1145/3655026). Published reference; metadata/abstract reviewed where newly added

**[30] Characterizing and Benchmarking Dynamic Quantum Circuits** (2026). dynamarq feature and application-level fidelity prediction; broader benchmark framework. [Reference](https://arxiv.org/abs/2604.03360). Preprint; author list, date and abstract checked; peer-review status not asserted

**[31] Measuring error rates of mid-circuit measurements** (2025). Quantum-instrument randomized benchmarking and spectator disturbance; TG07/08 are targeted Ramsey comparisons. [Reference](https://doi.org/10.1038/s41467-025-60923-x). Published reference; metadata/abstract reviewed where newly added

**[32] Efficient generation of multi-partite entanglement between non-local superconducting qubits using classical feedback** (2025). Appendix E provides spectator-dephasing context for TG07/08. [Reference](https://doi.org/10.1063/5.0291637). Published reference; metadata/abstract reviewed where newly added

**[33] Readout Error Mitigation for Mid-Circuit Measurements and Feedforward** (2026). Conditional-control readout-error mitigation; structural assumptions matter for our identification limits. [Reference](https://doi.org/10.1103/cj89-4h5t). Published reference; metadata/abstract reviewed where newly added

**[34] Operational Markov Condition for Quantum Processes** (2018). Operational temporal memory; classical feedback fits do not establish quantum non-Markovianity. [Reference](https://doi.org/10.1103/PhysRevLett.120.040405). Published reference; metadata/abstract reviewed where newly added

**[35] Exploiting the Causal Tensor Network Structure of Quantum Processes to Efficiently Simulate Non-Markovian Path Integrals** (2019). Multitime tensor representations; no process-tensor identification from single-time Ramsey data. [Reference](https://doi.org/10.1103/PhysRevLett.123.240602). Published reference; metadata/abstract reviewed where newly added

**[36] Exact Fourier certificates for complex Hadamard matrices of order six** (2026). Related finite algebraic verification methodology for companion Hadamard studies. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Exact-Fourier-certificates-for-complex-Hadamard-matrices-of-order-six-September-24-2026/Exact-Fourier-certificates-for-complex-Hadamard-matrices-of-order-six-September-24-2026.pdf). Institutional author and release citation confirmed from pinned README; proof audit not performed. Release ID: `OAI:Exact-Fourier-certificates-for-complex-Hadamard-matrices-of-order-six-September-24-2026`.

**[37] The circulant Hadamard conjecture** (2026). Restricted circulant conjecture and autocorrelations; distinct from general existence. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-circulant-Hadamard-conjecture-September-23-2026/paper.pdf). Institutional author and release citation confirmed from pinned README; proof audit not performed. Release ID: `OAI:The-circulant-Hadamard-conjecture-September-23-2026`.

**[38] Recent progress in the construction of Hadamard matrices** (2026). Construction survey and outstanding orders for the general Hadamard problem. [Reference](https://arxiv.org/abs/2610.27175). Preprint; author list, date and abstract checked; peer-review status not asserted

**[39] SchedulerTiming** (2026). Provider scheduler timing in units of dt; actual device value from the receipt. [Reference](https://quantum.cloud.ibm.com/docs/en/api/qiskit-ibm-runtime/dev/results-scheduler-timing). Official API documentation verified

**[40] Practical Guide for Building Superconducting Quantum Devices** (2021). Standard Ramsey and device characterization context. [Reference](https://doi.org/10.1103/PRXQuantum.2.040202). Published reference; metadata/abstract reviewed where newly added

**[41] Probability Inequalities for Sums of Bounded Random Variables** (1963). Frozen independent bounded-shot interval calculations. [Reference](https://doi.org/10.1080/01621459.1963.10500830). Existing manuscript reference retained

**[42] Visualize circuit timing** (2026). Returned scheduler traces and their distinction from billed time. [Reference](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/qiskit-runtime-circuit-timing). Living documentation; accessed 2026-12-08

**[43] Workload usage** (2026). Job-level usage and approximate overhead accounting. [Reference](https://qiskit.qotlabs.org/docs/guides/estimate-job-run-time). Living documentation mirror; accessed 2026-12-08
