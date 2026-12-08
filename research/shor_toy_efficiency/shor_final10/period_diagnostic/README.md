# Exploratory period-template diagnostic (post hoc)

The registered ten-wire Fez feasibility gate remains failed: 210/1024 accepted, interval [0.16264,0.24752], TV to ideal 0.62636. This supplement explores whether a weak histogram-level signal survives in the same data. There are no new shots, no change to the registered analysis, no hardware performance claim.

Source: frozen [raw counts](../hardware_execution/counts.json), Git blob c324d37d9c15954ee7e96caa9c91d16b7373d04f, job dcbsfdko36ts73d69h4g. The earlier evaluator fixed period five before hardware. The *diagnostic*, template family, zero-conditioning and noise models were chosen after the failed result.

## Method

For each candidate r=2,...,31, compute the Fourier marginal of 32 equal-weight inputs grouped by residue modulo r. Fit one parameter alpha in [0,1] to (1-alpha) b + alpha t_r, where b is a background and t_r a normalized ideal template. Rank by twice the log likelihood gain over the background. The three comparisons use all shots with uniform background, nonzero shots with uniform background, and nonzero shots with a five-bit exponential-family background matching observed bit marginals. The zero outcome is shared across period templates, and zero conditioning is a diagnostic sensitivity analysis; no shots are removed from the registered test. For the last comparison, fit the bit background under the null and freeze it while fitting each mixture. This is not joint nuisance optimization, and the mixture coefficient is not fidelity.

Generate 8192 independent multinomial CPU histograms per background, using NumPy PCG64 seed 26061208. Refit the five-bit null on each simulated histogram for its comparison. Compute (exceedances+1)/(8192+1) for the known-period likelihood gain and for the maximum over all 30 candidate gains. These are Monte Carlo noise-tail estimates under specific retrospective models, not preregistered p-values; the fitted-null bootstrap is approximate, and the scan correction is only within a comparison, not across the three analysis choices. Independent-shot models do not cover drift, correlated errors, entangling noise or arbitrary background structure.

| Background | Shots | Period 5 rank | Period 5 alpha | Fixed-period tail | Max-scan tail |
|---|---:|---:|---:|---:|---:|
| All-shot uniform | 1024 | 2/30 | 0.073907 | 0.000122 (0 hits) | 0.000366 (2 hits) |
| Nonzero uniform | 968 | 1/30 | 0.043168 | 0.005615 (45 hits) | 0.132430 (1084 hits) |
| Nonzero bit biases | 968 | 1/30 | 0.041591 | 0.006591 (53 hits) | 0.098743 (808 hits) |

The all-shot scan rejects a uniform-shape explanation in this model but ranks period two first. The strong shared zero peak (56 shots) motivates the nonzero sensitivity diagnostic. In both conditional comparisons period five is the top template, with a small fitted ideal component and fixed-target evidence against the specified backgrounds. The blind scan does not reach a 0.05 threshold in either conditional comparison. This is an exploratory residual alignment, not validated recovery of an unknown order. Keep the main paper's negative feasibility conclusion unchanged. A publication can cite this result as a diagnostic hypothesis for future independent confirmation; no further QPU run is requested.

## Replay

Python 3.12 and NumPy 2.3.5. Run from this directory:

```sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python scan.py --out /tmp/final10-period.json --verify
```

Four deterministic controls check template normalization, the prior ideal acceptance probability, uniform negative control and ideal period-five positive control. expected.json preserves locally measured outputs; verification matches all counts, rankings and Monte Carlo exceedances exactly and numerical fits within 1e-8. The full replay includes all 90 candidate fits and three fitted backgrounds. This is a CPU-only supplemental analysis.
