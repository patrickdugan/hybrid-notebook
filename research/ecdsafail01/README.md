# ECDSAFAIL-01: signed-basis certificate and quantum-memory audit

**Date:** 2026-12-14. **Status:** SOURCE_AUDIT_AND_TOY_REGRESSION_PASS.
The ideal-instrument bridge below is a mathematical proof, not a Lean theorem
in the upstream repository. Independent upstream kernel replay, a hardware
resource model, and full-algorithm correctness are outside this completed gate.

## Pinned evidence

The Yukon page https://www.yukon.org/ecdsafail-lean reported 489 promoted
submissions, 35 solvers, and a record dated 2026-12-13 15:11 UTC. The
page identified harness 7040f80, resolved to
7040f80fddec92401c34587050963fea21e8788f in Layr-Labs/ecdsafail-lean.
A separately fetched page snapshot still showed the preceding record; the
numbers below use the dated record and the matching source bounds, not a
mixture of snapshots.

Pinned source:

- [Protected contract](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Challenge/Contract.lean), blob 2bea1956fff77d24434217c043edb10c2f8ea936.
- [Syntax](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Framework/Syntax.lean), blob b4ad0636d74e42638194bafbadc8b700a120e4e5.
- [Semantics](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Framework/Semantics.lean), blob 20046d31d63d6921fa01285f130dc6d344503d4c.
- [Triple](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Framework/Hoare.lean), blob 7f4c7d58ec2c575e3e527da26564e9fc7f727034.
- [Proof scope](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/docs/PROOF_SCOPE.md), blob c81db298ac6e7ba98ae3398c547c458dac64670b.
- [Expr-level judge](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/scripts/challenge/judge.lean), blob 943bc20eb0fae939f9ef50a7abda81eb7629a423.
- [Entrant bounds and certificate aliases](https://github.com/Layr-Labs/ecdsafail-lean/blob/7040f80fddec92401c34587050963fea21e8788f/ECDSAAdd/Submission/Entrant/Main.lean#L111790-L111811), blob 00b2453353353385149ff2a312814619c4ec1438.

The preceding harness f94daeae8b43f9338681f2414a33f764c7705019 has matching
inspected framework and judge blobs. No independent upstream Actions replay
was run; a query for push workflow runs on the record commit returned an
empty list. This does not establish a CI failure or independently establish
a pass. The source and the hosted reported result are distinct evidence.

## 1. What the certificate says

For fixed public classical addend C, the program is a finite list of X, CX,
CCX and X-basis measurement/reset instructions, each of the latter selecting
a fixed Z/CZ correction list. The canonical encoding uses 514 I/O wires:
control, finite flag, two 256-bit coordinate registers. Inputs have valid
curve points and zero workspace. For every input and every measurement
record the protected Triple establishes the intended controlled point
translation, restoration of the signed basis phase, and zero workspace.
The certificate additionally requires legal wire indices in multiwire
gates (distinct controls/targets as appropriate) and uniform resource bounds.
The judge checks the certificate type in the kernel and the allowed axiom
set. It reduces bounds to natural numbers and multiplies Q and T.

The repository explicitly limits its formal theorem to signed basis states
and fixed records. Its State has no complex amplitudes and its run has no
measurement probabilities. We respect that boundary. The following
external mathematical bridge gives a precise additional hypothesis under
which the model lifts.

## 2. Ideal quantum-instrument lifting theorem

Let W be the finite set containing every program wire and the interface.
Write H_W for its qubit Hilbert space. For each measurement of wire t,
use the ideal branch Kraus map

    B_m = D_m (|0><+_m|)_t,    |+_m> = (|0> + (-1)^m |1>)/sqrt(2),

tensor identity on the other wires, where D_m is the selected ideal
diagonal Z/CZ correction list applied AFTER reset. The other instructions
are their usual ideal reversible gates. No hidden environment receives
information beyond this instrument's classical record; the formula is a
specification of the ideal operations, not an assertion about devices.

A single measurement sends a computational basis column |x> to

    2^(-1/2) (-1)^(m*x_t + correction_phase(x with t reset)) |x with t reset>.

For all fixed records h of exact length M = measurementCount(program),
induction on the instruction list therefore gives

    K_h |x> = 2^(-M/2) (-1)^s(h,x) |f(h,x)>,

where f and s are exactly the basis output and relative phase bit of
the protected run initialized with positive sign. X, CX and CCX merely
permute columns. Each measurement contributes the same scalar and its
signed Boolean update. A measurement branch may merge columns, so in
general it need not be an isometry. The identity holds on basis columns
and extends complex-linearly, even when several columns merge.

Define the code E to be the span of the distinct canonical encodings
of (b,R) with workspace zero. The public controlled translation defines
the permutation U_C of E, since group translation has an inverse and the
control is preserved. For every code basis input, Certificate.correct
makes f(h,x) equal U_C(x) and s(h,x) zero. Thus, with J the inclusion of E,

    K_h J = 2^(-M/2) J U_C
    J* K_h* K_h J = 2^(-M) I_E.

Consequences:

- Every full record occurs with probability exactly 2^(-M) on any
  normalized input supported in E, including input entangled with a reference.
- The normalized output of every record is the desired coherent result;
  the classical record is independent of that input.
- The channel restricted to E is exactly rho -> U_C rho U_C* with
  clean workspace, and the same holds with an arbitrary reference identity.
- The fully retained ideal measurement record is uniformly random and
  decoupled from the output and reference.

The channel conclusion follows by summing the 2^M identical scaled
Kraus terms; completeness of each ideal instrument also follows from
sum_m B_m* B_m = I. All these statements require the exact ideal
instrument stated above. Correct computational-basis labels alone are
insufficient: the negative control in audit.mjs loses an off-diagonal
matrix unit when a phase correction is omitted.

A formal extension could define finite complex matrices for the primitive
instrument and prove the column induction in Lean, then use the existing
certificate as input to the generic linearity theorem. The present audit
does not modify upstream or claim such a Lean extension has compiled.

## 3. Coherent-cut consequence

For any prefix of a fixed program and partial record a of length j, write
P_a for the corresponding ideal prefix Kraus map. Complete a by any
suffix record b, and write K_ab = S_b P_a. The established final map is
injective on E. Hence P_a restricted to E is injective. More specifically,
the prefix column formula shows that every code basis column is a signed
basis vector scaled by 2^(-j/2). Two such columns cannot have the same
basis label, since the suffix would then make the final columns
proportional. They are therefore orthogonal. This proves

    J* P_a* P_a J = 2^(-j) I_E,

and every prefix record is uniform as well. The normalized image of
a maximally entangled code/reference state has Schmidt rank dim(E)
at each instruction boundary, for each partial history.

If the counted quantum memory carries every quantum influence across a
cut, and classical records are fully refined, its dimension must be at
least dim(E). Thus Q_live >= ceil(log2(dim(E))) at such cuts. Here
dim(E) = 2 |G|, where G is the valid curve point group. We keep the
formula symbolic; no independent group-order proof is included.

To integrate this bound in physical time requires an explicit clock,
a no-bypass memory/interface contract and continuous or interval-level
coverage of the cuts. If these conditions hold throughout a duration L,
then integral Q_live(t) dt >= L ceil(log2(dim(E))). Neither the duration
nor the continuous coverage is implied by the syntax counter. Hardware
may include communication, extra work and fault tolerance that change the
charged cost. A classical known-input simulator or terminal sampler is
outside this unknown-quantum-input guarantee.

## 4. Score arithmetic and non-identifiability

| Certified/reported uniform bound | Skywalk baseline | Record, Dec 13 | Decrease |
| --- | ---: | ---: | ---: |
| Q (distinct wires including I/O) | 1,899 | 1,518 | 20.0632% |
| T (static CCX) | 2,217,386 | 2,023,618 | 8.7386% |
| X measurements | 1,557,928 | 1,514,570 | 2.7831% |
| Q*T | 4,210,816,014 | 3,071,852,124 | 27.0485% |

The final entrant's source also declares a 72,000,000 syntax-slot upper
bound. Skywalk's documented upper bound is 47,000,000. These are bounds,
so the larger bound alone cannot establish a larger actual slot count.

The product is a legitimate upper bound on static wire count times
static CCX count for each C. Since these are uniform bounds, the maximum
Q and maximum T need not be jointly attained on any C. Q includes the
514 I/O wires even if unused, plus support of both correction branches.
T is a count, with no serial-depth or hardware-clock convention.

A generic counterexample shows why this score does not bound elapsed
qubit-time without additional timing assumptions. On three I/O wires,
take two consecutive CCX gates that cancel, followed by r pairs of X
gates on one I/O wire. All programs implement identity, use three static
wires, have T=2 and zero measurements. Under a serial unit-instruction
clock the number of time steps grows as 2+2r. Unknown three-qubit input
needs three qubits throughout a no-bypass implementation. The score
remains 6 while the charged memory-time grows arbitrarily. The syntax
slot count does grow; even with all syntax counters fixed, inserted
physical idle delays are not described by those counters. Therefore a
27.05% reduction in this metric alone cannot certify the same reduction
in time, integrated memory, fault-tolerant footprint or end-to-end
security risk. Under an artificial serial CCX-only event clock that
charges nothing between events, Q*T is a valid corresponding area bound.

## 5. Exact finite regression and reproduction

Run from repository root:

    node research/ecdsafail01/audit.mjs > /tmp/ecdsafail01.json
    diff -u research/ecdsafail01/receipt.json /tmp/ecdsafail01.json

The source was executed in a JavaScript isolate before commit; the exact
same source and receipt are stored here. It implements a Boolean interpreter
and a separate integer-vector instrument model (common powers of sqrt(2)
are factored out). It exhausts all lengths zero through three over a
15-instruction alphabet on three wires:

- 3,616 programs, 11,155 full branch records, 178,480 signed columns
  including both input signs, 231,424 completeness matrix entries.
- 16 exact good-code branch columns, 16 channel matrix units (1,024
  entries), 224 prefix Gram entries.
- A missing phase-correction control preserves basis labels but erases
  coherence. An uncorrected measurement branch can merge two columns.
  Identity-padding cases validate the metric counterexample.

The finite enumeration is a regression for the generic analytic argument,
not an exhaustive simulation of any 256-bit entrant. The audit never
executes a full circuit, uses a live key, submits to the challenge, or
requires hardware access. No circuit optimization is proposed.

## 6. Acceptance boundaries

| Gate | Result |
| --- | --- |
| Pinned protected source and public score arithmetic | PASS |
| Ideal-instrument bridge and coherent-cut argument | analytic proof, conditional on stated instrument and cut model |
| Exact generic regression | PASS |
| Independent upstream certificate kernel replay | NOT RUN |
| Lean formalization of the new matrix bridge | NOT RUN |
| Actual timed peak-live analysis and hardware resource conversion | OPEN |
| Full quantum algorithm and end-to-end security estimates | OUT OF SCOPE |

Next mathematical gate: independently formalize the generic finite matrix
column lemma and its code-restricted channel corollary against the pinned
framework, then independently replay the protected certificate. Keep
the physical timing contract separate from the proof of functionality.
