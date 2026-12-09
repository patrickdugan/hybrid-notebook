# NOTEBOOK-OTOC-01: Compact coherent echo pilot

Status: finite synthetic exactness pilot, no hardware submission, no independent reproduction of the published hardware circuit.

Reference: Gharibyan et al., [arXiv:2612.10163v1](https://arxiv.org/html/2612.10163v1), equations 1–3 and Appendix H. Their circuit archive DOI is [10.5281/zenodo.24906483](https://doi.org/10.5281/zenodo.24906483). The archive was not accessible through the available browser. We use independent synthetic circuits (random all-to-all matchings, random complex charge-preserving 2-by-2 blocks and phases); they are not the authors' fixed graph or gate seeds.

## Exact contract

For a computational basis input psi of charge q and Z_M eigenvalue z, W=U^dagger X_B U, the target is C4 = <psi|(W Z_M)^4|psi> = z <W Z_M W psi|Z_M|W Z_M W psi>. The three stage basis sets contain charge q, then q±1, then q and q±2, respectively. Invalid charges have dimension zero. A stage-dependent encoding into b=ceil(log2(max stage dimension)) wires suffices in the ideal circuit model. Conserving gates act on one- or two-dimensional blocks in each stage; each butterfly is an injective permutation from the current active basis to the next, extended to a permutation on the full 2^b basis. Unused padding is left invariant by the conserving gates. This proves an existence upper bound for an exact implementation of the finite observable with no additional logical data wires; it does not prove minimal width for arbitrary algorithms, efficient native gates or a physical-device resource saving.

At N=64, q=50, the three dimensions are 47,855,699,958,816; 172,655,858,674,944; and 539,666,851,741,452. A 49-wire encoding suffices instead of the original 64 wires. Actual gate synthesis is a separate gate.

## Phase-toggle identity

After the first echo and intermediate Z_M, let v = v_- + v_+ with charges q-1 and q+1. Measure C_plus with the normal second echo; measure C_minus with the phase of v_+ reversed before the second echo. Define A=z W^dagger Z_M W. Then C_plus=<v|A|v>, C_minus=<v_- - v_+|A|v_- - v_+>. Their half-sum is the dephased contribution and their half-difference is 2 Re <v_-|A|v_+>. This is a phase-sensitive observable interface: two circuit settings and scalar classical arithmetic retain the interference term. It uses the same encoded width for each setting. We do not claim novelty for the algebra or identity with all conventions for the paper's diagonal estimator. The paper already studies coherent branch cross terms. The sign toggle may itself have high gate synthesis cost; neither shot advantage nor runtime advantage is claimed. For independent +/-1 outcomes and equal samples in each setting, a conservative Hoeffding bound on the half-difference estimator is 2 exp(-m epsilon^2/2) with m the combined shot count; no hardware noise is included.

## Replay

Run from the repository root with Node.js (no dependencies):
```sh
node research/notebook_otoc01/otoc01.mjs > /tmp/otoc01.json
diff -u research/notebook_otoc01/receipt.json /tmp/otoc01.json
```
All assertions must pass; platform floating-point variation may cause last-digit differences in the receipt. Numeric agreement within 1e-10 and exact agreement of integer counts are the correctness criteria. The run function was executed in the available JavaScript runtime before upload. No standalone Node subprocess or hosted CI result was obtained for this initial pilot.

## Results

- 100 cases: N=6,8,10,12; deduplicated charges 0,1,floor(N/2),round(50N/64),N-2,N-1,N; depths 3,7; seeds 101,202. All tested widths reduced by at least one wire, up to five wires. No fitting.
- 800 state checkpoints including padding, norm and charge leakage; full dense 4-by-4 scatter versus compact indexed block propagation. Shared gate inputs and floating arithmetic; exact checkpoint agreement in this runtime. Direct four-echo definition, independent dephasing via projection, and phase-flipped compact replay agree within 1e-14 observable discrepancy (registered assertion 1e-10).
- Removing the coherent cross term causes absolute error >0.04 in 43/100 cases, 10/16 near the headline filling fraction. Maximum 0.677085463221.
- Generic synthesis is expensive. The reported controlled-one-qubit primitive count is a Gray-path construction bound for individual two-level blocks and permutation transpositions, plus controlled phases; no native decomposition, routing, ancilla accounting or optimization performed. For N=12,q=9,depth=7,seed=101 the original 168 charge-preserving two-qubit gates map to 233,241 fully controlled one-qubit primitives in the generic construction (including encoded butterfly and intermediate Z, excluding state preparation/final readout). These gate sets are not directly comparable. Maximum pilot count 677,270. No favorable resource claim.

## Next gate

Obtain and hash the public circuit archive; implement its exact gate ordering and bit conventions, validate against published solvable 34-qubit cases and exact dilute 64-qubit cases. Before scaling, replace the global rank-index encoding by a structured local/windowed charge register, charge-aware gate synthesis, or an observable-specific contraction that keeps phase coherence. Compare original and compact native CZ/RZZ counts, depth, total qubits including any scratch, shot cost and charged classical storage. Freeze a candidate on development circuits, then test unseen roots at absolute error <=0.04. Report negative resource results and stop before live hardware unless separately authorized. No signed-root approximation has yet been tested. This pilot is a prerequisite, not a heuristic-advantage rebuttal or a hardware benchmark.
