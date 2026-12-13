# CPU preflight and mathematical findings

The strongest extension of AT-01 is a sharp energy/fidelity frontier for one crossing, including classical feedback after the crossing. The proof prices the sorted cost spectrum using average Schmidt-tail monotonicity. The scalar dual in THEOREM.md is saturated by an explicit state family; no optimizer approximation is needed for the rational certificates. Attainability is for a freely prepared known target; a constrained reference or input can obstruct it.

For an equally spaced alphabet, with a flat rank-16 target:

| Fidelity | Single-threshold Markov lower bound | Integrated angular lower bound | Exact single-crossing optimum |
|---:|---:|---:|---:|
| 0.50 | 0.29296875 | 0.660180856 | 1.376828878 |
| 0.90 | 1.72578125 | 3.787453902 | 4.615752673 |
| 0.99 | 2.29503125 | 6.270267507 | 6.579012993 |
| 1.00 | 2.36328125 | 7.5 | 7.5 |

All costs are dimensionless excitation units. Imperfect-fidelity optimum values are floating evaluations of the exact formula, not certified decimal intervals. Rational witnesses at chosen t values verify exact equality of cost and the dual price for a nonflat target.

The adaptive entropy argument proves a general lower bound scaling as n^(4/3)/T^(1/3) when the heat trace has the specified cubic law and the initial credit is fixed. T is the expected number of actual crossings, not an assumed fixed cap. The toy finite-budget global heat constant uses G(x)<=9x^3/4, giving A=(27/2) zeta(4). The asymptotic constant zeta(4) is smaller and must not be used as a global upper bound without proof. The perfect flat known-target cost for a batch of independent ports is computed exactly from the mean of the cheapest 2^n joint states, taking partial occupancy of the last degenerate shell into account.

| Logical bits | One port | Two ports | Four ports | Eight ports |
|---:|---:|---:|---:|---:|
| 16 | 13.758820 | 10.755920 | 8.325378 | 6.474655 |
| 64 | 78.542609 | 61.800392 | 48.446052 | 37.751326 |
| 128 | 192.943240 | 152.424989 | 119.978124 | 93.943165 |
| 256 | 478.603707 | 379.147652 | 299.521976 | 235.677220 |

The fixed-T perfect-fidelity leading asymptotic matches the adaptive entropy lower bound; this is an analytic statement conditional on the toy heat law and finite-dimensional approximation of the declared channels. At imperfect fidelity the adaptive lower bound and attainable batch coefficient differ. Four binary sends at rank 16 cost 2 versus the one-oscillator price 7.5, showing why a fixed single-crossing exponent cannot be applied to unrestricted repeats.

## Verification and open scope

Eight standard-library CPU unit tests pass locally, including exact dual equality, a diagonal instrument Schmidt-tail check, degeneracies, infeasible targets, finite energy counts against direct mode enumeration, independent shell convolution, and exact mean prices. Two complete receipt generations agree byte-for-byte on this host. Exact rational prices and shell counts are in PREFLIGHT.json; no adaptive numerical optimizer or general matrix-instrument audit has been run. No Lean or Lake executable is available in the prep environment. The quantum information arguments are ordinary proofs with stated hypotheses, not new kernel-verified results. No GPU, QPU, paid service or physical experiment was used. The toy spectrum remains distinct from the gravitational source. No claim of a general minimum physical runtime or thermodynamic work follows. The README gives the next run contract; it has not been launched.
