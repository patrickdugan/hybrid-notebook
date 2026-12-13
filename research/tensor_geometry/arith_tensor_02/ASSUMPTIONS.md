# Assumptions and evidence

## Scope of the result

| Item | Classification | Evidence and remaining condition |
|---|---|---|
| Exact single-use price | Independently proved, conditional on source freedom for tightness | [Single-port proof](THEOREM.md) and an independent leafwise dual argument in [ADAPTIVE.md](ADAPTIVE.md). Includes the two endpoints, degenerate costs, rank loss, classical flags and noncommuting local instruments. |
| Adaptive cost bound (A) and hard-cap equality | Independently proved for the stated model | Product pure components, complete refinements, all quantum transfers charged at their actual times. The change of spectral list at receipt is (B). No assumption of independent message states. |
| Schedule mixture and count program (C) | Independently proved | Each candidate schedule can be selected and executed independently of the unknown input when asserting achievability. A random initial schedule is sufficient. |
| Expected-count leading coefficient (D) | Independently proved conditional on the toy counting law | Fixed $f,T$, flat target, unbounded rounded toy or sufficiently large cutoffs, integer packet count. The lower proof uses one supporting line, including rare large counts. |
| Simultaneous subspaces and nonlocal operations | Conditional | A compressed cost on a real simultaneous block is permitted. A temporal cutoff needs the tuple support hypothesis in section 4. The operator Schmidt credit in section 6 gives a relaxation. |
| Constrained-reference example | Independently proved | The separable bound uses the fixed marginal. Attainment of the free frontier for arbitrary unknown inputs is unresolved and can fail. |
| Exact rational certificates | Finite exact computation | [RECEIPT.json](RECEIPT.json) stores squared probabilities as reduced fractions, scalar witnesses, word order, and two-sided bounds. The expected-count bracket uses exact signs and a common line. |
| Matrix instruments and numerical solver | Numerically supported | Complex SVD, both shores, noncommuting maps, aborts, rank-deficient messages, explicit postselection control. SLSQP solves a separate primal problem. These are checks on the proofs. |
| Scalar sublemmas | Kernel-verified | [Frontier.lean](Frontier.lean) compiled in the environment below. None of the quantum operator or network hypotheses are introduced as axioms. |
| TGB integration | Exact within enumerated contracts | [COMPILER.json](COMPILER.json) and calendar rows. The extra split-service tariff is conditional on the declared internal flight model. No minimum over arbitrary hardware schedules. |
| Gravity, work, noise, continuous spectra, arbitrary temporal interactions | Unresolved or outside model | The rounded cost has no demonstrated identification with physical graviton frequencies or an absolute physical energy unit. |

## Mathematical boundary

1. A bipartition and any inaccessible reference are assigned before the
   run. The preparer never acts on the reference. The full ensemble
   including every failure satisfies $\sum_i p_i\rho_R^i=\rho_R$.
   A known freely preparable target allows local preparation of its
   Schmidt bases, prefix isometries and classical randomness. A target
   involving an unknown reference need not allow these operations.
2. Local instruments are complete with outcome records genuinely
   dephased. Refining Kraus indices, source randomness, local
   discards and unread flags grants no new controller access.
   Coherent routes, times, pre-shared resources, buses and fresh
   nonlocal inputs require explicit charges. There is no reusable
   unpriced quantum reference frame. Feed-forward may change the
   next direction and alphabet. Outcomes with zero probability
   carry zero mass. Success is defined by an instrument in the
   charged network. A free nonlocal acceptance projector could
   prepare entanglement by itself.
3. The cost of a quantum transfer is an expectation immediately at
   the crossing, summed over its actual reach probability. Zero
   ground is attained unless explicitly relaxed. Spectral
   multiplicities count distinct orthogonal levels. A common
   energy scale is fixed. Fixed transfer fees can be added to
   the schedule charge. The cost is separate from local work,
   elapsed time, rail occupancy and integrated flight cost.
4. Fidelity uses squared overlap and all-run normalization.
   Verification is inherited from
   [AT-01](https://github.com/patrickdugan/hybrid-notebook/blob/1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f/research/tensor_geometry/arith_tensor_01/THEOREM.md).
   The trusted tag is private until handoff and all failures
   reject. The results optimize fidelity. Matching the full law
   of an additional verifier could be more restrictive.
5. The first proof is finite. Countable extensions in section 6
   use discrete spectra with finite sublevels, trace-class
   marginals, normal complete instruments and well-defined
   terminal paths. Heat-based statements separately assume the
   entropy manipulations in [THEOREM.md](THEOREM.md). None of
   these imply compactness from uniqueness of the ground state.
6. The AT-01 toy uses $k\ge1$, $j\ge0$, multiplicity $2j+1$, one
   polarization and $\lceil k+j(j+1)/k\rceil$. The
   [source audit](https://github.com/patrickdugan/hybrid-notebook/blob/1ff8e95eb4844cd72a0b5a16cf36fe30183ce84f/research/tensor_geometry/arith_tensor_01/ASSUMPTIONS.md)
   explains the mismatch with the constrained gravity calculation.
   Even a physical one-sided count or heat bound would only give
   the corresponding converse. Attainability would need access
   to the levels and compatible encoders.

## Formal ledger

[AXIOMS.txt](AXIOMS.txt) was generated by Lean 4.35.0 with the
[mathlib revision](https://github.com/leanprover-community/mathlib4/commit/56a005855ea17e0b0958f73ec801ae140b0a1679)
recorded in [PINS.json](PINS.json). The union of dependencies is
`propext`, `Classical.choice` and `Quot.sound`.

| Checked declarations | Precise boundary |
|---|---|
| `squareBound`, `scalarDual` | Weighted scalar quadratic and dual on finite real amplitudes, assuming the overlap inequality and normalization. |
| `profileEquality`, `profileCost` | Saturation algebra and the normalized rational profile cost. |
| `gapSum`, `majorization` | Summation by parts on finite prefixes and ordered cost comparison given equal total and prefix inequalities. Extend a finite price list by its last value at index $n$. |
| `kyFan` | Fractional weight rearrangement with a supplied separating threshold. The diagonalization and projector interpretations are mathematical inputs. |
| `crossing` | Given the sorting bijection, receiver row sums and diagonal prefix inequalities, prove the new passive price is at most old price plus the column payment. |
| `localStep`, `telescope` | Average decrease given prefix comparisons, and accumulation given per-stage inequalities. |
| `countDual` | An affine price certificate with a bounded expected count. |
| `tangent`, `heatOpt` | Normalized global heat optimization for natural powers, including three. The general real-power proof uses convexity. |

The operator spectral theorem, pure-state Schmidt decomposition,
Kraus completeness interpretation, trace inequality, the countable
limit, compiler semantics, feedback search and numerical results are
outside this formal subset.

## Numerical and compiler contracts

- Python 3.12.10 with NumPy 2.5.4 and SciPy 1.18.1. Matrix checks use
  complex128 or float64 and a default absolute tolerance of
  $2\cdot10^{-10}$. The independent convex solver minimizes
  $\sum e_i x_i^2$ on $x\ge0,\ \|x\|_2\le1,\ \sqrt\lambda\cdot x\ge\sqrt f$.
  Slack can be filled in the ground coordinate without increasing cost.
  No sorting constraint is required since decreasing rearrangement
  weakly improves both tests. Check solver termination, primal
  residuals below $10^{-9}$ and cost agreement within $10^{-8}$.
  Diagnostics are rounded to eight decimals. Exact fractions alone
  determine the claimed certificates.
- In the feedback search a node chooses side and conditional split
  independently. Action code $2s+c$ has sender $s=0$ for Alice or
  $1$ for Bob and split choice $c=0,1$. Read the policy in preorder
  with outcome zero first. At local Schmidt index $i$ of dimension
  $d$, the excited probability is $0.17+0.10i/d$ or $0.30+0.12i/d$.
  A coherent pair is appended in that basis. Except on the last send
  the receiver applies the two-outcome complex instrument specified
  by `measurement`, with tag equal to zero-based depth plus choice.
  Align the final Schmidt bases locally. The dynamic program maximizes
  $\alpha f-\mu$, breaking numerical ties at 11 decimal places by
  policy code. This restricted family is a stress test. The analytic
  bound covers arbitrary compatible instruments.
- [TGB-18 physical geometry](https://github.com/patrickdugan/hybrid-notebook/tree/856b4ac025d2f9e7bf0f3c12f62e448435dad495/research/tensor_geometry/tg18_physical_cost_geometry)
  uses the [TGB-17 compiler](https://github.com/patrickdugan/hybrid-notebook/tree/036ed2c3f8a8b406e3475d69e55339bb75fbad21/research/tensor_geometry/tg17_physical_compiler).
  The seven fixed source and fixture files inside `compiler_inputs.zip`
  are verified against `link_tgb.HASHES` before use. The Python adapter
  executes the original Pareto and Cartesian solvers. The original
  checkout is unchanged. The six-coordinate adder ledger is repriced
  separately from the two-module compiler. The
  [postselection pilot](https://github.com/patrickdugan/hybrid-notebook/tree/003d70de267eef8955b6d997bc9a3f7475b57963/research/tensor_geometry/tg18_postselection)
  concerns restart policies. No retry of a consumed unknown input is
  assumed here.
- All links are explicit. In-flight expectation is held constant
  for a stated delay. Distance is per rail, time is per packet.
  Total live volume counts a moving qubit exactly once. Flight
  energy-time is an additional observable with its own multiplier.
  A memory occupation price cannot be inferred from the spectral
  inequality alone. The alternative calendars and the assumptions
  behind their comparisons are specified in [REPORT.md](REPORT.md).
