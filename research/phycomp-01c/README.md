# PHYCOMP-01C: the price of choosing a thermodynamic shortcut

**PROXY_GATE_FAIL — STOP_NEURAL_SCALEUP_ON_CURRENT_MENU.** CPU-only finite-state study, 2026-12-14. Stacked on PHYCOMP-01B. Protocol frozen at 169ff850eeb41237108890ca5aa2a013aa6b1f2e; source first committed at 54aaa7361dec638d8b976eab21396cd38c2ed404. A monolithic V8 execution timed out; deterministic fit and family sharding at 752696630750f650cef78bb2c6080a127786b8c3 retained the frozen protocol. Fit receipt committed at 3c0f0dfb799195eaf6627900d42cc447d1a3c985 before any test shard.

## Study contract

40 eight-spin training graphs, 20 eight-spin development graphs, 60 fresh held-out graphs (30 eight-spin, 30 ten-spin) across ring, glass, independent, modular and grid families. Logical and hashed seeds are all distinct. Random vertex relabeling was checked against all original energies. Modular and grid families are now included in training; test is held-out instances, with size transfer to n=10, not a repeat of 01B's entire-family OOD claim.

Seven 01B stationary kernels plus all six equal mixtures of Gibbs, global flip, graph07 and graph14. Every fixed mixture retains pi because its component kernels do. Charge expected transition cost and conservative summed setup prices; full-law propagation in float64 from ground and complement, with worst of those two TVs. PT (two fixed replicas) is included only as a secondary n=8 diagnostic; conventional signed cluster methods and tuned PT remain absent. Two starts do not certify global mixing. No Monte Carlo error; floating rounding and chosen graph generator still matter.

Selectors: cost-sensitive depth-one and depth-two trees using charged training TV, old-feature tree, frozen 01B MLP/RNN (weights serialized to nine decimal places in the parent receipt), k-nearest neighbors and a graph-dependent soft two-kernel mixture. The frozen networks are transfer controls with different training distributions, not a matched retraining comparison. The primary feature prices are stipulated linear proxies even though this reference implementation enumerates some features with nested loops; the costs are not measured operation counts, wall time or energy. Tree group charges assume lazy computation of only needed features. The evaluator constructs all features and kernels.

Development selects tree1, with mean TV .028087 versus tree2 .028977, old tree .034540, frozen RNN .083920, frozen MLP .129167, KNN3 .063254, soft3 temperature .1 .084484. Selection is pooled across families. Tree1 tests the minimum weighted normalized component cut at threshold 1.4 (feature index 17) against .7929091907155439. Below or equal: equal mixture of global flip and graph14. Above: equal mixture of Gibbs and global flip. Charge one feature group and one comparison. No test retuning.

## Primary results: pooled held-out mean TV at budget 512

| Family | Best fixed menu | Best fixed TV | Dev-selected tree | Depth-2 tree | KNN3 | Soft3 | Zero-charge finite-menu oracle headroom |
|---|---|---:|---:|---:|---:|---:|---:|
| Ring | global+graph14 | .020894 | .022007 | .016832 | .046188 | .078811 | 48.11% |
| Glass | Gibbs+global | .107103 | .110513 | .110647 | .204326 | .226382 | 0.78% |
| Independent | colored sweep | <1e-12 | .000097301 | <1e-12 | <1e-12 | .000001307 | undefined at floor |
| Modular | global+graph14 | .008327 | .009518 | .032319 | .125014 | .280386 | 35.11% |
| Grid | global+graph14 | .128142 | .123599 | .124082 | .215401 | .299198 | 12.09% |

Primary relative gain: ring -5.33%, glass -3.18%, modular -14.30%, grid +3.55%. Grid paired TV improvement percentile interval [-.003429,.017037] includes zero. Modular [-.002155,-.000339]. Bootstrap is descriptive with 12 independent paired instances; the strongest static baseline is retrospectively selected separately by stratum and budget, so these intervals have no selection-adjusted interpretation. Independent median relative regression 78.654 under the protocol's 1e-6 denominator floor (not a meaningful physical ratio near zero); absolute mean regression .000097301. Glass median regression 4.13% passes. The other three primary clauses fail. The depth-2 ring result is exploratory, not the dev-selected policy.

Modular test tree chooses global+graph14 on all 12 instances, so charging selection worsens the same fixed kernel. In grid it chooses Gibbs+global four times and global+graph14 eight. At n=8 grid the gain is 5.96%; n=10 only .87%. Modular n=8 loses 19.16%, n=10 loses 12.79%. A trivial edge-free dispatch is an obvious posthoc remedy for the independent control but was not tested. No larger neural model justified on this menu.

## Finite-menu selection bound

Let D_i(a,c) be the worse-start TV for instance i after fixed action a, its setup price, and additional selector overhead c, under total budget B. Each stationary Markov update contracts TV, so D_i(a,c) is nondecreasing in c for feasible budgets (zero transitions at exhaustion). Excluding infeasible actions, define L(c)=mean_i min_a D_i(a,c), using the initial TV if no action is feasible. For a deterministic graph-conditioned selector choosing one of these fixed actions with per-instance overhead >=c, its mean TV is >=L(c). This also bounds the expected action-conditional TV of a randomized pure selector; TV of the marginalized output law can benefit from cancellation and is not covered. Arbitrary state-dependent proposals, continuous mixtures beyond this menu, adaptive schedules and new kernels are outside the bound. In particular the soft KNN arm is not bounded by this finite-menu oracle.

The exact finite-law numerical oracle yields the following relative headroom over the strongest fixed mean, with no charged selector at that baseline:

| Family, budget | 0 | 16 | 32 | 64 | 96 | 128 | Largest tested overhead retaining >=20% |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ring, 512 | 48.11% | 45.29% | 41.94% | 35.06% | 26.76% | 15.50% | 96 |
| Modular, 512 | 35.11% | 30.26% | 23.73% | 11.02% | -7.33% | -29.64% | 32 |
| Grid, 512 | 12.09% | 9.95% | 7.82% | 3.23% | -2.17% | -8.19% | none |
| Modular, 1024 | 16.48% | 14.45% | 12.85% | 10.31% | 7.50% | 4.47% | none |
| Grid, 1024 | 16.98% | 16.05% | 15.17% | 13.26% | 10.95% | 8.77% | none |

This makes the original two-family 20% gate unattainable for deterministic pure selectors on the frozen menu and these specific test graphs, even with free perfect choice, at either tested horizon. The grid ceiling alone establishes that conclusion; at 1024 modular also fails. The larger menu has changed both the static baseline and the graph distribution since 01B, so the previous 76.07% modular headroom is not directly comparable. Mean tree charge on modular is 30.5 units, near the largest tested 32-unit oracle allowance at 512. The oracle grid does not establish an exact continuous cutoff. These are finite numerical findings, not a complexity-class theorem or a hardware measurement.

## Verification and reproducibility

120 instances; 840 base-kernel stationarity checks, 900 mixture stationarity checks, 3,394,048 reversible edge checks, 979,200 PT swap checks, 53,760 relabel energy checks, 1,080 monotone-oracle checks; 6,556,138 total numerical audit events. Global logical/hashed split verified from all downloaded receipts. Fit and all five test shards downloaded and rerun in fresh V8 isolates; all six JSON files matched byte for byte. The original full execution exceeded the connector's runtime limit; independent shards are the reproducible execution unit. Work counters report 586,220,032 train state-move visits, 291,932,672 dev, 212,327,936 dev soft, 2,416,551,424 test, 290,469,376 test soft, excluding PT and audit/setup work. These are evaluator work proxies, not deployment compute. No GPU/QPU/Colab/TSU usage. No Lean, interval arithmetic, native Node CLI, hardware timing or actual-cost gate.

Reproduce from repository root, in Node.js (the V8 source runs were executed through the connector; cross-version byte equality not tested):

    cd research/phycomp-01c
    node campaign.cjs fit > /tmp/phycomp-fit.json
    cmp /tmp/phycomp-fit.json fit.json
    for pair in 0:ring 1:glass 2:independent 3:modular 4:grid; do
      i=${pair%:*}; family=${pair#*:}
      node campaign.cjs test fit.json "$i" > "/tmp/phycomp-$family.json"
      cmp "/tmp/phycomp-$family.json" "test-$family.json"
    done
    node aggregate.cjs > /tmp/phycomp-summary.json
    cmp /tmp/phycomp-summary.json summary.json

The aggregate records all eight source/protocol/receipt Git blob identities and the last-shard commit. No private inputs.

## Proposed PHYCOMP-01D: improve the kernel before the controller

Freeze fresh graphs, compare signed cluster sampling and a tuned temperature ladder with the fixed mixtures under measured CPU cost, then establish oracle headroom before allocating training. For arbitrary Ising couplings J, the identity
exp(beta J_ij s_i s_j) = exp(-beta |J_ij|) [1 + (exp(2 beta |J_ij|)-1) 1_{s_i s_j=sign(J_ij)}]
introduces auxiliary occupied bonds. Given spins, each satisfied edge is occupied independently with probability 1-exp(-2 beta |J_ij|), and unsatisfied edges are never occupied. Given bonds, connected components obey signed relative-spin constraints. Choose each component's two global orientations with probabilities proportional to exp(beta sum_i h_i s_i), restricted to that component. Conditional orientations factor across components. Alternating these two conditional draws preserves the joint law and its original spin marginal. Frustration does not create inconsistent occupied components because occupied bonds were drawn from a valid spin assignment; this does not imply rapid mixing. Exact finite-state cluster propagation on small graphs and matched Monte Carlo on larger systems are prospective; not executed here.

Test whether the expanded kernel class creates at least 20% headroom at a realistic compiler price on two independently held-out families before training a new controller. Keep the negative independent, glass, and grid results. Only revisit a learned recurrent policy when a cheap selector shows fresh charged gain. The physical question shifts from neural capacity to the construction and cost of the transition itself.
