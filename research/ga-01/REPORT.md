# GA-01: literal sofic non-MF witness and finite-stage transfer

Status: **PARTIAL_EXACT_ARITHMETIC_PASS; Lean replay BLOCKED**. Pinned upstream: https://github.com/SauersML/group-approximation/tree/b4cbab68177c23556f0db49f8a45a431729f6e23. This is an independent source-level and exact arithmetic audit, not a fresh kernel certificate, nor a claim of mathematical priority. The upstream repository is read-only through this connection; this bundle is placed on a separate hybrid-notebook research branch for the coherent-width investigation.

## Source and proof boundary

The Palomar challenge and solution shared blocks match exactly (8711 characters). The selected statement is `ExplicitNonMF.explicit_sofic_not_MF`: the explicit eight-generator presented group E satisfies normalized-Hamming soficity and fails sequential operator-norm MF. The definition demands eventual positive separation for each nonidentity element; multiplicative error tends to zero in operator norm. It does not assert non-hyperlinearity.

Dependency checkpoints:

- `LiteralSoficAssembly.markedGroup_isSofic`: block-Clifford lamps over a doubling telescope and a sofic integer extension.
- `LiteralNonMFLinearWitness.literal_mark_ne_one`: exact affine model, separation from the doubling range, and a Clifford sign witness.
- `LiteralBaseP13PropertyTBridge.base_hasKazhdanPropertyT`: exact P13 Hodge certificate, surjection to rotation group and affine fixed-point bridge.
- `LiteralNonMFEndpoint.literal_mark_normMFInvisible`: marked compression, via negative-corner extraction and equal-rank reversal in the adjoint Hilbert space.
- `uniform_invisibility` in NormMFConsequences: compactness turns universal corona invisibility into a finite test at each tolerance, without explicit computable constants in that theorem.

The solution combines these interfaces and gives a contradiction between norm convergence to identity and eventual positive separation. Source inspection and identical definitions are limited evidence; the transitive proof term still requires a kernel replay. See manifest for source blob IDs.

CI: upstream [full build](https://github.com/SauersML/group-approximation/actions/runs/49146477261) failed in project build (including SimpleKazhdanSofic/LVLowKZeroCore, LVFieldK2 and LVSkewLaurentK2); statement comparison and kernel audit were skipped. [Independent kernel](https://github.com/SauersML/group-approximation/actions/runs/49154897675) stopped at forbidden-source scan, including challenge stubs, comments and copied worktrees. These findings neither establish a defect in this endpoint's proof term nor certify it. The documented verified branch returned 404. Lean and Lake were absent in the local shell; direct git remote access failed DNS. No full Lean build was attempted here.

## Exact independent replay

The Node script uses BigInt arithmetic, transcribing the pinned affine matrices directly from ExplicitLinearModel. The 48 assertions passed in a JavaScript V8 isolate. This covers all 20 affine base relations, all six doubling equations, integer-scaled inverse identities, the 1/2 range obstruction, and the seven-point mod-two orbit, with negative controls and small examples for the analytic mechanism. The nonintegrality test uses 2 D^{-1} v1 D, whose (0,3) entry equals 1. Since every generator and its inverse is integral, D^{-1} v1 D cannot lie in the generated affine subgroup. The exact affine model alone does not prove the lamp normal form or the nontriviality of the mark in E; those require the separate Clifford construction.

Run: `node replay.js` from this directory; compare the output to manifest.json.results. No packages required.

## Independent finite-stage estimate

Let H be the finite-dimensional Hilbert space of n-by-n matrices with normalized Hilbert-Schmidt norm, and R_g = Ad(U_g) for unitary matrices U_g. Let T = Ad(U_t). For a nonempty finite set S of labels, put L = |S|^{-1} sum_s (R_s-I)^*(R_s-I). For a spectral projection P of L below a threshold lambda>0, every vector X satisfies

    ||(I-P)X|| <= (mean_s ||(R_s-I)X||^2)^(1/2)/sqrt(lambda).

Set k = sqrt(lambda). Fix one compressed label b_s per s. Suppose

    max_s ||(R_{b_s}-I)P|| <= rho,
    max_s ||T R_s T* - R_{b_s}|| <= eta_t,
    (mean_s ||(R_s-I)c||^2)^(1/2) <= eta_c,
    ||(R_a-I)P|| <= rho_a,

where operator norms are on H, c is a unitary matrix regarded as a unit vector, and a is the marked base label. For X in ran P, the generator displacement of T*X is bounded by (rho+eta_t)||X||, hence ||(I-P)T*P|| <= (rho+eta_t)/k. The two off-diagonal leakages ||(I-P)TP|| and ||(I-P)T*P|| are equal: their squares are respectively 1 minus the smallest squared singular values of PTP and its adjoint restricted to ran P (P=0 is immediate). This is the equal-rank reversal.

Consequently, for d=T(c), ||(I-P)d|| <= (eta_c+rho+eta_t)/k. Set e=R_a(d) and W=d e d* e*. Since d,e are unitary, multiplication preserves the normalized HS norm. Thus

    ||W-I||_HS <= 2||e-d||_HS
               <= 2 rho_a + 4(eta_c+rho+eta_t)/k.

If W is within eta_w in operator norm of -I, then ||W-I||_HS >= 2-eta_w. Combining gives the dimension-independent necessary inequality

    2-eta_w <= 2 rho_a + 4(eta_c+rho+eta_t)/sqrt(lambda).

This is an explicit conditional finite-stage estimate; it does not replace the upstream property-(T) spectral-capture argument proving the small-rho assumptions in arbitrary operator-norm microstates, and it assumes a nonempty negative corner when used to rule out a central sign. If a physical unitary relation is accurate to epsilon in operator norm, the corresponding adjoint error is at most 2 epsilon by telescoping. All operator norms on H are distinguished from physical n-by-n operator norm.

For an exact finite-dimensional representation of the group, take P projecting onto the base-invariant subspace in the adjoint representation. Exact compression gives T* ran(P) contained in ran(P); finite equal dimension forces equality. The lamp c is invariant, so d=T(c) is invariant and commutes with U_a; the marked commutator is identity. This exact finite-dimensional argument uses neither property (T) nor a quantitative gap, and does not prove the approximate obstruction.

## Transfer limits for hybrid-notebook

The estimate is relevant to fixed-space transport across a fixed, finite coherent interface when its adjoint maps are genuinely unitary and the spectral test is valid. It is not a lower bound on general adaptive quantum-memory cost. A changing rank, reset, trace-out or classical transcript may invalidate the equal-rank premise; unequal-rank projections admit strict one-sided containment. A block Pauli commutator padded by identity has operator distance 2 from identity and normalized squared HS distance 8/n, arbitrarily small at large n. This explicitly separates average-case tests from worst-case operator guarantees. Even a nonempty marked negative corner can have vanishing density. Avoid transferring a normalized HS error floor to a memory lower bound without a physical interface, metric, and separation theorem.

## Cairn integration idea

Cairn uses Markdown claim and implication nodes with computed status, invalidation, refutation, frontier and advisory locks. Import its graph conventions into a separate Proof Rosetta adapter only after separating prose evidence, kernel replay, and empirical evidence. Cairn's graph reachability can establish bookkeeping consistency; route content must still be independently checked. A separate external dependency and license review is needed before integration.

## Next CPU gate

At the upstream pinned commit, install the pinned Lean toolchain and Mathlib cache, run `lake exe cache get`, `lake build PalomarChallenge PalomarSolution`, and `lake env comparator Palomar/comparator.json` (target names confirmed from pinned lakefile.toml). Export the selected declaration and re-check with an independent kernel. Audit actual transitive axiom closure and elaborated type equality; exclude challenge stubs and copied worktrees from the endpoint-specific source triage while retaining negative controls and never suppressing a dependency-level admission. Capture the first real failing declaration if the isolated build fails. Then quantify the P13 certificate gap and derive finite sets and defect budgets for the four explicit assumptions above. Any memory theorem needs a separate registered interface and adversarial reset/disposal controls.
