# PHYCOMP-01G: topology-conditioned residual dispatch

**Verdict: FAIL. Retain graphmix as the CPU reference.** Continuation of [01F](../phycomp-01f/README.md) at 15e338f4febd96c20e78f6fb75bb5af40a8cc253. Frozen protocol: eebf9d46c75e3fa33d264ffd2135718ff4baed6f; implementation: 13d20737dd959a5e9756f3f6197c10297cdbe5e9; frozen tree: 0e5c8c0d80e94a04001ca77394d3adf9de424983, before held-out measurements.

## Design

Four generated heterogeneous graph families (sparse signed random, geometric, heterogeneous degree, overlapping soft domains); no community labels or evaluator targets passed to the sampler. Eight development graphs at sizes 12 and 16; 12 held-out graphs at sizes 12, 16, 20. Four chains per method/repeat, two separately salted held-out repeats. Paired starting states and RNG seeds across arms; execution order rotated. Each chain has an 80 ms measured horizon including per-chain feature computation and kernel setup, with setup and burn sharing the first 20 ms. Warmup and offline diagnostics excluded. Reference energy/spin/order/high-energy-occupancy values computed by finite Float64 Boltzmann enumeration. A pass requires every chain valid and within the 01F observable and ESS thresholds (energy .05; mean spin absolute error .10; order .10; high-energy occupancy .10; batch-means ESS >=20 when target variance >=1e-8). A graph passes only when all eight held-out chains pass. Worst score is the largest normalized observable error across those chains; ESS is a separate pass requirement.

The nine fixed methods preserve the intended stationary law by the signed-cluster residual MH argument and fixed graph-only mixtures. Four-replica PT follows 01F. The only tree feature selected is the largest component fraction of edges with |J| >= .7. If this fraction <= 0.7916666666666667, take a half-strength residual cluster step with probability 1/8 and graphmix otherwise; above it use graphmix. This dispatch is fixed by the graph, not the live chain state. On development the search considered 1544 candidates, including constant actions, and selected 8/8 passes with mean worst score .589831439 using recorded static leaf outcomes. Graphmix alone was 7/8, .638546418. Search took 2 ms on already available features and measured labels; it excludes the cost of collecting those labels and has no amortization claim. The test evaluates the actual dispatched implementation separately and charges its feature/setup time.

## Frozen held-out outcome

| Method | All-chain passes /12 | Mean worst normalized error | Repeat disagreements /12 |
|---|---:|---:|---:|
| graphmix (1.4) | 9 | 1.022305 | 1 |
| graphmix07 | 6 | 1.746022 | 2 |
| full | 3 | 8.435120 | 2 |
| quarter | 6 | 1.227669 | 1 |
| half_graph | 7 | 1.630890 | 2 |
| half_gibbs | 7 | 1.437493 | 1 |
| eighth_graph | 7 | 1.474427 | 3 |
| quarter_graph | 8 | 1.271978 | 1 |
| pt4 | 2 | 2.422615 | 4 |
| dispatch | 9 | 1.088502 | 2 |

Graphmix wins the frozen strongest-static ordering (pass count, then score). Dispatch selects graphmix on eight test graphs and eighth_graph on four. Exactly the same nine graphs pass dispatch and graphmix. Dispatch mean worst error increases 6.4753%; the required gains of 20 percentage points in pass rate and 20% in score both fail. Family guard passes, with no additional family failures. Repeat disagreements count graphs for which the two four-chain repeat verdicts differ. They do not mean invalid execution.

| Family | Graphmix passes /3 | Dispatch passes /3 | Graphmix score | Dispatch score |
|---|---:|---:|---:|---:|
| Sparse | 2 | 2 | .897871 | .960592 |
| Geometric | 3 | 3 | .578644 | .644459 |
| Heterodegree | 3 | 3 | .398776 | .517205 |
| Overlap | 1 | 1 | 2.213928 | 2.231753 |

Graphmix and dispatch both pass 4/4, 2/4, 3/4 at n=12,16,20. All methods by size and family, chain quality, counts and repeat results appear in summary.json and original receipts.

## Oracle and next boundary

An observed-timing retrospective oracle choosing a static arm by pass then score on each test graph passes 10/12 with mean worst score .556869. It improves the recorded legacy score by 45.5281% and the pass rate by just 8.3333 points. Even the observed oracle misses the preregistered pass-gain target. This is a descriptive oracle over recorded outcomes; timing noise and untested kernels prevent a mathematical upper bound on future runs.

The residual kernels are not uniformly inferior on individual graphs: e.g. the eighth mixture rescues n=16 sparse, while half_graph scores .503921 versus .607991 for graphmix on n=20 geometric. Full cluster passes only 3/12. The two overlap failures at n=16 and n=20 defeat all nine static methods under the all-chain requirement. At n=20 overlap, quarter has score 1.132814 versus 5.264389 for graphmix, a useful targeted mechanism lead, with no pass. Changing the graphmix threshold alone is insufficient. The n=20 overlap and n=16 overlap cases are candidates for predeclared, independent replicate experiments with threshold ladders or stronger moves; use fresh fixtures and fixed equal-time comparator. Do not use these test outcomes to retroactively select another tree or authorize neural scaling.

## Reproducibility

- 20 timed graph receipts: 288 dev + 960 test chains, 1248 total, 13,201,888 recorded transitions, 4,336,648 burn transitions, 99,858 aggregate measured chain ms. Zero invalid chains, max elapsed 81 ms; 1148/1248 setups measured as zero with the millisecond clock.
- 4,751,360 enumerated states across the 20 graphs; independent direct-reference checks on all eight n=12 graphs; 1161 Gray/direct checks; 21 normalization checks including smoke.
- Nine six-spin stationary marginal smoke comparisons, each 32,768 one-step draws, TV .01356-.01957 below .07; exact replay of smoke. This is a stochastic sanity check, not an exact invariance certificate.
- 271 ancestor logical/hash seed identities and 20 fresh identities verified distinct. All 20 count-replay receipts match archived JSON, including selected arms, metrics, states and recorded timing fields; frozen fit replay matches with timing excluded; independent audit of chain validity/pass/score/paired starts and summary byte replay pass.
- CPU V8 isolates only. No GPU, QPU, TSU, energy or power measurement. Timing receipts are observed runs, not reproducible wall-clock timings. Timing, JIT, and host placement were uncontrolled. One graph per family/size is inadequate for population inference. ESS and finite observable checks do not establish global mixing or certify probabilities. Numerical reference checks use Float64, not interval arithmetic.

From this directory, Node CLI commands (native Node not run; V8 count replays executed; cross-runtime bit equality untested):

    node campaign.cjs selftest
    node campaign.cjs fit dev-12-{0,1,2,3}.json dev-16-{0,1,2,3}.json
    node campaign.cjs replay dev 12 0 - dev-12-0.json
    node campaign.cjs replay test 20 3 fit.json test-20-3.json
    node aggregate.cjs > /tmp/01g-summary.json
    cmp summary.json /tmp/01g-summary.json

Repeat the replay command for each stage, n, j using the corresponding receipt. The fit command recomputes the tree and development statistics; fit clock and provenance metadata are outside the deterministic comparison. The timed mode creates new measurements; preserve frozen receipts. The aggregate checks Git blob identity against replay manifests and frozen dev identities. No decision to scale training follows from this negative gate.
