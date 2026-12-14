# AT-05 execution brief

Start from this preparation on `research/arith-tensor-05`. Pin the
actual starting commit before editing. Preserve AT-04 at
`04ef536ea970d5572981239601a547bda88b7832` and every earlier study.
Run the [preflight](README.md) and read [the proof](THEOREM.md),
[the parent calendar](../arith_tensor_04/CALENDAR.md) and
[the parent stopping audit](../arith_tensor_04/STOP.md).

## 1. Close both delivery gaps

At the fixed all-run threshold 9/10, target **less than 0.001**
certified absolute delivery gap under each original calendar tariff.
Report the actual residual even if the target remains open. Keep
the benchmark entry-plus-fees objective as a regression. The
[preparation receipt](PREFLIGHT.json) gives exact starts. Over
99.99% of each remaining interval is the calendar cost of the
chosen circuit outside the traffic relaxation. Refining the two
traffic solvers alone cannot establish the goal.

1. Audit the admissible physical instruction set before assigning
   lower bounds to arbitrary competitors. Preserve both route
   options, the concurrent occupancy model, four-rail two-level
   gate convention, timing of initialization, reset and measurement,
   conditional fees, memory, service counters and classical bits,
   messages and instrument rounds. State any missing convention,
   particularly overlap of disjoint operations, cached local
   ancillas and how abort is signalled. Establish separate results
   for any stricter variant. Never assume the controller's gate
   count is mandatory for other protocols.
2. Try unavoidable costs first. Charge live flying rails during
   their actual flights. Use pathwise elapsed-time bounds or a
   disjoint resource allocation to justify sums. Prove when a
   reverse transfer that contributes to fidelity forces a classical
   response, in the presence of future forward transfers. A
   no-signalling argument for an isolated reverse-only channel
   cannot be charged on every postselected leaf. Price shared
   initialization or declaration costs only once per actual run.
3. On the feasible side, optimize the measurement and its decoder
   jointly. Explore fewer outcomes, direct implementations or
   intermediate instruments. Compare critical path, live rails,
   bits and correction costs under both tariffs. Reoptimize the
   seed and skip probability against the priced branch costs.
   Preserve the analytic target, the untouched reference, complete
   channel maps and explicit failure flags. Separate rounding and
   hardware error margins. Never restart an unknown input.
4. Deliver a compiler returning the circuit, event schedule,
   expected ledger, an independently verified global bound on
   cost savings at fixed target and a scalar score improvement
   bound. Report controller-family minima separately. The external
   destructive test consumes the output and is priced separately.

## 2. Generalize the repeated-direction witness

Develop a reusable certificate checker on a finite control graph.
A state should declare its table, dimension or constant tail,
allowed exits and successor rules. Ensure completeness of the
transition list and terminal tests for all reachable states. Free
local branches must satisfy their inequalities without residual.

* Start with the forward comparison and reverse Gram bound (1).
  Check exact complex Hermitian inequalities over all admissible
  Gram tuples. For a binary message $G_1=I-G_0$. In a fixed price
  basis a general effect still has off-diagonal entries. Do not
  commute it through the old diagonal prices. Try convex outer
  covers, dual certificates or analytical projection bounds.
* Prove a case where a reverse transition at occupied dimension
  greater than one is necessary for tightness, and compare with
  a direction-blind witness under the same contract. Exercise
  more than one alternation. Seek an example where a genuinely
  beneficial extra send occurs. The zero-fee example here proves
  stability under additional choices.
* Test the 7.1 link before the first original send. Either certify
  it or find a better feasible protocol. Check the smaller-gap
  obstruction with fresh tables. Preserve failed certificates
  separately from counterexample circuits.
* For positive fees combine stopping and bounded optimization when
  useful. Check strict slack on all priced ceilings, multiplier
  ranges, and actual abort availability. The stopping result does
  not bound free classical depth or cover zero-fee reuse.

## 3. Extend the kernel-checked proof

Use the [matrix lemmas](Operators.lean) and parent
[scalar lemmas](../arith_tensor_04/Stopping.lean). Keep a ledger
mapping theorem names to mathematical statements and hypotheses.

1. Construct the nested image flags for dependent columns and
   changing dimensions. Prove the layer sum giving the entrywise
   minimum matrix and the trace inequality for positive blocks.
   Use these to formalize the forward, reverse and local Bellman
   steps and telescope over finite instrument trees.
2. Formalize the rectangular terminal assignment bound, inverse
   pinching by successive sign averages, Ky Fan monotonicity and
   the spectral prefix argument. Connect the rational triangle
   cover to an inequality for all real seeds.
3. Close the separation gap in the constrained theorem. Include
   closure repair for finitely many inequalities, existence of
   supporting multipliers and the common compact bound. Keep
   zero-ceiling and perfect-fidelity controls. Explicitly bridge
   the scalar tree relation to operational histories.
4. Compile new declarations, print axioms, reject placeholders,
   and distinguish imported facts, hypotheses, analytical proofs,
   exact arithmetic and floating diagnostics. Do not count an
   implication with the intended conclusion assumed as a premise.

## Handoff

Reuse the AT-04 resource envelope for comparable runs. Use CPU
only, at most four workers and 4 GiB incremental RAM, without
disturbing active training. Use no GPU, QPU or Colab. For a six-hour
execution budget reserve the final half hour for clean replay,
resource and privacy checks, archival and a local commit. Respect
the current task's publication instructions.

Preserve pinned inputs, new exact receipts, failure cases, tests,
Lean logs and a deterministic archive. Document the best proved
intervals, the protocols covered and the first unproved step in
each remaining argument. General infinite-round completeness,
hardware calibration and gravitational interpretations remain
outside this contract.
