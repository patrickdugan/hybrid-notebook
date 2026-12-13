# Astra continuation: joint holonomy and physical gauge compiler

Use this pinned branch's TGB-16 source/receipt and the published TGB-14
parent 8c47bf3ed24dc6fcf8b3bc13d2b8249b6384a958. QPU budget zero.
Read applicable AGENTS.md; preserve predecessors. Reproduce the
executable archive with README.md's commands. Recorded baseline:
TGB-14 10 tests plus receipt; TGB-16 9 tests plus receipt and full
local clean archive replay.

Question: can jointly optimized frames, exact unitary lifts and
physical interface costs give an attainable advantage in a hybrid
network with real entangling gates and measurement boundaries?

1. Formalize the weighted cycle and common-root holonomy formulas in
Lean or an independently checkable exact proof system. Retain both
the two-triangle counterexample (independent bound 2, optimum 4)
and the binary-frame K7 frustration gap (7 vs 9).
2. Extend the optimizer to block-cut/tree decompositions. Derive
joint loop-system lower bounds for arbitrary graphs and test their
gaps against exact optima. Retain the full conversion-charge control.
3. Use small synthetic two-qubit Clifford networks with genuine local
frames and entangling channels. If allowing coherent paths, lift the
projective group and verify all relative phases and spectator-reference
channels. Include the (HS)^3 counterexample. Charge conversions,
communication, initialization, reset, layout and latency separately.
4. Under a declared gate-time model, optimize coherent lifetimes
jointly with frame choice. Compare feasible schedules and lower
bounds; do not double-count overlapping cut volumes. Compare with
TGB-14's invariant Schmidt witness. Seek concrete cases where local
basis work falls while communication cannot.

Deliver exact certificates, bounded independent validation, deterministic
reproduction archive, and honest negative results. Avoid claims of a
number-theory breakthrough or cryptographic-scale implication.
Commit and push, verify the remote commit and bundle, open a draft PR,
and include pinned URI, tests and reproduction command in handoff.
TGB-11--13 remain local-only reports unless their original sources
are independently recovered; do not reconstruct them from a transcript.
