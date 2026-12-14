# AT-09 proof ledger

[Execution report](RESULTS.md) · [Mathematical argument](METHODS.md) ·
[Axiom transcript](KERNEL.txt)

The execution adds **44 Lean theorems**. The clean build has 55
declarations including five from AT-08 [Reset](../arith_tensor_08/Reset.lean)
and the six preparation theorems in [Lift](Lift.lean). The execution
and preparation counts are disjoint. The nine study files compile
serially with Lean 4.35.0, mathlib revision
`56a005855ea17e0b0958f73ec801ae140b0a1679`, one worker and
`-M 2400`. The build uses the installed mathlib objects.

[The driver](kernel_study.py) starts an empty object directory through
the pinned AT-08 driver. It checks theorem names, counts and the entire
transcript. Unexpected output including warnings fails the clean build.
The first eleven lines must reproduce the preparation log. Of the new
results, **sameView** uses no axioms. Each other result uses only
propext, Classical.choice and Quot.sound. The driver checks every
printed theorem and rejects placeholders. There is no numerical
oracle in these proofs.

## Which implications were checked

| Module | Count | Kernel boundary |
|---|---:|---|
| [Rect](Rect.lean) | 7 | Rectangular completeness lifts across a spectator. Each spectator block transforms by the local Kraus sum. Cyclic trace preserves the full marginal, including off-diagonal blocks. Summing visible groups after summing hidden rows gives the input marginal. A single Bell projection violates the proposed unsummed identity. |
| [Choi](Choi.lean) | 9 | A PSD matrix has a column Gram factor via the positive square root. Unpacking input-major columns gives the decoded map and its matrix-unit entries. The Kraus Gram equals the **transpose** of the output partial trace. A unit partial trace gives completeness. Subtracting the reset gives its residual trace. Zero trace for a PSD residual gives the zero matrix. Normalization uses only a strictly positive scalar. |
| [Bridge](Bridge.lean) | 3 | The block decoder equals the lifted action for a represented map. Subtracting the reset splits every block. A PSD minorant residual, unit output partial trace and common untouched marginal imply contraction in directed test order. At residual mass zero this uses equality, with no inverse. |
| [Prices](Prices.lean) | 9 | The rectangular pullback of one score per visible group evaluates on subnormalized outputs. Congruence preserves positivity. PSD pairings have nonnegative real trace. The returning Gram bound controls one-step survival. A charge in the operator interval from zero to C sends a child range from −b to 1 into a parent range from −(b+C) to 1. Rescaling to a test yields the paid comparison on two equal-mass inputs. |
| [Downstream](Downstream.lean) | 6 | A fixed finite tree has a single representing matrix. Recursive charge bounds give its range. Testing the **whole** tree once compares values without dividing by branch probabilities. Terminal effects, the lower tariff inequality and domination by abort for a charge of at least the reward cap are proved separately. |
| [Suffix](Suffix.lean) | 4 | A normalized PSD input starts within one directed test unit of any PSD comparator. A sequence of potentially different Choi minorants contracts by the uniform factor to the suffix length while preserving a common marginal. A triangular bound sums the stage errors and a final inequality combines both sides of the comparison. |
| [Views](Views.lean) | 6 | Equal local views and received messages give equal answers. A history action constant on view fibers factors through a total local rule. Finite-horizon play with two private memories satisfies a stage upper price under a fresh joint law. The retry recurrence, geometric mass bound and one-error-per-free-interval induction are checked. |

## Semantics and limits

* The comparison uses the real trace of an effect paired with a state.
  Both orientations follow by applying the directed theorem twice.
  No identification of an effect supremum with half the trace norm is
  needed. The PSD scalar and matrix operations use exact complex
  mathematics. The Choi proof permits singular factors and singular
  reset support.
* Rect and Prices use common finite output and hidden index types in
  a given step. Zero padding, basis placement, different output
  dimensions across branches, and the embedding of the square
  Downstream program and Suffix sequence into a changing physical
  network are analytical. The Python implementation uses the actual
  dimensions. Physical outcome probabilities, the construction of
  rectangular Choi arrays from input units and the correspondence of
  each parsed operator to a local or link action must be checked in
  that implementation.
* The two-party schedule, availability of public abort, measurability
  of its clock, exclusion of timing signals, and the translation from
  real histories or presampled coins to pairs of local rules are
  analytical premises. Views proves the fresh-stage induction under
  its stated law. It does not infer freshness from a marginal. The
  enumeration of readout encoders, the legal release calendar and
  the survival-effect enumeration are checked separately.
* The passage from subnormalized matrices to the normalized public
  history model of [Paid](../arith_tensor_08/Paid.lean), the
  program transformation giving the sharp paid tail, posterior
  bookkeeping, the finite suffix construction, proper policy
  iteration, entry recursion and its correspondence to the hybrid
  argument remain analytical in this build. Paid was checked in
  AT-08. It is outside the 55 declarations. The scalar accumulation
  lemmas assume their step inequalities. Weak duality, strict
  feasibility, lotteries and the limit arguments for the examples
  are also outside the build.
* Rational parsing, positive-semidefinite elimination, search,
  hashing, Python and Node replay, and the archive are executable
  checks. This proof ledger establishes no general reduction for
  arbitrary private histories, no convergence rate for unrestricted
  free loops and no physical communication-calendar improvement.
