# TG-SHOR-04 post-result diagnostic: output-bin redistribution and feedback memory

Retrospective CPU-only analysis of the frozen [registered result](https://github.com/patrickdugan/hybrid-notebook/blob/d62d70e34a409d13f4734c5399265e0cd3f502fd/research/shor_toy_efficiency/tensor_stage04/RESULTS.md). No alteration of the primary failed advancement gate. No new confirmatory tests, QPU usage, or causal attribution. Input count, registry summary and registered-result Git blob pins in receipt.json; every PUB is schema-validated and four accepted-bin recovery rates are replayed.

## Accepted-bin mass decomposition

| Outcome | Ideal % | Coherent count | Block2 count | Change |
|---|---:|---:|---:|---:|
| 0101 | 22.951 | 192 | 173 | -19 |
| 0110 | 5.887 | 171 | 102 | -69 |
| 1010 | 5.887 | 100 | 95 | -5 |
| 1011 | 22.951 | 209 | 210 | 1 |

The loss is 92 accepted outcomes, 69 from 0110 (75% of net). The coherent arm overproduces this bin relative to the ideal 5.887%; block2 is nearer ideal (4.980%). Block2's zero-bin mass rises by 144 and 1111 by 100 counts. This is redistribution, not a tracked migration of individual shots. Outcome 0110 was selected after seeing results; no separate significance claim.

## Low-bit prefix decomposition

Let u=y mod 4, P(u) the mass, s(u)=P(accepted|u). Then S=sum_u P(u)s(u). For two arms, S_B-S_A = sum_u (P_B-P_A)(s_B+s_A)/2 + sum_u (s_B-s_A)(P_B+P_A)/2 exactly. In block2 the lower two bits are measured first. Coherent measures the full output at the end; its prefix is only a marginal of that output. These are descriptive contributions of final output probabilities, not identification of a physical error location.

| Low bits | Ideal mass % | Coherent mass % | Block2 mass % | Coherent conditional success % | Block2 conditional success % |
|---|---:|---:|---:|---:|---:|
| 00 | 37.500 | 29.736 | 34.766 | 0.000 | 0.000 |
| 01 | 25.000 | 21.045 | 22.363 | 44.548 | 37.773 |
| 10 | 12.500 | 24.268 | 16.650 | 54.527 | 57.771 |
| 11 | 25.000 | 24.951 | 26.221 | 40.900 | 39.106 |

Pooled recovery difference -4.492 pp = prefix-mass term -3.226 pp + within-prefix term -1.266 pp. Prefix mass term accounts for 71.82% of net difference. Job 1 terms -4.256 and -0.529 pp; job 2 -2.234 and -1.966 pp. In both windows, prefix 10 mass is smaller for block2. The block2 prefix 10 conditional success is descriptively *higher* when pooled.

Relative to the ideal distribution, block2's prefix contribution is 2.244 pp and conditional contribution -31.601 pp, whereas coherent's are 6.022 and -30.886 pp. Thus the relative-to-coherent result must not be mistaken for a diagnosis of the full ideal-to-hardware loss.

## Feedback-chain memory

The two deterministic controls measure bits in order from least to most significant and feed the observed previous bit forward. Define suffix-run error as the first chronological wrong bit followed by all remaining bits wrong (XOR masks 1000,1100,1110,1111). Of 172 wrong control shots, 165 (95.930%) are suffix runs.

| Job | Expected word | Wrong shots | Suffix runs | Chronological bit errors |
|---|---|---:|---:|---|
| 1 | 0000 | 16 | 15 | 3, 8, 14, 15 |
| 1 | 1111 | 72 | 69 | 8, 27, 52, 69 |
| 2 | 0000 | 15 | 12 | 5, 10, 12, 12 |
| 2 | 1111 | 69 | 69 | 5, 30, 50, 69 |

A descriptive two-state Markov copy-chain fitted from one job estimates the first-bit error separately for each intended starting bit, then a common observed-bit transition matrix for the later three measurements, pooling both controls. A competing model assumes independent per-bit errors for each expected constant word. Fit on job 1, predict job 2, and reverse; use all counts and report all four directions. No fitted parameters from the test job.

| Train → test | Expected bit | Independent TV | Markov TV |
|---|---:|---:|---:|
| 1 → 2 | 0 | 0.035303 | 0.006422 |
| 1 → 2 | 1 | 0.122867 | 0.006536 |
| 2 → 1 | 0 | 0.035471 | 0.005510 |
| 2 → 1 | 1 | 0.118355 | 0.007645 |

Mean cross-window TV 0.077999 vs 0.006528. This strongly favors a correlated copy-chain description *on the deterministic feedback controls*. It is not a calibrated phase-feedback noise model for order-finding. Reusing those marginal bit-error rates as independent final-output flips applied to the ideal distribution predicts 52.614% and 52.510% order recovery for the two test windows. The actual block2 values are 28.906% and 27.734%; that hypothetical transfer model is inadequate. The constant-word controls are not randomized all-input readout calibration. Even under the hypothetical stronger interpretation as two columns of a common 16-by-16 stochastic output channel, its other 14 columns are unconstrained. The ideal-input acceptance bounds then span [0.001%, 66.125%] and [0.033%, 66.157%]. No inverse readout correction or mechanism inference is justified.

## Synthetic phase-refresh stress control

For a fixed period-three synthetic phase mixture and two-bit blocks, compute the finite Fourier kernel exactly as in TG-SHOR-02, either retaining the same latent eigenphase across blocks or independently refreshing it at the block boundary. Retained law reproduces the frozen ideal reference to numerical precision. The refresh control has TV 0.504741 from ideal and preserves the first-block marginal. This models a hypothetical complete loss of inter-block phase information, not actual device noise.

Fit a convex blend of ideal and uniform distributions, or of ideal, uniform, and refresh distributions, on the 101-point weight grid (1% resolution, nonnegative weights summing to 1). Minimize training cross entropy, then score the other job's block2 distribution. Swap jobs. These are post-hoc development models and no new tests are preregistered.

| Train → test | Model | Ideal weight | Uniform weight | Refresh weight | Test TV | Test cross entropy (nats) |
|---|---|---:|---:|---:|---:|---:|
| 1 → 2 | ideal_uniform | 0.36 | 0.64 | 0.00 | 0.123939 | 2.644988 |
| 1 → 2 | ideal_uniform_refresh | 0.28 | 0.36 | 0.36 | 0.101079 | 2.633636 |
| 2 → 1 | ideal_uniform | 0.33 | 0.67 | 0.00 | 0.117946 | 2.621817 |
| 2 → 1 | ideal_uniform_refresh | 0.25 | 0.39 | 0.36 | 0.102831 | 2.611100 |

The candidate mixtures cannot diagnose a physical work-register reset: the synthetic refresh kernel shares the ideal first-block marginal, and blending uniform merely moves it toward 25% per prefix. The block2 prefix 10 mass is above ideal and below coherent; the nonuniform 1111 excess and the other residuals need more than a one-parameter attenuation description. Model weights have no physical interpretation or uncertainty estimate. Two windows on one device, same reported calibration, are not independent noise environments.

## Research disposition

Retain the negative registered outcome. The important next question is whether errors observed in simple copy-feedback controls transfer to the phase-feedback paths; the current controls do not identify that. A CPU study can characterize the finite synthetic response and simulate different correlation mechanisms without claiming recovery or runtime improvement. The larger-width experiment has not advanced. The existing 84 s balance stays intact.

Run `node research/shor_toy_efficiency/tensor_stage04/diagnostics/diagnose.mjs` and compare its output with the computational payload in receipt.json (drop the four source metadata fields). The workflow also reruns the original hardware-result verifier. No IBM connection.
