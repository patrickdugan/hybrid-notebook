# OCT-01: exceptional Jordan witness and associative instrument controls

## Question and source

Does the proposed Glennie operational scalar distinguish ideal associative Lüders instruments from the specified exceptional Jordan model, and how much signal can ordinary qutrit instrument disturbance create?

Source: Luke Hutchison, *Octonionic Reality*, pinned [manuscript](https://github.com/lukehutch/gr-qc/blob/03addc805fe08255f4f100843e837d25ed42f249/06_octonionic_reality/octonionic_reality_medium.tex), Sec. on the operational sequential protocol; [formalization](https://github.com/lukehutch/gr-qc/blob/03addc805fe08255f4f100843e837d25ed42f249/06_octonionic_reality/lean/OctonionicReality/GlennieQutritProtocol.lean). The source's witness, multiplication convention and rational observable parameters are used as reproduction targets. Our implementation uses a separate generic rational octonion matrix representation, reconstructs complete measurement partitions, and adds independent fixed real frames and a two-data-qubit simulation. The source's other claims about cosmology, time and physical computability are outside this experiment.

## Exact reproduction

Represent a 3x3 matrix of octonions by 72 BigInt coordinates and one normalized rational denominator. Generate the oriented Fano basis multiplication table, and compute the symmetrized Jordan product A o B from ordinary (possibly nonassociative) two-factor matrix multiplication. Use U_X(Y)=2 X o (X o Y) - (X o X) o Y; in the associative control use the independent parenthesized matrix sandwich X Y X. Define

    Q(A,B,C) = tr C o [(U_B U_A - U_A U_B) U_C(A o B)].

The published rational triple has A=3/5 F12(e1)+4/5 F23(1), B=3/5 F12(e2)+4/5 F31(1), C=2/3 F23(e4)+2/3 F31(e2)+1/3 F12(1), with Fij(z) having entry z at (i,j), conjugate at (j,i), and zeros elsewhere. Verify spin-1 identity, trace-one orthogonal idempotent projectors and complete spectral partition. Replacing e4 in C by e3 gives the associative quaternionic control. Four rational points (cos,sin) reproduce the prescribed sin^2 mixing law. Swap A and B to check sign.

Independently enumerate the 64 binary choices (preparation sign, first binary A question, C measurement type, A type, B type, order). Prepare the indicated B eigenprojector. The first A measurement is {P+,I-P+} or {P-,I-P-}, scored (+1/2,-1/2) or (-1/2,+1/2). Each later measurement of X chooses either a fully resolved {X+,X0,X-} partition scored (2,0,2) or a binary {X0,X++X-} partition scored (0,-1). Retain coherent rank-two filters. Finish with a full C readout scored (+1,0,-1). The total path weight includes preparation sign and order sign. This realizes the signed L_A and U_X identities without conditioning on successful branches; probabilities are unconditional joint probabilities. Enumerate all outcomes, including zero-payoff paths, and verify trace conservation at every reachable instrument node and total probability one in every setting.

Result: 30,406 exact assertions passed in the execution isolate. Each full model has 6,000 joint paths across 64 settings, of which 864 have nonzero payoff. The exceptional scored paths and their exact probabilities are stored in settings.json (also zero-payoff mass and exact first/second moment-derived variance per setting).

- Exceptional Q=1408/15625=0.090112, matching published direct formula and extrema. Both real and quaternionic ideal controls give exactly zero.
- Exact sum of per-setting variances = 75992271569998/1483154296875 = 51.23692911122828.
- Weight l1 sum 2000, squared weights 5832, sum of squared setting payoff ranges 1000.
- Nominal uniform five-standard-deviation budget 157746 shots/setting (10,095,744 total); continuous Neyman allocation ceiling 7,585,912 (floating square-root evaluation; not an integer allocation certificate or a 90% power guarantee).

These reproduce the rational witness family, not the author's maximum-signal family or full 682-check suite. No evidence of physical accessibility to J3(O) follows from the calculation.

## Independent associative disturbance control

Use real symmetric spin-1 observables R diag(1,0,-1) R^T, where R=G01(t) G12(u) G02(v) with cos=(1-t^2)/(1+t^2), sin=2t/(1+t^2) in each plane. Fixed asymmetric frames:

| A | B | C |
|---|---|---|
| (1/3,2/5,-1/4) | (-2/3,1/2,1/5) | (3/4,-1/3,2/7) |

For a rank-two outcome P=Pi+Pj, replace the ideal sandwich instrument by the physical CP map (1-gamma) P rho P + gamma (Pi rho Pi + Pj rho Pj). Rank-one outcomes are unchanged. The channel has the same outcome probability as the ideal instrument for the current state, but loses within-face coherence and changes subsequent statistics. It represents randomly resolving the finer outcome and discarding that record. A fast signed-map calculation and complete 64-setting enumeration independently agree at gamma=0.1. The exact ideal real null is zero.

| gamma | Real control Q | Quaternionic control Q |
|---:|---:|---:|
| 0 | 0 | 0 |
| .001 | .00026239774446 | -.00004492096712 |
| .01 | .00260172136510 | -.00043717791744 |
| .05 | .01251947321440 | -.00193149440000 |
| .1 | .02384111975486 | -.00328458240000 |
| .5 | .07629451373973 | -.00281600000000 |
| 1 | .07032617963518 | 0 |

The real control's .5 result is 84.67% of the target exceptional scalar. This is a fixed-model artifact demonstration, not a worst-case bound or a calibrated hardware claim. The full noisy probability distribution also remains normalized. Since the absolute sum of scored weights is 2000, a uniform absolute joint-probability bias epsilon produces a conservative witness bias bound 2000 epsilon. To reserve 10% of the target signal for total systematic bias would require epsilon <= 4.5056e-6 under this simple sufficient bound; actual correlated calibration constraints might improve it.

## Two-data-qubit encoded control

Use |00>,|01>,|10> for the real qutrit and |11> for an untouched leakage level. Givens rotations compile to controlled RY and CNOT sequences: the 01/10 rotation is conjugated by CNOT from bit 0 to bit 1 so it acts in the bit-1=1 subspace, with the appropriate sign reversal. The independent floating-point density-matrix simulator checks unitary and direct rotation parity, all 6,000 paths per ideal/noisy control, trace normalization, zero leakage in the ideal simulation, and agreement with the exact rational oracle. 2,772 checks passed, maximum absolute residual 1.43e-14. Ideal witness -4.86e-16, noisy witness .02384111975486361. Coarse rank-two projection preserves a prepared off-diagonal .5; fully resolving the retained levels destroys it.

A real hardware implementation must preserve rank-two coherence: inverse frame, coherently compute membership in the chosen eigenbasis subset into a flag ancilla, measure the flag only, and restore the frame. Fully resolved measurements may read the basis outcome; measuring both data bits for the coarse rank-two outcome is not equivalent. The encoded gate sequence descriptors in encoded_control_receipt.json describe basis rotations, not a complete device-ready dynamic circuit. No Qiskit installation, QPU call, or physical calibration performed. Actual hardware needs two data qubits plus a flag ancilla (or a demonstrably equivalent native instrument), plus readout, reset and leakage checks. Do not discard leakage events without accounting for their probabilities and costs.

## Lean and replay

The separate Lean 4.36.0 package proves a cyclic trace null in an arbitrary associative ring with real-valued additive cyclic trace. Expand the trace words into x y^2 and x^2 y with x=CBA and y=CAB, then rotate cyclically. This is the unscaled associative operational witness; the harmless factor 1/2 from the Jordan product preserves zero. The theorem does not prove realization by laboratory instruments. Local Lean is unavailable; hosted Lean build and kernel axiom check are registered in the workflow.

Run from this directory:

    node oct01.mjs /tmp/oct01-settings.json > /tmp/oct01-receipt.json
    diff -u settings.json /tmp/oct01-settings.json
    diff -u receipt.json /tmp/oct01-receipt.json
    node encoded_control.mjs
    (cd lean && lake build && lake env lean Oct01.lean)

CI regenerates the complete rational receipt and settings, numerically compares the encoded receipts, and builds the separate Lean package with a kernel dependency check. CPU-only, no credentials or device submission. AGENTS.md was checked at repository root and the relevant research directories; none was present at the base commit. Keep this experiment isolated from the existing Strategy IX archive.

## Next gate (OCT-02)

Do a calibrated instrument-identifiability study before hardware: generate preregistered independent frames, measure the witness under a budgeted CP-instrument family with independently fitted calibration data, hold out frame triples, and derive confidence bounds on the residual after calibration. Retain full shot counts, joint outcomes, leakage and drift. Include matched instrument-memory models and a true rank-two-coherence calibration. Any nonzero witness must exclude the admitted ordinary quantum instrument model to the declared precision. Only then prepare complete dynamic circuits and consider a small separately authorized hardware diagnostic. An associative device cannot demonstrate physical octonionic access simply by emulating the predicted probabilities.
