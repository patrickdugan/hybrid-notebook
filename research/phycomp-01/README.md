# PHYCOMP-01A: physical relaxation with fitted reversible proposals

Exploratory CPU-only pilot, 2026-12-14. **NO_LEARNED_ADVANTAGE_GATE**.

## Question and source basis

Aaronson's [NP-complete Problems and Physical Reality](https://www.scottaaronson.com/papers/npcomplete.pdf), section 3, describes soap-film relaxation into suboptimal configurations and identifies local minima and relaxation time as obstacles to physical optimization. His section 2 calls for exploiting problem structure. Extropic's [Thermalizing Stochastic Programs](https://arxiv.org/abs/2608.01615) describes approximate compilation of stochastic kernels into hardware-native energy models; [THRML](https://github.com/extropic-ai/thrml) provides a software environment for blocked Gibbs sampling. These motivate the pilot, which is an independently implemented finite mathematical control. No vendor performance claim is tested.

## Kernel contract

For a finite Ising model with energy E(s) = -sum J_ij s_i s_j - sum h_i s_i and beta > 0, the target pi(s) is proportional to exp(-beta E(s)). One random-scan heat-bath update flips a uniformly selected spin with probability 1/(1+exp(beta*(E(s')-E(s)))).

The graph proposal forms connected components of edges whose absolute weight meets a threshold, discards singletons, and proposes a uniformly selected component flip. The proposal is state-independent (the component set is a function of the input graph); its inverse is itself. Metropolis acceptance min(1,exp(-beta*(E(s')-E(s)))) gives pi(s)P(s,s') = pi(s')P(s',s). A fixed convex mixture with the heat-bath kernel preserves pi. Positive single-spin mixture weight and finite energies give irreducibility and aperiodicity. This argument does not depend on the coupling signs or the fitted parameters. It does not guarantee fast mixing. The proposed blocks can be nonlocal on hardware.

The fitter chooses only a threshold and mixture probability by exhaustive selection on four 8-spin training rings; no neural network is trained. Candidate thresholds [0.7,1.4,2.1] and probabilities [0.15,0.35,0.65], with deterministic tie breaking. Objective: mean of the larger TV from the two starts at 256 proxy cost units. Test instances have fresh seeds and 10 spins: four gauge-signed two-domain rings, four chord-augmented rings with frustrated bonds, and four signed random-coupling ring-plus-chord controls. The fixture gauge and complement are used as fixed evaluator stress starts for every arm; the kernel never uses that gauge directly. These starts cover neither all initial states nor typical initialization.

Compute the normalized target by full state enumeration. Propagate the entire distribution with float64 Markov transitions, eliminating Monte Carlo estimation error, but retaining floating-point rounding error. TV = half the L1 distance to pi; use the larger TV of two starts and average across four graph instances per stratum. This is a lower bound on the worst-start TV, not a certificate of global mixing time. No random draws from the Markov chain are needed.

## Cost contract and controls

For a proposed flip of a set B, charge 2|B| plus the number of edges crossing its boundary. Charge n+|edges| for graph grouping and another n for the shuffled control. These are declared structural proxies, not measured work, latency, physical energy, or upper bounds on implementation complexity. The mixture's expected per-step proxy cost determines the number of whole transitions at each budget. Per-path realized cost can differ; exact target enumeration and distribution propagation are evaluator costs. Training enumeration costs are reported separately. Graph compilation, adjacency storage, control instructions, physical coupler layout, acceptance arithmetic, and hardware I/O need a separate actual-cost contract.

Controls: random-scan Gibbs; Gibbs plus global flip with p=0.35; fixed graph threshold=1.4, p=0.35 (also in the fitted candidate set); shuffled partition with the fitted group sizes and mixture; fitted graph. The shuffled control charges the extra shuffle and has a potentially different boundary cost. No parallel tempering, chromatic Gibbs, Wolff/Swendsen-Wang, or learned flow baseline is executed here.

## Results

The fitter selected threshold 0.7, mixture 0.65, training score 0.056768372. It used 7,605,760 state-move visits in distribution propagation across all candidates; this excludes fixture construction and audit work. Test mean TV, smaller is better:

| Family / budget | Gibbs | Global flip | Fixed graph | Shuffled | Fitted |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ring / 128 | .614752 | .169091 | .280934 | .627419 | .227785 |
| Ring / 512 | .594916 | .153309 | .033333 | .620470 | .034858 |
| Chord / 128 | .679349 | .236326 | .316482 | .704094 | .296239 |
| Chord / 512 | .673592 | .200206 | .063617 | .683105 | .071362 |
| Glass / 128 | .589467 | .763733 | .837459 | .947696 | .938285 |
| Glass / 512 | .402007 | .283958 | .300069 | .639748 | .639748 |

Both-start TV <= .1 within 512 proxy units: fixed/fitted graph respectively 4/4 and 4/4 on rings, 3/4 and 2/4 on chord transfer, 0/4 and 0/4 on glass. Gibbs reached none. Fixed graph proposals exploit synthetic domain structure. The fitted choice is worse than the best frozen comparator by 4.58%, 12.17%, and 125.30% relative TV at 512 for ring, chord, and glass. The exploratory gate required >=20% relative TV reduction over the best nonfitted arm at 512 on ring and chord; both fail. Gate and cost model were chosen for this pilot in the same session; no external preregistration or statistical population inference. The 256 training horizon differs from the 512 gate horizon. Four examples per stratum and a small synthetic graph generator limit generalization.

This supports the narrow structural intervention as a control, with no demonstrated value from the two-parameter fit over the fixed graph comparator. Fast cheap relaxation alone supplies no general complexity result.

## Verification and reproduction

96 evaluated kernels (36 training, 60 test). 870,113 numerical assertions passed: normalization (16), detailed balance (779,520), stochastic rows (70,656), stationarity (96), mass preservation (9,834), TV contraction (9,834), budgets (156), split disjointness (1). The row-sum check shares transition primitives with propagation; the independent mathematical reversibility argument above supplies the corresponding exact statement. These are not formal proofs or certified interval calculations.

Downloaded source and receipt at commit 9069f3bda69e204de469401449308e9edd4b8f81 and executed the downloaded source in a fresh V8 isolate: full JSON matched byte for byte. Source Git blob 51452d9323028c81b8a3f2ff5896b322cb0f7d19; receipt Git blob e15cb4928872a0caae7edda96cb4319123482df3. Reproduce with Node.js (no packages):

    node research/phycomp-01/pilot.cjs > /tmp/phycomp-01.json
    cmp /tmp/phycomp-01.json research/phycomp-01/receipt.json

Exact byte equality was tested in V8, not across Node versions or platforms. Rounded float outputs should be compared numerically if a different math library yields last-digit changes. No GPU, Colab, QPU, TSU or vendor software ran. No private inputs or credentials are included.

## PHYCOMP-01B: follow-up protocol (unexecuted)

1. Freeze independent seed sets and an evaluation horizon before training. Add random-field, frustrated grid, sparse random, and modular Ising families at 8–16 spins for full-law evaluation where tractable; use larger graphs for MCMC diagnostics. Include hard slow-mixing and simple independent controls.
2. Add graph-colored Gibbs, temperature ladders with replica swaps, applicable cluster algorithms, and deterministic graph heuristics. Charge all replica updates, compilation, proposal evaluation, RNG, controller calls, memory traffic, transfer, and rejected moves. Report exact TV in small problems, energy and sign-sensitive observables, ESS and acceptance on large ones. Separate initialization from stationary-chain improvements. Measure worst-start TV at small n where possible; explicitly label convergence diagnostics on larger instances.
3. First compare a frozen fitted graph-feature MLP to a recurrent 1–5M parameter controller at matched offline training and online call budgets; a learned initializer is a separate arm. Policy chooses proposal mixtures based on the input graph, not the evolving sampled state. For state-dependent proposals use the full reverse/forward MH correction, and for adaptive training freeze policy before measurement or prove the adaptive kernel contract. A transformed auxiliary landscape must preserve the target marginal or use exact correction. Train using true target diagnostics on small graphs only; hold out entire families and sizes.
4. Add optional THRML/JAX backend once CPU parity and proposal correctness pass. Pin dependencies and report hardware graph embeddability, precision, extra couplers, updates, latency, memory, and actual energy only if metered. Use RTX 3050 <= 3.5 GiB VRAM or CPU fallback; cap wall time at 8h, no cloud or device submissions. Do not treat structural units as joules. Keep fixed graph and negative glass controls in every report.
5. Advancement: all correctness checks; >=20% reduction in actual cost to a matched quality target on two held-out structured families versus strongest frozen baseline, paired bootstrap over independent instances and no >5% median regression on unstructured controls under the same budget. Report amortization horizon with training cost, and publish failures too. Hardware claims need separately measured hardware evidence.

