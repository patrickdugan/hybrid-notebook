# TG-SHOR-01: two-stage tensor interface for synthetic periodic Fourier data

## Motivation and scope
Bridge the existing [TG-02 integer tile interface](https://github.com/patrickdugan/hybrid-notebook/blob/48f5cf6f0117e399883e085156c652a717550401/paper/strategy9/tensor_geometry_interface/TG02_integer_tiles.md), [seven-wire SHOR-01 hardware result](https://github.com/patrickdugan/hybrid-notebook/tree/04ab485b0cea219772b739f587f0f787132c78ae/research/shor_toy_efficiency/shor01) and [parallel 17-qubit preparation](https://github.com/patrickdugan/hybrid-notebook/tree/88d41ce291dc559e74a93a219dfe82c2518ff857/research/shor01_fez). This experiment is a finite *synthetic period* identification pilot, with no modular target, cryptographic inputs, live device, or factoring claim. The selected roster and stopping threshold are exploratory, not a prospective hardware confirmation. It does not alter those branches.

## Exact tensor interface and alias limitation
For Q=2^m, a uniform coherent exponent register with perfectly distinguishable work labels grouped by residue class x mod r has counting marginal
P_r(y) = Q^-2 [Q + 2 sum_{1<=d<Q, r|d} (Q-d) cos(2*pi*d*y/Q)].
This follows by expanding the squared Fourier sums within each work-label group, counting ordered exponent pairs of difference d. Folding d and Q-d produces an integer coefficient matrix C and a common cosine matrix F; P=C F/Q^2. Since the discrete even cosine basis is linearly independent, the rank over R of P equals the exact rational rank of C. For r>=Q, every row is uniform; the first stage cannot identify which of these periods occurred. That is an information limit, not a numerical precision issue. In the two-site algebraic contract the placed rank price is distance times log2(rank), as in TG-01; this is not a time, energy or memory estimate.

Exact integer elimination gives rank 9 at Q=16 and 30 at Q=64 for 30 candidate periods (2..31). Independent direct Fourier sums checked 2400 probability entries; maximum absolute numerical residual 2.1580e-15. A log-likelihood score does not automatically preserve the rank factorization because log is nonlinear. Cache a dense log dictionary or use a separately verified linear score; do not claim that a low-rank probability table compresses a log dictionary. The candidate space itself must be charged; exhaustive candidates are unacceptable as a scalable Shor claim. Any future toy modular test must compare against direct classical order enumeration and strong classical postprocessing, and must not seed its candidate list using the known answer.

## Matched finite synthetic pilot
Uniform prior over r=2..31, 128 trials/period/noise setting, seed 431230. Short circuit m=4, 16 shots; refinement m=6, 48 shots. Independent fresh Fourier samples; no reuse of a latent eigenstate or assumption of cross-job coherent state. Compare full m=6 with 64 or 48 shots, fixed two-stage 16+48, adaptive two-stage with early stop if model posterior >=.99. Final accepted outputs use the same threshold; abstentions count as failures for unconditional correct rate. All methods share matched long-register samples within each trial. The decoder assumes a 20% uniform contamination mixture; test matching 20% and misspecified 40% contamination. No fit to hardware. Scores are model posteriors, not distribution-free confidence bounds. Each arm is measured on all trials, no accepted-only selection. Six work wires in the qubit-shot proxy are illustrative and fixed for all arms; no modular arithmetic circuit synthesized.

| Actual noise mix | Arm | Correct and accepted | Wrong and accepted | Mean shots | Mean (6 work + counting) qubit-shots | Mean quantum windows |
|---|---|---:|---:|---:|---:|---:|
| 0.20 | full64 | 99.79% | 0.00% | 64.00 | 768.00 | 1.000 |
| 0.20 | full48 | 98.70% | 0.00% | 48.00 | 576.00 | 1.000 |
| 0.20 | fixed16_48 | 98.80% | 0.00% | 64.00 | 736.00 | 2.000 |
| 0.20 | adaptive16_48 | 98.80% | 0.00% | 60.49 | 693.85 | 1.927 |
| 0.40 | full64 | 91.04% | 0.23% | 64.00 | 768.00 | 1.000 |
| 0.40 | full48 | 81.80% | 0.47% | 48.00 | 576.00 | 1.000 |
| 0.40 | fixed16_48 | 82.73% | 0.44% | 64.00 | 736.00 | 2.000 |
| 0.40 | adaptive16_48 | 82.73% | 0.44% | 62.65 | 719.80 | 1.972 |

All 7680 synthetic trials per arm have complete accounting; per-stratum (r<16 vs r>=16), top-1 accuracy, abstentions and stopping frequency are in receipt.json. Quantum windows and qubit-shots are proxies; extra provider initialization and queue overhead can dominate. The model must be tested at a fixed precision, fresh public toy circuit and genuinely independent hardware windows before any QPU time claim. No measured CPU/TPU throughput. No QPU consumed.

## TPU implementation contract
Let H be a batch of counting histograms and L[r,y]=log(P_r(y)) for a declared noise model; score H @ L.T. On a TPU, batch many independent synthetic histograms or reusable calibration hypotheses, use fixed padded shapes, charge compile/transfer/table construction, compare NumPy/CPU, optimized JAX CPU and TPU warm/cold separately. Include exact float64 host checks for close scores, fallback on uncertain ordering, and compare direct scoring to any structured factorized alternative. Dense matrix multiplication alone does not imply an efficiency win. For one tiny circuit CPU likely wins; require measured break-even. Do not count TPU speedup as QPU savings without actual end-to-end hardware allocation measurements.

## Next gates
Do not advance from this exploratory toy pilot alone. For width compare standard coherent QPE, semiclassical IQFT/recycled phase qubit with verified dynamic instruction support, reduced phase precision, and the staged statistical decoder. Match arithmetic, physical routing, decoder and outcome definitions, and charge both hardware jobs. Freeze accepted accuracy loss <=2 pp and a >=15% measured end-to-end resource reduction versus the strongest fixed-width baseline before collecting held-out results. Distinguish active logical wires, routed physical wires, native entangling count, depth, billed QPU seconds and verified recovery. No large-scale claim. Preserve the existing 17-qubit experiment as independent work. Reference: Griffiths–Niu (https://arxiv.org/abs/quant-ph/9511007), Ekerå (https://arxiv.org/abs/2201.07791), OpenAI tensor geometry (https://github.com/openai/math/tree/main/preprints/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026).
