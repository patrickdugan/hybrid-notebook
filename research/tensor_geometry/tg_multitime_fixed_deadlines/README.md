# TGB-MT15: Phase-cancelled arithmetic, joint memory-gauge synthesis, and fixed absolute deadlines

**Result.** The MT10 witness retains its exact ideal acceptance 11/32, residence widths (3,2,2,3), and 288 histories. Phase-cancelled qutrit arithmetic and joint RC/OA gauge synthesis lower its mean endpoint cost from 7097/3 to 5387/3 qubit-ticks. In the immediate-release MT12 event-window clock, the sufficient crossover against every coordinate-support protocol at acceptance 1/3 falls from 7417 to 5631 idle ticks per residence segment. We also construct a common fixed absolute arrival/delivery schedule with output holding and all padding charged. On that schedule the strict separation holds at every integer L>=6180, with seven peak device wires.

## 1. Contract

Retain the MT10–14 six-port independent private Bell-reference test: A,J have dimension three and B,C,G,I dimension two. The joint input dimension is 144. The port incidence on the four residence cuts is ABC, BCG, CGI, GIJ. Hard residence width caps are (3,2,2,3); all quantum storage crossing the cuts is counted. All measurement histories count, and no verifier feedback, postselection, or access to private references or previously returned outputs is permitted. The targets are the identity port channels.

Use the same ideal all-to-all arbitrary-angle serial clock: RY, RZ, CX, single-wire measurement and reset each cost one tick; classical computation, fresh zero states, release, wire relabeling and global phase are free. Qutrits occupy two padded binary wires. All pending fresh inputs of a processing window arrive together, and are charged. The immediate-release ledger releases outputs after their correction. The new absolute-deadline ledger holds them in the device until the end of a preassigned window. The four positive-duration idle intervals each last L integer ticks. Neither clock claims that the residence caps apply during the finite endpoint processing windows.

The parent tensor and its logical isometries are unchanged. Local basis gauges and compiled instruments may change provided the matching next cores are updated and all Kraus columns agree. The analytical argument uses ideal exact rotations. Numerical elementary matrix replay is a diagnostic, not a certified hardware error budget.

## 2. Phase-cancelled qutrit subtraction

MT14 priced reversible qutrit subtraction at 56 ticks using three ordinary Toffoli decompositions. The new circuit exploits relative-phase Toffoli gates whose signs cancel on the entire valid input subspace. It also encodes the measured difference directly as a nonzero binary vector rather than decoding it back to the prefix labels 0,1,2.

For bits a,b controlling target t, the chronological seven-gate macro is

    RY_t(pi/4), CX_b,t, RY_t(pi/4), CX_a,t,
    RY_t(-pi/4), CX_b,t, RY_t(-pi/4).

At fixed a,b, moving the target X operations to the left gives X^a RY(theta), where

    theta/pi = [1+(-1)^b-(-1)^(a+b)-(-1)^a]/4.

This angle is one times pi for (a,b)=(1,0) and zero otherwise. Thus the binary action is exactly Toffoli, but a negative sign appears on the input (a,b,t)=(1,0,1). Interchanging a,b and/or reversing all four rotation angles supplies four variants; the reversed-angle macro moves that minus sign to t=0. These are signed permutation identities, not ordinary Toffoli identities on arbitrary superpositions.

As in MT14 encode the target x by x+1 modulo four. On the three nonzero vectors of F2^2 use three controlled shears, with the temporary control XOR and its undo in between. Replace the three Toffolis by the signed macros and retain the target's final nonzero representation. Enumerate two shear orientations and 4^3 sign-variant choices. For each candidate multiply exact signed permutation actions on all twelve combinations of a valid control y and a padded target x. Require the output register to equal 1+((x-y) mod 3) for valid x, with y restored and positive sign. Padded x=3 maps to zero in the difference register. Four of 128 candidates pass. The selected orientation is zero and variants are (0,1,1). Every one of its twelve columns has positive sign, including the three padded-target columns.

After adjacent gate simplification its cost is 25 ticks. In particular the valid-subspace action is exactly

    |y>|x> -> |y>|1+((x-y) mod 3)>.

There is no residual relative phase to correct. The physical measurement outcomes 1,2,3 are classically relabeled as the cyclic outcomes 0,1,2. The exact MT13 cyclic Kraus operators and delivery corrections are therefore unchanged. The proof checks the full signed truth table; testing only the permutation without its signs would be insufficient for a coherent instrument. The independent JS checker reproduces all 128 signed-action candidates. The local elementary replay of the selected circuit has maximum absolute column error about 3.55e-16. No claim is made that the 25-tick circuit is globally minimum.

RA and RJ both use the new arithmetic. Their base gate/measurement/reset ticks change from 68 to 37 and from 103 to 72 respectively. Their logical gauges and the parent RJ subset compressor remain intact.

## 3. Co-design the RC and OA gauges

The RC core has six input-memory labels and eight output-memory labels. Two columns, m=0 and m=2, split with identical positive weights sqrt(1/3) and sqrt(2/3); the other four are coordinate columns. In the old canonical order these splits go to (k0,k1) and (k3,k4). Choose a binary encoding g of the eight k labels in three bits in which the two pairs differ by a common target bit, both low endpoints have that bit zero, and the two low endpoints differ in exactly one other bit. Then one controlled rotation prepares both splits. A reversible pre-permutation of the old six valid basis states puts the inputs in the required positions. The direct label test y(k) is zero exactly at the two low endpoints and one otherwise. The incoming C qubit is XORed with that label and measured/reset as before.

Search all 8! bijections, retaining the 576 that satisfy those split conditions. The exact three-bit weighted reversible permutation table is used for the partial pre-permutation. Price the controlled rotation, Boolean label subtraction, and measurement/reset. OA must undo the RC gauge. Compare the old OA route with conversion into a gauge given by a four-bit subset compressor for the eight valid output labels (0,1,2,4,5,6,9,10). For the latter, Dijkstra on the eight-of-sixteen subset graph reaches its goal after settling 12844 states, with 12870 discovered and a 36-tick six-macro path. The inverse implements the required expansion for the selected output ordering.

Select the minimum of the finite candidate cost model 4*RC_ticks+5*OA_ticks, using the macro costs of the available routes. The selected gauge is

    g=(0,1,7,4,5,3,2,6).

The pre-permutation is (0,7,4,3,2,6,5,1). The actual preparation and subtraction cost 25 and 17 ticks, then measurement/reset two, giving RC base 44 rather than 96. OA uses the subset route and costs 53 rather than 51. Its output memory returns to the original prefix encoding. Exact radical checks prove the RC preparation in the new gauge; exact coordinate mappings identify the OA target. All intended Kraus and output columns are compared with elementary matrices. This is a finite compiler co-design search, not an optimal general quantum circuit theorem.

## 4. Verification and immediate-release volume

The exact normalized parent tensor is reconstructed by its canonical cores. The verifier checks 278 inner products, 306 direct cyclic completeness entries, 36 RG Weyl completeness entries, signed arithmetic and all changed basis maps. It contracts every one of the 288 measurement histories from the replayed elementary matrices, including all changed Kraus slices and output corrections. Every history is the original paired-unitary tensor orbit (probability 1/288 and exact ideal conditional acceptance 11/32). Maximum numerical errors: probability 2.0383e-17, conditional acceptance 3.8858e-16, orbit amplitude 3.8062e-17. All reported resource arithmetic uses exact integers and fractions.

| Resource | MT14 | MT15 |
|---|---:|---:|
| Exact acceptance | 11/32 | 11/32 |
| Residence widths | 3,2,2,3 | 3,2,2,3 |
| Mean endpoint ticks | 2903/6 | 2231/6 |
| Mean endpoint volume | 7097/3 | 5387/3 |
| Worst endpoint ticks | 491 | 379 |
| Worst endpoint volume | 2393 | 1823 |
| Peak wires (immediate release) | 6 | 6 |
| Base CX | 209 | 163 |
| Base RY | 107 | 92 |
| Base RZ | 140 | 89 |
| Measurement/reset | 9/9 | 9/9 |

The endpoint saving is exactly 570 qubit-ticks. At the equal target 1/3, use the non-diagonal witness with probability 94/97 and the exact complete-dephase policy with probability 3/97. All outcomes are counted. As in MT12, the coordinate-support lower bound under the original hard residence caps at acceptance at least 1/3 is 10L, even if coordinate endpoint processing is free. The immediate-release mixture costs

    V_Q(L) = (940/97)L + 1013491/582.

It is strictly less than 10L at every integer L>=5631. The sufficient crossover against the particular direct coordinate comparator is 4935. Both thresholds concern the exhibited circuit; neither is claimed necessary.

## 5. Fixed absolute arrivals and exact delivery deadlines

Previous MT12–14 finite-time comparisons permitted different endpoint-window lengths across protocols. Here choose the absolute schedule before sampling any policy or outcomes. It consists of the five processing windows with lengths

    (111,75,45,102,46)

interspersed with four L-tick residence intervals. At the start of each processing window the relevant fresh inputs arrive simultaneously. The verifier receives the required outputs exactly at the end of that window, including the last three simultaneous outputs. The window lengths are the maxima of the summed eventwise worst durations for the quantum and complete-dephase policies. The total elapsed time is exactly 379+4L in every run of either policy. Pending inputs, produced outputs held until the window ends, and remaining memory during padding are counted. An output held for delivery is never used by another event. Delaying the handoff therefore leaves the external tensor and its Bell acceptance unchanged.

The gate counts retain the same conservative convention as MT14: keep the event allocation live through its measured/reset operations, then release unused wires. Add the widths of earlier outputs in that window to the live count for every subsequent event. At completion of a window, hold the outgoing memory and all outputs until the preassigned end; the padded volume is the active volume plus this hold width times the unused duration. The expectation is exact by uniform histories for the quantum policy and independent uniform basis labels for complete dephasing. The final window has zero retained-memory width and four held output wires.

| Window | Fixed ticks | Quantum padded mean volume | Complete-dephase padded mean volume | Quantum peak |
|---|---:|---:|---:|---:|
| 0 | 111 | 548 | 22 | 6 |
| 1 | 75 | 1175/3 | 458/3 | 6 |
| 2 | 45 | 179 | 95/2 | 4 |
| 3 | 102 | 653 | 111 | 7 |
| 4 | 46 | 184 | 363/2 | 4 |

Thus fixed-clock endpoint volumes are 5867/3 for the quantum witness and 1544/3 for complete dephasing. Peak allocation is seven and four respectively. In particular the extra peak arises because the OC output remains on-device during RJ. The original residence widths are unchanged, and all their hard caps hold throughout the idle intervals. This is a common absolute-deadline construction, not a general scheduling optimizer.

The 94/97 mixture achieves 1/3 and its total expected volume is

    V_Q,absolute(L) = (940/97)L + 556130/291.

The coordinate lower bound 10L still holds for the same absolute schedule: its four idle cuts see precisely the original active port sets, and the MT12 exact coordinate support proof used only those cuts. Additional constraints or nonnegative costs during the windows cannot weaken that bound. Consequently

    V_Q,absolute(L) < 10L whenever L > 55613/9,

so every integer L>=6180 yields a strict expected-volume advantage over every feasible coordinate-support protocol at the same target and hard idle caps. This statement holds under the declared ideal logical gate clock and seven-wire endpoint allowance; it does not claim a strict advantage if the hard residence caps are relaxed, or if the small cap values are also imposed during endpoint gates.

## 6. Reproduction

Parent MT14: 37fc9f79b0ce9baaf78221d33edb326b5abc1f80. The delta archive mt15_delta.tar.gz includes mt15.py, rc_explore.py, the full Python receipt, and the independent JS signed-permutation and exact ledger checker plus its receipt. Its SHA-256 is 8152f3a2282b86e42c8c27e7778beb39f4f9e39e0fd1abad15d6da133e8f8f54. The parent generated MT14 gate file has SHA-256 3c211fdb8dd22b110254fa5b0f93d7809bbd81c795ab587c32119a9c0994c4e8. To regenerate it from the repository, use the pinned MT11, MT12, MT13 and MT14 source archives in MT14's documented extraction order, then run mt14.py. Extract the MT15 delta into that workspace and run

    OPENBLAS_NUM_THREADS=1 python mt15.py --outdir regenerated > replay.json
    cmp mt15_receipt.json replay.json
    node ledger_check.js > ledger_replay.json
    cmp ledger_receipt.json ledger_replay.json

The downloadable full local bundle mt15_repro.tar.gz includes the pinned parent modules, the verified parent generated gate list and the generated MT15 gates. Fresh extraction and execution under Python 3.13.5, NumPy 2.3.5, SymPy 1.14.0, Node 22.16.0, and one BLAS thread reproduced the Python receipt, generated MT15 circuit JSON and JS receipt byte-for-byte. Float last digits can vary on other platforms. The JS checker recomputes the signed arithmetic and the exact ledger, including the dephase time/width accounting and absolute deadlines; it is not an independent gate simulator. Full local bundle SHA-256 05072cbaab8e99fba7a1e56b8fa4dcb451999ec42438960be3a8651a1a4d0e03. Generated MT15 circuit SHA-256 96ea86967f2611d534a1c1ed678b65d4a5b156b49bb2f80351d0b69b05424493.

Parent push and PR offline replays passed. No QPU/GPU, Lean, fault-tolerant synthesis, routing/noise model or original ECDLP arithmetic replay was used. Global unrestricted optimum remains between 11/32 and 7/18. Optimization over all event gauges, minimizing absolute-window costs, gate synthesis under hard instantaneous caps, arithmetic workspace and physical error budgeting are open. No external priority claim is made.
