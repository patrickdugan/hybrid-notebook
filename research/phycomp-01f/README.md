# PHYCOMP-01F: matched-time replication of cluster trapping

**FAIL_MATCHED_TIME_GATE; FULL_CLUSTER_TRAPPING_REPLICATED.** CPU continuation of [01E](../phycomp-01e/README.md). Protocol frozen at 71fe5f08a23a8672944a678fe34a1aec97942b9e, implementation at e8f59bc5c15cb228b31bcae9f05bdc1d33d55c78, and development choice at 85b93874027fa23d3f0581eb7db0f88b841724df before test.

## Study contract

Eight development modular graphs (four regimes each at n=12 and 16), 12 fresh modular test graphs (four regimes each at n=12,16,20), six fresh ring/glass controls (one per family and size), and the original n=16 seed 14400 as a separate fixed-count mechanism control. Modular graphs have two dense signed domains, frustration probabilities .04/.12/.25, and weak/strong matched bridge multipliers .25/2. Vertices are relabeled. All 271 logical and hashed seeds in the ancestor manifest plus fresh graphs are distinct; seed 14400 is an explicit repeat excluded from gates. This is a planted modular ensemble, not an arbitrary spin-glass population. The prior small-state failure remains unchanged.

All finite target expectations are computed by float64 enumeration, including the 1,048,576-state n=20 systems. The Gray-code energy update is periodically checked against direct sums; an independent direct energy/mean calculation is used on every n=12 graph. Reference energy and gauge-signed order means, variances, single-spin means, and high-energy region probability are recorded. The gauge is determined by a maximum-weight spanning forest and used for evaluation only. High region means E/n > exact mean + .25. This is a diagnostic region rather than a mathematically established metastable basin.

Nine methods: full signed cluster; uniform residual-corrected quarter, half and three-quarter clusters; half+Gibbs and half+graph mixture; previous global+graph14 mixture (graphmix), Gibbs+global, and four-replica parallel tempering (PT4). PT uses fixed beta fractions 1,.65,.35,.15, full site sweeps and adjacent even/odd swaps. Its joint product law is invariant. Corrected clusters retain the full Boltzmann target by the [01E residual MH argument](../phycomp-01e/README.md). Fixed mixtures retain the target by convexity. The implementations were separately smoke-tested by 32,768 one-step draws starting from the enumerated six-spin target (PT replicas independently initialized at their respective temperatures); cold marginal TV discrepancies ranged .003758–.006704, below the .07 engineering tolerance. This is a stochastic marginal check, not a formal proof or a joint PT validation.

## Frozen measured-cost qualification

Four chains per graph/method, with paired initial states and RNG seeds across arms. Per-chain compilation and burn-in share the initial 20 ms; sampling and recording use the remainder of the 80 ms wall horizon. Warmup on a separate state, exact reference enumeration, and offline statistics are excluded from the measured horizon. Clock checked every eight transitions. Chains with fewer than 128 samples, nonfinite scores or elapsed >88 ms are censored as failures.

Each valid chain must satisfy energy error per spin <=.05, spin mean MAE <=.10, signed order mean error <=.10, high-region occupancy error <=.10, and batch-means ESS >=20 for energy and signed order unless the exact reference variance is <1e-8. ESS uses approximately sqrt(sample count) batch size and is a heuristic autocorrelation diagnostic, not a mixing certificate. A graph passes only if all four chains pass. The worst error score is the maximum of the four normalized error metrics across chains, independent of ESS; smaller is better.

Development selected half_graph (equal mixture of half-strength residual cluster and previous graphmix) with 7/8 passing and mean worst score .544569. Half_gibbs also passed 7/8 but score .938950. The old graphmix already passed 8/8, score .157721. The choice of new arm and the comparison rule are frozen before test.

## Primary result: modular graphs, measured 80 ms per chain

| Method | All-chain graph passes /12 | Mean worst normalized error | Mean worst energy error/spin | Median graph mean samples/chain |
|---|---:|---:|---:|---:|
| Full cluster | 1 | 46.176583 | 2.307759 | 1668 |
| Quarter | 9 | 1.811135 | .077420 | 1281 |
| Half | 5 | 10.295328 | .495686 | 1247 |
| Three-quarter | 2 | 27.635878 | 1.365683 | 1240 |
| Half+Gibbs | 10 | 1.151858 | .039438 | 2274 |
| **Half+graph (frozen)** | **11** | **.471057** | **.012143** | 2303 |
| **Previous graphmix** | **12** | **.194247** | **.003653** | 23805 |
| Gibbs+global | 2 | 2.919832 | .051262 | 27466 |
| PT4 | 0 | 6.421568 | .029464 | 278 |

Half+graph rescues 10 of the 11 graphs failed by full cluster; pure half rescues four. The frozen choice loses by 8.33 percentage points against graphmix and has 142.50% higher mean worst score. The strongest old modular comparator is retrospectively selected according to the frozen rule. The graphmix baseline takes about 10.3x as many recorded transitions at the same measured horizon as half+graph (ratio of medians, not a throughput claim on other hardware). PT4 is expensive in this particular implementation and short horizon; zero passes cannot establish an inherent failure of tempering.

| Test size | Full | Quarter | Half | Half+graph | Graphmix |
|---|---:|---:|---:|---:|---:|
| 12 | 0/4 | 4/4 | 1/4 | 3/4 | 4/4 |
| 16 | 0/4 | 2/4 | 2/4 | 4/4 | 4/4 |
| 20 | 1/4 | 3/4 | 2/4 | 4/4 | 4/4 |

The six ring/glass controls produce 6/6 passes for half+graph, half+Gibbs and pure half; previous graphmix passes 4/6 and full cluster 3/6. The frozen choice has two fewer control failures than the best old control comparator (graphmix). This passes the control clause but both primary modular advancement clauses fail.

## Mechanism: poor equilibration with large occupied components

Across fresh modular test graphs, 32 of 48 full-cluster chains exceed the energy error threshold. Their mean fraction of cluster transitions with largest occupied component >=.875 of the graph is .749824; among the 16 energy-accurate chains it is .597894. Mean high-region occupancy is .792922 vs .005939. These are chain-level descriptive associations and do not establish causation. Average full-cluster residual acceptance is exactly one. On the fresh modular suite, mean high-region occupancy is .530594 for full cluster and .002074 for frozen half+graph. Means are unweighted across chains, whose sample counts differ.

The separate seed-14400 mechanism replay uses 2,000 burn-in and 8,000 recorded transitions for each of four chains and each of nine methods, with new paired starts. Its exact energy per spin is -4.580848728066743; exact high-region probability .000621414. One full-cluster chain remains in the high region for every recorded transition. Across the four full-cluster chains the mean giant-component fraction is .949906; half reduces it to .811500, with .948750 residual acceptance. Full-cluster worst energy error/spin is 3.146307; half .004629; half+graph .001700; graphmix .002690. Half+graph and graphmix both pass every chain on this mechanism fixture at equal transition counts. This corroborates the direction of 01E's trapping result without requiring the old trajectories to repeat exactly. Rare high-region visits may be missed even by accurate observable estimators; the diagnostics are insufficient for total-variation certification.

## Verification and limitations

26 timed graph receipts; 936 timed chains, 2,477,736 burn-in transitions and 7,504,408 recorded transitions. All elapsed times <=82 ms, zero invalid chains. Total measured chain horizon 74.908 seconds; 842/936 per-chain setup readings were zero at millisecond resolution. Six n=20 graphs (four modular, two controls) each enumerate 1,048,576 states; the 26 fresh graphs enumerate 6,987,776 states in total. The mechanism adds 65,536 states and 36 fixed-count chains (72,000 burn-in and 288,000 recorded transitions). Six-spin smoke adds 64 states and nine x 32,768 one-step draws.

1,723 Gray/direct energy comparisons, 28 normalization checks, 10 independent n=12 reference checks, and nine stochastic stationarity smoke checks (1,770 source assertions). All 26 timed receipts replay byte-identically from archived transition counts and RNG seeds, restoring archived wall times rather than attempting to reproduce them; mechanism and smoke receipts also byte-identical (28 total). Group audits check validity, pass rules, counts and replay pins; summary checks ancestor disjointness and frozen choice. All runs in V8 through the connector with Date.now; CPU identity, scheduling and JIT uncontrolled. Times are measured wall-clock horizons including recorded state collection, but exclude warmup and offline metric work. No energy metering, GPU, QPU, Colab, TSU, interval arithmetic, or formal proof. This is one timing run per graph/arm and small strata (four graphs per size); no population confidence or universal dominance claim.

## Reproduction

From this directory, Node CLI commands (V8 counted replays executed; native Node and cross-version bit equality untested):

    node campaign.cjs selftest > /tmp/01f-selftest.json
    cmp selftest.json /tmp/01f-selftest.json
    node campaign.cjs fixed mechanism 16 0 > /tmp/01f-mechanism.json
    cmp mechanism.json /tmp/01f-mechanism.json
    for stage in dev test control; do
      for f in "$stage"-*.json; do
        stem=${f%.json}; rest=${stem#*-}; n=${rest%-*}; j=${rest##*-}
        node campaign.cjs replay "$stage" "$n" "$j" "$f" > "/tmp/01f-$stem.json"
        cmp "$f" "/tmp/01f-$stem.json" || exit 1
      done
    done
    for g in dev test control mechanism; do
      node aggregate.cjs "$g" > "/tmp/01f-audit-$g.json"
      cmp "audit-$g.json" "/tmp/01f-audit-$g.json" || exit 1
    done
    node aggregate.cjs all > /tmp/01f-summary.json
    cmp summary.json /tmp/01f-summary.json

Fresh timing can be collected with node campaign.cjs timed STAGE N J; it produces nondeterministic counts and elapsed times and must not overwrite frozen receipts. Timing field names and exact values are archived with full energy-window traces and per-chain diagnostics.

## Next experiment recommendation

Stop neural scaleup on this planted modular ensemble. Graphmix is the reference CPU solver to beat. Retain the stronger control-family performance of half+graph and the demonstrated full-cluster trapping as separate evidence. A cheap topology-based dispatch between graphmix and a residual mixture is a candidate only after fresh held-out graphs with less obvious domain boundaries, heterogeneous degrees and non-planted frustration, a fixed strong graphmix baseline, independently repeated timing horizons on identified hardware, and exact small-graph plus calibrated larger-chain diagnostics. Test whether occasional residual cluster steps produce an advantage beyond the graph mixture on those more diverse instances. The current results do not authorize GPU training or establish a thermodynamic hardware advantage.
