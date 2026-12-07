# IX-56: Quantum observable notebook, CPU statevector and shot replay

Continuation of IX-55 at 739b52552c3b283a23f215f8c5f6279e078ed3d3, redirected toward a quantum-specific hybrid workload. No live provider calls, no QPU seconds, no cryptographic workload. This is a finite synthetic pilot; 6-qubit exact classical simulation is cheap.

## Circuit and observable contract

Each epoch prepares independent copies of one fixed six-qubit state from |0...0> using a known circuit of Pauli rotations U=exp(-i theta P/2). Clifford rotations have cos(theta)=0, sin(theta)=+/-1. Non-Clifford rotations have rational (cos,sin)=(3/5,+/-4/5) or (4/5,+/-3/5). Seeded circuits vary entangling Pauli axes and contain three fixed depth/mixing families. The CPU oracle computes the complex statevector, then product-basis outcome distributions. A simulated shot samples one full bitstring; compatible Pauli expectations are extracted from parity of its support. Different bases require new state preparation and measurement. The roster contains 30 distinct nonidentity Pauli strings in six predeclared qubit-wise commuting product bases, including 160 anticommuting unordered pairs across the roster, and 18 ordered observable queries. A query is a signed linear combination normalized by sum of absolute weights. Later queries reuse primitive terms with changed coefficients. Circuit, term roster, query sequence and sample streams are fixed by code/seed; measurement allocation uses only current intervals and known query coefficients. State/epoch identity includes preparation, noise model, and measurement semantics. A changed state requires invalidation. No cross-state empirical transfer.

Three cases: ideal pure state; known global depolarization lambda=.08, with target rho=(1-lambda)|psi><psi|+lambda I/64; same true lambda=.08 but only interval [0,.12] supplied to classical controller. The oracle samples the actual mixed-state product-basis probability (classical mixture of the ideal distribution and uniform). This is a simple known channel, not a fitted noise model or realistic Fez device emulator. Target is the noisy-state expectation in both noisy cases; ideal expectations are not inferred by dividing noisy counts.

## Deterministic classical certificate: truncated Heisenberg propagation

For a Pauli observable Q, propagate U^dagger Q U backwards. When P,Q commute it is unchanged. When they anticommute it is cos(theta) Q + i sin(theta) P Q. Pauli phases are computed explicitly; coefficients remain signed real rationals. Keep at most K terms after each gate (largest absolute coefficients, deterministic tie-break), merge equal Pauli terms, discard the rest. A discarded sum has operator norm at most the sum of absolute coefficients. Earlier discarded residuals preserve their norm under unitary conjugation; accumulate the L1 losses additively. All coefficients and residual budgets use BigInt common denominators; no floating approximation in the certificate algebra. At |0...0>, expectation of a Pauli term is 1 if all factors are I/Z and 0 otherwise. Retained center +/- accumulated residual encloses the exact ideal expectation, clipped to [-1,1]. For nonidentity Pauli under global depolarization multiply the interval by [1-lambda_hi,1-lambda_lo] using all four rational endpoints. Outward conversion to a dyadic grid of spacing 2^-40 gives exactly representable real endpoints in JS. The full cap 4^6 permits all Pauli strings and is an exact algebraic classical control. Known rational parameters are assumed; actual hardware model error is not bounded by this proof. Classical certificate generation is lazy by requested primitive term; retain it for the epoch. Record number of input Pauli term visits, dropped terms, and peak retained terms. These are operation counts, not runtime, and do not include map sorting, memory, or statevector oracle work. Statevector is ground truth for simulation only; the online controller receives no truth for decisions.

## Statistical certificate and allocation

For independent copies of a stationary state, each compatible Pauli outcome is in {-1,+1}. At fixed look n, two-sided Hoeffding radius sqrt(2 log(2K/alpha)/n) controls that expectation. K=18*30*8=4320, alpha=.05. Predeclare eight cumulative per-stream sample sizes 128, 256, 512, 1024, 2048, 4096, 8192, 16384. This conservative common union bound covers every potential fresh-query stream and primitive term/checkpoint in each arm/root/scenario/budget. Persistent arms use fewer streams, but the same radius schedule for comparability. The event of simultaneous valid intervals holds with probability at least .95 under independent ideal sampling from the specified fixed distribution; correlations among compatible Pauli values on one shot do not affect a union bound. Adaptive selection/stopping among predeclared looks is covered by this event. It is not a guarantee simultaneously across all benchmark roots/arms or indefinite unregistered looks. Deterministic truncated-Heisenberg bounds are intersected with statistical bounds, and all sequential intersections are nested on the joint event. A conflict fails the certification gate. For O=sum c_i P_i, weighted interval arithmetic using signed coefficients yields a valid observable interval; issue a certified midpoint only if halfwidth <= .10. Unresolved queries at shot cap are reported, never counted as certified. For persistent arms, recompute earlier observable intervals at the end using final primitive intervals (no retroactive change to issued answers). Shared state/measurement model and registered primitive set are necessary for reuse. Floating sampling/reference and Hoeffding arithmetic use double precision with small outward allowance; the deterministic coefficient certificate itself uses exact integers. PRNG streams are seeded Monte Carlo fixtures, not physical independent randomness; the theorem is about the sampling model.

## Arms and cost

Fresh-grouped resets group counts and bounds for each query, but shares a shot across all compatible terms in the group. Persistent-grouped retains group counts and primitive intervals across queries. Hybrid-4/16/64 retain the same statistics plus lazy deterministic certificates with the corresponding term cap. Classical-16 and classical-full use certificates only, without sampling. The full control demonstrates a fully classical solution at this small problem size. All shot-using arms have a finite epoch cap (200000 or 16384 shots) and fixed look grid. Choose a queried group by total coefficient-weighted current term width divided by sqrt(next incremental shot count), deterministic ties; do not inspect unobserved outcomes. Each look advances one group to its next fixed sample count, charging every incremental shot. One shot equals one simulated independent preparation/measurement, not one physical gate, circuit submission, second or QPU billing unit. Persistent/hybrid arms share a seeded group sample prefix for matched comparison, fresh streams are seeded per query. All arms use identical query schedule and precision target. Classical operation counts are separate rather than converted into shots or wall time. In software, simulation oracle/certificate results are memoized across comparisons for efficient execution, but each controller is charged its own logical shot counts and per-term certificate computations.

## Exact audit and executed replay

2859 audit assertions: exhaustive two-qubit Pauli product phase/inverse checks; six independently generated circuit roots with state normalization, direct statevector expectation vs product-basis parity mean, BigInt certificate containment at caps 1/4/16/64/full, full classical exact interval, noise-range bounds. Max numerical statevector/reference discrepancy 4.2797709820519003e-13. Audit includes explicit invalid state reuse and unmodeled noise witnesses: Z of |0> is +1, Z of |1> is -1; depolarizing a Z eigenstate by .2 yields .8, outside exact ideal [1,1]. A valid prior certificate must be invalidated or transformed under a justified new model. No hardware claims.

Executed 18 circuit roots (six per family), three noise contracts, two shot budgets, seven arms, 18 queries per arm/root. 6480 on-demand deterministic enclosure checks against simulation truth. Full row-level issuance and retrospective intervals archived. All-covered roots count all issued intervals covering known truth, including unresolved queries; certified is a separate precision gate. Empirical coverage is descriptive, not a proof of 95% from 18 roots.

### Ideal, high shot cap

| Arm | Shots | Certified queries | All-covered roots | Classical term visits | Retroactively narrowed |
|---|---:|---:|---:|---:|---:|
| fresh-grouped | 1966592 | 324/324 | 18/18 | 0 | 0 |
| persistent-grouped | 432128 | 324/324 | 18/18 | 0 | 0 |
| hybrid-4 | 266880 | 324/324 | 18/18 | 41038 | 41 |
| hybrid-16 | 153088 | 324/324 | 18/18 | 95816 | 25 |
| hybrid-64 | 111616 | 324/324 | 18/18 | 212243 | 21 |
| classical-16 | 0 | 171/324 | 18/18 | 95816 | 0 |
| classical-full | 0 | 324/324 | 18/18 | 652051 | 0 |

### Known depolarization, high shot cap

| Arm | Shots | Certified queries | All-covered roots | Classical term visits | Retroactively narrowed |
|---|---:|---:|---:|---:|---:|
| fresh-grouped | 1978368 | 324/324 | 18/18 | 0 | 0 |
| persistent-grouped | 442368 | 324/324 | 18/18 | 0 | 0 |
| hybrid-4 | 268800 | 324/324 | 18/18 | 41038 | 47 |
| hybrid-16 | 153600 | 324/324 | 18/18 | 95816 | 25 |
| hybrid-64 | 111616 | 324/324 | 18/18 | 212243 | 21 |
| classical-16 | 0 | 171/324 | 18/18 | 95816 | 0 |
| classical-full | 0 | 324/324 | 18/18 | 652051 | 0 |

### Bounded depolarization, high shot cap

| Arm | Shots | Certified queries | All-covered roots | Classical term visits | Retroactively narrowed |
|---|---:|---:|---:|---:|---:|
| fresh-grouped | 1984512 | 324/324 | 18/18 | 0 | 0 |
| persistent-grouped | 440320 | 324/324 | 18/18 | 0 | 0 |
| hybrid-4 | 273664 | 324/324 | 18/18 | 41038 | 53 |
| hybrid-16 | 154624 | 324/324 | 18/18 | 95816 | 27 |
| hybrid-64 | 111616 | 324/324 | 18/18 | 212243 | 21 |
| classical-16 | 0 | 171/324 | 18/18 | 95816 | 0 |
| classical-full | 0 | 324/324 | 18/18 | 652051 | 0 |

### Known depolarization, 16384-shot cap

| Arm | Shots | Certified queries | All-covered roots | Classical term visits | Retroactively narrowed |
|---|---:|---:|---:|---:|---:|
| fresh-grouped | 294912 | 72/324 | 18/18 | 0 | 0 |
| persistent-grouped | 294912 | 126/324 | 18/18 | 0 | 0 |
| hybrid-4 | 219648 | 258/324 | 18/18 | 41038 | 43 |
| hybrid-16 | 122880 | 287/324 | 18/18 | 95816 | 17 |
| hybrid-64 | 94208 | 308/324 | 18/18 | 212243 | 11 |
| classical-16 | 0 | 171/324 | 18/18 | 95816 | 0 |
| classical-full | 0 | 324/324 | 18/18 | 652051 | 0 |

Full aggregates include the other cap/scenario combinations, conflict counts, accuracy, exact term counts, and final interval widths. Compare total shots only when certified-query coverage is matched. The high cap can still leave unresolved queries; do not treat unsolved arms as equivalent. A fully classical exact method dominates in quantum shots for the known-state toy circuit. This is evidence about reuse of measurements and a tunable classical/shot tradeoff, not evidence of quantum advantage, asymptotic speedup, device noise calibration, or a runtime saving. No real hardware or paid inference. For a subsequent device study, predeclare exact circuits and compatible bases, verify state identity/stationarity and model-discrepancy bounds, use independent calibration/confirmation data, charge preparation, compilation, resets, measurement and classical computation, and obtain separate authorization before any submission.

## Reproduction

    node paper/strategy9/ix56_quantum_observable_notebook/quantum.js > /tmp/ix56-audit.json
    cmp /tmp/ix56-audit.json paper/strategy9/ix56_quantum_observable_notebook/audit.json
    node paper/strategy9/ix56_quantum_observable_notebook/quantum.js replay > /tmp/ix56-replay.json
    cmp /tmp/ix56-replay.json paper/strategy9/ix56_quantum_observable_notebook/replay.json

Executed in JS runtime; hosted replay requested. No Lean formalization.
