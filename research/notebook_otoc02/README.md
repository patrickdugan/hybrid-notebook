# NOTEBOOK-OTOC-02: Local charge windows and residual admission

Status: finite CPU pilot. Parent: [NOTEBOOK-OTOC-01](https://github.com/patrickdugan/hybrid-notebook/tree/f591667810900a581d0e8cfcef86970c952358fa/research/notebook_otoc01). No external fixture reproduction, physical compilation, or hardware submission.

## Protocol

48 synthetic circuits, 96 compressed arms. Four layouts (N, block width): (8,4), (12,4), (16,4), (12,6). Depths 3 and 7, seeds 101 and 202. Initial computational basis state has one hole per region, plus a second hole in the first region for width 6. The first block is full width and contains butterfly B=0; readout M=1 for seed 101 and M=N-2 for seed 202. Gate families: random internal pairings, those pairings plus a sparse cross-region gate every third layer (starting layer 1), random all-to-all pairings. The two arms are fixed one-hole per non-butterfly region or a window of at most one hole (width 4) / two holes (width 6). Full-statevector references use the same gate draws. No fit or confirmation split; both seeds are exploratory. Independent regions with remote M are trivial controls and must not be interpreted as difficult instances.

Stage representation is a product of local rank-index encodings with padding. Each conserving gate has one-dimensional phases and two-dimensional mixing blocks in the physical basis. When both states of a mixing block are admitted, apply the full block. When one state is excluded, replace its surviving partner's mixing block with identity. The resulting local gate is unitary on the admitted subspace, extended by identity on padding. Cross-region interactions operate on the two relevant encoded regions. Butterfly X is exact because its region is uncompressed. Readout Z is diagonal. This is a specific hard-wall approximation; it does not prove that another representation of the same width must fail.

## Local coherent sign and residual certificate

Let Q_j be the local charge and q the initial total charge. On the intermediate q-1 and q+1 sectors, the operator
S = exp(-i*pi*(q-1)/2) product_j exp(i*pi*Q_j/2)
gives the required +1 and -1 phases. Both terms survive in the admitted state because the modified gate preserves total charge. Apply local diagonal factors; the common phase can be ignored for the measured expectation. The CPU code compares the product phase arm to the full charge-predicate reference through the second echo.

For original unitary G_t, approximate unitary H_t, and embedded approximate pre-gate state v_(t-1), let delta_t = ||(G_t-H_t)v_(t-1)||_2. The exact norm inequality follows by induction: ||psi_T-v_T|| <= sum_t delta_t. For unit-normalized states and observable norm <=1, absolute expectation error is <= min(2,2 sum_t delta_t). The half-difference coherent term is bounded by half the sum of the two expectation bounds. The computed deltas account for both the retained amplitude change and leakage for every blocked mixing pair: a surviving input amplitude a contributes |a|^2 (|G_cc-1|^2+|G_other,c|^2) to the squared delta. Disjoint pairs add orthogonally. Butterfly and diagonal readout have zero defect. This is an analytic bound evaluated in floating point, without outward rounding; tests use 1e-9 tolerance. These certificates consume state-dependent amplitude information; obtaining that information in a real hybrid system is an additional cost, not assumed free.

## Results

| Topology | Mode | Both error <= .04 | Both numerically certified <= .04 | Correlator MAE | Coherence MAE | Saved wires |
|---|---|---:|---:|---:|---:|---:|
| local | fixed | 16/16 | 16/16 | 0.000000 | 0.000000 | 2-6 |
| local | cap | 16/16 | 16/16 | 0.000000 | 0.000000 | 1-3 |
| sparse | fixed | 11/16 | 0/16 | 0.114932 | 0.057927 | 2-6 |
| sparse | cap | 12/16 | 2/16 | 0.065000 | 0.042772 | 1-3 |
| mixed | fixed | 4/16 | 0/16 | 0.327947 | 0.067615 | 2-6 |
| mixed | cap | 3/16 | 0/16 | 0.270882 | 0.050275 | 1-3 |

All 96 first-echo bound checks and 192 final state/observable certificate checks passed at 1e-9 tolerance; the 192 final compact-arm norm checks passed. The historical receipt field fullAndCompactNormChecks counts final compact norms (two per arm), not separate full-vector norm checks. All 32 independent-region arms matched the reference. Mixed circuits have 7/32 joint successes, zero certified successes. Sparse circuits have 23/32 joint successes, 2/32 certified successes. The conservative bound saturates at 2 in many cases.

A mixed 12-qubit fixed-charge case (block 4, depth 7, seed 101) has correlator error 0.022454 and coherent error 0.343265. The worst correlator error is 0.785828 (16 qubits, block 4, depth 7, seed 202, fixed). These are failures of the current truncation policy.

For a matched 12-qubit depth-7 seed-101 example, fixed mode reduces width to 8 and counts 1,520 local controlled-one-qubit primitives for the independent topology (168 original conserving two-qubit gates). Sparse topology counts 1,488 local + 168 cross primitives; mixed topology counts 324 local + 3,216 cross primitives. Original gates differ across topologies. Counts are constructive Gray-path upper bounds for the four U/U-dagger traversals, with controlled diagonal phases; neither a native gate count nor a speedup metric. They omit preparation, butterfly, intermediate Z, readout and routing. Phase-toggle local diagonal terms are counted separately. Actual primitive arity reaches 11 wires in the cap arm on width-6 regions. No CZ/RZZ compilation or scratch accounting has been executed. Comparing directly with the unmatched OTOC-01 primitive counts would be misleading.

## Replay

From the repo root with Node.js, no dependencies:

    node research/notebook_otoc02/otoc02.mjs > /tmp/otoc02.json
    diff -u research/notebook_otoc02/receipt.json /tmp/otoc02.json

The run function executed in the available JavaScript runtime with all assertions passing. Last-digit floating variation across runtimes is possible. Acceptance: integer counts exact, floating metrics within 1e-9, all assertions pass. No standalone Node subprocess or hosted CI run was performed in the initial handoff.

## Next gate (OTOC-03)

Exploratory adaptive charge-window/region merging: use the per-gate residual contract as a fail-closed admission test. Charge the state information, promotion and demotion permutations, coherent interface, peak register including any scratch, and gate compilation. Freeze a policy on development roots, then test disjoint seeds, including nontrivial long-range readout and a no-compression baseline. Require both correlator and coherent term error <= 0.04 and positive net physical wire economy. If the bound forces a full-width register on mixed circuits, record that negative result. A physical implementation would require a certified accessible residual estimator or a state-independent admission rule, instead of the exact CPU amplitude oracle. Obtain and hash the public benchmark circuits before claiming any comparison to BlueQubit; do not spend QPU time. No signed-root approximation tested.

Verdict: LOCAL_EXACT_CONTROL_PASS / MIXED_WINDOW_FAIL / ADAPTIVE_ADMISSION_REQUIRED.
