# PHYCOMP-01D: signed clusters and tuned replica exchange

**KERNEL_GATE_FAIL; SELECTOR_HEADROOM_PASS_PROXY_ONLY.** CPU-only continuation of [01C](../phycomp-01c/README.md). Protocol frozen at b3c6aef82f164ac621ecd14fda0ddbbe2da5e35b, implementation ebd8e59c81e3dddd04b9e360154a3d0df446229d, temperature frozen in dev receipt 5232a2c25d4511471d177241370058655cf3785c before test. An initial pre-commit syntax check failed; corrected before the committed implementation and any evaluation.

## Method

20 six-spin development graphs and 40 fresh test graphs (20 six-spin, 20 eight-spin), five families, eight test instances per family. All 180 logical and hashed seeds including 01C are distinct. Retain 13 prior stationary actions and add a signed cluster kernel and tuned two-replica parallel tempering. Hot inverse-temperature fractions .2/.5/.8 yielded development mean TV .296455/.446092/.516233 at proxy budget 512; .2 selected before testing. Exact-law evaluation means full-state float64 propagation from the energy minimum and its complement; report the worse of these two TVs. These are stress starts, not global mixing certificates.

For signed clusters, let E(s)=-sum_e J_e s_i s_j -sum_i h_i s_i, beta>0. Factor each edge's Boltzmann term:
exp(beta J_e s_i s_j)=exp(-beta |J_e|)[1+(exp(2 beta |J_e|)-1)1_{s_i s_j=sgn J_e}].
Conditional on s, independently occupy satisfied bonds with probability 1-exp(-2 beta |J_e|). The occupied constraints are consistent because the current spin assignment satisfies them. Conditional on the occupied bonds, each connected component B has two allowed relative orientations. The probability of flipping its current orientation is 1/(1+exp(2 beta sum_{i in B} h_i s_i)). The resulting cluster kernel is a two-block Gibbs marginal, hence reversible with respect to pi. The derivation allows frustrated signs and nonzero fields. It supplies no uniform rapid-mixing guarantee.

The enumerator constructs all conditional bond and orientation probabilities for each spin state. An independent constraint-filtering row reference on all 20 six-spin test instances uses no DSU or component flip probabilities. For each of the 40 test instances, 16,384 independently seeded one-step draws from a fixed start compare the actual stochastic sampler against its enumerated row. At most .025436 TV discrepancy; maximum independent-reference TV 3.714e-16. Zero-edge cases agree with the independent-spin law in one transition.

PT uses full single-site sweeps in each replica and one Metropolis swap; joint stationary law is pi_beta times pi_(.2 beta). Only two temperatures and a single swap schedule are tested. Cold-marginal TV need not contract in general; the 40 evaluated cold-TV curves showed zero upward increments exceeding 1e-10. Finite-menu oracle values are calculated at the stipulated remaining budget, not a claim of general PT marginal monotonicity.

## Matched proxy-budget results

At 512 structural cost units (lower mean TV is better; best old is selected retrospectively within each stratum):

| Family | Best old action | Best old TV | Signed cluster TV | Tuned PT TV | Best expanded TV | Static gain |
|---|---|---:|---:|---:|---:|---:|
| Ring | global+graph14 | .00115770 | .00016262 | .412327 | .00016262 | 85.95% |
| Glass | Gibbs+global | .03728058 | .321180 | .490990 | .03728058 | 0% |
| Independent | colored sweep | 2.12e-16 | 1.46e-15 | 4.55e-16 | 2.12e-16 | numerical floor |
| Modular | global+graph14 | .00074821 | .08357394 | .437393 | .00074821 | 0% |
| Grid | global+graph14 | .00220951 | .11988751 | .357205 | .00220951 | 0% |

Ring gain rises to 99.85% at 1024 proxy units (best old .00009608, signed cluster 1.40e-7). At n=6 alone the best old ring action wins; at n=8 cluster improves mean TV by 87.04%. The ring result is a conditional finite-size effect, not asymptotic evidence. Signed clusters and tuned PT do not improve strongest static means on modular, grid or glass. The primary static-kernel gate requiring >=20% on modular and grid fails.

## Does the expanded menu restore selector headroom?

At budget 512 and additional 32-unit selection charge:

| Family | Old-menu oracle TV | Expanded-menu oracle TV | Expanded headroom vs best expanded static | Cluster wins (of 8) |
|---|---:|---:|---:|---:|
| Ring | .00088339 | .00015513 | 4.60% | 5 |
| Glass | .04077178 | .04077178 | -9.36% | 0 |
| Modular | .00052255 | .00052255 | 30.16% | 0 |
| Grid | .00259810 | .00132875 | 39.86% | 4 |

Both modular and grid exceed the frozen 20% headroom diagnostic. On modular the entire improvement already exists in the old menu on these fresh graphs. On grids, adding signed cluster cuts the 32-unit oracle TV by 48.86% compared with the old-menu oracle on the same fixtures. The oracle selects cluster four times and global+graph14 four times. On grid the cluster-only mean loses badly; aggregate advantage depends on knowing when to use it. At 1024, the charged expanded oracle improves on the expanded static mean by 50.45% for modular and 94.33% for grid; the latter is sensitive to very small absolute errors. Fresh 01D instances have different sizes and seeds than 01C, so their headroom is not a direct before/after comparison.

No actual trained selector is evaluated here. The finite pure-action oracle can use test-instance outcome knowledge. It is an optimistic ceiling under its cost model, not an achievable policy or a lower bound for arbitrary adaptive kernels.

## Actual CPU timing diagnostic

Ten separate throughput graphs (n=8 and n=24 per family), five stochastic implementations, three trials of 10,000 transitions with 1,000 warmup transitions each. 1,500,000 timed transitions, 150,000 warmup. Median elapsed ms per 10,000 transitions:

| Family / n | Cluster | Global+graph14 | Gibbs+global | Color | Tuned PT |
|---|---:|---:|---:|---:|---:|
| Ring / 8 | 74 | 23 | 20 | 108 | 277 |
| Ring / 24 | 239 | 27 | 19 | 341 | 773 |
| Glass / 8 | 138 | 27 | 33 | 162 | 417 |
| Glass / 24 | 435 | 32 | 25 | 523 | 1456 |
| Independent / 8 | 44 | 10 | 10 | 42 | 109 |
| Independent / 24 | 116 | 14 | 14 | 137 | 324 |
| Modular / 8 | 145 | 25 | 23 | 160 | 469 |
| Modular / 24 | 856 | 55 | 49 | 1151 | 3406 |
| Grid / 8 | 93 | 21 | 18 | 110 | 327 |
| Grid / 24 | 329 | 28 | 26 | 381 | 1131 |

Measured in the connector V8 isolate using Date.now (millisecond resolution). Timed loops perform actual stochastic updates, including rejection, after shared graph setup (0–2 ms for all implementations together, excluded from transition timings). JIT, scheduling, CPU identity, memory behavior and implementation efficiency are uncontrolled. A cluster transition and a single-spin transition do different amounts of work. The n=24 graphs test throughput only.

For the four n=8 ring test fixtures, combine the separate ring timing estimate with exact-law steps to TV <=.01: upper median 29.6 microseconds cluster vs 80.5 microseconds global+graph14 (4/4 reached for each), estimated 2.72x improvement excluding setup. For grid, cluster reaches the threshold on only 2/4, global+graph14 reaches it on 4/4; conditional medians cannot establish a general win. This cross-graph timing-normalized calculation is exploratory. Full matched per-instance end-to-end measured cost to quality remains untested. No actual-cost or joule gate is claimed.

## Verification

60 finite systems; 4,227,840 numerical audit events, including 693,120 cluster detailed-balance checks, 1,392,640 transition-entry checks, 6,400 row-sum checks, 278,528 independent exact-row comparisons, 20 independent reference comparisons and 40 seeded stochastic row comparisons. 814,080 PT swap checks and 100 joint stationarity checks. All six deterministic dev/test receipts downloaded and replayed byte-identically in V8. Timing records are measured observations, not deterministic replay targets. No GPU/QPU/Colab/TSU calls, Lean proof, interval certification, energy measurement or general complexity claim. Cost prices and thresholds were declared for this CPU pilot and do not represent hardware operations or joules.

From repo root (Node CLI command provided; V8 replay executed, cross-runtime bit equality untested):

    cd research/phycomp-01d
    node campaign.cjs dev > /tmp/01d-dev.json
    cmp dev.json /tmp/01d-dev.json
    for pair in 0:ring 1:glass 2:independent 3:modular 4:grid; do
      i=${pair%:*}; f=${pair#*:}
      node campaign.cjs test dev.json "$i" > "/tmp/01d-$f.json"
      cmp "test-$f.json" "/tmp/01d-$f.json"
      node campaign.cjs timing dev.json "$i" > "/tmp/01d-timing-$f.json"
    done
    node aggregate.cjs > /tmp/01d-summary.json
    cmp summary.json /tmp/01d-summary.json

The timing command writes fresh, nonidentical measurements; aggregate uses the checked-in timing files. The pinned summary includes all source/protocol/receipt blob identities and the parent-seed audit.

## PHYCOMP-01E candidate: partial-bond clusters with residual correction (unexecuted)

Decompose the energy E=E0+Er by choosing deterministic input-graph-dependent fractions r_e in [0,1]. E0 retains r_e J_e and all fields; Er contains (1-r_e) J_e and no fields. Apply the signed-cluster Gibbs marginal Q0 reversible with respect to pi0 proportional to exp(-beta E0). Accept the proposed spin state t from s with
a(s,t)=min(1,exp(-beta[Er(t)-Er(s)])).
Detailed balance follows since pi(s)Q0(s,t)=const*pi0(s)Q0(s,t)exp(-beta Er(s)); multiplying by a gives const*pi0(s)Q0(s,t)min(exp(-beta Er(s)),exp(-beta Er(t))), symmetric in s,t. Add self-loops for rejection. Edge fractions must be frozen given the graph (state-dependent changes require a new correction). The full cluster case r=1 is recovered; r=0 is an independent field-only proposal with residual interaction correction. Exactness alone says nothing about acceptance, mixing, or cheap implementation.

Hypothesis: sparse weak/frustrating bridges can be suppressed in the proposal while the residual Metropolis correction preserves the original frustrated target. Measure component-size distributions, residual acceptance, exact TV, per-instance oracle regret, and actual CPU transition cost, including edge selection and setup. Freeze a small fraction/threshold menu on new graphs, compare against all 15 actions, signed cluster mixtures, and stronger tempering where tractable. For n=16+ use independently initialized chains and calibrated observable diagnostics; retain small exact tests. The signed-cluster result supports testing this kernel construction on CPU. It does not justify larger neural training on its own.
