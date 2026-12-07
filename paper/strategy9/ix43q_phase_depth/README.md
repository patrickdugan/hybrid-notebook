# IX-43q: test whether routed phase rotation accumulates with depth

The Fez run is complete. See the [five primary contrasts and interpretation](RESULTS.md) and the [archived run receipts](results/).

Parent IX-42q 2d90e12960ee6fb3d480936348a5bf21ae727ca3, Fez job dcb4qvq47qes73bm5oo0, 4 billed seconds; last reported allocation 130 s. Generic hardware diagnostic. Fit four prior matched phase pairs after historical affine readout correction by ordinary complex least squares: visibility 0.7938738725, clockwise rotation -15.2262255 degrees. Raw quadrature RMSE 0.0363862 vs 0.1498964 for fitted attenuation alone and 0.2215899 for readout-only. Leave-one-phase-out RMSE 0.0485149. These are exploratory single-job summaries, not independent confirmation.

## Frozen experiment

Use the identical seven physical wires and ancilla readout 143 as IX-42q. The one-block arm is byte-for-byte identical in native gate list to the previous matched template. For two blocks insert the complete zero-phase routed body of the same template between the single preparation and target phase body; the ideal coordinate state and ancilla phase are unchanged. One and two blocks use 30 and 60 ordered CZs respectively. The zero-phase body uses the same gate names and operands as the other phases; RZ angles differ. Do not optimize away identities, re-route, or silently drop zero-angle instructions. Client-side ordered instruction equality cannot guarantee pulse-level equivalence.

16 circuits, 512 shots each:
- 0 and pi anchors, both X/Y at 1 and 2 blocks (8).
- 3pi/4 target, X/Y at 0, 1, 2 blocks (6); the shallow variant shares the singleton preparation.
- ancilla Z0 and Z1 (2).

The ideal values are unchanged by adding the body. All 16 newly frozen circuits passed independent compact complex-amplitude checks, maximum error 7.44e-15. Qiskit verification was a separate gate before hardware submission.

## Prespecified analysis

For depth k, define the complex anchor response A_k = [(X_0-X_pi)+i(Y_0-Y_pi)]/2. A shared affine readout offset cancels. Freeze historical angle d=-0.2657477681 rad. R_k=Re(exp(-id) A_k); T_k=Im(exp(-id) A_k). A fixed historical rotation direction predicts T2=0 even if visibility changes. Repeating the fitted channel predicts raw R1=0.7830201, R2=0.5997981, T1=0 and T2=-0.1632564; corresponding adjusted two-block visibility 0.6302357 and rotation -30.452451 degrees. These numeric predictions condition on historical point estimates and stable gain, not uncertainty in their estimates.

Five primary linear comparisons: R1,R2,T1,T2,T2-T1, simultaneous 95% Hoeffding intervals conditional on frozen d and independent new circuit/shot draws. At 512 shots the marginal radius is approximately 0.102 for one-depth comparisons and 0.144 for T2-T1. Require the upper endpoints of T2 and T2-T1 both below zero and T1 compatible with zero before calling evidence for negative depth-dependent rotation along the historical direction. A null result may be underpowered; it does not prove a fixed rotation. The 3pi/4 means are held-out descriptive transfer checks; the readout estimates and anchor angles/lengths are descriptive. Report every result. No calibration of the angle on confirmation data. The model does not distinguish all possible coherent or incoherent hardware effects, and the inserted block need not implement the same noisy channel as the target block.

## Agent execution
Run from this directory with Qiskit 2.6.2:
```sh
python run.py preflight
python run.py build --out /tmp/ix43q-frozen
python run.py analyze --counts counts.json --out analysis.json
```
The last command is for after hardware. Build exports 156-wire ISA QPY, checks seven-wire compact statevectors, and writes the frozen order and hash. Verify live target supports every instruction and original layout, and current processor width is 156; stop if incompatible. Archive calibration, serial and scheduled duration estimates and current balance. Use the prior documented accounting model only if still applicable: 8192 shots at 350 us plus 2 s modeled subjob overhead and 0.5 s contingency would be 5.3672 s if the new maximum shot time is below the floor. Proposed limit six seconds, requiring live estimate and budget authorization. Depth has doubled, so do not assume the previous estimate holds.

Use the previously verified one-attempt intent and no-retry/no-redirect transport safeguards. Preserve frozen client-executor ordered operations and operands, init enabled, backend default repetition delay, no extra calibration/mitigation/twirling jobs. Single Fez job only, exactly 16 PUBs x512; stop before submission if any gate fails. Archive raw one-bit counts, hashes, job ID, completed provider billing and updated balance. No extra job on ambiguous transport response. No claim of pulse-level causation, quantum speedup or cryptographic result.
