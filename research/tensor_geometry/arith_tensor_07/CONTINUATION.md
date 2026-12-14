# AT-07 execution brief

Start at the committed preparation on `research/arith-tensor-07`.
Record the actual Git head before editing. Preserve the published
AT-06 research branch at `264c84ec078ae29f82c3c4cff98df6b845690336`
and its packaging tag. Use the commands in [README.md](README.md).
First reproduce the 117 parent files, 15 preparation tests, exact
receipt and 18 new Lean declarations. The parent regressions are
separate from the independent arithmetic audit.

## 1. Audit both calendar proofs adversarially

Use the all-run threshold 9/10, both original tariffs, both route
choices, and both cached and fresh initialization. Preserve fixed
outputs, private observations, early disposal and the no-side-channel
contract. Keep the inaccessible reference, explicit failure flags
and every physical coordinate. Use [the audit](AUDIT.md) as the
starting discrepancy register.

* Start with the port repair. Replay the actual time intervals for
  Alice, Bob and flying memory. Include skip initialization, all paid
  prefix bits, the signed corrections, rejected outcomes and the
  separate destructive test. Confirm release on `B1 B0` with no
  conditional rewiring. Verify the response length never discloses
  data beyond the paid prefix under the parent interface.
* Review every step between an arbitrary timed protocol and the
  inequalities checked by the independent program. Exercise early
  and late readouts on different wires, nontrivial local stock,
  pre-arrival observations, outstanding gates, conditional disposal,
  Bob feedback, private choices of a later send and histories
  sharing a report. Search for the smallest adversarial schedules
  violating the classification. A failed intermediate inequality
  alone does not exhibit a cheaper physical protocol.
* Check explicitly that one can fix the pre-receipt readiness cohort
  before learning Alice's results and that the common charge is paid
  on every member including skip. Test the unconditioned first-R and
  rank-losing alternatives. Rule out double use of the initial probe
  and the flight interval. Examine the boundary at dispatch ticks
  8, 9, 10, 11 and 12 and both link delays.
* Rebuild the selected-mass bound per fixed tape and transported
  frame. Track hidden Kraus indices, normalization, variable prefix
  lengths, the partial trace on unused wires, zero-probability
  histories and the exact terminal defect. Confirm all uses of
  defect fit the same fractional budget.
* Publish an internal audit table for each tariff giving the exact
  endpoints, validity class and any unresolved proof obligations.
  Aim to retain width below 0.001 in all four comparisons. If the
  proof needs a stricter model, show its result separately and
  report the broadest established fallback as well.

## 2. Connect histories and clocks to Lean

Read [the proof boundary](PROOFS.md) before extending the files.
Build from actual operations toward the hypotheses of the existing
proofs. Prefer a smaller end-to-end theorem on a clearly defined
subclass over a conditional theorem that assumes the requested result.

1. Give the two parties separate records and a causal appointment
   schedule. Specify what is available at launch and receipt. Use
   subnormalized states, completely positive instruments and
   untouched reference factors. Show a finite tape reproduces the
   selected subinstrument by induction on the physical tree.
2. Prove the transported-frame and product-domination comparison
   for grouped records, then apply `AT07.guessedMass`. Connect
   terminal Kraus refinement, the nuclear-norm and singular-value
   inequalities to the actual coefficient matrices. Check one
   possible invertible column after rotation, keeping dephased
   records separate whenever their downstream operations differ.
3. Construct the crossed-row pairing and first-disagreement tree
   from a staggered single-layer instrument. Prove the crossed
   branch loses rank irreversibly until the next send, using
   `AT07.firstHitBound` to prevent reuse of its mass.
4. Represent half-open wire intervals and resource usage. Derive
   the `Slot` hypotheses and pre-dispatch cases from occupancy,
   nonoverlap, private observation order and the elementary gate
   set. Feed those results into `AT06.privateDebit` and
   `AT06.commonSlope`. State exactly which physical semantics the
   final theorem consumes.
5. Compile each new theorem, report dependencies, reject placeholders,
   and keep an explicit mapping between code checks, theorem
   hypotheses, and open analytical steps.

## 3. Establish convergence in the presence of free local loops

Separate convergence of feasible policies, representation by upper
certificates and computable stopping. [LOOPS.md](LOOPS.md) gives a
proof for uniform lower convergence with bounded dimensions and
positive paid tolls, and a counterexample to completeness of finite
upper matrix envelopes even on one qubit.

* Formalize construction of policy effects, paid pruning, boundedness
  in operator norm and Lipschitz evaluation to instantiate
  `AT07.compactTransfer`. Test models with only free actions as well
  as arbitrary interleavings of paid edges and free local actions.
* Develop a verifier for richer upper functions, beginning with the
  cone in the rotation example. Certify stop and transfer inequalities
  for every state. Seek closure rules for several unitaries, grouped
  irreversible measurements and cyclic free components coupled to
  paid exits. Require zero residual on free edges.
* Seek a two-sided computable stopping method or an explicit
  obstruction. Isolate the roles of finite versus unbounded private
  memory, singular energy tolls, arbitrary instruments and optional
  abort. Include exact counterexamples and the smallest hypotheses
  supporting each positive result. A horizon plot or vanishing
  residual cannot establish unrestricted upper convergence.
* Keep the original graph examples and the rotation regression.
  Require an actual lower policy and independently checkable upper
  witness under the same menu. Distinguish finite protocols of
  unbounded depth from any proposed payoff on infinite runs.

## Handoff

Use CPU-only deterministic verification compatible with the preceding
studies. Keep numerical libraries and Lean single-worker by default,
stay within 4 GiB incremental RAM, preserve training workloads, and
consume no QPU or Colab resources. Regenerate the receipt and
manifest, verify a new archive by extracting and replaying it,
check for protected data and commit only the study files. Report
unresolved gaps and the precise scope of each result. Keep publication
local unless the user authorizes a push or PR.
