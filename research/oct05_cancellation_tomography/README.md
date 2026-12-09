# OCT-05: signed quadratic cancellation and prior-face tomography

Parent OCT-04 commit 5a2e262914f65bf19dc2565b56cc68c2ae8d2aa0; hosted run 48227495815 passed. CPU only. All data are synthetic conventional quantum instruments. The hardware gate remains closed. Root and relevant research AGENTS.md lookups returned 404.

## A. Certificate

Use exactly the OCT-04 calibration counts and roots. Write each signed stage as M_i + D_i, with D_i linear in calibrated PTM coordinate errors, and the final readout as r + dr. Each setting uses each cell at most once, including distinct stage/position cells. The witness is a polynomial of degree at most five. For two stage errors at i<j, their coefficient is the product of the signed forward contraction, the intervening center propagator contraction, and the signed backward contraction. A stage/readout pair uses the same forward propagation with the readout row derivative. Accumulate each unordered parameter-pair coefficient across all settings using outward interval addition before taking absolute values and multiplying by the two dyadic coordinate radii. The old directed first-order method is independently reproduced; first-order agreement is asserted. For degree >=3 use entrywise positive recurrences: P'=A P+B|x0|; Q'=A Q+B P; H'=A H+B(Q+H). Final readout tail is |r| H+|dr|(Q+H). Here A bounds the center map, B its perturbation; all positive operations round upward. Add center rounding. The smaller of this bound and the independently valid parent certificate is used. No CP assumption about the whole box is required. Existing Hoeffding box and sampling assumptions carry over unchanged. No formal Lean proof of the implementation is claimed.

| Scenario | Old mean radius | New mean radius | Signed degree 2 | Degree >=3 | Calibration-only precision |
|---|---:|---:|---:|---:|---:|
| matched_joint | 0.109677 | 0.020620 | 0.000967 | 0.001361 | 4/4 |
| matched_phase_flip | 0.109473 | 0.020628 | 0.000967 | 0.001359 | 4/4 |
| hidden_branch_memory | 0.109655 | 0.020610 | 0.000967 | 0.001361 | 4/4 |

Mean radius 0.10960177 -> 0.02061944. Calibration-only passes 12/12; combined passes 0/12. Sampling alone already exceeds 0.045056 on every archived arm. Fixed-variance shot planning scales paired variance by 1/m, its Hoeffding correction by 1/m^(3/2), and the Bernstein range term by 1/m. This is a planning estimate, not a new sampling guarantee. No extra witness draws.

Independent ordinary arithmetic re-evaluates 144 deterministic corner/interior probes (not a proof). The exact BigInt audit recomputes 2 centers and 4 opposite corners and performs 8479 checks. The mathematical enclosure rests on the polynomial and recurrence argument. The selected exact probes do not verify every coefficient.

## B. Earlier outcome conditioning

Keep the original calibration for prior=false. Generate 18 independent synthetic Pauli probes in each of the four stage-2/3 cells for prior=true, using fresh seeded draws, for all three generating families. A hypothetical experiment must observe the earlier rank-two outcome, independently prepare the calibration state while preserving the apparatus memory, and retain leakage in the joint distribution. The simulator assumes that intervention is available and ideal; it does not establish feasibility on hardware. Exact integer Choi/Sylvester and trace-effect tests pass on 12 extra fitted maps. The previous 21 fits remain unchanged. The generating branch memory is an extra Y rotation after a previous rank-two outcome; conditional calibration estimates full maps without fitting the held-out witness. Independent explicit branch traversal matches the parent oracle. Four replay and four newly seeded roots per family are evaluated, all 64 settings per root.

| Scenario | Split | Baseline joint TV | Conditioned joint TV | Baseline witness MAE | Conditioned witness MAE |
|---|---|---:|---:|---:|---:|
| matched_joint | replay | 0.000721 | 0.000719 | 0.000555 | 0.001342 |
| matched_joint | fresh | 0.000736 | 0.000684 | 0.000296 | 0.000612 |
| matched_phase_flip | replay | 0.000763 | 0.000737 | 0.000440 | 0.000442 |
| matched_phase_flip | fresh | 0.000746 | 0.000777 | 0.000322 | 0.000745 |
| hidden_branch_memory | replay | 0.024705 | 0.000870 | 0.026178 | 0.000538 |
| hidden_branch_memory | fresh | 0.027566 | 0.000848 | 0.020862 | 0.000945 |

Extra synthetic calibration draws 56623104; no new witness sampling, QPU 0. Expected joint TV (including leakage) is descriptive, not an empirical significance test. Fresh diagnostic gate: all conditioned TVs < .003 and hidden-memory TV improvement >10x. This gate was fixed in code before local execution, with no external preregistration. The conditional fit has no expanded simultaneous confidence or residual interval certificate; the tighter stage-only enclosure must never be applied to the context-dependent model or used to claim physical octonionic coupling.

## Replay

From this directory, `node replay.mjs > actual.json`; `node compare.mjs actual.json`. The committed receipt includes conditional raw counts, all old-root certificate terms, planning factors, fresh roots, and exact rational probes. Parent calibration counts and sampling receipts remain pinned. CI status is separate from local JS execution. No hardware credentials, calls, or protected data. Further work: directed certificate for augmented history blocks, simultaneous confidence allocation for extra probes, improved sampling allocation and SPAM/control feasibility before hardware admission.
