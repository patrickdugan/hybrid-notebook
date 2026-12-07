# IX-43q-R3: two-axis effective response

The two authorized Fez groups completed. See the [hardware handoff](HARDWARE_RESULTS.md) and [raw receipts](results/). The preregistration follows.

R2 confirmed routed visibility loss and clockwise phase direction for the two-job mean. R3 uses the original Fez layout and the same 0/30/60-CZ native family, now at phases 0, pi/2, pi, 3pi/2, with X/Y measurement. New phase templates follow the exact linear RZ-angle dependence verified at historical p=0,1,3,4; p=2 and p=6 are frozen without angle wrapping. The 12 existing R2 anchors are byte-identical at the native gate-list level. These phase parameters occur *inside* the routed computation, so this is an effective response diagnostic, not identification of a common CPTP channel or full process tomography.

For each depth form M = [[X(0)-X(pi), X(pi/2)-X(3pi/2)], [Y(0)-Y(pi), Y(pi/2)-Y(3pi/2)]] / 2 using equal-weight job means. Complex multiplication is conformal: D=(Mxx-Myy, Myx+Mxy)=0. Register 22 simultaneous two-sided Hoeffding contrasts: 12 matrix entries, 6 D components at depths 0,1,2, and 4 routed-minus-shallow D components. Family alpha .05. Primary: at 60 CZ at least one D2 interval excludes zero. Secondary: other D pairs and differences vs shallow. Report all intervals. Singular values, conformal gain and angle are descriptive; no equivalence conclusion from a zero-spanning interval. Separate jobs give two execution windows, not independent noise certification. A nonconformal result can arise from phase-specific pulse implementations as well as anisotropy. A conformal result on two antipodal directions cannot establish linearity at untested phases.

## Budget and power
Two jobs each 26 PUBs x512 = 13,312 shots, 26,624 total. Last balance 110 s. Conditional estimate 7.1592 s per job at previous 350 us floor + 2.5 s overhead/contingency. Cap 9 s per job, 18 combined. At least 92 s remains if cap used. Reserve Shor-related research separately; no QPU submission in CPU prep.

| Synthetic response | Primary 60 CZ detection | Depth2-minus-shallow detection |
|---|---:|---:|
| conformal | 0.00% | 0.00% |
| depth2_diagonal_gap_0.10 | 28.00% | 0.80% |
| depth2_diagonal_gap_0.15 | 92.93% | 31.73% |
| depth2_diagonal_gap_0.20 | 99.93% | 91.07% |
| depth2_diagonal_gap_0.30 | 100.00% | 100.00% |
| depth2_offdiagonal_gap_0p20 | 99.73% | 79.07% |

1500 trials per scenario, 9000 total, independent Bernoulli shot draws, same job means, R2 first columns; synthetic second column from conformal model with stated component perturbations. This design targets sizable anisotropy; smaller effects may remain unresolved. Independent compact simulator passed 26/26 ideal templates with max error 7.661e-15. Three analyzer controls passed. Hosted Qiskit and replay required before hardware.

## Hardware-only handoff
Read AGENT_HANDOFF.md. Download both prebuilt hosted QPY groups and registry; no CPU experiment handoff. Do not run until CPU checks pass and both jobs explicitly authorized. No change of job 2 after job 1. Archive raw counts, calibration, timing, provider sequences, job IDs and final billing. Coordinator runs registered analyzer.
