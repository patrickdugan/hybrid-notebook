# HN-TAG-QSIM-01 · When does tensor compactness predict quantum resources?

Astra + IBM Quantum resource geometry study · 27 December 2026 · 55 finite instances · CPU and offline compilation

[Theorems and proofs](THEOREM.md) · [Certificates](CERTIFICATES.md) · [Resource frontier](data/frontier.csv) · [IBM experiment](PILOT.md) · [Reproduce](#reproduce)

**The answer depends on which resource crosses the cut.** In an ordered, single-pass generator, the smallest possible quantum memory dimension equals the smallest admissible MPS bond. In a fixed line circuit the same cut data give necessary gate counts. They leave out how far correlations have to travel. Even the complete ordered Schmidt spectra can hide a factor of $n/4$ in optimal circuit depth.

![Necessary spin-chain bonds, optimal graph preparation depth, and the measured tradeoff between MPS storage and CPU time](frontier.png)

### A sharp counterexample

Every nontrivial prefix of a path, star or clique graph state has exactly two equal Schmidt probabilities. On a line with local gates and nearest-neighbor CZs, all three require exactly $n-1$ entanglers for even $n\ge4$. Yet the minimum entangling depth is two for the path and $n/2$ for each of the others. This survives a global trace-distance allowance of 0.05. The [proof](THEOREM.md) combines cut capacity with endpoint light cones. A constructive circuit reaches both optima in each family.

| 12-site target | Direct routed CZs | Minimum CZs | Minimum CZ depth | Verified construction |
|---|---:|---:|---:|---|
| Path | 11 | 11 | 2 | Even and odd edge layers |
| Star | 341 | 11 | 6 | Spread GHZ outward, rotate leaves |
| Clique | 1,386 | 11 | 6 | Same spread, then local rotations |

The direct construction literally moves an endpoint along the line and restores its position after every nonlocal edge. It is intentionally simple. The [15 synthesis controls](data/synthesis.csv) verify the better preparations by independent statevector comparison after compilation. The 1,386-to-11 change compares two implementations of the **same target state**. It is neither a measured device speedup nor a claim about a production optimizer.

## Measured versus predicted

Thirty spin cases use $n=4,6,8,10,12$, one, two or four kicks, and two coupling strengths. Each kick applies $R_X(2\alpha)$ at every site and $R_{ZZ}(2\beta)$ on open-chain neighbors. The cosine and sine pairs are $(4,3)/5$ for the field, $(99,20)/101$ for weak coupling and $(4,3)/5$ for strong coupling. The discrete dynamics define the problem. The other 25 cases are path, star, clique, adjacent matching and half-chain matching graph states on the same five sizes.

For each ordered cut we enclose the squared Schmidt coefficients. A necessary bond retains at least $1-\epsilon^2$ weight on that cut. A sufficient global MPS follows by assigning $\epsilon^2/(n-1)$ discarded probability to each cut. The [replay](audit.py) checks the enclosures and the actual dyadic tensor outputs with integer arithmetic. We use $\epsilon=0.05$ throughout. A passing simulation cap is the first passing power of two in the sweep. It is an algorithm-specific result.

| 12 sites | Best trial bag | Necessary–sufficient bond | First passing cap | Trace distance upper bound | CZ lower bound | Direct CZs predicted / compiled |
|---|---:|---:|---:|---:|---:|---:|
| Weak, 1 kick | 2 | 2 | 2 | 0.000000000001 | 11 | 22 / 22 |
| Strong, 1 kick | 2 | 2 | 2 | 0.000000000001 | 11 | 22 / 22 |
| Weak, 2 kicks | 3 | 2–3 | 4 | 0.000000000001 | 11 | 44 / 44 |
| Strong, 2 kicks | 3 | 4 | 4 | 0.000000000001 | 20 | 44 / 44 |
| Weak, 4 kicks | 5 | 3–4 | 4 | 0.019111 | 20 | 88 / 88 |
| Strong, 4 kicks | 5 | 14–16 | 16 | 0.000000000001 | 32 | 88 / 88 |
| Path | 2 | 2 | 2 | 0.000000000001 | 11 | 11 / 11 |
| Star | 2 | 2 | 2 | 0 | 11 | 341 / 341 |
| Clique | 12 | 2 | 4 | 0 | 11 | 1,386 / 1,386 |
| Adjacent matching | 2 | 2 | 2 | 0 | 6 | 6 / 6 |
| Half-chain matching | 2 | 64 | 64 | 0.000000000002 | 36 | 186 / 186 |

**Bond predictions.** The individual rank thresholds resolve on all 385 cuts. The global spectral bounds coincide on 44 cases. A separate [full-vector rounding experiment](data/rounding.csv) certifies the lower bound is attainable in four more. Seven minima remain open. Four weak four-kick cases with 6–12 sites have bounds 3–4, the weak 12-site two-kick case has 2–3, and the strong four-kick cases with 10 and 12 sites have 14–15 and 14–16 after rounding. Failure of one rounding procedure cannot rule out a better approximation.

**Contraction predictions.** The scalar query is $\langle +^{\otimes n}|\psi\rangle$. The best of three specified variable orders predicts a largest dense product of $2^b$ entries. Across all 55 cases the instrumented product size matched the scope calculation. For the 12-site four-kick problem the first sweep gives $b=13$ and a column sweep gives $b=5$. The star changes from 12 to 2 when leaves go first. The clique has unavoidable bag size 12 in this factorization. Both matchings have bag size two despite the 32-fold difference in ordered bond.

**Physical predictions.** A direct spin circuit has $2t(n-1)$ CZs. Each graph edge of length $\ell$ costs $1+6(\ell-1)$ CZs with the chosen SWAP rule. A per-wire occupancy calculation predicts entangling depth. Both predictions match all 55 compiled circuits on the local FakeFez snapshot at optimization level zero. This checks a transparent cost model of a fixed compiler policy. It does not validate timing or noise on a QPU.

## Matched CPU experiment

The three methods produce full states from the same initial states, site labels and logical gates. The integer and MPS methods use their own kernels. Aer receives the logical circuit without the MPS implementation's extra moves. Every timed path returns a normalized dense vector. The exact path also retains the integer numerator, and the MPS path retains its quantized cores.

| 12-site instance | Dense exact oracle, ms | MPS, ms | Aer statevector, ms | MPS entries / dense |
|---|---:|---:|---:|---:|
| Weak, 4 kicks | 353.891 | 11.641 | 8.183 | 296 / 4,096 |
| Strong, 4 kicks | 402.055 | 12.943 | 7.609 | 2,728 / 4,096 |
| Path | 1.624 | 2.900 | 2.571 | 88 / 4,096 |
| Clique | 2.754 | 59.480 | 4.858 | 88 / 4,096 |
| Half-chain matching | 1.141 | 13.377 | 2.752 | 10,920 / 4,096 |

The exact oracle uses Gaussian integers for the spin dynamics and direct basis signs for graph states. The MPS method moves an orthogonality center by QR and truncates each adjacent update by SVD. Aer uses conventional double-precision statevectors. The scalar contraction is a separate query, excluded from this timing comparison. One warm-up and five sequential timings per method and cap use a single BLAS thread and one Aer worker, with the simulator object created once. Timings include per-call circuit construction or gate generation and readout. They exclude certification, cap selection, compiler analysis and startup. Selecting the first passing cap uses the exact reference retrospectively. Entry counts describe the stored representation before dense readout, excluding scratch space and integer bit lengths.

**Negative results.** MPS stored fewer complex entries in 35 cases but ran slower than Aer in 23 of those. The integer oracle had the fastest median in 37 cases, Aer in 13 and MPS in five. These are small, sequential, host-specific samples with visible variability. They support no general speed ranking. The clique's final bond is two, yet the routed evolution with cap two gave distance 0.99319 at 12 sites. Cap four gave an exact dyadic output. Conversely, the weak four-kick 12-site cap-four run had a summed local truncation diagnostic of 0.05107 but certified global distance at most 0.019111. Local error sums can be conservative.

The maximum phase-aligned Aer vector error was $2.33\times10^{-15}$, the maximum compiled error was $3.39\times10^{-14}$ rounded upward, and the maximum scalar error was below $1.67\times10^{-15}$. The largest verified full-cap MPS trace distance was at most $2\times10^{-12}$. The [IBM pilot](PILOT.md) uses four fixed spin chains, eight measurement circuits and 12 prespecified estimates. Only ideal and snapshot-noise simulations ran. **Zero QPU seconds were used.** No live reliability or usage frontier is claimed.

## Reproduce

From this directory in a fresh Python 3.12 environment, run the following commands. Verification requires no credentials, cloud connection or hardware.

```sh
python -m pip install -r requirements.txt
python audit.py
```

The audit verifies [file hashes](SHA256SUMS), seven unit tests, 55 instances, 385 cuts, 275 simulation certificates, 19 extra rounding certificates, 15 synthesis controls, benchmark coverage, native circuits, and both sets of offline counts. To repeat the experiments without replacing the release, use a fresh output directory.

```sh
python run.py generate --dir replay/data
python run.py verify --dir replay/data
python compression.py generate --dir replay/data
python compression.py verify --dir replay/data
python synthesis.py generate --dir replay/data
python synthesis.py verify --dir replay/data
python pilot.py build --dir replay/pilot
python pilot.py verify --dir replay/pilot
```

`python figure.py` redraws the figure from the published tables. `manifest.py` is for preparing a new release. Verification never rewrites hashes. A fresh run can have different timings, SVD choices on degenerate subspaces, floating residuals or seeded simulation details across platforms. The saved integer witnesses allow verification without depending on the chosen singular vectors.

| Artifact | Contents |
|---|---|
| [Summary](data/summary.json) and [environment](data/environment.json) | Aggregate counts and package versions |
| [Frontier](data/frontier.csv) | One row per case, structural bounds, passing cap, native costs and times |
| [All caps](data/trials.csv) and [timings](data/timing.csv) | Failed trials included, integer error units of $10^{-12}$, five raw samples in ns |
| [Schmidt bounds](data/spectra.json) and [witnesses](data/witnesses.npz) | Per-cut enclosures and integer verifier inputs |
| [Rounding](data/rounding.csv) and [cores](data/rounding.npz) | Additional direct compression trials |
| [Synthesis](data/synthesis.csv) | Direct and optimal constructions on the same line |
| [Pilot plan](pilot/plan.json) | Exact fractions, budgets, basis order and compiled metrics |

The study builds on standard contraction, tensor train, graph-state and sequential-generation results cited in [the proof notes](THEOREM.md#context-and-attribution). The scope is finite spin and graph simulation. No comparison uses a paid service.
