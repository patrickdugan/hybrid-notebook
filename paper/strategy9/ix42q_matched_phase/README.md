# IX-42q: matched native phase tomography on Fez

The registered experiment completed in one Fez job. See the
[25 comparisons and interpretation](RESULTS.md) and the
[raw counts, frozen circuits and billing](results/).

Parent: IX-41q results at 1e66800c1dd1d4f1c431f3f42cb794992fcfc426, job dcb413q47qes73bm4b4g. IX-41q character 1 residual +0.359451 accounts for +0.089863 of the +0.091299 weighted singleton residual. The historical two X circuits used identical CZ link multiplicities but different phase and single-qubit sequences. The follow-up is a generic hardware diagnostic only.

## Frozen workload

16 circuits x 512 shots = 8192 shots, one job. Proposed maximum 6 QPU seconds, subject to authorization and live usage/target checks. The last reported balance was 134 seconds. At the prior documented conservative model of 2 s subjob overhead, 0.5 s contingency and 350 microseconds per shot, the estimate would be 5.3672 s if the new maximum shot duration remains below the floor. This is a conditional planning estimate, not a live quote or a guaranteed billed amount.

Use the same seven physical wires [136,145,123,142,144,146,143], with ancilla readout at 143. The manifest explicitly defines a compact native RZ/SX/X/CZ instruction list. All eight matched circuits use identical gate names and ordered physical operands, including 30 CZs on the same ordered links and zero-angle RZ instructions; only RZ angle values change. The 30-CZ template has a different routing sequence and depth from the historical 25-CZ circuits. Two exact physical X replays from the archived QPY are included to establish whether the prior response recurs. No optimization or rerouting of the frozen native template. If current target no longer supports the pinned instructions/layout, stop. Check that the executor preserves the frozen circuits and any zero-angle instructions as far as client-side visibility permits; hardware scheduling or pulse-level equivalence is not guaranteed.

| Arm | Phases | Readout | Circuits |
| --- | --- | --- | ---: |
| Matched full character template | pi/4, 3pi/4, 0, pi | X and Y | 8 |
| Shallow ancilla phase | pi/4, 3pi/4 | X and Y | 4 |
| Historical exact X replay | pi/4, 3pi/4 | X | 2 |
| Shallow ancilla readout | prepared 0 and 1 | Z | 2 |

The X expectations at pi/4 and 3pi/4 are +sqrt(1/2) and -sqrt(1/2); both Y expectations are +sqrt(1/2). Phase anchors have ideal X=+1/-1 and Y=0. The full template implements all six controlled binary phase factors, with a fixed ancilla routing walk and restoration. The singleton data register returns to x=1,y=0. Y is measured by Sdg before H. Shallow controls omit the data circuit. The manifest's independent complex-amplitude simulation passed all 14 new circuits to 6e-15; the parent replay circuits require offline Qiskit checks.

## CPU preflight and agent gates

From the directory:
```sh
python run.py preflight
python run.py build --out /tmp/ix42q-frozen
```
Use Qiskit 2.6.2, matching the parent. QPY export verifies the archived parent QPY SHA-256, both historical 25-CZ sequences, all 16 compact statevector expectations and all eight identical ordered CZ lists. Randomized PUB order is fixed by seed 42042 and saved in registry.json. The exporter needs no IBM credentials. It does not submit. The agent must run it, inspect exact physical instruction support on the live target, schedule/estimate using current backend data, and freeze hashes of code, manifest, QPY, registry and calibration snapshot. Record circuit depths, native counts, CZ ordered links, durations, actual software versions and target calibration time. Revalidate live balance, target and conservative estimate before submitting.

Use the single-attempt/no-redirect/no-retry safeguards already demonstrated by IX-41q fez.py, adapting only the workload and count schema; use the installed client API and preserve all frozen native instructions. Require explicit budget authorization before submission. One SamplerV2 job only, 16 PUBs at 512 shots, default repetition delay and init enabled, no twirling or mitigation, no extra calibration jobs. If any gate fails, stop before submission. Freeze a unique intent before the attempt; recover an existing job by its tag if necessary, never resubmit an ambiguous request. Collect and archive raw one-bit counts under the exact registry names. Verify completed billing and live balance; the provider's execution limit is not a guarantee of billed seconds.

## Analysis plan

```sh
python run.py analyze --counts counts.json --out analysis.json
```

25 registered comparisons: 16 raw circuit means, four matched-minus-shallow phase quadrature contrasts, the matched X sum and Y difference, two replay-minus-matched X contrasts, and one common-rotation residual adjusted by the raw readout control offset. All are prespecified. Two-sided simultaneous 95% Hoeffding intervals under independent shot/circuit draws. Report every test; no selection, postselection or mitigation. Report raw mean and residual first. As secondary descriptive estimates, compute Bloch-plane visibility and phase residual for both quadratures, plus affine readout-adjusted estimates using Z0/Z1; the latter assumes transferable readout offset and gain and has no fitted confidence interval. The common-rotation residual is a diagnostic under common visibility, rotation and affine readout assumptions, not a complete noise-model test.

Interpretation: shallow anomalies suggest ancilla/readout contributions; anomalies present only in full arms suggest routed controlled-phase contributions; a difference between old replays and matched templates suggests sequence dependence. Equal X/Y rotation with changed visibility can be consistent with coherent offset or dephasing, but this finite design cannot uniquely identify all physical errors, distinguish drift, or establish pulse-level causation. No cryptographic-scale or quantum advantage claim. Record unresolved cases as such.

QPU expenditure in preparation: zero seconds.
