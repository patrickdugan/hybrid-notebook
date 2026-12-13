# PHYCOMP-01B: exact-law neural proposal selection

**PROXY_GATE_FAIL**. CPU qualification of the [01A proposal](../phycomp-01/README.md), 2026-12-14. Frozen protocol committed before evaluation at a5e16f48dc009e191e8daa88a9771b0f36aa862f; implementation committed at 58a47b843025149036aee62e7c2c2c1649f37c02. All results below follow that protocol.

## Study

36 six-spin training instances; 40 eight-spin independent test instances, including two entire graph families (modular, frustrated grid) absent from training. For every graph, the evaluator enumerates the Boltzmann law and starts both chains at the energy minimum and its complement. The reported TV is the worse of these two initializations; it is a lower bound on worst-start TV. Float64 full-law propagation avoids Monte Carlo estimation error. The neural models only get ten graph/temperature features; no test energy minimum, equilibrium diagnostics, or test labels are inputs to selection.

The teacher enumerates seven possible stationary kernels, at the same 512-unit horizon as the primary evaluation. Models regress the seven TV values using squared error, then choose the smallest predicted value. The decision stump minimizes empirical teacher regret. MLP: width eight, one tanh step; RNN: width six, two weight-tied tanh steps with repeated features. Both have 151 parameters, the same 36 examples, 400 full-batch Adam epochs, and one fixed initialization seed. MLP forward uses 136 multiply-accumulate operations; RNN uses 198. Equal parameter count and training epochs do not mean equal FLOPs. No hyperparameter tuning on test graphs. The recurrent network is a tiny qualification model, not the proposed 1–5M parameter controller.

The 01A reversible graph moves retain their target. The pair heat-bath kernel chooses a state-independent disjoint pair or singleton, then samples its full conditional (reversible). Greedy graph coloring puts nonadjacent vertices in each color; their conditional updates commute. Sequentially applying colors leaves the target invariant even if the full sweep is not reversible. Parallel tempering alternates a full sweep at beta and beta/2 then attempts a replica swap with probability min(1,exp((beta-beta/2)*(E(cold)-E(hot)))); the joint invariant distribution is the product of the two Boltzmann laws. Its cold marginal is the original target. This baseline uses only two fixed temperatures and a fixed swap schedule. Conventional Wolff/Swendsen-Wang, tuned tempering, larger MCMC and THRML were deferred as specified in the protocol.

## Results: mean TV at 512 assumed cost units

| Method | Ring | Glass | Independent | Modular (OOD) | Grid (OOD) |
|---|---:|---:|---:|---:|---:|
| Single Gibbs | .648093 | .653627 | <1e-9 | .737668 | .593899 |
| Global flip | .182033 | .093926 | .001042 | .272553 | .238703 |
| Graph .7/.65 | .019456 | .119846 | <1e-9 | .011529 | .279696 |
| Graph 1.4/.35 | .007741 | .209671 | <1e-9 | .081323 | .335854 |
| Graph 2.1/.35 | .455910 | .631507 | <1e-9 | .700787 | .514802 |
| Pair heat bath | .605971 | .637405 | <1e-9 | .740870 | .499934 |
| Colored sweep | .610193 | .640583 | <1e-9 | .717153 | .537170 |
| Two-replica PT | .578028 | .631791 | <1e-9 | .704224 | .535651 |
| Stump | .022427 | .098706 | <1e-9 | .274923 | .289394 |
| MLP | .011524 | .112318 | <1e-9 | .164143 | .384316 |
| RNN | .022841 | .113880 | <1e-9 | .018863 | .291331 |
| Uncharged per-instance oracle (seven actions) | .007365 | .093926 | <1e-9 | .002759 | .189979 |

The recurrent controller is 8.70x better than the MLP on modular OOD at the declared primary price but 63.61% worse than fixed graph .7/.65. It chooses that same fixed action on all eight modular, all eight grid and all eight ring instances. With zero policy overhead its modular TV exactly matches that comparator. Grid is 22.05% worse than the best static (global flip). Glass median relative regression is 23.93%, failing the <=5% control gate. Independent systems reach the numerical floor; the denominator-floored relative reduction printed for that family has no practical meaning and is not evidence of improvement. The primary gate fails.

Paired 95% percentile bootstrap intervals for best nonrecurrent TV minus RNN TV, in absolute TV units (eight paired instances, 2,000 draws): modular [-.013064,-.001735]; grid [-.110029,.010963]; glass [-.040636,-.007037]. These descriptive intervals condition on a comparator selected by lowest test-stratum mean; no selection-adjusted inference or population claim is made.

The unattainable per-instance oracle has 76.07% headroom over the best static mean on modular and 20.41% on grid, before policy overhead. That is a diagnostic of action-selection diversity, not a deployable speedup. Ring headroom is only 4.86%; glass headroom zero at this horizon. A larger model is not justified solely by these numbers.

## Charge sensitivity and offline costs

| RNN TV at 512 | Zero controller charge | Primary feature + MAC/16 | Feature + MAC |
|---|---:|---:|---:|
| Ring | .019456 | .022841 | .041452 |
| Glass | .105611 | .113880 | .139697 |
| Modular | .011529 | .018863 | .053060 |
| Grid | .279696 | .291331 | .328192 |

Teacher propagation: 22,682,624 state-move visits (proxy excluding setup and audits). Training neural MAC proxies (3x forward cost times epochs and examples): 5,875,200 MLP; 8,553,600 RNN. Final training MSE .004014082 versus .006606265. No training-cost crossover: the recurrent controller loses even at zero policy price versus strongest static on both OOD families. Feature/compilation charges, random expected step budgets and MAC conversion are assumed proxies. They do not meter physical energy, runtime, memory traffic or real hardware placement. At 32 requested budget combinations the prep+controller cost exceeds the budget, and the evaluator performs zero transitions; these are flagged bookkeeping events, not successful budget checks. The current policy does not implement a fallback for these cases.

## Verification

76 finite instances, 532 individual stationary-kernel evaluations, 40 exact two-replica product law checks, 1,305,600 swap balance checks, 671,744 reversible-edge checks, 800 finite-gradient checks. 2,649,888 audit events total, including 32 infeasible-budget flags. The mathematical invariant arguments and floating numerical audits establish only the finite-kernel contract. Neither interval arithmetic nor Lean is used. Both neural models actually trained in the CPU V8 runtime.

The source and full receipt were downloaded at 563f965b612283ea5b3f88c5839319100078a084 and executed again in a fresh isolate; all 185,103 JSON bytes matched. Source Git blob 31efdb71494eb52b226238e1a1c18d7fadc7b9e1, receipt Git blob ec87586b02f010405881e5b3a144161817131b9f. Node.js reproduction command (V8 replay executed, Node CLI itself not run; other library versions may differ at last rounding digit):

    node research/phycomp-01b/campaign.cjs > /tmp/phycomp-01b.json
    cmp /tmp/phycomp-01b.json research/phycomp-01b/receipt.json

No GPU, Colab, quantum or thermodynamic hardware calls; no external weights. Actual-cost advancement remains untested.

## Proposed 01C (unexecuted)

Do a bounded action-selection diagnostic before scaling neural parameters. Freeze fresh modular and grid train/dev/test splits, then add topology features describing weighted cut conductance, signs around cycles, field imbalance and multi-threshold component persistence. Compare a cost-sensitive tree, nearest-neighbor and soft mixture of fixed reversible kernels with the current MLP/RNN. Train on charged regret at a frozen horizon and measure oracle regret at each price; include full compiler and decision overhead. On larger graphs use multiple independent chains, calibrated exact small-graph tests, matched strong conventional samplers (including tuned tempering and applicable cluster methods), and uncertainty diagnostics. A state-independent mixture of individually stationary kernels retains the target, including if weights depend on the graph. If adapting to sampled state, use full MH correction or a proved augmented-state invariant kernel. Do not claim marginal mixing from acceptance alone.

Only advance to a 1–5M model on the 3050 or THRML integration if a cheap selector shows fresh held-out improvement after its own measured costs. In the absence of that gate, report the structural baseline and the negative neural result.
