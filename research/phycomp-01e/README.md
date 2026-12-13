# PHYCOMP-01E: residual-corrected partial-bond clusters

**FAIL_PROXY_GATE; N16_MODULAR_SIGNAL_EXPLORATORY.** CPU-only continuation of [01D](../phycomp-01d/README.md). Frozen protocol 5a088f3de94395d3b0c6ae139d79d2fc17e49d44; implementation b7ce4f3b45f79ba9f296c9269df87049ce38580b; development choice frozen at a994dccdc351bdaebbdb6729a4e5ac4635c89dea before testing.

## Contract

20 six-spin development graphs; 40 fresh finite-law test graphs (20 six-spin and 20 eight-spin), across five families. An additional five 16-spin graphs are used only for exact-observable diagnostics. All 245 logical and hashed finite-instance seeds, including the 180 01C/D ancestors, are distinct. The 16-spin observations are exploratory and do not replace the prespecified small-graph gates.

The energy is E=E0+Er. E0 contains all fields and a deterministic fraction r_e of each signed coupling. The signed-cluster proposal Q0 is reversible for the Boltzmann law pi0 of E0. Applying a(s,t)=min(1,exp(-beta*(Er(t)-Er(s)))) and putting rejected mass on the diagonal gives a reversible full-target kernel: pi(s)Q0(s,t)a(s,t) is proportional to pi0(s)Q0(s,t) min(exp(-beta Er(s)),exp(-beta Er(t))). This expression is symmetric. Fractions depend only on the input graph and stay fixed while sampling. The argument also covers r=0, a field-only product proposal with residual correction, and r=1, the original signed cluster law. It does not imply rapid mixing.

The 15 original actions (including two-replica PT with hot fraction .2) remain available. Eight new arms: uniform half-strength, cutoff .7, cutoff 1.4, maximum-weight forest gauge with inconsistent couplings zeroed or quarter-strength, field-only, and equal mixtures of either full cluster or cutoff .7 with global+graph14. Kruskal uses decreasing absolute weights with deterministic endpoint tie breaks; all edges consistent with the resulting forest gauge retain full strength. The fixed uniform-half kernel wins the pooled development TV among new arms (.050972), ahead of full-cluster mixture (.057408) and cutoff mixture (.057580). No test-set retuning.

Full-law float64 propagation from ground and complement uses the larger of two TVs, not a worst-start mixing certificate. Assumed prices: partial setup 2(n+m), extra forest sorting charge m ceil(log2(max(2,m))); transition 4n+3m_active+2m_residual. Existing actions retain their 01D prices. Mixtures charge summed setup and weighted transition prices. These are structural proxies; they are not measured operations, time, or energy. PT marginal TV need not contract generally. The oracle compares fixed actions at the specified remaining budget and excludes infeasible actions; it is optimistic test-outcome knowledge, not a learned or adaptive selector.

## Primary finite-law outcome

Pooled test mean TV at budget 512:

| Family | Best old action | Best old TV | Uniform half TV | Best expanded TV |
|---|---|---:|---:|---:|
| Ring | signed cluster | .00019253 | .00539026 | .00019253 |
| Glass | Gibbs+global | .05983985 | .18592489 | .05983985 |
| Independent | numerical-floor tie | <1e-12 | <1e-12 | <1e-12 |
| Modular | global+graph14 | .00036708 | .08121447 | .00036708 |
| Grid | global+graph14 | .01587638 | .05383936 | .01587638 |

No added fixed action beats the retrospectively selected strongest old mean on any family at either horizon. In particular the frozen half kernel is not a general-purpose replacement. The old menu is included in the expanded one, so the best expanded means cannot be worse. Relative gains are omitted if the baseline is below 1e-6. Independent systems are exact one-step draws under the field-only proposal, and colored sweep also reaches the product law in one sweep; near-floor rankings are meaningless.

At overhead 32:

| Family | Budget | Old-menu oracle TV | Expanded oracle TV | Reduction vs old oracle |
|---|---:|---:|---:|---:|
| Modular | 512 | .000247216 | .000247216 | 0% |
| Grid | 512 | .013022765 | .011619279 | 10.78% |
| Modular | 1024 | 3.37915e-7 | 3.37915e-7 | numerical floor; equal |
| Grid | 1024 | .006385894 | .004321283 | 32.33% |

At 512, expanded oracle headroom versus the strongest expanded static mean is 32.65% on modular and 26.81% on grid. The modular headroom is entirely inherited from old kernels. The grid oracle uses three added actions on three of eight fixtures at each horizon, with the fixed mixture cut07+globalgraph selected on one at 512 and two at 1024. Both static gates and both 512-unit oracle-expansion gates fail. The longer-horizon grid result is secondary. It supports conditional utility for some instances rather than evidence for neural scaleup.

Stationary diagnostics show what the partial coupling is changing. For full versus half clusters, respectively, average largest occupied component fractions are .824/.703 on modular and .948/.825 on grid; half acceptance is .896 and .804 respectively (including proposals equal to the current state). For glass the half component is still .964 versus .997 full; the proposed suppression often leaves the near-global cluster intact. Mean accepted movement for half is .553 modular and .444 grid. Field-only acceptance is .064/.046. High acceptance and movement are insufficient mixing diagnostics.

## Same-instance measured CPU diagnostic

20 eight-spin test graphs, eleven stochastic implementations (full, six partial, two old flip mixtures, colored sweep, tuned PT). Three 3000-transition trials with 300 warmup transitions: 1,980,000 timed transitions and 198,000 warmup. Per-method compilation timing is separate; old sampler setup constructs multiple helpers, so its setup quote is conservative for a single method. Date.now has millisecond resolution; many setup readings round to zero. Connector JIT and scheduling are uncontrolled. No hardware metering.

Median estimated time to TV <=.01 using exact-law step counts and the per-instance median observed transition rate, including the recorded setup estimate:

| n=8 family | Full cluster (reached/4) | Half (reached/4) | global+graph14 (reached/4) |
|---|---:|---:|---:|
| Ring | 30.0 us (4) | 68.8 us (4) | 88.3 us (3) |
| Glass | censored (0) | censored (0) | censored (0) |
| Independent | 3.7 us (4) | 3.7 us (4) | 47.8 us (4) |
| Modular | 93.3 us (3) | 82.7 us (3) | 29.2 us (4) |
| Grid | 80 us (1) | 126 us (1) | 102 us (3) |

Medians condition on reaching the target within the available exact-law horizon. Different reach counts preclude claiming a matched quality speedup from those medians. Neither new kernel mixture is included in the timing diagnostic, as specified. These estimates are not direct measurements of distributional convergence, and actual-cost advancement remains untested.

## Exploratory 16-spin diagnosis

One new graph per family, exact target observable means by enumeration of all 65,536 states, four chains per kernel (two seeded random and two alternating starts), 2000 burn-in plus 8000 recorded samples each. 480,000 post-burn samples and 120,000 burn-in transitions. Same seeded starts across arms; chains are not independent sample draws from equilibrium. No effective sample size, full-law TV, or wall-time matching at this size.

Worst single-chain absolute energy error per spin / mean absolute single-spin expectation error:

| Family | Full cluster | Half cluster | global+graph14 |
|---|---:|---:|---:|
| Ring | .001520 / .013477 | .006021 / .023304 | .076679 / .072843 |
| Glass | .015925 / .021670 | .010431 / .019205 | .053213 / .054596 |
| Independent | .001430 / .006750 | .001430 / .006750 | .021207 / .044269 |
| Modular | 1.885923 / .224453 | .004400 / .015795 | .005831 / .042783 |
| Grid | .012042 / .025915 | .008373 / .020061 | .027340 / .034522 |

Modular seed 14400 has 64 signed edges and exact mean energy per spin -4.580849. Full-cluster chain means are -2.882446, -2.694925, -4.585038, -4.526259, even with acceptance 1 and movement rates .458–.506. Half-cluster means are -4.584405, -4.584888, -4.585249, -4.581688; acceptance .944–.952, movement .481–.492. The worst-chain energy error is ~429x lower with half, and worst spin MAE ~14.2x lower. Full-cluster maximum between-chain spin MAE .255016 versus .018375 half. This is direct evidence of poor equilibration for two tested full-cluster trajectories despite frequent moves, and a promising finite-instance intervention. It does not prove an asymptotic barrier or speedup. Half improves both worst-chain errors on this one modular fixture versus the old graph mixture as well, under equal transition counts rather than equal elapsed time. A single favorable graph cannot establish a population effect. Ring and independent controls limit the scope. The 16-spin phase was predeclared, but these comparisons are descriptive.

## Verification and reproducibility

40,033,592 dev/test numerical audit events plus 327,690 large-graph events. 5,134,080 proposal-balance and 5,134,080 corrected-balance checks, 420 corrected stationarity checks, 280 independent corrected-row references (max TV 9.73e-16), 420 stochastic fixed-row comparisons (max TV .052096), 3,244,032 field-product comparisons and 2,064,384 zero-edge target checks. The independent reference filters occupied constraints directly, using the same analytic residual acceptance formula. Full-strength identity is checked against the enumerated proposal, not bitwise against an earlier source on different seeds. Floating tolerances are not certified intervals. All five dev, five test and five n=16 receipts replayed byte-identically from downloaded pinned source in fresh V8 isolates. Timing is observed and nondeterministic.

From repository root with Node.js (V8 replays executed; native Node CLI and cross-runtime equality untested):

    cd research/phycomp-01e
    for pair in 0:ring 1:glass 2:independent 3:modular 4:grid; do
      i=${pair%:*}; f=${pair#*:}
      node campaign.cjs dev "$i" > "/tmp/01e-dev-$f.json"
      cmp "dev-$f.json" "/tmp/01e-dev-$f.json"
      node campaign.cjs test "$i" fit.json > "/tmp/01e-test-$f.json"
      cmp "test-$f.json" "/tmp/01e-test-$f.json"
      node campaign.cjs large "$i" fit.json > "/tmp/01e-large-$f.json"
      cmp "large-$f.json" "/tmp/01e-large-$f.json"
      node campaign.cjs timing "$i" fit.json > "/tmp/01e-timing-$f.json"
    done
    node aggregate.cjs core > /tmp/01e-core.json
    cmp core.json /tmp/01e-core.json
    node aggregate.cjs diagnostics > /tmp/01e-diag.json
    cmp diagnostics.json /tmp/01e-diag.json

The aggregate uses archived timing files, and prior-seeds.json records the 12 inspected ancestor receipt identities. No GPU/QPU/Colab/TSU use, Lean proof, hardware energy measurement or asymptotic complexity claim.

## Proposed 01F: validate the n16 signal (unexecuted)

Preserve the failed small-state gate. Before any neural training, freeze independent modular graph seeds (including frustration and inter-domain coupling sweeps), n=12,16,20, and ring/glass controls. First use n<=16 exact energy/magnetization targets, then larger chains with independent reference diagnostics where exact enumeration is impractical. Compare full cluster, half, .25/.75 strengths, equal mixtures with local Gibbs and global+graph14, plus stronger replica schedules; select on disjoint dev. Charge real per-instance setup and updates; predeclare a matched wall-clock horizon and observable error/ESS thresholds, require every chain to meet them, report censored chains and between-chain disagreement. Record largest occupied component per transition and mode-resolved energy traces to distinguish large-cluster trapping from rejection. Repeat seed 14400 as a mechanism control only, exclude it from generalization gates. Use a cheap deterministic graph-dependent mixture only if it beats strong frozen comparators on fresh seeds at matched measured cost. This is a diagnostic follow-up, not authorization to launch hardware or evidence that a more capable model will solve the mixing bottleneck.
