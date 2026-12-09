# Retrospective full-spectrum audit

The registered public spin-clock job is archived at [90d502b](https://github.com/patrickdugan/hybrid-notebook/tree/90d502b0c4d0351fcf071ab88989ce0730daccdc/research/phase_clock/fez_spin05/). The [supplement](SUPPLEMENT.md#peak-bin-excess-by-pub) already records the PUB and bin-removal comparison. This independent CPU calculation replays all eight archived PUB totals and all four control counts against the registered analysis.

| Pooled metric | Hybrid | Coherent |
|---|---:|---:|
| TV from uniform | 0.022461 | 0.038086 |
| TV from ideal | 0.471428 | 0.448980 |
| Centered cosine with ideal | 0.314260 | 0.694395 |
| Least-squares ideal-direction projection | 1.4861% | 5.6088% |
| Projection, PUB A | 2.3387% | 4.2403% |
| Projection, PUB B | 0.6334% | 6.9774% |

For empirical probabilities f, known ideal probabilities p and uniform vector u, the projection is dot(f-u,p-u)/dot(p-u,p-u). The centered cosine normalizes the same numerator by both vector norms. Uniform itself has TV distance 0.482170 from ideal. Both measured spectra remain near uniform. The coherent arm has greater descriptive ideal-shaped alignment. Neither a physical mixture channel nor physical gate fidelity follows from these projections.

The coherent residual excess after removing bins 10 and 13 is +11 and +35 counts in the two PUBs. The hybrid residual after removing bin 3 is +15 and +2 counts. These selected bin removals and the projection are retrospective. The PUBs share one hardware job; they are not independent device replications. No new inferential claim, change to the registered decisions, or new QPU expenditure.

Reproduce with `node diagnose_spectrum.mjs`. The script checks the five source Git blobs and executes six replay/negative checks. Its diagnostic and test functions were executed against the exact connector-retrieved input files during this review; the standalone Node filesystem wrapper was not executed. [Machine-readable receipt](artifacts/retrospective-spectrum.json).
