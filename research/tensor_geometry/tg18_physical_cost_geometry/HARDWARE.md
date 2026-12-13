# Offline hardware plan

This directory contains **no submission code**. The [20 OpenQASM 3 files](results/offline)
are CPU-checked preparations. Two kernels have open input and output ports.
The other 18 circuits have explicit preparation and terminal measurements.
No API key, reservation, paid runtime or QPU execution is part of replay.

## Matched three-wire experiment

Use the path from physical site 136 through 143 to 144. In the QASM files,
logical qubits 0, 1 and 2 index those sites in that order. Both required edges
appear in the archived Fez property record. This placement is for the small
experiment only. The large circuits use a breadth-first layout rooted at 143.

* Compare a conventional 12-CZ decomposition to the eight-CZ path synthesis.
  Each circuit restores every borrowed intermediate wire. The two open kernels
  have 26 and 18 SX gates respectively before any additional native optimization.
* Check all eight basis inputs. For integer x with q0 the low bit, the expected
  output is x XOR 4 when both low bits are one, and x otherwise.
* In the kickback circuits prepare q0 in plus, q1 in one and q2 in minus.
  After CCX and the two X-basis readouts the three reported bits must be 111.
  This detects a class of relative-phase errors invisible to the truth table.
  It is not process tomography. The CPU check compares the full complex matrices.
* The logical conversion H uses RZ(pi/2), SX, RZ(pi/2) and scalar correction
  exp(i pi/4). Each T or adjoint T needs a signed pi/8 scalar with its RZ.
  CX uses H, CZ, H. The file-level gphase records the accumulated scalar.
  Preserve that scalar before controlling a kernel. An uncontrolled terminal
  measurement alone cannot reveal it.

## Prospective protocol

Before any separately authorized run, check the current device target, both
edges, active faults, readout assignment and instruction times. Fix the
layout and mapping. Reject a circuit if an extra SWAP appears or the
comparison is erased during transpilation. Record the resulting physical
instruction lists, depths, schedule durations and calibration timestamp.
A changed target requires a new cost projection.

One possible pilot uses 256 shots per measured file in interleaved matched
blocks for 4,608 shots total. Keep both unmeasured kernels off the submission
list. Predeclare the paired difference in raw correct-output frequencies
averaged equally over the eight inputs and a separate kickback difference.
Report all denominators and failed jobs, the order of execution, uncertainty,
actual QPU usage and any postselection. No success prediction or statistical
power claim is attached to this illustrative shot count.

## Why the large ledgers stay on CPU

The complete serial stress path has more than 177 million routed two-wire
operations even after optimization. Its extrapolated duration is incompatible
with treating it as a plausible present-day coherent experiment. The two-QPU
cases also assume Bell-pair delivery and feedback. Their link costs are
separate sensitivity scenarios, with no live distributed backend involved.
