# Literature map and citation audit

As of 2026-12-08. This is a targeted related-work review, based on source metadata, abstracts and official summaries rather than a systematic review or proof audit. The OpenAI preprint editions are pinned at 231fff3d84657fd4e36282e32c099d048bbe6b68; the corresponding README blob hashes are recorded in literature.json. The newer papers' publication or preprint status is stated explicitly. Historical bibliography entries retain their existing metadata.

| Topic | References | Connection | Boundary |
|---|---|---|---|
| Placed tensor interfaces, finite rank and memory accounting | 5, 11–15, 35 | TG01/02, companion tensor geometry | Algebraic framework; no device-cost mapping. |
| Persistent classical contractions and separator records | 16–19 | Companion IX and TG rank-interface portfolio | Common-workload comparisons missing. |
| Hybrid runtime and quantum-classical boundaries | 20, 21 | Architecture and TG03 accounting | qTPU is closest systems comparator; no matched runtime comparison. |
| Small order-finding benchmarks and recovery metric | 1–4, 22–24, 31 | SHOR-01, TG04 | Different circuits and metrics; no general scaling claim. |
| Noisy inference and feedforward | 25, 26, 28 | TG04/05/06 | Related mitigation and prediction; no reproduction or recovery gain. |
| Measurement, timing and spectator phase | 6–10, 27 | TG05/07/08 | Published characterization methods; distinct estimands. |
| Temporal memory and identifiability | 29, 30 | TG04 and endpoint models | No identified multitime quantum process. |
| Hadamard and exact Fourier certificates | 32–34 | Companion certificate studies | Restricted mathematical results; no dependency of present evidence. |

## Citation records

**[1] Semiclassical Fourier Transform for Quantum Computation** (1996). Semiclassical Fourier readout; register recycling is established background. [Reference](https://doi.org/10.1103/PhysRevLett.76.3228). Existing manuscript reference retained.

**[2] Efficient Factorization with a Single Pure Qubit and log N Mixed Qubits** (2000). Register-economy background. [Reference](https://doi.org/10.1103/PhysRevLett.85.3049). Existing manuscript reference retained.

**[3] Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer** (1997). Original algorithmic setting; our small prime-modulus fixture is a narrower order-finding test. [Reference](https://doi.org/10.1137/S0097539795293172). Existing manuscript reference retained.

**[4] Realization of a scalable Shor algorithm** (2016). Historical experimental comparison. [Reference](https://doi.org/10.1126/science.aad9480). Existing reference retained; abbreviated author list.

**[5] Euclidean geometry in the asymptotic spectrum of tensors** (2026; 2026-11-24). Principal inspiration: placed tensor indices and mean-width prices. Algebraic price is distinct from hardware duration and physical cost. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/paper.pdf). Author-issued preprint; official repository summary checked, proof not independently audited. [Metadata](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/README.md).

**[6] Efficient generation of multi-partite entanglement between non-local superconducting qubits using classical feedback** (2025; 2025-11-10). Appendix E provides spectator-dephasing context for TG07/08. [Reference](https://doi.org/10.1063/5.0291637). Published reference; metadata/abstract reviewed where newly added.

**[7] Practical Guide for Building Superconducting Quantum Devices** (2021). Standard Ramsey and device characterization context. [Reference](https://doi.org/10.1103/PRXQuantum.2.040202). Published reference; metadata/abstract reviewed where newly added.

**[8] Probability Inequalities for Sums of Bounded Random Variables** (1963). Frozen independent bounded-shot interval calculations. [Reference](https://doi.org/10.1080/01621459.1963.10500830). Existing manuscript reference retained.

**[9] Visualize circuit timing** (2026). Returned scheduler traces and their distinction from billed time. [Reference](https://quantum.cloud.ibm.com/docs/en/ibm-quantum-compute/qiskit-runtime-circuit-timing). Living documentation; accessed 2026-12-08.

**[10] Workload usage** (2026). Job-level usage and approximate overhead accounting. [Reference](https://qiskit.qotlabs.org/docs/guides/estimate-job-run-time). Living documentation mirror; accessed 2026-12-08.

**[11] The logarithmic exponent of finite Fourier transforms** (2026; 2026-11-24). TG01 finite Fourier interfaces, TG02 distribution checks; classical binary linear-gate model, distinct from QFT depth. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-logarithmic-exponent-of-finite-Fourier-transforms-November-24-2026/paper.pdf). Author-issued preprint; official repository summary checked, proof not independently audited. [Metadata](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-logarithmic-exponent-of-finite-Fourier-transforms-November-24-2026/README.md).

**[12] The matrix multiplication exponent is nine fourths** (2026; 2026-11-24). Algebraic complexity context for contraction and batched score computations. The claimed exponent is not a throughput prediction. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/paper.pdf). Author-issued preprint; official repository summary checked, proof not independently audited. [Metadata](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026/README.md).

**[13] Asymptotic spectra: Theory, applications, and extensions** (2026; 2026-02-18). Foundations of asymptotic spectra and rank duality. [Reference](https://doi.org/10.1090/bull/1880). Published reference; metadata/abstract reviewed where newly added.

**[14] The asymptotic spectrum of tensors is connected** (2026; 2026-11-25). Recent structural result relating spectral points and flattening ranks; finite notebook rank checks do not test it. [Reference](https://arxiv.org/abs/2611.34664). Preprint; author list, date and abstract checked; peer-review status not asserted.

**[15] Paths, trees and grids separate Valiant's hierarchy** (2026; 2026-11-24). Topology and algebraic circuit models; reported hierarchy separations are outside experimental claims. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Paths-trees-and-grids-separate-Valiants-hierarchy-November-24-2026/paper.pdf). Author-issued preprint; official repository summary checked, proof not independently audited. [Metadata](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Paths-trees-and-grids-separate-Valiants-hierarchy-November-24-2026/README.md).

**[16] Simulating Quantum Computation by Contracting Tensor Networks** (2008). Foundational geometry-sensitive contraction complexity. [Reference](https://doi.org/10.1137/050644756). Published reference; metadata/abstract reviewed where newly added.

**[17] Hyper-optimized tensor network contraction** (2021). Contraction planning and cost comparisons for classical evaluation. [Reference](https://doi.org/10.22331/q-2021-03-15-410). Published reference; metadata/abstract reviewed where newly added.

**[18] Unifying and Extending Strong Simulation of Quantum Circuits** (2026; 2026-09-30). Representation-aware exact simulation and separator symmetry; context for companion contraction studies. [Reference](https://arxiv.org/abs/2610.00547). Preprint; author list, date and abstract checked; peer-review status not asserted.

**[19] ArcTN: Efficient Tensor-Network Contraction Planning for Quantum Circuit Simulation** (2026; 2026-10-22). Planning, execution and intermediate-space costs; no matched notebook comparison. [Reference](https://arxiv.org/abs/2610.31554). Preprint; author list, date and abstract checked; peer-review status not asserted.

**[20] qTPU: Hybrid Tensor Networks for Quantum-Classical Acceleration** (2026; 2026-07). Closest architectural comparator: integrated hybrid tensor-network programming, compiler and runtime. [Reference](https://www.usenix.org/conference/osdi26/presentation/tornow). Published conference paper; USENIX abstract and citation metadata checked.

**[21] Circuit cutting with classical side information** (2025; 2025-07-15). Classical side information and sampling costs of interface boundaries; distinct from retaining quantum state. [Reference](https://doi.org/10.1103/38mx-36k6). Published reference; metadata/abstract reviewed where newly added.

**[22] Factoring some integers using Shor’s algorithm on real quantum hardware** (2026; 2026-10-09). Recent structured-instance baseline with explicit arithmetic and compiled resources; different task and metrics. [Reference](https://doi.org/10.1038/s41598-026-69823-6). Publisher page and experiment summary checked; abbreviated author list. [Metadata](https://www.nature.com/articles/s41598-026-69823-6).

**[23] Experimental demonstration of Shor’s algorithm for factoring N=21 on Tianyan-176 superconducting processor via Fredkin gate synthesis** (2026; 2026-09-18). Recent compiled small-instance symmetry-aware synthesis study; limits novelty of our finite comparator. [Reference](https://doi.org/10.1587/elex.23.20260366). Published reference; metadata/abstract reviewed where newly added. [Metadata](https://www.jstage.jst.go.jp/article/elex/advpub/0/advpub_23.20260366/_article).

**[24] Demonstrating advantages of dynamic quantum circuits on a hybrid superconducting qubit-cavity processor** (2026; 2026-08-05). Recent dynamic-circuit demonstrations on a distinct hardware architecture; no direct ranking. [Reference](https://arxiv.org/abs/2608.04780). Preprint; author list, date and abstract checked; peer-review status not asserted.

**[25] Theory-Informed Quantum Error Mitigation for Shor Order Finding with Fourier Neural Operators** (2026; 2026-11-24). Contemporary learning-based inference from noisy order-finding outcomes; our retrospective transfer models did not reproduce this method. [Reference](https://arxiv.org/abs/2611.32923). Preprint; author list, date and abstract checked; peer-review status not asserted.

**[26] Characterizing and Benchmarking Dynamic Quantum Circuits** (2026; 2026-04-03). dynamarq feature and application-level fidelity prediction; broader benchmark framework. [Reference](https://arxiv.org/abs/2604.03360). Preprint; author list, date and abstract checked; peer-review status not asserted.

**[27] Measuring error rates of mid-circuit measurements** (2025; 2025-07-01). Quantum-instrument randomized benchmarking and spectator disturbance; TG07/08 are targeted Ramsey comparisons. [Reference](https://doi.org/10.1038/s41467-025-60923-x). Published reference; metadata/abstract reviewed where newly added. [Metadata](https://www.nature.com/articles/s41467-025-60923-x).

**[28] Readout Error Mitigation for Mid-Circuit Measurements and Feedforward** (2026; 2026-01-26). Conditional-control readout-error mitigation; structural assumptions matter for our identification limits. [Reference](https://doi.org/10.1103/cj89-4h5t). Published reference; metadata/abstract reviewed where newly added.

**[29] Operational Markov Condition for Quantum Processes** (2018). Operational temporal memory; classical feedback fits do not establish quantum non-Markovianity. [Reference](https://doi.org/10.1103/PhysRevLett.120.040405). Published reference; metadata/abstract reviewed where newly added.

**[30] Exploiting the Causal Tensor Network Structure of Quantum Processes to Efficiently Simulate Non-Markovian Path Integrals** (2019). Multitime tensor representations; no process-tensor identification from single-time Ramsey data. [Reference](https://doi.org/10.1103/PhysRevLett.123.240602). Published reference; metadata/abstract reviewed where newly added.

**[31] On the Success Probability of Quantum Order Finding** (2024). Need to specify the classical recovery rule; our fixed-bin metric differs from end-to-end theoretical guarantees. [Reference](https://doi.org/10.1145/3655026). Published reference; metadata/abstract reviewed where newly added. [Metadata](https://kth.diva-portal.org/smash/person.jsf?faces-redirect=true&language=sv&pid=authority-person%3A79831&searchType=LIST_LATEST).

**[32] Exact Fourier certificates for complex Hadamard matrices of order six** (2026; 2026-09-24). Related finite algebraic verification methodology for companion Hadamard studies. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Exact-Fourier-certificates-for-complex-Hadamard-matrices-of-order-six-September-24-2026/Exact-Fourier-certificates-for-complex-Hadamard-matrices-of-order-six-September-24-2026.pdf). Author-issued preprint; official repository summary checked, proof not independently audited. [Metadata](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/Exact-Fourier-certificates-for-complex-Hadamard-matrices-of-order-six-September-24-2026/README.md).

**[33] Recent progress in the construction of Hadamard matrices** (2026; 2026-10-19). Construction survey and outstanding orders for the general Hadamard problem. [Reference](https://arxiv.org/abs/2610.27175). Preprint; author list, date and abstract checked; peer-review status not asserted.

**[34] The circulant Hadamard conjecture** (2026; 2026-09-23). Restricted circulant conjecture and autocorrelations; distinct from general existence. [Reference](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-circulant-Hadamard-conjecture-September-23-2026/paper.pdf). Author-issued preprint; official repository summary checked, proof not independently audited. [Metadata](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/preprints/The-circulant-Hadamard-conjecture-September-23-2026/README.md).

**[35] The asymptotic spectrum of tensors** (1988). Original asymptotic spectrum framework. [Reference](https://doi.org/10.1515/crll.1988.384.102). Bibliographic citation checked against reference record.

## Companion collections

- [Original matched experiments](https://github.com/patrickdugan/hybrid-notebook/tree/e208b65c4d676e5836b2d84ebba7a02b23ccf989/research/shor_toy_efficiency).
- [Tensor geometry interface, including TG19](https://github.com/patrickdugan/hybrid-notebook/tree/458a199ca72e6b58cccb12dfba6583f82ed2f202/paper/strategy9/tensor_geometry_interface).
- [Certified finite contraction companion](https://github.com/patrickdugan/hybrid-notebook/tree/2c329ade6e8d0e0f9efb279e246862a60e490b0f/paper/strategy9).
- [OpenAI result family 379 formalization scope](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/docs/379.md).

This map does not merge other experiment branches or introduce their numerical claims. The original evidence table and claim ledger are unchanged. Before submission, review full texts for stronger theorem-level or mechanism-level statements and expand the two abbreviated author lists. Review novelty against the wider literature. No additional hardware run or general algorithm-improvement claim is made.
